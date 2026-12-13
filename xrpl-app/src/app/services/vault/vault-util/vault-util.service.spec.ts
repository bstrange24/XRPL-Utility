import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { VaultUtilService } from './vault-util.service';

describe('VaultUtilService', () => {
     let service: VaultUtilService;

     beforeEach(() => {
          TestBed.configureTestingModule({});
          service = TestBed.inject(VaultUtilService);
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     it('should preserve MPT amounts in vault summaries', () => {
          const asset = { mpt_issuance_id: '003242FC59F3707C3749F18AA7B586FDBFA30FF03CADF81E' };
          const result = service.formatVaultAmount(asset, '456120000');

          expect(result).toContain('456120000 MPT');
     });

     it('should display the vault total instead of its unlimited maximum', async () => {
          const vaults = await service.getExistingVaults(
               {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'Vault',
                                   index: 'vault-id',
                                   Owner: 'rOwner',
                                   Asset: { mpt_issuance_id: 'mpt-issuance-id' },
                                   AssetsMaximum: '0',
                                   AssetsAvailable: '4000000',
                                   AssetsTotal: '5000000',
                              },
                         ],
                    },
               } as any,
               'rOwner',
               'createVault'
          );

          expect(vaults[0].amount).toBe('5000000');
          expect(vaults[0].amountDisplay).toBe('5000000 MPT');
          expect(vaults[0].AssetsMaximum).toBe('0');
     });

     it('should display XRP vault totals in XRP rather than drops', async () => {
          const vaults = await service.getExistingVaults(
               {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'Vault',
                                   index: 'vault-id',
                                   Owner: 'rOwner',
                                   Asset: { currency: 'XRP' },
                                   AssetsMaximum: '0',
                                   AssetsTotal: '2500000',
                              },
                         ],
                    },
               } as any,
               'rOwner',
               'createVault'
          );

          expect(vaults[0].amountDisplay).toBe('2.5 XRP');
     });

     it('should use Account as owner when Vault Account Objects omit Owner', async () => {
          const vaults = await service.getExistingVaults(
               {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'Vault',
                                   index: 'vault-id',
                                   Account: 'rVaultOwner',
                                   Asset: { currency: 'XRP' },
                                   AssetsTotal: '400000000',
                              },
                         ],
                    },
               } as any,
               'rVaultOwner',
               'withdrawlVault'
          );

          expect(vaults[0].owner).toBe('rVaultOwner');
          expect(vaults[0].sender).toBe('rVaultOwner');
     });

     it('should preserve the vault kind when fetching a vault by ID', async () => {
          const getVaultInfoSpy = spyOn((service as any).xrplCache, 'getVaultInfo').and.resolveTo({
               result: {
                    vault: {
                         index: 'vault-id',
                         Owner: 'rOwner',
                         Asset: { currency: 'XRP' },
                         AssetsTotal: '400000000',
                         VaultKind: 0,
                    },
               },
          });

          const vault = await service.getVaultById({} as any, 'vault-id');

          expect(getVaultInfoSpy).toHaveBeenCalled();
          expect(vault?.vaultKind).toBe(0);
     });

     it('should keep closed-ended dates when fetching a vault by ID so withdrawal timing is still enforced', async () => {
          const rippleEpochOffset = 946684800;
          const nowMs = Date.UTC(2026, 11, 2, 12, 0, 0);
          const redemptionDate = Math.floor(nowMs / 1000) - rippleEpochOffset + 3600;
          spyOn((service as any).xrplCache, 'getVaultInfo').and.resolveTo({
               result: {
                    vault: {
                         index: 'vault-id',
                         Owner: 'rOwner',
                         Asset: { currency: 'XRP' },
                         AssetsTotal: '400000000',
                         VaultKind: 1,
                         RedemptionDate: redemptionDate,
                    },
               },
          });

          const vault = await service.getVaultById({} as any, 'vault-id');
          const error = service.validateClosedEndedVaultAction(vault, 'withdraw', nowMs);

          expect(vault?.redemptionDate).toBe(redemptionDate);
          expect(error).toContain('Redemption Date');
     });

     it('should deduplicate vault ledger objects by vault index', async () => {
          const vaults = await service.getExistingVaults(
               {
                    result: {
                         account_objects: [
                              { LedgerEntryType: 'Vault', index: 'vault-id', Owner: 'rOwner', Asset: { currency: 'XRP' }, AssetsTotal: '1000000' },
                              { LedgerEntryType: 'Vault', index: 'vault-id', Owner: 'rOwner', Asset: { currency: 'XRP' }, AssetsTotal: '2000000' },
                         ],
                    },
               } as any,
               'rOwner',
               'createVault'
          );

          expect(vaults.length).toBe(1);
          expect(vaults[0].index).toBe('vault-id');
     });

     it('should block closed-ended vault deposits after the Subscription Date', () => {
          const rippleEpochOffset = 946684800;
          const nowMs = Date.UTC(2026, 11, 2, 12, 0, 0);
          const subscriptionDate = Math.floor(nowMs / 1000) - rippleEpochOffset - 60;

          const error = service.validateClosedEndedVaultAction(
               { VaultKind: 1, SubscriptionDate: subscriptionDate },
               'deposit',
               nowMs
          );

          expect(error).toContain('Subscription Date');
          expect(error).toContain('closed');
     });

     it('should allow closed-ended vault deposits before the Subscription Date', () => {
          const rippleEpochOffset = 946684800;
          const nowMs = Date.UTC(2026, 11, 2, 12, 0, 0);
          const subscriptionDate = Math.floor(nowMs / 1000) - rippleEpochOffset + 60;

          const error = service.validateClosedEndedVaultAction(
               { VaultKind: 1, SubscriptionDate: subscriptionDate },
               'deposit',
               nowMs
          );

          expect(error).toBeNull();
     });

     it('should block closed-ended vault withdrawals before the Redemption Date', () => {
          const rippleEpochOffset = 946684800;
          const nowMs = Date.UTC(2026, 11, 2, 12, 0, 0);
          const redemptionDate = Math.floor(nowMs / 1000) - rippleEpochOffset + 3600;

          const error = service.validateClosedEndedVaultAction(
               { VaultKind: 1, RedemptionDate: redemptionDate },
               'withdraw',
               nowMs
          );

          expect(error).toContain('Redemption Date');
          expect(error).toContain('not available');
     });

     it('should allow closed-ended vault withdrawals after the Redemption Date', () => {
          const rippleEpochOffset = 946684800;
          const nowMs = Date.UTC(2026, 11, 2, 12, 0, 0);
          const redemptionDate = Math.floor(nowMs / 1000) - rippleEpochOffset - 60;

          const error = service.validateClosedEndedVaultAction(
               { VaultKind: 1, RedemptionDate: redemptionDate },
               'withdraw',
               nowMs
          );

          expect(error).toBeNull();
     });

     it('formats display addresses and identifies asset types', () => {
           expect(service.getDisplayAddress(null)).toBe('');
           expect(service.getAssetType(null)).toBe('Unknown');
           expect(service.getAssetType({ Asset: { currency: 'XRP' } })).toBe('XRP');
           expect(service.getAssetType({ Asset: { mpt_issuance_id: 'MPT123' } })).toBe('MPT');
           expect(service.getAssetType({ Asset: { currency: 'USD', issuer: 'rIssuer' } })).toBe('IOU');
           expect(service.getAssetDetails({ Asset: { mpt_issuance_id: 'MPT123' } })).toEqual(jasmine.objectContaining({ currency: 'MPT', mptId: 'MPT123' }));
     });

     it('formats XRP, MPT, IOU, and unknown vault amounts', () => {
           expect(service.formatVaultAmount({ currency: 'XRP' }, '2000000')).toBe('2 XRP');
           expect(service.formatVaultAmount({ mpt_issuance_id: 'MPT1234567890' }, '123')).toContain('MPT');
           expect(service.formatVaultAmount({ currency: 'USD', issuer: 'rIssuer1234567890' }, '10')).toContain('USD');
           expect(service.formatVaultAmount(null)).toBe('N/A');
           expect(service.formatVaultAmount({ unknown: true }, '10')).toBe('N/A');
     });

     it('formats detailed XRP, MPT, IOU, and legacy amounts', () => {
           expect(service.formatVaultAmountDetailed(null)).toEqual(jasmine.objectContaining({ display: 'N/A' }));
           expect(service.formatVaultAmountDetailed({ currency: 'XRP' }, '2000000').fullDisplay).toContain('XRP');
           expect(service.formatVaultAmountDetailed({ mpt_issuance_id: 'MPT1234567890' }, '123').fullDisplay).toContain('MPT');
           expect(service.formatVaultAmountDetailed({ currency: 'USD', issuer: 'rIssuer1234567890' }, '10').fullDisplay).toContain('USD');
           expect(service.formatVaultAmountDetailed('2000000').fullDisplay).toContain('XRP');
     });

     it('handles vault selection and shared MPT selection methods', () => {
           service.onVaultSelectedInUi({ index: 'vault-1', VaultSequence: 7 } as any);
           expect(service.vaultStoreService.selectedVaultId()).toBe('vault-1');
           expect(service.vaultStoreService.selectedVaultSequence()).toBe(7);
           service.onVaultSharedMptSelectedInUi({ shareMPTID: 'share-1' } as any);
           expect(service.vaultStoreService.shareMpt()).toBe('share-1');
     });

     it('preserves open-ended vault actions', () => {
           expect(service.isClosedEndedVault(null)).toBeFalse();
           expect(service.isClosedEndedVault({ VaultKind: 0 })).toBeFalse();
           expect(service.validateClosedEndedVaultAction({ VaultKind: 0 }, 'deposit')).toBeNull();
           expect(service.isClosedEndedVault({ vaultKind: 'closed' })).toBeTrue();
     });

     it('formats vault assets and flags across all branches', () => {
            expect((service as any).parseVaultAsset({ currency: 'XRP' })).toEqual(jasmine.objectContaining({ currency: 'XRP' }));
            expect((service as any).parseVaultAsset({ mpt_issuance_id: 'MPT1234567890' }).currency).toBe('MPT');
            expect((service as any).parseVaultAsset({ currency: 'USD', issuer: 'rIssuer1234567890' }).currency).toBe('USD');
            expect((service as any).parseAssetsMaximum({ value: '12' })).toBe('12');
            expect((service as any).parseAssetsMaximum(15)).toBe('15');
            expect((service as any).parseAssetsMaximum('')).toBe('0');
            expect((service as any).formatVaultBalance({ currency: 'XRP' }, '2000000')).toBe('2 XRP');
            expect((service as any).formatVaultBalance({ mpt_issuance_id: 'MPT123' }, '344')).toBe('344 MPT');
            expect(service.formatFlag(0x00010000)).toContain('Private');
            expect(service.formatFlag(0x00020000)).toContain('Non Transferable');
            expect(service.formatFlag(0x00030000)).toContain('Vault Private');
            expect(service.formatFlag(0)).toBe('Not Private');
     });

     it('builds deposit and general vault item lists', () => {
            const vaults = [
                 { id: 'vault-xrp', index: 'vault-xrp', owner: 'rOwner', Asset: { currency: 'XRP' }, AssetsTotal: '2000000', AssetsMaximum: '3000000' },
                 { id: 'vault-mpt', index: 'vault-mpt', owner: 'rOwner', Asset: { mpt_issuance_id: 'MPT123' }, AssetsTotal: '344', AssetsMaximum: '500' },
                 { id: 'vault-xrp', index: 'vault-xrp', owner: 'rOwner', Asset: { currency: 'XRP' } },
            ];
            expect(service.vaultItemsForDeposit(vaults).length).toBe(2);
            expect(service.vaultItems(vaults, 'rOwner').length).toBe(2);
            expect(service.vaultItems([], 'rOwner')).toEqual([]);
            expect(service.vaultItemsForDeposit([])).toEqual([]);
            expect(service.selectedVaultItem(service.vaultItems(vaults, 'rOwner'), 'vault-xrp')?.id).toBe('vault-xrp');
            expect(service.selectedVaultItem(service.vaultItems(vaults, 'rOwner'), null)).toBeNull();
     });

     it('formats holders and clawback amounts', () => {
            expect(service.getVaultHolders({})).toEqual([]);
            expect(service.getVaultHolders({
                 Shares: [
                      { Holder: 'rOne', Amount: '10' },
                      { Account: 'rTwo', Amount: '1' },
                 ],
            }).map(item => item.id)).toEqual(['rOne', 'rTwo']);
            expect(service.formatClawbackAmount('', { currency: 'XRP' })).toBe('0');
            expect(service.formatClawbackAmount('1', { currency: 'XRP' })).toContain('XRP');
            expect(service.formatClawbackAmount('344', { mpt_issuance_id: 'MPT123' })).toContain('MPT');
            expect(service.formatClawbackAmount('10', { currency: 'USD', issuer: 'rIssuer' })).toContain('USD');
     });

     it('checks MPT authorization and handles request errors', async () => {
            const client = { request: jasmine.createSpy('request').and.resolveTo({
                 result: { account_objects: [{ LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'MPT123' }] },
            }) } as any;
            expect(await service.checkMptAuthorization(client, 'MPT123', 'rHolder')).toBeTrue();
            client.request.and.resolveTo({ result: { account_objects: [] } });
            expect(await service.checkMptAuthorization(client, 'MPT123', 'rHolder')).toBeFalse();
            client.request.and.rejectWith(new Error('network'));
            expect(await service.checkMptAuthorization(client, 'MPT123', 'rHolder')).toBeFalse();
     });

     it('refreshes selected vault after a transaction', async () => {
            service.vaultStoreService.setField('selectedVaultId', 'vault-1');
            spyOn((service as any).xrplCache, 'getVaultInfo').and.resolveTo({
                 result: { vault: { index: 'vault-1', Owner: 'rOwner', Asset: { currency: 'XRP' }, AssetsTotal: '1000000' } },
            });
            await service.refreshVaultAfterTransaction({} as any);
            expect(service.vaultCacheService.getVault('vault-1')).toBeDefined();

            service.vaultStoreService.setField('selectedVaultId', null);
            await service.refreshVaultAfterTransaction({} as any);
            expect(service.vaultStoreService.selectedVaultId()).toBeNull();
     });

     it('covers button labels and closed-ended action helpers', () => {
            service.txUiService.currentStep = signal('idle') as any;
            service.txUiService.stepMessage = signal('Working') as any;
            expect(service.createVaultButtonLabel()).toBe('Create Vault');
            expect(service.modifyVaultButtonLabel()).toBe('Modify Vault');
            expect(service.clawbackVaultButtonLabel()).toBe('Clawback Vault Assets');
            expect(service.deleteVaultButtonLabel()).toBe('Delete Vault');
            service.vaultStoreService.setField('vaultAction', 'withdraw');
            expect(service.depositButtonLabel()).toBe('Withdrawal Vault');
            service.txUiService.currentStep.set('submitting');
            expect(service.depositButtonLabel()).toBe('Working');
     });
});

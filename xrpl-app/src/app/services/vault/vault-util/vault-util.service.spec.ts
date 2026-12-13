import { TestBed } from '@angular/core/testing';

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
});

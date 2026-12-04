import { TestBed } from '@angular/core/testing';
import { VaultTransactionBuilderService } from './vault-transaction-builder.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { TrustlineUtilService } from '../../trustlines/trustline-utils/trustline-util.service';
import { XrplCacheService } from '../../xrpl-cache/xrpl-cache.service';
import { MptUtilService } from '../../mpt/mpt-util/mpt-util.service';
import * as xrpl from 'xrpl';

describe('VaultTransactionBuilderService', () => {
     let service: VaultTransactionBuilderService;

     beforeEach(() => {
          TestBed.configureTestingModule({
               providers: [
                    VaultTransactionBuilderService,
                    { provide: UtilsService, useValue: jasmine.createSpyObj('UtilsService', ['someMethod']) },
                    { provide: XrplTransactionService, useValue: jasmine.createSpyObj('XrplTransactionService', ['someMethod']) },
                    { provide: TrustlineUtilService, useValue: jasmine.createSpyObj('TrustlineUtilService', ['someMethod']) },
                    { provide: XrplCacheService, useValue: jasmine.createSpyObj('XrplCacheService', ['getVaultInfo', 'getMptTokens']) },
                    { provide: MptUtilService, useValue: jasmine.createSpyObj('MptUtilService', ['convertToBaseUnits', 'getMptAssetScale']) },
               ],
          });
          service = TestBed.inject(VaultTransactionBuilderService);
          const cache = TestBed.inject(XrplCacheService) as jasmine.SpyObj<XrplCacheService>;
          (cache.getMptTokens as jasmine.Spy).and.resolveTo({
               result: {
                    account_objects: [
                         {
                              LedgerEntryType: 'MPToken',
                              MPTokenIssuanceID: 'share-mpt-123',
                              MPTAmount: '344',
                         },
                    ],
               },
          });
          const mptUtil = TestBed.inject(MptUtilService) as jasmine.SpyObj<MptUtilService>;
          mptUtil.convertToBaseUnits.and.callFake((amount: string | number, assetScale: number) => {
               const parts = amount.toString().trim().split('.');
               return `${parts[0].replace(/^0+/, '') || '0'}${(parts[1] || '').slice(0, assetScale).padEnd(assetScale, '0')}`.replace(/^0+/, '') || '0';
          });
          mptUtil.getMptAssetScale.and.resolveTo(0);
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     it('should use issued-currency assets for vault maximums', () => {
          const wallet = { address: 'rWallet' } as any;
          const env = { fee: '12', ledgerInfo: { lastIndex: 100 } } as any;
          const tx = service.buildCreateVaultTx(wallet, env, { currency: 'USD', issuer: 'rIssuer' }, { amount: '10', tfVaultPrivate: false, tfVaultShareNonTransferable: false, vaultStrategyFirstComeFirstServe: false }, null);

          expect(tx.AssetsMaximum).toBe('10');
     });

     it('should use a plain numeric maximum for MPT vaults', () => {
          const wallet = { address: 'rWallet' } as any;
          const env = { fee: '12', ledgerInfo: { lastIndex: 100 } } as any;
          const tx = service.buildCreateVaultTx(wallet, env, { currency: 'MPT', issuer: 'rIssuer' }, { amount: '12345678', tfVaultPrivate: false, tfVaultShareNonTransferable: false, vaultStrategyFirstComeFirstServe: false }, { mptIssuanceId: 'mpt-123' });

          expect(tx.AssetsMaximum).toBe('12345678');
     });

     it('should use the vault assets maximum when modifying a vault', () => {
          const wallet = { address: 'rWallet' } as any;
          const env = { fee: '12', ledgerInfo: { lastIndex: 100 } } as any;
          const tx = service.buildModifyVaultTx(
               wallet,
               env,
               { currency: 'XRP' },
               { selectedVaultId: 'vault-1', assetsMaximum: '25' },
               null
          );

          expect(tx.AssetsMaximum).toBe('25000000');
     });

     it('should reject native XRP clawbacks', async () => {
          spyOn(service, 'findSelectedVault').and.resolveTo({
               index: 'vault-1',
               Asset: { currency: 'XRP' },
               AssetsTotal: '1000000',
               AssetsAvailable: '1000000',
          });

          await expectAsync(service.buildClawbackVaultTx(
               { address: 'rOwner', classicAddress: 'rOwner' } as any,
               {} as any,
               {} as any,
               null,
               { selectedVaultId: 'vault-1', clawbackAmount: '1.5' },
               { existingMpts: [] }
          )).toBeRejectedWithError('Clawback is not available for XRP vaults because XRP has no issuer.');
     });

     it('should send MPT clawback amounts as base units', async () => {
          spyOn(service, 'findSelectedVault').and.resolveTo({
               index: 'vault-1',
               Asset: { mpt_issuance_id: 'mpt-123' },
               ShareMPTID: 'share-mpt-123',
               AssetsTotal: '344',
               AssetsAvailable: '344',
          });

          const tx = await service.buildClawbackVaultTx(
               { address: 'rOwner', classicAddress: 'rOwner' } as any,
               {} as any,
               {} as any,
               null,
               { selectedVaultId: 'vault-1', clawbackAmount: '344' },
               { existingMpts: [] }
          );

          expect(tx.Amount).toEqual({
               mpt_issuance_id: 'mpt-123',
               value: '344',
          });
     });

     it('should convert a scaled MPT clawback amount to base units', async () => {
          spyOn(service, 'findSelectedVault').and.resolveTo({
               index: 'vault-1',
               Asset: { mpt_issuance_id: 'mpt-123' },
               ShareMPTID: 'share-mpt-123',
               AssetsTotal: '344',
               AssetsAvailable: '344',
               Scale: 2,
          });

          const tx = await service.buildClawbackVaultTx(
               { address: 'rOwner', classicAddress: 'rOwner' } as any,
               {} as any,
               {} as any,
               null,
               { selectedVaultId: 'vault-1', clawbackAmount: '344.12' },
               { assetScale: 2, existingMpts: [] }
          );

          expect(tx.Amount).toEqual({
               mpt_issuance_id: 'mpt-123',
               value: '34412',
          });
     });

     it('should fetch and populate the MPT asset scale when it is unavailable', async () => {
          spyOn(service, 'findSelectedVault').and.resolveTo({
               index: 'vault-1',
               Asset: { mpt_issuance_id: 'mpt-123' },
               ShareMPTID: 'share-mpt-123',
               AssetsTotal: '344',
               AssetsAvailable: '344',
               Scale: null,
          });
          const mptUtil = TestBed.inject(MptUtilService) as jasmine.SpyObj<MptUtilService>;
          mptUtil.getMptAssetScale.and.resolveTo(3);

          const vaultState: any = { selectedVaultId: 'vault-1', clawbackAmount: '344.125', assetScale: null };
          const mpt: any = { assetScale: null };
          await service.buildClawbackVaultTx(
               { address: 'rOwner', classicAddress: 'rOwner' } as any,
               {} as any,
               {} as any,
               null,
               vaultState,
               mpt
          );

          expect(mptUtil.getMptAssetScale).toHaveBeenCalled();
          expect(vaultState.assetScale).toBe(3);
          expect(mpt.assetScale).toBe(3);
          expect((await (service as any).findSelectedVault()).Scale).toBe(3);
     });

     it('should burn vault shares when the vault has no remaining assets', async () => {
          spyOn(service, 'findSelectedVault').and.resolveTo({
               index: 'vault-1',
               Asset: { mpt_issuance_id: 'mpt-123' },
               ShareMPTID: 'share-mpt-123',
               AssetsTotal: '0',
               AssetsAvailable: '0',
          });

          const tx = await service.buildClawbackVaultTx(
               { address: 'rOwner', classicAddress: 'rOwner' } as any,
               {} as any,
               {} as any,
               null,
               { selectedVaultId: 'vault-1', clawbackAmount: '344', holder: 'rHolder' },
               { existingMpts: [] }
          );

          expect(tx.Amount).toEqual({
               mpt_issuance_id: 'share-mpt-123',
               value: '0',
          });
          expect(tx.Holder).toBe('rHolder');
     });
});

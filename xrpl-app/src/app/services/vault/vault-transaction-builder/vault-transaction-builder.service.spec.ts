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
                    {
                         provide: UtilsService,
                         useValue: jasmine.createSpyObj('UtilsService', ['normalizeCurrencyCode']),
                    },
                    { provide: XrplTransactionService, useValue: jasmine.createSpyObj('XrplTransactionService', ['someMethod']) },
                    { provide: TrustlineUtilService, useValue: jasmine.createSpyObj('TrustlineUtilService', ['someMethod']) },
                    { provide: XrplCacheService, useValue: jasmine.createSpyObj('XrplCacheService', ['getVaultInfo', 'getMptTokens']) },
                    { provide: MptUtilService, useValue: jasmine.createSpyObj('MptUtilService', ['convertToBaseUnits', 'getMptAssetScale']) },
               ],
          });
          service = TestBed.inject(VaultTransactionBuilderService);
          const utils = TestBed.inject(UtilsService) as jasmine.SpyObj<UtilsService>;
          utils.normalizeCurrencyCode.and.callFake((currency: string) => currency);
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
               { selectedVaultId: 'vault-1', clawbackAmount: '344', holder: 'rHolder' },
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
               { selectedVaultId: 'vault-1', clawbackAmount: '344.12', holder: 'rHolder' },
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
               Scale: undefined,
          });
          const mptUtil = TestBed.inject(MptUtilService) as jasmine.SpyObj<MptUtilService>;
          mptUtil.getMptAssetScale.and.resolveTo(3);

          const vaultState: any = { selectedVaultId: 'vault-1', clawbackAmount: '344.125', assetScale: undefined, holder: 'rHolder' };
          const mpt: any = { assetScale: undefined };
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

     it('should build create and modify vault transactions with flags and metadata', () => {
           const wallet = { address: 'rWallet' } as any;
           const env = { fee: '12', ledgerInfo: { lastIndex: 100 } } as any;
           const createTx = service.buildCreateVaultTx(
                wallet,
                env,
                { currency: 'XRP' },
                {
                     amount: '10',
                     tfVaultPrivate: true,
                     tfVaultShareNonTransferable: true,
                     vaultStrategyFirstComeFirstServe: false,
                     vaultMetaData: 'metadata',
                     assetScale: 6,
                     domainId: 'ABCD',
                },
                null
           );
           expect(createTx.Data).toBeTruthy();
           expect(createTx.DomainID).toBe('ABCD');
           expect(createTx.Scale).toBe(6);

           const modifyTx = service.buildModifyVaultTx(
                wallet,
                env,
                { currency: 'XRP' },
                { selectedVaultId: 'vault-1', assetsMaximum: '25', vaultMetaData: 'metadata', domainId: 'ABCD' },
                null
           );
           expect(modifyTx.VaultID).toBe('vault-1');
           expect(modifyTx.Data).toBeTruthy();
           expect(modifyTx.DomainID).toBe('ABCD');
     });

     it('should reject invalid and past closed-ended vault dates', () => {
           const wallet = { address: 'rWallet' } as any;
           const env = { fee: '12', ledgerInfo: { lastIndex: 100 } } as any;
           expect(() => service.buildCreateVaultTx(wallet, env, { currency: 'XRP' }, { amount: '10', vaultKind: 'closed', subscriptionDate: '', redemptionDate: '' }, null)).toThrowError();
           expect(() => service.buildCreateVaultTx(wallet, env, { currency: 'XRP' }, { amount: '10', vaultKind: 'closed', subscriptionDate: '2020-01-01T00:00', redemptionDate: '2020-01-02T00:00' }, null)).toThrowError();
     });

     it('should build MPT and IOU asset specifications', () => {
           expect((service as any).buildAssetSpecification({ currency: 'MPT' }, { mptIssuanceId: 'MPT123' }).mpt_issuance_id).toBe('MPT123');
           expect((service as any).buildAssetSpecification({ currency: 'USD', issuer: 'rIssuer' }, null)).toEqual(jasmine.objectContaining({ currency: 'USD', issuer: 'rIssuer' }));
           expect((service as any).buildAssetSpecification({ currency: 'XRP' }, null)).toEqual({ currency: 'XRP' });
     });

     it('should build vault deposit and withdraw transactions', async () => {
           spyOn(service, 'findSelectedVault').and.resolveTo({
                index: 'vault-1',
                Asset: { currency: 'XRP' },
           });
           const wallet = { address: 'rOwner', classicAddress: 'rOwner' } as any;
           const deposit = await service.buildVaultDepositTx(wallet, {} as any, {} as any, { selectedVaultId: 'vault-1', vaultAmount: '2', mpt: null });
           expect(deposit.Amount).toBe('2000000');
           const withdraw = await service.buildVaultWithdrawTx(wallet, {} as any, {} as any, { selectedVaultId: 'vault-1', vaultAmount: '1', destination: 'rDestination', mpt: null });
           expect(withdraw.Amount).toBe('1000000');
           expect(withdraw.Destination).toBe('rDestination');
     });

     it('should reject invalid deposit and clawback amounts', async () => {
           spyOn(service, 'findSelectedVault').and.resolveTo({ index: 'vault-1', Asset: { currency: 'XRP' } });
           await expectAsync(service.buildVaultDepositTx({ address: 'rOwner', classicAddress: 'rOwner' } as any, {} as any, {} as any, { selectedVaultId: 'vault-1', vaultAmount: '0' })).toBeRejectedWithError('Invalid amount');
           await expectAsync(service.buildClawbackVaultTx({ address: 'rOwner' } as any, {} as any, {} as any, null, { selectedVaultId: 'vault-1', clawbackAmount: '0', holder: 'rHolder' }, {})).toBeRejectedWithError();
     });

     it('should build delete and unknown asset amounts safely', () => {
           const tx = service.buildDeleteVaultTx({ address: 'rOwner' } as any, {} as any, { selectedVaultId: 'vault-1' });
           expect(tx.VaultID).toBe('vault-1');
           expect((service as any).buildAmount({ currency: 'XRP' }, '1')).toBe('1000000');
           expect((service as any).buildAmount({ currency: 'USD', issuer: 'rIssuer' }, '10')).toEqual(jasmine.objectContaining({ currency: 'USD', issuer: 'rIssuer', value: '10' }));
     });

     it('should find cached vaults and fail gracefully when unavailable', async () => {
           const cached = { existingVaults: [{ id: 'vault-1', index: 'vault-1' }], selectedVaultId: 'vault-1' };
           expect(await service.findSelectedVault({} as any, cached)).toEqual(jasmine.objectContaining({ index: 'vault-1' }));
           await expectAsync(service.findSelectedVault(null as any, { selectedVaultId: 'missing' })).toBeRejected();
     });

     it('should build XRP, MPT, and IOU asset amounts', () => {
           expect((service as any).buildAssetAmount({ currency: 'XRP' }, '1.25')).toBe('1250000');
           expect((service as any).buildAssetAmount({ currency: 'XRP' }, '0')).toBe('0');
           expect((service as any).buildAssetAmount({ mpt_issuance_id: 'MPT123' }, '344.12', 2)).toBe('34412');
           expect((service as any).buildAssetAmount({ currency: 'USD', issuer: 'rIssuer' }, '10')).toBe('10');
     });

     it('should parse ledger amounts and validate positive amounts', () => {
           expect((service as any).parseLedgerAmount(undefined)).toBe(0);
           expect((service as any).parseLedgerAmount({ value: '12' })).toBe(12);
           expect((service as any).parseLedgerAmount('bad')).toBe(0);
           expect((service as any).parseLedgerAmount('25')).toBe(25);
           expect(() => (service as any).validateAmount('0')).toThrowError('Invalid amount');
           expect(() => (service as any).validateAmount('')).toThrowError('Invalid amount');
           expect(() => (service as any).validateAmount('1')).not.toThrow();
     });

     it('should build MPT clawback amounts and handle zero/unknown assets', () => {
           expect((service as any).buildClawbackAmount({ currency: 'XRP' }, '1')).toBe('1000000');
           expect((service as any).buildClawbackAmount({ mpt_issuance_id: 'MPT123' }, '0', 2)).toEqual({ mpt_issuance_id: 'MPT123', value: '0' });
           expect((service as any).buildClawbackAmount({ currency: 'USD', issuer: 'rIssuer' }, '0', 0)).toEqual({ currency: 'USD', issuer: 'rIssuer', value: '0' });
           expect((service as any).buildClawbackAmount({ mpt_issuance_id: 'MPT123' }, '344.12', 2)).toEqual({ mpt_issuance_id: 'MPT123', value: '34412' });
           expect((service as any).buildClawbackAmount({ currency: 'USD', issuer: 'rIssuer' }, '10', 0)).toEqual(jasmine.objectContaining({ value: '10' }));
     });

     it('should resolve MPT scales from vault, state, MPT, cache, or fetch', async () => {
           expect(await (service as any).resolveMptAssetScale({}, { mpt_issuance_id: 'MPT123' }, { Scale: 2 }, {}, {})).toBe(2);
           expect(await (service as any).resolveMptAssetScale({}, { mpt_issuance_id: 'MPT123' }, {}, { assetScale: 3 }, {})).toBe(3);
           expect(await (service as any).resolveMptAssetScale({}, { mpt_issuance_id: 'MPT123' }, {}, {}, { assetScale: 4 })).toBe(4);
           expect(await (service as any).resolveMptAssetScale({}, { mpt_issuance_id: 'MPT123' }, {}, {}, { existingMpts: [{ mpt_issuance_id: 'MPT123', AssetScale: 5 }] })).toBe(5);
           const cache = new Map([['MPT123', 6]]);
           expect(await (service as any).resolveMptAssetScale({}, { mpt_issuance_id: 'MPT123' }, {}, {}, { assetScaleCache: cache })).toBe(6);
           expect(await (service as any).resolveMptAssetScale({}, { currency: 'XRP' }, {}, {}, {})).toBeNull();
     });

     it('should fetch holder share balances from MPToken objects', async () => {
           const cache = TestBed.inject(XrplCacheService) as jasmine.SpyObj<XrplCacheService>;
           cache.getMptTokens.and.resolveTo({
                result: { account_objects: [{ LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'share-1', MPTAmount: '42' }] },
           } as any);
           expect(await (service as any).getHolderShareBalance({}, 'share-1', 'rHolder')).toBe(42);
           expect(await (service as any).getHolderShareBalance({}, 'share-1', '')).toBe(0);
           cache.getMptTokens.and.rejectWith(new Error('missing'));
           expect(await (service as any).getHolderShareBalance({}, 'share-1', 'rHolder')).toBe(0);
     });

     it('should build clawback and modify/withdraw branches', async () => {
           spyOn(service, 'findSelectedVault').and.resolveTo({
                index: 'vault-1',
                Asset: { mpt_issuance_id: 'mpt-1' },
                ShareMPTID: 'share-1',
                AssetsTotal: '0',
                AssetsAvailable: '0',
           });
           spyOn(service as any, 'getHolderShareBalance').and.resolveTo(10);
           const clawback = await service.buildClawbackVaultTx(
                { address: 'rOwner' } as any,
                {} as any,
                {} as any,
                null,
                { selectedVaultId: 'vault-1', clawbackAmount: '0', holder: 'rHolder' },
                { assetScale: 0 }
           );
           expect(clawback.Amount).toEqual({ mpt_issuance_id: 'share-1', value: '0' });

           (service as any).findSelectedVault.and.resolveTo({ index: 'vault-1', Asset: { currency: 'USD', issuer: 'rIssuer' } });
           const withdraw = await service.buildVaultWithdrawTx(
                { address: 'rOwner', classicAddress: 'rOwner' } as any,
                {} as any,
                {} as any,
                { selectedVaultId: 'vault-1', vaultAmount: '10', destination: 'rDestination' }
           );
           expect(withdraw.Destination).toBe('rDestination');
           expect(withdraw.Amount).toEqual(jasmine.objectContaining({ currency: 'USD', issuer: 'rIssuer', value: '10' }));
     });
});

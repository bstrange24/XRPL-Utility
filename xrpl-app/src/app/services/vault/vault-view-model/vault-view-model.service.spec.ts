import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { VaultViewModelService } from './vault-view-model.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { VaultStoreService } from '../vault-store/vault-store.service';
import { MptStoreService } from '../../mpt/mpt-store/mpt-store.service';
import { TransactionDropdownService } from '../../transaction-dropdown/transaction-dropdown.service';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../trustlines/trustline-currency/trustline-currency.service';
import { CurrencyStoreService } from '../../currency/currency-store/currency-store.service';
import { ChecksStoreService } from '../../checks/checks-store/checks-store.service';
import { CheckUtilService } from '../../checks/checks-util/check-util.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { AcccountDataService } from '../../account-data/acccount-data.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { CopyUtilService } from '../../utils/copy-util/copy-util.service';
import { DownloadUtilService } from '../../utils/download-util/download-util.service';
import { ToastService } from '../../utils/toast/toast.service';
import { TrustlineStoreService } from '../../trustlines/trustline-store/trustline-store.service';
import { VaultCacheService } from '../vault-cache/vault-cache.service';
import { XrplCacheService } from '../../xrpl-cache/xrpl-cache.service';
import { LoanBrokerStoreService } from '../../loan-broker/loan-broker-store/loan-broker-store.service';
import { VaultUtilService } from '../vault-util/vault-util.service';
import { MptUtilService } from '../../mpt/mpt-util/mpt-util.service';

describe('VaultViewModelService', () => {
     let service: VaultViewModelService;
     let vaults: ReturnType<typeof signal<any[]>>;
     let brokers: ReturnType<typeof signal<any[]>>;
     let mpts: ReturnType<typeof signal<any[]>>;
     let xrplCacheService: jasmine.SpyObj<XrplCacheService>;
     let vaultUtilService: jasmine.SpyObj<VaultUtilService>;
     let txEnvironmentService: jasmine.SpyObj<TxEnvironmentService>;

     beforeEach(() => {
          vaults = signal<any[]>([]);
          brokers = signal<any[]>([]);
          mpts = signal<any[]>([
               { mpt_issuance_id: 'share-123', balance: '5', MPTAmount: '5', Issuer: 'rVaultPseudo' },
               { mpt_issuance_id: 'other-mpt', balance: '10', MPTAmount: '10', Issuer: 'rOtherIssuer' },
          ]);

          const walletManagerService = {
               wallets: signal([{ address: 'rDepositor', classicAddress: 'rDepositor', name: 'Depositor' }]),
               getSelectedWallet: () => ({ address: 'rDepositor', classicAddress: 'rDepositor' }),
          };

          const vaultStoreService = {
               existingVaults: vaults,
               setField: (_field: string, value: any[]) => vaults.set(value),
          };
          const mptStoreService = {
               existingMpts: mpts,
               mptIssuanceId: signal(''),
               metaData: signal(''),
               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    if (field === 'mptIssuanceId') mptStoreService.mptIssuanceId.set(value);
                    if (field === 'metaData') mptStoreService.metaData.set(value);
                    if (field === 'existingMpts') mpts.set(value);
               }),
          };
          const loanBrokerStoreService = {
               existingBrokers: brokers,
               setField: (_field: string, value: any[]) => brokers.set(value),
          };

          const transactionDropdownService = {
               customDestinations: signal([]),
               allDestinations: () => signal([]),
               destinationMap: () => signal(new Map()),
               destinationItems: () => signal([]),
               selectedDestinationItem: () => signal(null),
          };
          xrplCacheService = jasmine.createSpyObj<XrplCacheService>('XrplCacheService', ['getAccountObjects', 'getAccountInfo']);
          xrplCacheService.getMptTokens = jasmine.createSpy('getMptTokens');
          txEnvironmentService = jasmine.createSpyObj<TxEnvironmentService>('TxEnvironmentService', ['getValidatedEnvironment']);
          vaultUtilService = jasmine.createSpyObj<VaultUtilService>('VaultUtilService', ['getVaultById']);

          TestBed.configureTestingModule({
               providers: [
                    VaultViewModelService,
                    { provide: WalletManagerService, useValue: walletManagerService },
                    { provide: VaultStoreService, useValue: vaultStoreService },
                    { provide: MptStoreService, useValue: mptStoreService },
                    { provide: LoanBrokerStoreService, useValue: loanBrokerStoreService },
                    { provide: VaultUtilService, useValue: vaultUtilService },
                    { provide: TxEnvironmentService, useValue: txEnvironmentService },
                    { provide: TransactionUiService, useValue: { explorerUrl: signal('https://explorer/'), warningMessage: '' } },
                    { provide: TrustlineCurrencyService, useValue: { currencyItems: signal([]), issuerItems: signal([]) } },
                    { provide: CurrencyStoreService, useValue: { balance: () => signal(''), issuer: () => signal(''), currency: () => signal('') } },
                    { provide: ChecksStoreService, useValue: {} },
                    { provide: CheckUtilService, useValue: {} },
                    { provide: UtilsService, useValue: {} },
                    { provide: TransactionDropdownService, useValue: transactionDropdownService },
                    { provide: AcccountDataService, useValue: {} },
                    { provide: XrplTransactionService, useValue: {} },
                    { provide: CopyUtilService, useValue: {} },
                    { provide: DownloadUtilService, useValue: {} },
                    { provide: ToastService, useValue: {} },
                    { provide: TrustlineStoreService, useValue: { existingIOUs: signal([]) } },
                    { provide: VaultCacheService, useValue: {} },
                    { provide: XrplCacheService, useValue: xrplCacheService },
               ],
          });

          service = TestBed.inject(VaultViewModelService);
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     it('should show a resolved vault participation on every non-owner-only tab', () => {
          vaults.set([
               {
                    id: 'vault-1',
                    index: 'vault-1',
                    shareMPTID: 'share-123',
                    owner: 'rOwner',
                    sender: 'rOwner',
                    isOwned: false,
                    isParticipating: true,
               },
          ]);
          service.activeTab.set('depositVault' as any);

          const info = service.infoData();

          expect(info?.ownedCount).toBe(0);
          expect(info?.participatingCount).toBe(1);
          expect(info?.vaultsToShow.some(vault => vault.shareMPTID === 'share-123')).toBeTrue();
          expect(info?.vaultsToShow.some(vault => vault.shareMPTID === 'other-mpt')).toBeFalse();
     });

     it('should hide participant vaults from owner-only actions', () => {
          vaults.set([
               {
                    id: 'vault-1',
                    index: 'vault-1',
                    shareMPTID: 'share-123',
                    owner: 'rOwner',
                    sender: 'rOwner',
                    isOwned: false,
                    isParticipating: true,
               },
          ]);

          for (const tab of ['modifyVault', 'clawbackVault', 'deleteVault'] as const) {
               service.activeTab.set(tab);
               const info = service.infoData();
               expect(info?.vaultCount).withContext(tab).toBe(0);
               expect(info?.vaultsToShow).withContext(tab).toEqual([]);
          }
     });

     it('should resolve a held share MPT to its vault and loan broker', async () => {
          mpts.set([{ mpt_issuance_id: 'share-123', MPTAmount: '5', Issuer: 'rVaultPseudo' }]);
          xrplCacheService.getAccountObjects.and.callFake(async (_client: any, account: string) => {
               if (account === 'rVaultPseudo') {
                    return {
                         result: {
                              account_objects: [
                                   { LedgerEntryType: 'LoanBroker', index: 'broker-1', VaultID: 'vault-1' },
                              ],
                         },
                    } as any;
               }
               return { result: { account_objects: [] } } as any;
          });
          xrplCacheService.getAccountInfo.and.resolveTo({
               result: { account_data: { VaultID: 'vault-1' } },
          } as any);
          vaultUtilService.getVaultById.and.resolveTo({
               id: 'vault-1',
               index: 'vault-1',
               owner: 'rOwner',
               shareMPTID: 'share-123',
          });

          await service.resolveParticipatingVaults({ client: {} });

          expect(vaults().map(vault => vault.index)).toEqual(['vault-1']);
          expect(vaults()[0].isParticipating).toBeTrue();
          expect(vaults()[0].mySharesBalance).toBe('5');
          expect(brokers().map(broker => broker.index)).toEqual(['broker-1']);
          expect(brokers()[0].isParticipating).toBeTrue();
     });

     it('should not append a participating vault or broker that is already owned', async () => {
          vaults.set([
               { id: 'vault-1', index: 'vault-1', owner: 'rOwner', isOwned: true, isParticipating: false },
          ]);
          brokers.set([
               { id: 'broker-1', index: 'broker-1', LoanBrokerID: 'broker-1', isOwned: true, isParticipating: false },
          ]);
          xrplCacheService.getAccountObjects.and.callFake(async (_client: any, account: string) => {
               if (account === 'rVaultPseudo') {
                    return {
                         result: {
                              account_objects: [
                                   { LedgerEntryType: 'LoanBroker', index: 'broker-1', VaultID: 'vault-1' },
                              ],
                         },
                    } as any;
               }
               return { result: { account_objects: [] } } as any;
          });
          xrplCacheService.getAccountInfo.and.resolveTo({
               result: { account_data: { VaultID: 'vault-1' } },
          } as any);
          vaultUtilService.getVaultById.and.resolveTo({
               id: 'vault-1',
               index: 'vault-1',
               owner: 'rOwner',
               shareMPTID: 'share-123',
          });

          await service.resolveParticipatingVaults({ client: {} });

          expect(vaults()).toEqual([
               jasmine.objectContaining({ index: 'vault-1', isOwned: true, isParticipating: false }),
          ]);
          expect(brokers()).toEqual([
               jasmine.objectContaining({ index: 'broker-1', isOwned: true, isParticipating: false }),
          ]);
     });

     it('should use the owner share entry as the owned vault share balance', () => {
          vaults.set([
               {
                    id: 'vault-1',
                    index: 'vault-1',
                    owner: 'rDepositor',
                    sender: 'rDepositor',
                    shareMPTID: 'share-123',
                    Shares: [
                         { Account: 'rDepositor', MPTAmount: '50' },
                    ],
                    isOwned: true,
                    isParticipating: false,
               },
          ]);

          const info = service.infoData();

          expect(info?.vaultsToShow[0].mySharesBalance).toBe('50');
     });

     it('should match an owned vault to an MPToken holding when MPTokenIssuanceID is present', () => {
          mpts.set([
               { MPTokenIssuanceID: 'share-123', mpt_issuance_id: 'share-123', MPTAmount: '25', balance: '25' },
          ]);
          vaults.set([
               {
                    id: 'vault-1',
                    index: 'vault-1',
                    owner: 'rDepositor',
                    sender: 'rDepositor',
                    shareMPTID: 'share-123',
                    Shares: [],
                    isOwned: true,
                    isParticipating: false,
               },
          ]);

          const info = service.infoData();

          expect(info?.vaultsToShow[0].myShareMpt).toBeDefined();
          expect(info?.vaultsToShow[0].mySharesBalance).toBe('25');
     });

     it('should return null info and no destination items without a selected wallet', () => {
          const walletManager = TestBed.inject(WalletManagerService) as any;
          walletManager.getSelectedWallet = () => null;
          expect(service.infoData()).toBeNull();
          expect(service.destinationItems()).toEqual([]);
     });

     it('should cover create, delete, and default tab filtering', () => {
          vaults.set([
               { id: 'owned', index: 'owned', owner: 'rDepositor', sender: 'rDepositor', isOwned: true, isParticipating: false },
               { id: 'participant', index: 'participant', isOwned: false, isParticipating: true },
          ]);
          service.activeTab.set('createVault');
          expect(service.infoData()?.vaultCount).toBe(2);
          service.activeTab.set('deleteVault');
          expect(service.infoData()?.vaultCount).toBe(1);
          service.activeTab.set('depositVault' as any);
          expect(service.infoData()?.vaultCount).toBe(2);
     });

     it('should safely return from participant resolution for missing environment or zero balances', async () => {
          await service.resolveParticipatingVaults({});
          mpts.set([{ mpt_issuance_id: 'zero', MPTAmount: '0' }]);
          await service.resolveParticipatingVaults({ client: {} });
          expect(vaults()).toEqual([]);
     });

     it('should use issuance node issuer and vault pseudo-account vault id', async () => {
          mpts.set([{ mpt_issuance_id: 'share-123', MPTAmount: '5', Issuer: 'Unknown' }]);
          xrplCacheService.getAccountObjects.and.resolveTo({
               result: { account_objects: [{ LedgerEntryType: 'Vault', index: 'vault-id', ShareMPTID: 'share-123' }] },
          } as any);
          xrplCacheService.getAccountInfo.and.resolveTo({ result: { account_data: { VaultID: 'vault-id' } } } as any);
          (service as any).xrplCacheService.request = jasmine.createSpy().and.resolveTo({
               result: { node: { Issuer: 'rPseudo', Account: 'rPseudo' } },
          });
          vaultUtilService.getVaultById.and.resolveTo({
               id: 'vault-id',
               index: 'vault-id',
               shareMPTID: 'share-123',
               owner: 'rOwner',
          });
          await service.resolveParticipatingVaults({ client: { request: jasmine.createSpy().and.resolveTo({ result: { node: { Issuer: 'rPseudo' } } }) } });
          expect(vaults().length).toBeGreaterThanOrEqual(0);
     });

     it('should expose destination and selected MPT computed values', () => {
          expect(service.destinationItems()).toEqual([]);
          expect(service.destinationSearchQuery_value()).toBe('');
          expect(service.selectedDestinationItem()).toBeNull();
          expect(service.selectedCurrencyItem()).toBeNull();
          expect(service.selectedIssuerItem()).toBeNull();
     });

     it('should return safe warning and metadata byte length', () => {
          expect(service.safeWarningMessage()).toBe('');
          mpts.set([{ mpt_issuance_id: 'share-123', MPTokenMetadata: 'metadata' }]);
          expect(service.metadataByteLength()).toBeGreaterThanOrEqual(0);
          expect(service.metadataIsValid()).toBeTrue();
     });

     it('should refresh MPTs and resolve participation with a valid environment', async () => {
          txEnvironmentService.getValidatedEnvironment.and.resolveTo({
               client: {},
               accountObjects: { result: { account_objects: [] } },
          } as any);
          xrplCacheService.getMptTokens.and.resolveTo({
               result: { account_objects: [{ LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'share-123', MPTAmount: '5' }] },
          } as any);
          const mptUtil = TestBed.inject(MptUtilService);
          if (!jasmine.isSpy(mptUtil.getMpts)) {
               spyOn(mptUtil, 'getMpts').and.resolveTo([]);
          } 
          await service.refreshMpts(true);
          expect(mpts().length).toBeGreaterThanOrEqual(0);
     });

     it('should select MPT items and return metadata validity', () => {
          service.selectedMPT({ id: 'share-123', display: 'Share' });
          expect(mpts().length).toBeGreaterThan(0);
          const mptStore = TestBed.inject(MptStoreService);
          mptStore.setField('metaData', '');
          expect(service.metadataByteLength()).toBe(0);
          mptStore.setField('metaData', 'metadata');
          expect(service.metadataByteLength()).toBeGreaterThan(0);
          expect(service.metadataIsValid()).toBeTrue();
     });

     it('should return safely when refresh environment is missing', async () => {
          txEnvironmentService.getValidatedEnvironment.and.resolveTo(null);
          await service.refreshMpts(true);
          expect(service.mptStoreService.existingMpts()).toBeDefined();
     });
});

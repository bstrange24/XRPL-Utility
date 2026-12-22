import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { VaultDepositWithdrawComponent } from './vault-deposit-withdrawl.component';

import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { TransactionDropdownService } from '../../../../services/transaction-dropdown/transaction-dropdown.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { VaultViewModelService } from '../../../../services/vault/vault-view-model/vault-view-model.service';
import { VaultUtilService } from '../../../../services/vault/vault-util/vault-util.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { AccountConfiguratorStoreService } from '../../../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { VaultDepositValidatorService } from '../../../../services/vault/vault-deposit-validator/vault-deposit-validator.service';
import { ToastService } from '../../../../services/utils/toast/toast.service';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';
import { XrplCacheService } from '../../../../services/xrpl-cache/xrpl-cache.service';
import { VaultCacheService } from '../../../../services/vault/vault-cache/vault-cache.service';
import { XrplService } from '../../../../services/xrpl-services/xrpl.service';
import { MptOrchestratorServiceService } from '../../../../services/mpt/mpt-orchestrator/mpt-orchestrator.service.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';

describe('VaultDepositWithdrawComponent', () => {
     let component: VaultDepositWithdrawComponent;
     let fixture: ComponentFixture<VaultDepositWithdrawComponent>;

     let currencyStore: any;
     let amountValidator: any;
     let txUi: any;
     let trustlineCurrency: any;
     let vaultStore: any;
     let vaultViewModel: any;
     let vaultUtil: any;
     let walletManager: any;
     let accountConfiguratorStore: any;
     let vaultDepositValidator: any;
     let toast: any;
     let txEnvironment: any;
     let xrplCache: any;
     let vaultCache: any;
     let xrplService: any;
     let mptOrchestrator: any;
     let mptStore: any;
     let mptUtil: any;
     let xrplTxOptions: any;
     let utils: any;

     const walletAddress = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
     const destinationAddress = 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH';
     const vaultId = 'ABCDEF1234567890';

     const makeVault = (overrides: any = {}) => ({
          id: vaultId,
          index: vaultId,
          VaultSequence: 12,
          Sequence: 12,
          owner: walletAddress,
          Account: walletAddress,
          Asset: 'XRP',
          AssetsMaximum: '100000000',
          AssetsAvailable: '60000000',
          AssetsTotal: '40000000',
          AssetsWithdrawn: '0',
          Shares: [],
          Flags: 0,
          ...overrides,
     });

     const setVaultField = (field: string, value: any) => {
          const fields: Record<string, any> = {
               vaultAction: vaultStore.vaultAction,
               vaultAmount: vaultStore.vaultAmount,
               destination: vaultStore.destination,
               manualVaultId: vaultStore.manualVaultId,
               selectedVaultId: vaultStore.selectedVaultId,
               selectedVaultSequence: vaultStore.selectedVaultSequence,
               manuallyFetchedVault: vaultStore.manuallyFetchedVault,
          };

          fields[field]?.set(value);
     };

     beforeEach(async () => {
          currencyStore = {};

          amountValidator = {
               isVaultAmountInvalid: jasmine.createSpy('isVaultAmountInvalid').and.returnValue(false),
          };

          txUi = {};

          trustlineCurrency = {};

          vaultStore = {
               vaultAction: signal<'deposit' | 'withdraw'>('deposit'),
               vaultAmount: signal(''),
               destination: signal(''),
               manualVaultId: signal(''),
               selectedVaultId: signal<string | null>(null),
               selectedVaultSequence: signal<number | null>(null),
               existingVaults: signal<any[]>([]),
               manuallyFetchedVault: signal<any | null>(null),
               setField: jasmine.createSpy('setField').and.callFake(setVaultField),
          };

          vaultViewModel = {
               activeTab: signal('deposit'),
               selectedDestinationAddress: signal(''),
               destinationSearchQuery: signal(''),
               destinationItems: signal<any[]>([]),
               selectedDestinationItem: signal<any | null>(null),
          };

          vaultUtil = {
               vaultItemsForDeposit: jasmine.createSpy('vaultItemsForDeposit').and.callFake((vaults: any[]) =>
                    vaults.map((vault: any) => ({
                         id: vault.index || vault.id,
                         label: `Vault ${vault.index || vault.id}`,
                         detailFields: [],
                    }))
               ),
               formatVaultAmount: jasmine.createSpy('formatVaultAmount').and.returnValue('10'),
               getDisplayAddress: jasmine.createSpy('getDisplayAddress').and.callFake((address: string) => address),
               getAssetType: jasmine.createSpy('getAssetType').and.returnValue('XRP'),
               getAssetDetails: jasmine.createSpy('getAssetDetails').and.returnValue({
                    currency: 'XRP',
                    issuer: '',
                    mptId: '',
               }),
               checkMptAuthorization: jasmine.createSpy('checkMptAuthorization').and.resolveTo(true),
               validateClosedEndedVaultAction: jasmine.createSpy('validateClosedEndedVaultAction').and.returnValue(''),
          };

          walletManager = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue({
                    classicAddress: walletAddress,
               }),
          };

          accountConfiguratorStore = {
               getAll: jasmine.createSpy('getAll').and.returnValue({}),
          };

          vaultDepositValidator = {};

          toast = {
               error: jasmine.createSpy('error'),
               success: jasmine.createSpy('success'),
          };

          txEnvironment = {
               getValidatedEnvironment: jasmine.createSpy('getValidatedEnvironment').and.resolveTo({
                    client: {},
               }),
               prepareTxEnvironmentWithWallet: jasmine.createSpy('prepareTxEnvironmentWithWallet').and.resolveTo({
                    client: {},
                    accountInfo: {},
                    accountObjects: [],
                    fee: '10',
                    currentLedger: 100,
                    ledgerInfo: { lastIndex: 100 },
                    serverInfo: { result: { info: {} } },
                    wallet: {},
               }),
          };

          xrplCache = {
               getVaultInfo: jasmine.createSpy('getVaultInfo').and.resolveTo(null),
          };

          vaultCache = {
               setWalletAddress: jasmine.createSpy('setWalletAddress'),
               setVault: jasmine.createSpy('setVault'),
               getVault: jasmine.createSpy('getVault').and.returnValue(null),
          };

          xrplService = {
               getClient: jasmine.createSpy('getClient').and.resolveTo({}),
          };

          mptOrchestrator = {
               executeMptTx: jasmine.createSpy('executeMptTx').and.resolveTo({ success: true }),
          };

          mptStore = {
               existingMpts: signal<any[]>([]),
               getAll: jasmine.createSpy('getAll').and.returnValue({}),
          };

          mptUtil = {
               getIssuerFromMptId: jasmine.createSpy('getIssuerFromMptId').and.returnValue('rMptIssuer'),
          };

          xrplTxOptions = {
               getAll: jasmine.createSpy('getAll').and.returnValue({}),
               isSimulateEnabled: jasmine.createSpy('isSimulateEnabled').and.returnValue(false),
          };

          utils = {
               normalizeCurrencyCode: jasmine.createSpy('normalizeCurrencyCode').and.callFake((currency: string) => currency),
          };

          await TestBed.configureTestingModule({
               imports: [VaultDepositWithdrawComponent],
               providers: [
                    { provide: CurrencyStoreService, useValue: currencyStore },
                    { provide: AmountValidatorService, useValue: amountValidator },
                    { provide: TransactionDropdownService, useValue: {} },
                    { provide: TransactionUiService, useValue: txUi },
                    { provide: TrustlineCurrencyService, useValue: trustlineCurrency },
                    { provide: CopyUtilService, useValue: {} },
                    { provide: UtilsService, useValue: utils },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptions },
                    { provide: VaultStoreService, useValue: vaultStore },
                    { provide: VaultViewModelService, useValue: vaultViewModel },
                    { provide: VaultUtilService, useValue: vaultUtil },
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: AccountConfiguratorStoreService, useValue: accountConfiguratorStore },
                    { provide: VaultDepositValidatorService, useValue: vaultDepositValidator },
                    { provide: ToastService, useValue: toast },
                    { provide: TxEnvironmentService, useValue: txEnvironment },
                    { provide: XrplCacheService, useValue: xrplCache },
                    { provide: VaultCacheService, useValue: vaultCache },
                    { provide: XrplService, useValue: xrplService },
                    { provide: MptOrchestratorServiceService, useValue: mptOrchestrator },
                    { provide: MptStoreService, useValue: mptStore },
                    { provide: MptUtilService, useValue: mptUtil },
               ],
          })
               .overrideComponent(VaultDepositWithdrawComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(VaultDepositWithdrawComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          fixture?.destroy();
     });

     // ---------------------------------------------------------------------
     // Initialization and inputs
     // ---------------------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should expose the active tab from the view model', () => {
          vaultViewModel.activeTab.set('withdraw');

          expect(component.activeTab).toBe('withdraw');
     });

     it('should expose the helper item constants', () => {
          expect(component.vaultActionHelperItems).toBeDefined();
          expect(component.vaultSelectorHelperItems).toBeDefined();
          expect(component.vaultAmountHelperItems).toBeDefined();
          expect(component.vaultDestinationHelperItems).toBeDefined();
     });

     it('should emit initial validation state', () => {
          const canSubmitSpy = jasmine.createSpy('canSubmit');
          const errorsSpy = jasmine.createSpy('errors');

          component.canDepositWithdrawChange.subscribe(canSubmitSpy);
          component.validationErrorsChange.subscribe(errorsSpy);

          fixture.detectChanges();

          expect(canSubmitSpy).toHaveBeenCalledWith(false);
          expect(errorsSpy).toHaveBeenCalled();
     });

     it('should set the wallet address in the vault cache when currentAddress changes', () => {
          fixture.componentRef.setInput('currentAddress', walletAddress);
          fixture.detectChanges();

          expect(vaultCache.setWalletAddress).toHaveBeenCalledWith(walletAddress);
     });

     it('should default the withdrawal destination to the current address', () => {
          vaultStore.vaultAction.set('withdraw');
          fixture.componentRef.setInput('currentAddress', walletAddress);
          fixture.detectChanges();

          expect(vaultStore.destination()).toBe(walletAddress);
          expect(vaultViewModel.selectedDestinationAddress()).toBe(walletAddress);
     });

     it('should not overwrite an existing withdrawal destination', () => {
          vaultStore.vaultAction.set('withdraw');
          vaultStore.destination.set(destinationAddress);

          fixture.componentRef.setInput('currentAddress', walletAddress);
          fixture.detectChanges();

          expect(vaultStore.destination()).toBe(destinationAddress);
     });

     it('should not set a default destination when the action is deposit', () => {
          vaultStore.vaultAction.set('deposit');
          fixture.componentRef.setInput('currentAddress', walletAddress);
          fixture.detectChanges();

          expect(vaultStore.destination()).toBe('');
     });

     // ---------------------------------------------------------------------
     // Basic helpers and action selection
     // ---------------------------------------------------------------------

     it('should parse numeric strings', () => {
          expect(component.parseFloat('12.5')).toBe(12.5);
          expect(component.parseFloat('not a number')).toBeNaN();
     });

     it('should expose the current vault action', () => {
          expect(component.vaultAction).toBe('deposit');

          vaultStore.vaultAction.set('withdraw');

          expect(component.vaultAction).toBe('withdraw');
     });

     it('should set the action to deposit and clear related fields', () => {
          vaultStore.vaultAmount.set('25');
          vaultStore.destination.set(destinationAddress);
          vaultViewModel.selectedDestinationAddress.set(destinationAddress);

          component.setVaultAction('deposit');

          expect(vaultStore.vaultAction()).toBe('deposit');
          expect(vaultStore.vaultAmount()).toBe('');
          expect(vaultStore.destination()).toBe('');
          expect(vaultViewModel.selectedDestinationAddress()).toBe('');
     });

     it('should set the action to withdraw and use the current address as destination', () => {
          fixture.componentRef.setInput('currentAddress', walletAddress);

          component.setVaultAction('withdraw');

          expect(vaultStore.vaultAction()).toBe('withdraw');
          expect(vaultStore.vaultAmount()).toBe('');
          expect(vaultStore.destination()).toBe(walletAddress);
          expect(vaultViewModel.selectedDestinationAddress()).toBe(walletAddress);
     });

     it('should leave the withdrawal destination empty when there is no current address', () => {
          fixture.componentRef.setInput('currentAddress', '');

          component.setVaultAction('withdraw');

          expect(vaultStore.vaultAction()).toBe('withdraw');
          expect(vaultStore.destination()).toBe('');
     });

     // ---------------------------------------------------------------------
     // Vault ID validation and manual lookup
     // ---------------------------------------------------------------------

     it('should reject an empty manual vault ID', () => {
          expect(component.isVaultIdValid()).toBe(false);
          expect(component.isVaultIdInvalid()).toBe(false);
     });

     it('should reject a non-hexadecimal vault ID', () => {
          vaultStore.manualVaultId.set('GHIJKL1234');

          expect(component.isVaultIdValid()).toBe(false);
          expect(component.isVaultIdInvalid()).toBe(true);
     });

     it('should reject a vault ID shorter than 10 characters', () => {
          vaultStore.manualVaultId.set('ABC123');

          expect(component.isVaultIdValid()).toBe(false);
          expect(component.isVaultIdInvalid()).toBe(true);
     });

     it('should accept a vault ID found in existing vaults', () => {
          vaultStore.manualVaultId.set(vaultId);
          vaultStore.existingVaults.set([makeVault()]);

          expect(component.isVaultIdValid()).toBe(true);
          expect(component.isVaultIdInvalid()).toBe(false);
     });

     it('should accept a vault ID matching the selected vault ID', () => {
          vaultStore.manualVaultId.set(vaultId);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.isVaultIdValid()).toBe(true);
     });

     it('should reject a valid-format ID that does not match a vault', () => {
          vaultStore.manualVaultId.set('1234567890');

          expect(component.isVaultIdValid()).toBe(false);
          expect(component.isVaultIdInvalid()).toBe(true);
     });

     it('should clear manual selection fields when the manual ID is cleared', async () => {
          await component.onManualVaultIdChange('');

          expect(vaultStore.manualVaultId()).toBe('');
          expect(vaultStore.selectedVaultId()).toBeNull();
          expect(vaultStore.selectedVaultSequence()).toBeNull();
          expect(vaultStore.vaultAmount()).toBe('');
          expect(vaultStore.manuallyFetchedVault()).toBeNull();
          expect(component.manualVaultEntry()).toBe(false);
          expect(component.vaultFetchError()).toBeNull();
          expect(component.isLoadingVault()).toBe(false);
     });

     it('should set a format error for a non-hexadecimal manual ID', async () => {
          await component.onManualVaultIdChange('INVALID-ID');

          expect(vaultStore.manualVaultId()).toBe('INVALID-ID');
          expect(component.manualVaultEntry()).toBe(true);
          expect(component.vaultFetchError()).toBe('Invalid Vault ID format - must be hexadecimal');
          expect(component.isLoadingVault()).toBe(false);
     });

     it('should not fetch a valid hexadecimal ID that is too short', async () => {
          await component.onManualVaultIdChange('ABC123');

          expect(component.vaultFetchError()).toBeNull();
          expect(txEnvironment.getValidatedEnvironment).not.toHaveBeenCalled();
          expect(component.isLoadingVault()).toBe(false);
     });

     it('should select a locally stored vault without fetching from the ledger', async () => {
          vaultStore.existingVaults.set([makeVault()]);

          await component.onManualVaultIdChange(vaultId);

          expect(vaultStore.selectedVaultId()).toBe(vaultId);
          expect(vaultStore.selectedVaultSequence()).toBe(12);
          expect(component.vaultFetchError()).toBeNull();
          expect(txEnvironment.getValidatedEnvironment).not.toHaveBeenCalled();
          expect(component.isLoadingVault()).toBe(false);
     });

     it('should report a network connection error when no client is available', async () => {
          txEnvironment.getValidatedEnvironment.and.resolveTo(null);

          await component.onManualVaultIdChange(vaultId);

          expect(component.vaultFetchError()).toBe('Unable to connect to network');
          expect(component.isLoadingVault()).toBe(false);
     });

     it('should report when the vault cannot be found on the ledger', async () => {
          xrplCache.getVaultInfo.and.resolveTo(null);

          await component.onManualVaultIdChange(vaultId);

          expect(xrplCache.getVaultInfo).toHaveBeenCalled();
          expect(component.vaultFetchError()).toBe('Vault not found on ledger');
          expect(component.isLoadingVault()).toBe(false);
     });

     it('should reject a private vault owned by another account', async () => {
          xrplCache.getVaultInfo.and.resolveTo({
               result: {
                    vault: {
                         index: vaultId,
                         Flags: 0x00010000,
                         Owner: destinationAddress,
                         Asset: 'XRP',
                    },
               },
          });

          fixture.componentRef.setInput('currentAddress', walletAddress);

          await component.onManualVaultIdChange(vaultId);

          expect(component.vaultFetchError()).toBe('This vault is private and you are not the owner');
          expect(vaultStore.manuallyFetchedVault()).toBeNull();
     });

     it('should accept a private vault owned by the current account', async () => {
          xrplCache.getVaultInfo.and.resolveTo({
               result: {
                    vault: {
                         index: vaultId,
                         Flags: 0x00010000,
                         Owner: walletAddress,
                         Asset: 'XRP',
                         AssetsMaximum: '100',
                         AssetsAvailable: '50',
                         AssetsTotal: '50',
                         Sequence: 8,
                    },
               },
          });

          fixture.componentRef.setInput('currentAddress', walletAddress);

          await component.onManualVaultIdChange(vaultId);

          expect(vaultStore.selectedVaultId()).toBe(vaultId);
          expect(vaultStore.manuallyFetchedVault()).toEqual(
               jasmine.objectContaining({
                    id: vaultId,
                    index: vaultId,
                    owner: walletAddress,
               })
          );
          expect(vaultCache.setVault).toHaveBeenCalled();
          expect(component.vaultFetchError()).toBeNull();
     });

     it('should map and store a vault fetched from the ledger', async () => {
          xrplCache.getVaultInfo.and.resolveTo({
               result: {
                    vault: {
                         index: vaultId,
                         Sequence: 9,
                         Account: walletAddress,
                         Asset: 'XRP',
                         AssetsMaximum: { value: '100' },
                         AssetsAvailable: 50,
                         AssetsTotal: '75',
                         Flags: 0,
                         Shares: [],
                    },
               },
          });

          await component.onManualVaultIdChange(vaultId);

          expect(vaultStore.selectedVaultId()).toBe(vaultId);
          expect(vaultStore.selectedVaultSequence()).toBe(9);
          expect(vaultStore.manuallyFetchedVault()).toEqual(
               jasmine.objectContaining({
                    id: vaultId,
                    index: vaultId,
                    amount: '100',
                    AssetsAvailable: '50',
                    AssetsTotal: '75',
               })
          );
          expect(vaultCache.setVault).toHaveBeenCalledWith(vaultId, jasmine.objectContaining({ id: vaultId }));
          expect(component.vaultFetchError()).toBeNull();
          expect(component.isLoadingVault()).toBe(false);
     });

     it('should support SendMax as the vault asset', async () => {
          xrplCache.getVaultInfo.and.resolveTo({
               result: {
                    vault: {
                         index: vaultId,
                         Sequence: 10,
                         Account: walletAddress,
                         SendMax: { currency: 'USD', issuer: destinationAddress },
                         AssetsMaximum: '100',
                    },
               },
          });

          await component.onManualVaultIdChange(vaultId);

          expect(vaultStore.selectedVaultId()).toBe(vaultId);
          expect(vaultStore.manuallyFetchedVault()?.Asset).toEqual({
               currency: 'USD',
               issuer: destinationAddress,
          });
     });

     it('should handle errors thrown during manual vault lookup', async () => {
          xrplCache.getVaultInfo.and.rejectWith(new Error('Ledger request failed'));

          spyOn(console, 'error');

          await component.onManualVaultIdChange(vaultId);

          expect(component.vaultFetchError()).toBe('Ledger request failed');
          expect(component.isLoadingVault()).toBe(false);
          expect(console.error).toHaveBeenCalled();
     });

     // ---------------------------------------------------------------------
     // Vault lists and selection
     // ---------------------------------------------------------------------

     it('should return deposit vault items using all existing vaults', () => {
          const vaults = [makeVault()];
          vaultStore.existingVaults.set(vaults);
          vaultStore.vaultAction.set('deposit');

          const result = component.vaultItems();

          expect(vaultUtil.vaultItemsForDeposit).toHaveBeenCalledWith(vaults);
          expect(result.length).toBe(1);
     });

     it('should filter withdrawal vaults to participating vaults', () => {
          const participating = makeVault({ id: 'PARTICIPATING', isParticipating: true });
          const notParticipating = makeVault({ id: 'OTHER', owner: destinationAddress, Account: destinationAddress });

          vaultStore.existingVaults.set([participating, notParticipating]);
          vaultStore.vaultAction.set('withdraw');

          component.vaultItems();

          expect(vaultUtil.vaultItemsForDeposit).toHaveBeenCalledWith([participating]);
     });

     it('should include withdrawal vaults where the current wallet owns shares', () => {
          const shareVault = makeVault({
               id: 'SHAREVAULT',
               owner: destinationAddress,
               Shares: [{ Holder: walletAddress, MPTAmount: '10' }],
          });

          vaultStore.existingVaults.set([shareVault]);
          vaultStore.vaultAction.set('withdraw');

          component.vaultItems();

          expect(vaultUtil.vaultItemsForDeposit).toHaveBeenCalledWith([shareVault]);
     });

     it('should match share holder addresses case-insensitively', () => {
          const shareVault = makeVault({
               id: 'SHAREVAULT',
               owner: destinationAddress,
               Shares: [{ Account: walletAddress.toLowerCase(), Amount: '10' }],
          });

          vaultStore.existingVaults.set([shareVault]);
          vaultStore.vaultAction.set('withdraw');

          component.vaultItems();

          expect(vaultUtil.vaultItemsForDeposit).toHaveBeenCalledWith([shareVault]);
     });

     it('should include vaults owned by the selected wallet', () => {
          const ownedVault = makeVault({
               id: 'OWNED',
               owner: walletAddress,
               Shares: [],
          });

          vaultStore.existingVaults.set([ownedVault]);
          vaultStore.vaultAction.set('withdraw');

          component.vaultItems();

          expect(vaultUtil.vaultItemsForDeposit).toHaveBeenCalledWith([ownedVault]);
     });

     it('should support the selected wallet address fallback', () => {
          walletManager.getSelectedWallet.and.returnValue({ address: walletAddress });

          const ownedVault = makeVault({
               owner: walletAddress,
               Shares: [],
          });

          vaultStore.existingVaults.set([ownedVault]);
          vaultStore.vaultAction.set('withdraw');

          component.vaultItems();

          expect(vaultUtil.vaultItemsForDeposit).toHaveBeenCalledWith([ownedVault]);
     });

     it('should clear selection when a null vault is selected', () => {
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.selectedVaultSequence.set(12);
          vaultStore.vaultAmount.set('25');

          component.onVaultSelected(null);

          expect(vaultStore.manualVaultId()).toBe('');
          expect(vaultStore.selectedVaultId()).toBeNull();
          expect(vaultStore.selectedVaultSequence()).toBeNull();
          expect(vaultStore.vaultAmount()).toBe('');
          expect(component.manualVaultEntry()).toBe(false);
     });

     it('should clear selection when a selected item has no ID', () => {
          vaultStore.selectedVaultId.set(vaultId);

          component.onVaultSelected({ id: '', display: 'No ID' } as any);

          expect(vaultStore.selectedVaultId()).toBeNull();
          expect(vaultStore.selectedVaultSequence()).toBeNull();
          expect(vaultStore.vaultAmount()).toBe('');
     });

     it('should select an existing vault and clear amount and destination', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.vaultAmount.set('25');
          vaultStore.destination.set(destinationAddress);

          component.onVaultSelected({ id: vaultId, display: 'Vault' } as any);

          expect(vaultStore.selectedVaultId()).toBe(vaultId);
          expect(vaultStore.selectedVaultSequence()).toBe(12);
          expect(vaultStore.vaultAmount()).toBe('');
          expect(vaultStore.destination()).toBe('');
     });

     it('should not select an item that is not in existing vaults', () => {
          component.onVaultSelected({ id: vaultId, display: 'Vault' } as any);

          expect(vaultStore.selectedVaultId()).toBeNull();
     });

     it('should return null when no vault is selected', () => {
          expect(component.selectedVaultItem()).toBeNull();
          expect(component.getSelectedVault()).toBeNull();
     });

     it('should return a selected vault from existing vaults', () => {
          const vault = makeVault();
          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getSelectedVault()).toBe(vault);
     });

     it('should fall back to the manually fetched vault', () => {
          const vault = makeVault();
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.manuallyFetchedVault.set(vault);

          expect(component.getSelectedVault()).toBe(vault);
     });

     it('should fall back to the vault cache', () => {
          const vault = makeVault();
          vaultStore.selectedVaultId.set(vaultId);
          vaultCache.getVault.and.returnValue(vault);

          expect(component.getSelectedVault()).toBe(vault);
          expect(vaultCache.getVault).toHaveBeenCalledWith(vaultId);
     });

     it('should return null when the selected vault is not found anywhere', () => {
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getSelectedVault()).toBeNull();
     });

     it('should return the selected dropdown item for a deposit', () => {
          const vault = makeVault();
          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAction.set('deposit');

          expect(component.selectedVaultItem()).toEqual(
               jasmine.objectContaining({
                    id: vaultId,
                    label: `Vault ${vaultId}`,
               })
          );
     });

     it('should append deposited and available balance details for a withdrawal', () => {
          const vault = makeVault({
               Shares: [{ Account: walletAddress, MPTAmount: '2500000' }],
               AssetsAvailable: '60000000',
          });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAction.set('withdraw');

          const result = component.selectedVaultItem();

          expect((result as any)?.detailFields).toEqual(
               jasmine.arrayContaining([
                    { label: 'Deposited by You', value: '2.5 XRP' },
                    { label: 'Available to Withdraw', value: '0.6 XRP' },
               ])
          );
     });

     it('should return a display item for a manually fetched vault', () => {
          const vault = makeVault({
               owner: 'r123456789012345678901234567890',
               Account: 'r123456789012345678901234567890',
          });

          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.manuallyFetchedVault.set(vault);
          vaultStore.vaultAction.set('deposit');

          const result = component.selectedVaultItem();

          expect(result).toEqual(
               jasmine.objectContaining({
                    id: vaultId,
                    label: `Vault ${vaultId.slice(0, 8)}... - 10`,
                    secondaryLabel: 'Owner: r12345...567890',
                    display: '10 (r12345...567890)',
                    detailFields: [],
               })
          );
          expect(vaultUtil.formatVaultAmount).toHaveBeenCalled();
     });

     it('should include withdrawal detail fields for a manually fetched vault', () => {
          const vault = makeVault({
               Shares: [{ Account: walletAddress, MPTAmount: '2500000' }],
               AssetsAvailable: '60000000',
          });

          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.manuallyFetchedVault.set(vault);
          vaultStore.vaultAction.set('withdraw');

          const result = component.selectedVaultItem();

          expect((result as any)?.detailFields).toEqual(
               jasmine.arrayContaining([
                    { label: 'Vault ID', value: vaultId },
                    { label: 'Vault Owner', value: walletAddress },
                    { label: 'Deposited by You', value: '2.5 XRP' },
                    { label: 'Available to Withdraw', value: '0.6 XRP' },
               ])
          );
     });

     // ---------------------------------------------------------------------
     // Selected vault display values
     // ---------------------------------------------------------------------

     it('should return N/A when there is no selected vault maximum amount', () => {
          expect(component.selectedVaultMaximumAmount()).toBe('N/A');
     });

     it('should return N/A when there is no selected vault total assets', () => {
          expect(component.selectedVaultTotalAssets()).toBe('N/A');
     });

     it('should return zero when there is no selected vault available balance', () => {
          expect(component.selectedVaultAvailableBalance()).toBe('0');
     });

     it('should return zero when there is no selected vault deposited balance', () => {
          expect(component.selectedVaultDepositedBalance()).toBe('0');
     });

     it('should return zero when there is no selected vault available balance with unit', () => {
          expect(component.selectedVaultAvailableBalanceWithUnit()).toBe('0');
     });

     it('should return the default balance label when there is no selected vault', () => {
          expect(component.selectedVaultBalanceLabel()).toBe('Available Balance');
     });

     it('should return the participating balance label', () => {
          vaultStore.existingVaults.set([makeVault({ isParticipating: true })]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultBalanceLabel()).toBe('Your Vault Balance');
     });

     it('should format XRP maximum and total values from drops', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultMaximumAmount()).toBe('1 XRP');
          expect(component.selectedVaultTotalAssets()).toBe('0.4 XRP');
     });

     it('should format MPT maximum and total values', () => {
          const vault = makeVault({
               Asset: { mpt_issuance_id: 'MPT123' },
               AssetsMaximum: '1000',
               AssetsTotal: '400',
          });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultMaximumAmount()).toBe('1000 MPT');
          expect(component.selectedVaultTotalAssets()).toBe('400 MPT');
     });

     it('should format IOU maximum and total values', () => {
          const vault = makeVault({
               Asset: { currency: 'USD', issuer: destinationAddress },
               AssetsMaximum: '100',
               AssetsTotal: '40',
          });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultMaximumAmount()).toBe('100 USD');
          expect(component.selectedVaultTotalAssets()).toBe('40 USD');
          expect(utils.normalizeCurrencyCode).toHaveBeenCalledWith('USD');
     });

     it('should return raw values when the asset is not recognized', () => {
          const vault = makeVault({
               Asset: {},
               AssetsMaximum: '100',
               AssetsTotal: '40',
          });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultMaximumAmount()).toBe('100');
          expect(component.selectedVaultTotalAssets()).toBe('40');
     });

     it('should return the participating vault share balance', () => {
          const vault = makeVault({
               isParticipating: true,
               mySharesBalance: '2500000',
          });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultAvailableBalance()).toBe('0.025');
     });

     it('should use the held MPT balance when a participating share balance is absent', () => {
          const vault = makeVault({
               isParticipating: true,
               shareMPTID: 'SHARE123',
               mySharesBalance: undefined,
          });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);
          mptStore.existingMpts.set([{ mpt_issuance_id: 'SHARE123', MPTAmount: '75' }]);

          expect(component.selectedVaultAvailableBalance()).toBe('75');
     });

     it('should use held MPT balance aliases when matching the share issuance ID', () => {
          const vault = makeVault({
               isParticipating: true,
               shareMPTID: 'SHARE123',
               mySharesBalance: undefined,
          });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);
          mptStore.existingMpts.set([{ MPTokenIssuanceID: 'SHARE123', balance: '80' }]);

          expect(component.selectedVaultAvailableBalance()).toBe('80');
     });

     it('should calculate available balance from total minus withdrawn when AssetsAvailable is absent', () => {
          const vault = makeVault({
               Asset: { currency: 'USD', issuer: destinationAddress },
               AssetsAvailable: undefined,
               AssetsTotal: '100',
               AssetsWithdrawn: '25',
          });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultAvailableBalance()).toBe('75');
     });

     it('should return the deposited balance from the matching wallet share', () => {
          const vault = makeVault({
               Shares: [{ Account: walletAddress, MPTAmount: '125' }],
          });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultDepositedBalance()).toBe('0.000125 XRP');
     });

     it('should use the participating wallet share balance for deposited balance', () => {
          const vault = makeVault({
               isParticipating: true,
               mySharesBalance: '1000000',
          });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultDepositedBalance()).toBe('0.01 XRP');
     });

     it('should return unlimited available space when maximum is zero', () => {
          vaultStore.existingVaults.set([makeVault({ AssetsMaximum: '0' })]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultAvailableSpace()).toBe('Unlimited');
     });

     it('should calculate available space for a capped vault', () => {
          vaultStore.existingVaults.set([
               makeVault({
                    Asset: { currency: 'USD', issuer: destinationAddress },
                    AssetsMaximum: '100',
                    AssetsTotal: '40',
               }),
          ]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultAvailableSpace()).toBe('60');
     });

     it('should delegate asset type and asset details to the vault utility service', () => {
          const vault = makeVault();
          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getAssetType()).toBe('XRP');
          expect(component.getAssetDetails()).toEqual({
               currency: 'XRP',
               issuer: '',
               mptId: '',
          });

          expect(vaultUtil.getAssetType).toHaveBeenCalledWith(vault);
          expect(vaultUtil.getAssetDetails).toHaveBeenCalledWith(vault);
     });

     it('should return the display owner for the selected vault', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultOwner()).toBe(walletAddress);
          expect(vaultUtil.getDisplayAddress).toHaveBeenCalledWith(walletAddress);
     });

     // ---------------------------------------------------------------------
     // Amount and destination handlers
     // ---------------------------------------------------------------------

     it('should update the vault amount through its setter', () => {
          component.vaultAmount = '25';

          expect(vaultStore.vaultAmount()).toBe('25');
     });

     it('should expose the vault amount getter', () => {
          vaultStore.vaultAmount.set('50');

          expect(component.vaultAmount).toBe('50');
     });

     it('should clear the amount through clearField', () => {
          vaultStore.vaultAmount.set('25');

          component.clearField('vaultAmount');

          expect(vaultStore.vaultAmount()).toBe('');
     });

     it('should reset the action to deposit through clearField', () => {
          vaultStore.vaultAction.set('withdraw');

          component.clearField('vaultAction');

          expect(vaultStore.vaultAction()).toBe('deposit');
     });

     it('should set a selected destination and emit the item', () => {
          const item = { id: destinationAddress, display: 'Destination' };

          const destinationSpy = jasmine.createSpy('destination');
          component.destinationChange.subscribe(destinationSpy);

          component.onDestinationChange(item as any);

          expect(vaultStore.destination()).toBe(destinationAddress);
          expect(vaultViewModel.selectedDestinationAddress()).toBe(destinationAddress);
          expect(destinationSpy).toHaveBeenCalledWith(item);
     });

     it('should clear the destination when null is selected', () => {
          const destinationSpy = jasmine.createSpy('destination');
          component.destinationChange.subscribe(destinationSpy);

          vaultStore.destination.set(destinationAddress);
          vaultViewModel.selectedDestinationAddress.set(destinationAddress);

          component.onDestinationChange(null);

          expect(vaultStore.destination()).toBe('');
          expect(vaultViewModel.selectedDestinationAddress()).toBe('');
          expect(destinationSpy).toHaveBeenCalledWith(null);
     });

     it('should update the destination search query and emit it', () => {
          const searchSpy = jasmine.createSpy('search');
          component.searchQueryChange.subscribe(searchSpy);

          component.onSearchQueryChange('wallet');

          expect(vaultViewModel.destinationSearchQuery()).toBe('wallet');
          expect(searchSpy).toHaveBeenCalledWith('wallet');
     });

     it('should expose destination items and the selected destination item', () => {
          const items = [{ id: destinationAddress, display: 'Destination' }];
          const selected = items[0];

          vaultViewModel.destinationItems.set(items);
          vaultViewModel.selectedDestinationItem.set(selected);

          expect(component.destinationItems).toBe(items as any);
          expect(component.selectedDestinationItem).toBe(selected as any);
     });

     it('should clear the destination when a null destination item is selected', () => {
          vaultStore.destination.set(destinationAddress);
          vaultViewModel.selectedDestinationAddress.set(destinationAddress);

          component.onDestinationItemSelected(null);

          expect(vaultStore.destination()).toBe('');
          expect(vaultViewModel.selectedDestinationAddress()).toBe('');
     });

     it('should accept a valid XRPL destination item', () => {
          const item = { id: destinationAddress, display: 'Destination' };
          const destinationSpy = jasmine.createSpy('destination');
          component.destinationChange.subscribe(destinationSpy);

          component.onDestinationItemSelected(item as any);

          expect(vaultStore.destination()).toBe(destinationAddress);
          expect(vaultViewModel.selectedDestinationAddress()).toBe(destinationAddress);
          expect(destinationSpy).toHaveBeenCalledWith(item);
     });

     it('should ignore an invalid XRPL destination item', () => {
          vaultStore.destination.set('');
          const destinationSpy = jasmine.createSpy('destination');
          component.destinationChange.subscribe(destinationSpy);

          component.onDestinationItemSelected({ id: 'invalid-address' } as any);

          expect(vaultStore.destination()).toBe('');
          expect(destinationSpy).not.toHaveBeenCalled();
     });

     it('should update destination validity', () => {
          component.onDestinationValidationChange(true);

          expect(component.isDestinationValid()).toBe(true);

          component.onDestinationValidationChange(false);

          expect(component.isDestinationValid()).toBe(false);
     });

     // ---------------------------------------------------------------------
     // Amount validation and canDepositWithdraw
     // ---------------------------------------------------------------------

     it('should reject an empty amount', () => {
          vaultStore.vaultAmount.set('');

          expect(component.isAmountValid()).toBe(false);
          expect(component.isAmountInvalid()).toBe(false);
     });

     it('should return valid when the amount validator accepts the amount', () => {
          vaultStore.vaultAmount.set('10');
          amountValidator.isVaultAmountInvalid.and.returnValue(false);

          expect(component.isAmountValid()).toBe(true);
          expect(component.isAmountInvalid()).toBe(false);
          expect(amountValidator.isVaultAmountInvalid).toHaveBeenCalledWith('vaultAmount');
     });

     it('should return invalid when the amount validator rejects the amount', () => {
          vaultStore.vaultAmount.set('abc');
          amountValidator.isVaultAmountInvalid.and.returnValue(true);

          expect(component.isAmountValid()).toBe(false);
          expect(component.isAmountInvalid()).toBe(true);
     });

     it('should not allow an action without a selected vault', () => {
          vaultStore.selectedVaultId.set(null);
          vaultStore.vaultAmount.set('10');

          expect(component.canDepositWithdraw()).toBe(false);
     });

     it('should not allow an action when the amount is empty', () => {
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAmount.set('');

          expect(component.canDepositWithdraw()).toBe(false);
     });

     it('should not allow an action when the amount validator rejects the amount', () => {
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAmount.set('abc');
          amountValidator.isVaultAmountInvalid.and.returnValue(true);

          expect(component.canDepositWithdraw()).toBe(false);
     });

     it('should allow a valid deposit within the available space', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAction.set('deposit');
          vaultStore.vaultAmount.set('0.5');

          expect(component.canDepositWithdraw()).toBe(true);
     });

     it('should reject a deposit exceeding available space', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAction.set('deposit');
          vaultStore.vaultAmount.set('1');

          expect(component.canDepositWithdraw()).toBe(false);
     });

     it('should allow a valid withdrawal within the available balance', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAction.set('withdraw');
          vaultStore.vaultAmount.set('0.5');

          expect(component.canDepositWithdraw()).toBe(true);
     });

     it('should reject a withdrawal exceeding the available balance', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAction.set('withdraw');
          vaultStore.vaultAmount.set('0.7');

          expect(component.canDepositWithdraw()).toBe(false);
     });

     it('should reject a withdrawal with a destination that has not been validated', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAction.set('withdraw');
          vaultStore.vaultAmount.set('0.5');
          vaultStore.destination.set(destinationAddress);
          component.isDestinationValid.set(false);

          expect(component.canDepositWithdraw()).toBe(false);
     });

     it('should allow a withdrawal with a validated destination', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAction.set('withdraw');
          vaultStore.vaultAmount.set('0.5');
          vaultStore.destination.set(destinationAddress);
          component.isDestinationValid.set(true);

          expect(component.canDepositWithdraw()).toBe(true);
     });

     it('should allow a withdrawal when no destination is provided', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAction.set('withdraw');
          vaultStore.vaultAmount.set('0.5');
          vaultStore.destination.set('');

          expect(component.canDepositWithdraw()).toBe(true);
     });

     it('should reject an action when the closed-ended vault date validator returns an error', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAmount.set('0.5');
          vaultUtil.validateClosedEndedVaultAction.and.returnValue('Vault is not in an active phase.');

          expect(component.canDepositWithdraw()).toBe(false);
     });

     // ---------------------------------------------------------------------
     // Validation messages and search state
     // ---------------------------------------------------------------------

     it('should not show the required field errors before validation is enabled', () => {
          fixture.componentRef.setInput('showValidationErrors', false);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).not.toContain('Please select a vault.');
          expect(component.validationErrorMessages()).not.toContain('Please enter an amount.');
     });

     it('should show the vault and amount required errors when validation is enabled', () => {
          fixture.componentRef.setInput('showValidationErrors', true);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain('Please select a vault.');
          expect(component.validationErrorMessages()).toContain('Please enter an amount.');
     });

     it('should show an invalid amount format error when validation is enabled', () => {
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAmount.set('not-a-number');
          amountValidator.isVaultAmountInvalid.and.returnValue(true);

          fixture.componentRef.setInput('showValidationErrors', true);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain('Invalid amount format.');
     });

     it('should show an invalid destination error for a withdrawal with an unvalidated destination', () => {
          vaultStore.vaultAction.set('withdraw');
          vaultStore.destination.set(destinationAddress);
          component.isDestinationValid.set(false);

          fixture.componentRef.setInput('showValidationErrors', true);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain('Please enter a valid destination address.');
     });

     it('should not show a destination error for a withdrawal without a destination', () => {
          vaultStore.vaultAction.set('withdraw');
          vaultStore.destination.set('');

          fixture.componentRef.setInput('showValidationErrors', true);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).not.toContain('Please enter a valid destination address.');
     });

     it('should show the available space error for a deposit exceeding the vault limit', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAction.set('deposit');
          vaultStore.vaultAmount.set('2');

          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain('Amount exceeds available space of 0.6.');
     });

     it('should show the available balance error for a withdrawal exceeding the balance', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAction.set('withdraw');
          vaultStore.vaultAmount.set('0.7');

          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain('Amount exceeds available balance of 0.6.');
     });

     it('should show the manual vault ID format error when the ID is invalid', () => {
          vaultStore.manualVaultId.set('INVALID');
          fixture.componentRef.setInput('showValidationErrors', false);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain('Vault ID must be hexadecimal and at least 10 characters.');
     });

     it('should show the manual vault fetch error when one exists', () => {
          vaultStore.manualVaultId.set(vaultId);
          component.vaultFetchError.set('Vault not found on ledger');

          expect(component.validationErrorMessages()).toContain('Vault not found on ledger');
     });

     it('should show a vault search error when an interacted search is invalid', () => {
          component.handleVaultSearchQueryChange('missing vault');
          component.onVaultSearchValidationChange(false);

          expect(component.validationErrorMessages()).toContain('No matching vault found.');
     });

     it('should trim the vault search query', () => {
          component.handleVaultSearchQueryChange('  test vault  ');

          expect(component.validationErrorMessages()).toContain('No matching vault found.');
     });

     it('should not show a vault search error for an empty query', () => {
          component.handleVaultSearchQueryChange('   ');
          component.onVaultSearchValidationChange(false);

          expect(component.validationErrorMessages()).not.toContain('No matching vault found.');
     });

     it('should not show a vault search error when the search is valid', () => {
          component.handleVaultSearchQueryChange('vault');
          component.onVaultSearchValidationChange(true);

          expect(component.validationErrorMessages()).not.toContain('No matching vault found.');
     });

     it('should expose whether validation errors exist', () => {
          fixture.componentRef.setInput('showValidationErrors', true);
          fixture.detectChanges();

          expect(component.hasValidationErrors()).toBe(true);

          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAmount.set('10');
          fixture.componentRef.setInput('showValidationErrors', false);
          fixture.detectChanges();

          expect(component.hasValidationErrors()).toBe(false);
     });

     // ---------------------------------------------------------------------
     // MPT authorization
     // ---------------------------------------------------------------------

     it('should return false when there is no selected vault for MPT authorization validation', async () => {
          expect(await component.validateMptAuthorization({} as any)).toBe(false);
     });

     it('should return true when the selected vault does not use an MPT', async () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(await component.validateMptAuthorization({} as any)).toBe(true);
          expect(vaultUtil.checkMptAuthorization).not.toHaveBeenCalled();
     });

     it('should delegate MPT authorization validation to the vault utility service', async () => {
          const vault = makeVault({ Asset: { mpt_issuance_id: 'MPT123' } });
          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);
          fixture.componentRef.setInput('currentAddress', walletAddress);

          vaultUtil.checkMptAuthorization.and.resolveTo(false);

          expect(await component.validateMptAuthorization({} as any)).toBe(false);
          expect(vaultUtil.checkMptAuthorization).toHaveBeenCalledWith({}, 'MPT123', walletAddress);
     });

     it('should return false when the current wallet is not the MPT issuer', () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);
          fixture.componentRef.setInput('currentAddress', walletAddress);
          mptUtil.getIssuerFromMptId.and.returnValue('rDifferentIssuer');

          expect(component.isCurrentWalletMptIssuer()).toBe(false);
     });

     it('should identify the current wallet as the MPT issuer', () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);
          fixture.componentRef.setInput('currentAddress', walletAddress);
          mptUtil.getIssuerFromMptId.and.returnValue(walletAddress);

          expect(component.isCurrentWalletMptIssuer()).toBe(true);
     });

     it('should return false for issuer status when the selected vault is not an MPT vault', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.isCurrentWalletMptIssuer()).toBe(false);
          expect(mptUtil.getIssuerFromMptId).not.toHaveBeenCalled();
     });

     it('should set MPT authorization to null when the selected vault is not an MPT vault', async () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);
          component.isMptAuthorized.set(true);

          await component.checkMptAuthorizationStatus();

          expect(component.isMptAuthorized()).toBeNull();
     });

     it('should not check authorization when the current wallet is the MPT issuer', async () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);
          fixture.componentRef.setInput('currentAddress', walletAddress);
          mptUtil.getIssuerFromMptId.and.returnValue(walletAddress);

          await component.checkMptAuthorizationStatus();

          expect(component.isMptAuthorized()).toBe(false);
          expect(xrplService.getClient).not.toHaveBeenCalled();
     });

     it('should check and store MPT authorization status', async () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);
          fixture.componentRef.setInput('currentAddress', walletAddress);
          mptUtil.getIssuerFromMptId.and.returnValue('rDifferentIssuer');
          vaultUtil.checkMptAuthorization.and.resolveTo(true);

          await component.checkMptAuthorizationStatus();

          expect(xrplService.getClient).toHaveBeenCalled();
          expect(vaultUtil.checkMptAuthorization).toHaveBeenCalledWith({}, 'MPT123', walletAddress);
          expect(component.isMptAuthorized()).toBe(true);
     });

     it('should set MPT authorization to false when the status check fails', async () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);
          mptUtil.getIssuerFromMptId.and.returnValue('rDifferentIssuer');
          xrplService.getClient.and.rejectWith(new Error('Client unavailable'));

          spyOn(console, 'error');

          await component.checkMptAuthorizationStatus();

          expect(component.isMptAuthorized()).toBe(false);
          expect(console.error).toHaveBeenCalled();
     });

     it('should do nothing when checking authorization without a selected vault', async () => {
          await component.checkMptAuthorizationStatus();

          expect(xrplService.getClient).not.toHaveBeenCalled();
     });

     // ---------------------------------------------------------------------
     // MPT authorization transaction
     // ---------------------------------------------------------------------

     it('should show an error when authorizing without a selected vault', async () => {
          await component.authorizeMpt();

          expect(toast.error).toHaveBeenCalledWith('Select a vault before authorizing an MPT.', jasmine.anything());
          expect(mptOrchestrator.executeMptTx).not.toHaveBeenCalled();
     });

     it('should show an error when the selected vault does not use an MPT', async () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);

          await component.authorizeMpt();

          expect(toast.error).toHaveBeenCalledWith('The selected vault does not have an MPT asset.', jasmine.anything());
     });

     it('should show an error when the current wallet is the MPT issuer', async () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);
          fixture.componentRef.setInput('currentAddress', walletAddress);
          mptUtil.getIssuerFromMptId.and.returnValue(walletAddress);

          await component.authorizeMpt();

          expect(toast.error).toHaveBeenCalledWith('The MPT issuer cannot hold its own issuance. Select a different holder wallet to authorize it.', jasmine.anything());
     });

     it('should show an error when no wallet is selected', async () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);
          walletManager.getSelectedWallet.and.returnValue(null);
          mptUtil.getIssuerFromMptId.and.returnValue('rDifferentIssuer');

          await component.authorizeMpt();

          expect(toast.error).toHaveBeenCalledWith('No wallet selected', jasmine.anything());
          expect(component.isAuthorizingMpt()).toBe(false);
     });

     it('should execute the MPT authorization transaction successfully', async () => {
          const wallet = { classicAddress: walletAddress };
          const vault = makeVault({ Asset: { mpt_issuance_id: 'MPT123' } });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);
          walletManager.getSelectedWallet.and.returnValue(wallet);
          mptUtil.getIssuerFromMptId.and.returnValue('rDifferentIssuer');

          await component.authorizeMpt();

          expect(txEnvironment.prepareTxEnvironmentWithWallet).toHaveBeenCalledWith(
               wallet,
               jasmine.objectContaining({
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
               })
          );

          expect(mptOrchestrator.executeMptTx).toHaveBeenCalledWith(
               'authorizeMpt',
               jasmine.objectContaining({
                    mpt: jasmine.objectContaining({
                         mptIssuanceId: 'MPT123',
                         authAction: 'authorize',
                         destination: '',
                    }),
                    wallet,
               })
          );

          expect(component.isAuthorizingMpt()).toBe(false);
          expect(component.isMptAuthorized()).toBe(true);
     });

     it('should not perform a follow-up authorization check when simulation is enabled', async () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);
          mptUtil.getIssuerFromMptId.and.returnValue('rDifferentIssuer');
          xrplTxOptions.isSimulateEnabled.and.returnValue(true);

          await component.authorizeMpt();

          expect(mptOrchestrator.executeMptTx).toHaveBeenCalled();
          expect(xrplService.getClient).not.toHaveBeenCalled();
     });

     it('should show the orchestrator error when authorization fails', async () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);
          mptUtil.getIssuerFromMptId.and.returnValue('rDifferentIssuer');
          mptOrchestrator.executeMptTx.and.resolveTo({
               success: false,
               error: 'Authorization transaction failed',
          });

          await component.authorizeMpt();

          expect(toast.error).toHaveBeenCalledWith('Authorization transaction failed', jasmine.anything());
          expect(component.isAuthorizingMpt()).toBe(false);
     });

     it('should use the fallback error when the orchestrator returns no error', async () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);
          mptUtil.getIssuerFromMptId.and.returnValue('rDifferentIssuer');
          mptOrchestrator.executeMptTx.and.resolveTo({ success: false });

          await component.authorizeMpt();

          expect(toast.error).toHaveBeenCalledWith('Failed to authorize this MPT.', jasmine.anything());
     });

     it('should reject an incomplete transaction environment', async () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);
          mptUtil.getIssuerFromMptId.and.returnValue('rDifferentIssuer');
          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo({
               client: {},
               accountInfo: {},
               fee: '',
               ledgerInfo: { lastIndex: 100 },
               serverInfo: { result: { info: {} } },
          });

          await component.authorizeMpt();

          expect(toast.error).toHaveBeenCalledWith('Required XRPL network data is missing for MPT authorization.', jasmine.anything());
          expect(mptOrchestrator.executeMptTx).not.toHaveBeenCalled();
          expect(component.isAuthorizingMpt()).toBe(false);
     });

     it('should prevent concurrent MPT authorization requests', async () => {
          component.isAuthorizingMpt.set(true);

          await component.authorizeMpt();

          expect(txEnvironment.prepareTxEnvironmentWithWallet).not.toHaveBeenCalled();
          expect(mptOrchestrator.executeMptTx).not.toHaveBeenCalled();
     });

     it('should handle errors thrown during MPT authorization', async () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);
          mptUtil.getIssuerFromMptId.and.returnValue('rDifferentIssuer');
          txEnvironment.prepareTxEnvironmentWithWallet.and.rejectWith(new Error('Environment failed'));

          spyOn(console, 'error');

          await component.authorizeMpt();

          expect(toast.error).toHaveBeenCalledWith('Environment failed', jasmine.anything());
          expect(console.error).toHaveBeenCalled();
          expect(component.isAuthorizingMpt()).toBe(false);
     });

     it('should handle non-Error exceptions during MPT authorization', async () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);
          mptUtil.getIssuerFromMptId.and.returnValue('rDifferentIssuer');
          txEnvironment.prepareTxEnvironmentWithWallet.and.rejectWith('unexpected');

          spyOn(console, 'error');

          await component.authorizeMpt();

          expect(toast.error).toHaveBeenCalledWith('Failed to authorize MPT.', jasmine.anything());
          expect(component.isAuthorizingMpt()).toBe(false);
     });

     // ---------------------------------------------------------------------
     // Countdown and closed-ended vault validation
     // ---------------------------------------------------------------------

     it('should return an empty countdown for an elapsed Ripple timestamp', () => {
          const elapsed = Math.floor(Date.now() / 1000) - 946684800 - 10;

          expect(component.countdownToRipple(elapsed)).toBe('');
     });

     it('should format countdowns under one minute', () => {
          const now = Math.floor(Date.now() / 1000) - 946684800;

          expect(component.countdownToRipple(now + 45)).toBe('45s');
     });

     it('should format countdowns in minutes', () => {
          const now = Math.floor(Date.now() / 1000) - 946684800;

          expect(component.countdownToRipple(now + 120)).toBe('2m');
          expect(component.countdownToRipple(now + 125)).toBe('2m 5s');
     });

     it('should format countdowns in hours', () => {
          const now = Math.floor(Date.now() / 1000) - 946684800;

          expect(component.countdownToRipple(now + 3600)).toBe('1h');
          expect(component.countdownToRipple(now + 3660)).toBe('1h 1m');
     });

     it('should format countdowns in days', () => {
          const now = Math.floor(Date.now() / 1000) - 946684800;

          expect(component.countdownToRipple(now + 86400)).toBe('1d');
          expect(component.countdownToRipple(now + 90000)).toBe('1d 1h');
     });

     it('should return no closed-ended vault date error when no vault is selected', () => {
          expect(component.closedEndedVaultDateError()).toBe('');
     });

     it('should return no date error when the vault utility reports no error', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultUtil.validateClosedEndedVaultAction.and.returnValue('');

          expect(component.closedEndedVaultDateError()).toBe('');
     });

     it('should return the date error when no phase date exists', () => {
          const vault = makeVault({
               SubscriptionDate: undefined,
               subscriptionDate: undefined,
          });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultUtil.validateClosedEndedVaultAction.and.returnValue('Subscription phase is closed.');

          expect(component.closedEndedVaultDateError()).toBe('Subscription phase is closed.');
     });

     it('should append a countdown to a future phase date', () => {
          const rippleNow = Math.floor(Date.now() / 1000) - 946684800;
          const vault = makeVault({ SubscriptionDate: rippleNow + 125 });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultUtil.validateClosedEndedVaultAction.and.returnValue('Subscription phase is not open.');

          expect(component.closedEndedVaultDateError()).toBe('Subscription phase is not open. Time remaining: 2m 5s.');
     });

     it('should return the date error without a countdown for an elapsed phase date', () => {
          const rippleNow = Math.floor(Date.now() / 1000) - 946684800;
          const vault = makeVault({ SubscriptionDate: rippleNow - 10 });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultUtil.validateClosedEndedVaultAction.and.returnValue('Subscription phase is closed.');

          expect(component.closedEndedVaultDateError()).toBe('Subscription phase is closed.');
     });

     it('should use the redemption date for withdrawal countdowns', () => {
          const rippleNow = Math.floor(Date.now() / 1000) - 946684800;
          const vault = makeVault({ RedemptionDate: rippleNow + 60 });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultAction.set('withdraw');
          vaultUtil.validateClosedEndedVaultAction.and.returnValue('Redemption phase is not open.');

          expect(component.closedEndedVaultDateError()).toBe('Redemption phase is not open. Time remaining: 1m.');
     });

     it('should support nested ledger vault data when calculating the phase date', () => {
          const rippleNow = Math.floor(Date.now() / 1000) - 946684800;
          const vault = makeVault({
               result: {
                    vault: {
                         SubscriptionDate: rippleNow + 60,
                    },
               },
               SubscriptionDate: undefined,
          });

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultUtil.validateClosedEndedVaultAction.and.returnValue('Subscription phase is not open.');

          expect(component.closedEndedVaultDateError()).toContain('Time remaining: 1m.');
     });

     // ---------------------------------------------------------------------
     // Helper toggles and reset
     // ---------------------------------------------------------------------

     it('should toggle the action helper', () => {
          expect(component.showVaultActionHelper()).toBe(false);

          component.toggleActionHelper();

          expect(component.showVaultActionHelper()).toBe(true);

          component.toggleActionHelper();

          expect(component.showVaultActionHelper()).toBe(false);
     });

     it('should toggle the vault selector helper', () => {
          component.toggleVaultSelectorHelper();

          expect(component.showVaultSelectorHelper()).toBe(true);

          component.toggleVaultSelectorHelper();

          expect(component.showVaultSelectorHelper()).toBe(false);
     });

     it('should toggle the amount helper', () => {
          component.toggleAmountHelper();

          expect(component.showVaultAmountHelper()).toBe(true);

          component.toggleAmountHelper();

          expect(component.showVaultAmountHelper()).toBe(false);
     });

     it('should toggle the destination helper', () => {
          component.toggleDestinationHelper();

          expect(component.showVaultDestinationHelper()).toBe(true);

          component.toggleDestinationHelper();

          expect(component.showVaultDestinationHelper()).toBe(false);
     });

     it('should reset validation and manual entry state', () => {
          component.manualVaultEntry.set(true);
          component.resetValidationState();

          expect(component.manualVaultEntry()).toBe(false);
     });
});

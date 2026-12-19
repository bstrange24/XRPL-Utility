import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { AccountDelegateComponent } from './delegate.component';
import { WalletManagerService, Wallet } from '../../services/wallets/manager/wallet-manager.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { DelegateStoreService } from '../../services/delegate/delegate-store/delegate-store.service';
import { DelegateTransactionOrchestratorService } from '../../services/delegate/delegate-transaction-orchestrator/delegate-transaction-orchestrator.service';
import { DelegateTransactionViewModelService } from '../../services/delegate/delegate-transaction-view-model/delegate-transaction-view-model.service';
import { DelegateUtilService } from '../../services/delegate/delegate-util/delegate-util.service';
import { XrplTxOptionsStore } from '../shared/stores/xrpl-tx-options.store';
import { AccountConfiguratorStoreService } from '../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { UtilsService } from '../../services/utils/util-service/utils.service';
import { WalletsUtilService } from '../../services/wallets/wallets-util/wallets-util.service';
import { XrplCacheService } from '../../services/xrpl-cache/xrpl-cache.service';
import { AccountObjectsStoreService } from '../../services/shared/account-objects-store/account-objects-store.service';

describe('AccountDelegateComponent', () => {
     let fixture: ComponentFixture<AccountDelegateComponent>;
     let component: AccountDelegateComponent;
     let walletManager: any;
     let txUi: any;
     let dropdown: any;
     let txEnvironment: any;
     let toast: any;
     let rightPanel: any;
     let delegateStore: any;
     let viewModel: any;
     let delegateUtil: any;
     let orchestrator: any;
     let xrplOptions: any;

     const wallet: Wallet = {
          address: 'rWallet1',
          classicAddress: 'rWallet1',
          seed: 'sSeed',
          name: 'Wallet 1',
          balance: '100',
     };

     beforeEach(async () => {
          walletManager = {
               wallets: signal([wallet]),
               selectedIndex: signal(0),
               hasWallets: signal(true),
               currentWallet: signal(wallet),
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue(wallet),
               ensureWalletSelected: jasmine.createSpy('ensureWalletSelected').and.returnValue(true),
          };

          txUi = {
               currentStep: signal('idle'),
               warningMessage: '',
               clearAllOptionsAndMessages: jasmine.createSpy('clearAllOptionsAndMessages'),
               clearWarning: jasmine.createSpy('clearWarning'),
               setWarning: jasmine.createSpy('setWarning'),
               setError: jasmine.createSpy('setError'),
               setInfoMessage: jasmine.createSpy('setInfoMessage'),
               resetCurrentStepToIdle: jasmine.createSpy('resetCurrentStepToIdle'),
               disableAdditionalFields: jasmine.createSpy('disableAdditionalFields'),
               clearTxResultsHash: jasmine.createSpy('clearTxResultsHash'),
          };

          dropdown = {
               customDestinations: signal([]),
               allDestinations: jasmine.createSpy('allDestinations').and.returnValue(signal([])),
               destinationMap: jasmine.createSpy('destinationMap').and.returnValue(signal(new Map())),
               destinationItems: jasmine.createSpy('destinationItems').and.returnValue(signal([])),
               selectedDestinationItem: jasmine.createSpy('selectedDestinationItem').and.returnValue(signal(null)),
               filteredDestinations: jasmine.createSpy('filteredDestinations').and.returnValue(signal([])),
               destinationDisplay: jasmine.createSpy('destinationDisplay').and.returnValue(signal('')),
               setupAutoSelectOnValidTypedAddress: jasmine.createSpy('setupAutoSelectOnValidTypedAddress'),
               resetDestinationSignals: jasmine.createSpy('resetDestinationSignals'),
          };

          txEnvironment = {
               getValidatedEnvironment: jasmine.createSpy('getValidatedEnvironment').and.resolveTo({
                    wallet,
                    accountInfo: {},
                    accountObjects: [],
                    client: {},
               }),
               prepareTxEnvironmentWithWallet: jasmine.createSpy('prepareTxEnvironmentWithWallet').and.resolveTo({
                    wallet,
                    accountInfo: {},
                    accountObjects: [],
                    client: {},
               }),
          };

          toast = {
               error: jasmine.createSpy('error'),
               success: jasmine.createSpy('success'),
          };

          rightPanel = {
               setPanel: jasmine.createSpy('setPanel'),
               clearPanel: jasmine.createSpy('clearPanel'),
          };

          delegateStore = {
               selected: signal(new Set<number>()),
               destination: signal(''),
               existingDelegations: signal([]),
               actions: signal([]),
               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    if (field in delegateStore) {
                         delegateStore[field].set(value);
                    }
               }),
               getAll: jasmine.createSpy('getAll').and.returnValue({}),
          };

          viewModel = {
               activeTab: signal('delegateCreate'),
               infoData: jasmine.createSpy('infoData').and.returnValue({ delegationCount: 0 }),
          };

          delegateUtil = {
               getExistingDelegations: jasmine.createSpy('getExistingDelegations'),
               getSelectedActionIds: jasmine.createSpy('getSelectedActionIds').and.returnValue(new Set([1, 2])),
          };

          orchestrator = {
               executeDelegateTx: jasmine.createSpy('executeDelegateTx').and.resolveTo({ success: true, hash: 'txHash' }),
          };

          xrplOptions = {
               reset: jasmine.createSpy('reset'),
               getAll: jasmine.createSpy('getAll').and.returnValue({}),
               setField: jasmine.createSpy('setField'),
          };

          await TestBed.configureTestingModule({
               imports: [AccountDelegateComponent],
               providers: [
                    provideNoopAnimations(),
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: TransactionUiService, useValue: txUi },
                    { provide: TransactionDropdownService, useValue: dropdown },
                    { provide: WalletDataService, useValue: { refreshWallets: jasmine.createSpy('refreshWallets') } },
                    { provide: TxEnvironmentService, useValue: txEnvironment },
                    { provide: CopyUtilService, useValue: { copyAddress: jasmine.createSpy('copyAddress') } },
                    { provide: ToastService, useValue: toast },
                    { provide: AcccountDataService, useValue: { refreshUiState: jasmine.createSpy('refreshUiState') } },
                    { provide: StorageService, useValue: { getItem: jasmine.createSpy('getItem'), setItem: jasmine.createSpy('setItem'), getNet: jasmine.createSpy('getNet').and.returnValue({ environment: 'devnet' }) } },
                    { provide: ActivatedRoute, useValue: { queryParams: of({}), queryParamMap: of(convertToParamMap({})), snapshot: { queryParams: {}, queryParamMap: convertToParamMap({}) } } },
                    { provide: RightPanelService, useValue: rightPanel },
                    { provide: ConnectionGuardService, useValue: { isConnectionReady: jasmine.createSpy('isConnectionReady').and.returnValue(true) } },
                    { provide: DelegateStoreService, useValue: delegateStore },
                    { provide: DelegateTransactionOrchestratorService, useValue: orchestrator },
                    { provide: DelegateTransactionViewModelService, useValue: viewModel },
                    { provide: DelegateUtilService, useValue: delegateUtil },
                    { provide: XrplTxOptionsStore, useValue: xrplOptions },
                    { provide: AccountConfiguratorStoreService, useValue: { getAll: jasmine.createSpy('getAll').and.returnValue({}), multiSigningEnabled: signal(false), regularKeySigningEnabled: signal(false) } },
                    { provide: UtilsService, useValue: {} },
                    { provide: WalletsUtilService, useValue: {} },
                    { provide: XrplCacheService, useValue: { get: jasmine.createSpy('get').and.returnValue(null) } },
                    { provide: AccountObjectsStoreService, useValue: { address: signal(''), accountObjects: signal(null) } },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(AccountDelegateComponent);
          component = fixture.componentInstance;
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should clear execution time on initialization', () => {
          component['executionTime'].set('Execution time: 50 ms');
          component.showExecutionTime.set(true);
          component.ngOnInit();
          expect(component['executionTime']()).toBe('');
          expect(component.showExecutionTime()).toBeFalse();
     });

     it('should set the create tab', async () => {
          component['executionTime'].set('Execution time: 50 ms');
          await component.setTab('delegateCreate');
          expect(viewModel.activeTab()).toBe('delegateCreate');
          expect(component['executionTime']()).toBe('');
     });

     it('should ignore an invalid tab', async () => {
          await component.setTab('invalid');
          expect(viewModel.activeTab()).toBe('delegateCreate');
     });

     it('should set a delegate destination and select existing permissions', () => {
          component.setDelegateDestination('rDelegate');
          expect(delegateStore.destination()).toBe('rDelegate');
          expect(delegateUtil.getSelectedActionIds).toHaveBeenCalled();
     });

     it('should toggle selection on and off', () => {
          component.toggleSelection(1);
          expect(delegateStore.selected().has(1)).toBeTrue();
          component.toggleSelection(1);
          expect(delegateStore.selected().has(1)).toBeFalse();
     });

     it('should cap selected permissions at ten', () => {
          delegateStore.selected.set(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
          component.toggleSelection(11);
          expect(delegateStore.selected().has(11)).toBeFalse();
     });

     it('should fetch account details and existing delegations', async () => {
          await component.getAccountDetails();
          expect(txEnvironment.getValidatedEnvironment).toHaveBeenCalled();
          expect(delegateUtil.getExistingDelegations).toHaveBeenCalled();
     });

     it('should report create-tab button guidance', () => {
          viewModel.activeTab.set('delegateCreate');
          expect(component.getButtonTooltip()).toContain('Select or enter');
          component.selectedDestinationAddress.set('rDelegate');
          expect(component.getButtonTooltip()).toContain('Select at least');
          delegateStore.selected.set(new Set([1]));
          expect(component.getButtonTooltip()).toBe('');
     });

     it('should clear fields', () => {
          component.selectedDestinationAddress.set('rDelegate');
          delegateStore.destination.set('rDelegate');
          component['executionTime'].set('Execution time: 50 ms');
          component.clearFields();
          expect(component.selectedDestinationAddress()).toBe('');
          expect(delegateStore.destination()).toBe('');
          expect(component['executionTime']()).toBe('');
          expect(txUi.clearAllOptionsAndMessages).toHaveBeenCalled();
     });

     it('should not perform action while invalid', async () => {
          component.selectedDestinationAddress.set('');
          delegateStore.selected.set(new Set<number>());
          await component.performAction();
          expect(txEnvironment.prepareTxEnvironmentWithWallet).not.toHaveBeenCalled();
     });

     it('should clear the right panel on destroy', () => {
          component.ngOnDestroy();
          expect(rightPanel.clearPanel).toHaveBeenCalled();
     });
});
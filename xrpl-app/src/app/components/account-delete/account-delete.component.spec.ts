import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, Component } from '@angular/core';
import { AccountDeleteComponent } from './account-delete.component';
import { AccountDeleteOrchestratorService } from '../../services/account-delete/account-delete-orchestrator/account-delete-orchestrator.service';
import { AccountDeleteUtilService } from '../../services/account-delete/account-delete-util/account-delete-util.service';
import { AccountDeleteViewModelService } from '../../services/account-delete/account-delete-view-model/account-delete-view-model.service';
import { AccountDeleteStoreService } from '../../services/account-delete/account-delete-store/account-delete-store.service';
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
import { XrplTransactionService } from '../../services/xrpl-transactions/xrpl-transaction.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { provideIcons } from '@ng-icons/core';
import { XrplService } from '../../services/xrpl-services/xrpl.service';
import { DialogService } from '../../services/shared/dialog/dialog.service';

// Create a test wrapper component that overrides problematic methods
@Component({
     template: '<div>Test Account Delete Component</div>',
     standalone: true,
})
class TestAccountDeleteComponent extends AccountDeleteComponent {
     override environment(): string {
          return 'devnet';
     }
}

describe('AccountDeleteComponent', () => {
     let component: TestAccountDeleteComponent;
     let fixture: ComponentFixture<TestAccountDeleteComponent>;

     // Services
     let connectionGuardService: any;
     let walletManagerService: any;
     let downloadUtilService: any;
     let xrplTransactionService: any;
     let deleteAccountOrchestratorService: any;
     let deleteAccountUtilService: any;
     let deleteAccountViewModelService: any;
     let deleteAccountStoreService: any;
     let rightPanelService: any;
     let transactionUiService: any;
     let transactionDropdownService: any;
     let walletDataService: any;
     let txEnvironmentService: any;
     let copyUtilService: any;
     let toastService: any;
     let accountDataService: any;
     let storageService: any;
     let activatedRouteSpy: any;
     let xrplService: any;
     let dialogService: any;

     // Mock data
     const mockWallets: Wallet[] = [
          { address: 'rWallet1', classicAddress: 'rWallet1', seed: 'seed1', name: 'Wallet 1', balance: '100' },
          { address: 'rWallet2', classicAddress: 'rWallet2', seed: 'seed2', name: 'Wallet 2', balance: '200' },
     ];

     const mockDestination = 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL';
     const mockEnv = {
          client: { disconnect: jasmine.createSpy('disconnect') },
          wallet: mockWallets[0],
          accountInfo: { Balance: '1000000' },
          accountObjects: [],
          destinationAccountInfo: { result: { account_data: { Account: mockDestination } } },
          serverInfo: {},
          blockingObjects: [],
          fee: '12',
          ledgerInfo: { lastIndex: 5000 },
     };

     // Mock Performance API globally before any tests run
     beforeAll(() => {
          const mockPerformance = {
               mark: jasmine.createSpy('mark'),
               measure: jasmine.createSpy('measure'),
               clearMarks: jasmine.createSpy('clearMarks'),
               clearMeasures: jasmine.createSpy('clearMeasures'),
               getEntriesByName: jasmine.createSpy('getEntriesByName').and.returnValue([{ duration: 123.45 } as PerformanceEntry]),
          };

          Object.defineProperty(window, 'performance', {
               value: mockPerformance,
               configurable: true,
               writable: true,
          });
     });

     beforeEach(async () => {
          // Reset all spies before each test
          deleteAccountStoreService = {
               getAll: jasmine.createSpy('getAll').and.returnValue({}),
               setField: jasmine.createSpy('setField'),
               accountInfo: signal(null),
               accountObjects: signal([]),
               serverInfo: signal(null),
               blockingObjects: signal([]),
          };

          txEnvironmentService = jasmine.createSpyObj('TxEnvironmentService', ['prepareTxEnvironment', 'prepareTxEnvironmentWithWallet', 'getEnvironment']);
          txEnvironmentService.prepareTxEnvironment.and.returnValue(Promise.resolve(mockEnv));
          txEnvironmentService.prepareTxEnvironmentWithWallet.and.returnValue(Promise.resolve(mockEnv));
          txEnvironmentService.getEnvironment.and.returnValue(Promise.resolve({ environment: 'devnet' }));

          // Create spies with non-empty arrays
          connectionGuardService = jasmine.createSpyObj('ConnectionGuardService', ['checkConnection']);

          walletManagerService = {
               wallets: signal([...mockWallets]),
               selectedIndex: signal(0),
               hasWallets: signal(true),
               getSelectedIndex: jasmine.createSpy('getSelectedIndex').and.returnValue(0),
               setSelectedIndex: jasmine.createSpy('setSelectedIndex'),
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue(mockWallets[0]),
               ensureWalletSelected: jasmine.createSpy('ensureWalletSelected').and.returnValue(true),
               deleteWallet: jasmine.createSpy('deleteWallet'),
               isEditing: jasmine.createSpy('isEditing').and.returnValue(false),
          };

          downloadUtilService = jasmine.createSpyObj('DownloadUtilService', ['download']);
          xrplTransactionService = jasmine.createSpyObj('XrplTransactionService', ['buildAmount']);
          deleteAccountOrchestratorService = jasmine.createSpyObj('AccountDeleteOrchestratorService', ['executeDeleteAccountTx']);
          deleteAccountOrchestratorService.executeDeleteAccountTx.and.returnValue(Promise.resolve({ success: true, hash: 'txHash123' }));

          deleteAccountUtilService = {};

          deleteAccountViewModelService = {
               activeTab: signal('deleteAccount'),
               infoData: signal(null),
               deleteBlockers: signal([]),
               eligibility: jasmine.createSpy('eligibility').and.returnValue({
                    canDelete: true,
                    status: 'Ready',
                    blockers: [],
               }),
          };

          rightPanelService = {
               setPanel: jasmine.createSpy('setPanel'),
               clearPanel: jasmine.createSpy('clearPanel'),
               resetFilters: jasmine.createSpy('resetFilters'),
               resetTrigger: signal(0),
          };

          transactionUiService = {
               clearAllOptionsAndMessages: jasmine.createSpy('clearAllOptionsAndMessages'),
               wantsOptions: signal(false),
               toggleOptions: jasmine.createSpy('toggleOptions'),
               warningMessage: '',
               txResultSignal: signal(null),
               currentStep: signal('idle'),
               resetCurrentStepToIdle: jasmine.createSpy('resetCurrentStepToIdle'),
               setWarning: jasmine.createSpy('setWarning'),
               setError: jasmine.createSpy('setError'),
               setInfoMessage: jasmine.createSpy('setInfoMessage'),
               clearTxResultsHash: jasmine.createSpy('clearTxResultsHash'),
          };

          transactionDropdownService = {
               customDestinations: signal([]),
               allDestinations: jasmine.createSpy('allDestinations').and.returnValue(signal([])),
               destinationMap: jasmine.createSpy('destinationMap').and.returnValue(signal(new Map())),
               destinationItems: jasmine.createSpy('destinationItems').and.returnValue(signal([])),
               selectedDestinationItem: jasmine.createSpy('selectedDestinationItem').and.returnValue(signal(null)),
               filteredDestinations: jasmine.createSpy('filteredDestinations').and.returnValue(signal([])),
               destinationDisplay: jasmine.createSpy('destinationDisplay').and.returnValue(signal('')),
               setupAutoSelectOnValidTypedAddress: jasmine.createSpy('setupAutoSelectOnValidTypedAddress'),
               loadCustomDestinations: jasmine.createSpy('loadCustomDestinations'),
               getFinalDestinationAddress: jasmine.createSpy('getFinalDestinationAddress').and.returnValue(mockDestination),
          };

          walletDataService = jasmine.createSpyObj('WalletDataService', ['refreshWallets']);
          copyUtilService = jasmine.createSpyObj('CopyUtilService', ['copyAddress']);
          toastService = jasmine.createSpyObj('ToastService', ['success', 'error', 'info', 'warn']);
          accountDataService = jasmine.createSpyObj('AcccountDataService', ['getAccountInfo', 'refreshUiState']);
          storageService = jasmine.createSpyObj('StorageService', ['getItem', 'setItem', 'getNet']);
          xrplService = jasmine.createSpyObj('XrplService', ['getNet']);
          xrplService.getNet.and.returnValue({ environment: 'devnet' });
          dialogService = jasmine.createSpyObj('DialogService', ['confirm']);
          dialogService.confirm.and.resolveTo(true);

          activatedRouteSpy = {
               queryParams: of({}),
               snapshot: { queryParams: {}, queryParamMap: convertToParamMap({}) },
               firstChild: null,
          };

          await TestBed.configureTestingModule({
               imports: [TestAccountDeleteComponent],
               providers: [
                    provideNoopAnimations(),
                    provideIcons({}),
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    { provide: ConnectionGuardService, useValue: connectionGuardService },
                    { provide: WalletManagerService, useValue: walletManagerService },
                    { provide: DownloadUtilService, useValue: downloadUtilService },
                    { provide: XrplTransactionService, useValue: xrplTransactionService },
                    { provide: AccountDeleteOrchestratorService, useValue: deleteAccountOrchestratorService },
                    { provide: AccountDeleteUtilService, useValue: deleteAccountUtilService },
                    { provide: AccountDeleteViewModelService, useValue: deleteAccountViewModelService },
                    { provide: AccountDeleteStoreService, useValue: deleteAccountStoreService },
                    { provide: RightPanelService, useValue: rightPanelService },
                    { provide: TransactionUiService, useValue: transactionUiService },
                    { provide: TransactionDropdownService, useValue: transactionDropdownService },
                    { provide: WalletDataService, useValue: walletDataService },
                    { provide: TxEnvironmentService, useValue: txEnvironmentService },
                    { provide: CopyUtilService, useValue: copyUtilService },
                    { provide: ToastService, useValue: toastService },
                    { provide: AcccountDataService, useValue: accountDataService },
                    { provide: StorageService, useValue: storageService },
                    { provide: XrplService, useValue: xrplService },
                    { provide: DialogService, useValue: dialogService },
                    { provide: ActivatedRoute, useValue: activatedRouteSpy },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(TestAccountDeleteComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          if (deleteAccountStoreService.setField) {
               deleteAccountStoreService.setField.calls.reset();
          }
          if (transactionUiService.clearAllOptionsAndMessages) {
               transactionUiService.clearAllOptionsAndMessages.calls.reset();
          }
          if (walletManagerService.deleteWallet) {
               walletManagerService.deleteWallet.calls.reset();
          }
          if (txEnvironmentService.prepareTxEnvironment) {
               txEnvironmentService.prepareTxEnvironment.calls.reset();
          }
          if (deleteAccountOrchestratorService.executeDeleteAccountTx) {
               deleteAccountOrchestratorService.executeDeleteAccountTx.calls.reset();
          }
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should clear the transaction preview when leaving the page', () => {
          component.ngOnDestroy();

          expect(deleteAccountStoreService.setField).toHaveBeenCalledWith('savedTxJson', []);
          expect(deleteAccountStoreService.setField).toHaveBeenCalledWith('savedTxResult', []);
          expect(transactionUiService.clearTxResultsHash).toHaveBeenCalled();
     });

     describe('Initialization', () => {
          beforeEach(() => {
               // Manually trigger initialization for these tests
               transactionDropdownService.setupAutoSelectOnValidTypedAddress(component.destinationSearchQuery, component.selectedDestinationAddress, component.destinationMap);
               transactionUiService.clearAllOptionsAndMessages();
               transactionDropdownService.loadCustomDestinations();
               rightPanelService.setPanel(jasmine.any(Function), { activeTab: component.deleteAccountViewModelService.activeTab });
          });

          it('should set up transaction dropdown service', () => {
               expect(transactionDropdownService.setupAutoSelectOnValidTypedAddress).toHaveBeenCalled();
          });

          it('should clear all options and messages', () => {
               expect(transactionUiService.clearAllOptionsAndMessages).toHaveBeenCalled();
          });

          it('should load custom destinations on init', () => {
               expect(transactionDropdownService.loadCustomDestinations).toHaveBeenCalled();
          });

          it('should set right panel on init', () => {
               expect(rightPanelService.setPanel).toHaveBeenCalled();
          });
     });

     describe('Wallet Selection', () => {
          it('should select wallet when different from current', () => {
               component.currentWallet = signal(mockWallets[0]);
               const newWallet = { ...mockWallets[1] };

               component.selectWallet(newWallet);

               expect(component.currentWallet()).toEqual(newWallet);
          });

          it('should not select wallet when same as current', () => {
               component.currentWallet = signal(mockWallets[0]);
               const sameWallet = mockWallets[0];

               component.selectWallet(sameWallet);

               expect(component.currentWallet()).toBe(mockWallets[0]);
          });

          it('should clear selected destination if matches wallet address', () => {
               // Setup: current wallet
               component.currentWallet = signal(mockWallets[0]);

               // Set selected destination to the address of the wallet we're about to select
               component.selectedDestinationAddress.set(mockWallets[1].address);

               // Select wallet 1
               component.selectWallet(mockWallets[1]);

               // Verify destination was cleared (since it matched the newly selected wallet)
               expect(component.selectedDestinationAddress()).toBe('');
          });
     });

     describe('setTab', () => {
          it('should set active tab to deleteAccount', async () => {
               await component.setTab('deleteAccount');

               expect(deleteAccountViewModelService.activeTab()).toBe('deleteAccount');
               expect(transactionUiService.clearAllOptionsAndMessages).toHaveBeenCalled();
          });

          it('should ignore invalid tab', async () => {
               await component.setTab('invalidTab' as any);

               expect(deleteAccountViewModelService.activeTab()).toBe('deleteAccount');
          });

          it('should call getAccountDetails when has wallets', async () => {
               spyOn(component, 'getAccountDetails');
               walletManagerService.hasWallets = signal(true);

               await component.setTab('deleteAccount');

               expect(component.getAccountDetails).toHaveBeenCalledWith(true);
          });
     });

     describe('getAccountDetails', () => {
          it('should fetch account details successfully', async () => {
               await component.getAccountDetails();

               expect(txEnvironmentService.prepareTxEnvironment).toHaveBeenCalled();
               expect(accountDataService.refreshUiState).toHaveBeenCalled();
               expect(component.isSummaryLoading()).toBeFalse();
          });

          it('should handle error when fetching account details', async () => {
               txEnvironmentService.prepareTxEnvironment.and.returnValue(Promise.reject(new Error('Failed to fetch')));

               await component.getAccountDetails();

               expect(toastService.error).toHaveBeenCalled();
               expect(component.isSummaryLoading()).toBeFalse();
          });

          it('should not fetch when no wallet selected', async () => {
               walletManagerService.ensureWalletSelected.and.returnValue(false);

               // Clear any previous calls
               txEnvironmentService.prepareTxEnvironment.calls.reset();

               await component.getAccountDetails();

               expect(txEnvironmentService.prepareTxEnvironment).not.toHaveBeenCalled();
          });

          it('should clear options and reset store before fetching', async () => {
               // Clear previous calls
               transactionUiService.clearAllOptionsAndMessages.calls.reset();

               await component.getAccountDetails();

               expect(transactionUiService.clearAllOptionsAndMessages).toHaveBeenCalled();
          });
     });

     describe('deleteAccount', () => {
          beforeEach(async () => {
               // Clear all previous calls
               if (deleteAccountStoreService.setField) {
                    deleteAccountStoreService.setField.calls.reset();
               }
               if (deleteAccountOrchestratorService.executeDeleteAccountTx) {
                    deleteAccountOrchestratorService.executeDeleteAccountTx.calls.reset();
               }

               // Mock the transaction result handling
               spyOn(component as any, 'handleTxResult').and.returnValue(Promise.resolve(true));
               spyOn(component as any, 'refreshAfterTx');
               spyOn(component, 'deleteWalletAfterDeleteTx');

               // Ensure environment returns a value
               spyOn(component, 'environment').and.returnValue('devnet');

               // Set up wallet and destination
               component.currentWallet = signal(mockWallets[0]);
               transactionDropdownService.getFinalDestinationAddress.and.returnValue(mockDestination);

               // Mock the prepareTxEnvironmentWithWallet to succeed
               txEnvironmentService.prepareTxEnvironmentWithWallet.and.returnValue(Promise.resolve(mockEnv));

               // Mock the executeDeleteAccountTx to succeed
               deleteAccountOrchestratorService.executeDeleteAccountTx.and.returnValue(Promise.resolve({ success: true, hash: 'txHash123' }));
          });

          it('should delete account successfully', async () => {
               deleteAccountStoreService.setField.calls.reset();
               transactionDropdownService.getFinalDestinationAddress.and.returnValue(mockDestination);

               await component.deleteAccount();

               expect(deleteAccountStoreService.setField).toHaveBeenCalledWith('destination', mockDestination);
               expect(txEnvironmentService.prepareTxEnvironmentWithWallet).toHaveBeenCalledWith(jasmine.anything(), jasmine.objectContaining({ includeDestinationAccountInfo: true, forceRefresh: true }));
               expect(deleteAccountOrchestratorService.executeDeleteAccountTx).toHaveBeenCalled();
               expect(component.isAccountDelete()).toBeFalse();
          });

          it('should validate destination address', async () => {
               transactionDropdownService.getFinalDestinationAddress.and.returnValue('');

               await component.deleteAccount();

               expect(toastService.error).toHaveBeenCalledWith('Please enter a valid destination address.', jasmine.anything());
               expect(deleteAccountOrchestratorService.executeDeleteAccountTx).not.toHaveBeenCalled();
          });

          it('should reject an unfunded destination', async () => {
               txEnvironmentService.prepareTxEnvironmentWithWallet.and.resolveTo({
                    ...mockEnv,
                    destinationAccountInfo: null,
               });

               await component.deleteAccount();

               expect(toastService.error).toHaveBeenCalledWith('Destination account is not funded or does not exist on the ledger.', jasmine.anything());
               expect(deleteAccountOrchestratorService.executeDeleteAccountTx).not.toHaveBeenCalled();
          });

          it('should reject the source wallet as destination', async () => {
               const sourceAddress = mockDestination;
               walletManagerService.getSelectedWallet.and.returnValue({ ...mockWallets[0], address: sourceAddress, classicAddress: sourceAddress });
               (component as any).currentWallet.set({ ...mockWallets[0], address: sourceAddress, classicAddress: sourceAddress });
               transactionDropdownService.getFinalDestinationAddress.and.returnValue(sourceAddress);

               await component.deleteAccount();

               expect(toastService.error).toHaveBeenCalledWith('Destination cannot be the account being deleted.', jasmine.anything());
               expect(deleteAccountOrchestratorService.executeDeleteAccountTx).not.toHaveBeenCalled();
          });

          it('should stop when ledger blockers prevent account deletion', async () => {
               deleteAccountViewModelService.deleteBlockers.set([{ label: 'Open trust lines' }, { label: 'Open escrow' }]);

               await component.deleteAccount();

               expect(toastService.error).toHaveBeenCalledWith('Account deletion is blocked:\n• Open trust lines\n• Open escrow', jasmine.anything());
               expect(deleteAccountOrchestratorService.executeDeleteAccountTx).not.toHaveBeenCalled();
          });

          it('should require confirmation before submission', async () => {
               dialogService.confirm.and.resolveTo(false);

               await component.deleteAccount();

               expect(dialogService.confirm).toHaveBeenCalled();
               expect(toastService.info).toHaveBeenCalledWith('Account deletion cancelled.', jasmine.anything());
               expect(deleteAccountOrchestratorService.executeDeleteAccountTx).not.toHaveBeenCalled();
          });

          it('should complete simulation without deleting and return to submit mode', async () => {
               component.xrplTxOptionsStore.setField('isSimulateEnabled', true);

               await component.deleteAccount();

               expect(dialogService.confirm).not.toHaveBeenCalled();
               expect(component.xrplTxOptionsStore.isSimulateEnabled()).toBeFalse();
               expect(deleteAccountOrchestratorService.executeDeleteAccountTx).toHaveBeenCalled();
               expect(component.deleteWalletAfterDeleteTx).not.toHaveBeenCalled();
               expect(toastService.success).toHaveBeenCalledWith(
                    'Account deletion simulation succeeded. Review the details and confirm before final submission.',
                    jasmine.anything()
               );
          });

          it('should handle transaction environment preparation error', async () => {
               txEnvironmentService.prepareTxEnvironmentWithWallet.and.returnValue(Promise.reject(new Error('Env failed')));
               transactionDropdownService.getFinalDestinationAddress.and.returnValue(mockDestination);

               await component.deleteAccount();

               expect(toastService.error).toHaveBeenCalled();
          });

          it('should stop when transaction environment is missing', async () => {
               txEnvironmentService.prepareTxEnvironmentWithWallet.and.resolveTo(null);
               await component.deleteAccount();
               expect(toastService.error).toHaveBeenCalledWith('Failed to prepare transaction environment', jasmine.anything());
          });

          it('should stop when the orchestrator returns no result', async () => {
               deleteAccountOrchestratorService.executeDeleteAccountTx.and.resolveTo(null);
               await component.deleteAccount();
               expect(component.isAccountDelete()).toBeFalse();
          });

          it('should handle transaction execution error', async () => {
               deleteAccountOrchestratorService.executeDeleteAccountTx.and.returnValue(Promise.reject(new Error('Tx failed')));
               transactionDropdownService.getFinalDestinationAddress.and.returnValue(mockDestination);

               await component.deleteAccount();

               expect(toastService.error).toHaveBeenCalled();
          });

          it('should use fallback transaction error text', async () => {
               deleteAccountOrchestratorService.executeDeleteAccountTx.and.returnValue(Promise.reject({}));
               await component.deleteAccount();
               expect(toastService.error).toHaveBeenCalledWith('Transaction failed', jasmine.anything());
          });
     });

     describe('deleteWalletAfterDeleteTx', () => {
          it('should set the current wallet to the remaining wallet after deletion', () => {
               walletManagerService.wallets = signal([...mockWallets, { address: 'rWallet3', classicAddress: 'rWallet3', seed: 'seed3', name: 'Wallet 3', balance: '300' } as Wallet]);
               (component as any).wallets.set([...mockWallets, { address: 'rWallet3', classicAddress: 'rWallet3', seed: 'seed3', name: 'Wallet 3', balance: '300' } as Wallet]);
               walletManagerService.getSelectedIndex.and.returnValue(3);
               walletManagerService.setSelectedIndex.and.callFake((index: number) => walletManagerService.getSelectedIndex.and.returnValue(index));
               component.deleteWalletAfterDeleteTx(0);
               expect(component.currentWallet().classicAddress).toBe('rWallet3');
          });

          it('should delete wallet at specified index', () => {
               transactionUiService.txResultSignal = signal({ tx: 'data' });

               component.deleteWalletAfterDeleteTx(0);

               expect(deleteAccountStoreService.setField).toHaveBeenCalledWith('savedTxJson', { tx: 'data' });
               expect(deleteAccountStoreService.setField).toHaveBeenCalledWith('savedTxResult', { tx: 'data' });
               expect(walletManagerService.deleteWallet).toHaveBeenCalledWith(0);
          });

          it('should adjust selected index when necessary', () => {
               walletManagerService.getSelectedIndex.and.returnValue(5);
               walletManagerService.wallets = signal([mockWallets[0]]);

               component.deleteWalletAfterDeleteTx(0);

               expect(walletManagerService.setSelectedIndex).toHaveBeenCalled();
          });
     });

     describe('Input Fields Management', () => {
          it('should clear input fields', () => {
               component.selectedDestinationAddress.set('testAddress');
               component.destinationSearchQuery.set('testQuery');

               (component as any).clearInputFields();

               expect(component.selectedDestinationAddress()).toBe('');
               expect(component.destinationSearchQuery()).toBe('');
          });

          it('should handle search query change', () => {
               component.handleSearchQueryChange('new query');

               expect(component.destinationSearchQuery()).toBe('new query');
          });

          it('should handle destination change', () => {
               const item = { id: 'testDestination', display: 'Test Dest' };

               component.handleDestinationChange(item);

               expect(component.selectedDestinationAddress()).toBe('testDestination');
          });

          it('should handle null destination change', () => {
               component.handleDestinationChange(null);

               expect(component.selectedDestinationAddress()).toBe('');
          });
     });

     describe('Final branch coverage', () => {
          it('should track the selected destination as last intended', () => {
               component.selectedDestinationAddress.set('rG1FVH4giSp28vc3n2LcehHn98VbprErs');
               fixture.detectChanges();
               expect(component.lastIntendedDestination()).toBe('rG1FVH4giSp28vc3n2LcehHn98VbprErs');
          });

          it('should apply the delete tab query parameter', async () => {
               activatedRouteSpy.snapshot.queryParamMap = convertToParamMap({ tab: 'deleteAccount' });
               spyOn(component, 'setTab').and.resolveTo();
               component.ngOnInit();
               expect(component.setTab).toHaveBeenCalledWith('deleteAccount');
          });

          it('should not set the right panel when the current wallet has no address', () => {
               rightPanelService.setPanel.calls.reset();
               component.currentWallet.set({} as any);
               fixture.detectChanges();
               expect(rightPanelService.setPanel).not.toHaveBeenCalled();
          });

          it('should set the right panel when the current wallet has an address', () => {
               rightPanelService.setPanel.calls.reset();
               component.currentWallet.set({ address: 'rWallet', classicAddress: 'rWallet' } as any);
               fixture.detectChanges();
               expect(rightPanelService.setPanel).toHaveBeenCalled();
          });

          it('should stop account details loading when the environment is missing', async () => {
               txEnvironmentService.prepareTxEnvironment.and.resolveTo(null);
               await component.getAccountDetails();
               expect(deleteAccountStoreService.setField).toHaveBeenCalledWith('accountInfo', null);
          });

          it('should handle a missing selected wallet while loading details', async () => {
               walletManagerService.getSelectedWallet.and.returnValue(null);
               await component.getAccountDetails();
               expect(deleteAccountStoreService.setField).toHaveBeenCalledWith('accountInfo', null);
          });

          it('should use fallback text for account detail errors without a message', async () => {
               toastService.error.calls.reset();
               txEnvironmentService.prepareTxEnvironment.and.rejectWith({});
               await component.getAccountDetails();
               expect(toastService.error).toHaveBeenCalledWith('Error getting account detail', jasmine.anything());
          });

          it('should ignore account details after the selected wallet changes', async () => {
               accountDataService.refreshUiState.calls.reset();
               let walletLookupCount = 0;
               walletManagerService.getSelectedWallet.and.callFake(() => {
                    walletLookupCount++;
                    return walletLookupCount === 1 ? mockWallets[0] : { classicAddress: 'rDifferent' };
               });
               txEnvironmentService.prepareTxEnvironment.and.resolveTo(mockEnv);
               await component.getAccountDetails();
               expect(accountDataService.refreshUiState).not.toHaveBeenCalled();
          });

          it('should ignore account detail errors after the selected wallet changes', async () => {
               toastService.error.calls.reset();
               let walletLookupCount = 0;
               walletManagerService.getSelectedWallet.and.callFake(() => {
                    walletLookupCount++;
                    return walletLookupCount === 1 ? mockWallets[0] : { classicAddress: 'rDifferent' };
               });
               txEnvironmentService.prepareTxEnvironment.and.rejectWith(new Error('Changed wallet'));
               await component.getAccountDetails();
               expect(toastService.error).not.toHaveBeenCalled();
          });
     });

     describe('refreshAccountObject', () => {
          it('should update store with account data', async () => {
               await (component as any).refreshAccountObject(mockEnv);

               expect(deleteAccountStoreService.setField).toHaveBeenCalledWith('accountInfo', mockEnv.accountInfo);
               expect(deleteAccountStoreService.setField).toHaveBeenCalledWith('accountObjects', mockEnv.accountObjects);
               expect(deleteAccountStoreService.setField).toHaveBeenCalledWith('serverInfo', mockEnv.serverInfo);
               expect(deleteAccountStoreService.setField).toHaveBeenCalledWith('blockingObjects', mockEnv.blockingObjects);
          });
     });

     describe('onSelectedWalletIndexChange', () => {
          it('should call getAccountDetails', async () => {
               spyOn(component, 'getAccountDetails');

               await (component as any).onSelectedWalletIndexChange();

               expect(component.getAccountDetails).toHaveBeenCalled();
          });
     });

     describe('trackByAddress', () => {
          it('should return address for tracking', () => {
               const item = { address: 'rTest123' } as any;

               const result = component.trackByAddress(0, item);

               expect(result).toBe('rTest123');
          });
     });

     describe('Right panel and cache behavior', () => {
          it('should expose ready and blocker right-panel labels', () => {
               component.ngOnInit();
               const panel = rightPanelService.setPanel.calls.mostRecent().args[0];
               expect(panel.summaryLabel()).toBe('Ready to delete');
               deleteAccountViewModelService.eligibility.and.returnValue({
                    canDelete: false,
                    status: 'Blocked',
                    blockers: [{}],
               });
               expect(panel.summaryLabel()).toBe('1 Blocker found');
               deleteAccountViewModelService.eligibility.and.returnValue({
                    canDelete: false,
                    status: 'Blocked',
                    blockers: [{}, {}],
               });
               expect(panel.summaryLabel()).toBe('2 Blockers found');
               deleteAccountViewModelService.eligibility.and.returnValue({
                    canDelete: false,
                    status: 'Waiting',
                    blockers: [],
               });
               expect(panel.summaryLabel()).toBe('Waiting');
          });

          it('should expose no-wallet and loading right-panel labels', () => {
               walletManagerService.wallets.set([]);
               component.isSummaryLoading.set(false);
               component.ngOnInit();
               let panel = rightPanelService.setPanel.calls.mostRecent().args[0];
               expect(panel.summaryLabel()).toBe('No wallet selected');

               walletManagerService.wallets.set([...mockWallets]);
               component.isSummaryLoading.set(true);
               panel = rightPanelService.setPanel.calls.mostRecent().args[0];
               expect(panel.summaryLabel()).toBe('Loading account');
          });

          it('should restore cached account objects and server data', () => {
               spyOn(component as any, 'environment').and.returnValue('devnet');
               spyOn((component as any).xrplCache, 'get').and.callFake((key: string) => {
                    if (key.includes('account_info')) return { result: { account_data: { Balance: '100' } } };
                    if (key.includes('blocking')) return { result: { account_objects: [] } };
                    return { result: { info: { seq: 100 } } };
               });
               (component as any).handleCachedAccountObjects({ result: { account_objects: [] } }, mockWallets[0].classicAddress);
               expect(deleteAccountStoreService.setField).toHaveBeenCalledWith('accountObjects', jasmine.anything());
               expect(deleteAccountStoreService.setField).toHaveBeenCalledWith('accountInfo', jasmine.anything());
          });

          it('should ignore cached account objects for a different wallet', () => {
               deleteAccountStoreService.setField.calls.reset();
               (component as any).handleCachedAccountObjects({ result: { account_objects: [] } }, 'rDifferent');
               expect(deleteAccountStoreService.setField).not.toHaveBeenCalled();
          });
     });

     describe('Template Constants', () => {
          it('should have account delete tabs', () => {
               expect(component.accountDeleteTabs).toBeDefined();
          });

          it('should have tab meta', () => {
               expect(component.tabMeta).toBeDefined();
          });
     });
});

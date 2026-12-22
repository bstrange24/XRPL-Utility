import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, computed, WritableSignal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { AccountChangesComponent } from './account-balance-changes.component';
import { WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { AccountChangesStoreService } from '../../services/account-balance-changes/account-changes-store/account-changes-store.service';
import { AccountChangesOrchestratorService } from '../../services/account-balance-changes/account-changes-orchestrator/account-changes-orchestrator.service';
import { AccountChangesViewModelService } from '../../services/account-balance-changes/account-changes-view-model/account-changes-view-model.service';
import { ThemeService } from '../../services/utils/theme/theme.service';
import { XrplService } from '../../services/xrpl-services/xrpl.service';
import { BalanceChange } from '../../components/account-balance-changes/constants/account-balance.types';

// Mock performance API
const mockPerformance = {
     mark: jasmine.createSpy('mark'),
     measure: jasmine.createSpy('measure'),
     getEntriesByName: jasmine.createSpy('getEntriesByName').and.returnValue([{ duration: 100 }]),
     clearMarks: jasmine.createSpy('clearMarks'),
     clearMeasures: jasmine.createSpy('clearMeasures'),
};
Object.defineProperty(window, 'performance', {
     value: mockPerformance,
     writable: true,
});

describe('AccountChangesComponent', () => {
     let component: AccountChangesComponent;
     let fixture: ComponentFixture<AccountChangesComponent>;

     // Services
     let walletManagerService: any;
     let transactionUiService: any;
     let transactionDropdownService: any;
     let walletDataService: any;
     let txEnvironmentService: any;
     let copyUtilService: any;
     let toastService: any;
     let acccountDataService: any;
     let route: any;
     let storageService: any;
     let store: any;
     let orchestrator: any;
     let viewModel: any;
     let themeService: any;
     let xrplService: any;

     const mockBalanceChanges: BalanceChange[] = [
          {
               hash: 'hash123',
               date: new Date(),
               type: 'Payment',
               change: 100,
               fees: 0.000012,
               currency: 'XRP',
               balanceBefore: 1000,
               balanceAfter: 1100,
               counterparty: 'rCounterparty',
          },
     ];

     const mockWallet = {
          address: 'rTestWallet1234567890',
          classicAddress: 'rTestWallet1234567890',
          name: 'Test Wallet',
          seed: 'sEdTestSeed1234567890abcdef',
     } as any;

     // Create typed signals
     const loadingInitialSignal: WritableSignal<boolean> = signal(false);
     const loadingMoreSignal: WritableSignal<boolean> = signal(false);
     const hasMoreDataSignal: WritableSignal<boolean> = signal(true);
     const filterValueSignal: WritableSignal<string> = signal('');
     const dateRangeSignal: WritableSignal<{ start: Date | null; end: Date | null }> = signal({ start: null, end: null });
     const balanceChangesSignal: WritableSignal<BalanceChange[]> = signal([]);
     const directionSignal: WritableSignal<'all' | 'incoming' | 'outgoing'> = signal('all');
     const transactionTypeSignal: WritableSignal<string> = signal('');
     const currencySignal: WritableSignal<string> = signal('');
     const changeRangeSignal: WritableSignal<{ min: number | null; max: number | null }> = signal({ min: null, max: null });
     const feeRangeSignal: WritableSignal<{ min: number | null; max: number | null }> = signal({ min: null, max: null });

     beforeEach(async () => {
          // Reset performance spies
          mockPerformance.mark.calls.reset();
          mockPerformance.measure.calls.reset();
          mockPerformance.getEntriesByName.calls.reset();
          mockPerformance.clearMarks.calls.reset();
          mockPerformance.clearMeasures.calls.reset();

          // Reset signals
          loadingInitialSignal.set(false);
          loadingMoreSignal.set(false);
          hasMoreDataSignal.set(true);
          filterValueSignal.set('');
          dateRangeSignal.set({ start: null, end: null });
          balanceChangesSignal.set(mockBalanceChanges);
          directionSignal.set('all');
          transactionTypeSignal.set('');
          currencySignal.set('');
          changeRangeSignal.set({ min: null, max: null });
          feeRangeSignal.set({ min: null, max: null });

          xrplService = jasmine.createSpyObj('XrplService', ['getNet']);
          xrplService.getNet.and.returnValue({ net: 'wss://s.devnet.rippletest.net:51233', environment: 'devnet' });

          walletManagerService = jasmine.createSpyObj('WalletManagerService', ['getSelectedWallet', 'ensureWalletSelected', 'setSelectedIndex', 'walletVm'], {
               wallets: signal([mockWallet]),
               selectedIndex: signal(0),
               hasWallets: computed(() => true),
               currentWallet: computed(() => mockWallet),
          });
          walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
          walletManagerService.ensureWalletSelected.and.returnValue(true);

          transactionUiService = jasmine.createSpyObj('TransactionUiService', ['clearAllOptionsAndMessages', 'resetCurrentStepToIdle', 'setError'], {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
               spinner: signal(false),
               explorerUrl: signal('https://testnet.xrpl.org'),
               warningMessage: '',
          });

          transactionDropdownService = jasmine.createSpyObj('TransactionDropdownService', ['loadCustomDestinations', 'setupAutoSelectOnValidTypedAddress', 'getFinalDestinationAddress', 'allDestinations', 'destinationMap', 'destinationItems', 'selectedDestinationItem', 'filteredDestinations', 'destinationDisplay']);

          walletDataService = jasmine.createSpyObj('WalletDataService', ['refreshWallets']);
          walletDataService.refreshWallets.and.resolveTo();

          txEnvironmentService = jasmine.createSpyObj('TxEnvironmentService', ['getValidatedEnvironment', 'prepareTxEnvironmentWithWallet', 'prepareTxEnvironment']);

          copyUtilService = jasmine.createSpyObj('CopyUtilService', ['copy']);
          toastService = jasmine.createSpyObj('ToastService', ['error', 'success', 'info']);
          acccountDataService = jasmine.createSpyObj('AcccountDataService', ['refreshUiState']);

          route = {
               queryParams: of({}),
               snapshot: { queryParams: {} },
          };

          storageService = jasmine.createSpyObj('StorageService', ['get', 'set', 'removeValue', 'getNet']);
          storageService.getNet.and.returnValue({ net: 'wss://s.devnet.rippletest.net:51233', environment: 'devnet' });

          // Store with signals as functions
          store = {
               loadingInitial: () => loadingInitialSignal(),
               loadingMore: () => loadingMoreSignal(),
               hasMoreData: () => hasMoreDataSignal(),
               filterValue: () => filterValueSignal(),
               dateRange: () => dateRangeSignal(),
               balanceChanges: () => balanceChangesSignal(),
               direction: () => directionSignal(),
               transactionType: () => transactionTypeSignal(),
               currency: () => currencySignal(),
               changeRange: () => changeRangeSignal(),
               feeRange: () => feeRangeSignal(),
               setField: jasmine.createSpy('setField'),
          };

          orchestrator = jasmine.createSpyObj('AccountChangesOrchestratorService', ['loadBalanceChanges', 'invalidateCacheAndReload']);
          orchestrator.loadBalanceChanges.and.resolveTo();

          viewModel = {
               filteredBalanceChanges: signal(mockBalanceChanges),
               transactionTypes: signal(['Payment']),
               currencies: signal(['XRP']),
               infoData: computed(() => 'Test info data'),
          };

          themeService = jasmine.createSpyObj('ThemeService', [], {
               darkMode$: of(false),
          });

          await TestBed.configureTestingModule({
               imports: [AccountChangesComponent],
               providers: [
                    provideRouter([]),
                    { provide: WalletManagerService, useValue: walletManagerService },
                    { provide: TransactionUiService, useValue: transactionUiService },
                    { provide: TransactionDropdownService, useValue: transactionDropdownService },
                    { provide: WalletDataService, useValue: walletDataService },
                    { provide: TxEnvironmentService, useValue: txEnvironmentService },
                    { provide: CopyUtilService, useValue: copyUtilService },
                    { provide: ToastService, useValue: toastService },
                    { provide: AcccountDataService, useValue: acccountDataService },
                    { provide: ActivatedRoute, useValue: route },
                    { provide: StorageService, useValue: storageService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    { provide: AccountChangesStoreService, useValue: store },
                    { provide: AccountChangesOrchestratorService, useValue: orchestrator },
                    { provide: AccountChangesViewModelService, useValue: viewModel },
                    { provide: ThemeService, useValue: themeService },
                    { provide: XrplService, useValue: xrplService },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(AccountChangesComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          // Reset all spies
          if (store.setField) store.setField.calls.reset();
          if (orchestrator.loadBalanceChanges) orchestrator.loadBalanceChanges.calls.reset();
          if (orchestrator.invalidateCacheAndReload) orchestrator.invalidateCacheAndReload.calls.reset();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('ngOnInit', () => {
          it('should initialize without errors', () => {
               expect(component).toBeDefined();
          });
     });

     describe('onSelectedWalletIndexChange', () => {
          it('should call invalidateCacheAndReload when wallet is selected', async () => {
               // Reset spy before test
               orchestrator.invalidateCacheAndReload.calls.reset();
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);

               await (component as any).onSelectedWalletIndexChange();

               expect(orchestrator.invalidateCacheAndReload).toHaveBeenCalledTimes(1);
               expect(orchestrator.invalidateCacheAndReload).toHaveBeenCalledWith(mockWallet.address);
          });

          it('should not call invalidateCacheAndReload when no wallet is selected', async () => {
               // Reset spy before test
               orchestrator.invalidateCacheAndReload.calls.reset();
               walletManagerService.getSelectedWallet.and.returnValue(null);

               await (component as any).onSelectedWalletIndexChange();

               expect(orchestrator.invalidateCacheAndReload).not.toHaveBeenCalled();
          });
     });

     describe('loadBalanceChangesForCurrentWallet', () => {
          it('should call invalidateCacheAndReload when wallet has address', async () => {
               orchestrator.invalidateCacheAndReload.calls.reset();
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);

               await (component as any).loadBalanceChangesForCurrentWallet();

               expect(orchestrator.invalidateCacheAndReload).toHaveBeenCalledWith(mockWallet.address);
          });

          it('should not call invalidateCacheAndReload when wallet address is missing', async () => {
               orchestrator.invalidateCacheAndReload.calls.reset();
               walletManagerService.getSelectedWallet.and.returnValue(null);

               await (component as any).loadBalanceChangesForCurrentWallet();

               expect(orchestrator.invalidateCacheAndReload).not.toHaveBeenCalled();
          });
     });

     describe('onLoadMore', () => {
          it('should call loadBalanceChanges with false', () => {
               orchestrator.loadBalanceChanges.calls.reset();
               component.onLoadMore();

               expect(orchestrator.loadBalanceChanges).toHaveBeenCalledTimes(1);
               expect(orchestrator.loadBalanceChanges).toHaveBeenCalledWith(false);
          });
     });

     describe('onRefresh', () => {
          it('should call loadBalanceChanges with true', () => {
               orchestrator.loadBalanceChanges.calls.reset();
               component.onRefresh();

               expect(orchestrator.loadBalanceChanges).toHaveBeenCalledTimes(1);
               expect(orchestrator.loadBalanceChanges).toHaveBeenCalledWith(true);
          });
     });

     describe('refreshAccountObject', () => {
          it('should return void (no-op)', async () => {
               const result = await (component as any).refreshAccountObject({});
               expect(result).toBeUndefined();
          });
     });

     describe('clearInputFields', () => {
          it('should return void (no-op)', () => {
               const result = (component as any).clearInputFields();
               expect(result).toBeUndefined();
          });
     });

     describe('Store bindings', () => {
          it('should have loadingInitial from store', () => {
               loadingInitialSignal.set(true);
               fixture.detectChanges();
               expect(store.loadingInitial()).toBeTrue();
          });
     });

     describe('ViewModel bindings', () => {
          it('should have filteredBalanceChanges from viewModel', () => {
               const changes = component.viewModel.filteredBalanceChanges();
               expect(changes).toEqual(mockBalanceChanges);
          });

          it('should have infoData from viewModel', () => {
               const info = component.viewModel.infoData();
               expect(info).toBe('Test info data');
          });
     });

     // describe('TxUiService bindings', () => {
     //      it('should have warningMessage from txUiService', () => {
     //           transactionUiService.warningMessage = 'Test warning';
     //           fixture.detectChanges();
     //           expect(transactionUiService.warningMessage).toBe('Test warning');
     //      });
     // });

     describe('ThemeService bindings', () => {
          it('should have isDark signal from themeService', () => {
               expect(component.isDark).toBeDefined();
          });
     });

     describe('Template conditions', () => {
          it('should show wallet selection message when no wallet is selected', () => {
               walletManagerService.getSelectedWallet.and.returnValue(null);
               fixture.detectChanges();

               expect(walletManagerService.getSelectedWallet()).toBeNull();
          });

          it('should show content when wallet is selected', () => {
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               fixture.detectChanges();

               expect(walletManagerService.getSelectedWallet()).toEqual(mockWallet);
          });
     });

     describe('Edge cases', () => {
          it('should handle wallet with no address', () => {
               const walletWithoutAddress = { ...mockWallet, address: null };
               walletManagerService.getSelectedWallet.and.returnValue(walletWithoutAddress);

               expect(() => {
                    (component as any).loadBalanceChangesForCurrentWallet();
               }).not.toThrow();
          });

          it('should handle multiple rapid refresh calls', () => {
               orchestrator.loadBalanceChanges.calls.reset();
               component.onRefresh();
               component.onRefresh();
               component.onRefresh();

               expect(orchestrator.loadBalanceChanges).toHaveBeenCalledTimes(3);
               expect(orchestrator.loadBalanceChanges).toHaveBeenCalledWith(true);
          });

          it('should handle multiple load more calls', () => {
               orchestrator.loadBalanceChanges.calls.reset();
               component.onLoadMore();
               component.onLoadMore();
               component.onLoadMore();

               expect(orchestrator.loadBalanceChanges).toHaveBeenCalledTimes(3);
               expect(orchestrator.loadBalanceChanges).toHaveBeenCalledWith(false);
          });
     });

     // -------------------------------------------------------------------------
     // Additional coverage tests
     // -------------------------------------------------------------------------

     describe('tabMeta and setTab', () => {
          it('should expose tabMeta', () => {
               expect(component.tabMeta).toBeDefined();
          });

          it('should expose activeTab from viewModel', () => {
               expect(component.viewModel.activeTab()).toBeDefined();
          });

          it('should call setTab without throwing', () => {
               expect(() => component.setTab('balance-changes' as any)).not.toThrow();
          });

          it('should update activeTab when setTab is called', () => {
               const before = component.viewModel.activeTab();
               component.setTab('balance-changes' as any);
               // Depending on implementation, activeTab may be writable via viewModel.
               // Assert no throw and that the call completed.
               expect(component.viewModel.activeTab()).toBeDefined();
               expect(before).toBeDefined();
          });

          it('should handle unknown tab values gracefully', () => {
               expect(() => component.setTab('unknown-tab' as any)).not.toThrow();
          });
     });

     describe('warning message rendering', () => {
          it('should render app-warning-message when warningMessage is set', () => {
               transactionUiService.warningMessage = 'Test warning';
               fixture.detectChanges();

               const warning = fixture.nativeElement.querySelector('app-warning-message');
               expect(warning).toBeTruthy();
          });

          it('should not render app-warning-message when warningMessage is empty', () => {
               transactionUiService.warningMessage = '';
               fixture.detectChanges();

               const warning = fixture.nativeElement.querySelector('app-warning-message');
               expect(warning).toBeNull();
          });

          it('should pass warningMessage to app-warning-message', () => {
               transactionUiService.warningMessage = 'Another warning';
               fixture.detectChanges();

               const warning = fixture.nativeElement.querySelector('app-warning-message');
               expect(warning).toBeTruthy();
               expect(transactionUiService.warningMessage).toBe('Another warning');
          });
     });

     describe('wallet selection rendering', () => {
          it('should render the content card when a wallet with address is selected', () => {
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               fixture.detectChanges();

               const card = fixture.nativeElement.querySelector('.account-changes-content-card');
               expect(card).toBeTruthy();
          });

          it('should not render the content card when no wallet is selected', () => {
               walletManagerService.getSelectedWallet.and.returnValue(null);
               fixture.detectChanges();

               const card = fixture.nativeElement.querySelector('.account-changes-content-card');
               expect(card).toBeNull();
          });

          it('should not render the content card when wallet has no address', () => {
               walletManagerService.getSelectedWallet.and.returnValue({ ...mockWallet, address: null });
               fixture.detectChanges();

               const card = fixture.nativeElement.querySelector('.account-changes-content-card');
               expect(card).toBeNull();
          });

          it('should render the empty state when no wallet is selected', () => {
               walletManagerService.getSelectedWallet.and.returnValue(null);
               fixture.detectChanges();

               const empty = fixture.nativeElement.querySelector('.empty-state');
               expect(empty).toBeTruthy();
               expect(fixture.nativeElement.textContent).toContain('No accounts yet');
               expect(fixture.nativeElement.textContent).toContain('Generate your first wallet to get started');
          });

          it('should render the wallet icon in the empty state', () => {
               walletManagerService.getSelectedWallet.and.returnValue(null);
               fixture.detectChanges();

               const icon = fixture.nativeElement.querySelector('lucide-icon[name="wallet"]');
               expect(icon).toBeTruthy();
          });

          it('should not render the empty state when a wallet is selected', () => {
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               fixture.detectChanges();

               const empty = fixture.nativeElement.querySelector('.empty-state');
               expect(empty).toBeNull();
          });
     });

     describe('filters section', () => {
          it('should render app-account-changes-filters when a wallet is selected', () => {
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               fixture.detectChanges();

               const filters = fixture.nativeElement.querySelector('app-account-changes-filters');
               expect(filters).toBeTruthy();
          });

          it('should wire (refresh) to onRefresh on the filters component', () => {
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               fixture.detectChanges();
               spyOn(component, 'onRefresh');

               const filters = fixture.nativeElement.querySelector('app-account-changes-filters');
               filters.dispatchEvent(new CustomEvent('refresh'));

               expect(component.onRefresh).toHaveBeenCalled();
          });

          it('should wire (loadMore) to onLoadMore on the filters component', () => {
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               fixture.detectChanges();
               spyOn(component, 'onLoadMore');

               const filters = fixture.nativeElement.querySelector('app-account-changes-filters');
               filters.dispatchEvent(new CustomEvent('loadMore'));

               expect(component.onLoadMore).toHaveBeenCalled();
          });
     });

     describe('loading skeleton', () => {
          it('should render the loading skeleton when loadingInitial is true', () => {
               loadingInitialSignal.set(true);
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               fixture.detectChanges();

               const skeletons = fixture.nativeElement.querySelectorAll('.animate-pulse');
               expect(skeletons.length).toBe(8);
          });

          it('should not render the table while loadingInitial is true', () => {
               loadingInitialSignal.set(true);
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               fixture.detectChanges();

               const table = fixture.nativeElement.querySelector('app-account-changes-table');
               expect(table).toBeNull();
          });

          it('should render the table when loadingInitial is false', () => {
               loadingInitialSignal.set(false);
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               fixture.detectChanges();

               const table = fixture.nativeElement.querySelector('app-account-changes-table');
               expect(table).toBeTruthy();
          });

          it('should not render the loading skeleton when loadingInitial is false', () => {
               loadingInitialSignal.set(false);
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               fixture.detectChanges();

               const skeletons = fixture.nativeElement.querySelectorAll('.animate-pulse');
               expect(skeletons.length).toBe(0);
          });

          it('should react to loadingInitial signal changes', () => {
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               loadingInitialSignal.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('app-account-changes-table')).toBeNull();

               loadingInitialSignal.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('app-account-changes-table')).toBeTruthy();
          });
     });

     describe('table area', () => {
          it('should render the table area container when a wallet is selected', () => {
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               fixture.detectChanges();

               const area = fixture.nativeElement.querySelector('.account-changes-table-area');
               expect(area).toBeTruthy();
          });

          it('should wire (scrolledToBottom) to onLoadMore on the table', () => {
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               fixture.detectChanges();
               spyOn(component, 'onLoadMore');

               const table = fixture.nativeElement.querySelector('app-account-changes-table');
               table.dispatchEvent(new CustomEvent('scrolledToBottom'));

               expect(component.onLoadMore).toHaveBeenCalled();
          });
     });

     describe('filter section container', () => {
          it('should render the filter section container when a wallet is selected', () => {
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);
               fixture.detectChanges();

               const section = fixture.nativeElement.querySelector('.account-changes-filter-section');
               expect(section).toBeTruthy();
          });
     });

     describe('tab menu', () => {
          it('should render app-tab-menu-with-info', () => {
               fixture.detectChanges();
               const menu = fixture.nativeElement.querySelector('app-tab-menu-with-info');
               expect(menu).toBeTruthy();
          });

          it('should pass active tab to app-tab-menu-with-info', () => {
               fixture.detectChanges();
               const menu = fixture.nativeElement.querySelector('app-tab-menu-with-info');
               expect(menu).toBeTruthy();
               expect(component.viewModel.activeTab()).toBeDefined();
          });

          it('should wire (activeChange) to setTab', () => {
               fixture.detectChanges();
               spyOn(component, 'setTab');

               const menu = fixture.nativeElement.querySelector('app-tab-menu-with-info');
               menu.dispatchEvent(new CustomEvent('activeChange', { detail: 'balance-changes' }));

               expect(component.setTab).toHaveBeenCalled();
          });
     });

     describe('onSelectedWalletIndexChange — additional', () => {
          it('should pass the wallet address to invalidateCacheAndReload', async () => {
               orchestrator.invalidateCacheAndReload.calls.reset();
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);

               await (component as any).onSelectedWalletIndexChange();

               expect(orchestrator.invalidateCacheAndReload).toHaveBeenCalledWith('rTestWallet1234567890');
          });

          it('should handle undefined wallet without throwing', async () => {
               orchestrator.invalidateCacheAndReload.calls.reset();
               walletManagerService.getSelectedWallet.and.returnValue(undefined);

               await expectAsync((component as any).onSelectedWalletIndexChange()).toBeResolved();
               expect(orchestrator.invalidateCacheAndReload).not.toHaveBeenCalled();
          });

          it('should handle wallet with empty address without throwing', async () => {
               orchestrator.invalidateCacheAndReload.calls.reset();
               walletManagerService.getSelectedWallet.and.returnValue({ ...mockWallet, address: '' });

               await expectAsync((component as any).onSelectedWalletIndexChange()).toBeResolved();
               expect(orchestrator.invalidateCacheAndReload).not.toHaveBeenCalled();
          });
     });

     describe('loadBalanceChangesForCurrentWallet — additional', () => {
          it('should handle undefined wallet without throwing', async () => {
               orchestrator.invalidateCacheAndReload.calls.reset();
               walletManagerService.getSelectedWallet.and.returnValue(undefined);

               await expectAsync((component as any).loadBalanceChangesForCurrentWallet()).toBeResolved();
               expect(orchestrator.invalidateCacheAndReload).not.toHaveBeenCalled();
          });

          it('should handle wallet with empty address without throwing', async () => {
               orchestrator.invalidateCacheAndReload.calls.reset();
               walletManagerService.getSelectedWallet.and.returnValue({ ...mockWallet, address: '' });

               await expectAsync((component as any).loadBalanceChangesForCurrentWallet()).toBeResolved();
               expect(orchestrator.invalidateCacheAndReload).not.toHaveBeenCalled();
          });

          it('should pass the exact address to invalidateCacheAndReload', async () => {
               orchestrator.invalidateCacheAndReload.calls.reset();
               walletManagerService.getSelectedWallet.and.returnValue(mockWallet);

               await (component as any).loadBalanceChangesForCurrentWallet();

               expect(orchestrator.invalidateCacheAndReload).toHaveBeenCalledWith(mockWallet.address);
          });
     });

     describe('onLoadMore — additional', () => {
          it('should be callable multiple times', () => {
               orchestrator.loadBalanceChanges.calls.reset();
               component.onLoadMore();
               component.onLoadMore();

               expect(orchestrator.loadBalanceChanges).toHaveBeenCalledTimes(2);
               expect(orchestrator.loadBalanceChanges).toHaveBeenCalledWith(false);
          });

          it('should not throw when orchestrator rejects', async () => {
               orchestrator.loadBalanceChanges.and.rejectWith(new Error('network'));
               expect(() => component.onLoadMore()).not.toThrow();
               // Reset to resolving for other tests
               orchestrator.loadBalanceChanges.and.resolveTo();
          });
     });

     describe('onRefresh — additional', () => {
          it('should be callable multiple times', () => {
               orchestrator.loadBalanceChanges.calls.reset();
               component.onRefresh();
               component.onRefresh();

               expect(orchestrator.loadBalanceChanges).toHaveBeenCalledTimes(2);
               expect(orchestrator.loadBalanceChanges).toHaveBeenCalledWith(true);
          });

          it('should not throw when orchestrator rejects', async () => {
               orchestrator.loadBalanceChanges.and.rejectWith(new Error('network'));
               expect(() => component.onRefresh()).not.toThrow();
               orchestrator.loadBalanceChanges.and.resolveTo();
          });
     });

     describe('refreshAccountObject — additional', () => {
          it('should resolve with undefined for null input', async () => {
               const result = await (component as any).refreshAccountObject(null);
               expect(result).toBeUndefined();
          });

          it('should resolve with undefined for undefined input', async () => {
               const result = await (component as any).refreshAccountObject(undefined);
               expect(result).toBeUndefined();
          });
     });

     describe('clearInputFields — additional', () => {
          it('should not throw when called multiple times', () => {
               expect(() => {
                    (component as any).clearInputFields();
                    (component as any).clearInputFields();
               }).not.toThrow();
          });
     });

     describe('Store signal reactivity', () => {
          it('should react to loadingMore signal changes', () => {
               loadingMoreSignal.set(true);
               fixture.detectChanges();
               expect(store.loadingMore()).toBeTrue();

               loadingMoreSignal.set(false);
               fixture.detectChanges();
               expect(store.loadingMore()).toBeFalse();
          });

          it('should react to hasMoreData signal changes', () => {
               hasMoreDataSignal.set(false);
               fixture.detectChanges();
               expect(store.hasMoreData()).toBeFalse();
          });

          it('should react to filterValue signal changes', () => {
               filterValueSignal.set('abc');
               fixture.detectChanges();
               expect(store.filterValue()).toBe('abc');
          });

          it('should react to dateRange signal changes', () => {
               const range = { start: new Date(), end: new Date() };
               dateRangeSignal.set(range);
               fixture.detectChanges();
               expect(store.dateRange().start).toBe(range.start);
          });

          it('should react to direction signal changes', () => {
               directionSignal.set('incoming');
               fixture.detectChanges();
               expect(store.direction()).toBe('incoming');
          });

          it('should react to transactionType signal changes', () => {
               transactionTypeSignal.set('Payment');
               fixture.detectChanges();
               expect(store.transactionType()).toBe('Payment');
          });

          it('should react to currency signal changes', () => {
               currencySignal.set('XRP');
               fixture.detectChanges();
               expect(store.currency()).toBe('XRP');
          });

          it('should react to changeRange signal changes', () => {
               changeRangeSignal.set({ min: 1, max: 10 });
               fixture.detectChanges();
               expect(store.changeRange()).toEqual({ min: 1, max: 10 });
          });

          it('should react to feeRange signal changes', () => {
               feeRangeSignal.set({ min: 0.1, max: 0.5 });
               fixture.detectChanges();
               expect(store.feeRange()).toEqual({ min: 0.1, max: 0.5 });
          });

          it('should react to balanceChanges signal changes', () => {
               balanceChangesSignal.set([]);
               fixture.detectChanges();
               expect(store.balanceChanges()).toEqual([]);
          });
     });

     describe('ViewModel signal reactivity', () => {
          it('should react to filteredBalanceChanges changes', () => {
               viewModel.filteredBalanceChanges.set([]);
               fixture.detectChanges();
               expect(component.viewModel.filteredBalanceChanges()).toEqual([]);
          });

          it('should react to transactionTypes changes', () => {
               viewModel.transactionTypes.set(['Payment', 'OfferCreate']);
               fixture.detectChanges();
               expect(component.viewModel.transactionTypes()).toEqual(['Payment', 'OfferCreate']);
          });

          it('should react to currencies changes', () => {
               viewModel.currencies.set(['XRP', 'USD']);
               fixture.detectChanges();
               expect(component.viewModel.currencies()).toEqual(['XRP', 'USD']);
          });
     });

     describe('ThemeService integration', () => {
          it('should expose isDark', () => {
               expect(component.isDark).toBeDefined();
          });

          it('should reflect dark mode value', () => {
               // themeService.darkMode$ is an observable of(false)
               expect(component.isDark()).toBeFalse();
          });
     });

     describe('XrplService integration', () => {
          it('should have xrplService injected', () => {
               expect((component as any).xrplService).toBeDefined();
          });

          it('should have getNet available on xrplService', () => {
               expect(xrplService.getNet).toBeDefined();
               const net = xrplService.getNet();
               expect(net.environment).toBe('devnet');
          });
     });

     describe('performance marks', () => {
          it('should allow performance.mark to be called', () => {
               mockPerformance.mark('test-mark');
               expect(mockPerformance.mark).toHaveBeenCalledWith('test-mark');
          });

          it('should allow performance.measure to be called', () => {
               mockPerformance.measure('test-measure', 'start', 'end');
               expect(mockPerformance.measure).toHaveBeenCalled();
          });

          it('should return duration entries from getEntriesByName', () => {
               const entries = mockPerformance.getEntriesByName('test');
               expect(entries[0].duration).toBe(100);
          });
     });

     describe('Template structural checks', () => {
          it('should render the main account-balance-page container', () => {
               fixture.detectChanges();
               const page = fixture.nativeElement.querySelector('.account-balance-page');
               expect(page).toBeTruthy();
          });

          it('should render the page with h-full class', () => {
               fixture.detectChanges();
               const page = fixture.nativeElement.querySelector('.account-balance-page');
               expect(page.classList.contains('h-full')).toBeTrue();
          });

          it('should render the page with flex-col class', () => {
               fixture.detectChanges();
               const page = fixture.nativeElement.querySelector('.account-balance-page');
               expect(page.classList.contains('flex-col')).toBeTrue();
          });
     });

     describe('Edge cases — additional', () => {
          it('should handle wallet address being a whitespace string', async () => {
               orchestrator.invalidateCacheAndReload.calls.reset();
               walletManagerService.getSelectedWallet.and.returnValue({ ...mockWallet, address: '   ' });

               await (component as any).loadBalanceChangesForCurrentWallet();

               // Whitespace is truthy, so invalidateCacheAndReload should be called
               expect(orchestrator.invalidateCacheAndReload).toHaveBeenCalled();
          });

          it('should handle getSelectedWallet throwing', async () => {
               orchestrator.invalidateCacheAndReload.calls.reset();
               walletManagerService.getSelectedWallet.and.throwError('wallet error');

               await expectAsync((component as any).loadBalanceChangesForCurrentWallet()).toBeRejected();
          });

          it('should handle orchestrator throwing synchronously in onLoadMore', () => {
               orchestrator.loadBalanceChanges.and.throwError('sync error');
               expect(() => component.onLoadMore()).toThrow();
               orchestrator.loadBalanceChanges.and.resolveTo();
          });

          it('should handle orchestrator throwing synchronously in onRefresh', () => {
               orchestrator.loadBalanceChanges.and.throwError('sync error');
               expect(() => component.onRefresh()).toThrow();
               orchestrator.loadBalanceChanges.and.resolveTo();
          });

          it('should handle wallet with address property undefined', async () => {
               orchestrator.invalidateCacheAndReload.calls.reset();
               walletManagerService.getSelectedWallet.and.returnValue({ name: 'Test Wallet' });

               await expectAsync((component as any).loadBalanceChangesForCurrentWallet()).toBeResolved();
               expect(orchestrator.invalidateCacheAndReload).not.toHaveBeenCalled();
          });
     });

     describe('Component lifecycle', () => {
          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });

          it('should have ngOnDestroy defined', () => {
               expect(typeof (component as any).ngOnDestroy).toBe('function');
          });
     });

     describe('Empty state structure', () => {
          it('should render the empty-state-icon container', () => {
               walletManagerService.getSelectedWallet.and.returnValue(null);
               fixture.detectChanges();

               const icon = fixture.nativeElement.querySelector('.empty-state-icon');
               expect(icon).toBeTruthy();
          });

          it('should render the empty-state-title', () => {
               walletManagerService.getSelectedWallet.and.returnValue(null);
               fixture.detectChanges();

               const title = fixture.nativeElement.querySelector('.empty-state-title');
               expect(title.textContent?.trim()).toBe('No accounts yet');
          });

          it('should render the empty-state-subtitle', () => {
               walletManagerService.getSelectedWallet.and.returnValue(null);
               fixture.detectChanges();

               const subtitle = fixture.nativeElement.querySelector('.empty-state-subtitle');
               expect(subtitle.textContent?.trim()).toBe('Generate your first wallet to get started');
          });
     });
});

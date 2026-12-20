import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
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
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-tab-menu-with-info',
     standalone: true,
     template: '<div data-testid="tab-menu" [attr.data-active]="active"></div>',
})
class StubTabMenuWithInfoComponent {
     @Input() tabs: any;
     @Input() active: any;
     @Input() metaMap: any;
     @Output() activeChange = new EventEmitter<string>();
}

@Component({
     selector: 'app-warning-message',
     standalone: true,
     template: '<div data-testid="warning-message">{{ warningMessage }}</div>',
})
class StubWarningMessageComponent {
     @Input() warningMessage: any;
}

@Component({
     selector: 'app-delegate-create',
     standalone: true,
     template: '<div data-testid="delegate-create"></div>',
})
class StubDelegateCreateComponent {
     @Input() destinationItems: any;
     @Input() selectedDestinationItem: any;
     @Input() destinationSearchQuery: any;
     @Input() actions: any;
     @Input() selectedActions: any;
     @Output() searchQueryChange = new EventEmitter<string>();
     @Output() destinationChange = new EventEmitter<string>();
     @Output() actionToggle = new EventEmitter<number>();
     @Output() validationChange = new EventEmitter<any>();
}

@Component({
     selector: 'app-delegate-clear',
     standalone: true,
     template: '<div data-testid="delegate-clear"></div>',
})
class StubDelegateClearComponent {
     @Input() delegations: any;
     @Input() selectedDestination: any;
     @Input() actions: any;
     @Input() selectedActions: any;
     @Output() actionToggle = new EventEmitter<number>();
     @Output() destinationChange = new EventEmitter<string>();
}

@Component({
     selector: 'app-transaction-options',
     standalone: true,
     template: '<div data-testid="transaction-options" [attr.data-tab]="activeTab"></div>',
})
class StubTransactionOptionsComponent {
     @Input() showWhenTab: any;
     @Input() activeTab: any;
     @Input() multiSigningEnabled: any;
     @Input() regularKeySigningEnabled: any;
}

@Component({
     selector: 'app-validation-errors',
     standalone: true,
     template: '<div data-testid="validation-errors" [attr.data-title]="title"></div>',
})
class StubValidationErrorsComponent {
     @Input() errors: any;
     @Input() title: any;
}

@Component({
     selector: 'app-button-tooltip',
     standalone: true,
     template: '<div data-testid="button-tooltip" [attr.data-tooltip]="tooltipText"><ng-content></ng-content></div>',
})
class StubButtonTooltipComponent {
     @Input() tooltipText: any;
}

@Component({
     selector: 'app-execution-time-display',
     standalone: true,
     template: '<div data-testid="execution-time" [attr.data-time]="time"></div>',
})
class StubExecutionTimeDisplayComponent {
     @Input() time: any;
}

@Component({
     selector: 'app-transaction-preview',
     standalone: true,
     template: '<div data-testid="transaction-preview"></div>',
})
class StubTransactionPreviewComponent {}

/* ==================== TEST SUITE ==================== */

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
               imports: [AccountDelegateComponent, FormsModule],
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
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
               ],
          })
               .overrideComponent(AccountDelegateComponent, {
                    set: {
                         imports: [StubTabMenuWithInfoComponent, StubWarningMessageComponent, StubDelegateCreateComponent, StubDelegateClearComponent, StubTransactionOptionsComponent, StubValidationErrorsComponent, StubButtonTooltipComponent, StubExecutionTimeDisplayComponent, StubTransactionPreviewComponent, FormsModule],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(AccountDelegateComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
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

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the page-content container', () => {
               expect(fixture.nativeElement.querySelector('.page-content')).toBeTruthy();
          });

          it('should render app-tab-menu-with-info', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="tab-menu"]')).toBeTruthy();
          });

          it('should render the form element', () => {
               expect(fixture.nativeElement.querySelector('form')).toBeTruthy();
          });

          it('should render the main-button-section', () => {
               expect(fixture.nativeElement.querySelector('.main-button-section')).toBeTruthy();
          });

          it('should render the right-buttons container', () => {
               expect(fixture.nativeElement.querySelector('.right-buttons')).toBeTruthy();
          });

          it('should render app-transaction-preview', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="transaction-preview"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Tab menu bindings
     // ---------------------------------------------------------------------

     describe('Tab menu bindings', () => {
          it('should pass menuTabs to app-tab-menu-with-info', () => {
               const menu = fixture.debugElement.query(By.directive(StubTabMenuWithInfoComponent));
               expect(menu.componentInstance.tabs).toBe(component.menuTabs);
          });

          it('should pass active tab to app-tab-menu-with-info', () => {
               const menu = fixture.debugElement.query(By.directive(StubTabMenuWithInfoComponent));
               expect(menu.componentInstance.active).toBe(component.delegateTransactionViewModelService.activeTab());
          });

          it('should pass tabMeta to app-tab-menu-with-info', () => {
               const menu = fixture.debugElement.query(By.directive(StubTabMenuWithInfoComponent));
               expect(menu.componentInstance.metaMap).toBe(component.tabMeta);
          });

          it('should wire (activeChange) to setTab', () => {
               spyOn(component, 'setTab');
               const menu = fixture.debugElement.query(By.directive(StubTabMenuWithInfoComponent));
               menu.componentInstance.activeChange.emit('delegateClear');
               expect(component.setTab).toHaveBeenCalledWith('delegateClear');
          });
     });

     // ---------------------------------------------------------------------
     // Warning message
     // ---------------------------------------------------------------------

     describe('Warning message', () => {
          it('should not render app-warning-message when warningMessage is empty', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="warning-message"]')).toBeNull();
          });

          it('should render app-warning-message when warningMessage is set', () => {
               txUi.warningMessage = 'Test warning';
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="warning-message"]')).toBeTruthy();
          });

          it('should pass safeWarningMessage to app-warning-message', () => {
               txUi.warningMessage = 'Test warning';
               fixture.detectChanges();
               const warning = fixture.debugElement.query(By.directive(StubWarningMessageComponent));
               expect(warning.componentInstance.warningMessage).toBe('Test warning');
          });
     });

     // ---------------------------------------------------------------------
     // Delegate create tab
     // ---------------------------------------------------------------------

     describe('Delegate create tab', () => {
          beforeEach(() => {
               viewModel.activeTab.set('delegateCreate');
               fixture.detectChanges();
          });

          it('should render app-delegate-create', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="delegate-create"]')).toBeTruthy();
          });

          it('should not render app-delegate-clear', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="delegate-clear"]')).toBeNull();
          });

          it('should pass destinationItems to app-delegate-create', () => {
               const child = fixture.debugElement.query(By.directive(StubDelegateCreateComponent));
               expect(child.componentInstance.destinationItems).toBe(component.destinationItems());
          });

          it('should pass selectedDestinationItem to app-delegate-create', () => {
               const child = fixture.debugElement.query(By.directive(StubDelegateCreateComponent));
               expect(child.componentInstance.selectedDestinationItem).toBe(component.selectedDestinationItem());
          });

          it('should pass destinationSearchQuery to app-delegate-create', () => {
               const child = fixture.debugElement.query(By.directive(StubDelegateCreateComponent));
               expect(child.componentInstance.destinationSearchQuery).toBe(component.destinationSearchQuery());
          });

          it('should pass actions to app-delegate-create', () => {
               const child = fixture.debugElement.query(By.directive(StubDelegateCreateComponent));
               expect(child.componentInstance.actions).toBe(delegateStore.actions());
          });

          it('should pass selectedActions to app-delegate-create', () => {
               const child = fixture.debugElement.query(By.directive(StubDelegateCreateComponent));
               expect(child.componentInstance.selectedActions).toBe(delegateStore.selected());
          });

          it('should wire (searchQueryChange) to destinationSearchQuery.set', () => {
               const child = fixture.debugElement.query(By.directive(StubDelegateCreateComponent));
               child.componentInstance.searchQueryChange.emit('rDelegate');
               expect(component.destinationSearchQuery()).toBe('rDelegate');
          });

          it('should wire (destinationChange) to setDelegateDestination', () => {
               spyOn(component, 'setDelegateDestination');
               const child = fixture.debugElement.query(By.directive(StubDelegateCreateComponent));
               child.componentInstance.destinationChange.emit('rDelegate');
               expect(component.setDelegateDestination).toHaveBeenCalledWith('rDelegate');
          });

          it('should wire (actionToggle) to toggleSelection', () => {
               spyOn(component, 'toggleSelection');
               const child = fixture.debugElement.query(By.directive(StubDelegateCreateComponent));
               child.componentInstance.actionToggle.emit(1);
               expect(component.toggleSelection).toHaveBeenCalledWith(1);
          });

          it('should wire (validationChange) to delegateValidationErrors.set', () => {
               const child = fixture.debugElement.query(By.directive(StubDelegateCreateComponent));
               child.componentInstance.validationChange.emit(['error']);
               expect(component.delegateValidationErrors()).toEqual(['error']);
          });
     });

     // ---------------------------------------------------------------------
     // Delegate clear tab
     // ---------------------------------------------------------------------

     describe('Delegate clear tab', () => {
          beforeEach(() => {
               viewModel.activeTab.set('delegateClear');
               fixture.detectChanges();
          });

          it('should render app-delegate-clear', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="delegate-clear"]')).toBeTruthy();
          });

          it('should not render app-delegate-create', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="delegate-create"]')).toBeNull();
          });

          it('should pass existingDelegations to app-delegate-clear', () => {
               const child = fixture.debugElement.query(By.directive(StubDelegateClearComponent));
               expect(child.componentInstance.delegations).toBe(delegateStore.existingDelegations());
          });

          it('should pass destination to app-delegate-clear', () => {
               const child = fixture.debugElement.query(By.directive(StubDelegateClearComponent));
               expect(child.componentInstance.selectedDestination).toBe(delegateStore.destination());
          });

          it('should pass actions to app-delegate-clear', () => {
               const child = fixture.debugElement.query(By.directive(StubDelegateClearComponent));
               expect(child.componentInstance.actions).toBe(delegateStore.actions());
          });

          it('should pass selectedActions to app-delegate-clear', () => {
               const child = fixture.debugElement.query(By.directive(StubDelegateClearComponent));
               expect(child.componentInstance.selectedActions).toBe(delegateStore.selected());
          });

          it('should wire (actionToggle) to toggleSelection', () => {
               spyOn(component, 'toggleSelection');
               const child = fixture.debugElement.query(By.directive(StubDelegateClearComponent));
               child.componentInstance.actionToggle.emit(1);
               expect(component.toggleSelection).toHaveBeenCalledWith(1);
          });

          it('should wire (destinationChange) to setDelegateDestination', () => {
               spyOn(component, 'setDelegateDestination');
               const child = fixture.debugElement.query(By.directive(StubDelegateClearComponent));
               child.componentInstance.destinationChange.emit('rDelegate');
               expect(component.setDelegateDestination).toHaveBeenCalledWith('rDelegate');
          });
     });

     // ---------------------------------------------------------------------
     // Transaction options
     // ---------------------------------------------------------------------

     describe('Transaction options', () => {
          it('should render app-transaction-options', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="transaction-options"]')).toBeTruthy();
          });

          it('should pass showWhenTab to app-transaction-options', () => {
               const opts = fixture.debugElement.query(By.directive(StubTransactionOptionsComponent));
               expect(opts.componentInstance.showWhenTab).toEqual(['delegateCreate', 'delegateClear']);
          });

          it('should pass activeTab to app-transaction-options', () => {
               const opts = fixture.debugElement.query(By.directive(StubTransactionOptionsComponent));
               expect(opts.componentInstance.activeTab).toBe(component.delegateTransactionViewModelService.activeTab());
          });

          it('should pass multiSigningEnabled to app-transaction-options', () => {
               const opts = fixture.debugElement.query(By.directive(StubTransactionOptionsComponent));
               expect(opts.componentInstance.multiSigningEnabled).toBe(component.accountConfiguratorStoreService.multiSigningEnabled());
          });

          it('should pass regularKeySigningEnabled to app-transaction-options', () => {
               const opts = fixture.debugElement.query(By.directive(StubTransactionOptionsComponent));
               expect(opts.componentInstance.regularKeySigningEnabled).toBe(component.accountConfiguratorStoreService.regularKeySigningEnabled());
          });
     });

     // ---------------------------------------------------------------------
     // Validation errors
     // ---------------------------------------------------------------------

     describe('Validation errors', () => {
          it('should not render app-validation-errors when no errors on create tab', () => {
               viewModel.activeTab.set('delegateCreate');
               component.delegateValidationErrors.set([]);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="validation-errors"]')).toBeNull();
          });

          it('should render app-validation-errors when errors exist on create tab', () => {
               viewModel.activeTab.set('delegateCreate');
               component.delegateValidationErrors.set(['Error 1']);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="validation-errors"]')).toBeTruthy();
          });

          it('should pass errors to app-validation-errors', () => {
               viewModel.activeTab.set('delegateCreate');
               component.delegateValidationErrors.set(['Error 1', 'Error 2']);
               fixture.detectChanges();
               const errors = fixture.debugElement.query(By.directive(StubValidationErrorsComponent));
               expect(errors.componentInstance.errors).toEqual(['Error 1', 'Error 2']);
          });

          it('should pass title to app-validation-errors', () => {
               viewModel.activeTab.set('delegateCreate');
               component.delegateValidationErrors.set(['Error 1']);
               fixture.detectChanges();
               const errors = fixture.debugElement.query(By.directive(StubValidationErrorsComponent));
               expect(errors.componentInstance.title).toBe('Delegate validation issues:');
          });

          it('should not render app-validation-errors on clear tab even with errors', () => {
               viewModel.activeTab.set('delegateClear');
               component.delegateValidationErrors.set(['Error 1']);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="validation-errors"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Primary action button
     // ---------------------------------------------------------------------

     describe('Primary action button — create tab', () => {
          beforeEach(() => {
               viewModel.activeTab.set('delegateCreate');
               fixture.detectChanges();
          });

          it('should render the "Grant Permissions" button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Grant Permissions') as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.classList.contains('btn-primary')).toBeTrue();
          });

          it('should not render the "Remove Delegate" button', () => {
               const btn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Remove Delegate');
               expect(btn).toBeUndefined();
          });

          it('should disable the Grant Permissions button visually when invalid', () => {
               component.selectedDestinationAddress.set('');
               delegateStore.selected.set(new Set<number>());
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Grant Permissions') as HTMLButtonElement;
               expect(btn.classList.contains('opacity-50')).toBeTrue();
               expect(btn.getAttribute('aria-disabled')).toBe('true');
          });

          it('should not apply opacity-50 when valid', () => {
               component.selectedDestinationAddress.set('rDelegate');
               delegateStore.selected.set(new Set([1]));
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Grant Permissions') as HTMLButtonElement;
               expect(btn.classList.contains('opacity-50')).toBeFalse();
               expect(btn.getAttribute('aria-disabled')).toBe('false');
          });

          it('should call performAction when clicked and valid', () => {
               component.selectedDestinationAddress.set('rDelegate');
               delegateStore.selected.set(new Set([1]));
               fixture.detectChanges();
               spyOn(component, 'performAction');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Grant Permissions') as HTMLButtonElement;
               btn.click();
               expect(component.performAction).toHaveBeenCalled();
          });

          it('should not call performAction when clicked and invalid', () => {
               component.selectedDestinationAddress.set('');
               delegateStore.selected.set(new Set<number>());
               fixture.detectChanges();
               spyOn(component, 'performAction');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Grant Permissions') as HTMLButtonElement;
               btn.click();
               expect(component.performAction).not.toHaveBeenCalled();
          });

          it('should pass getButtonTooltip() to app-button-tooltip', () => {
               const tooltip = fixture.debugElement.query(By.directive(StubButtonTooltipComponent));
               expect(tooltip.componentInstance.tooltipText).toBe(component.getButtonTooltip());
          });
     });

     describe('Primary action button — clear tab', () => {
          beforeEach(() => {
               viewModel.activeTab.set('delegateClear');
               fixture.detectChanges();
          });

          it('should render the "Remove Delegate" button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Remove Delegate') as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.classList.contains('btn-red')).toBeTrue();
          });

          it('should not render the "Grant Permissions" button', () => {
               const btn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Grant Permissions');
               expect(btn).toBeUndefined();
          });

          it('should apply opacity-50 when invalid on clear tab', () => {
               component.selectedDestinationAddress.set('');
               delegateStore.selected.set(new Set<number>());
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Remove Delegate') as HTMLButtonElement;
               expect(btn.classList.contains('opacity-50')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Clear All Fields button
     // ---------------------------------------------------------------------

     describe('Clear All Fields button', () => {
          it('should render the "Clear All Fields" button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Clear All Fields') as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.classList.contains('btn-secondary')).toBeTrue();
          });

          it('should call clearFields when clicked', () => {
               spyOn(component, 'clearFields');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Clear All Fields') as HTMLButtonElement;
               btn.click();
               expect(component.clearFields).toHaveBeenCalled();
          });

          it('should disable the button when not idle', () => {
               txUi.currentStep.set('signing');
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Clear All Fields') as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should disable the button when no wallets', () => {
               walletManager.hasWallets.set(false);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Clear All Fields') as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should enable the button when idle and has wallets', () => {
               txUi.currentStep.set('idle');
               walletManager.hasWallets.set(true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Clear All Fields') as HTMLButtonElement;
               expect(btn.disabled).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Execution time
     // ---------------------------------------------------------------------

     describe('Execution time', () => {
          it('should not render app-execution-time-display when showExecutionTime is false', () => {
               component.showExecutionTime.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="execution-time"]')).toBeNull();
          });

          it('should not render app-execution-time-display when executionTime is empty', () => {
               component.showExecutionTime.set(true);
               component['executionTime'].set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="execution-time"]')).toBeNull();
          });

          it('should render app-execution-time-display when both conditions are true', () => {
               component.showExecutionTime.set(true);
               component['executionTime'].set('Execution time: 50 ms');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="execution-time"]')).toBeTruthy();
          });

          it('should pass executionTime to app-execution-time-display', () => {
               component.showExecutionTime.set(true);
               component['executionTime'].set('Execution time: 50 ms');
               fixture.detectChanges();
               const display = fixture.debugElement.query(By.directive(StubExecutionTimeDisplayComponent));
               expect(display.componentInstance.time).toBe('Execution time: 50 ms');
          });
     });

     // ---------------------------------------------------------------------
     // Methods — additional
     // ---------------------------------------------------------------------

     describe('safeWarningMessage', () => {
          it('should return empty string when warningMessage is empty', () => {
               txUi.warningMessage = '';
               expect(component.safeWarningMessage()).toBe('');
          });

          it('should return the warningMessage when set', () => {
               txUi.warningMessage = 'Test warning';
               expect(component.safeWarningMessage()).toBe('Test warning');
          });
     });

     describe('canPerformAction', () => {
          it('should return true when create tab has destination and selection', () => {
               viewModel.activeTab.set('delegateCreate');
               component.selectedDestinationAddress.set('rDelegate');
               delegateStore.selected.set(new Set([1]));
               expect(component.canPerformAction()).toBeTrue();
          });

          it('should return false when create tab has no destination', () => {
               viewModel.activeTab.set('delegateCreate');
               component.selectedDestinationAddress.set('');
               delegateStore.selected.set(new Set([1]));
               expect(component.canPerformAction()).toBeFalse();
          });

          it('should return false when create tab has no selection', () => {
               viewModel.activeTab.set('delegateCreate');
               component.selectedDestinationAddress.set('rDelegate');
               delegateStore.selected.set(new Set<number>());
               expect(component.canPerformAction()).toBeFalse();
          });

          it('should return true on clear tab when destination is set', () => {
               viewModel.activeTab.set('delegateClear');
               component.selectedDestinationAddress.set('rDelegate');
               expect(component.canPerformAction()).toBeTrue();
          });

          it('should return false on clear tab when destination is empty', () => {
               viewModel.activeTab.set('delegateClear');
               component.selectedDestinationAddress.set('');
               expect(component.canPerformAction()).toBeFalse();
          });
     });

     describe('isIdle', () => {
          it('should return true when currentStep is idle', () => {
               txUi.currentStep.set('idle');
               expect(component.isIdle()).toBeTrue();
          });

          it('should return false when currentStep is not idle', () => {
               txUi.currentStep.set('signing');
               expect(component.isIdle()).toBeFalse();
          });
     });

     describe('hasWallets', () => {
          it('should return true when wallets exist', () => {
               walletManager.hasWallets.set(true);
               expect(component.hasWallets()).toBeTrue();
          });

          it('should return false when no wallets', () => {
               walletManager.hasWallets.set(false);
               expect(component.hasWallets()).toBeFalse();
          });
     });

     describe('setTab — additional', () => {
          it('should set activeTab for delegateClear', async () => {
               await component.setTab('delegateClear');
               expect(viewModel.activeTab()).toBe('delegateClear');
          });

          it('should clear delegateValidationErrors on valid tab', async () => {
               component.delegateValidationErrors.set(['error']);
               await component.setTab('delegateCreate');
               expect(component.delegateValidationErrors()).toEqual([]);
          });

          it('should clear executionTime on valid tab', async () => {
               component['executionTime'].set('Execution time: 50 ms');
               await component.setTab('delegateCreate');
               expect(component['executionTime']()).toBe('');
          });

          it('should reset showExecutionTime on valid tab', async () => {
               component.showExecutionTime.set(true);
               await component.setTab('delegateCreate');
               expect(component.showExecutionTime()).toBeFalse();
          });
     });

     describe('toggleSelection — additional', () => {
          it('should add an action when under 10', () => {
               delegateStore.selected.set(new Set<number>());
               component.toggleSelection(5);
               expect(delegateStore.selected().has(5)).toBeTrue();
          });

          it('should remove an action when already selected', () => {
               delegateStore.selected.set(new Set([5]));
               component.toggleSelection(5);
               expect(delegateStore.selected().has(5)).toBeFalse();
          });

          it('should not add more than 10 actions', () => {
               delegateStore.selected.set(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
               component.toggleSelection(11);
               expect(delegateStore.selected().size).toBe(10);
          });

          it('should allow removing an action even when at 10', () => {
               delegateStore.selected.set(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
               component.toggleSelection(1);
               expect(delegateStore.selected().has(1)).toBeFalse();
               expect(delegateStore.selected().size).toBe(9);
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty menuTabs', () => {
               expect(component.menuTabs).toBeDefined();
          });

          it('should handle empty tabMeta', () => {
               expect(component.tabMeta).toBeDefined();
          });

          it('should handle undefined executionTime', () => {
               component['executionTime'].set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

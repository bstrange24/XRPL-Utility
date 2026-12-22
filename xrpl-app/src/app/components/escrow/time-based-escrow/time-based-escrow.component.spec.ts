import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, Directive } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { of } from 'rxjs';
import { convertToParamMap, provideRouter, ActivatedRoute } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import { TimeBasedEscrowComponent } from './time-based-escrow.component';
import { EscrowStoreService } from '../../../services/escrow/escrow-store/escrow-store.service';
import { EscrowTransactionViewModelService } from '../../../services/escrow/escrow-transaction-view-model/escrow-transaction-view-model.service';
import { EscrowOrchestratorService } from '../../../services/escrow/escrow-orchestrator/escrow-orchestrator.service';
import { EscrowUtilService } from '../../../services/escrow/escrow-util/escrow-util.service';
import { WalletManagerService } from '../../../services/wallets/manager/wallet-manager.service';
import { TransactionUiService } from '../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../services/trustlines/trustline-currency/trustline-currency.service';
import { CurrencyStoreService } from '../../../services/currency/currency-store/currency-store.service';
import { TrustlineStoreService } from '../../../services/trustlines/trustline-store/trustline-store.service';
import { TrustlineUtilService } from '../../../services/trustlines/trustline-utils/trustline-util.service';
import { ValidationService } from '../../../services/utils/validation/transaction-validation-rule.service';
import { XrplTransactionOrchestratorService } from '../../../services/xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { XrplTransactionService } from '../../../services/xrpl-transactions/xrpl-transaction.service';
import { TxEnvironmentService } from '../../../services/transaction-environment/tx-environment.service';
import { TransactionDropdownService } from '../../../services/transaction-dropdown/transaction-dropdown.service';
import { MptStoreService } from '../../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../../services/mpt/mpt-util/mpt-util.service';
import { DownloadUtilService } from '../../../services/utils/download-util/download-util.service';
import { CopyUtilService } from '../../../services/utils/copy-util/copy-util.service';
import { WalletDataService } from '../../../services/wallets/refresh-wallet/refresh-wallets.service';
import { AcccountDataService } from '../../../services/account-data/acccount-data.service';
import { StorageService } from '../../../services/shared/local-storage/storage.service';
import { ToastService } from '../../../services/utils/toast/toast.service';
import { XrplDateService } from '../../../core/xrpl-date.service';
import { ConnectionGuardService } from '../../../services/shared/connection-guard/connection-guard.service';
import { XrplTxOptionsStore } from '../../shared/stores/xrpl-tx-options.store';
import { AccountConfiguratorStoreService } from '../../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { UtilsService } from '../../../services/utils/util-service/utils.service';
import { NavbarComponent } from '../../shared/ui-components/navbar/navbar.component';
import { TransactionPreviewComponent } from '../../shared/transaction-preview/transaction-preview.component';
import { WalletPanelComponent } from '../../wallet-panel/wallet-panel.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroQuestionMarkCircle } from '@ng-icons/heroicons/outline';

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
     selector: 'app-escrows-create',
     standalone: true,
     template: '<div data-testid="escrows-create"></div>',
})
class StubEscrowsCreateComponent {
     @Input() currentAddress: any;
     @Input() lastIntendedDestination: any;
     @Input() selectedDestinationAddress: any;
     @Input() wantsOptions: any;
     @Input() canSubmit: any;
     @Input() tab: any;
     @Input() isConditional: any;
     @Output() clearFields = new EventEmitter<void>();
     @Output() searchQueryChange = new EventEmitter<string>();
     @Output() destinationChange = new EventEmitter<string>();
     @Output() toggleOptions = new EventEmitter<boolean>();
     @Output() canCreateEscrowChange = new EventEmitter<boolean>();
     @Output() validationErrorsChange = new EventEmitter<any[]>();
}

@Component({
     selector: 'app-escrows-finish',
     standalone: true,
     template: '<div data-testid="escrows-finish"></div>',
})
class StubEscrowsFinishComponent {
     @Output() validationErrorsChange = new EventEmitter<any[]>();
}

@Component({
     selector: 'app-escrows-cancel',
     standalone: true,
     template: '<div data-testid="escrows-cancel"></div>',
})
class StubEscrowsCancelComponent {
     @Output() validationErrorsChange = new EventEmitter<any[]>();
}

@Component({
     selector: 'app-toggle-slider',
     standalone: true,
     template: '<div data-testid="toggle-slider" [attr.data-checked]="checked" [attr.data-icon]="iconName"><ng-content></ng-content></div>',
})
class StubToggleSliderComponent {
     @Input() checked: any;
     @Input() iconName: any;
     @Output() checkedChange = new EventEmitter<boolean>();
}

@Component({
     selector: 'app-field-helper',
     standalone: true,
     template: '<div data-testid="field-helper" [attr.data-title]="title" [attr.data-show]="show"></div>',
})
class StubFieldHelperComponent {
     @Input() title: any;
     @Input() items: any;
     @Input() show: any;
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

@Directive({
     selector: '[app-focus-border]',
     standalone: true,
})
class StubFocusBorderDirective {}

/* ==================== TEST SUITE ==================== */

describe('TimeBasedEscrowComponent', () => {
     let component: TimeBasedEscrowComponent;
     let fixture: ComponentFixture<TimeBasedEscrowComponent>;

     const mockWallet = { address: 'rTEST', classicAddress: 'rTEST', name: 'Test', seed: '' } as any;

     const walletManagerMock = {
          wallets: signal([mockWallet]),
          wallets$: of([mockWallet]),
          hasWallets$: of(true),
          hasWalletsFromWallets$: of(true),
          hasWallets: signal(true),
          selectedIndex$: of(0),
          selectedIndex: signal(0),
          getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue(mockWallet),
          getSelectedIndex: jasmine.createSpy('getSelectedIndex').and.returnValue(0),
          ensureWalletSelected: jasmine.createSpy('ensureWalletSelected').and.returnValue(true),
          isEditing: { bind: jasmine.createSpy('bind').and.returnValue(() => false) },
          setSelectedIndex: jasmine.createSpy('setSelectedIndex'),
          setWallets: jasmine.createSpy('setWallets'),
          startEdit: jasmine.createSpy('startEdit'),
          saveEdit: jasmine.createSpy('saveEdit'),
          cancelEdit: jasmine.createSpy('cancelEdit'),
          deleteWallet: jasmine.createSpy('deleteWallet'),
     };

     const txUiMock = {
          currentStep: signal('idle'),
          stepMessage: jasmine.createSpy('stepMessage').and.returnValue(''),
          spinner: signal(false),
          wantsOptions: signal(false),
          toggleOptions: jasmine.createSpy('toggleOptions'),
          infoPanelExpanded: signal(false),
          explorerUrl: signal('https://testnet.xrpl.org/'),
          clearAllOptionsAndMessages: jasmine.createSpy('clearAllOptionsAndMessages'),
          clearAllFields: jasmine.createSpy('clearAllFields'),
          resetCurrentStepToIdle: jasmine.createSpy('resetCurrentStepToIdle'),
          setTxResultSignal: jasmine.createSpy('setTxResultSignal'),
          txResultSignal: signal([]),
          successMessageSignal: signal(''),
          errorMessageSignal: signal(null),
          isSummaryLoading: signal(false),
          isSummaryLoadingSignal: signal(false),
          txSignal: signal(null),
          warningMessage: null as string | null,
          clearWarning: jasmine.createSpy('clearWarning'),
          setWarning: jasmine.createSpy('setWarning'),
          setError: jasmine.createSpy('setError'),
          setInfoMessage: jasmine.createSpy('setInfoMessage'),
          suppressTxClear: signal(false),
     };

     const vmMock = {
          activeTab: signal('createEscrow'),
          escrowCount: signal(0),
          escrowsToShow: signal([]),
          explorerLinks: signal(null),
          infoData: signal(null),
          selectedEscrowIsExpired: signal(false),
          destinationSearchQuery: signal(''),
          currencyItems: signal([]),
          issuerItems: signal([]),
          selectedCurrencyItem: signal(null),
          selectedIssuerItem: signal(null),
          selectedDestinationAddress: signal(''),
          destinationItems: jasmine.createSpy('destinationItems').and.returnValue([]),
          selectedDestinationItem: jasmine.createSpy('selectedDestinationItem').and.returnValue(null),
     };

     const dropdownMock = {
          customDestinations: signal([]),
          allDestinations: jasmine.createSpy('allDestinations').and.returnValue(signal([])),
          destinationMap: jasmine.createSpy('destinationMap').and.returnValue(signal(new Map())),
          destinationItems: jasmine.createSpy('destinationItems').and.returnValue(signal([])),
          selectedDestinationItem: jasmine.createSpy('selectedDestinationItem').and.returnValue(signal(null)),
          filteredDestinations: jasmine.createSpy('filteredDestinations').and.returnValue(signal([])),
          destinationDisplay: jasmine.createSpy('destinationDisplay').and.returnValue(signal('')),
          setupAutoSelectOnValidTypedAddress: jasmine.createSpy('setupAutoSelectOnValidTypedAddress'),
          loadCustomDestinations: jasmine.createSpy('loadCustomDestinations'),
          getFinalDestinationAddress: jasmine.createSpy('getFinalDestinationAddress').and.returnValue(''),
          addCustomIfNewAndSelect: jasmine.createSpy('addCustomIfNewAndSelect'),
     };

     const trustlineCurrencyMock = {
          load: jasmine.createSpy('load'),
          selectCurrency: jasmine.createSpy('selectCurrency'),
          selectIssuer: jasmine.createSpy('selectIssuer'),
          refreshCurrentBalance: jasmine.createSpy('refreshCurrentBalance'),
          preferXrpAsDefault: signal(false),
          addXrpInCurrencyDropdown: signal(false),
          addMptInCurrencyDropdown: signal(false),
          currencyItems: signal([]),
          issuerItems: signal([]),
          getExistingIOUs: jasmine.createSpy('getExistingIOUs').and.returnValue([]),
     };

     const toastMock = { error: jasmine.createSpy('error'), success: jasmine.createSpy('success') };
     const storeMock = {
          get: jasmine.createSpy('get').and.returnValue(null),
          set: jasmine.createSpy('set'),
          removeValue: jasmine.createSpy('removeValue'),
          getNet: jasmine.createSpy('getNet').and.returnValue({ environment: 'testnet' }),
          getNetworkColor: jasmine.createSpy('getNetworkColor').and.returnValue('#00f'),
     };

     beforeEach(async () => {
          spyOn(console, 'error');

          await TestBed.configureTestingModule({
               imports: [TimeBasedEscrowComponent, FormsModule, NgIcon],
               schemas: [NO_ERRORS_SCHEMA],
               providers: [
                    provideRouter([]),
                    provideHttpClient(),
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroQuestionMarkCircle }),
                    { provide: WalletManagerService, useValue: walletManagerMock },
                    { provide: TransactionUiService, useValue: txUiMock },
                    { provide: EscrowTransactionViewModelService, useValue: vmMock },
                    { provide: ToastService, useValue: toastMock },
                    { provide: StorageService, useValue: storeMock },
                    {
                         provide: EscrowOrchestratorService,
                         useValue: { executeEscrowTx: jasmine.createSpy().and.resolveTo({ success: true }) },
                    },
                    {
                         provide: EscrowUtilService,
                         useValue: {
                              escrowItems: jasmine.createSpy().and.returnValue([]),
                              selectedEscrowItem: jasmine.createSpy().and.returnValue(null),
                              isEscrowExpired: jasmine.createSpy().and.returnValue(false),
                              onEscrowSelected: jasmine.createSpy(),
                              onEscrowSelectedInUi: jasmine.createSpy(),
                              getExistingEscrows: jasmine.createSpy().and.resolveTo([]),
                              getExpiredOrFulfilledEscrows: jasmine.createSpy().and.resolveTo([]),
                              loadAllEscrows: jasmine.createSpy().and.resolveTo([]),
                              formatEscrowAmount: jasmine.createSpy().and.returnValue('1 XRP'),
                              escrowLength: signal(0),
                              selectedEscrowSequenceNumber: signal(''),
                              createEscrowButtonLabel: signal('Create Escrow'),
                              finishEscrowButtonLabel: signal('Finish Escrow'),
                              cancelEscrowButtonLabel: signal('Cancel Escrow'),
                              generateConditionButtonLabel: signal('Generate Condition'),
                         },
                    },
                    { provide: TrustlineCurrencyService, useValue: trustlineCurrencyMock },
                    {
                         provide: TrustlineStoreService,
                         useValue: {
                              outstandingIOUCollapsed: signal(false),
                              setField: jasmine.createSpy('setField'),
                              reset: jasmine.createSpy('reset'),
                              getAll: jasmine.createSpy('getAll').and.returnValue({}),
                         },
                    },
                    { provide: TrustlineUtilService, useValue: { loadTrustlines: jasmine.createSpy().and.resolveTo() } },
                    { provide: ValidationService, useValue: { validate: jasmine.createSpy().and.resolveTo([]) } },
                    { provide: XrplTransactionOrchestratorService, useValue: {} },
                    {
                         provide: XrplTransactionService,
                         useValue: {
                              waitForFinalOutcome: jasmine.createSpy().and.resolveTo({}),
                              processTxFinalResult: jasmine.createSpy(),
                              processTxError: jasmine.createSpy(),
                         },
                    },
                    {
                         provide: TxEnvironmentService,
                         useValue: {
                              getValidatedEnvironment: jasmine.createSpy('getValidatedEnvironment').and.rejectWith(new Error('Unable to get environment.')),
                              prepareTxEnvironmentWithWallet: jasmine.createSpy('prepareTxEnvironmentWithWallet').and.rejectWith(new Error('Unable to get environment.')),
                         },
                    },
                    {
                         provide: CurrencyStoreService,
                         useValue: {
                              currency: jasmine.createSpy('currency').and.returnValue('XRP'),
                              issuer: jasmine.createSpy('issuer').and.returnValue(''),
                              currencyCode: jasmine.createSpy('currencyCode').and.returnValue('XRP'),
                              currencyIssuer: jasmine.createSpy('currencyIssuer').and.returnValue(''),
                              resetOptions: jasmine.createSpy('resetOptions'),
                              setField: jasmine.createSpy('setField'),
                              getAll: jasmine.createSpy('getAll').and.returnValue({}),
                         },
                    },
                    { provide: DownloadUtilService, useValue: {} },
                    { provide: CopyUtilService, useValue: { copy: jasmine.createSpy() } },
                    { provide: WalletDataService, useValue: { refreshWallets: jasmine.createSpy().and.resolveTo() } },
                    {
                         provide: AcccountDataService,
                         useValue: {
                              refreshUiState: jasmine.createSpy(),
                              loadAccountData: jasmine.createSpy(),
                         },
                    },
                    { provide: TransactionDropdownService, useValue: dropdownMock },
                    { provide: XrplDateService, useValue: { toLocalDateTimeString: jasmine.createSpy().and.returnValue('') } },
                    {
                         provide: MptUtilService,
                         useValue: {
                              computeMptItems: jasmine.createSpy().and.returnValue([]),
                              computeSelectedMptItem: jasmine.createSpy().and.returnValue(null),
                         },
                    },
                    {
                         provide: MptStoreService,
                         useValue: {
                              existingMpts: signal([]),
                              mptIssuanceId: jasmine.createSpy().and.returnValue(''),
                              setField: jasmine.createSpy(),
                              resetMptFields: jasmine.createSpy(),
                              reset: jasmine.createSpy(),
                              clear: jasmine.createSpy(),
                         },
                    },
                    { provide: ConnectionGuardService, useValue: { isConnected: signal(true) } },
                    {
                         provide: ActivatedRoute,
                         useValue: {
                              params: of({}),
                              queryParams: of({}),
                              fragment: of(null),
                              data: of({}),
                              paramMap: of(convertToParamMap({})),
                              queryParamMap: of(convertToParamMap({})),
                              snapshot: {
                                   params: {},
                                   queryParams: {},
                                   data: {},
                                   paramMap: convertToParamMap({}),
                                   queryParamMap: convertToParamMap({}),
                              },
                         },
                    },
                    // Escrow store with writable signals
                    {
                         provide: EscrowStoreService,
                         useValue: {
                              amount: signal(''),
                              destination: signal(''),
                              condition: signal(''),
                              fulfillment: signal(''),
                              escrowSequenceNumber: signal(''),
                              escrowOwner: signal(''),
                              outstandingEscrowCollapsed: signal(false),
                              enableEscrowFinishAfterExpirationDate: signal(false),
                              escrowFinishAfterExpirationDate: signal(''),
                              enableEscrowCancelAfterExpirationDate: signal(false),
                              escrowCancelAfterExpirationDate: signal(''),
                              allEscrowsRaw: signal([]),
                              existingEscrow: signal([]),
                              setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                                   // Allow writes to be observed
                                   (this as any)[field]?.set?.(value);
                              }),
                              getField: jasmine.createSpy('getField'),
                         },
                    },
                    {
                         provide: XrplTxOptionsStore,
                         useValue: {
                              destinationTag: signal(''),
                              setField: jasmine.createSpy('setField'),
                              getAll: jasmine.createSpy('getAll').and.returnValue({}),
                              reset: jasmine.createSpy('reset'),
                         },
                    },
                    {
                         provide: AccountConfiguratorStoreService,
                         useValue: {
                              multiSigningEnabled: signal(false),
                              regularKeySigningEnabled: signal(false),
                              getAll: jasmine.createSpy('getAll').and.returnValue({}),
                         },
                    },
                    {
                         provide: UtilsService,
                         useValue: {
                              preventNegative: jasmine.createSpy('preventNegative'),
                         },
                    },
               ],
          })
               .overrideComponent(TimeBasedEscrowComponent, {
                    set: {
                         imports: [
                              StubTabMenuWithInfoComponent,
                              StubWarningMessageComponent,
                              StubEscrowsCreateComponent,
                              StubEscrowsFinishComponent,
                              StubEscrowsCancelComponent,
                              StubToggleSliderComponent,
                              StubFieldHelperComponent,
                              StubTransactionOptionsComponent,
                              StubValidationErrorsComponent,
                              StubButtonTooltipComponent,
                              StubExecutionTimeDisplayComponent,
                              StubTransactionPreviewComponent,
                              StubFocusBorderDirective,
                              FormsModule,
                              NgIcon,
                         ],
                    },
               })
               .overrideComponent(NavbarComponent, { set: { template: '<div></div>' } })
               .overrideComponent(WalletPanelComponent, { set: { template: '<div></div>' } })
               .overrideComponent(TransactionPreviewComponent, { set: { template: '<div></div>' } })
               .compileComponents();

          fixture = TestBed.createComponent(TimeBasedEscrowComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
          await fixture.whenStable();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should set activeTab to valid tab value', async () => {
               await component.setTab('createEscrow');
               expect(vmMock.activeTab()).toBe('createEscrow');
          });

          it('isConditional should be false', () => {
               expect(component.isConditional).toBeFalse();
          });

          it('should leave time escrow fields unchanged when clearing inputs', () => {
               const escrowStore = TestBed.inject(EscrowStoreService);
               escrowStore.setField('escrowFinishAfterExpirationDate', '2030-01-01');
               (component as any).clearInputFields();
               expect(escrowStore.escrowFinishAfterExpirationDate()).toBe('2030-01-01');
          });

          it('should set activeTab to finishEscrow', async () => {
               await component.setTab('finishEscrow');
               expect(vmMock.activeTab()).toBe('finishEscrow');
          });

          it('should ignore invalid tab values', async () => {
               vmMock.activeTab.set('createEscrow');
               await component.setTab('invalidTab');
               expect(vmMock.activeTab()).toBe('createEscrow');
          });

          it('should toggle outstandingEscrowCollapsed', () => {
               const escrowStore = TestBed.inject(EscrowStoreService);
               escrowStore.setField('outstandingEscrowCollapsed', false);
               component.toggleOutstandingEscrows();
               expect(escrowStore.outstandingEscrowCollapsed()).toBeTrue();
               component.toggleOutstandingEscrows();
               expect(escrowStore.outstandingEscrowCollapsed()).toBeFalse();
          });

          it('should set enableEscrowFinishAfterExpirationDate in store', () => {
               const escrowStore = TestBed.inject(EscrowStoreService);
               component.toggleEscrowFinishAfterExpiration(true);
               expect(escrowStore.enableEscrowFinishAfterExpirationDate()).toBeTrue();
               component.toggleEscrowFinishAfterExpiration(false);
               expect(escrowStore.enableEscrowFinishAfterExpirationDate()).toBeFalse();
          });

          it('should set enableEscrowCancelAfterExpirationDate in store', () => {
               const escrowStore = TestBed.inject(EscrowStoreService);
               component.toggleEscrowCancelAfterExpiration(true);
               expect(escrowStore.enableEscrowCancelAfterExpirationDate()).toBeTrue();
          });

          it('should set escrowFinishAfterExpirationDate to empty string', () => {
               const escrowStore = TestBed.inject(EscrowStoreService);
               escrowStore.setField('escrowFinishAfterExpirationDate', '2030-01-01');
               component.clearEscrowFinishAfterExpiration();
               expect(escrowStore.escrowFinishAfterExpirationDate()).toBe('');
          });

          it('should set escrowCancelAfterExpirationDate to empty string', () => {
               const escrowStore = TestBed.inject(EscrowStoreService);
               escrowStore.setField('escrowCancelAfterExpirationDate', '2030-06-01');
               component.clearEscrowCancelAfterExpiration();
               expect(escrowStore.escrowCancelAfterExpirationDate()).toBe('');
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
          it('should pass timeMenuTabs to app-tab-menu-with-info', () => {
               const menu = fixture.debugElement.query(By.directive(StubTabMenuWithInfoComponent));
               expect(menu.componentInstance.tabs).toBe(component.timeMenuTabs);
          });

          it('should pass active tab to app-tab-menu-with-info', () => {
               const menu = fixture.debugElement.query(By.directive(StubTabMenuWithInfoComponent));
               expect(menu.componentInstance.active).toBe(component.escrowTransactionViewModelService.activeTab());
          });

          it('should pass timeTabMeta to app-tab-menu-with-info', () => {
               const menu = fixture.debugElement.query(By.directive(StubTabMenuWithInfoComponent));
               expect(menu.componentInstance.metaMap).toBe(component.timeTabMeta);
          });

          it('should wire (activeChange) to setTab', () => {
               spyOn(component, 'setTab');
               const menu = fixture.debugElement.query(By.directive(StubTabMenuWithInfoComponent));
               menu.componentInstance.activeChange.emit('finishEscrow');
               expect(component.setTab).toHaveBeenCalledWith('finishEscrow');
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
               txUiMock.warningMessage = 'Test warning';
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="warning-message"]')).toBeTruthy();
          });

          it('should pass safeWarningMessage to app-warning-message', () => {
               txUiMock.warningMessage = 'Test warning';
               fixture.detectChanges();
               const warning = fixture.debugElement.query(By.directive(StubWarningMessageComponent));
               expect(warning.componentInstance.warningMessage).toBe('Test warning');
          });
     });

     // ---------------------------------------------------------------------
     // createEscrow tab
     // ---------------------------------------------------------------------

     describe('createEscrow tab', () => {
          beforeEach(() => {
               vmMock.activeTab.set('createEscrow');
               fixture.detectChanges();
          });

          it('should render app-escrows-create', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="escrows-create"]')).toBeTruthy();
          });

          it('should not render app-escrows-finish', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="escrows-finish"]')).toBeNull();
          });

          it('should not render app-escrows-cancel', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="escrows-cancel"]')).toBeNull();
          });

          it('should pass currentAddress to app-escrows-create', () => {
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               expect(child.componentInstance.currentAddress).toBe(component.currentAddress());
          });

          it('should pass lastIntendedDestination to app-escrows-create', () => {
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               expect(child.componentInstance.lastIntendedDestination).toBe(component.lastIntendedDestination());
          });

          it('should pass selectedDestinationAddress to app-escrows-create', () => {
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               expect(child.componentInstance.selectedDestinationAddress).toBe(component.selectedDestinationAddress());
          });

          it('should pass wantsOptions to app-escrows-create', () => {
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               expect(child.componentInstance.wantsOptions).toBe(txUiMock.wantsOptions());
          });

          it('should pass canSubmit to app-escrows-create', () => {
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               expect(child.componentInstance.canSubmit).toBe(component.canSubmit());
          });

          it('should pass tab to app-escrows-create', () => {
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               expect(child.componentInstance.tab).toBe(component.escrowTransactionViewModelService.activeTab());
          });

          it('should pass isConditional to app-escrows-create', () => {
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               expect(child.componentInstance.isConditional).toBe(component.isConditional);
          });

          it('should wire (clearFields) to clearInputFields', () => {
               spyOn(component as any, 'clearInputFields');
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               child.componentInstance.clearFields.emit();
               expect((component as any).clearInputFields).toHaveBeenCalled();
          });

          it('should wire (searchQueryChange) to handleSearchQueryChange', () => {
               spyOn(component, 'handleSearchQueryChange');
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               child.componentInstance.searchQueryChange.emit('rDest');
               expect(component.handleSearchQueryChange).toHaveBeenCalledWith('rDest');
          });

          it('should wire (destinationChange) to handleDestinationChange', () => {
               spyOn(component, 'handleDestinationChange');
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               child.componentInstance.destinationChange.emit({ id: 'rDest', display: 'rDest' });
               expect(component.handleDestinationChange).toHaveBeenCalledWith({ id: 'rDest', display: 'rDest' } as any);
          });

          it('should wire (toggleOptions) to txUiService.toggleOptions', () => {
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               child.componentInstance.toggleOptions.emit(true);
               expect(txUiMock.toggleOptions).toHaveBeenCalledWith(true);
          });

          it('should wire (canCreateEscrowChange) to handleCanCreateEscrowChange', () => {
               spyOn(component, 'handleCanCreateEscrowChange');
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               child.componentInstance.canCreateEscrowChange.emit(true);
               expect(component.handleCanCreateEscrowChange).toHaveBeenCalledWith(true);
          });

          it('should wire (validationErrorsChange) to handleValidationErrors with title', () => {
               spyOn(component, 'handleValidationErrors');
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               child.componentInstance.validationErrorsChange.emit(['error']);
               expect(component.handleValidationErrors).toHaveBeenCalledWith(
                    ['error'],
                    'Escrow create validation issues:'
               );
          });
     });

     // ---------------------------------------------------------------------
     // finishEscrow tab
     // ---------------------------------------------------------------------

     describe('finishEscrow tab', () => {
          beforeEach(() => {
               vmMock.activeTab.set('finishEscrow');
               fixture.detectChanges();
          });

          it('should render app-escrows-finish', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="escrows-finish"]')).toBeTruthy();
          });

          it('should not render app-escrows-create', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="escrows-create"]')).toBeNull();
          });

          it('should not render app-escrows-cancel', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="escrows-cancel"]')).toBeNull();
          });

          it('should wire (validationErrorsChange) to handleValidationErrors with title', () => {
               spyOn(component, 'handleValidationErrors');
               const child = fixture.debugElement.query(By.directive(StubEscrowsFinishComponent));
               child.componentInstance.validationErrorsChange.emit(['error']);
               expect(component.handleValidationErrors).toHaveBeenCalledWith(
                    ['error'],
                    'Escrow finish validation issues:'
               );
          });
     });

     // ---------------------------------------------------------------------
     // cancelEscrow tab
     // ---------------------------------------------------------------------

     describe('cancelEscrow tab', () => {
          beforeEach(() => {
               vmMock.activeTab.set('cancelEscrow');
               fixture.detectChanges();
          });

          it('should render app-escrows-cancel', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="escrows-cancel"]')).toBeTruthy();
          });

          it('should not render app-escrows-create', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="escrows-create"]')).toBeNull();
          });

          it('should not render app-escrows-finish', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="escrows-finish"]')).toBeNull();
          });

          it('should wire (validationErrorsChange) to handleValidationErrors with title', () => {
               spyOn(component, 'handleValidationErrors');
               const child = fixture.debugElement.query(By.directive(StubEscrowsCancelComponent));
               child.componentInstance.validationErrorsChange.emit(['error']);
               expect(component.handleValidationErrors).toHaveBeenCalledWith(
                    ['error'],
                    'Escrow cancel validation issues:'
               );
          });
     });

     // ---------------------------------------------------------------------
     // Optional fields card (createEscrow only)
     // ---------------------------------------------------------------------

     describe('Optional fields card', () => {
          beforeEach(() => {
               vmMock.activeTab.set('createEscrow');
               fixture.detectChanges();
          });

          it('should render the option-toggle-row', () => {
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeTruthy();
          });

          it('should render the toggle slider', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="toggle-slider"]')).toBeTruthy();
          });

          it('should pass checked from txUiService.wantsOptions', () => {
               txUiMock.wantsOptions.set(true);
               fixture.detectChanges();
               const slider = fixture.debugElement.query(By.directive(StubToggleSliderComponent));
               expect(slider.componentInstance.checked).toBeTrue();
          });

          it('should render the option fields as a green text button', () => {
               const button = fixture.nativeElement.querySelector('.option-toggle-row button.text-emerald-600');
               expect(button).toBeTruthy();
               expect(button.textContent.trim()).toBe('Include option fields in transaction');
          });

          it('should toggle options from the option fields button', () => {
               spyOn(component, 'toggleOptions');
               const button = fixture.nativeElement.querySelector('.option-toggle-row button.text-emerald-600');
               button.click();
               expect(component.toggleOptions).toHaveBeenCalledWith(true);
          });

          it('should render the "Include option fields in transaction" text', () => {
               expect(fixture.nativeElement.textContent).toContain('Include option fields in transaction');
          });

          it('should call toggleOptionalFieldsHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleOptionalFieldsHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleOptionalFieldsHelper).toHaveBeenCalled();
          });

          it('should render the Optional Fields field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const optionalHelper = helpers.find((h) => h.componentInstance.title === 'Optional Fields');
               expect(optionalHelper).toBeTruthy();
          });

          it('should pass optionalFieldsHelperItems to the Optional Fields field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const optionalHelper = helpers.find((h) => h.componentInstance.title === 'Optional Fields');
               expect(optionalHelper!.componentInstance.items).toBe(component.optionalFieldsHelperItems);
          });

          it('should pass showOptionalFieldsHelper to the Optional Fields field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const optionalHelper = helpers.find((h) => h.componentInstance.title === 'Optional Fields');
               expect(optionalHelper!.componentInstance.show).toBe(component.showOptionalFieldsHelper());
          });

          it('should not render the destination tag section when wantsOptions is false', () => {
               txUiMock.wantsOptions.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="destinationTag"]')).toBeNull();
          });

          it('should render the destination tag section when wantsOptions is true', () => {
               txUiMock.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="destinationTag"]')).toBeTruthy();
          });

          it('should render the Destination Tag label', () => {
               txUiMock.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Destination Tag');
          });

          it('should render the Destination Tag description', () => {
               txUiMock.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'Destination Tag identifies the recipient within a shared address.'
               );
          });

          it('should call toggleDestinationTagHelper when the destination tag toggle is clicked', () => {
               txUiMock.wantsOptions.set(true);
               fixture.detectChanges();
               spyOn(component, 'toggleDestinationTagHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[toggles.length - 1] as HTMLButtonElement).click();
               expect(component.toggleDestinationTagHelper).toHaveBeenCalled();
          });

          it('should render the destinationTag input when wantsOptions is true', () => {
               txUiMock.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input[name="destinationTag"]')).toBeTruthy();
          });

          it('should call tagValidatorService.onDestinationTagInput on input', () => {
               txUiMock.wantsOptions.set(true);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="destinationTag"]');
               input.dispatchEvent(new Event('input'));
               expect(component.tagValidatorService.onDestinationTagInput).toHaveBeenCalled();
          });

          it('should call tagValidatorService.onDestinationTagBlur on blur', () => {
               txUiMock.wantsOptions.set(true);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="destinationTag"]');
               input.dispatchEvent(new FocusEvent('blur'));
               expect(component.tagValidatorService.onDestinationTagBlur).toHaveBeenCalled();
          });

          it('should call utilsService.preventNegative on keydown', () => {
               txUiMock.wantsOptions.set(true);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="destinationTag"]');
               input.dispatchEvent(new KeyboardEvent('keydown', { key: '-' }));
               expect(component.utilsService.preventNegative).toHaveBeenCalled();
          });

          it('should render the clear button when destinationTag has value', () => {
               txUiMock.wantsOptions.set(true);
               component.xrplTxOptionsStore.setField('destinationTag', '12345');
               fixture.detectChanges();
               const clearBtn = fixture.nativeElement.querySelector('button.clearInputXmark');
               expect(clearBtn).toBeTruthy();
          });

          it('should not render the clear button when destinationTag is empty', () => {
               txUiMock.wantsOptions.set(true);
               component.xrplTxOptionsStore.setField('destinationTag', '');
               fixture.detectChanges();
               const clearBtn = fixture.nativeElement.querySelector('button.clearInputXmark');
               expect(clearBtn).toBeNull();
          });

          it('should call xrplTxOptionsStore.setField on clear button click', () => {
               txUiMock.wantsOptions.set(true);
               component.xrplTxOptionsStore.setField('destinationTag', '12345');
               fixture.detectChanges();
               const clearBtn: HTMLButtonElement = fixture.nativeElement.querySelector('button.clearInputXmark');
               clearBtn.click();
               expect(component.xrplTxOptionsStore.setField).toHaveBeenCalledWith('destinationTag', '');
          });

          it('should render the Destination Tag field-helper', () => {
               txUiMock.wantsOptions.set(true);
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const tagHelper = helpers.find((h) => h.componentInstance.title === 'Destination Tag');
               expect(tagHelper).toBeTruthy();
          });

          it('should not render the optional fields card on finishEscrow tab', () => {
               vmMock.activeTab.set('finishEscrow');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeNull();
          });

          it('should not render the optional fields card on cancelEscrow tab', () => {
               vmMock.activeTab.set('cancelEscrow');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeNull();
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
               expect(opts.componentInstance.showWhenTab).toEqual(['createEscrow', 'finishEscrow', 'cancelEscrow']);
          });

          it('should pass activeTab to app-transaction-options', () => {
               const opts = fixture.debugElement.query(By.directive(StubTransactionOptionsComponent));
               expect(opts.componentInstance.activeTab).toBe(component.escrowTransactionViewModelService.activeTab());
          });

          it('should pass multiSigningEnabled to app-transaction-options', () => {
               const opts = fixture.debugElement.query(By.directive(StubTransactionOptionsComponent));
               expect(opts.componentInstance.multiSigningEnabled).toBe(
                    component.accountConfiguratorStoreService.multiSigningEnabled()
               );
          });

          it('should pass regularKeySigningEnabled to app-transaction-options', () => {
               const opts = fixture.debugElement.query(By.directive(StubTransactionOptionsComponent));
               expect(opts.componentInstance.regularKeySigningEnabled).toBe(
                    component.accountConfiguratorStoreService.regularKeySigningEnabled()
               );
          });
     });

     // ---------------------------------------------------------------------
     // Validation errors
     // ---------------------------------------------------------------------

     describe('Validation errors', () => {
          it('should render app-validation-errors', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="validation-errors"]')).toBeTruthy();
          });

          it('should pass errors to app-validation-errors', () => {
               component.validationErrors.set(['Error 1']);
               fixture.detectChanges();
               const errors = fixture.debugElement.query(By.directive(StubValidationErrorsComponent));
               expect(errors.componentInstance.errors).toEqual(['Error 1']);
          });

          it('should pass title to app-validation-errors', () => {
               component.validationTitle.set('Test title');
               fixture.detectChanges();
               const errors = fixture.debugElement.query(By.directive(StubValidationErrorsComponent));
               expect(errors.componentInstance.title).toBe('Test title');
          });
     });

     // ---------------------------------------------------------------------
     // Primary action button — createEscrow
     // ---------------------------------------------------------------------

     describe('Primary action button — createEscrow', () => {
          beforeEach(() => {
               vmMock.activeTab.set('createEscrow');
               fixture.detectChanges();
          });

          it('should render the "Create Escrow" primary button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-primary')
               ) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe(component.escrowUtilService.createEscrowButtonLabel());
          });

          it('should apply opacity-50 when cannot perform action', () => {
               spyOn(component, 'canPerformAction').and.returnValue(false);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-primary')
               ) as HTMLButtonElement;
               expect(btn.classList.contains('opacity-50')).toBeTrue();
          });

          it('should not apply opacity-50 when can perform action', () => {
               spyOn(component, 'canPerformAction').and.returnValue(true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-primary')
               ) as HTMLButtonElement;
               expect(btn.classList.contains('opacity-50')).toBeFalse();
          });

          it('should call performAction when primary button clicked and allowed', () => {
               spyOn(component, 'canPerformAction').and.returnValue(true);
               spyOn(component, 'performAction');
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-primary')
               ) as HTMLButtonElement;
               btn.click();
               expect(component.performAction).toHaveBeenCalled();
          });

          it('should not call performAction when primary button clicked and not allowed', () => {
               spyOn(component, 'canPerformAction').and.returnValue(false);
               spyOn(component, 'performAction');
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-primary')
               ) as HTMLButtonElement;
               btn.click();
               expect(component.performAction).not.toHaveBeenCalled();
          });

          it('should pass getButtonTooltip() to app-button-tooltip', () => {
               const tooltip = fixture.debugElement.query(By.directive(StubButtonTooltipComponent));
               expect(tooltip.componentInstance.tooltipText).toBe(component.getButtonTooltip());
          });
     });

     // ---------------------------------------------------------------------
     // Primary action button — finishEscrow
     // ---------------------------------------------------------------------

     describe('Primary action button — finishEscrow', () => {
          beforeEach(() => {
               vmMock.activeTab.set('finishEscrow');
               fixture.detectChanges();
          });

          it('should render the "Finish Escrow" blue button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-blue')
               ) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe(component.escrowUtilService.finishEscrowButtonLabel());
          });

          it('should not render the "Create Escrow" primary button', () => {
               const btn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-primary')
               );
               expect(btn).toBeUndefined();
          });

          it('should call performAction when finish button clicked and allowed', () => {
               spyOn(component, 'canPerformAction').and.returnValue(true);
               spyOn(component, 'performAction');
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-blue')
               ) as HTMLButtonElement;
               btn.click();
               expect(component.performAction).toHaveBeenCalled();
          });

          it('should apply opacity-50 when cannot perform action', () => {
               spyOn(component, 'canPerformAction').and.returnValue(false);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-blue')
               ) as HTMLButtonElement;
               expect(btn.classList.contains('opacity-50')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Primary action button — cancelEscrow
     // ---------------------------------------------------------------------

     describe('Primary action button — cancelEscrow', () => {
          beforeEach(() => {
               vmMock.activeTab.set('cancelEscrow');
               fixture.detectChanges();
          });

          it('should render the "Cancel Escrow" red button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-red')
               ) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe(component.escrowUtilService.cancelEscrowButtonLabel());
          });

          it('should not render the "Create Escrow" primary button', () => {
               const btn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-primary')
               );
               expect(btn).toBeUndefined();
          });

          it('should call performAction when cancel button clicked and allowed', () => {
               spyOn(component, 'canPerformAction').and.returnValue(true);
               spyOn(component, 'performAction');
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-red')
               ) as HTMLButtonElement;
               btn.click();
               expect(component.performAction).toHaveBeenCalled();
          });

          it('should apply opacity-50 when cannot perform action', () => {
               spyOn(component, 'canPerformAction').and.returnValue(false);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-red')
               ) as HTMLButtonElement;
               expect(btn.classList.contains('opacity-50')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Clear All Fields button
     // ---------------------------------------------------------------------

     describe('Clear All Fields button', () => {
          it('should render the "Clear All Fields" button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Clear All Fields'
               ) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.classList.contains('btn-secondary')).toBeTrue();
          });

          it('should call clearInputFields when clicked', () => {
               spyOn(component as any, 'clearInputFields');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Clear All Fields'
               ) as HTMLButtonElement;
               btn.click();
               expect((component as any).clearInputFields).toHaveBeenCalled();
          });

          it('should disable the button when not idle', () => {
               spyOn(component, 'isIdle').and.returnValue(false);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Clear All Fields'
               ) as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should disable the button when no wallets', () => {
               spyOn(component, 'hasWallets').and.returnValue(false);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Clear All Fields'
               ) as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should enable the button when idle and has wallets', () => {
               spyOn(component, 'isIdle').and.returnValue(true);
               spyOn(component, 'hasWallets').and.returnValue(true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Clear All Fields'
               ) as HTMLButtonElement;
               expect(btn.disabled).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Execution time
     // ---------------------------------------------------------------------

     describe('Execution time', () => {
          it('should not render app-execution-time-display when executionTime is empty', () => {
               (component as any).executionTime.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="execution-time"]')).toBeNull();
          });

          it('should render app-execution-time-display when executionTime is set', () => {
               (component as any).executionTime.set('Execution time: 50 ms');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="execution-time"]')).toBeTruthy();
          });

          it('should pass executionTime to app-execution-time-display', () => {
               (component as any).executionTime.set('Execution time: 50 ms');
               fixture.detectChanges();
               const display = fixture.debugElement.query(By.directive(StubExecutionTimeDisplayComponent));
               expect(display.componentInstance.time).toBe('Execution time: 50 ms');
          });
     });

     // ---------------------------------------------------------------------
     // safeWarningMessage
     // ---------------------------------------------------------------------

     describe('safeWarningMessage', () => {
          it('should return empty string when warningMessage is empty', () => {
               txUiMock.warningMessage = '';
               expect(component.safeWarningMessage()).toBe('');
          });

          it('should return the warningMessage when set', () => {
               txUiMock.warningMessage = 'Test warning';
               expect(component.safeWarningMessage()).toBe('Test warning');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle undefined executionTime', () => {
               (component as any).executionTime.set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle rapid tab switches', () => {
               vmMock.activeTab.set('createEscrow');
               fixture.detectChanges();
               vmMock.activeTab.set('finishEscrow');
               fixture.detectChanges();
               vmMock.activeTab.set('cancelEscrow');
               fixture.detectChanges();
               vmMock.activeTab.set('createEscrow');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="escrows-create"]')).toBeTruthy();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
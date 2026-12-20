import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, computed, Directive } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { provideRouter, ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';

import { ConditionalEscrowComponent } from './conditional-escrow.component';
import { EscrowBaseComponent } from '../escrow-base/escrow-base.component';
import { EscrowStoreService } from '../../../services/escrow/escrow-store/escrow-store.service';
import { TransactionUiService } from '../../../services/transaction-ui/transaction-ui.service';
import { ToastService } from '../../../services/utils/toast/toast.service';
import { UtilsService } from '../../../services/utils/util-service/utils.service';
import { WalletManagerService } from '../../../services/wallets/manager/wallet-manager.service';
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
     @Input() isConditional: any;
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

describe('ConditionalEscrowComponent', () => {
     let component: ConditionalEscrowComponent;
     let fixture: ComponentFixture<ConditionalEscrowComponent>;
     let escrowStoreService: any;
     let transactionUiService: any;
     let walletManagerService: any;
     let toastService: any;
     let utilsService: any;

     const mockWallets = signal([{ address: 'rTestAddress', classicAddress: 'rTestAddress', name: 'Test Wallet', seed: '' }]);
     const mockSelectedIndex = signal(0);
     const mockHasWallets = computed(() => mockWallets().length > 0);

     beforeEach(async () => {
          escrowStoreService = {
               setField: jasmine.createSpy('setField'),
               getField: jasmine.createSpy('getField'),
               condition: signal(''),
               fulfillment: signal(''),
               amount: signal(''),
               destination: signal(''),
               cancelAfter: signal(''),
               finishAfter: signal(''),
               resetEscrowFields: jasmine.createSpy('resetEscrowFields'),
               setEnableFinishAfter: jasmine.createSpy('setEnableFinishAfter'),
               setEnableCancelAfter: jasmine.createSpy('setEnableCancelAfter'),
               existingEscrow: signal([]),
               allEscrowsRaw: signal([]),
               expiredOrFulfilledEscrows: signal([]),
               existingIOUs: signal([]),
               existingMpts: signal([]),
               escrowSequenceNumber: signal(''),
          };

          transactionUiService = {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
               spinner: signal(false),
               explorerUrl: signal('https://testnet.xrpl.org/'),
               warningMessage: '',
               clearAllOptionsAndMessages: jasmine.createSpy('clearAllOptionsAndMessages'),
               setError: jasmine.createSpy('setError'),
               setInfoMessage: jasmine.createSpy('setInfoMessage'),
               toggleOptions: jasmine.createSpy('toggleOptions'),
          };

          walletManagerService = {
               wallets: mockWallets.asReadonly(),
               selectedIndex: mockSelectedIndex.asReadonly(),
               hasWallets: mockHasWallets,
               currentWallet: computed(() => mockWallets()[mockSelectedIndex()] || {}),
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue({
                    address: 'rTestAddress',
                    classicAddress: 'rTestAddress',
                    name: 'Test Wallet',
                    seed: '',
               }),
               getSelectedIndex: jasmine.createSpy('getSelectedIndex').and.returnValue(0),
               setSelectedIndex: jasmine.createSpy('setSelectedIndex'),
               ensureWalletSelected: jasmine.createSpy('ensureWalletSelected').and.returnValue(true),
               isEditing: jasmine.createSpy('isEditing').and.returnValue(false),
               startEdit: jasmine.createSpy('startEdit'),
               saveEdit: jasmine.createSpy('saveEdit'),
               cancelEdit: jasmine.createSpy('cancelEdit'),
               deleteWallet: jasmine.createSpy('deleteWallet'),
               updateWallets: jasmine.createSpy('updateWallets'),
               addWallet: jasmine.createSpy('addWallet'),
               setWallets: jasmine.createSpy('setWallets'),
          };

          toastService = {
               error: jasmine.createSpy('error'),
               success: jasmine.createSpy('success'),
               info: jasmine.createSpy('info'),
          };

          utilsService = {
               formatAmount: jasmine.createSpy('formatAmount').and.callFake((val: any) => val),
               isValidAddress: jasmine.createSpy('isValidAddress').and.returnValue(true),
               preventNegative: jasmine.createSpy('preventNegative'),
          };

          await TestBed.configureTestingModule({
               imports: [ConditionalEscrowComponent, FormsModule, NgIcon],
               providers: [
                    provideRouter([]),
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
                    { provide: EscrowStoreService, useValue: escrowStoreService },
                    { provide: TransactionUiService, useValue: transactionUiService },
                    { provide: WalletManagerService, useValue: walletManagerService },
                    { provide: ToastService, useValue: toastService },
                    { provide: UtilsService, useValue: utilsService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroQuestionMarkCircle }),
               ],
          })
               .overrideComponent(ConditionalEscrowComponent, {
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
               .compileComponents();

          fixture = TestBed.createComponent(ConditionalEscrowComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          escrowStoreService.setField.calls.reset();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should override isConditional to true', () => {
               expect(component.isConditional).toBeTrue();
          });

          it('should initialize conditionSignal as empty string', () => {
               expect(component.conditionSignal()).toBe('');
          });

          it('should initialize fulfillmentSignal as empty string', () => {
               expect(component.fulfillmentSignal()).toBe('');
          });

          it('should set conditionSignal value', () => {
               const testCondition = 'test-condition-123';
               component.setCondition(testCondition);
               expect(component.conditionSignal()).toBe(testCondition);
          });

          it('should call escrowStoreService.setField with condition', () => {
               const testCondition = 'test-condition-456';
               component.setCondition(testCondition);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('condition', testCondition);
          });

          it('should handle empty string in setCondition', () => {
               component.setCondition('');
               expect(component.conditionSignal()).toBe('');
               expect(escrowStoreService.setField).toHaveBeenCalledWith('condition', '');
          });

          it('should handle long condition strings', () => {
               const longCondition = 'a'.repeat(1000);
               component.setCondition(longCondition);
               expect(component.conditionSignal()).toBe(longCondition);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('condition', longCondition);
          });

          it('should set fulfillmentSignal value', () => {
               const testFulfillment = 'test-fulfillment-123';
               component.setFulfillment(testFulfillment);
               expect(component.fulfillmentSignal()).toBe(testFulfillment);
          });

          it('should call escrowStoreService.setField with fulfillment', () => {
               const testFulfillment = 'test-fulfillment-456';
               component.setFulfillment(testFulfillment);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('fulfillment', testFulfillment);
          });

          it('should handle empty string in setFulfillment', () => {
               component.setFulfillment('');
               expect(component.fulfillmentSignal()).toBe('');
               expect(escrowStoreService.setField).toHaveBeenCalledWith('fulfillment', '');
          });

          it('should generate condition and fulfillment strings', () => {
               const result = component.generateCondition();
               expect(result.condition).toBeDefined();
               expect(result.fulfillment).toBeDefined();
               expect(typeof result.condition).toBe('string');
               expect(typeof result.fulfillment).toBe('string');
               expect(result.condition.length).toBeGreaterThan(0);
               expect(result.fulfillment.length).toBeGreaterThan(0);
          });

          it('should generate uppercase hex strings', () => {
               const result = component.generateCondition();
               expect(result.condition).toMatch(/^[0-9A-F]+$/);
               expect(result.fulfillment).toMatch(/^[0-9A-F]+$/);
          });

          it('should call generateCondition from getCondition', () => {
               spyOn(component, 'generateCondition').and.returnValue({
                    condition: 'generated-condition',
                    fulfillment: 'generated-fulfillment',
               });
               component.getCondition();
               expect(component.generateCondition).toHaveBeenCalled();
          });

          it('should set condition field via getCondition', () => {
               spyOn(component, 'generateCondition').and.returnValue({
                    condition: 'generated-condition',
                    fulfillment: 'generated-fulfillment',
               });
               component.getCondition();
               expect(escrowStoreService.setField).toHaveBeenCalledWith('condition', 'generated-condition');
          });

          it('should set fulfillment field via getCondition', () => {
               spyOn(component, 'generateCondition').and.returnValue({
                    condition: 'generated-condition',
                    fulfillment: 'generated-fulfillment',
               });
               component.getCondition();
               expect(escrowStoreService.setField).toHaveBeenCalledWith('fulfillment', 'generated-fulfillment');
          });

          it('should clear conditionSignal in clearInputFields', () => {
               component.setCondition('test-condition');
               component.setFulfillment('test-fulfillment');
               escrowStoreService.setField.calls.reset();
               (component as any).clearInputFields();
               expect(component.conditionSignal()).toBe('');
          });

          it('should clear fulfillmentSignal in clearInputFields', () => {
               component.setCondition('test-condition');
               component.setFulfillment('test-fulfillment');
               escrowStoreService.setField.calls.reset();
               (component as any).clearInputFields();
               expect(component.fulfillmentSignal()).toBe('');
          });

          it('should clear condition in store via clearInputFields', () => {
               component.setCondition('test-condition');
               escrowStoreService.setField.calls.reset();
               (component as any).clearInputFields();
               expect(escrowStoreService.setField).toHaveBeenCalledWith('condition', '');
          });

          it('should clear fulfillment in store via clearInputFields', () => {
               component.setFulfillment('test-fulfillment');
               escrowStoreService.setField.calls.reset();
               (component as any).clearInputFields();
               expect(escrowStoreService.setField).toHaveBeenCalledWith('fulfillment', '');
          });

          it('should call setField twice in clearInputFields', () => {
               escrowStoreService.setField.calls.reset();
               (component as any).clearInputFields();
               expect(escrowStoreService.setField).toHaveBeenCalledTimes(2);
          });

          it('should handle special characters in condition', () => {
               const specialChars = '!@#$%^&*()_+-=[]{}|;:,.<>?';
               component.setCondition(specialChars);
               expect(component.conditionSignal()).toBe(specialChars);
          });

          it('should handle special characters in fulfillment', () => {
               const specialChars = '!@#$%^&*()_+-=[]{}|;:,.<>?';
               component.setFulfillment(specialChars);
               expect(component.fulfillmentSignal()).toBe(specialChars);
          });

          it('should handle hex values for condition', () => {
               const hexValue = 'A1B2C3D4E5F67890';
               component.setCondition(hexValue);
               expect(component.conditionSignal()).toBe(hexValue);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('condition', hexValue);
          });

          it('should handle hex values for fulfillment', () => {
               const hexValue = 'F1E2D3C4B5A67890';
               component.setFulfillment(hexValue);
               expect(component.fulfillmentSignal()).toBe(hexValue);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('fulfillment', hexValue);
          });

          it('should handle rapid successive updates', () => {
               escrowStoreService.setField.calls.reset();
               for (let i = 0; i < 10; i++) {
                    component.setCondition(`condition-${i}`);
                    component.setFulfillment(`fulfillment-${i}`);
               }
               expect(component.conditionSignal()).toBe('condition-9');
               expect(component.fulfillmentSignal()).toBe('fulfillment-9');
               expect(escrowStoreService.setField).toHaveBeenCalledTimes(20);
          });

          it('should extend EscrowBaseComponent', () => {
               expect(component instanceof EscrowBaseComponent).toBeTrue();
          });

          it('should have access to escrowStoreService from base', () => {
               expect(component.escrowStoreService).toBe(escrowStoreService);
          });

          it('should have access to walletManagerService from base', () => {
               expect(component.walletManagerService).toBe(walletManagerService);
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
          it('should pass conditionMenuTabs to app-tab-menu-with-info', () => {
               const menu = fixture.debugElement.query(By.directive(StubTabMenuWithInfoComponent));
               expect(menu.componentInstance.tabs).toBe(component.conditionMenuTabs);
          });

          it('should pass active tab to app-tab-menu-with-info', () => {
               const menu = fixture.debugElement.query(By.directive(StubTabMenuWithInfoComponent));
               expect(menu.componentInstance.active).toBe(component.escrowTransactionViewModelService.activeTab());
          });

          it('should pass conditionTabMeta to app-tab-menu-with-info', () => {
               const menu = fixture.debugElement.query(By.directive(StubTabMenuWithInfoComponent));
               expect(menu.componentInstance.metaMap).toBe(component.conditionTabMeta);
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
               transactionUiService.warningMessage = 'Test warning';
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="warning-message"]')).toBeTruthy();
          });

          it('should pass safeWarningMessage to app-warning-message', () => {
               transactionUiService.warningMessage = 'Test warning';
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
               component.escrowTransactionViewModelService.activeTab.set('createEscrow');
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
               expect(child.componentInstance.wantsOptions).toBe(transactionUiService.wantsOptions());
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
               spyOn(component, 'clearInputFields');
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               child.componentInstance.clearFields.emit();
               expect(component.clearInputFields).toHaveBeenCalled();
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
               child.componentInstance.destinationChange.emit('rDest');
               expect(component.handleDestinationChange).toHaveBeenCalledWith('rDest');
          });

          it('should wire (toggleOptions) to txUiService.toggleOptions', () => {
               const child = fixture.debugElement.query(By.directive(StubEscrowsCreateComponent));
               child.componentInstance.toggleOptions.emit(true);
               expect(transactionUiService.toggleOptions).toHaveBeenCalledWith(true);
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
               component.escrowTransactionViewModelService.activeTab.set('finishEscrow');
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

          it('should pass isConditional=true to app-escrows-finish', () => {
               const child = fixture.debugElement.query(By.directive(StubEscrowsFinishComponent));
               expect(child.componentInstance.isConditional).toBeTrue();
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
               component.escrowTransactionViewModelService.activeTab.set('cancelEscrow');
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
               component.escrowTransactionViewModelService.activeTab.set('createEscrow');
               fixture.detectChanges();
          });

          it('should render the option-toggle-row', () => {
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeTruthy();
          });

          it('should render the toggle slider', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="toggle-slider"]')).toBeTruthy();
          });

          it('should pass checked from txUiService.wantsOptions', () => {
               transactionUiService.wantsOptions.set(true);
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
               transactionUiService.wantsOptions.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="destinationTag"]')).toBeNull();
          });

          it('should render the destination tag section when wantsOptions is true', () => {
               transactionUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="destinationTag"]')).toBeTruthy();
          });

          it('should render the Destination Tag label', () => {
               transactionUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Destination Tag');
          });

          it('should render the Destination Tag description', () => {
               transactionUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'Destination Tag identifies the recipient within a shared address.'
               );
          });

          it('should call toggleDestinationTagHelper when the destination tag toggle is clicked', () => {
               transactionUiService.wantsOptions.set(true);
               fixture.detectChanges();
               spyOn(component, 'toggleDestinationTagHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               // Last toggle is destination tag helper
               (toggles[toggles.length - 1] as HTMLButtonElement).click();
               expect(component.toggleDestinationTagHelper).toHaveBeenCalled();
          });

          it('should render the destinationTag input when wantsOptions is true', () => {
               transactionUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input[name="destinationTag"]')).toBeTruthy();
          });

          it('should call tagValidatorService.onDestinationTagInput on input', () => {
               transactionUiService.wantsOptions.set(true);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="destinationTag"]');
               input.dispatchEvent(new Event('input'));
               expect(component.tagValidatorService.onDestinationTagInput).toHaveBeenCalled();
          });

          it('should call tagValidatorService.onDestinationTagBlur on blur', () => {
               transactionUiService.wantsOptions.set(true);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="destinationTag"]');
               input.dispatchEvent(new FocusEvent('blur'));
               expect(component.tagValidatorService.onDestinationTagBlur).toHaveBeenCalled();
          });

          it('should call utilsService.preventNegative on keydown', () => {
               transactionUiService.wantsOptions.set(true);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="destinationTag"]');
               input.dispatchEvent(new KeyboardEvent('keydown', { key: '-' }));
               expect(component.utilsService.preventNegative).toHaveBeenCalled();
          });

          it('should render the clear button when destinationTag has value', () => {
               transactionUiService.wantsOptions.set(true);
               component.xrplTxOptionsStore.destinationTag.set('12345');
               fixture.detectChanges();
               const clearBtn = fixture.nativeElement.querySelector('button.clearInputXmark');
               expect(clearBtn).toBeTruthy();
          });

          it('should not render the clear button when destinationTag is empty', () => {
               transactionUiService.wantsOptions.set(true);
               component.xrplTxOptionsStore.destinationTag.set('');
               fixture.detectChanges();
               const clearBtn = fixture.nativeElement.querySelector('button.clearInputXmark');
               expect(clearBtn).toBeNull();
          });

          it('should call xrplTxOptionsStore.setField on clear button click', () => {
               transactionUiService.wantsOptions.set(true);
               component.xrplTxOptionsStore.destinationTag.set('12345');
               fixture.detectChanges();
               const clearBtn: HTMLButtonElement = fixture.nativeElement.querySelector('button.clearInputXmark');
               clearBtn.click();
               expect(component.xrplTxOptionsStore.setField).toHaveBeenCalledWith('destinationTag', '');
          });

          it('should render the Destination Tag field-helper', () => {
               transactionUiService.wantsOptions.set(true);
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const tagHelper = helpers.find((h) => h.componentInstance.title === 'Destination Tag');
               expect(tagHelper).toBeTruthy();
          });

          it('should not render the optional fields card on finishEscrow tab', () => {
               component.escrowTransactionViewModelService.activeTab.set('finishEscrow');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeNull();
          });

          it('should not render the optional fields card on cancelEscrow tab', () => {
               component.escrowTransactionViewModelService.activeTab.set('cancelEscrow');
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
               component.escrowTransactionViewModelService.activeTab.set('createEscrow');
               fixture.detectChanges();
          });

          it('should render the "Create Escrow" primary button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-primary')
               ) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe(component.escrowUtilService.createEscrowButtonLabel());
          });

          it('should render the "Generate Condition" blue button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-blue')
               ) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe(component.escrowUtilService.generateConditionButtonLabel());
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

          it('should call getCondition when Generate Condition button is clicked', () => {
               spyOn(component, 'getCondition');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.classList.contains('btn-blue')
               ) as HTMLButtonElement;
               btn.click();
               expect(component.getCondition).toHaveBeenCalled();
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
               component.escrowTransactionViewModelService.activeTab.set('finishEscrow');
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
               component.escrowTransactionViewModelService.activeTab.set('cancelEscrow');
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
               spyOn(component, 'clearInputFields');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Clear All Fields'
               ) as HTMLButtonElement;
               btn.click();
               expect(component.clearInputFields).toHaveBeenCalled();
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
               component.executionTime.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="execution-time"]')).toBeNull();
          });

          it('should render app-execution-time-display when executionTime is set', () => {
               component.executionTime.set('Execution time: 50 ms');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="execution-time"]')).toBeTruthy();
          });

          it('should pass executionTime to app-execution-time-display', () => {
               component.executionTime.set('Execution time: 50 ms');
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
               transactionUiService.warningMessage = '';
               expect(component.safeWarningMessage()).toBe('');
          });

          it('should return the warningMessage when set', () => {
               transactionUiService.warningMessage = 'Test warning';
               expect(component.safeWarningMessage()).toBe('Test warning');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle undefined executionTime', () => {
               component.executionTime.set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle rapid tab switches', () => {
               component.escrowTransactionViewModelService.activeTab.set('createEscrow');
               fixture.detectChanges();
               component.escrowTransactionViewModelService.activeTab.set('finishEscrow');
               fixture.detectChanges();
               component.escrowTransactionViewModelService.activeTab.set('cancelEscrow');
               fixture.detectChanges();
               component.escrowTransactionViewModelService.activeTab.set('createEscrow');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="escrows-create"]')).toBeTruthy();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
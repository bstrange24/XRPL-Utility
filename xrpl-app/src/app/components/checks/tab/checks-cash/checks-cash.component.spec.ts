import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, Directive, forwardRef } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { ChecksCashComponent } from './checks-cash.component';
import { ChecksTransactionViewModelService } from '../../../../services/checks/checks-transaction-view-model/checks-transaction-view-model.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineStoreService } from '../../../../services/trustlines/trustline-store/trustline-store.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { ChecksStoreService } from '../../../../services/checks/checks-store/checks-store.service';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroQuestionMarkCircle } from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: '<div data-testid="select-dropdown" [attr.data-placeholder]="placeholder" [attr.data-empty]="emptyMessage" [attr.data-reset]="resetTrigger" [attr.data-mode]="optionCardMode"></div>',
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() resetTrigger: any;
     @Input() optionCardMode: any;
     @Input() placeholder: any;
     @Input() emptyMessage: any;
     @Output() searchQueryChange = new EventEmitter<string>();
     @Output() valueChange = new EventEmitter<any>();
     @Output() isValid = new EventEmitter<boolean>();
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
     selector: 'app-error-message',
     standalone: true,
     template: '<div data-testid="error-message">{{ errorMessage }}</div>',
})
class StubErrorMessageComponent {
     @Input() errorMessage: any;
}

@Component({
     selector: 'app-toggle-slider',
     standalone: true,
     template: '<div data-testid="toggle-slider" [attr.data-checked]="checked"><ng-content></ng-content></div>',
})
class StubToggleSliderComponent {
     @Input() checked: any;
     @Output() checkedChange = new EventEmitter<boolean>();
}

@Component({
     selector: 'app-input-icons',
     standalone: true,
     template: '<div data-testid="input-icons" [attr.data-valid]="isValid" [attr.data-invalid]="isInvalid" [attr.data-clear]="showClear"></div>',
})
class StubInputIconsComponent {
     @Input() isValid: any;
     @Input() isInvalid: any;
     @Input() showClear: any;
     @Output() clear = new EventEmitter<void>();
}

@Directive({
     selector: '[app-focus-border]',
     standalone: true,
})
class StubFocusBorderDirective {}

/* ==================== TEST SUITE ==================== */

describe('ChecksCashComponent', () => {
     let component: ChecksCashComponent;
     let fixture: ComponentFixture<ChecksCashComponent>;
     let checksTransactionViewModelService: any;
     let txUiService: any;
     let trustlineStoreService: any;
     let checksStoreService: any;
     let currencyStoreService: any;
     let xrplTxOptionsStore: any;

     const mockCheckItems = [
          { id: 'check123', display: '100 XRP', secondary: 'rIssuer1' },
          { id: 'check456', display: '250 USD', secondary: 'rIssuer2' },
     ] as SelectItem[];

     beforeEach(async () => {
          checksTransactionViewModelService = {
               activeTab: signal('cashCheck'),
               checkItems: signal(mockCheckItems),
               filteredCheckIds: signal<string[]>(['check123', 'check456']),
               checkIdDisplay: signal(''),
               checkIdInputDisplay: signal(''),
               selectedCheckItem: signal<SelectItem | null>(null),
               selectedCheckIsExpired: signal(false),
               explorerLinks: signal(null),
               infoData: signal(null),
               selectedFullCheckForCash: signal(null),
               isIOUCheck: signal(false),
          };

          txUiService = {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
               spinner: signal(false),
               explorerUrl: signal('https://testnet.xrpl.org/'),
               stepMessage: jasmine.createSpy('stepMessage').and.returnValue(''),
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
          };

          trustlineStoreService = {
               outstandingIOUCollapsed: signal(false),
               setField: jasmine.createSpy('setField'),
               reset: jasmine.createSpy('reset'),
               getAll: jasmine.createSpy('getAll').and.returnValue({}),
          };

          checksStoreService = {
               amount: signal(''),
               checkIdField: jasmine.createSpy('checkIdField').and.returnValue(''),
               cashableChecks: signal([{ id: 'check456', sender: 'rSENDER', sendMax: { value: '250', currency: 'USD', issuer: 'rISSUER' } }]),
               checkIdSearchQuery: signal(''),
               outstandingChecksCollapsed: signal(false),
               enableExpirationDate: signal(false),
               checkExpirationDate: signal(''),
               destination: signal(''),
               resetCheckFields: jasmine.createSpy('resetCheckFields'),
               getAll: jasmine.createSpy('getAll').and.returnValue({}),
               setField: jasmine.createSpy('setField'),
               useDeliverMin: signal(false),
          };

          currencyStoreService = {
               setField: jasmine.createSpy('setField'),
          };

          xrplTxOptionsStore = {
               setField: jasmine.createSpy('setField'),
          };

          await TestBed.configureTestingModule({
               imports: [ChecksCashComponent, FormsModule, NgIcon],
               providers: [
                    { provide: ChecksTransactionViewModelService, useValue: checksTransactionViewModelService },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: TrustlineStoreService, useValue: trustlineStoreService },
                    {
                         provide: UtilsService,
                         useValue: {
                              formatAmount: jasmine.createSpy('formatAmount').and.callFake(val => val),
                              encodeIfNeeded: (value: string) => value,
                              decodeIfNeeded: (value: string) => value,
                              preventNegative: jasmine.createSpy('preventNegative'),
                         },
                    },
                    { provide: ChecksStoreService, useValue: checksStoreService },
                    { provide: CurrencyStoreService, useValue: currencyStoreService },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStore },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroQuestionMarkCircle }),
               ],
          })
               .overrideComponent(ChecksCashComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubFieldHelperComponent, StubErrorMessageComponent, StubToggleSliderComponent, StubInputIconsComponent, StubFocusBorderDirective, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(ChecksCashComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          checksStoreService.setField.calls.reset();
          checksStoreService.resetCheckFields.calls.reset();
          txUiService.clearAllFields.calls.reset();
          trustlineStoreService.setField.calls.reset();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should use the selected IOU check data instead of parsing its display string', () => {
               component.onCheckSelected({ id: 'check456', display: '250 XRP ← rSENDER' } as SelectItem);
               expect(checksStoreService.setField).toHaveBeenCalledWith('amount', '250');
               expect(checksStoreService.setField).toHaveBeenCalledWith('totalCheckAmount', '250');
               expect(checksStoreService.setField).toHaveBeenCalledWith('checkCreator', 'rSENDER');
               expect(currencyStoreService.setField).toHaveBeenCalledWith('currencyCode', 'USD');
               expect(currencyStoreService.setField).toHaveBeenCalledWith('currencyIssuer', 'rISSUER');
               expect(xrplTxOptionsStore.setField).toHaveBeenCalledWith('showEnableTrustline', true);
          });

          it('should convert XRP drops to XRP when an XRP check is selected', () => {
               checksStoreService.cashableChecks.set([{ id: 'xrp-check', sender: 'rSENDER', sendMax: '1000000' }]);
               component.onCheckSelected({ id: 'xrp-check', display: '1 XRP ← rSENDER' } as SelectItem);
               expect(checksStoreService.setField).toHaveBeenCalledWith('amount', '1');
               expect(currencyStoreService.setField).toHaveBeenCalledWith('currencyCode', 'XRP');
               expect(currencyStoreService.setField).toHaveBeenCalledWith('currencyIssuer', '');
               expect(xrplTxOptionsStore.setField).toHaveBeenCalledWith('showEnableTrustline', false);
          });

          it('should format numeric input to 6 decimal places', () => {
               const mockInput = { value: '2.5' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toBe('2.500000');
          });

          it('should format integer to 6 decimal places', () => {
               const mockInput = { value: '10' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toBe('10.000000');
          });

          it('should format decimal with more than 6 places to 6 decimal places', () => {
               const mockInput = { value: '123.456789012' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toBe('123.456789');
          });

          it('should not modify empty input', () => {
               const mockInput = { value: '' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toBe('');
          });

          it('should not modify non-numeric input', () => {
               const mockInput = { value: 'abc' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toBe('abc');
          });

          it('should handle negative numbers', () => {
               const mockInput = { value: '-5.5' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toBe('-5.500000');
          });

          it('should handle zero', () => {
               const mockInput = { value: '0' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toBe('0.000000');
          });

          it('should handle large numbers with precision limits', () => {
               const mockInput = { value: '999999999999.999999' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toMatch(/^\d+\.\d{6}$/);
               expect(Number.parseFloat(mockInput.value)).toBeCloseTo(999999999999.999999, 2);
          });

          it('should handle numbers with scientific notation', () => {
               const mockInput = { value: '1e5' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toBe('100000.000000');
          });

          it('should handle numbers with decimal scientific notation', () => {
               const mockInput = { value: '1.5e3' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toBe('1500.000000');
          });

          it('should handle very small numbers', () => {
               const mockInput = { value: '0.000001' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toBe('0.000001');
          });

          it('should accept showEnableTrustline input', () => {
               expect(component.showEnableTrustline()).toBeFalse();
               fixture.componentRef.setInput('showEnableTrustline', true);
               expect(component.showEnableTrustline()).toBeTrue();
          });

          it('should default showEnableTrustline to false', () => {
               expect(component.showEnableTrustline()).toBeFalse();
          });

          it('should have checkItems emitter', () => {
               expect(component.checkItems).toBeDefined();
               expect(component.checkItems.emit).toBeDefined();
          });

          it('should emit checkItems when called', () => {
               spyOn(component.checkItems, 'emit');
               component.checkItems.emit(mockCheckItems[0]);
               expect(component.checkItems.emit).toHaveBeenCalledWith(mockCheckItems[0]);
          });

          it('should have checkSelected emitter', () => {
               expect(component.checkSelected).toBeDefined();
               expect(component.checkSelected.emit).toBeDefined();
          });

          it('should emit checkSelected when called', () => {
               spyOn(component.checkSelected, 'emit');
               component.checkSelected.emit(mockCheckItems[1]);
               expect(component.checkSelected.emit).toHaveBeenCalledWith(mockCheckItems[1]);
          });

          it('should have selectedCheckItem emitter', () => {
               expect(component.selectedCheckItem).toBeDefined();
               expect(component.selectedCheckItem.emit).toBeDefined();
          });

          it('should emit selectedCheckItem when called', () => {
               spyOn(component.selectedCheckItem, 'emit');
               component.selectedCheckItem.emit(mockCheckItems[0]);
               expect(component.selectedCheckItem.emit).toHaveBeenCalledWith(mockCheckItems[0]);
          });

          it('should emit null values', () => {
               spyOn(component.checkSelected, 'emit');
               component.checkSelected.emit(null);
               expect(component.checkSelected.emit).toHaveBeenCalledWith(null);
          });

          it('should have checksTransactionViewModelService injected', () => {
               expect(component.checksTransactionViewModelService).toBe(checksTransactionViewModelService);
          });

          it('should have txUiService injected', () => {
               expect(component.txUiService).toBe(txUiService);
          });

          it('should have utilsService injected', () => {
               expect(component.utilsService).toBeDefined();
          });

          it('should have trustlineStoreService injected', () => {
               expect(component.trustlineStoreService).toBe(trustlineStoreService);
          });

          it('should have checkStoreService injected', () => {
               expect(component.checkStoreService).toBe(checksStoreService);
          });

          it('should have access to checkItems signal', () => {
               expect(component.checksTransactionViewModelService.checkItems()).toEqual(mockCheckItems);
          });

          it('should have access to selectedCheckItem signal', () => {
               expect(component.checksTransactionViewModelService.selectedCheckItem()).toBeNull();
          });

          it('should have access to selectedCheckIsExpired signal', () => {
               expect(component.checksTransactionViewModelService.selectedCheckIsExpired()).toBeFalse();
          });

          it('should have access to activeTab signal', () => {
               expect(component.checksTransactionViewModelService.activeTab()).toBe('cashCheck');
          });

          it('should have checkStoreService.amount signal available for template', () => {
               expect(component.checkStoreService.amount).toBeDefined();
               expect(component.checkStoreService.amount()).toBe('');
          });

          it('should have checkStoreService.checkIdField method available', () => {
               expect(component.checkStoreService.checkIdField).toBeDefined();
               component.checkStoreService.checkIdField();
               expect(component.checkStoreService.checkIdField).toHaveBeenCalled();
          });

          it('should have txUiService.currentStep signal available', () => {
               expect(component.txUiService.currentStep()).toBe('idle');
          });

          it('should handle rapid focus events without errors', () => {
               const mockInput = { value: '100' } as HTMLInputElement;
               for (let i = 0; i < 10; i++) {
                    expect(() => {
                         component.onFocus({ target: mockInput } as unknown as FocusEvent);
                    }).not.toThrow();
               }
          });

          it('should handle input with leading/trailing spaces', () => {
               const mockInput = { value: '  50.5  ' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toBe('50.500000');
          });

          it('should handle large numbers within precision limits', () => {
               const mockInput = { value: '999999999999.999' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toMatch(/^\d+\.\d{6}$/);
          });

          it('should handle maximum safe integer', () => {
               const mockInput = { value: '9007199254740991' } as HTMLInputElement;
               component.onFocus({ target: mockInput } as unknown as FocusEvent);
               expect(mockInput.value).toMatch(/^\d+\.\d{6}$/);
          });

          it('should initialize with default values', () => {
               expect(component).toBeDefined();
               expect(component.showEnableTrustline()).toBeFalse();
          });

          it('should maintain component state between change detection cycles', () => {
               fixture.componentRef.setInput('showEnableTrustline', true);
               fixture.detectChanges();
               expect(component.showEnableTrustline()).toBeTrue();
               fixture.detectChanges();
               expect(component.showEnableTrustline()).toBeTrue();
          });

          it('should properly handle check selection through output', () => {
               const spy = spyOn(component.selectedCheckItem, 'emit');
               component.selectedCheckItem.emit(mockCheckItems[0]);
               expect(spy).toHaveBeenCalledWith(mockCheckItems[0]);
          });

          it('should emit check changes when checkSelected is triggered', () => {
               const spy = spyOn(component.checkSelected, 'emit');
               component.checkSelected.emit(mockCheckItems[1]);
               expect(spy).toHaveBeenCalledWith(mockCheckItems[1]);
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the card-stack container', () => {
               expect(fixture.nativeElement.querySelector('.card-stack')).toBeTruthy();
          });

          it('should render the card-stack--flush and card-stack--divided classes', () => {
               const stack: HTMLElement = fixture.nativeElement.querySelector('.card-stack');
               expect(stack.classList.contains('card-stack--flush')).toBeTrue();
               expect(stack.classList.contains('card-stack--divided')).toBeTrue();
          });

          it('should render the card-section--divided container', () => {
               expect(fixture.nativeElement.querySelector('.card-section--divided')).toBeTruthy();
          });

          it('should render the stack container', () => {
               expect(fixture.nativeElement.querySelector('.stack')).toBeTruthy();
          });

          it('should render the Check Details heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.section-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('Check Details');
          });

          it('should render the file-check lucide icon in the heading', () => {
               const icon = fixture.nativeElement.querySelector('.section-heading lucide-icon[name="file-check"]');
               expect(icon).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Check selector field
     // ---------------------------------------------------------------------

     describe('Check selector field', () => {
          it('should render the Select Check to Cash label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectCheckToCash"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Check to Cash');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the check description text', () => {
               expect(fixture.nativeElement.textContent).toContain('Check ID generated when the check was created.');
          });

          it('should render the check selector helper toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               expect(buttons.length).toBeGreaterThanOrEqual(1);
               expect(buttons[0].querySelector('ng-icon[name="heroQuestionMarkCircle"]')).toBeTruthy();
          });

          it('should call toggleCheckSelectorHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleCheckSelectorHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               (buttons[0] as HTMLButtonElement).click();
               expect(component.toggleCheckSelectorHelper).toHaveBeenCalled();
          });

          it('should render the app-select-search-dropdown', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="select-dropdown"]')).toBeTruthy();
          });

          it('should pass checkItems to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual(mockCheckItems);
          });

          it('should pass selectedCheckItem to the dropdown', () => {
               checksTransactionViewModelService.selectedCheckItem.set(mockCheckItems[1]);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(mockCheckItems[1]);
          });

          it('should pass resetTrigger to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.resetTrigger).toBe(component.resetTrigger());
          });

          it('should pass optionCardMode=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.optionCardMode).toBeTrue();
          });

          it('should pass placeholder to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.placeholder).toBe('Search by amount, address, or Check ID...');
          });

          it('should pass emptyMessage to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.emptyMessage).toBe('No checks available');
          });

          it('should wire (searchQueryChange) to handleCheckSearchQueryChange', () => {
               spyOn(component, 'handleCheckSearchQueryChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.searchQueryChange.emit('check123');
               expect(component.handleCheckSearchQueryChange).toHaveBeenCalledWith('check123');
          });

          it('should wire (valueChange) to onCheckSelected', () => {
               spyOn(component, 'onCheckSelected');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit(mockCheckItems[0]);
               expect(component.onCheckSelected).toHaveBeenCalledWith(mockCheckItems[0]);
          });

          it('should wire (isValid) to onCheckValidationChange', () => {
               spyOn(component, 'onCheckValidationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onCheckValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the field-helper with title "Select Check to Cash"', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper).toBeTruthy();
               expect(helper.componentInstance.title).toBe('Select Check to Cash');
          });

          it('should pass checkCashSelectorHelperItems to the field-helper items', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.items).toBe(component.checkCashSelectorHelperItems);
          });

          it('should pass showCheckCashSelectorHelper to the field-helper show input', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showCheckCashSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showCheckCashSelectorHelper', () => {
               const before = component.showCheckCashSelectorHelper();
               component.toggleCheckSelectorHelper();
               expect(component.showCheckCashSelectorHelper()).toBe(!before);
          });

          it('should toggle back to false on second call', () => {
               const before = component.showCheckCashSelectorHelper();
               component.toggleCheckSelectorHelper();
               component.toggleCheckSelectorHelper();
               expect(component.showCheckCashSelectorHelper()).toBe(before);
          });

          it('should reflect showCheckCashSelectorHelper in the field-helper show input after toggle', () => {
               component.toggleCheckSelectorHelper();
               fixture.detectChanges();
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showCheckCashSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Amount input section (conditionally rendered)
     // ---------------------------------------------------------------------

     describe('Amount input section', () => {
          it('should not render the amount section when selectedFullCheckForCash is null', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="amountToCash"]')).toBeNull();
          });

          it('should render the amount section when selectedFullCheckForCash is set', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="amountToCash"]')).toBeTruthy();
          });

          it('should render the Amount to Cash label with required asterisk', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="amountToCash"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Amount to Cash');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the amount description text', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Amount, in XRP or token, to cash.');
          });

          it('should render the DeliverMin helper toggle button', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggle = Array.from(buttons).find((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               expect(toggle).toBeTruthy();
          });

          it('should call toggleDeliverMinHelper when the DeliverMin toggle is clicked', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               spyOn(component, 'toggleDeliverMinHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[toggles.length - 1] as HTMLButtonElement).click();
               expect(component.toggleDeliverMinHelper).toHaveBeenCalled();
          });

          it('should render the amount input with placeholder', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('e.g. 10.5');
               expect(input.getAttribute('inputmode')).toBe('decimal');
          });

          it('should call utilsService.preventNegative on keydown', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               const event = new KeyboardEvent('keydown', { key: '-' });
               input.dispatchEvent(event);
               expect(component.utilsService.preventNegative).toHaveBeenCalled();
          });

          it('should call isFocused.set(true) on focus', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new FocusEvent('focus'));
               expect(component.isFocused()).toBeTrue();
          });

          it('should call isFocused.set(false) on blur', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               component.isFocused.set(true);
               input.dispatchEvent(new FocusEvent('blur'));
               expect(component.isFocused()).toBeFalse();
          });

          it('should render the app-input-icons when amount section is rendered', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="input-icons"]')).toBeTruthy();
          });

          it('should pass isValid to app-input-icons', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const icons = fixture.debugElement.query(By.directive(StubInputIconsComponent));
               expect(icons.componentInstance.isValid).toBeDefined();
          });

          it('should pass isInvalid to app-input-icons', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const icons = fixture.debugElement.query(By.directive(StubInputIconsComponent));
               expect(icons.componentInstance.isInvalid).toBeDefined();
          });

          it('should pass showClear to app-input-icons', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const icons = fixture.debugElement.query(By.directive(StubInputIconsComponent));
               expect(icons.componentInstance.showClear).toBeDefined();
          });

          it('should call checksStoreService.setField when input-icons clear is emitted', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const icons = fixture.debugElement.query(By.directive(StubInputIconsComponent));
               icons.componentInstance.clear.emit();
               expect(checksStoreService.setField).toHaveBeenCalledWith('amount', '');
          });

          it('should render the error message when getAmountErrorMessage returns a message', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               spyOn(component.checkValidatorService, 'getAmountErrorMessage').and.returnValue('Amount must be greater than 0');
               fixture.detectChanges();
               const err: HTMLElement = fixture.nativeElement.querySelector('.form-error');
               expect(err).toBeTruthy();
               expect(err.textContent).toContain('Amount must be greater than 0');
          });

          it('should not render the error message when getAmountErrorMessage returns empty', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               spyOn(component.checkValidatorService, 'getAmountErrorMessage').and.returnValue('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.form-error')).toBeNull();
          });

          it('should render the DeliverMin field-helper', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const deliverMin = helpers.find(h => h.componentInstance.title === 'DeliverMin');
               expect(deliverMin).toBeTruthy();
          });

          it('should pass deliverMinHelperItems to the DeliverMin field-helper', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const deliverMin = helpers.find(h => h.componentInstance.title === 'DeliverMin');
               expect(deliverMin!.componentInstance.items).toBe(component.deliverMinHelperItems);
          });

          it('should pass showDeliverMinHelper to the DeliverMin field-helper', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const deliverMin = helpers.find(h => h.componentInstance.title === 'DeliverMin');
               expect(deliverMin!.componentInstance.show).toBe(component.showDeliverMinHelper());
          });

          it('should render the expired error message when check is expired', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               checksTransactionViewModelService.selectedCheckIsExpired.set(true);
               fixture.detectChanges();
               const err = fixture.nativeElement.querySelector('[data-testid="error-message"]');
               expect(err).toBeTruthy();
               expect(err.textContent).toContain('This check has expired and can only be canceled.');
          });

          it('should not render the expired error message when check is not expired', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               checksTransactionViewModelService.selectedCheckIsExpired.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="error-message"]')).toBeNull();
          });

          it('should render the toggle-slider', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="toggle-slider"]')).toBeTruthy();
          });

          it('should pass checked from checkStoreService.useDeliverMin', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               checksStoreService.useDeliverMin.set(true);
               fixture.detectChanges();
               const slider = fixture.debugElement.query(By.directive(StubToggleSliderComponent));
               expect(slider.componentInstance.checked).toBeTrue();
          });

          it('should wire (checkedChange) to checkStoreService.setField', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               const slider = fixture.debugElement.query(By.directive(StubToggleSliderComponent));
               slider.componentInstance.checkedChange.emit(true);
               expect(checksStoreService.setField).toHaveBeenCalledWith('useDeliverMin', true);
          });

          it('should render the "Use DeliverMin (partial payments)" text', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set({ id: 'check123' });
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Use DeliverMin (partial payments)');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle selectedFullCheckForCash being null', () => {
               checksTransactionViewModelService.selectedFullCheckForCash.set(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle empty checkItems', () => {
               checksTransactionViewModelService.checkItems.set([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle undefined checkItems', () => {
               checksTransactionViewModelService.checkItems.set(undefined);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

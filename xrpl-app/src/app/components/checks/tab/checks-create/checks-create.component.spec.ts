import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, Directive } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { ChecksCreateComponent } from './checks-create.component';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { ChecksStoreService } from '../../../../services/checks/checks-store/checks-store.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { ChecksTransactionViewModelService } from '../../../../services/checks/checks-transaction-view-model/checks-transaction-view-model.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { XrplDateService } from '../../../../core/xrpl-date.service';
import { CheckUtilService } from '../../../../services/checks/checks-util/check-util.service';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroQuestionMarkCircle, heroExclamationTriangle } from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: '<div data-testid="select-dropdown" [attr.data-placeholder]="placeholder" [attr.data-empty]="emptyMessage" [attr.data-required]="required" [attr.data-validate]="validateOn" [attr.data-xrp]="validateXrpAddress" [attr.data-clear]="showClearButton" [attr.data-escape]="clearOnEscape" [attr.data-close]="closeWhenInvalid" [attr.data-inline]="showInlineErrorMessage" [attr.data-short]="showShortAddress"></div>',
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() searchQueryInput: any;
     @Input() required: any;
     @Input() showInlineErrorMessage: any;
     @Input() showShortAddress: any;
     @Input() validateXrpAddress: any;
     @Input() validateOn: any;
     @Input() showClearButton: any;
     @Input() clearOnEscape: any;
     @Input() closeWhenInvalid: any;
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

@Component({
     selector: 'app-transaction-options-section',
     standalone: true,
     template: '<div data-testid="tx-options-section" [attr.data-tab]="activeTab"></div>',
})
class StubTransactionOptionsSectionComponent {
     @Input() activeTab: any;
     @Output() optionsValidationChange = new EventEmitter<any>();
}

@Directive({
     selector: '[app-focus-border]',
     standalone: true,
})
class StubFocusBorderDirective {}

/* ==================== TEST SUITE ==================== */

describe('ChecksCreateComponent', () => {
     let component: ChecksCreateComponent;
     let fixture: ComponentFixture<ChecksCreateComponent>;
     let trustlineCurrencyService: any;
     let trustlineUtilService: any;
     let currencyStoreService: any;
     let checksStoreService: any;
     let txUiService: any;

     const currencySignal = signal('XRP');
     const issuerSignal = signal('');
     let currencyItemsSignal = signal<any[]>([]);
     let issuerItemsSignal = signal<any[]>([]);

     beforeEach(async () => {
          currencySignal.set('XRP');
          issuerSignal.set('');
          currencyItemsSignal.set([]);
          issuerItemsSignal.set([]);

          trustlineCurrencyService = {
               currencyItems: jasmine.createSpy('currencyItems').and.callFake(() => currencyItemsSignal()),
               issuerItems: jasmine.createSpy('issuerItems').and.callFake(() => issuerItemsSignal()),
               preferXrpAsDefault: signal(false),
               selectCurrency: jasmine.createSpy('selectCurrency'),
               selectIssuer: jasmine.createSpy('selectIssuer'),
               refreshCurrentBalance: jasmine.createSpy('refreshCurrentBalance').and.resolveTo(),
          };

          trustlineUtilService = {
               loadTrustlines: jasmine.createSpy('loadTrustlines').and.resolveTo(),
          };

          currencyStoreService = {
               currency: currencySignal,
               currencyCode: signal('XRP'),
               issuer: issuerSignal,
               balance: signal(''),
          };

          checksStoreService = {
               amount: signal(''),
               checkExpirationDate: signal(''),
               enableExpirationDate: signal(false),
               setField: jasmine.createSpy('setField'),
               setCheckExpirationDate: jasmine.createSpy('setCheckExpirationDate'),
          };

          txUiService = {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
               explorerUrl: signal(''),
               toggleOptions: jasmine.createSpy('toggleOptions'),
          };

          await TestBed.configureTestingModule({
               imports: [ChecksCreateComponent, FormsModule, NgIcon],
               providers: [
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: ChecksStoreService, useValue: checksStoreService },
                    { provide: CurrencyStoreService, useValue: currencyStoreService },
                    {
                         provide: ChecksTransactionViewModelService,
                         useValue: {
                              activeTab: signal('createCheck'),
                              selectedCurrencyItem: signal(null),
                              selectedIssuerItem: signal(null),
                              currencyItems: signal([]),
                              issuerItems: signal([]),
                              createCheckButtonLabel: signal('Create Check'),
                         },
                    },
                    {
                         provide: UtilsService,
                         useValue: {
                              preventNegative: jasmine.createSpy('preventNegative'),
                         },
                    },
                    { provide: TrustlineCurrencyService, useValue: trustlineCurrencyService },
                    { provide: TrustlineUtilService, useValue: trustlineUtilService },
                    { provide: XrplDateService, useValue: {} },
                    { provide: CheckUtilService, useValue: { isCheckExpired: () => false } },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroQuestionMarkCircle, heroExclamationTriangle }),
               ],
          })
               .overrideComponent(ChecksCreateComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubFieldHelperComponent, StubToggleSliderComponent, StubInputIconsComponent, StubTransactionOptionsSectionComponent, StubFocusBorderDirective, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(ChecksCreateComponent);
          component = fixture.componentInstance;
          fixture.componentRef.setInput('destinationItems', []);
          fixture.componentRef.setInput('selectedDestinationItem', null);
          fixture.componentRef.setInput('destinationSearchQuery', '');
          fixture.detectChanges();
     });

     afterEach(() => {
          currencySignal.set('XRP');
          issuerSignal.set('');
          currencyItemsSignal.set([]);
          issuerItemsSignal.set([]);
          trustlineCurrencyService.selectCurrency.calls.reset();
          trustlineCurrencyService.selectIssuer.calls.reset();
          trustlineUtilService.loadTrustlines.calls.reset();
          trustlineCurrencyService.refreshCurrentBalance.calls.reset();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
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

          it('should select currency and refresh data', async () => {
               const mockCurrencyItem = { id: 'USD', display: 'USD' } as SelectItem;
               await component.onCurrencySelected(mockCurrencyItem);
               expect(trustlineCurrencyService.selectCurrency).toHaveBeenCalledWith('USD', false);
               expect(trustlineUtilService.loadTrustlines).toHaveBeenCalledWith(false);
               expect(trustlineCurrencyService.refreshCurrentBalance).not.toHaveBeenCalled();
          });

          it('should default to XRP when item is null', async () => {
               await component.onCurrencySelected(null);
               expect(trustlineCurrencyService.selectCurrency).toHaveBeenCalledWith('XRP', false);
               expect(trustlineUtilService.loadTrustlines).toHaveBeenCalledWith(false);
          });

          it('should select issuer and refresh data when currency exists', async () => {
               currencySignal.set('USD');
               const mockIssuerItem = { id: 'rIssuer123', display: 'Issuer Name' } as SelectItem;
               await component.onIssuerSelected(mockIssuerItem);
               expect(trustlineCurrencyService.selectIssuer).toHaveBeenCalledWith('rIssuer123', false);
               expect(trustlineUtilService.loadTrustlines).toHaveBeenCalledWith(false);
          });

          it('should handle null issuer item', async () => {
               currencySignal.set('USD');
               await component.onIssuerSelected(null);
               expect(trustlineCurrencyService.selectIssuer).toHaveBeenCalledWith('', false);
          });

          it('should not load trustlines if currency is not selected', async () => {
               currencySignal.set('');
               const mockIssuerItem = { id: 'rIssuer123', display: 'Issuer Name' } as SelectItem;
               await component.onIssuerSelected(mockIssuerItem);
               expect(trustlineUtilService.loadTrustlines).not.toHaveBeenCalled();
          });

          it('should return currency items from trustlineCurrencyService', () => {
               const mockItems = [{ id: 'XRP', display: 'XRP' }] as any;
               currencyItemsSignal.set(mockItems);
               expect(component.currencyItems()).toEqual(mockItems);
          });

          it('should return selected currency item when currency exists', () => {
               const mockItems = [
                    { id: 'XRP', display: 'XRP' },
                    { id: 'USD', display: 'USD' },
               ] as any;
               currencyItemsSignal.set(mockItems);
               currencySignal.set('USD');
               expect(component.selectedCurrencyItem()).toEqual(mockItems[1]);
          });

          it('should return null when no currency is selected', () => {
               currencySignal.set('');
               expect(component.selectedCurrencyItem()).toBeNull();
          });

          it('should return null when currency not found in items', () => {
               const mockItems = [{ id: 'XRP', display: 'XRP' }] as any;
               currencyItemsSignal.set(mockItems);
               currencySignal.set('EUR');
               expect(component.selectedCurrencyItem()).toBeNull();
          });

          it('should return issuer items from trustlineCurrencyService', () => {
               const mockItems = [{ id: 'rIssuer1', display: 'Issuer 1' }] as any;
               issuerItemsSignal.set(mockItems);
               expect(component.issuerItems()).toEqual(mockItems);
          });

          it('should return selected issuer item when issuer exists', () => {
               const mockItems = [
                    { id: 'rIssuer1', display: 'Issuer 1' },
                    { id: 'rIssuer2', display: 'Issuer 2' },
               ] as any;
               issuerItemsSignal.set(mockItems);
               issuerSignal.set('rIssuer2');
               expect(component.selectedIssuerItem()).toEqual(mockItems[1]);
          });

          it('should return null when no issuer is selected', () => {
               issuerSignal.set('');
               expect(component.selectedIssuerItem()).toBeNull();
          });

          it('should return null when issuer not found in items', () => {
               const mockItems = [{ id: 'rIssuer1', display: 'Issuer 1' }] as any;
               issuerItemsSignal.set(mockItems);
               issuerSignal.set('rNonExistent');
               expect(component.selectedIssuerItem()).toBeNull();
          });

          it('should accept destinationItems input', () => {
               const mockItems = [{ id: 'dest1', display: 'Destination 1' }] as any;
               fixture.componentRef.setInput('destinationItems', mockItems);
               expect(component.destinationItems()).toBe(mockItems);
          });

          it('should accept selectedDestinationItem input', () => {
               const mockItem = { id: 'dest1', display: 'Destination 1' } as any;
               fixture.componentRef.setInput('selectedDestinationItem', mockItem);
               expect(component.selectedDestinationItem()).toBe(mockItem);
          });

          it('should accept destinationSearchQuery input', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'test query');
               expect(component.destinationSearchQuery()).toBe('test query');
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

          it('should render the side-by-side-fields container', () => {
               expect(fixture.nativeElement.querySelector('.side-by-side-fields')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Currency Code field
     // ---------------------------------------------------------------------

     describe('Currency Code field', () => {
          it('should render the Currency Code label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="checkCurrencyCode"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Currency Code');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the currency code description', () => {
               expect(fixture.nativeElement.textContent).toContain('Issued asset combined with the issuer to uniquely define a token.');
          });

          it('should render the currency code helper toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               expect(buttons.length).toBeGreaterThanOrEqual(1);
               expect(buttons[0].querySelector('ng-icon[name="heroQuestionMarkCircle"]')).toBeTruthy();
          });

          it('should call toggleCurrencyCodeHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleCurrencyCodeHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               (buttons[0] as HTMLButtonElement).click();
               expect(component.toggleCurrencyCodeHelper).toHaveBeenCalled();
          });

          it('should render the currency dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdowns.length).toBeGreaterThanOrEqual(1);
          });

          it('should pass currencyItems to the currency dropdown', () => {
               const items = [{ id: 'XRP', display: 'XRP' }];
               currencyItemsSignal.set(items);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.items).toEqual(items);
          });

          it('should pass selectedCurrencyItem to the currency dropdown', () => {
               const items = [{ id: 'USD', display: 'USD' }];
               currencyItemsSignal.set(items);
               currencySignal.set('USD');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.value).toEqual(items[0]);
          });

          it('should pass required=true to the currency dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.required).toBeTrue();
          });

          it('should pass showInlineErrorMessage=false to the currency dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.showInlineErrorMessage).toBeFalse();
          });

          it('should pass showShortAddress=false to the currency dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.showShortAddress).toBeFalse();
          });

          it('should pass validateOn=realtime to the currency dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.validateOn).toBe('realtime');
          });

          it('should pass placeholder "Search currency code..." to the currency dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.placeholder).toBe('Search currency code...');
          });

          it('should pass emptyMessage "No currencies available" to the currency dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.emptyMessage).toBe('No currencies available');
          });

          it('should wire (valueChange) to onCurrencySelected', () => {
               spyOn(component, 'onCurrencySelected');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               dropdown.componentInstance.valueChange.emit({ id: 'USD' });
               expect(component.onCurrencySelected).toHaveBeenCalledWith({ id: 'USD', display: 'USD' });
          });

          it('should wire (isValid) to onCurrencyValidationChange', () => {
               spyOn(component, 'onCurrencyValidationChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onCurrencyValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the currency error when isCurrencyValid is false', () => {
               component.isCurrencyValid.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('No matching currency code found.');
          });

          it('should not render the currency error when isCurrencyValid is true', () => {
               component.isCurrencyValid.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('No matching currency code found.');
          });

          it('should render the Currency Code field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const currencyHelper = helpers.find(h => h.componentInstance.title === 'Currency Code');
               expect(currencyHelper).toBeTruthy();
          });

          it('should pass checkCurrencyCodeHelperItems to the Currency Code field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const currencyHelper = helpers.find(h => h.componentInstance.title === 'Currency Code');
               expect(currencyHelper!.componentInstance.items).toBe(component.checkCurrencyCodeHelperItems);
          });

          it('should pass showCheckCurrencyCodeHelper to the Currency Code field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const currencyHelper = helpers.find(h => h.componentInstance.title === 'Currency Code');
               expect(currencyHelper!.componentInstance.show).toBe(component.showCheckCurrencyCodeHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Amount field
     // ---------------------------------------------------------------------

     describe('Amount field', () => {
          it('should render the XRP Amount label when currency is XRP', () => {
               currencySignal.set('XRP');
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="xrpAmount"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('XRP Amount');
          });

          it('should render the Currency Amount label when currency is not XRP', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="xrpAmount"]');
               expect(label.textContent).toContain('Currency Amount');
          });

          it('should render the required asterisk on the amount label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="xrpAmount"]');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the XRP description when currency is XRP', () => {
               currencySignal.set('XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Amount of XRP to deduct from the sender balance.');
          });

          it('should render the currency description when currency is set', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Amount of USD to deduct from the sender balance.');
          });

          it('should render the fallback description when currency is empty', () => {
               currencySignal.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Amount of the selected issued currency to deduct from the sender balance.');
          });

          it('should render the amount helper toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               expect(toggles.length).toBeGreaterThanOrEqual(2);
          });

          it('should call toggleAmountHelper when the amount toggle is clicked', () => {
               spyOn(component, 'toggleAmountHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[1] as HTMLButtonElement).click();
               expect(component.toggleAmountHelper).toHaveBeenCalled();
          });

          it('should render the amount input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('e.g. 10.5');
               expect(input.getAttribute('inputmode')).toBe('decimal');
          });

          it('should call utilsService.preventNegative on keydown', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new KeyboardEvent('keydown', { key: '-' }));
               expect(component.utilsService.preventNegative).toHaveBeenCalled();
          });

          it('should call isFocused.set(true) on focus', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new FocusEvent('focus'));
               expect(component.isFocused()).toBeTrue();
          });

          it('should call isFocused.set(false) on blur', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               component.isFocused.set(true);
               input.dispatchEvent(new FocusEvent('blur'));
               expect(component.isFocused()).toBeFalse();
          });

          it('should render the app-input-icons', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="input-icons"]')).toBeTruthy();
          });

          it('should call checksStoreService.setField when input-icons clear is emitted', () => {
               const icons = fixture.debugElement.query(By.directive(StubInputIconsComponent));
               icons.componentInstance.clear.emit();
               expect(checksStoreService.setField).toHaveBeenCalledWith('amount', '');
          });

          it('should render the error message when getAmountErrorMessage returns a message', () => {
               spyOn(component.checkValidatorService, 'getAmountErrorMessage').and.returnValue('Amount must be greater than 0');
               fixture.detectChanges();
               const err: HTMLElement = fixture.nativeElement.querySelector('.form-error');
               expect(err).toBeTruthy();
               expect(err.textContent).toContain('Invalid amount');
          });

          it('should not render the error message when getAmountErrorMessage returns empty', () => {
               spyOn(component.checkValidatorService, 'getAmountErrorMessage').and.returnValue('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.form-error')).toBeNull();
          });

          it('should render the XRP over-spendable error when applicable', () => {
               currencySignal.set('XRP');
               checksStoreService.amount.set('999999');
               spyOn(component.amountValidatorService, 'isAmountOverSpendable').and.returnValue(true);
               spyOn(component.amountValidatorService, 'spendableXrp').and.returnValue('100');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Amount exceeds your spendable balance of 100 XRP.');
          });

          it('should render the IOU over-balance error when applicable', () => {
               currencySignal.set('USD');
               currencyStoreService.balance.set('50');
               checksStoreService.amount.set('100');
               spyOn(component as any, 'isCheckAmountOverIouBalance').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Amount exceeds your available balance of 50 USD.');
          });

          it('should render the Check Amount field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const amountHelper = helpers.find(h => h.componentInstance.title === 'Check Amount');
               expect(amountHelper).toBeTruthy();
          });

          it('should pass checkAmountHelperItems to the Check Amount field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const amountHelper = helpers.find(h => h.componentInstance.title === 'Check Amount');
               expect(amountHelper!.componentInstance.items).toBe(component.checkAmountHelperItems);
          });

          it('should pass showCheckAmountHelper to the Check Amount field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const amountHelper = helpers.find(h => h.componentInstance.title === 'Check Amount');
               expect(amountHelper!.componentInstance.show).toBe(component.showCheckAmountHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Issuer + Currency Balance (conditional on non-XRP)
     // ---------------------------------------------------------------------

     describe('Issuer and Currency Balance section', () => {
          it('should not render the issuer section when currency is XRP', () => {
               currencySignal.set('XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="checkIssuer"]')).toBeNull();
          });

          it('should render the issuer section when currency is not XRP', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="checkIssuer"]')).toBeTruthy();
          });

          it('should render the Issuer label with required asterisk', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="checkIssuer"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Issuer');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the Issuer description', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('The XRPL account that issues and controls this currency.');
          });

          it('should render the issuer helper toggle button', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               expect(toggles.length).toBeGreaterThanOrEqual(4);
          });

          it('should call toggleIssuerHelper when the issuer toggle is clicked', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               spyOn(component, 'toggleIssuerHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[2] as HTMLButtonElement).click();
               expect(component.toggleIssuerHelper).toHaveBeenCalled();
          });

          it('should render the issuer dropdown', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdowns.length).toBeGreaterThanOrEqual(2);
          });

          it('should pass issuerItems to the issuer dropdown', () => {
               currencySignal.set('USD');
               const items = [{ id: 'rIssuer', display: 'Issuer' }];
               issuerItemsSignal.set(items);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.items).toEqual(items);
          });

          it('should pass selectedIssuerItem to the issuer dropdown', () => {
               currencySignal.set('USD');
               const items = [{ id: 'rIssuer', display: 'Issuer' }];
               issuerItemsSignal.set(items);
               issuerSignal.set('rIssuer');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.value).toEqual(items[0]);
          });

          it('should pass required=true to the issuer dropdown', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.required).toBeTrue();
          });

          it('should pass validateXrpAddress=true to the issuer dropdown', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.validateXrpAddress).toBeTrue();
          });

          it('should pass validateOn=blur to the issuer dropdown', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.validateOn).toBe('blur');
          });

          it('should pass placeholder "Search or select issuer..." to the issuer dropdown', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.placeholder).toBe('Search or select issuer...');
          });

          it('should pass emptyMessage "No issuers found" to the issuer dropdown', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.emptyMessage).toBe('No issuers found');
          });

          it('should wire (valueChange) to onIssuerSelected', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               spyOn(component, 'onIssuerSelected');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               dropdown.componentInstance.valueChange.emit({ id: 'rIssuer', display: 'rIssuer' });
               expect(component.onIssuerSelected).toHaveBeenCalledWith({ id: 'rIssuer', display: 'rIssuer' });
          });

          it('should wire (isValid) to onIssuerValidationChange', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               spyOn(component, 'onIssuerValidationChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onIssuerValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the issuer error when isIssuerValid is false', () => {
               currencySignal.set('USD');
               component.isIssuerValid.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Issuer address is invalid.');
          });

          it('should not render the issuer error when isIssuerValid is true', () => {
               currencySignal.set('USD');
               component.isIssuerValid.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Issuer address is invalid.');
          });

          it('should render the Issuer field-helper', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const issuerHelper = helpers.find(h => h.componentInstance.title === 'Issuer');
               expect(issuerHelper).toBeTruthy();
          });

          it('should pass checkIssuerHelperItems to the Issuer field-helper', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const issuerHelper = helpers.find(h => h.componentInstance.title === 'Issuer');
               expect(issuerHelper!.componentInstance.items).toBe(component.checkIssuerHelperItems);
          });

          it('should pass showCheckIssuerHelper to the Issuer field-helper', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const issuerHelper = helpers.find(h => h.componentInstance.title === 'Issuer');
               expect(issuerHelper!.componentInstance.show).toBe(component.showCheckIssuerHelper());
          });

          it('should render the Currency Balance label', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="checkCurrencyBalance"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Currency Balance');
          });

          it('should render the Currency Balance description', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Total currency balance held by this account.');
          });

          it('should call toggleCurrencyBalanceHelper when the balance toggle is clicked', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               spyOn(component, 'toggleCurrencyBalanceHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[3] as HTMLButtonElement).click();
               expect(component.toggleCurrencyBalanceHelper).toHaveBeenCalled();
          });

          it('should render the readonly currency balance input', () => {
               currencySignal.set('USD');
               currencyStoreService.balance.set('1234.56');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-disabled');
               expect(input).toBeTruthy();
               expect(input.value).toBe('1234.56');
               expect(input.readOnly).toBeTrue();
          });

          it('should render the Currency Balance field-helper', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const balanceHelper = helpers.find(h => h.componentInstance.title === 'Currency Balance');
               expect(balanceHelper).toBeTruthy();
          });

          it('should pass checkCurrencyBalanceHelperItems to the Currency Balance field-helper', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const balanceHelper = helpers.find(h => h.componentInstance.title === 'Currency Balance');
               expect(balanceHelper!.componentInstance.items).toBe(component.checkCurrencyBalanceHelperItems);
          });

          it('should pass showCheckCurrencyBalanceHelper to the Currency Balance field-helper', () => {
               currencySignal.set('USD');
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const balanceHelper = helpers.find(h => h.componentInstance.title === 'Currency Balance');
               expect(balanceHelper!.componentInstance.show).toBe(component.showCheckCurrencyBalanceHelper());
          });

          it('should not render the issuer section when currency is XRP', () => {
               currencySignal.set('XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="checkIssuer"]')).toBeNull();
               expect(fixture.nativeElement.querySelector('label[for="checkCurrencyBalance"]')).toBeNull();
          });

          it('should react to currency signal changes', () => {
               currencySignal.set('XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="checkIssuer"]')).toBeNull();

               currencySignal.set('USD');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="checkIssuer"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Destination field
     // ---------------------------------------------------------------------

     describe('Destination field', () => {
          it('should render the Destination label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="checkDestination"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Destination');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the destination description', () => {
               expect(fixture.nativeElement.textContent).toContain('The unique address of the account receiving the check.');
          });

          it('should render the destination helper toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               expect(toggles.length).toBeGreaterThanOrEqual(3);
          });

          it('should call toggleDestinationHelper when the destination toggle is clicked', () => {
               spyOn(component, 'toggleDestinationHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[toggles.length - 1] as HTMLButtonElement).click();
               expect(component.toggleDestinationHelper).toHaveBeenCalled();
          });

          it('should render the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdowns.length).toBeGreaterThanOrEqual(2);
          });

          it('should pass destinationItems to the destination dropdown', () => {
               const items = [{ id: 'dest1', display: 'Dest 1' }];
               fixture.componentRef.setInput('destinationItems', items);
               fixture.detectChanges();
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.items).toEqual(items);
          });

          it('should pass selectedDestinationItem to the destination dropdown', () => {
               const selected = { id: 'dest1', display: 'Dest 1' };
               fixture.componentRef.setInput('selectedDestinationItem', selected);
               fixture.detectChanges();
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.value).toEqual(selected);
          });

          it('should pass destinationSearchQuery to the destination dropdown', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'rDest');
               fixture.detectChanges();
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.searchQueryInput).toBe('rDest');
          });

          it('should pass validateXrpAddress=true to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.validateXrpAddress).toBeTrue();
          });

          it('should pass required=true to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.required).toBeTrue();
          });

          it('should pass showClearButton=true to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.showClearButton).toBeTrue();
          });

          it('should pass clearOnEscape=true to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.clearOnEscape).toBeTrue();
          });

          it('should pass validateOn=blur to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.validateOn).toBe('blur');
          });

          it('should pass closeWhenInvalid=true to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.closeWhenInvalid).toBeTrue();
          });

          it('should pass placeholder to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.placeholder).toBe('Enter or select destination address');
          });

          it('should wire (searchQueryChange) to handleDestinationSearchQueryChange', () => {
               spyOn(component, 'handleDestinationSearchQueryChange');
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               destinationDropdown.componentInstance.searchQueryChange.emit('rDest');
               expect(component.handleDestinationSearchQueryChange).toHaveBeenCalledWith('rDest');
          });

          it('should wire (valueChange) to handleDestinationChange', () => {
               spyOn(component, 'handleDestinationChange');
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               destinationDropdown.componentInstance.valueChange.emit({ id: 'rDest' });
               expect(component.handleDestinationChange).toHaveBeenCalledWith({ id: 'rDest' });
          });

          it('should wire (isValid) to onDestinationValidationChange and emit destinationValidationChange', () => {
               spyOn(component, 'onDestinationValidationChange');
               spyOn(component.destinationValidationChange, 'emit');
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               destinationDropdown.componentInstance.isValid.emit(true);
               expect(component.onDestinationValidationChange).toHaveBeenCalledWith(true);
               expect(component.destinationValidationChange.emit).toHaveBeenCalledWith(true);
          });

          it('should render the same-address warning when lastIntendedDestination equals currentAddress', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rSame');
               fixture.componentRef.setInput('currentAddress', 'rSame');
               fixture.detectChanges();
               const warning: HTMLElement = fixture.nativeElement.querySelector('.same-addrress-as-selected-account');
               expect(warning).toBeTruthy();
               expect(warning.textContent).toContain('currently active wallet');
               expect(warning.textContent).toContain('cannot send a check to yourself');
          });

          it('should render the heroExclamationTriangle icon in the same-address warning', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rSame');
               fixture.componentRef.setInput('currentAddress', 'rSame');
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('.same-addrress-as-selected-account ng-icon[name="heroExclamationTriangle"]');
               expect(icon).toBeTruthy();
          });

          it('should not render the same-address warning when addresses differ', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rOther');
               fixture.componentRef.setInput('currentAddress', 'rSame');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.same-addrress-as-selected-account')).toBeNull();
          });

          it('should not render the same-address warning when lastIntendedDestination is empty', () => {
               fixture.componentRef.setInput('lastIntendedDestination', '');
               fixture.componentRef.setInput('currentAddress', 'rSame');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.same-addrress-as-selected-account')).toBeNull();
          });

          it('should render the Destination field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const destinationHelper = helpers.find(h => h.componentInstance.title === 'Destination');
               expect(destinationHelper).toBeTruthy();
          });

          it('should pass checkDestinationHelperItems to the Destination field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const destinationHelper = helpers.find(h => h.componentInstance.title === 'Destination');
               expect(destinationHelper!.componentInstance.items).toBe(component.checkDestinationHelperItems);
          });

          it('should pass showCheckDestinationHelper to the Destination field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const destinationHelper = helpers.find(h => h.componentInstance.title === 'Destination');
               expect(destinationHelper!.componentInstance.show).toBe(component.showCheckDestinationHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Toggle optional fields card
     // ---------------------------------------------------------------------

     describe('Toggle optional fields card', () => {
          it('should render the option-toggle-row', () => {
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeTruthy();
          });

          it('should render the toggle slider', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="toggle-slider"]')).toBeTruthy();
          });

          it('should pass checked from txUiService.wantsOptions', () => {
               txUiService.wantsOptions.set(true);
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
               const button = fixture.nativeElement.querySelector('.option-toggle-row button.text-emerald-600');
               button.click();
               expect(txUiService.toggleOptions).toHaveBeenCalledWith(true);
          });

          it('should render the "Include option fields in transaction" text', () => {
               expect(fixture.nativeElement.textContent).toContain('Include option fields in transaction');
          });

          it('should render the optional-fields helper toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               expect(toggles.length).toBeGreaterThanOrEqual(3);
          });

          it('should call toggleOptionalFieldsHelper when the optional-fields toggle is clicked', () => {
               spyOn(component, 'toggleOptionalFieldsHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[toggles.length - 1] as HTMLButtonElement).click();
               expect(component.toggleOptionalFieldsHelper).toHaveBeenCalled();
          });

          it('should render the Optional Fields field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const optionalHelper = helpers.find(h => h.componentInstance.title === 'Optional Fields');
               expect(optionalHelper).toBeTruthy();
          });

          it('should pass optionalFieldsHelperItems to the Optional Fields field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const optionalHelper = helpers.find(h => h.componentInstance.title === 'Optional Fields');
               expect(optionalHelper!.componentInstance.items).toBe(component.optionalFieldsHelperItems);
          });

          it('should pass showOptionalFieldsHelper to the Optional Fields field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const optionalHelper = helpers.find(h => h.componentInstance.title === 'Optional Fields');
               expect(optionalHelper!.componentInstance.show).toBe(component.showOptionalFieldsHelper());
          });

          it('should not render the transaction options section when wantsOptions is false', () => {
               txUiService.wantsOptions.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeNull();
          });

          it('should render the transaction options section when wantsOptions is true', () => {
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeTruthy();
          });

          it('should pass activeTab createCheck to the transaction options section', () => {
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               const section = fixture.debugElement.query(By.directive(StubTransactionOptionsSectionComponent));
               expect(section.componentInstance.activeTab).toBe('createCheck');
          });

          it('should wire (optionsValidationChange) to onOptionsValidationChange', () => {
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               spyOn(component, 'onOptionsValidationChange');
               const section = fixture.debugElement.query(By.directive(StubTransactionOptionsSectionComponent));
               section.componentInstance.optionsValidationChange.emit({ hasError: true, message: 'bad', errors: ['bad'] });
               expect(component.onOptionsValidationChange).toHaveBeenCalledWith({ hasError: true, message: 'bad', errors: ['bad'] });
          });

          it('should react to wantsOptions signal changes', () => {
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeTruthy();

               txUiService.wantsOptions.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle currency signal being empty', () => {
               currencySignal.set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle issuer signal being empty', () => {
               issuerSignal.set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle destinationItems being empty', () => {
               fixture.componentRef.setInput('destinationItems', []);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedDestinationItem', () => {
               fixture.componentRef.setInput('selectedDestinationItem', null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

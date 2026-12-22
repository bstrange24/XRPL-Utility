import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, Directive } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { LendingBrokerCoverClawbackComponent } from './lending-broker-cover-clawback.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroQuestionMarkCircle, heroExclamationTriangle, heroExclamationCircle, heroInformationCircle } from '@ng-icons/heroicons/outline';
import { LoanBrokerStoreService } from '../../../../services/loan-broker/loan-broker-store/loan-broker-store.service';
import { LoanBrokerUtilService } from '../../../../services/loan-broker/loan-broker-util/loan-broker-util.service';
import { LoanBrokerViewModelService } from '../../../../services/loan-broker/loan-broker-view-model/loan-broker-view-model.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: '<div data-testid="select-dropdown" [attr.data-placeholder]="placeholder" [attr.data-empty]="emptyMessage" [attr.data-mode]="optionCardMode" [attr.data-short]="showShortAddress"></div>',
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() optionCardMode: any;
     @Input() showShortAddress: any;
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

describe('LendingBrokerCoverClawbackComponent', () => {
     let component: LendingBrokerCoverClawbackComponent;
     let fixture: ComponentFixture<LendingBrokerCoverClawbackComponent>;
     let loanBrokerStoreService: any;
     let loanBrokerUtilServiceMock: any;
     let loanBrokerViewModelServiceMock: any;
     let amountValidatorServiceMock: any;
     let vaultStoreServiceMock: any;

     const mockBrokerItem = {
          id: 'broker-1',
          display: 'Broker 1',
          secondary: 'rBrokerAddress1',
     };

     beforeEach(async () => {
          loanBrokerStoreService = {
               selectedBrokerId: signal(''),
               brokerItems: signal([mockBrokerItem]),
               existingBrokers: signal([]),
               debtMaximum: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          loanBrokerUtilServiceMock = {
               selectedBrokerItem: jasmine.createSpy('selectedBrokerItem').and.returnValue(null),
               getBrokerById: jasmine.createSpy('getBrokerById').and.returnValue(null),
               getDisplayAddress: jasmine.createSpy('getDisplayAddress').and.callFake((address: string) => address),
               brokerItems: jasmine.createSpy('brokerItems').and.returnValue([mockBrokerItem]),
          };
          loanBrokerViewModelServiceMock = {
               activeTab: signal('coverClawback'),
               currentWalletData: jasmine.createSpy('currentWalletData').and.returnValue({ address: 'rTestWallet' }),
          };
          amountValidatorServiceMock = {
               isAmountInvalid: jasmine.createSpy('isAmountInvalid').and.returnValue(false),
               onAmountInput: jasmine.createSpy('onAmountInput'),
               onAmountBlur: jasmine.createSpy('onAmountBlur'),
          };
          vaultStoreServiceMock = {
               existingVaults: signal([]),
          };

          await TestBed.configureTestingModule({
               imports: [LendingBrokerCoverClawbackComponent, FormsModule, NgIcon],
               providers: [
                    { provide: LoanBrokerStoreService, useValue: loanBrokerStoreService },
                    { provide: LoanBrokerUtilService, useValue: loanBrokerUtilServiceMock },
                    { provide: LoanBrokerViewModelService, useValue: loanBrokerViewModelServiceMock },
                    { provide: AmountValidatorService, useValue: amountValidatorServiceMock },
                    { provide: VaultStoreService, useValue: vaultStoreServiceMock },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroQuestionMarkCircle,
                         heroExclamationTriangle,
                         heroExclamationCircle,
                         heroInformationCircle,
                    }),
               ],
          })
               .overrideComponent(LendingBrokerCoverClawbackComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubFieldHelperComponent, StubInputIconsComponent, StubFocusBorderDirective, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(LendingBrokerCoverClawbackComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should render the card-section card-section--divided container', () => {
               expect(fixture.nativeElement.querySelector('.card-section.card-section--divided')).toBeTruthy();
          });

          it('should render the stack container', () => {
               expect(fixture.nativeElement.querySelector('.stack')).toBeTruthy();
          });

          it('should render the Loan Broker Details heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.section-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('Loan Broker Details');
          });

          it('should render the Building2 lucide icon in the heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="Building2"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Broker selector field
     // ---------------------------------------------------------------------

     describe('Broker selector field', () => {
          it('should render the "Select Loan Broker" label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectBroker"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Loan Broker');
          });

          it('should render the broker description', () => {
               expect(fixture.nativeElement.textContent).toContain('Select the Loan Broker to clawback from. Its Vault determines the asset for this transaction.');
          });

          it('should render the question-mark toggle button', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroQuestionMarkCircle"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call toggleBrokerSelectorHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleBrokerSelectorHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleBrokerSelectorHelper).toHaveBeenCalled();
          });

          it('should render the broker dropdown', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="select-dropdown"]')).toBeTruthy();
          });

          it('should pass brokerItems to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual([mockBrokerItem]);
          });

          it('should pass selectedBrokerItem to the dropdown', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(mockBrokerItem);
          });

          it('should pass optionCardMode=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.optionCardMode).toBeTrue();
          });

          it('should pass showShortAddress=false to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.showShortAddress).toBeFalse();
          });

          it('should pass placeholder to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.placeholder).toBe('Search by Broker ID, Vault ID, or owner (optional)...');
          });

          it('should pass emptyMessage to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.emptyMessage).toBe('No loan brokers available');
          });

          it('should wire (searchQueryChange) to handleBrokerSearchQueryChange', () => {
               spyOn(component, 'handleBrokerSearchQueryChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.searchQueryChange.emit('rBroker');
               expect(component.handleBrokerSearchQueryChange).toHaveBeenCalledWith('rBroker');
          });

          it('should wire (valueChange) to onBrokerSelected', () => {
               spyOn(component, 'onBrokerSelected');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit(mockBrokerItem);
               expect(component.onBrokerSelected).toHaveBeenCalledWith(mockBrokerItem);
          });

          it('should wire (isValid) to onBrokerSearchValidationChange', () => {
               spyOn(component, 'onBrokerSearchValidationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onBrokerSearchValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the field-helper with title "Select Broker"', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper).toBeTruthy();
               expect(helper.componentInstance.title).toBe('Select Broker');
          });

          it('should pass brokerSelectorHelperItems to the field-helper items', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.items).toBe(component.brokerSelectorHelperItems);
          });

          it('should pass showBrokerSelectorHelper to the field-helper show input', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showBrokerSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showBrokerSelectorHelper', () => {
               const before = component.showBrokerSelectorHelper();
               component.toggleBrokerSelectorHelper();
               expect(component.showBrokerSelectorHelper()).toBe(!before);
          });

          it('should toggle back to false on second call', () => {
               const before = component.showBrokerSelectorHelper();
               component.toggleBrokerSelectorHelper();
               component.toggleBrokerSelectorHelper();
               expect(component.showBrokerSelectorHelper()).toBe(before);
          });

          it('should toggle showClawbackAmountHelper', () => {
               const before = component.showClawbackAmountHelper();
               component.toggleAmountHelper();
               expect(component.showClawbackAmountHelper()).toBe(!before);
          });

          it('should reflect showBrokerSelectorHelper in the field-helper after toggle', () => {
               component.toggleBrokerSelectorHelper();
               fixture.detectChanges();
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showBrokerSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Broker details card — visibility
     // ---------------------------------------------------------------------

     describe('Broker details card — visibility', () => {
          it('should not render the broker details card when selectedBrokerItem is null', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(null);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();
          });

          it('should not render the broker details card when selectedBrokerId is empty', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();
          });

          it('should render the broker details card when both are set', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Broker details card — content
     // ---------------------------------------------------------------------

     describe('Broker details card — content', () => {
          beforeEach(() => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
          });

          it('should render the "Broker Details" sub-heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Broker Details');
          });

          it('should render the Loan Broker ID label and value', () => {
               expect(fixture.nativeElement.textContent).toContain('Loan Broker ID');
               expect(fixture.nativeElement.textContent).toContain('broker-1');
          });

          it('should render the Vault ID label and value', () => {
               spyOn(component, 'selectedBrokerVaultId').and.returnValue('vault-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Vault ID');
               expect(fixture.nativeElement.textContent).toContain('vault-1');
          });

          it('should render the Owner label and value', () => {
                spyOn(component, 'selectedBrokerOwner').and.returnValue('rOwner123');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Owner');
               expect(fixture.nativeElement.textContent).toContain('rOwner123');
          });

          it('should render the Current First-Loss Capital Balance when set', () => {
                spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Current First-Loss Capital Balance');
               expect(fixture.nativeElement.textContent).toContain('50 XRP');
          });

          it('should not render the Current First-Loss Capital Balance when empty', () => {
                spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('');
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const label = labels.find((l: any) => l.textContent.trim() === 'Current First-Loss Capital Balance');
               expect(label).toBeUndefined();
          });

          it('should render the Current Debt Total when set', () => {
                spyOn(component, 'selectedBrokerDebtTotal').and.returnValue('200 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Current Debt Total');
               expect(fixture.nativeElement.textContent).toContain('200 XRP');
          });

          it('should not render the Current Debt Total when empty', () => {
                spyOn(component, 'selectedBrokerDebtTotal').and.returnValue('');
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const label = labels.find((l: any) => l.textContent.trim() === 'Current Debt Total');
               expect(label).toBeUndefined();
          });

          it('should render the Cover Rate Minimum when set', () => {
                spyOn(component, 'selectedBrokerCoverMinimum').and.returnValue('10%');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Cover Rate Minimum');
               expect(fixture.nativeElement.textContent).toContain('10%');
          });

          it('should render the Minimum Cover Required when set', () => {
                spyOn(component, 'selectedBrokerMinimumCoverRequired').and.returnValue('20 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Minimum Cover Required');
               expect(fixture.nativeElement.textContent).toContain('20 XRP');
          });

          it('should not render the Minimum Cover Required when empty', () => {
                spyOn(component, 'selectedBrokerMinimumCoverRequired').and.returnValue('');
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const label = labels.find((l: any) => l.textContent.trim() === 'Minimum Cover Required');
               expect(label).toBeUndefined();
          });
     });

     // ---------------------------------------------------------------------
     // Amount field
     // ---------------------------------------------------------------------

     describe('Amount field', () => {
          it('should render the Amount to Clawback label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="clawbackAmount"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Amount to Clawback');
          });

          it('should render the amount description', () => {
               expect(fixture.nativeElement.textContent).toContain('The First-Loss Capital amount to clawback. If 0 or not provided, claws back up to the minimum cover required.');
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
               expect(input.placeholder).toBe('Optional: Amount to clawback (empty = max allowed)');
               expect(input.getAttribute('inputmode')).toBe('decimal');
          });

          it('should call utilsService.preventNegative on keydown', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new KeyboardEvent('keydown', { key: '-' }));
               expect(component.utilsService.preventNegative).toHaveBeenCalled();
          });

          it('should call amountValidatorService.onAmountInput on input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new Event('input'));
               expect(component.amountValidatorService.onAmountInput).toHaveBeenCalledWith(jasmine.any(Event), 'loan');
          });

          it('should call amountValidatorService.onAmountBlur on blur', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new FocusEvent('blur'));
               expect(component.amountValidatorService.onAmountBlur).toHaveBeenCalledWith(jasmine.any(FocusEvent), 'loan');
          });

          it('should render the app-input-icons', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="input-icons"]')).toBeTruthy();
          });

          it('should call clear when input-icons clear is emitted', () => {
               component.clawbackAmount = '10';
               fixture.detectChanges();
               const icons = fixture.debugElement.query(By.directive(StubInputIconsComponent));
               icons.componentInstance.clear.emit();
               expect(component.clawbackAmount).toBe('');
          });

          it('should render the Clawback Amount field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const amountHelper = helpers.find(h => h.componentInstance.title === 'Clawback Amount');
               expect(amountHelper).toBeTruthy();
          });

          it('should pass clawbackAmountHelperItems to the Clawback Amount field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const amountHelper = helpers.find(h => h.componentInstance.title === 'Clawback Amount');
               expect(amountHelper!.componentInstance.items).toBe(component.clawbackAmountHelperItems);
          });

          it('should pass showClawbackAmountHelper to the Clawback Amount field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const amountHelper = helpers.find(h => h.componentInstance.title === 'Clawback Amount');
               expect(amountHelper!.componentInstance.show).toBe(component.showClawbackAmountHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Amount validation messages
     // ---------------------------------------------------------------------

     describe('Amount validation messages', () => {
          it('should not render validation messages when clawbackAmount is empty', () => {
               component.clawbackAmount = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Invalid amount format');
               expect(fixture.nativeElement.textContent).not.toContain('Amount exceeds the available');
               expect(fixture.nativeElement.textContent).not.toContain('Amount cannot exceed');
               expect(fixture.nativeElement.textContent).not.toContain('Valid amount');
          });

          it('should render "Invalid amount format" when isAmountInvalid is true', () => {
               component.clawbackAmount = 'abc';
               spyOn(component, 'isAmountInvalid').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Invalid amount format. Please enter a valid number.');
          });

          it('should render "Amount exceeds the available first-loss capital balance" when isAmountExceedsCoverBalance is true', () => {
               component.clawbackAmount = '100';
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               spyOn(component, 'isAmountExceedsCoverBalance').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Amount exceeds the available first-loss capital balance of 50 XRP');
          });

          it('should render "Amount cannot exceed the minimum cover required" when isAmountExceedsMaximum is true', () => {
               component.clawbackAmount = '100';
               spyOn(component, 'selectedBrokerMinimumCoverRequired').and.returnValue('20 XRP');
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               spyOn(component, 'isAmountExceedsCoverBalance').and.returnValue(false);
               spyOn(component, 'isAmountExceedsMaximum').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Amount cannot exceed the minimum cover required of 20 XRP');
          });

          it('should render "Valid amount" when valid, not exceeding cover, not exceeding maximum, and > 0', () => {
               component.clawbackAmount = '10';
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               spyOn(component, 'isAmountExceedsCoverBalance').and.returnValue(false);
               spyOn(component, 'isAmountExceedsMaximum').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid amount');
          });

          it('should not render "Valid amount" when amount is 0', () => {
               component.clawbackAmount = '0';
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               spyOn(component, 'isAmountExceedsCoverBalance').and.returnValue(false);
               spyOn(component, 'isAmountExceedsMaximum').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Valid amount');
          });
     });

     // ---------------------------------------------------------------------
     // Validation messages — Missing Information
     // ---------------------------------------------------------------------

     describe('Validation messages — Missing Information', () => {
          it('should not render any validation message when neither broker nor amount is set', () => {
               loanBrokerStoreService.selectedBrokerId.set('');
               component.clawbackAmount = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Missing Information');
          });

          it('should not render the Missing Information card when a broker is selected', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.clawbackAmount = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Missing Information');
          });

          it('should not render the Missing Information card when an amount is entered but no broker', () => {
               loanBrokerStoreService.selectedBrokerId.set('');
               component.clawbackAmount = '10';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Missing Information');
          });
     });

     // ---------------------------------------------------------------------
     // Validation messages — Amount Exceeds Limit
     // ---------------------------------------------------------------------

     describe('Validation messages — Amount Exceeds Limit', () => {
          it('should render the Amount Exceeds Limit warning when amount > minimumCoverRequired', () => {
               component.clawbackAmount = '100';
               spyOn(component, 'selectedBrokerMinimumCoverRequired').and.returnValue('20 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Amount Exceeds Limit');
               expect(fixture.nativeElement.textContent).toContain('20 XRP');
          });

          it('should render the "Select a Loan Broker to see the specific limit" hint when no broker is selected', () => {
               component.clawbackAmount = '100';
               spyOn(component, 'selectedBrokerMinimumCoverRequired').and.returnValue('20 XRP');
               loanBrokerStoreService.selectedBrokerId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Select a Loan Broker to see the specific limit for that broker.');
          });

          it('should not render the "Select a Loan Broker" hint when a broker is selected', () => {
               component.clawbackAmount = '100';
               spyOn(component, 'selectedBrokerMinimumCoverRequired').and.returnValue('20 XRP');
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Select a Loan Broker to see the specific limit for that broker.');
          });

          it('should render the heroExclamationCircle icon in the Amount Exceeds Limit warning', () => {
               component.clawbackAmount = '100';
               spyOn(component, 'selectedBrokerMinimumCoverRequired').and.returnValue('20 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationCircle"]')).toBeTruthy();
          });

          it('should not render the Amount Exceeds Limit warning when amount is within the limit', () => {
               component.clawbackAmount = '10';
               spyOn(component, 'selectedBrokerMinimumCoverRequired').and.returnValue('20 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Amount Exceeds Limit');
          });

          it('should not render the Amount Exceeds Limit warning when clawbackAmount is empty', () => {
               component.clawbackAmount = '';
               spyOn(component, 'selectedBrokerMinimumCoverRequired').and.returnValue('20 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Amount Exceeds Limit');
          });
     });

     // ---------------------------------------------------------------------
     // Clawback Summary
     // ---------------------------------------------------------------------

     describe('Clawback Summary', () => {
          it('should not render the Clawback Summary when no broker is selected', () => {
               loanBrokerStoreService.selectedBrokerId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Clawback Summary');
          });

          it('should render the Clawback Summary when a broker is selected', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Clawback Summary');
          });

          it('should render the clawback amount in the summary when set', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.clawbackAmount = '10';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('10');
          });

          it('should render "maximum allowed" in the summary when clawbackAmount is empty', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.clawbackAmount = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('maximum allowed');
          });

          it('should render the maximum allowed value when selectedBrokerMinimumCoverRequired is set', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               spyOn(component, 'selectedBrokerMinimumCoverRequired').and.returnValue('20 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Maximum allowed:');
               expect(fixture.nativeElement.textContent).toContain('20 XRP');
          });

          it('should render the "Amount not specified" hint when clawbackAmount is empty', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.clawbackAmount = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Amount not specified - will clawback up to the minimum cover required.');
          });

          it('should not render the "Amount not specified" hint when clawbackAmount is set', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.clawbackAmount = '10';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Amount not specified - will clawback up to the minimum cover required.');
          });

          it('should render the heroInformationCircle icon in the Clawback Summary', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroInformationCircle"]')).toBeTruthy();
          });

          it('should render the alert-info class on the summary card', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.alert-info')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('handleBrokerSearchQueryChange', () => {
          it('should update brokerSearchQuery signal', () => {
               component.handleBrokerSearchQueryChange('rBroker');
               expect((component as any).brokerSearchQuery()).toBe('rBroker');
          });

          it('should handle empty string', () => {
               component.handleBrokerSearchQueryChange('');
               expect((component as any).brokerSearchQuery()).toBe('');
          });
     });

     describe('onBrokerSearchValidationChange', () => {
          it('should update brokerSearchValid signal to true', () => {
               component.onBrokerSearchValidationChange(true);
               expect((component as any).isBrokerSearchValid()).toBeTrue();
          });

          it('should update brokerSearchValid signal to false', () => {
               component.onBrokerSearchValidationChange(false);
               expect((component as any).isBrokerSearchValid()).toBeFalse();
          });
     });

     describe('onBrokerSelected', () => {
          it('should update selectedBrokerItem signal', () => {
               component.onBrokerSelected(mockBrokerItem);
               expect(component.selectedBrokerItem()).toEqual(mockBrokerItem);
          });

          it('should call loanBrokerStoreService.setField with the selected broker id', () => {
               component.onBrokerSelected(mockBrokerItem);
               expect(loanBrokerStoreService.setField).toHaveBeenCalledWith('selectedBrokerId', 'broker-1');
          });

          it('should handle null selection', () => {
               component.onBrokerSelected(null);
               expect(component.selectedBrokerItem()).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Validation helpers
     // ---------------------------------------------------------------------

     describe('isAmountValid / isAmountInvalid', () => {
          it('should return true for isAmountValid when amount is a positive number', () => {
               component.clawbackAmount = '10';
               expect(component.isAmountValid()).toBeTrue();
               expect(component.isAmountInvalid()).toBeFalse();
          });

          it('should return false for isAmountValid when amount is empty', () => {
               component.clawbackAmount = '';
               expect(component.isAmountValid()).toBeFalse();
               expect(component.isAmountInvalid()).toBeFalse();
          });

          it('should return true for isAmountInvalid when amount is non-numeric', () => {
               component.clawbackAmount = 'abc';
               expect(component.isAmountInvalid()).toBeTrue();
          });
     });

     describe('isAmountExceedsCoverBalance', () => {
          it('should return true when amount > cover balance', () => {
               component.clawbackAmount = '100';
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               expect(component.isAmountExceedsCoverBalance()).toBeTrue();
          });

          it('should return false when amount <= cover balance', () => {
               component.clawbackAmount = '25';
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               expect(component.isAmountExceedsCoverBalance()).toBeFalse();
          });
     });

     describe('isAmountExceedsMaximum', () => {
          it('should return true when amount > minimum cover required', () => {
               component.clawbackAmount = '100';
               spyOn(component, 'selectedBrokerMinimumCoverRequired').and.returnValue('20 XRP');
               expect(component.isAmountExceedsMaximum()).toBeTrue();
          });

          it('should return false when amount <= minimum cover required', () => {
               component.clawbackAmount = '10';
               spyOn(component, 'selectedBrokerMinimumCoverRequired').and.returnValue('20 XRP');
               expect(component.isAmountExceedsMaximum()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to selectedBrokerItem changes', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(null);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();

               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeTruthy();
          });

          it('should react to selectedBrokerId changes', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();

               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeTruthy();
          });

          it('should react to clawbackAmount changes', () => {
               component.clawbackAmount = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Valid amount');

               component.clawbackAmount = '10';
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               spyOn(component, 'isAmountExceedsCoverBalance').and.returnValue(false);
               spyOn(component, 'isAmountExceedsMaximum').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid amount');
          });

          it('should react to selectedBrokerCoverBalance changes', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('50 XRP');

               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('75 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('75 XRP');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty brokerItems', () => {
               loanBrokerStoreService.brokerItems.set([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle undefined brokerItems', () => {
               loanBrokerStoreService.brokerItems.set(undefined);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedBrokerItem', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long Loan Broker ID', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('L'.repeat(100));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long Owner address', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               spyOn(component, 'selectedBrokerOwner').and.returnValue('r' + 'a'.repeat(100));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

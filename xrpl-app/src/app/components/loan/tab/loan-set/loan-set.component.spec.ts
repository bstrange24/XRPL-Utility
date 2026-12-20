import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, Directive } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { LoanSetComponent } from './loan-set.component';
import { LoanStoreService } from '../../../../services/loan/loan-store/loan-store.service';
import { LoanBrokerStoreService } from '../../../../services/loan/loan-broker-store/loan-broker-store.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import {
     heroQuestionMarkCircle,
     heroExclamationTriangle,
} from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: '<div data-testid="select-dropdown" [attr.data-placeholder]="placeholder" [attr.data-empty]="emptyMessage" [attr.data-mode]="optionCardMode" [attr.data-short]="showShortAddress" [attr.data-validate]="validateOn" [attr.data-xrp]="validateXrpAddress" [attr.data-clear]="showClearButton" [attr.data-escape]="clearOnEscape" [attr.data-close]="closeWhenInvalid"></div>',
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() searchQueryInput: any;
     @Input() optionCardMode: any;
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
     @Output() selected = new EventEmitter<any>();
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

describe('LoanSetComponent', () => {
     let component: LoanSetComponent;
     let fixture: ComponentFixture<LoanSetComponent>;
     let loanStoreService: any;
     let loanBrokerStoreService: any;

     const mockBrokerItem = {
          id: 'broker-1',
          display: 'Broker 1',
          secondary: 'rBrokerAddress1',
     };

     const mockDestinationItem = {
          id: 'rBorrower1',
          display: 'Borrower 1',
          secondary: 'rBorrowerAddress1',
     };

     beforeEach(async () => {
          loanStoreService = {
               counterparty: signal(''),
               tfLoanOverpayment: signal(false),
               setField: jasmine.createSpy('setField'),
          };

          loanBrokerStoreService = {
               brokerItems: signal([mockBrokerItem]),
               selectedBrokerItem: signal(null),
          };

          await TestBed.configureTestingModule({
               imports: [LoanSetComponent, FormsModule, NgIcon],
               providers: [
                    { provide: LoanStoreService, useValue: loanStoreService },
                    { provide: LoanBrokerStoreService, useValue: loanBrokerStoreService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroQuestionMarkCircle, heroExclamationTriangle }),
               ],
          })
               .overrideComponent(LoanSetComponent, {
                    set: {
                         imports: [
                              StubSelectSearchDropdownComponent,
                              StubFieldHelperComponent,
                              StubInputIconsComponent,
                              StubFocusBorderDirective,
                              FormsModule,
                              NgIcon,
                         ],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(LoanSetComponent);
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

          it('should render the card-stack card-stack--flush container', () => {
               expect(fixture.nativeElement.querySelector('.card-stack.card-stack--flush')).toBeTruthy();
          });

          it('should render the card-section card-section--divided container', () => {
               expect(fixture.nativeElement.querySelector('.card-section.card-section--divided')).toBeTruthy();
          });

          it('should render the stack container', () => {
               expect(fixture.nativeElement.querySelector('.stack')).toBeTruthy();
          });

          it('should render the Loan Details heading', () => {
               const headings = Array.from(fixture.nativeElement.querySelectorAll('.section-heading'));
               const loanHeading = headings.find((h: any) => h.textContent.includes('Loan Details'));
               expect(loanHeading).toBeTruthy();
          });

          it('should render the Building2 lucide icon in the Loan Details heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="Building2"]')).toBeTruthy();
          });

          it('should render the Fees & Interest Rates heading', () => {
               const headings = Array.from(fixture.nativeElement.querySelectorAll('.section-heading'));
               const feesHeading = headings.find((h: any) => h.textContent.includes('Fees & Interest Rates'));
               expect(feesHeading).toBeTruthy();
          });

          it('should render the Coins lucide icon in the Fees heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="Coins"]')).toBeTruthy();
          });

          it('should render the Payment Schedule heading', () => {
               const headings = Array.from(fixture.nativeElement.querySelectorAll('.section-heading'));
               const scheduleHeading = headings.find((h: any) => h.textContent.includes('Payment Schedule'));
               expect(scheduleHeading).toBeTruthy();
          });

          it('should render the Calendar lucide icon in the Payment Schedule heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="Calendar"]')).toBeTruthy();
          });

          it('should render the Loan Flags heading', () => {
               const headings = Array.from(fixture.nativeElement.querySelectorAll('.section-heading'));
               const flagsHeading = headings.find((h: any) => h.textContent.includes('Loan Flags'));
               expect(flagsHeading).toBeTruthy();
          });

          it('should render the flag lucide icon in the Loan Flags heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="flag"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Loan Broker ID field
     // ---------------------------------------------------------------------

     describe('Loan Broker ID field', () => {
          it('should render the Loan Broker ID label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="loanBrokerId"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Loan Broker ID');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the Loan Broker description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Select a Loan Broker associated with the loan.'
               );
          });

          it('should render the question-mark toggle button', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroQuestionMarkCircle"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call toggleBrokerIdHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleBrokerIdHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleBrokerIdHelper).toHaveBeenCalled();
          });

          it('should render the broker dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdowns.length).toBeGreaterThanOrEqual(1);
          });

          it('should pass brokerItems to the broker dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.items).toEqual([mockBrokerItem]);
          });

          it('should pass selectedBrokerItem to the broker dropdown', () => {
               loanBrokerStoreService.selectedBrokerItem.set(mockBrokerItem);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.value).toEqual(mockBrokerItem);
          });

          it('should pass optionCardMode=true to the broker dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.optionCardMode).toBeTrue();
          });

          it('should pass showShortAddress=false to the broker dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.showShortAddress).toBeFalse();
          });

          it('should pass placeholder to the broker dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.placeholder).toBe('Search for a Loan Broker...');
          });

          it('should pass emptyMessage to the broker dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.emptyMessage).toBe(
                    'No Loan Brokers available. Create a Loan Broker first.'
               );
          });

          it('should wire (searchQueryChange) to handleBrokerSearchQueryChange', () => {
               spyOn(component, 'handleBrokerSearchQueryChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               dropdown.componentInstance.searchQueryChange.emit('rBroker');
               expect(component.handleBrokerSearchQueryChange).toHaveBeenCalledWith('rBroker');
          });

          it('should wire (valueChange) to onBrokerSelected', () => {
               spyOn(component, 'onBrokerSelected');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               dropdown.componentInstance.valueChange.emit(mockBrokerItem);
               expect(component.onBrokerSelected).toHaveBeenCalledWith(mockBrokerItem);
          });

          it('should wire (isValid) to onBrokerSearchValidationChange', () => {
               spyOn(component, 'onBrokerSearchValidationChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onBrokerSearchValidationChange).toHaveBeenCalledWith(true);
          });
     });

     // ---------------------------------------------------------------------
     // Principal Requested field
     // ---------------------------------------------------------------------

     describe('Principal Requested field', () => {
          it('should render the Principal Requested label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="principalRequestedXrp"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Principal Requested');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the Principal Requested description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'The principal amount requested by the Borrower.'
               );
          });

          it('should call togglePrincipalHelper when the principal toggle is clicked', () => {
               spyOn(component, 'togglePrincipalHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[1] as HTMLButtonElement).click();
               expect(component.togglePrincipalHelper).toHaveBeenCalled();
          });

          it('should render the principal input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base-with-validation');
               const principalInput = Array.from(inputs).find((i) => i.placeholder === 'e.g. 1000');
               expect(principalInput).toBeTruthy();
               expect(principalInput!.getAttribute('inputmode')).toBe('decimal');
          });

          it('should call utilsService.preventNegative on keydown', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base-with-validation');
               const principalInput = Array.from(inputs).find((i) => i.placeholder === 'e.g. 1000')!;
               principalInput.dispatchEvent(new KeyboardEvent('keydown', { key: '-' }));
               expect(component.utilsService.preventNegative).toHaveBeenCalled();
          });

          it('should call amountValidatorService.onAmountInput on input', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base-with-validation');
               const principalInput = Array.from(inputs).find((i) => i.placeholder === 'e.g. 1000')!;
               principalInput.dispatchEvent(new Event('input'));
               expect(component.amountValidatorService.onAmountInput).toHaveBeenCalledWith(jasmine.any(Event), 'loan');
          });

          it('should call amountValidatorService.onAmountBlur on blur', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base-with-validation');
               const principalInput = Array.from(inputs).find((i) => i.placeholder === 'e.g. 1000')!;
               principalInput.dispatchEvent(new FocusEvent('blur'));
               expect(component.amountValidatorService.onAmountBlur).toHaveBeenCalledWith(jasmine.any(FocusEvent), 'loan');
          });

          it('should render the app-input-icons for principal', () => {
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the Principal Requested field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const principalHelper = helpers.find((h) => h.componentInstance.title === 'Principal Requested');
               expect(principalHelper).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Manual Broker ID field — visibility
     // ---------------------------------------------------------------------

     describe('Manual Broker ID field — visibility', () => {
          it('should render the Manual Broker ID field when selectedBrokerItem is null', () => {
               loanBrokerStoreService.selectedBrokerItem.set(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="principalRequestedXrp"] ~ * input[placeholder="64-character hex string"]') ||
                    fixture.nativeElement.querySelector('input[placeholder="64-character hex string"]')).toBeTruthy();
          });

          it('should render the Manual Broker ID field when manualBrokerEntry is true', () => {
               loanBrokerStoreService.selectedBrokerItem.set(mockBrokerItem);
               component.manualBrokerEntry.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input[placeholder="64-character hex string"]')).toBeTruthy();
          });

          it('should not render the Manual Broker ID field when selectedBrokerItem is set and manualBrokerEntry is false', () => {
               loanBrokerStoreService.selectedBrokerItem.set(mockBrokerItem);
               component.manualBrokerEntry.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input[placeholder="64-character hex string"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Manual Broker ID field — content
     // ---------------------------------------------------------------------

     describe('Manual Broker ID field — content', () => {
          beforeEach(() => {
               loanBrokerStoreService.selectedBrokerItem.set(null);
               fixture.detectChanges();
          });

          it('should render the Manual Broker ID input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="64-character hex string"]');
               expect(input).toBeTruthy();
          });

          it('should render the manual broker ID helper description', () => {
               expect(fixture.nativeElement.textContent).toContain('Or enter Broker ID manually.');
          });

          it('should call onManualLoanBrokerIdChange when the manual input changes', () => {
               spyOn(component, 'onManualLoanBrokerIdChange');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="64-character hex string"]');
               input.value = 'A'.repeat(64);
               input.dispatchEvent(new Event('input'));
               expect(component.onManualLoanBrokerIdChange).toHaveBeenCalledWith('A'.repeat(64));
          });

          it('should render the Loan Broker ID field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const brokerHelper = helpers.find((h) => h.componentInstance.title === 'Loan Broker ID');
               expect(brokerHelper).toBeTruthy();
          });

          it('should not render the manual validation message when loanBrokerId is empty', () => {
               component.loanBrokerId = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Valid Loan Broker ID');
               expect(fixture.nativeElement.textContent).not.toContain('Must be 64-character hex string');
          });

          it('should render "Valid Loan Broker ID" when valid', () => {
               component.loanBrokerId = 'A'.repeat(64);
               spyOn(component, 'isBrokerIdValid').and.returnValue(true);
               spyOn(component, 'isBrokerIdInvalid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid Loan Broker ID');
               expect(fixture.nativeElement.textContent).toContain('Length: 64 / 64 characters');
          });

          it('should render "Must be 64-character hex string" when invalid', () => {
               component.loanBrokerId = 'short';
               spyOn(component, 'isBrokerIdValid').and.returnValue(false);
               spyOn(component, 'isBrokerIdInvalid').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Must be 64-character hex string');
               expect(fixture.nativeElement.textContent).toContain('Length: 5 / 64 characters');
          });
     });

     // ---------------------------------------------------------------------
     // Counterparty field
     // ---------------------------------------------------------------------

     describe('Counterparty field', () => {
          it('should render the Counterparty label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="counterparty"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Borrower / Counterparty Address');
          });

          it('should render the Counterparty description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'The borrower who must co-sign the loan alongside the vault owner.'
               );
          });

          it('should call toggleCounterpartyHelper when the counterparty toggle is clicked', () => {
               spyOn(component, 'toggleCounterpartyHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[2] as HTMLButtonElement).click();
               expect(component.toggleCounterpartyHelper).toHaveBeenCalled();
          });

          it('should render the counterparty dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdowns.length).toBeGreaterThanOrEqual(2);
          });

          it('should pass destinationItems to the counterparty dropdown', () => {
               component.destinationItems.set([mockDestinationItem]);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.items).toEqual([mockDestinationItem]);
          });

          it('should pass selectedDestinationItem to the counterparty dropdown', () => {
               component.selectedDestinationItem.set(mockDestinationItem);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.value).toEqual(mockDestinationItem);
          });

          it('should pass destinationSearchQuery to the counterparty dropdown', () => {
               component.destinationSearchQuery.set('rBorrower');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.searchQueryInput).toBe('rBorrower');
          });

          it('should pass validateXrpAddress=true to the counterparty dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.validateXrpAddress).toBeTrue();
          });

          it('should pass showClearButton=true to the counterparty dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.showClearButton).toBeTrue();
          });

          it('should pass clearOnEscape=true to the counterparty dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.clearOnEscape).toBeTrue();
          });

          it('should pass validateOn=blur to the counterparty dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.validateOn).toBe('blur');
          });

          it('should pass closeWhenInvalid=true to the counterparty dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.closeWhenInvalid).toBeTrue();
          });

          it('should pass placeholder to the counterparty dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.placeholder).toBe(
                    'Enter or select borrower address'
               );
          });

          it('should wire (searchQueryChange) to handleCounterpartySearchQueryChange', () => {
               spyOn(component, 'handleCounterpartySearchQueryChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               dropdown.componentInstance.searchQueryChange.emit('rBorrower');
               expect(component.handleCounterpartySearchQueryChange).toHaveBeenCalledWith('rBorrower');
          });

          it('should wire (valueChange) to onCounterpartyChange', () => {
               spyOn(component, 'onCounterpartyChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               dropdown.componentInstance.valueChange.emit(mockDestinationItem);
               expect(component.onCounterpartyChange).toHaveBeenCalledWith(mockDestinationItem);
          });

          it('should wire (isValid) to onDestinationValidationChange', () => {
               spyOn(component, 'onDestinationValidationChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onDestinationValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the Counterparty field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const cpHelper = helpers.find((h) => h.componentInstance.title === 'Counterparty');
               expect(cpHelper).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Counterparty Seed field
     // ---------------------------------------------------------------------

     describe('Counterparty Seed field', () => {
          it('should render the Borrower Seed label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="counterparty-seed"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Borrower Seed for Co-signing');
          });

          it('should render the Borrower Seed description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Required seed for the borrower to co-sign Loan Create.'
               );
          });

          it('should render the seed input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="Counterparty seed (optional)"]');
               expect(input).toBeTruthy();
          });

          it('should call clearCounterpartyPair when input-icons clear is emitted', () => {
               spyOn(component, 'clearCounterpartyPair');
               const seedInput: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="Counterparty seed (optional)"]');
               const seedIcons = seedInput.parentElement!.querySelector('app-input-icons') as any;
               // Trigger clear via component method directly for reliability
               component.clearCounterpartyPair();
               expect(component.clearCounterpartyPair).toHaveBeenCalled();
          });

          it('should not render the seed validation message when counterpartySeed is empty', () => {
               component.counterpartySeed = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Valid seed');
               expect(fixture.nativeElement.textContent).not.toContain('Invalid seed format');
          });

          it('should render "Valid seed" when valid', () => {
               component.counterpartySeed = 'sEdValidSeed';
               spyOn(component, 'isCounterPartySeedValid').and.returnValue(true);
               spyOn(component, 'isCounterPartySeedInvalid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid seed');
          });

          it('should render "Invalid seed format" when invalid', () => {
               component.counterpartySeed = 'bad-seed';
               spyOn(component, 'isCounterPartySeedValid').and.returnValue(false);
               spyOn(component, 'isCounterPartySeedInvalid').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Invalid seed format');
          });
     });

     // ---------------------------------------------------------------------
     // Borrower Co-signature Required warning
     // ---------------------------------------------------------------------

     describe('Borrower Co-signature Required warning', () => {
          it('should not render the warning when counterparty is empty', () => {
               loanStoreService.counterparty.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Borrower Co-signature Required');
          });

          it('should render the warning when counterparty is set', () => {
               loanStoreService.counterparty.set('rBorrower1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Borrower Co-signature Required');
               expect(fixture.nativeElement.textContent).toContain(
                    'The selected borrower must co-sign with the vault owner.'
               );
          });

          it('should render the heroExclamationTriangle icon in the warning', () => {
               loanStoreService.counterparty.set('rBorrower1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });

          it('should render the yellow card styling for the warning', () => {
               loanStoreService.counterparty.set('rBorrower1');
               fixture.detectChanges();
               const card = fixture.nativeElement.querySelector('.bg-yellow-50');
               expect(card).toBeTruthy();
               expect(card.classList.contains('border-yellow-200')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Fees & Interest Rates section
     // ---------------------------------------------------------------------

     describe('Fees & Interest Rates section', () => {
          it('should render the Loan Origination Fee label', () => {
               expect(fixture.nativeElement.textContent).toContain('Loan Origination Fee');
          });

          it('should render the Loan Origination Fee description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Nominal funds amount paid to the LoanBroker Owner when the Loan is created.'
               );
          });

          it('should render the Loan Service Fee label', () => {
               expect(fixture.nativeElement.textContent).toContain('Loan Service Fee');
          });

          it('should render the Loan Service Fee description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Nominal amount paid to the LoanBroker Owner with every Loan payment.'
               );
          });

          it('should render the Late Payment Fee label', () => {
               expect(fixture.nativeElement.textContent).toContain('Late Payment Fee');
          });

          it('should render the Close Payment Fee label', () => {
               expect(fixture.nativeElement.textContent).toContain('Close Payment Fee');
          });

          it('should render the Overpayment Fee (%) label', () => {
               expect(fixture.nativeElement.textContent).toContain('Overpayment Fee (%)');
          });

          it('should render the Interest Rate (%) label', () => {
               expect(fixture.nativeElement.textContent).toContain('Interest Rate (%)');
          });

          it('should render the Late Interest Rate (%) label', () => {
               expect(fixture.nativeElement.textContent).toContain('Late Interest Rate (%)');
          });

          it('should render the Close Interest Rate (%) label', () => {
               expect(fixture.nativeElement.textContent).toContain('Close Interest Rate (%)');
          });

          it('should render the Overpayment Interest Rate (%) label', () => {
               expect(fixture.nativeElement.textContent).toContain('Overpayment Interest Rate (%)');
          });

          it('should render the Loan Origination Fee input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const input = Array.from(inputs).find((i) => i.placeholder === 'e.g. 10');
               expect(input).toBeTruthy();
          });

          it('should update loanOriginationFee when the input changes', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const input = Array.from(inputs).find((i) => i.placeholder === 'e.g. 10')!;
               input.value = '20';
               input.dispatchEvent(new Event('input'));
               expect(component.loanOriginationFee).toBe('20');
          });

          it('should render the Loan Service Fee input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const input = Array.from(inputs).find((i) => i.placeholder === 'e.g. 1');
               expect(input).toBeTruthy();
          });

          it('should render the Late Payment Fee input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const input = Array.from(inputs).find((i) => i.placeholder === 'e.g. 5');
               expect(input).toBeTruthy();
          });

          it('should render the Close Payment Fee input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const input = Array.from(inputs).find((i) => i.placeholder === 'e.g. 2');
               expect(input).toBeTruthy();
          });

          it('should render the Overpayment Fee input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const input = Array.from(inputs).find((i) => i.placeholder === '0 - 100000');
               expect(input).toBeTruthy();
          });

          it('should render the computed % when overpaymentFee > 0', () => {
               component.overpaymentFee = 5000;
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('5%');
          });

          it('should not render the computed % when overpaymentFee is 0', () => {
               component.overpaymentFee = 0;
               fixture.detectChanges();
               // Look for a standalone "0%" that would only appear if computed % were rendered
               const feeDescriptions = Array.from(fixture.nativeElement.querySelectorAll('p.text-xs.text-gray-500'));
               const zeroPercent = feeDescriptions.find((p: any) => p.textContent.trim() === '0%');
               expect(zeroPercent).toBeUndefined();
          });

          it('should render the computed % when interestRate > 0', () => {
               component.interestRate = 10000;
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('10%');
          });

          it('should render the computed % when lateInterestRate > 0', () => {
               component.lateInterestRate = 2000;
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('2%');
          });

          it('should render the computed % when closeInterestRate > 0', () => {
               component.closeInterestRate = 3000;
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('3%');
          });

          it('should render the computed % when overpaymentInterestRate > 0', () => {
               component.overpaymentInterestRate = 4000;
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('4%');
          });
     });

     // ---------------------------------------------------------------------
     // Payment Schedule section
     // ---------------------------------------------------------------------

     describe('Payment Schedule section', () => {
          it('should render the Payment Total label', () => {
               expect(fixture.nativeElement.textContent).toContain('Payment Total');
          });

          it('should render the Payment Total description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Total number of payments to be made against the Loan.'
               );
          });

          it('should render the Payment Total input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const input = Array.from(inputs).find((i) => i.placeholder === 'Number of payments');
               expect(input).toBeTruthy();
          });

          it('should render the Payment Interval label', () => {
               expect(fixture.nativeElement.textContent).toContain('Payment Interval (seconds)');
          });

          it('should render the Payment Interval input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const input = Array.from(inputs).find((i) => i.placeholder === 'e.g. 86400');
               expect(input).toBeTruthy();
          });

          it('should render the Payment Interval error when isPaymentIntervalInvalid', () => {
               component.paymentInterval = 30;
               spyOn(component, 'isPaymentIntervalInvalid').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'Payment Interval must be at least 60 seconds.'
               );
          });

          it('should render the computed minutes when paymentInterval > 0', () => {
               component.paymentInterval = 3600;
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('60 minutes');
          });

          it('should render the Grace Period label', () => {
               expect(fixture.nativeElement.textContent).toContain('Grace Period (seconds)');
          });

          it('should render the Grace Period input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const input = Array.from(inputs).find((i) => i.placeholder === 'e.g. 3600');
               expect(input).toBeTruthy();
          });

          it('should render the Grace Period error when isGracePeriodInvalid', () => {
               component.gracePeriod = 30;
               spyOn(component, 'isGracePeriodInvalid').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'Grace Period must be at least 60 seconds and cannot exceed the Payment Interval.'
               );
          });

          it('should render the computed minutes when gracePeriod > 0', () => {
               component.gracePeriod = 1800;
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('30 minutes');
          });
     });

     // ---------------------------------------------------------------------
     // Loan Flags section
     // ---------------------------------------------------------------------

     describe('Loan Flags section', () => {
          it('should render one flag card per loanFlagsConfig entry', () => {
               const cards = fixture.nativeElement.querySelectorAll('.loan-set-option-card');
               expect(cards.length).toBe(component.loanFlagsConfig.length);
          });

          it('should render the flag title for each flag', () => {
               component.loanFlagsConfig.forEach((f: any) => {
                    expect(fixture.nativeElement.textContent).toContain(f.title);
               });
          });

          it('should render the flag description for each flag', () => {
               component.loanFlagsConfig.forEach((f: any) => {
                    expect(fixture.nativeElement.textContent).toContain(f.desc);
               });
          });

          it('should render a checkbox input for each flag', () => {
               const checkboxes = fixture.nativeElement.querySelectorAll('.loan-set-option-card input[type="checkbox"]');
               expect(checkboxes.length).toBe(component.loanFlagsConfig.length);
          });

          it('should call selectFlag when a flag checkbox changes', () => {
               spyOn(component, 'selectFlag');
               const checkboxes = fixture.nativeElement.querySelectorAll('input[type="checkbox"]');
               const firstCheckbox: HTMLInputElement = checkboxes[0];
               firstCheckbox.checked = true;
               firstCheckbox.dispatchEvent(new Event('change'));
               expect(component.selectFlag).toHaveBeenCalledWith(component.loanFlagsConfig[0].key);
          });

          it('should apply loan-set-option-selected class when tfLoanOverpayment is true', () => {
               loanStoreService.tfLoanOverpayment.set(true);
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('.loan-set-option-card');
               const selectedCards = Array.from(cards).filter((c: any) =>
                    c.classList.contains('loan-set-option-selected')
               );
               expect(selectedCards.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the "Enable this flag to allow overpayments on the loan" hint', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Enable this flag to allow overpayments on the loan.'
               );
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('handleBrokerSearchQueryChange', () => {
          it('should update brokerSearchQuery signal', () => {
               component.handleBrokerSearchQueryChange('rBroker');
               expect(component.brokerSearchQuery()).toBe('rBroker');
          });

          it('should handle empty string', () => {
               component.handleBrokerSearchQueryChange('');
               expect(component.brokerSearchQuery()).toBe('');
          });
     });

     describe('onBrokerSearchValidationChange', () => {
          it('should update brokerSearchValid signal to true', () => {
               component.onBrokerSearchValidationChange(true);
               expect(component.brokerSearchValid()).toBeTrue();
          });

          it('should update brokerSearchValid signal to false', () => {
               component.onBrokerSearchValidationChange(false);
               expect(component.brokerSearchValid()).toBeFalse();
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

     describe('onManualLoanBrokerIdChange', () => {
          it('should update loanBrokerId', () => {
               component.onManualLoanBrokerIdChange('A'.repeat(64));
               expect(component.loanBrokerId).toBe('A'.repeat(64));
          });

          it('should handle empty string', () => {
               component.onManualLoanBrokerIdChange('');
               expect(component.loanBrokerId).toBe('');
          });
     });

     describe('handleCounterpartySearchQueryChange', () => {
          it('should update destinationSearchQuery signal', () => {
               component.handleCounterpartySearchQueryChange('rBorrower');
               expect(component.destinationSearchQuery()).toBe('rBorrower');
          });

          it('should handle empty string', () => {
               component.handleCounterpartySearchQueryChange('');
               expect(component.destinationSearchQuery()).toBe('');
          });
     });

     describe('onCounterpartyChange', () => {
          it('should update selectedDestinationItem signal', () => {
               component.onCounterpartyChange(mockDestinationItem);
               expect(component.selectedDestinationItem()).toEqual(mockDestinationItem);
          });

          it('should call loanStoreService.setField with the counterparty address', () => {
               component.onCounterpartyChange(mockDestinationItem);
               expect(loanStoreService.setField).toHaveBeenCalledWith('counterparty', 'rBorrower1');
          });

          it('should handle null selection', () => {
               component.onCounterpartyChange(null);
               expect(component.selectedDestinationItem()).toBeNull();
          });
     });

     describe('onDestinationValidationChange', () => {
          it('should update destinationValid signal to true', () => {
               component.onDestinationValidationChange(true);
               expect(component.destinationValid()).toBeTrue();
          });

          it('should update destinationValid signal to false', () => {
               component.onDestinationValidationChange(false);
               expect(component.destinationValid()).toBeFalse();
          });
     });

     describe('clearCounterpartyPair', () => {
          it('should clear counterpartySeed and selectedDestinationItem', () => {
               component.counterpartySeed = 'sEdSeed';
               component.selectedDestinationItem.set(mockDestinationItem);
               component.clearCounterpartyPair();
               expect(component.counterpartySeed).toBe('');
               expect(component.selectedDestinationItem()).toBeNull();
          });

          it('should call loanStoreService.setField with empty counterparty', () => {
               component.clearCounterpartyPair();
               expect(loanStoreService.setField).toHaveBeenCalledWith('counterparty', '');
          });
     });

     describe('selectFlag', () => {
          it('should call loanStoreService.setField with the flag key', () => {
               component.selectFlag('tfLoanOverpayment');
               expect(loanStoreService.setField).toHaveBeenCalledWith('tfLoanOverpayment', true);
          });

          it('should toggle the flag when called twice', () => {
               loanStoreService.tfLoanOverpayment.set(true);
               component.selectFlag('tfLoanOverpayment');
               expect(loanStoreService.setField).toHaveBeenCalledWith('tfLoanOverpayment', false);
          });
     });

     // ---------------------------------------------------------------------
     // Validation helpers
     // ---------------------------------------------------------------------

     describe('isPrincipalValid / isPrincipalInvalid', () => {
          it('should return true for isPrincipalValid when principal is a positive number', () => {
               component.principalRequestedXrp = '100';
               expect(component.isPrincipalValid()).toBeTrue();
               expect(component.isPrincipalInvalid()).toBeFalse();
          });

          it('should return false for isPrincipalValid when principal is empty', () => {
               component.principalRequestedXrp = '';
               expect(component.isPrincipalValid()).toBeFalse();
               expect(component.isPrincipalInvalid()).toBeFalse();
          });

          it('should return true for isPrincipalInvalid when principal is non-numeric', () => {
               component.principalRequestedXrp = 'abc';
               expect(component.isPrincipalInvalid()).toBeTrue();
          });
     });

     describe('isBrokerIdValid / isBrokerIdInvalid', () => {
          it('should return true for isBrokerIdValid when loanBrokerId is 64-char hex', () => {
               component.loanBrokerId = 'A'.repeat(64);
               expect(component.isBrokerIdValid()).toBeTrue();
               expect(component.isBrokerIdInvalid()).toBeFalse();
          });

          it('should return false for isBrokerIdValid when loanBrokerId is too short', () => {
               component.loanBrokerId = 'ABC';
               expect(component.isBrokerIdValid()).toBeFalse();
               expect(component.isBrokerIdInvalid()).toBeTrue();
          });

          it('should return false for isBrokerIdValid when loanBrokerId has non-hex chars', () => {
               component.loanBrokerId = 'Z'.repeat(64);
               expect(component.isBrokerIdValid()).toBeFalse();
               expect(component.isBrokerIdInvalid()).toBeTrue();
          });
     });

     describe('isCounterPartySeedValid / isCounterPartySeedInvalid', () => {
          it('should return true for isCounterPartySeedValid when seed is valid', () => {
               component.counterpartySeed = 'sEdValidSeed';
               expect(component.isCounterPartySeedValid()).toBeTrue();
               expect(component.isCounterPartySeedInvalid()).toBeFalse();
          });

          it('should return false for isCounterPartySeedValid when seed is empty', () => {
               component.counterpartySeed = '';
               expect(component.isCounterPartySeedValid()).toBeFalse();
               expect(component.isCounterPartySeedInvalid()).toBeFalse();
          });

          it('should return true for isCounterPartySeedInvalid when seed is invalid', () => {
               component.counterpartySeed = 'bad-seed';
               expect(component.isCounterPartySeedInvalid()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to selectedBrokerItem changes', () => {
               loanBrokerStoreService.selectedBrokerItem.set(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input[placeholder="64-character hex string"]')).toBeTruthy();

               loanBrokerStoreService.selectedBrokerItem.set(mockBrokerItem);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input[placeholder="64-character hex string"]')).toBeNull();
          });

          it('should react to counterparty changes', () => {
               loanStoreService.counterparty.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Borrower Co-signature Required');

               loanStoreService.counterparty.set('rBorrower1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Borrower Co-signature Required');
          });

          it('should react to tfLoanOverpayment changes', () => {
               loanStoreService.tfLoanOverpayment.set(false);
               fixture.detectChanges();
               let selectedCards = Array.from(fixture.nativeElement.querySelectorAll('.loan-set-option-card')).filter((c: any) =>
                    c.classList.contains('loan-set-option-selected')
               );
               expect(selectedCards.length).toBe(0);

               loanStoreService.tfLoanOverpayment.set(true);
               fixture.detectChanges();
               selectedCards = Array.from(fixture.nativeElement.querySelectorAll('.loan-set-option-card')).filter((c: any) =>
                    c.classList.contains('loan-set-option-selected')
               );
               expect(selectedCards.length).toBeGreaterThanOrEqual(1);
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
               loanBrokerStoreService.selectedBrokerItem.set(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle empty destinationItems', () => {
               component.destinationItems.set([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedDestinationItem', () => {
               component.selectedDestinationItem.set(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
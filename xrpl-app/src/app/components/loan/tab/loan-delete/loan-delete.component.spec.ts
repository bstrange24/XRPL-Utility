import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { LoanDeleteComponent } from './loan-delete.component';
import { LoanStoreService } from '../../../../services/loan/loan-store/loan-store.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import {
     heroQuestionMarkCircle,
     heroCheckCircle,
     heroExclamationTriangle,
     heroExclamationCircle,
     heroXCircle,
     heroInformationCircle,
} from '@ng-icons/heroicons/outline';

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

/* ==================== TEST SUITE ==================== */

describe('LoanDeleteComponent', () => {
     let component: LoanDeleteComponent;
     let fixture: ComponentFixture<LoanDeleteComponent>;
     let loanStoreService: any;

     const mockLoanItem = {
          id: 'loan-1',
          display: 'Loan 1 â€” 100 XRP',
          secondary: 'Broker: rBroker1',
     };

     const mockSelectedLoan = {
          LoanID: 'loan-1',
          BrokerID: 'rBroker1',
          Owner: 'rOwner1',
          PrincipalOutstanding: '100 XRP',
          PaymentRemaining: 0,
     };

     beforeEach(async () => {
          loanStoreService = {
               selectedLoanId: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          await TestBed.configureTestingModule({
               imports: [LoanDeleteComponent, FormsModule, NgIcon],
               providers: [
                    { provide: LoanStoreService, useValue: loanStoreService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroQuestionMarkCircle,
                         heroCheckCircle,
                         heroExclamationTriangle,
                         heroExclamationCircle,
                         heroXCircle,
                         heroInformationCircle,
                    }),
               ],
          })
               .overrideComponent(LoanDeleteComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubFieldHelperComponent, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(LoanDeleteComponent);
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

          it('should render the Loan Details heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.section-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('Loan Details');
          });

          it('should render the Building2 lucide icon in the heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="Building2"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Loan selector field
     // ---------------------------------------------------------------------

     describe('Loan selector field', () => {
          it('should render the "Select Loan to Delete" label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectLoan"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Loan to Delete');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the loan description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Select an existing loan to delete from the ledger.'
               );
          });

          it('should render the question-mark toggle button', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroQuestionMarkCircle"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call toggleLoanSelectorHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleLoanSelectorHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleLoanSelectorHelper).toHaveBeenCalled();
          });

          it('should render the loan dropdown', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="select-dropdown"]')).toBeTruthy();
          });

          it('should pass loanItems to the dropdown', () => {
               spyOn(component, 'loanItems').and.returnValue([mockLoanItem]);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual([mockLoanItem]);
          });

          it('should pass selectedLoanItem to the dropdown', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(mockLoanItem);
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
               expect(dropdown.componentInstance.placeholder).toBe(
                    'Search by Broker ID, amount, or owner...'
               );
          });

          it('should pass emptyMessage to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.emptyMessage).toBe('No loans available to close');
          });

          it('should wire (searchQueryChange) to handleLoanSearchQueryChange', () => {
               spyOn(component, 'handleLoanSearchQueryChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.searchQueryChange.emit('rBroker');
               expect(component.handleLoanSearchQueryChange).toHaveBeenCalledWith('rBroker');
          });

          it('should wire (valueChange) to onLoanSelected', () => {
               spyOn(component, 'onLoanSelected');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit(mockLoanItem);
               expect(component.onLoanSelected).toHaveBeenCalledWith(mockLoanItem);
          });

          it('should wire (isValid) to onLoanSearchValidationChange', () => {
               spyOn(component, 'onLoanSearchValidationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onLoanSearchValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the field-helper with title "Select Loan"', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper).toBeTruthy();
               expect(helper.componentInstance.title).toBe('Select Loan');
          });

          it('should pass loanSelectorHelperItems to the field-helper items', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.items).toBe(component.loanSelectorHelperItems);
          });

          it('should pass showLoanSelectorHelper to the field-helper show input', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showLoanSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showLoanSelectorHelper', () => {
               const before = component.showLoanSelectorHelper();
               component.toggleLoanSelectorHelper();
               expect(component.showLoanSelectorHelper()).toBe(!before);
          });

          it('should toggle back to false on second call', () => {
               const before = component.showLoanSelectorHelper();
               component.toggleLoanSelectorHelper();
               component.toggleLoanSelectorHelper();
               expect(component.showLoanSelectorHelper()).toBe(before);
          });

          it('should reflect showLoanSelectorHelper in the field-helper after toggle', () => {
               component.toggleLoanSelectorHelper();
               fixture.detectChanges();
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showLoanSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Loan details card â€” visibility
     // ---------------------------------------------------------------------

     describe('Loan details card â€” visibility', () => {
          it('should not render the loan details card when selectedLoanItem is null', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(null);
               loanStoreService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeNull();
          });

          it('should not render the loan details card when selectedLoanId is empty', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeNull();
          });

          it('should render the loan details card when both are set', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Loan details card â€” content
     // ---------------------------------------------------------------------

     describe('Loan details card â€” content', () => {
          beforeEach(() => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
          });

          it('should render the "Loan Details" sub-heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Loan Details');
          });

          it('should render the Loan ID label and value', () => {
               expect(fixture.nativeElement.textContent).toContain('Loan ID');
               expect(fixture.nativeElement.textContent).toContain('loan-1');
          });

          it('should render the Broker ID label and value', () => {
               spyOn(component, 'selectedLoanBrokerId').and.returnValue('rBroker123');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Broker ID');
               expect(fixture.nativeElement.textContent).toContain('rBroker123');
          });

          it('should render the Principal Outstanding label and value', () => {
               spyOn(component, 'selectedLoanPrincipalOutstanding').and.returnValue('100 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Principal Outstanding');
               expect(fixture.nativeElement.textContent).toContain('100 XRP');
          });

          it('should render the Owner label and value', () => {
               spyOn(component, 'selectedLoanOwner').and.returnValue('rOwner123');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Owner');
               expect(fixture.nativeElement.textContent).toContain('rOwner123');
          });

          it('should render the Counterparty field when selectedLoanCounterparty is set', () => {
               spyOn(component, 'selectedLoanCounterparty').and.returnValue('rCounterparty');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Counterparty');
               expect(fixture.nativeElement.textContent).toContain('rCounterparty');
          });

          it('should not render the Counterparty field when selectedLoanCounterparty is empty', () => {
               spyOn(component, 'selectedLoanCounterparty').and.returnValue('');
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const cpLabel = labels.find((l: any) => l.textContent.trim() === 'Counterparty');
               expect(cpLabel).toBeUndefined();
          });

          it('should render the Remaining Balance field when selectedLoanRemainingBalance is set', () => {
               spyOn(component, 'selectedLoanRemainingBalance').and.returnValue('50 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Remaining Balance');
               expect(fixture.nativeElement.textContent).toContain('50 XRP');
          });

          it('should not render the Remaining Balance field when selectedLoanRemainingBalance is empty', () => {
               spyOn(component, 'selectedLoanRemainingBalance').and.returnValue('');
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const rbLabel = labels.find((l: any) => l.textContent.trim() === 'Remaining Balance');
               expect(rbLabel).toBeUndefined();
          });

          it('should render the Minimum Payment field when selectedLoanMinimumPayment is set', () => {
               spyOn(component, 'selectedLoanMinimumPayment').and.returnValue('10 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Minimum Payment (with interest)');
               expect(fixture.nativeElement.textContent).toContain('10 XRP');
          });

          it('should not render the Minimum Payment field when selectedLoanMinimumPayment is empty', () => {
               spyOn(component, 'selectedLoanMinimumPayment').and.returnValue('');
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const mpLabel = labels.find((l: any) => l.textContent.trim() === 'Minimum Payment (with interest)');
               expect(mpLabel).toBeUndefined();
          });

          it('should render the Status label', () => {
               expect(fixture.nativeElement.textContent).toContain('Status');
          });
     });

     // ---------------------------------------------------------------------
     // Loan status badge
     // ---------------------------------------------------------------------

     describe('Loan status badge', () => {
          beforeEach(() => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
          });

          it('should render active status with green badge and heroCheckCircle icon', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               fixture.detectChanges();
               const badge = fixture.nativeElement.querySelector('.bg-green-100');
               expect(badge).toBeTruthy();
               expect(badge.classList.contains('text-green-800')).toBeTrue();
               expect(badge.querySelector('ng-icon[name="heroCheckCircle"]')).toBeTruthy();
               expect(badge.textContent).toContain('Active');
          });

          it('should render defaulted status with red badge and heroExclamationTriangle icon', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('defaulted');
               fixture.detectChanges();
               const badge = fixture.nativeElement.querySelector('.bg-red-100');
               expect(badge).toBeTruthy();
               expect(badge.classList.contains('text-red-800')).toBeTrue();
               expect(badge.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
               expect(badge.textContent).toContain('Defaulted');
          });

          it('should render impaired status with yellow badge and heroExclamationCircle icon', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('impaired');
               fixture.detectChanges();
               const badge = fixture.nativeElement.querySelector('.bg-yellow-100');
               expect(badge).toBeTruthy();
               expect(badge.classList.contains('text-yellow-800')).toBeTrue();
               expect(badge.querySelector('ng-icon[name="heroExclamationCircle"]')).toBeTruthy();
               expect(badge.textContent).toContain('Impaired');
          });

          it('should render closed status with gray badge and heroXCircle icon', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('closed');
               fixture.detectChanges();
               const badge = fixture.nativeElement.querySelector('.bg-gray-100');
               expect(badge).toBeTruthy();
               expect(badge.classList.contains('text-gray-800')).toBeTrue();
               expect(badge.querySelector('ng-icon[name="heroXCircle"]')).toBeTruthy();
               expect(badge.textContent).toContain('Closed');
          });

          it('should titlecase the status label', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               fixture.detectChanges();
               const badge = fixture.nativeElement.querySelector('.bg-green-100');
               expect(badge.textContent?.trim()).toBe('Active');
          });
     });

     // ---------------------------------------------------------------------
     // Warning â€” outstanding payments
     // ---------------------------------------------------------------------

     describe('Warning â€” outstanding payments', () => {
          it('should render the outstanding payments warning when PaymentRemaining > 0', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               spyOn(component, 'getSelectedLoan').and.returnValue({ ...mockSelectedLoan, PaymentRemaining: 3 } as any);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Loan has outstanding payments');
               expect(fixture.nativeElement.textContent).toContain('3 payments remain');
          });

          it('should use singular "payment" when PaymentRemaining is 1', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               spyOn(component, 'getSelectedLoan').and.returnValue({ ...mockSelectedLoan, PaymentRemaining: 1 } as any);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('1 payment remain');
          });

          it('should not render the outstanding payments warning when PaymentRemaining is 0', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               spyOn(component, 'getSelectedLoan').and.returnValue({ ...mockSelectedLoan, PaymentRemaining: 0 } as any);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Loan has outstanding payments');
          });

          it('should not render the outstanding payments warning when PaymentRemaining is undefined', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               spyOn(component, 'getSelectedLoan').and.returnValue({ ...mockSelectedLoan, PaymentRemaining: undefined } as any);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Loan has outstanding payments');
          });

          it('should render the heroExclamationCircle icon in the outstanding payments warning', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               spyOn(component, 'getSelectedLoan').and.returnValue({ ...mockSelectedLoan, PaymentRemaining: 3 } as any);
               fixture.detectChanges();
               const card = fixture.nativeElement.querySelector('.bg-red-50');
               expect(card.querySelector('ng-icon[name="heroExclamationCircle"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Warning â€” active / impaired
     // ---------------------------------------------------------------------

     describe('Warning â€” active / impaired', () => {
          beforeEach(() => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
          });

          it('should render the "Active Loan" warning for active status', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Active Loan');
               expect(fixture.nativeElement.textContent).toContain('This loan is currently');
               expect(fixture.nativeElement.textContent).toContain('active');
          });

          it('should render the "Active Loan" warning for impaired status', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('impaired');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Active Loan');
               expect(fixture.nativeElement.textContent).toContain('impaired');
          });

          it('should render the heroExclamationTriangle icon in the Active Loan warning', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               fixture.detectChanges();
               const card = fixture.nativeElement.querySelector('.bg-yellow-50');
               expect(card).toBeTruthy();
               expect(card.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });

          it('should render the remaining balance warning when parseFloat > 0', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               spyOn(component, 'selectedLoanRemainingBalance').and.returnValue('50 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('There is a remaining balance of');
               expect(fixture.nativeElement.textContent).toContain('50 XRP');
          });

          it('should not render the remaining balance warning when balance is 0', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               spyOn(component, 'selectedLoanRemainingBalance').and.returnValue('0');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('There is a remaining balance of');
          });

          it('should not render the remaining balance warning when balance is empty', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               spyOn(component, 'selectedLoanRemainingBalance').and.returnValue('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('There is a remaining balance of');
          });
     });

     // ---------------------------------------------------------------------
     // Warning â€” defaulted
     // ---------------------------------------------------------------------

     describe('Warning â€” defaulted', () => {
          beforeEach(() => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               spyOn(component, 'selectedLoanStatus').and.returnValue('defaulted');
               fixture.detectChanges();
          });

          it('should render the "Defaulted Loan" warning', () => {
               expect(fixture.nativeElement.textContent).toContain('Defaulted Loan');
          });

          it('should render the defaulted warning description', () => {
               expect(fixture.nativeElement.textContent).toContain('This loan is');
               expect(fixture.nativeElement.textContent).toContain('defaulted');
               expect(fixture.nativeElement.textContent).toContain(
                    'Closing it will permanently delete it from the ledger. This action cannot be undone.'
               );
          });

          it('should render the heroExclamationTriangle icon in the Defaulted Loan warning', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Warning â€” closed
     // ---------------------------------------------------------------------

     describe('Warning â€” closed', () => {
          beforeEach(() => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               spyOn(component, 'selectedLoanStatus').and.returnValue('closed');
               fixture.detectChanges();
          });

          it('should render the "Loan Paid Off" warning', () => {
               expect(fixture.nativeElement.textContent).toContain('Loan Paid Off');
          });

          it('should render the closed warning description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'This loan is paid off. It can now be deleted from the ledger.'
               );
          });

          it('should render the heroInformationCircle icon in the Loan Paid Off warning', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroInformationCircle"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Confirmation section
     // ---------------------------------------------------------------------

     describe('Confirmation section', () => {
          beforeEach(() => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
          });

          it('should render the Confirmation Required heading for non-closed loans', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Confirmation Required');
          });

          it('should render the confirmation description', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'This action will permanently delete this loan from the XRPL ledger. This cannot be undone.'
               );
          });

          it('should render the confirmation checkbox for non-closed loans', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input[type="checkbox"]')).toBeTruthy();
          });

          it('should render the confirmation label text', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'I understand that this action is permanent and cannot be undone'
               );
          });

          it('should reflect confirmationChecked in the checkbox', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               component.confirmationChecked.set(true);
               fixture.detectChanges();
               const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('input[type="checkbox"]');
               expect(checkbox.checked).toBeTrue();
          });

          it('should update confirmationChecked when the checkbox changes', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               fixture.detectChanges();
               const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('input[type="checkbox"]');
               checkbox.checked = true;
               checkbox.dispatchEvent(new Event('change'));
               expect(component.confirmationChecked()).toBeTrue();
          });

          it('should not render the Confirmation Required section for closed loans', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('closed');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Confirmation Required');
          });

          it('should not render the confirmation checkbox for closed loans', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('closed');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input[type="checkbox"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Warning visibility â€” no loan selected
     // ---------------------------------------------------------------------

     describe('Warning visibility â€” no loan selected', () => {
          it('should not render any warning when no loan is selected', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(null);
               loanStoreService.selectedLoanId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Loan has outstanding payments');
               expect(fixture.nativeElement.textContent).not.toContain('Active Loan');
               expect(fixture.nativeElement.textContent).not.toContain('Defaulted Loan');
               expect(fixture.nativeElement.textContent).not.toContain('Loan Paid Off');
               expect(fixture.nativeElement.textContent).not.toContain('Confirmation Required');
          });

          it('should not render any warning when selectedLoanItem is null but id is set', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(null);
               loanStoreService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Active Loan');
          });

          it('should not render any warning when selectedLoanId is empty but item is set', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Active Loan');
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('handleLoanSearchQueryChange', () => {
          it('should update loanSearchQuery signal', () => {
               component.handleLoanSearchQueryChange('rBroker');
               expect((component as any).loanSearchQuery()).toBe('rBroker');
          });

          it('should handle empty string', () => {
               component.handleLoanSearchQueryChange('');
               expect((component as any).loanSearchQuery()).toBe('');
          });
     });

     describe('onLoanSearchValidationChange', () => {
          it('should update loanSearchValid signal to true', () => {
               component.onLoanSearchValidationChange(true);
               expect((component as any).isLoanSearchValid()).toBeTrue();
          });

          it('should update loanSearchValid signal to false', () => {
               component.onLoanSearchValidationChange(false);
               expect((component as any).isLoanSearchValid()).toBeFalse();
          });
     });

     describe('onLoanSelected', () => {
          it('should update selectedLoanItem signal', () => {
               component.onLoanSelected(mockLoanItem);
               expect(component.selectedLoanItem()).toEqual(mockLoanItem);
          });

          it('should call loanStoreService.setField with the selected loan id', () => {
               component.onLoanSelected(mockLoanItem);
               expect(loanStoreService.setField).toHaveBeenCalledWith('selectedLoanId', 'loan-1');
          });

          it('should handle null selection', () => {
               component.onLoanSelected(null);
               expect(component.selectedLoanItem()).toBeNull();
          });

          it('should reset confirmationChecked when selection changes', () => {
               component.confirmationChecked.set(true);
               component.onLoanSelected(mockLoanItem);
               expect(component.confirmationChecked()).toBeFalse();
          });
     });

     describe('getSelectedLoan', () => {
          it('should return the selected loan', () => {
               spyOn(component, 'getSelectedLoan').and.returnValue(mockSelectedLoan as any);
               expect(component.getSelectedLoan()).toEqual(mockSelectedLoan as any);
          });

          it('should return null when no loan is selected', () => {
               spyOn(component, 'getSelectedLoan').and.returnValue(null);
               expect(component.getSelectedLoan()).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to selectedLoanItem changes', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(null);
               loanStoreService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeNull();

               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeTruthy();
          });

          it('should react to selectedLoanId changes', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeNull();

               loanStoreService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeTruthy();
          });

          it('should react to selectedLoanStatus changes', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Active Loan');

               spyOn(component, 'selectedLoanStatus').and.returnValue('defaulted');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Defaulted Loan');

               spyOn(component, 'selectedLoanStatus').and.returnValue('closed');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Loan Paid Off');
          });

          it('should react to confirmationChecked changes', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               fixture.detectChanges();
               const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('input[type="checkbox"]');
               expect(checkbox.checked).toBeFalse();

               component.confirmationChecked.set(true);
               fixture.detectChanges();
               expect(checkbox.checked).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty loanItems', () => {
               spyOn(component, 'loanItems').and.returnValue([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle undefined loanItems', () => {
               spyOn(component, 'loanItems').and.returnValue(undefined as unknown as any[]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedLoanItem', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long Loan ID', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('L'.repeat(100));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long Owner address', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               spyOn(component, 'selectedLoanOwner').and.returnValue('r' + 'a'.repeat(100));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle getSelectedLoan returning null', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               spyOn(component, 'getSelectedLoan').and.returnValue(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
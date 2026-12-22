import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, Directive } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { LoanManageComponent } from './loan-manage.component';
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
     selector: 'app-validation-errors',
     standalone: true,
     template: '<div data-testid="validation-errors" [attr.data-title]="title"></div>',
})
class StubValidationErrorsComponent {
     @Input() errors: any;
     @Input() title: any;
}

@Directive({
     selector: '[app-focus-border]',
     standalone: true,
})
class StubFocusBorderDirective {}

/* ==================== TEST SUITE ==================== */

describe('LoanManageComponent', () => {
     let component: LoanManageComponent;
     let fixture: ComponentFixture<LoanManageComponent>;
     let loanStoreService: any;

     const mockLoanItem = {
          id: 'loan-1',
          display: 'Loan 1 â€” 100 XRP',
          secondary: 'Broker: rBroker1',
     };

     beforeEach(async () => {
          loanStoreService = {
               selectedLoanId: signal(''),
               tfLoanDefault: signal(false),
               tfLoanImpair: signal(false),
               tfLoanUnimpair: signal(false),
               setField: jasmine.createSpy('setField'),
          };

          await TestBed.configureTestingModule({
               imports: [LoanManageComponent, FormsModule, NgIcon],
               providers: [
                    { provide: LoanStoreService, useValue: loanStoreService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroQuestionMarkCircle,
                         heroCheckCircle,
                         heroExclamationTriangle,
                         heroExclamationCircle,
                         heroXCircle,
                    }),
               ],
          })
               .overrideComponent(LoanManageComponent, {
                    set: {
                         imports: [
                              StubSelectSearchDropdownComponent,
                              StubFieldHelperComponent,
                              StubInputIconsComponent,
                              StubValidationErrorsComponent,
                              StubFocusBorderDirective,
                              FormsModule,
                              NgIcon,
                         ],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(LoanManageComponent);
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

          it('should render the card-base container', () => {
               expect(fixture.nativeElement.querySelector('.card-base')).toBeTruthy();
          });

          it('should render the space-y-6 container', () => {
               expect(fixture.nativeElement.querySelector('.space-y-6')).toBeTruthy();
          });

          it('should render the Loan Details heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.section-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('Loan Details');
          });

          it('should render the Building2 lucide icon in the heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="Building2"]')).toBeTruthy();
          });

          it('should render the app-validation-errors component', () => {
               expect(fixture.debugElement.query(By.directive(StubValidationErrorsComponent))).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Loan selector field
     // ---------------------------------------------------------------------

     describe('Loan selector field', () => {
          it('should render the "Select Loan to Modify" label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectLoan"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Loan to Modify');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the loan description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Select an existing loan to modify its properties.'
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
               expect(dropdown.componentInstance.emptyMessage).toBe('No loans available to modify');
          });

          it('should wire (valueChange) to onLoanSelected', () => {
               spyOn(component, 'onLoanSelected');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit(mockLoanItem);
               expect(component.onLoanSelected).toHaveBeenCalledWith(mockLoanItem);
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
     // Current Loan Details card â€” visibility
     // ---------------------------------------------------------------------

     describe('Current Loan Details card â€” visibility', () => {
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
     // Current Loan Details card â€” content
     // ---------------------------------------------------------------------

     describe('Current Loan Details card â€” content', () => {
          beforeEach(() => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
          });

          it('should render the "Current Loan Details" sub-heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Current Loan Details');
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

          it('should render the Principal Requested label and value', () => {
               spyOn(component, 'selectedLoanPrincipalRequested').and.returnValue('100 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Principal Requested');
               expect(fixture.nativeElement.textContent).toContain('100 XRP');
          });

          it('should render the Principal Outstanding label and value', () => {
               spyOn(component, 'selectedLoanPrincipalOutstanding').and.returnValue('80 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Principal Outstanding');
               expect(fixture.nativeElement.textContent).toContain('80 XRP');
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

          it('should render the Interest Rate field when selectedLoanInterestRate is set', () => {
               spyOn(component, 'selectedLoanInterestRate').and.returnValue(5000);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Interest Rate');
               expect(fixture.nativeElement.textContent).toContain('5%');
          });

          it('should not render the Interest Rate field when selectedLoanInterestRate is empty', () => {
               spyOn(component, 'selectedLoanInterestRate').and.returnValue(0);
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const irLabel = labels.find((l: any) => l.textContent.trim() === 'Interest Rate');
               expect(irLabel).toBeUndefined();
          });

          it('should render the Status label when selectedLoanStatus is set', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Status');
          });

          it('should not render the Status label when selectedLoanStatus is empty', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('');
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const statusLabel = labels.find((l: any) => l.textContent.trim() === 'Status');
               expect(statusLabel).toBeUndefined();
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
     // Data (Metadata) section â€” visibility
     // ---------------------------------------------------------------------

     describe('Data (Metadata) section â€” visibility', () => {
          it('should not render the Data section when selectedLoanId is empty', () => {
               loanStoreService.selectedLoanId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('textarea')).toBeNull();
          });

          it('should render the Data section when selectedLoanId is set', () => {
               loanStoreService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('textarea')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Data (Metadata) section â€” content
     // ---------------------------------------------------------------------

     describe('Data (Metadata) section â€” content', () => {
          beforeEach(() => {
               loanStoreService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
          });

          it('should render the Data (Metadata) label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="data"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Data (Metadata)');
          });

          it('should render the Data description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Arbitrary metadata in hex format. Limited to 256 bytes.'
               );
          });

          it('should call toggleDataHelper when the data toggle is clicked', () => {
               spyOn(component, 'toggleDataHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[toggles.length - 1] as HTMLButtonElement).click();
               expect(component.toggleDataHelper).toHaveBeenCalled();
          });

          it('should render the data textarea with placeholder', () => {
               const textarea: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea');
               expect(textarea).toBeTruthy();
               expect(textarea.placeholder).toBe('New metadata (optional)');
          });

          it('should render the app-input-icons inside the data section', () => {
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call setClearData when input-icons clear is emitted', () => {
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               component.data = 'ABCD';
               icons[0].componentInstance.clear.emit();
               expect(component.data).toBe('');
          });

          it('should not render the validation message when data is empty', () => {
               component.data = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Valid data');
               expect(fixture.nativeElement.textContent).not.toContain('Data exceeds 256 bytes limit');
          });

          it('should render the validation message when data is set and valid', () => {
               component.data = 'ABCD';
               spyOn(component, 'isDataValid').and.returnValue(true);
               spyOn(component, 'isDataInvalid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid data');
               expect(fixture.nativeElement.textContent).toContain('Bytes: 4');
          });

          it('should render the validation message when data is set and invalid', () => {
               component.data = 'A'.repeat(300);
               spyOn(component, 'isDataValid').and.returnValue(false);
               spyOn(component, 'isDataInvalid').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Data exceeds 256 bytes limit');
          });

          it('should render the Data field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const dataHelper = helpers.find((h) => h.componentInstance.title === 'Data');
               expect(dataHelper).toBeTruthy();
          });

          it('should pass dataHelperItems to the Data field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const dataHelper = helpers.find((h) => h.componentInstance.title === 'Data');
               expect(dataHelper!.componentInstance.items).toBe(component.dataHelperItems);
          });

          it('should pass showDataHelper to the Data field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const dataHelper = helpers.find((h) => h.componentInstance.title === 'Data');
               expect(dataHelper!.componentInstance.show).toBe(component.showDataHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Loan Management Flags section â€” visibility
     // ---------------------------------------------------------------------

     describe('Loan Management Flags section â€” visibility', () => {
          it('should not render the flags section when selectedLoanId is empty', () => {
               loanStoreService.selectedLoanId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Loan Management Flags');
          });

          it('should render the flags section when selectedLoanId is set', () => {
               loanStoreService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Loan Management Flags');
          });
     });

     // ---------------------------------------------------------------------
     // Loan Management Flags section â€” content
     // ---------------------------------------------------------------------

     describe('Loan Management Flags section â€” content', () => {
          beforeEach(() => {
               loanStoreService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
          });

          it('should render the flag lucide icon in the flags heading', () => {
               expect(fixture.nativeElement.querySelector('lucide-icon[name="flag"]')).toBeTruthy();
          });

          it('should render the "Select one action" hint', () => {
               expect(fixture.nativeElement.textContent).toContain('Select one action');
          });

          it('should render one flag card per loanManageFlagsConfig entry', () => {
               const cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               expect(cards.length).toBe(component.loanManageFlagsConfig.length);
          });

          it('should render a radio input for each flag', () => {
               const radios = fixture.nativeElement.querySelectorAll('input[type="radio"]');
               expect(radios.length).toBe(component.loanManageFlagsConfig.length);
          });

          it('should render the flag title for each flag', () => {
               component.loanManageFlagsConfig.forEach((f: any) => {
                    expect(fixture.nativeElement.textContent).toContain(f.title);
               });
          });

          it('should render the flag description for each flag', () => {
               component.loanManageFlagsConfig.forEach((f: any) => {
                    expect(fixture.nativeElement.textContent).toContain(f.desc);
               });
          });

          it('should call selectFlag when a flag radio changes', () => {
               spyOn(component, 'selectFlag');
               const radios = fixture.nativeElement.querySelectorAll('input[type="radio"]');
               const firstRadio: HTMLInputElement = radios[0];
               firstRadio.checked = true;
               firstRadio.dispatchEvent(new Event('change'));
               expect(component.selectFlag).toHaveBeenCalledWith(component.loanManageFlagsConfig[0].key);
          });

          it('should apply border-red-500 + bg-red-50 to the Default flag when tfLoanDefault is true', () => {
               loanStoreService.tfLoanDefault.set(true);
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               const defaultCard = Array.from(cards).find((c: any) =>
                    c.textContent.includes(component.loanManageFlagsConfig.find((f: any) => f.key === 'tfLoanDefault')?.title)
               ) as HTMLElement;
               expect(defaultCard.classList.contains('border-red-500')).toBeTrue();
               expect(defaultCard.classList.contains('bg-red-50')).toBeTrue();
          });

          it('should apply border-yellow-500 + bg-yellow-50 to the Impair flag when tfLoanImpair is true', () => {
               loanStoreService.tfLoanImpair.set(true);
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               const impairCard = Array.from(cards).find((c: any) =>
                    c.textContent.includes(component.loanManageFlagsConfig.find((f: any) => f.key === 'tfLoanImpair')?.title)
               ) as HTMLElement;
               expect(impairCard.classList.contains('border-yellow-500')).toBeTrue();
               expect(impairCard.classList.contains('bg-yellow-50')).toBeTrue();
          });

          it('should apply border-green-500 + bg-green-50 to the Unimpair flag when tfLoanUnimpair is true', () => {
               loanStoreService.tfLoanUnimpair.set(true);
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               const unimpairCard = Array.from(cards).find((c: any) =>
                    c.textContent.includes(component.loanManageFlagsConfig.find((f: any) => f.key === 'tfLoanUnimpair')?.title)
               ) as HTMLElement;
               expect(unimpairCard.classList.contains('border-green-500')).toBeTrue();
               expect(unimpairCard.classList.contains('bg-green-50')).toBeTrue();
          });

          it('should render the "Select one flag to perform the corresponding action" hint', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Select one flag to perform the corresponding action on the loan.'
               );
          });
     });

     // ---------------------------------------------------------------------
     // Default Warning
     // ---------------------------------------------------------------------

     describe('Default Warning', () => {
          it('should not render the Default Warning when tfLoanDefault is false', () => {
               loanStoreService.selectedLoanId.set('loan-1');
               loanStoreService.tfLoanDefault.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Default Warning');
          });

          it('should not render the Default Warning when selectedLoanId is empty', () => {
               loanStoreService.selectedLoanId.set('');
               loanStoreService.tfLoanDefault.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Default Warning');
          });

          it('should render the Default Warning when tfLoanDefault is true and selectedLoanId is set', () => {
               loanStoreService.selectedLoanId.set('loan-1');
               loanStoreService.tfLoanDefault.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Default Warning');
               expect(fixture.nativeElement.textContent).toContain(
                    'This action will mark the loan as'
               );
               expect(fixture.nativeElement.textContent).toContain('defaulted');
               expect(fixture.nativeElement.textContent).toContain(
                    'This is a serious action that should only be taken when the borrower has failed to make payments.'
               );
          });

          it('should render the heroExclamationTriangle icon in the Default Warning', () => {
               loanStoreService.selectedLoanId.set('loan-1');
               loanStoreService.tfLoanDefault.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });

          it('should render the red card styling for Default Warning', () => {
               loanStoreService.selectedLoanId.set('loan-1');
               loanStoreService.tfLoanDefault.set(true);
               fixture.detectChanges();
               const card = fixture.nativeElement.querySelector('.bg-red-50');
               expect(card).toBeTruthy();
               expect(card.classList.contains('border-red-200')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Impair Warning
     // ---------------------------------------------------------------------

     describe('Impair Warning', () => {
          it('should not render the Impair Warning when tfLoanImpair is false', () => {
               loanStoreService.selectedLoanId.set('loan-1');
               loanStoreService.tfLoanImpair.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Impair Warning');
          });

          it('should not render the Impair Warning when selectedLoanId is empty', () => {
               loanStoreService.selectedLoanId.set('');
               loanStoreService.tfLoanImpair.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Impair Warning');
          });

          it('should render the Impair Warning when tfLoanImpair is true and selectedLoanId is set', () => {
               loanStoreService.selectedLoanId.set('loan-1');
               loanStoreService.tfLoanImpair.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Impair Warning');
               expect(fixture.nativeElement.textContent).toContain(
                    'This action will mark the loan as'
               );
               expect(fixture.nativeElement.textContent).toContain('impaired');
               expect(fixture.nativeElement.textContent).toContain(
                    'indicating the loan may not be fully collectible.'
               );
          });

          it('should render the heroExclamationCircle icon in the Impair Warning', () => {
               loanStoreService.selectedLoanId.set('loan-1');
               loanStoreService.tfLoanImpair.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationCircle"]')).toBeTruthy();
          });

          it('should render the yellow card styling for Impair Warning', () => {
               loanStoreService.selectedLoanId.set('loan-1');
               loanStoreService.tfLoanImpair.set(true);
               fixture.detectChanges();
               const card = fixture.nativeElement.querySelector('.bg-yellow-50');
               expect(card).toBeTruthy();
               expect(card.classList.contains('border-yellow-200')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Validation Errors
     // ---------------------------------------------------------------------

     describe('Validation Errors', () => {
          it('should render the validation errors component', () => {
               expect(fixture.debugElement.query(By.directive(StubValidationErrorsComponent))).toBeTruthy();
          });

          it('should pass validationErrorMessages to the validation errors component', () => {
               (component as any).validationErrorMessages = () => ['Error 1'];
               fixture.detectChanges();
               const errors = fixture.debugElement.query(By.directive(StubValidationErrorsComponent));
               expect(errors.componentInstance.errors).toEqual(['Error 1']);
          });

          it('should pass title to the validation errors component', () => {
               const errors = fixture.debugElement.query(By.directive(StubValidationErrorsComponent));
               expect(errors.componentInstance.title).toBe('Loan modify validation issues:');
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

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
     });

     describe('selectFlag', () => {
          it('should update tfLoanDefault signal when selecting tfLoanDefault', () => {
               component.selectFlag('tfLoanDefault');
               expect(loanStoreService.setField).toHaveBeenCalledWith('tfLoanDefault', true);
          });

          it('should update tfLoanImpair signal when selecting tfLoanImpair', () => {
               component.selectFlag('tfLoanImpair');
               expect(loanStoreService.setField).toHaveBeenCalledWith('tfLoanImpair', true);
          });

          it('should update tfLoanUnimpair signal when selecting tfLoanUnimpair', () => {
               component.selectFlag('tfLoanUnimpair');
               expect(loanStoreService.setField).toHaveBeenCalledWith('tfLoanUnimpair', true);
          });

          it('should clear other flags when selecting a flag', () => {
               component.selectFlag('tfLoanDefault');
               expect(loanStoreService.setField).toHaveBeenCalledWith('tfLoanImpair', false);
               expect(loanStoreService.setField).toHaveBeenCalledWith('tfLoanUnimpair', false);
          });
     });

     describe('clearing data', () => {
          it('should clear the data property', () => {
               component.data = 'ABCD';
              component.data = '';
               expect(component.data).toBe('');
          });
     });

     describe('isDataValid / isDataInvalid', () => {
          it('should return true for isDataValid when data is within 256 bytes', () => {
               component.data = 'ABCD';
               expect(component.isDataValid()).toBeTrue();
               expect(component.isDataInvalid()).toBeFalse();
          });

          it('should return false for isDataValid when data exceeds 256 bytes', () => {
               component.data = 'A'.repeat(300);
               expect(component.isDataValid()).toBeFalse();
               expect(component.isDataInvalid()).toBeTrue();
          });

          it('should return false for both when data is empty', () => {
               component.data = '';
               expect(component.isDataValid()).toBeFalse();
               expect(component.isDataInvalid()).toBeFalse();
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

          it('should react to tfLoanDefault changes', () => {
               loanStoreService.selectedLoanId.set('loan-1');
               loanStoreService.tfLoanDefault.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Default Warning');

               loanStoreService.tfLoanDefault.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Default Warning');
          });

          it('should react to tfLoanImpair changes', () => {
               loanStoreService.selectedLoanId.set('loan-1');
               loanStoreService.tfLoanImpair.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Impair Warning');

               loanStoreService.tfLoanImpair.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Impair Warning');
          });

          it('should react to selectedLoanStatus changes', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(mockLoanItem);
               loanStoreService.selectedLoanId.set('loan-1');
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.bg-green-100')).toBeTruthy();

               spyOn(component, 'selectedLoanStatus').and.returnValue('defaulted');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.bg-red-100')).toBeTruthy();

               spyOn(component, 'selectedLoanStatus').and.returnValue('impaired');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.bg-yellow-100')).toBeTruthy();

               spyOn(component, 'selectedLoanStatus').and.returnValue('closed');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.bg-gray-100')).toBeTruthy();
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

          it('should handle very long data', () => {
               loanStoreService.selectedLoanId.set('loan-1');
               component.data = 'A'.repeat(500);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
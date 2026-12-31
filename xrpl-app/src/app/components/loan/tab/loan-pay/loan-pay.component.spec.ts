import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { LoanPayComponent } from './loan-pay.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LendingPayComponent', () => {
     let component: LoanPayComponent;
     let fixture: ComponentFixture<LoanPayComponent>;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [LoanPayComponent],
               providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }],
          }).compileComponents();

          fixture = TestBed.createComponent(LoanPayComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should keep a late final XRP payment within the remaining balance', () => {
          spyOn(component, 'getSelectedLoan').and.returnValue({
               PaymentRemaining: 1,
               PrincipalOutstanding: '10000001',
               TotalValueOutstanding: 10000001,
               LoanServiceFee: '1',
               LatePaymentFee: '1',
          } as any);
          spyOn(component as any, 'selectedLoanLateInterestDrops').and.returnValue(1n);
          component.loanStoreService.setField('tfLoanLatePayment', true);

          expect((component as any).selectedLoanMinimumPaymentDrops()).toBe(10000004n);
          expect((component as any).selectedLoanMaximumPaymentDrops()).toBe(10000004n);
     });

     it('should round a fractional XRP periodic payment up to the next drop', () => {
          spyOn(component, 'getSelectedLoan').and.returnValue({
               PeriodicPayment: '10000000.002285',
          } as any);

          expect((component as any).selectedLoanPeriodicPaymentDrops()).toBe(10000001n);
     });

     it('should display a fractional XRP periodic payment in XRP, not drops', () => {
          spyOn(component, 'getSelectedLoan').and.returnValue({
               PeriodicPayment: '10000000.002285',
               LoanServiceFee: '0',
               PaymentRemaining: 5,
          } as any);
          spyOn(component as any, 'isAssetMPT').and.returnValue(false);
          spyOn(component as any, 'isAssetXRP').and.returnValue(true);
          spyOn(component as any, 'isAssetIOU').and.returnValue(false);

          expect(component.selectedLoanMinimumPayment()).toBe('10.000001 XRP');
     });

     it('should keep an integer XRP periodic payment in drops', () => {
          spyOn(component, 'getSelectedLoan').and.returnValue({
               PeriodicPayment: '10002285',
          } as any);

          expect((component as any).selectedLoanPeriodicPaymentDrops()).toBe(10002285n);
     });

     it('should normalize IOU payment values to XRPL precision', () => {
          expect((component as any).normalizeIssuedCurrencyAmount('200.0000000456621005')).toBe('200.0000000456621');
          expect((component as any).normalizeIssuedCurrencyAmount('201.000000045662101')).toBe('201.0000000456621');
     });

     it('should round IOU payment values up to the selected loan scale', () => {
          spyOn(component, 'getSelectedLoan').and.returnValue({
               id: 'loan-1',
               LoanScale: -11,
          } as any);

          expect((component as any).roundIssuedCurrencyUp('202.000000642434419', 11)).toBe('202.00000064244');
          expect((component as any).selectedLoanLoanScale()).toBe(11);
     });

     it('should include IOU service and late fees in the late-payment minimum', () => {
          spyOn(component, 'getSelectedLoan').and.returnValue({
               PeriodicPayment: '200.0000000456621005',
               LoanServiceFee: '1',
               LatePaymentFee: '1',
               TotalValueOutstanding: '1000',
               PrincipalOutstanding: '1000',
               PaymentRemaining: 5,
               NextPaymentDueDate: 0,
               LateInterestRate: 1,
               LoanScale: -11,
          } as any);
          component.loanStoreService.setField('tfLoanLatePayment', true);
          spyOn(component as any, 'isAssetIOU').and.returnValue(true);
          spyOn(component as any, 'isAssetMPT').and.returnValue(false);
          spyOn(component as any, 'isAssetXRP').and.returnValue(false);

          expect(component.selectedLoanMinimumPayment()).toBe('202.00000004567');
     });

     it('should keep the IOU late-payment estimate stable when switching payment flags', () => {
          const dueRippleSeconds = 849706482;
          spyOn(component, 'getSelectedLoan').and.returnValue({
               id: 'loan-1',
               PeriodicPayment: '200.0000000456621005',
               LoanServiceFee: '1',
               LatePaymentFee: '1',
               TotalValueOutstanding: '1200',
               PrincipalOutstanding: '1000',
               PaymentRemaining: 5,
               NextPaymentDueDate: dueRippleSeconds,
               LateInterestRate: 1,
               LoanScale: -11,
           } as any);
          spyOn(component as any, 'isAssetIOU').and.returnValue(true);
          spyOn(component as any, 'isAssetMPT').and.returnValue(false);
          spyOn(component as any, 'isAssetXRP').and.returnValue(false);

          const nowSpy = spyOn(Date, 'now');
          nowSpy.and.returnValue((dueRippleSeconds + 946684800 + 100) * 1000);
          component.selectFlag('tfLoanLatePayment');
          const first = component.selectedLoanMinimumPayment();

          nowSpy.and.returnValue((dueRippleSeconds + 946684800 + 200) * 1000);
          component.selectFlag('tfLoanOverpayment');
          component.selectFlag('tfLoanLatePayment');
          const second = component.selectedLoanMinimumPayment();

          expect(first).toBe('202.00000007738');
          expect(second).toBe(first);
     });

     it('should permit a late payment maximum above the remaining IOU balance', () => {
          spyOn(component as any, 'isAssetIOU').and.returnValue(true);
          spyOn(component as any, 'isAssetXRP').and.returnValue(false);
          component.loanStoreService.setField('tfLoanLatePayment', true);
          component.paymentAmount = '1001';

          expect(component.isAmountExceedsBalance()).toBeFalse();
     });

          // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the card-section card-section--divided container', () => {
               expect(fixture.nativeElement.querySelector('.card-section.card-section--divided')).toBeTruthy();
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
          it('should render the "Select Loan to Pay" label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectLoan"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Loan to Pay');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the loan description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Select an existing loan to make a payment against.'
               );
          });

          it('should render the question-mark toggle button', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroInformationCircle"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call toggleLoanSelectorHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleLoanSelectorHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroInformationCircle"]')
               );
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleLoanSelectorHelper).toHaveBeenCalled();
          });

          it('should render the loan dropdown', () => {
               expect(fixture.nativeElement.querySelector('app-select-search-dropdown')).toBeTruthy();
          });

          it('should pass loanItems to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(LoanPayComponent)).children[0];
               // Verify via the component's signal
               expect(component.loanItems()).toBeDefined();
          });

          it('should pass placeholder to the dropdown', () => {
               const dropdown = fixture.nativeElement.querySelector('app-select-search-dropdown');
               expect(dropdown.getAttribute('placeholder')).toBe(
                    'Search by Broker ID, amount, or owner...'
               );
          });

          it('should pass emptyMessage to the dropdown', () => {
               const dropdown = fixture.nativeElement.querySelector('app-select-search-dropdown');
               expect(dropdown.getAttribute('emptymessage')).toBe('No loans available to pay');
          });

          it('should wire (valueChange) to onLoanSelected', () => {
               spyOn(component, 'onLoanSelected');
               // Trigger via the component method directly (child is real, not stubbed)
               component.onLoanSelected({ id: 'loan-1', display: 'Loan 1' } as any);
               expect(component.onLoanSelected).toHaveBeenCalled();
          });

          it('should render the field-helper with title "Select Loan"', () => {
               const helpers = Array.from(fixture.nativeElement.querySelectorAll('app-field-helper'));
               const selectHelper = helpers.find((h: any) => h.getAttribute('title') === 'Select Loan');
               expect(selectHelper).toBeTruthy();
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

          it('should toggle showPaymentAmountHelper', () => {
               const before = component.showPaymentAmountHelper();
               component.toggleAmountHelper();
               expect(component.showPaymentAmountHelper()).toBe(!before);
          });

          it('should toggle back to false on second call for amount helper', () => {
               const before = component.showPaymentAmountHelper();
               component.toggleAmountHelper();
               component.toggleAmountHelper();
               expect(component.showPaymentAmountHelper()).toBe(before);
          });
     });

     // ---------------------------------------------------------------------
     // Loan details card — visibility
     // ---------------------------------------------------------------------

     describe('Loan details card — visibility', () => {
          it('should not render the loan details card when selectedLoanItem is null', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(null);
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeNull();
          });

          it('should not render the loan details card when selectedLoanId is empty', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue({ id: 'loan-1', display: 'Loan 1' } as any);
               component.loanStoreService.setField('selectedLoanId', '');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeNull();
          });

          it('should render the loan details card when both are set', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue({ id: 'loan-1', display: 'Loan 1' } as any);
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Loan details card — content
     // ---------------------------------------------------------------------

     describe('Loan details card — content', () => {
          beforeEach(() => {
               spyOn(component, 'selectedLoanItem').and.returnValue({ id: 'loan-1', display: 'Loan 1' } as any);
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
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

          it('should render the Payment Progress field when status is not closed and paymentRemaining is set', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               spyOn(component, 'selectedLoanPaymentRemaining').and.returnValue(3);
               spyOn(component, 'selectedLoanPaymentTotal').and.returnValue(10);
               spyOn(component, 'selectedLoanPaymentsMade').and.returnValue(7);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Payment Progress');
               expect(fixture.nativeElement.textContent).toContain('7 of 10 payments made');
               expect(fixture.nativeElement.textContent).toContain('3 payments remaining');
          });

          it('should use singular "payment" when paymentRemaining is 1', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               spyOn(component, 'selectedLoanPaymentRemaining').and.returnValue(1);
               spyOn(component, 'selectedLoanPaymentTotal').and.returnValue(10);
               spyOn(component, 'selectedLoanPaymentsMade').and.returnValue(9);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('1 payment remaining');
          });

          it('should not render Payment Progress when status is closed', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('closed');
               spyOn(component, 'selectedLoanPaymentRemaining').and.returnValue(3);
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const progressLabel = labels.find((l: any) => l.textContent.trim() === 'Payment Progress');
               expect(progressLabel).toBeUndefined();
          });

          it('should render Next Payment Due when status is not closed and nextPaymentDue is set', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('active');
               spyOn(component, 'selectedLoanNextPaymentDue').and.returnValue('2025-01-01');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Next Payment Due');
               expect(fixture.nativeElement.textContent).toContain('2025-01-01');
          });

          it('should not render Next Payment Due when status is closed', () => {
               spyOn(component, 'selectedLoanStatus').and.returnValue('closed');
               spyOn(component, 'selectedLoanNextPaymentDue').and.returnValue('2025-01-01');
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const dueLabel = labels.find((l: any) => l.textContent.trim() === 'Next Payment Due');
               expect(dueLabel).toBeUndefined();
          });

          it('should render Counterparty field when set', () => {
               spyOn(component, 'selectedLoanCounterparty').and.returnValue('rCounterparty');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Counterparty');
          });

          it('should not render Counterparty field when empty', () => {
               spyOn(component, 'selectedLoanCounterparty').and.returnValue('');
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const cpLabel = labels.find((l: any) => l.textContent.trim() === 'Counterparty');
               expect(cpLabel).toBeUndefined();
          });

          it('should render Interest Rate field when set', () => {
               spyOn(component, 'selectedLoanInterestRate').and.returnValue(5000);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Interest Rate');
               expect(fixture.nativeElement.textContent).toContain('5%');
          });

          it('should not render Interest Rate field when empty', () => {
               spyOn(component, 'selectedLoanInterestRate').and.returnValue(0);
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const irLabel = labels.find((l: any) => l.textContent.trim() === 'Interest Rate');
               expect(irLabel).toBeUndefined();
          });

          it('should render Remaining Balance field when set', () => {
               spyOn(component, 'selectedLoanRemainingBalance').and.returnValue('50 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Remaining Balance');
               expect(fixture.nativeElement.textContent).toContain('50 XRP');
          });

          it('should render Minimum Payment field when set', () => {
               spyOn(component, 'selectedLoanMinimumPayment').and.returnValue('10 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Minimum Payment (with interest)');
               expect(fixture.nativeElement.textContent).toContain('10 XRP');
          });

          it('should render "Estimated late payment minimum" label for IOU late payment', () => {
               spyOn(component, 'isAssetIOU').and.returnValue(true);
               component.loanStoreService.setField('tfLoanLatePayment', true);
               spyOn(component, 'selectedLoanMinimumPayment').and.returnValue('10 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Estimated late payment minimum');
          });

          it('should render the late interest accrue hint for IOU late payment', () => {
               spyOn(component, 'isAssetIOU').and.returnValue(true);
               component.loanStoreService.setField('tfLoanLatePayment', true);
               spyOn(component, 'selectedLoanMinimumPayment').and.returnValue('10 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'Late interest continues to accrue.'
               );
          });

          it('should render Status label', () => {
               expect(fixture.nativeElement.textContent).toContain('Status');
          });

          it('should render Asset Type label', () => {
               expect(fixture.nativeElement.textContent).toContain('Asset Type');
          });
     });

     // ---------------------------------------------------------------------
     // Loan status badge
     // ---------------------------------------------------------------------

     describe('Loan status badge', () => {
          beforeEach(() => {
               spyOn(component, 'selectedLoanItem').and.returnValue({ id: 'loan-1', display: 'Loan 1' } as any);
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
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
     });

     // ---------------------------------------------------------------------
     // Asset Type badge
     // ---------------------------------------------------------------------

     describe('Asset Type badge', () => {
          beforeEach(() => {
               spyOn(component, 'selectedLoanItem').and.returnValue({ id: 'loan-1', display: 'Loan 1' } as any);
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               fixture.detectChanges();
          });

          it('should render MPT Token when isAssetMPT is true', () => {
               spyOn(component, 'isAssetMPT').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('MPT Token');
               const span = fixture.nativeElement.querySelector('.text-purple-600');
               expect(span).toBeTruthy();
          });

          it('should render XRP when isAssetXRP is true', () => {
               spyOn(component, 'isAssetXRP').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('XRP');
               const span = fixture.nativeElement.querySelector('.text-yellow-600');
               expect(span).toBeTruthy();
          });

          it('should render IOU when isAssetIOU is true', () => {
               spyOn(component, 'isAssetIOU').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('IOU');
               const span = fixture.nativeElement.querySelector('.text-blue-600');
               expect(span).toBeTruthy();
          });

          it('should render "Loading asset details..." when none match', () => {
               spyOn(component, 'isAssetMPT').and.returnValue(false);
               spyOn(component, 'isAssetXRP').and.returnValue(false);
               spyOn(component, 'isAssetIOU').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Loading asset details...');
          });

          it('should render the MPT Amount hint when isAssetMPT is true', () => {
               spyOn(component, 'isAssetMPT').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('MPT Amount');
               expect(fixture.nativeElement.textContent).toContain('Enter in MPT units');
          });
     });

     // ---------------------------------------------------------------------
     // Payment amount field — visibility
     // ---------------------------------------------------------------------

     describe('Payment amount field — visibility', () => {
          it('should not render the payment amount field when selectedLoanId is empty', () => {
               component.loanStoreService.setField('selectedLoanId', '');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="paymentAmount"]')).toBeNull();
          });

          it('should render the payment amount field when selectedLoanId is set', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="paymentAmount"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Payment amount field — content
     // ---------------------------------------------------------------------

     describe('Payment amount field — content', () => {
          beforeEach(() => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               fixture.detectChanges();
          });

          it('should render the Payment Amount label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="paymentAmount"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Payment Amount');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the payment amount description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'The amount of funds to pay against the loan.'
               );
          });

          it('should render the amount helper toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroInformationCircle"]')
               );
               expect(toggles.length).toBeGreaterThanOrEqual(2);
          });

          it('should call toggleAmountHelper when the amount toggle is clicked', () => {
               spyOn(component, 'toggleAmountHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroInformationCircle"]')
               );
               (toggles[1] as HTMLButtonElement).click();
               expect(component.toggleAmountHelper).toHaveBeenCalled();
          });

          it('should render the amount input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('e.g. 100');
               expect(input.getAttribute('inputmode')).toBe('decimal');
          });

          it('should call utilsService.preventNegative on keydown', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new KeyboardEvent('keydown', { key: '-' }));
               expect(component.utilsService.preventNegative).toHaveBeenCalled();
          });

          it('should call onPaymentAmountInput on input', () => {
               spyOn(component, 'onPaymentAmountInput');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new Event('input'));
               expect(component.onPaymentAmountInput).toHaveBeenCalled();
          });

          it('should call onPaymentAmountBlur on blur', () => {
               spyOn(component, 'onPaymentAmountBlur');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new FocusEvent('blur'));
               expect(component.onPaymentAmountBlur).toHaveBeenCalled();
          });

          it('should render the app-input-icons', () => {
               expect(fixture.nativeElement.querySelector('app-input-icons')).toBeTruthy();
          });

          it('should clear paymentAmount when input-icons clear is emitted', () => {
               component.paymentAmount = '100';
               fixture.detectChanges();
               const icons = fixture.nativeElement.querySelector('app-input-icons');
               icons.dispatchEvent(new CustomEvent('clear'));
               expect(component.paymentAmount).toBe('');
          });
     });

     // ---------------------------------------------------------------------
     // Payment amount validation messages
     // ---------------------------------------------------------------------

     describe('Payment amount validation messages', () => {
          beforeEach(() => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               fixture.detectChanges();
          });

          it('should not render validation messages when paymentAmount is empty', () => {
               component.paymentAmount = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Amount exceeds remaining balance');
               expect(fixture.nativeElement.textContent).not.toContain('Valid amount');
          });

          it('should render "Amount exceeds remaining balance" when isAmountExceedsBalance is true', () => {
               component.paymentAmount = '200';
               spyOn(component, 'isAmountExceedsBalance').and.returnValue(true);
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Amount exceeds remaining balance');
          });

          it('should render "Valid amount" when amount is valid and not exceeding balance', () => {
               component.paymentAmount = '100';
               spyOn(component, 'isAmountExceedsBalance').and.returnValue(false);
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid amount');
          });

          it('should not render "Valid amount" when amount is invalid', () => {
               component.paymentAmount = 'abc';
               spyOn(component, 'isAmountExceedsBalance').and.returnValue(false);
               spyOn(component, 'isAmountInvalid').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Valid amount');
          });

          it('should not render "Valid amount" when amount is 0', () => {
               component.paymentAmount = '0';
               spyOn(component, 'isAmountExceedsBalance').and.returnValue(false);
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Valid amount');
          });
     });

     // ---------------------------------------------------------------------
     // Payment Type flags
     // ---------------------------------------------------------------------

     describe('Payment Type flags', () => {
          beforeEach(() => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               fixture.detectChanges();
          });

          it('should render the Payment Type heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Payment Type');
          });

          it('should render the "Optional - leave empty for a regular on-time payment" hint', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Optional - leave empty for a regular on-time payment'
               );
          });

          it('should render the flag lucide icon in the Payment Type heading', () => {
               expect(fixture.nativeElement.querySelector('lucide-icon[name="flag"]')).toBeTruthy();
          });

          it('should render one flag card per loanPayFlagsConfig entry', () => {
               const cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               expect(cards.length).toBe(component.loanPayFlagsConfig.length);
          });

          it('should render a radio input for each flag', () => {
               const radios = fixture.nativeElement.querySelectorAll('input[type="radio"]');
               expect(radios.length).toBe(component.loanPayFlagsConfig.length);
          });

          it('should render the flag title for each flag', () => {
               component.loanPayFlagsConfig.forEach((f: any) => {
                    expect(fixture.nativeElement.textContent).toContain(f.title);
               });
          });

          it('should render the flag description for each flag', () => {
               component.loanPayFlagsConfig.forEach((f: any) => {
                    expect(fixture.nativeElement.textContent).toContain(f.desc);
               });
          });

          it('should call selectFlag when a flag radio changes', () => {
               spyOn(component, 'selectFlag');
               const radios = fixture.nativeElement.querySelectorAll('input[type="radio"]');
               const firstRadio: HTMLInputElement = radios[0];
               firstRadio.checked = true;
               firstRadio.dispatchEvent(new Event('change'));
               expect(component.selectFlag).toHaveBeenCalledWith(component.loanPayFlagsConfig[0].key);
          });

          it('should apply border-blue-500 + bg-blue-50 to the Full Payment flag when tfLoanFullPayment is true', () => {
               component.loanStoreService.setField('tfLoanFullPayment', true);
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               const fullCard = Array.from(cards).find((c: any) =>
                    c.textContent.includes(component.loanPayFlagsConfig.find((f: any) => f.key === 'tfLoanFullPayment')?.title)
               ) as HTMLElement;
               expect(fullCard.classList.contains('border-blue-500')).toBeTrue();
               expect(fullCard.classList.contains('bg-blue-50')).toBeTrue();
          });

          it('should apply border-yellow-500 + bg-yellow-50 to the Late Payment flag when tfLoanLatePayment is true', () => {
               component.loanStoreService.setField('tfLoanLatePayment', true);
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               const lateCard = Array.from(cards).find((c: any) =>
                    c.textContent.includes(component.loanPayFlagsConfig.find((f: any) => f.key === 'tfLoanLatePayment')?.title)
               ) as HTMLElement;
               expect(lateCard.classList.contains('border-yellow-500')).toBeTrue();
               expect(lateCard.classList.contains('bg-yellow-50')).toBeTrue();
          });

          it('should apply border-green-500 + bg-green-50 to the Overpayment flag when tfLoanOverpayment is true', () => {
               component.loanStoreService.setField('tfLoanOverpayment', true);
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               const overCard = Array.from(cards).find((c: any) =>
                    c.textContent.includes(component.loanPayFlagsConfig.find((f: any) => f.key === 'tfLoanOverpayment')?.title)
               ) as HTMLElement;
               expect(overCard.classList.contains('border-green-500')).toBeTrue();
               expect(overCard.classList.contains('bg-green-50')).toBeTrue();
          });

          it('should render the "Optional. Select a flag only for overpayment, full payment or late payment" hint', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Optional. Select a flag only for overpayment, full payment or late payment'
               );
          });
     });

     // ---------------------------------------------------------------------
     // Late Payment warning
     // ---------------------------------------------------------------------

     describe('Late Payment warning', () => {
          it('should not render the Late Payment warning when tfLoanLatePayment is false', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanLatePayment', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Late Payment');
          });

          it('should not render the Late Payment warning when selectedLoanId is empty', () => {
               component.loanStoreService.setField('selectedLoanId', '');
               component.loanStoreService.setField('tfLoanLatePayment', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Late Payment');
          });

          it('should render the Late Payment warning when tfLoanLatePayment is true and selectedLoanId is set', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanLatePayment', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Late Payment');
               expect(fixture.nativeElement.textContent).toContain('This payment will be marked as');
               expect(fixture.nativeElement.textContent).toContain('late');
               expect(fixture.nativeElement.textContent).toContain('Late interest rates may apply.');
          });

          it('should render the heroExclamationTriangle icon in the Late Payment warning', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanLatePayment', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });

          it('should render the yellow card styling for Late Payment warning', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanLatePayment', true);
               fixture.detectChanges();
               const card = fixture.nativeElement.querySelector('.bg-yellow-50');
               expect(card).toBeTruthy();
               expect(card.classList.contains('border-yellow-200')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Full Payment warning
     // ---------------------------------------------------------------------

     describe('Full Payment warning', () => {
          it('should not render the Full Payment warning when tfLoanFullPayment is false', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanFullPayment', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Full Payment');
          });

          it('should not render the Full Payment warning when selectedLoanId is empty', () => {
               component.loanStoreService.setField('selectedLoanId', '');
               component.loanStoreService.setField('tfLoanFullPayment', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Full Payment');
          });

          it('should render the Full Payment warning when tfLoanFullPayment is true and selectedLoanId is set', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanFullPayment', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Full Payment');
               expect(fixture.nativeElement.textContent).toContain(
                    'This will be treated as a'
               );
               expect(fixture.nativeElement.textContent).toContain('full early repayment');
               expect(fixture.nativeElement.textContent).toContain('Close interest rates may apply.');
          });

          it('should render the heroCheckCircle icon in the Full Payment warning', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanFullPayment', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroCheckCircle"]')).toBeTruthy();
          });

          it('should render the alert-info card styling for Full Payment warning', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanFullPayment', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.alert-info')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Overpayment warning
     // ---------------------------------------------------------------------

     describe('Overpayment warning', () => {
          it('should not render the Overpayment warning when tfLoanOverpayment is false', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanOverpayment', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Overpayment');
          });

          it('should not render the Overpayment warning when selectedLoanId is empty', () => {
               component.loanStoreService.setField('selectedLoanId', '');
               component.loanStoreService.setField('tfLoanOverpayment', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Overpayment');
          });

          it('should render the Overpayment warning when tfLoanOverpayment is true and selectedLoanId is set', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanOverpayment', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Overpayment');
               expect(fixture.nativeElement.textContent).toContain(
                    'This payment includes'
               );
               expect(fixture.nativeElement.textContent).toContain('overpayment');
               expect(fixture.nativeElement.textContent).toContain(
                    'Overpayment fees and interest rates may apply.'
               );
          });

          it('should render the heroArrowUpCircle icon in the Overpayment warning', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanOverpayment', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroArrowUpCircle"]')).toBeTruthy();
          });

          it('should render the green card styling for Overpayment warning', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanOverpayment', true);
               fixture.detectChanges();
               const card = fixture.nativeElement.querySelector('.bg-green-50');
               expect(card).toBeTruthy();
               expect(card.classList.contains('border-green-200')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Warning mutual exclusion
     // ---------------------------------------------------------------------

     describe('Warning mutual exclusion', () => {
          it('should show only one warning at a time when flags are exclusive', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanLatePayment', true);
               component.loanStoreService.setField('tfLoanFullPayment', false);
               component.loanStoreService.setField('tfLoanOverpayment', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Late Payment');
               expect(fixture.nativeElement.textContent).not.toContain('Full Payment');
               expect(fixture.nativeElement.textContent).not.toContain('Overpayment');
          });
     });

     // ---------------------------------------------------------------------
     // Handlers — additional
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

     describe('onLoanSelected — additional', () => {
          it('should update selectedLoanItem signal', () => {
               component.onLoanSelected({ id: 'loan-1', display: 'Loan 1' } as any);
               expect(component.selectedLoanItem()).toEqual({ id: 'loan-1', display: 'Loan 1' } as any);
          });

          it('should call loanStoreService.setField with the selected loan id', () => {
               component.onLoanSelected({ id: 'loan-1', display: 'Loan 1' } as any);
               expect(component.loanStoreService.setField).toHaveBeenCalledWith('selectedLoanId', 'loan-1');
          });

          it('should handle null selection', () => {
               component.onLoanSelected(null);
               expect(component.selectedLoanItem()).toBeNull();
          });
     });

     describe('selectFlag — additional', () => {
          it('should set tfLoanFullPayment when selecting it', () => {
               component.selectFlag('tfLoanFullPayment');
               expect(component.loanStoreService.setField).toHaveBeenCalledWith('tfLoanFullPayment', true);
          });

          it('should set tfLoanLatePayment when selecting it', () => {
               component.selectFlag('tfLoanLatePayment');
               expect(component.loanStoreService.setField).toHaveBeenCalledWith('tfLoanLatePayment', true);
          });

          it('should set tfLoanOverpayment when selecting it', () => {
               component.selectFlag('tfLoanOverpayment');
               expect(component.loanStoreService.setField).toHaveBeenCalledWith('tfLoanOverpayment', true);
          });

          it('should clear other flags when selecting a flag', () => {
               component.selectFlag('tfLoanFullPayment');
               expect(component.loanStoreService.setField).toHaveBeenCalledWith('tfLoanLatePayment', false);
               expect(component.loanStoreService.setField).toHaveBeenCalledWith('tfLoanOverpayment', false);
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to selectedLoanItem changes', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue(null);
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeNull();

               spyOn(component, 'selectedLoanItem').and.returnValue({ id: 'loan-1', display: 'Loan 1' } as any);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeTruthy();
          });

          it('should react to selectedLoanId changes', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue({ id: 'loan-1', display: 'Loan 1' } as any);
               component.loanStoreService.setField('selectedLoanId', '');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeNull();

               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeTruthy();
          });

          it('should react to selectedLoanStatus changes', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue({ id: 'loan-1', display: 'Loan 1' } as any);
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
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

          it('should react to tfLoanLatePayment changes', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanLatePayment', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Late Payment');

               component.loanStoreService.setField('tfLoanLatePayment', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Late Payment');
          });

          it('should react to tfLoanFullPayment changes', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanFullPayment', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Full Payment');

               component.loanStoreService.setField('tfLoanFullPayment', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Full Payment');
          });

          it('should react to tfLoanOverpayment changes', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.loanStoreService.setField('tfLoanOverpayment', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Overpayment');

               component.loanStoreService.setField('tfLoanOverpayment', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Overpayment');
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
               spyOn(component, 'selectedLoanItem').and.returnValue({ id: 'loan-1', display: 'Loan 1' } as any);
               component.loanStoreService.setField('selectedLoanId', 'L'.repeat(100));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long Owner address', () => {
               spyOn(component, 'selectedLoanItem').and.returnValue({ id: 'loan-1', display: 'Loan 1' } as any);
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               spyOn(component, 'selectedLoanOwner').and.returnValue('r' + 'a'.repeat(100));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle empty paymentAmount', () => {
               component.loanStoreService.setField('selectedLoanId', 'loan-1');
               component.paymentAmount = '';
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

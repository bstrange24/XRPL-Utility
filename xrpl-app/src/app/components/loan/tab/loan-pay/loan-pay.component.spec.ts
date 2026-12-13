import { ComponentFixture, TestBed } from '@angular/core/testing';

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

     it('should not misread decimal XRP periodic payments as whole XRP plus a drop', () => {
          spyOn(component, 'getSelectedLoan').and.returnValue({
               PeriodicPayment: '10.000001',
          } as any);

          expect((component as any).selectedLoanPeriodicPaymentDrops()).toBe(10000001n);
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
});

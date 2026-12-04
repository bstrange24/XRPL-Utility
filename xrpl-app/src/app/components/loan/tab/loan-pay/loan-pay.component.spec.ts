import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LoanPayComponent } from './loan-pay.component';

describe('LendingPayComponent', () => {
     let component: LoanPayComponent;
     let fixture: ComponentFixture<LoanPayComponent>;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [LoanPayComponent],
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
});

import { TestBed } from '@angular/core/testing';

import { LoanUtilService } from './loan-util.service';

describe('LoanUtilService', () => {
     let service: LoanUtilService;

     beforeEach(() => {
          TestBed.configureTestingModule({});
          service = TestBed.inject(LoanUtilService);
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     it('should show the borrower and settled status from the loan ledger fields', async () => {
          const loans = await service.getExistingLoans(
               {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'Loan',
                                   index: 'loan-id',
                                   Account: 'rLoanBrokerPseudoAccount',
                                   Borrower: 'rBorrower',
                                   LoanBrokerID: 'broker-id',
                                   PrincipalRequested: '100',
                                   PrincipalOutstanding: '0',
                                   TotalValueOutstanding: '0',
                                   PaymentRemaining: 0,
                                   Flags: 0,
                              },
                         ],
                    },
               } as any,
               'rBorrower'
          );

          expect(loans[0].Borrower).toBe('rBorrower');
          expect(loans[0].owner).toBe('rBorrower');
          expect(loans[0].status).toBe('closed');
          expect(loans[0].remainingBalance).toBe('0');
     });

     it('rejects Grace Periods shorter than 60 seconds', () => {
          expect(service.validateGracePeriod(6, 120)).toBeFalse();
     });

     it('accepts a Grace Period between 60 seconds and the Payment Interval', () => {
          expect(service.validateGracePeriod(60, 120)).toBeTrue();
          expect(service.validateGracePeriod(120, 120)).toBeTrue();
     });

     it('rejects a Grace Period longer than the Payment Interval', () => {
          expect(service.validateGracePeriod(121, 120)).toBeFalse();
     });
});

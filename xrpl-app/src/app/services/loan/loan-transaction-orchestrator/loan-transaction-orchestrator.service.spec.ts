import { TestBed } from '@angular/core/testing';

import { LoanTransactionOrchestratorService } from './loan-transaction-orchestrator.service';
import { LOAN_TX_TYPES } from '../../../components/loan/constants/loan.constants';

describe('LoanTransactionOrchestratorService', () => {
     let service: LoanTransactionOrchestratorService;

     beforeEach(() => {
          TestBed.configureTestingModule({});
          service = TestBed.inject(LoanTransactionOrchestratorService);
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     it('registers default, impair, and unimpair loan transactions', () => {
          expect(LOAN_TX_TYPES).toContain('defaultLoan');
          expect(LOAN_TX_TYPES).toContain('impairLoan');
          expect(LOAN_TX_TYPES).toContain('unimpairLoan');
     });
});

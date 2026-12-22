import { TestBed } from '@angular/core/testing';

import { LoanStoreService, LoanState } from './loan-store.service';

describe('LoanStoreService', () => {
     let service: InstanceType<typeof LoanStoreService>;

     beforeEach(() => {
          TestBed.configureTestingModule({});
          service = TestBed.inject(LoanStoreService);
     });

     afterEach(() => {
          service.resetAll();
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     // -------------------------
     // initial state
     // -------------------------

     describe('initial state', () => {
          it('should initialize with default state', () => {
               const state = service.getAll();

               expect(state.loanBrokerId).toBe('');
               expect(state.principalRequested).toBe('');
               expect(state.counterparty).toBe('');
               expect(state.counterpartySeed).toBe('');
               expect(state.data).toBe('');
               expect(state.loanOriginationFee).toBe('');
               expect(state.loanServiceFee).toBe('');
               expect(state.latePaymentFee).toBe('');
               expect(state.closePaymentFee).toBe('');
               expect(state.overpaymentFee).toBeNull();
               expect(state.interestRate).toBeNull();
               expect(state.lateInterestRate).toBeNull();
               expect(state.closeInterestRate).toBeNull();
               expect(state.overpaymentInterestRate).toBeNull();
               expect(state.paymentTotal).toBeNull();
               expect(state.paymentInterval).toBeNull();
               expect(state.gracePeriod).toBeNull();
               expect(state.tfLoanOverpayment).toBeFalse();
               expect(state.tfLoanFullPayment).toBeFalse();
               expect(state.tfLoanLatePayment).toBeFalse();
               expect(state.existingLoans).toEqual([]);
               expect(state.selectedLoanId).toBeNull();
               expect(state.loanIdSearchQuery).toBe('');
               expect(state.manuallyFetchedLoan).toBeNull();
               expect(state.tfLoanDefault).toBeFalse();
               expect(state.tfLoanImpair).toBeFalse();
               expect(state.tfLoanUnimpair).toBeFalse();
               expect(state.paymentAmount).toBe('');
               expect(state.assetType).toBe('');
               expect(state.assetScale).toBeNull();
               expect(state.vault).toBeNull();
          });
     });

     // -------------------------
     // setField
     // -------------------------

     describe('setField', () => {
          it('should set string fields', () => {
               service.setField('loanBrokerId', 'broker-1');
               service.setField('principalRequested', '1000');
               service.setField('counterparty', 'rCounterparty');

               expect(service.loanBrokerId()).toBe('broker-1');
               expect(service.principalRequested()).toBe('1000');
               expect(service.counterparty()).toBe('rCounterparty');
          });

          it('should set numeric fields', () => {
               service.setField('interestRate', 5.5);
               service.setField('paymentInterval', 3600);
               service.setField('assetScale', 2);

               expect(service.interestRate()).toBe(5.5);
               expect(service.paymentInterval()).toBe(3600);
               expect(service.assetScale()).toBe(2);
          });

          it('should set boolean fields', () => {
               service.setField('tfLoanOverpayment', true);
               service.setField('tfLoanFullPayment', true);
               service.setField('tfLoanDefault', true);

               expect(service.tfLoanOverpayment()).toBeTrue();
               expect(service.tfLoanFullPayment()).toBeTrue();
               expect(service.tfLoanDefault()).toBeTrue();
          });

          it('should set array fields', () => {
               const loans = [{ index: 'loan-1' }, { index: 'loan-2' }] as any;
               service.setField('existingLoans', loans);

               expect(service.existingLoans()).toBe(loans);
          });

          it('should set object fields', () => {
               const vault = { id: 'vault-1', owner: 'rOwner' };
               service.setField('vault', vault);

               expect(service.vault()).toBe(vault);
          });

          it('should allow setting fields to null', () => {
               service.setField('selectedLoanId', 'loan-1');
               service.setField('selectedLoanId', null);

               expect(service.selectedLoanId()).toBeNull();
          });
     });

     // -------------------------
     // resetAll
     // -------------------------

     describe('resetAll', () => {
          it('should reset all fields to initial state', () => {
               service.setField('loanBrokerId', 'broker-1');
               service.setField('principalRequested', '1000');
               service.setField('interestRate', 5.5);
               service.setField('tfLoanOverpayment', true);
               service.setField('existingLoans', [{ index: 'loan-1' }] as any);
               service.setField('selectedLoanId', 'loan-1');
               service.setField('vault', { id: 'vault-1' });

               service.resetAll();

               const state = service.getAll();
               expect(state.loanBrokerId).toBe('');
               expect(state.principalRequested).toBe('');
               expect(state.interestRate).toBeNull();
               expect(state.tfLoanOverpayment).toBeFalse();
               expect(state.existingLoans).toEqual([]);
               expect(state.selectedLoanId).toBeNull();
               expect(state.vault).toBeNull();
          });

          it('should return a fresh array reference after resetAll (structuredClone)', () => {
               service.setField('existingLoans', [{ index: 'loan-1' }] as any);
               const beforeReset = service.existingLoans();

               service.resetAll();
               const afterReset = service.existingLoans();

               expect(afterReset).toEqual([]);
               expect(afterReset).not.toBe(beforeReset);
          });

          it('should allow setting fields again after resetAll', () => {
               service.setField('principalRequested', '1000');
               service.resetAll();
               service.setField('principalRequested', '2000');

               expect(service.principalRequested()).toBe('2000');
          });
     });

     // -------------------------
     // resetFormFields
     // -------------------------

     describe('resetFormFields', () => {
          it('clears form selections without clearing the loaded loans', () => {
               const loans = [{ index: 'loan-1' }] as any;
               service.setField('existingLoans', loans);
               service.setField('selectedLoanId', 'loan-1');
               service.setField('manuallyFetchedLoan', loans[0]);
               service.setField('principalRequested', '100');

               service.resetFormFields();

               expect(service.selectedLoanId()).toBeNull();
               expect(service.manuallyFetchedLoan()).toBeNull();
               expect(service.principalRequested()).toBe('');
               expect(service.existingLoans()).toBe(loans);
          });

          it('should reset every form field listed in resetFormFields', () => {
               service.setField('loanBrokerId', 'broker-1');
               service.setField('principalRequested', '1000');
               service.setField('counterparty', 'rCounterparty');
               service.setField('counterpartySeed', 'seed');
               service.setField('data', 'data');
               service.setField('loanOriginationFee', '1');
               service.setField('loanServiceFee', '2');
               service.setField('latePaymentFee', '3');
               service.setField('closePaymentFee', '4');
               service.setField('overpaymentFee', 5);
               service.setField('interestRate', 6);
               service.setField('lateInterestRate', 7);
               service.setField('closeInterestRate', 8);
               service.setField('overpaymentInterestRate', 9);
               service.setField('paymentTotal', 10);
               service.setField('paymentInterval', 11);
               service.setField('gracePeriod', 12);
               service.setField('tfLoanOverpayment', true);
               service.setField('tfLoanFullPayment', true);
               service.setField('tfLoanLatePayment', true);
               service.setField('selectedLoanId', 'loan-1');
               service.setField('loanIdSearchQuery', 'query');
               service.setField('manuallyFetchedLoan', { index: 'loan-1' } as any);
               service.setField('tfLoanDefault', true);
               service.setField('tfLoanImpair', true);
               service.setField('tfLoanUnimpair', true);
               service.setField('paymentAmount', '50');
               service.setField('assetType', 'IOU');
               service.setField('assetScale', 2);
               service.setField('vault', { id: 'vault-1' });

               service.resetFormFields();

               const state = service.getAll();
               expect(state.loanBrokerId).toBe('');
               expect(state.principalRequested).toBe('');
               expect(state.counterparty).toBe('');
               expect(state.counterpartySeed).toBe('');
               expect(state.data).toBe('');
               expect(state.loanOriginationFee).toBe('');
               expect(state.loanServiceFee).toBe('');
               expect(state.latePaymentFee).toBe('');
               expect(state.closePaymentFee).toBe('');
               expect(state.overpaymentFee).toBeNull();
               expect(state.interestRate).toBeNull();
               expect(state.lateInterestRate).toBeNull();
               expect(state.closeInterestRate).toBeNull();
               expect(state.overpaymentInterestRate).toBeNull();
               expect(state.paymentTotal).toBeNull();
               expect(state.paymentInterval).toBeNull();
               expect(state.gracePeriod).toBeNull();
               expect(state.tfLoanOverpayment).toBeFalse();
               expect(state.tfLoanFullPayment).toBeFalse();
               expect(state.tfLoanLatePayment).toBeFalse();
               expect(state.selectedLoanId).toBeNull();
               expect(state.loanIdSearchQuery).toBe('');
               expect(state.manuallyFetchedLoan).toBeNull();
               expect(state.tfLoanDefault).toBeFalse();
               expect(state.tfLoanImpair).toBeFalse();
               expect(state.tfLoanUnimpair).toBeFalse();
               expect(state.paymentAmount).toBe('');
               expect(state.assetType).toBe('');
               expect(state.assetScale).toBeNull();
               expect(state.vault).toBeNull();
          });

          it('should preserve existingLoans (not touched by resetFormFields)', () => {
               const loans = [{ index: 'loan-1' }, { index: 'loan-2' }] as any;
               service.setField('existingLoans', loans);

               service.resetFormFields();

               expect(service.existingLoans()).toBe(loans);
          });

          it('should preserve existingLoans even when it was empty', () => {
               service.setField('existingLoans', []);
               service.resetFormFields();

               expect(service.existingLoans()).toEqual([]);
          });

          it('should be idempotent when called multiple times', () => {
               service.setField('principalRequested', '1000');
               service.resetFormFields();
               service.resetFormFields();

               expect(service.principalRequested()).toBe('');
               expect(service.selectedLoanId()).toBeNull();
          });

          it('should not clear existingLoans when resetFormFields is called after resetAll', () => {
               service.setField('existingLoans', [{ index: 'loan-1' }] as any);
               service.resetAll();
               service.setField('existingLoans', [{ index: 'loan-2' }] as any);

               service.resetFormFields();

               expect(service.existingLoans()).toEqual([{ index: 'loan-2' }] as any);
          });
     });

     // -------------------------
     // getAll snapshot integrity
     // -------------------------

     describe('getAll', () => {
          it('should return a full snapshot of the state', () => {
               service.setField('loanBrokerId', 'broker-1');
               service.setField('interestRate', 5.5);
               service.setField('selectedLoanId', 'loan-1');

               const snapshot = service.getAll();

               expect(snapshot).toEqual(
                    jasmine.objectContaining({
                         loanBrokerId: 'broker-1',
                         interestRate: 5.5,
                         selectedLoanId: 'loan-1',
                    })
               );
          });

          it('should include all LoanState keys', () => {
               const snapshot = service.getAll();
               const expectedKeys: (keyof LoanState)[] = [
                    'loanBrokerId',
                    'principalRequested',
                    'counterparty',
                    'counterpartySeed',
                    'data',
                    'loanOriginationFee',
                    'loanServiceFee',
                    'latePaymentFee',
                    'closePaymentFee',
                    'overpaymentFee',
                    'interestRate',
                    'lateInterestRate',
                    'closeInterestRate',
                    'overpaymentInterestRate',
                    'paymentTotal',
                    'paymentInterval',
                    'gracePeriod',
                    'tfLoanOverpayment',
                    'tfLoanFullPayment',
                    'tfLoanLatePayment',
                    'existingLoans',
                    'selectedLoanId',
                    'loanIdSearchQuery',
                    'manuallyFetchedLoan',
                    'tfLoanDefault',
                    'tfLoanImpair',
                    'tfLoanUnimpair',
                    'paymentAmount',
                    'assetType',
                    'assetScale',
                    'vault',
               ];

               for (const key of expectedKeys) {
                    expect(snapshot[key]).toBeDefined();
               }
          });

          it('should not include store methods in the snapshot', () => {
               const snapshot = service.getAll() as any;

               expect(snapshot.setField).toBeUndefined();
               expect(snapshot.resetAll).toBeUndefined();
               expect(snapshot.resetFormFields).toBeUndefined();
          });
     });
});

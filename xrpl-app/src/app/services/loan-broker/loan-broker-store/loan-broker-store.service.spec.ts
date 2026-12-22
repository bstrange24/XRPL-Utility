import { TestBed } from '@angular/core/testing';

import { LoanBrokerStoreService, LoanBrokerState } from './loan-broker-store.service';

describe('LoanBrokerStoreService', () => {
     let service: InstanceType<typeof LoanBrokerStoreService>;

     beforeEach(() => {
          TestBed.configureTestingModule({});
          service = TestBed.inject(LoanBrokerStoreService);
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

               expect(state.vaultId).toBe('');
               expect(state.loanBrokerId).toBe('');
               expect(state.data).toBe('');
               expect(state.managementFeeRate).toBeNull();
               expect(state.debtMaximum).toBe('');
               expect(state.coverRateMinimum).toBeNull();
               expect(state.coverRateLiquidation).toBeNull();
               expect(state.existingBrokers).toEqual([]);
               expect(state.selectedBrokerId).toBeNull();
               expect(state.brokerIdSearchQuery).toBe('');
               expect(state.manuallyFetchedBroker).toBeNull();
               expect(state.coverAction).toBe('deposit');
               expect(state.impairmentAction).toBe('impair');
          });
     });

     // -------------------------
     // setField
     // -------------------------

     describe('setField', () => {
          it('should set string fields', () => {
               service.setField('vaultId', 'vault-1');
               service.setField('loanBrokerId', 'broker-1');
               service.setField('debtMaximum', '1000000');

               expect(service.vaultId()).toBe('vault-1');
               expect(service.loanBrokerId()).toBe('broker-1');
               expect(service.debtMaximum()).toBe('1000000');
          });

          it('should set numeric fields', () => {
               service.setField('managementFeeRate', 1.5);
               service.setField('coverRateMinimum', 10);
               service.setField('coverRateLiquidation', 20);

               expect(service.managementFeeRate()).toBe(1.5);
               expect(service.coverRateMinimum()).toBe(10);
               expect(service.coverRateLiquidation()).toBe(20);
          });

          it('should set array fields', () => {
               const brokers = [{ index: 'broker-1' }, { index: 'broker-2' }] as any;
               service.setField('existingBrokers', brokers);

               expect(service.existingBrokers()).toBe(brokers);
          });

          it('should set object fields', () => {
               const broker = { index: 'broker-1' } as any;
               service.setField('manuallyFetchedBroker', broker);

               expect(service.manuallyFetchedBroker()).toBe(broker);
          });

          it('should set union-type fields', () => {
               service.setField('coverAction', 'withdraw');
               service.setField('impairmentAction', 'unimpair');

               expect(service.coverAction()).toBe('withdraw');
               expect(service.impairmentAction()).toBe('unimpair');
          });

          it('should allow setting fields to null', () => {
               service.setField('selectedBrokerId', 'broker-1');
               service.setField('selectedBrokerId', null);

               expect(service.selectedBrokerId()).toBeNull();
          });
     });

     // -------------------------
     // resetAll
     // -------------------------

     describe('resetAll', () => {
          it('should reset all fields to initial state', () => {
               service.setField('vaultId', 'vault-1');
               service.setField('loanBrokerId', 'broker-1');
               service.setField('managementFeeRate', 1.5);
               service.setField('existingBrokers', [{ index: 'broker-1' }] as any);
               service.setField('selectedBrokerId', 'broker-1');
               service.setField('coverAction', 'withdraw');
               service.setField('impairmentAction', 'unimpair');

               service.resetAll();

               const state = service.getAll();
               expect(state.vaultId).toBe('');
               expect(state.loanBrokerId).toBe('');
               expect(state.managementFeeRate).toBeNull();
               expect(state.existingBrokers).toEqual([]);
               expect(state.selectedBrokerId).toBeNull();
               expect(state.coverAction).toBe('deposit');
               expect(state.impairmentAction).toBe('impair');
          });

          it('should return a fresh array reference after resetAll (structuredClone)', () => {
               service.setField('existingBrokers', [{ index: 'broker-1' }] as any);
               const beforeReset = service.existingBrokers();

               service.resetAll();
               const afterReset = service.existingBrokers();

               expect(afterReset).toEqual([]);
               expect(afterReset).not.toBe(beforeReset);
          });

          it('should allow setting fields again after resetAll', () => {
               service.setField('vaultId', 'vault-1');
               service.resetAll();
               service.setField('vaultId', 'vault-2');

               expect(service.vaultId()).toBe('vault-2');
          });
     });

     // -------------------------
     // resetFormFields
     // -------------------------

     describe('resetFormFields', () => {
          it('clears form selections without clearing the loaded brokers', () => {
               const brokers = [{ index: 'broker-1' }] as any;
               service.setField('existingBrokers', brokers);
               service.setField('selectedBrokerId', 'broker-1');
               service.setField('manuallyFetchedBroker', brokers[0]);
               service.setField('vaultId', 'vault-1');

               service.resetFormFields();

               expect(service.selectedBrokerId()).toBeNull();
               expect(service.manuallyFetchedBroker()).toBeNull();
               expect(service.vaultId()).toBe('');
               expect(service.existingBrokers()).toBe(brokers);
          });

          it('should reset every form field listed in resetFormFields', () => {
               service.setField('vaultId', 'vault-1');
               service.setField('loanBrokerId', 'broker-1');
               service.setField('data', 'data-value');
               service.setField('managementFeeRate', 1.5);
               service.setField('debtMaximum', '1000000');
               service.setField('coverRateMinimum', 10);
               service.setField('coverRateLiquidation', 20);
               service.setField('selectedBrokerId', 'broker-1');
               service.setField('brokerIdSearchQuery', 'query');
               service.setField('manuallyFetchedBroker', { index: 'broker-1' } as any);

               service.resetFormFields();

               const state = service.getAll();
               expect(state.vaultId).toBe('');
               expect(state.loanBrokerId).toBe('');
               expect(state.data).toBe('');
               expect(state.managementFeeRate).toBeNull();
               expect(state.debtMaximum).toBe('');
               expect(state.coverRateMinimum).toBeNull();
               expect(state.coverRateLiquidation).toBeNull();
               expect(state.selectedBrokerId).toBeNull();
               expect(state.brokerIdSearchQuery).toBe('');
               expect(state.manuallyFetchedBroker).toBeNull();
          });

          it('should preserve existingBrokers (not touched by resetFormFields)', () => {
               const brokers = [{ index: 'broker-1' }, { index: 'broker-2' }] as any;
               service.setField('existingBrokers', brokers);

               service.resetFormFields();

               expect(service.existingBrokers()).toBe(brokers);
          });

          it('should preserve coverAction and impairmentAction (not in resetFormFields)', () => {
               service.setField('coverAction', 'withdraw');
               service.setField('impairmentAction', 'unimpair');

               service.resetFormFields();

               expect(service.coverAction()).toBe('withdraw');
               expect(service.impairmentAction()).toBe('unimpair');
          });

          it('should be idempotent when called multiple times', () => {
               service.setField('vaultId', 'vault-1');
               service.resetFormFields();
               service.resetFormFields();

               expect(service.vaultId()).toBe('');
               expect(service.selectedBrokerId()).toBeNull();
          });

          it('should not clear existingBrokers when resetFormFields is called after resetAll', () => {
               service.setField('existingBrokers', [{ index: 'broker-1' }] as any);
               service.resetAll();
               service.setField('existingBrokers', [{ index: 'broker-2' }] as any);

               service.resetFormFields();

               expect(service.existingBrokers()).toEqual([{ index: 'broker-2' }] as any);
          });
     });

     // -------------------------
     // getAll snapshot integrity
     // -------------------------

     describe('getAll', () => {
          it('should return a full snapshot of the state', () => {
               service.setField('vaultId', 'vault-1');
               service.setField('managementFeeRate', 1.5);
               service.setField('selectedBrokerId', 'broker-1');

               const snapshot = service.getAll();

               expect(snapshot).toEqual(
                    jasmine.objectContaining({
                         vaultId: 'vault-1',
                         managementFeeRate: 1.5,
                         selectedBrokerId: 'broker-1',
                    })
               );
          });

          it('should include all LoanBrokerState keys', () => {
               const snapshot = service.getAll();
               const expectedKeys: (keyof LoanBrokerState)[] = ['vaultId', 'loanBrokerId', 'data', 'managementFeeRate', 'debtMaximum', 'coverRateMinimum', 'coverRateLiquidation', 'existingBrokers', 'selectedBrokerId', 'brokerIdSearchQuery', 'manuallyFetchedBroker', 'coverAction', 'impairmentAction'];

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

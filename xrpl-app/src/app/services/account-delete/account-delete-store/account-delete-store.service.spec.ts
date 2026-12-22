import { TestBed } from '@angular/core/testing';
import { AccountDeleteStoreService } from './account-delete-store.service';

describe('AccountDeleteStoreService', () => {
     let store: InstanceType<typeof AccountDeleteStoreService>;

     beforeEach(() => {
          TestBed.configureTestingModule({
               providers: [AccountDeleteStoreService],
          });

          store = TestBed.inject(AccountDeleteStoreService);
     });

     describe('initial state', () => {
          it('should create the store', () => {
               expect(store).toBeTruthy();
          });

          it('should initialize every state field with its default value', () => {
               expect(store.accountInfo()).toEqual([]);
               expect(store.accountObjects()).toEqual([]);
               expect(store.serverInfo()).toEqual([]);
               expect(store.blockingObjects()).toEqual([]);
               expect(store.isAccountDelete()).toBeFalse();
               expect(store.savedTxJson()).toEqual([]);
               expect(store.savedTxResult()).toEqual([]);
               expect(store.destination()).toBe('');
          });

          it('should return the complete initial state through getAll', () => {
               expect(store.getAll()).toEqual({
                    accountInfo: [],
                    accountObjects: [],
                    serverInfo: [],
                    blockingObjects: [],
                    isAccountDelete: false,
                    savedTxJson: [],
                    savedTxResult: [],
                    destination: '',
               });
          });
     });

     describe('setField', () => {
          it('should update accountInfo', () => {
               const value = { account: 'rTestAddress' };

               store.setField('accountInfo', value);

               expect(store.accountInfo()).toEqual(value);
          });

          it('should update accountObjects', () => {
               const value = [{ LedgerEntryType: 'AccountRoot' }];

               store.setField('accountObjects', value);

               expect(store.accountObjects()).toEqual(value);
          });

          it('should update serverInfo', () => {
               const value = { complete_ledgers: '1-100' };

               store.setField('serverInfo', value);

               expect(store.serverInfo()).toEqual(value);
          });

          it('should update blockingObjects', () => {
               const value = [{ LedgerEntryType: 'Offer' }];

               store.setField('blockingObjects', value);

               expect(store.blockingObjects()).toEqual(value);
          });

          it('should update isAccountDelete', () => {
               store.setField('isAccountDelete', true);

               expect(store.isAccountDelete()).toBeTrue();

               store.setField('isAccountDelete', false);

               expect(store.isAccountDelete()).toBeFalse();
          });

          it('should update savedTxJson', () => {
               const value = [{ TransactionType: 'AccountDelete' }];

               store.setField('savedTxJson', value);

               expect(store.savedTxJson()).toEqual(value);
          });

          it('should update savedTxResult', () => {
               const value = [{ engine_result: 'tesSUCCESS' }];

               store.setField('savedTxResult', value);

               expect(store.savedTxResult()).toEqual(value);
          });

          it('should update destination', () => {
               store.setField('destination', 'rDestinationAddress');

               expect(store.destination()).toBe('rDestinationAddress');
          });

          it('should replace an existing field value', () => {
               store.setField('destination', 'rFirstAddress');
               store.setField('destination', 'rSecondAddress');

               expect(store.destination()).toBe('rSecondAddress');
          });

          it('should preserve unrelated state fields when updating a field', () => {
               store.setField('destination', 'rTestAddress');
               store.setField('isAccountDelete', true);

               store.setField('serverInfo', { complete_ledgers: '1-100' });

               expect(store.destination()).toBe('rTestAddress');
               expect(store.isAccountDelete()).toBeTrue();
               expect(store.serverInfo()).toEqual({
                    complete_ledgers: '1-100',
               });
          });
     });

     describe('updateField', () => {
          it('should update a string using the current value', () => {
               store.setField('destination', 'rA');

               store.updateField('destination', current => current + 'B');

               expect(store.destination()).toBe('rAB');
          });

          it('should update an array immutably', () => {
               store.setField('savedTxJson', [1, 2, 3]);

               store.updateField('savedTxJson', current => [...current, 4]);

               expect(store.savedTxJson()).toEqual([1, 2, 3, 4]);
          });

          it('should update an object using the current value', () => {
               store.setField('accountInfo', { account: 'rA', balance: 100 });

               store.updateField('accountInfo', current => ({
                    ...current,
                    balance: 200,
               }));

               expect(store.accountInfo()).toEqual({
                    account: 'rA',
                    balance: 200,
               });
          });

          it('should allow an updater to replace a value', () => {
               store.setField('destination', 'rOldAddress');

               store.updateField('destination', () => 'rNewAddress');

               expect(store.destination()).toBe('rNewAddress');
          });

          it('should allow an updater to return an empty array', () => {
               store.setField('blockingObjects', [{ id: 1 }]);

               store.updateField('blockingObjects', () => []);

               expect(store.blockingObjects()).toEqual([]);
          });

          it('should preserve unrelated fields', () => {
               store.setField('destination', 'rTestAddress');
               store.setField('isAccountDelete', true);

               store.updateField('destination', current => current + 'Updated');

               expect(store.destination()).toBe('rTestAddressUpdated');
               expect(store.isAccountDelete()).toBeTrue();
          });

          it('should invoke the updater with the current field value', () => {
               store.setField('destination', 'rCurrentAddress');

               const updater = jasmine.createSpy('updater').and.callFake((current: string) => `${current}Updated`);

               store.updateField('destination', updater);

               expect(updater).toHaveBeenCalledOnceWith('rCurrentAddress');
               expect(store.destination()).toBe('rCurrentAddressUpdated');
          });
     });

     describe('resetAll', () => {
          it('should reset every state field to its initial value', () => {
               store.setField('accountInfo', { account: 'rTest' });
               store.setField('accountObjects', [{ id: 1 }]);
               store.setField('serverInfo', { complete_ledgers: '1-100' });
               store.setField('blockingObjects', [{ id: 2 }]);
               store.setField('isAccountDelete', true);
               store.setField('savedTxJson', [{ TransactionType: 'AccountDelete' }]);
               store.setField('savedTxResult', [{ engine_result: 'tesSUCCESS' }]);
               store.setField('destination', 'rDestination');

               store.resetAll();

               expect(store.accountInfo()).toEqual([]);
               expect(store.accountObjects()).toEqual([]);
               expect(store.serverInfo()).toEqual([]);
               expect(store.blockingObjects()).toEqual([]);
               expect(store.isAccountDelete()).toBeFalse();
               expect(store.savedTxJson()).toEqual([]);
               expect(store.savedTxResult()).toEqual([]);
               expect(store.destination()).toBe('');
          });

          it('should reset fields after multiple updates', () => {
               store.setField('destination', 'rFirst');
               store.setField('destination', 'rSecond');
               store.setField('isAccountDelete', true);

               store.resetAll();

               expect(store.destination()).toBe('');
               expect(store.isAccountDelete()).toBeFalse();
          });

          it('should allow state updates after resetting', () => {
               store.setField('destination', 'rBeforeReset');

               store.resetAll();
               store.setField('destination', 'rAfterReset');

               expect(store.destination()).toBe('rAfterReset');
          });
     });

     describe('resetFields', () => {
          it('should reset blockingObjects', () => {
               store.setField('blockingObjects', [{ id: 1 }, { id: 2 }]);

               store.resetFields();

               expect(store.blockingObjects()).toEqual([]);
          });

          it('should preserve destination', () => {
               store.setField('destination', 'rTestAddress');

               store.resetFields();

               expect(store.destination()).toBe('rTestAddress');
          });

          it('should preserve accountInfo', () => {
               const value = { account: 'rTestAddress' };
               store.setField('accountInfo', value);

               store.resetFields();

               expect(store.accountInfo()).toEqual(value);
          });

          it('should preserve accountObjects', () => {
               const value = [{ id: 1 }];
               store.setField('accountObjects', value);

               store.resetFields();

               expect(store.accountObjects()).toEqual(value);
          });

          it('should preserve serverInfo', () => {
               const value = { complete_ledgers: '1-100' };
               store.setField('serverInfo', value);

               store.resetFields();

               expect(store.serverInfo()).toEqual(value);
          });

          it('should preserve isAccountDelete', () => {
               store.setField('isAccountDelete', true);

               store.resetFields();

               expect(store.isAccountDelete()).toBeTrue();
          });

          it('should preserve saved transaction data', () => {
               store.setField('savedTxJson', [{ TransactionType: 'AccountDelete' }]);
               store.setField('savedTxResult', [{ engine_result: 'tesSUCCESS' }]);

               store.resetFields();

               expect(store.savedTxJson()).toEqual([{ TransactionType: 'AccountDelete' }]);
               expect(store.savedTxResult()).toEqual([{ engine_result: 'tesSUCCESS' }]);
          });

          it('should remain safe when blockingObjects is already empty', () => {
               expect(() => store.resetFields()).not.toThrow();

               expect(store.blockingObjects()).toEqual([]);
          });
     });

     describe('getAll', () => {
          it('should return all state signal values', () => {
               const accountInfo = { account: 'rAccount' };
               const accountObjects = [{ id: 1 }];
               const serverInfo = { complete_ledgers: '1-100' };
               const blockingObjects = [{ id: 2 }];
               const savedTxJson = [{ TransactionType: 'AccountDelete' }];
               const savedTxResult = [{ engine_result: 'tesSUCCESS' }];

               store.setField('accountInfo', accountInfo);
               store.setField('accountObjects', accountObjects);
               store.setField('serverInfo', serverInfo);
               store.setField('blockingObjects', blockingObjects);
               store.setField('isAccountDelete', true);
               store.setField('savedTxJson', savedTxJson);
               store.setField('savedTxResult', savedTxResult);
               store.setField('destination', 'rDestination');

               const snapshot = store.getAll();

               expect(snapshot).toEqual({
                    accountInfo,
                    accountObjects,
                    serverInfo,
                    blockingObjects,
                    isAccountDelete: true,
                    savedTxJson,
                    savedTxResult,
                    destination: 'rDestination',
               });
          });

          it('should return the current values after state changes', () => {
               store.setField('destination', 'rFirst');

               const firstSnapshot = store.getAll();

               store.setField('destination', 'rSecond');

               const secondSnapshot = store.getAll();

               expect(firstSnapshot.destination).toBe('rFirst');
               expect(secondSnapshot.destination).toBe('rSecond');
          });

          it('should return a new snapshot object on each call', () => {
               const firstSnapshot = store.getAll();
               const secondSnapshot = store.getAll();

               expect(firstSnapshot).not.toBe(secondSnapshot);
               expect(firstSnapshot).toEqual(secondSnapshot);
          });

          it('should not include store methods in the snapshot', () => {
               const snapshot = store.getAll();

               expect(snapshot).not.toEqual(
                    jasmine.objectContaining({
                         setField: jasmine.any(Function),
                         updateField: jasmine.any(Function),
                         resetAll: jasmine.any(Function),
                         resetFields: jasmine.any(Function),
                         getAll: jasmine.any(Function),
                    })
               );
          });

          it('should return an object without throwing', () => {
               expect(() => store.getAll()).not.toThrow();

               expect(typeof store.getAll()).toBe('object');
               expect(store.getAll()).not.toBeNull();
          });

          it('should reflect reset state in the snapshot', () => {
               store.setField('destination', 'rBeforeReset');
               store.setField('isAccountDelete', true);

               store.resetAll();

               expect(store.getAll()).toEqual({
                    accountInfo: [],
                    accountObjects: [],
                    serverInfo: [],
                    blockingObjects: [],
                    isAccountDelete: false,
                    savedTxJson: [],
                    savedTxResult: [],
                    destination: '',
               });
          });
     });
});

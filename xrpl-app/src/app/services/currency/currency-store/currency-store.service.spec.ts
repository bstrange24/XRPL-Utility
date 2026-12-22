import { TestBed } from '@angular/core/testing';
import { CurrencyStoreService } from './currency-store.service';

describe('CurrencyStoreService (signalStore)', () => {
     let store: InstanceType<typeof CurrencyStoreService>;

     const CURRENCY_KEY = 'xrplUtility.selectedCurrency';
     const ISSUER_KEY = 'xrplUtility.selectedIssuer';

     beforeEach(() => {
          localStorage.clear();
          TestBed.configureTestingModule({});
          store = TestBed.inject(CurrencyStoreService);
     });

     afterEach(() => {
          store.reset();
          localStorage.clear();
     });

     // -------------------------
     // initial state
     // -------------------------

     it('should initialize with empty persisted values when localStorage is empty', () => {
          const state = store.getAll();

          expect(state.currencyCode).toBe('');
          expect(state.currencyIssuer).toBe('');
          expect(state.currency).toBe('');
          expect(state.issuer).toBe('');
          expect(state.amount).toBeNull();
          expect(state.balance).toBe('0');
          expect(state.isIssuer).toBeFalse();
          expect(state.destination).toBe('');
     });

     it('should initialize from persisted localStorage values', () => {
          localStorage.setItem(CURRENCY_KEY, 'USD');
          localStorage.setItem(ISSUER_KEY, 'rPersistedIssuer');

          // Re-create the store so it picks up the persisted values
          TestBed.resetTestingModule();
          TestBed.configureTestingModule({});
          const hydratedStore = TestBed.inject(CurrencyStoreService);
          const state = hydratedStore.getAll();

          expect(state.currencyCode).toBe('USD');
          expect(state.currency).toBe('USD');
          expect(state.currencyIssuer).toBe('rPersistedIssuer');
          expect(state.issuer).toBe('rPersistedIssuer');

          hydratedStore.reset();
     });

     // -------------------------
     // setCurrency
     // -------------------------

     it('should set currency from primitive value', () => {
          store.setCurrency('USD');
          const state = store.getAll();

          expect(state.currency).toBe('USD');
          expect(state.currencyCode).toBe('USD');
     });

     it('should set currency from object value', () => {
          store.setCurrency({ value: 'EUR' });
          const state = store.getAll();

          expect(state.currency).toBe('EUR');
          expect(state.currencyCode).toBe('EUR');
     });

     it('should persist currency to localStorage', () => {
          store.setCurrency('USD');
          expect(localStorage.getItem(CURRENCY_KEY)).toBe('USD');
     });

     it('should remove currency from localStorage when cleared', () => {
          store.setCurrency('USD');
          expect(localStorage.getItem(CURRENCY_KEY)).toBe('USD');

          store.setCurrency('');
          expect(localStorage.getItem(CURRENCY_KEY)).toBeNull();
     });

     it('should handle null item in setCurrency', () => {
          store.setCurrency(null);
          const state = store.getAll();

          expect(state.currency).toBeUndefined();
          expect(state.currencyCode).toBeUndefined();
          expect(localStorage.getItem(CURRENCY_KEY)).toBeNull();
     });

     // -------------------------
     // setIssuer
     // -------------------------

     it('should set issuer from primitive value', () => {
          store.setIssuer('issuer-1');
          const state = store.getAll();

          expect(state.issuer).toBe('issuer-1');
          expect(state.currencyIssuer).toBe('issuer-1');
     });

     it('should set issuer from object value', () => {
          store.setIssuer({ value: 'issuer-2' });
          const state = store.getAll();

          expect(state.issuer).toBe('issuer-2');
          expect(state.currencyIssuer).toBe('issuer-2');
     });

     it('should persist issuer to localStorage', () => {
          store.setIssuer('rPersistedIssuer');
          expect(localStorage.getItem(ISSUER_KEY)).toBe('rPersistedIssuer');
     });

     it('should remove issuer from localStorage when cleared', () => {
          store.setIssuer('rPersistedIssuer');
          store.setIssuer('');
          expect(localStorage.getItem(ISSUER_KEY)).toBeNull();
     });

     it('should persist the currency and issuer pair independently', () => {
          store.setCurrency('USD');
          store.setIssuer('rPersistedIssuer');

          expect(localStorage.getItem(CURRENCY_KEY)).toBe('USD');
          expect(localStorage.getItem(ISSUER_KEY)).toBe('rPersistedIssuer');
     });

     // -------------------------
     // setAmount
     // -------------------------

     it('should set amount correctly', () => {
          store.setAmount(150);
          expect(store.getAll().amount).toBe(150);
     });

     it('should allow setting amount to null', () => {
          store.setAmount(150);
          store.setAmount(null);
          expect(store.getAll().amount).toBeNull();
     });

     // -------------------------
     // setField (generic)
     // -------------------------

     it('should set arbitrary field using setField', () => {
          store.setField('destination', 'rXYZ');
          expect(store.getAll().destination).toBe('rXYZ');
     });

     it('should set boolean field using setField', () => {
          store.setField('isIssuer', true);
          expect(store.getAll().isIssuer).toBeTrue();
     });

     it('should set balance field using setField', () => {
          store.setField('balance', '5000');
          expect(store.getAll().balance).toBe('5000');
     });

     // -------------------------
     // updateField (functional update)
     // -------------------------

     it('should update field using updater function', () => {
          store.setField('amount', 10);
          store.updateField('amount', (current: number | null) => (current ?? 0) + 5);
          expect(store.getAll().amount).toBe(15);
     });

     it('should update string field correctly', () => {
          store.setField('currency', 'USD');
          store.updateField('currency', (current: string) => current + '-X');
          expect(store.getAll().currency).toBe('USD-X');
     });

     it('should not break when updater returns same value', () => {
          store.setField('amount', 10);
          store.updateField('amount', (current: number | null) => current);
          expect(store.getAll().amount).toBe(10);
     });

     it('should handle null current value in updater', () => {
          store.setField('amount', null);
          store.updateField('amount', (current: number | null) => (current ?? 0) + 7);
          expect(store.getAll().amount).toBe(7);
     });

     // -------------------------
     // reset
     // -------------------------

     it('should reset entire store to initial state', () => {
          store.setCurrency('USD');
          store.setIssuer('issuer');
          store.setAmount(999);
          store.setField('destination', 'abc');

          store.reset();
          const state = store.getAll();

          expect(state.currencyCode).toBe('');
          expect(state.currencyIssuer).toBe('');
          expect(state.currency).toBe('');
          expect(state.issuer).toBe('');
          expect(state.amount).toBeNull();
          expect(state.destination).toBe('');
          expect(state.balance).toBe('0');
     });

     it('should restore persisted values on reset when localStorage was populated at init', () => {
          localStorage.setItem(CURRENCY_KEY, 'USD');
          localStorage.setItem(ISSUER_KEY, 'rPersistedIssuer');

          TestBed.resetTestingModule();
          TestBed.configureTestingModule({});
          const hydratedStore = TestBed.inject(CurrencyStoreService);

          hydratedStore.setCurrency('EUR');
          hydratedStore.setIssuer('rOther');

          hydratedStore.reset();
          const state = hydratedStore.getAll();

          // reset() restores the initialState captured at store creation,
          // which includes the values read from localStorage at that time
          expect(state.currencyCode).toBe('USD');
          expect(state.currencyIssuer).toBe('rPersistedIssuer');
     });

     // -------------------------
     // resetOptions
     // -------------------------

     it('should reset only currency option fields', () => {
          store.setCurrency('USD');
          store.setIssuer('issuer-1');
          store.setField('lastCurrency', 'OLD');
          store.setField('lastIssuer', 'OLD_ISSUER');
          store.setField('newCurrency', 'NEW');
          store.setField('newIssuer', 'NEW_ISSUER');
          store.setField('issuerToRemove', 'rRemove');
          store.setField('userAddedissuerFields', 'field');
          store.setField('balance', '1000');
          store.setField('amount', 42);
          store.setField('isIssuer', true);
          store.setField('destination', 'rDest');

          store.resetOptions();
          const state = store.getAll();

          expect(state.currencyCode).toBe('XRP');
          expect(state.currencyIssuer).toBe('');
          expect(state.lastCurrency).toBe('');
          expect(state.lastIssuer).toBe('');
          expect(state.userAddedissuerFields).toBe('');
          expect(state.newCurrency).toBe('');
          expect(state.newIssuer).toBe('');
          expect(state.issuerToRemove).toBe('');
          expect(state.currency).toBe('');
          expect(state.issuer).toBe('');
     });

     it('should leave non-option fields untouched in resetOptions', () => {
          store.setField('balance', '1000');
          store.setField('amount', 42);
          store.setField('isIssuer', true);
          store.setField('destination', 'rDest');

          store.resetOptions();
          const state = store.getAll();

          expect(state.balance).toBe('1000');
          expect(state.amount).toBe(42);
          expect(state.isIssuer).toBeTrue();
          expect(state.destination).toBe('rDest');
     });

     // -------------------------
     // getAll snapshot integrity
     // -------------------------

     it('should return full state snapshot', () => {
          store.setCurrency('USD');
          store.setIssuer('issuer');
          store.setAmount(42);

          const snapshot = store.getAll();

          expect(snapshot).toEqual(
               jasmine.objectContaining({
                    currency: 'USD',
                    issuer: 'issuer',
                    amount: 42,
               })
          );
     });

     it('should not include store methods in getAll snapshot', () => {
          const snapshot = store.getAll() as any;

          expect(snapshot.setCurrency).toBeUndefined();
          expect(snapshot.setIssuer).toBeUndefined();
          expect(snapshot.reset).toBeUndefined();
     });

     // -------------------------
     // localStorage unavailable safety
     // -------------------------

     it('should not throw when localStorage is undefined during persist', () => {
          const original = window.localStorage;
          Object.defineProperty(window, 'localStorage', {
               value: undefined,
               configurable: true,
               writable: true,
          });

          expect(() => store.setCurrency('USD')).not.toThrow();
          expect(() => store.setIssuer('rIssuer')).not.toThrow();

          Object.defineProperty(window, 'localStorage', {
               value: original,
               configurable: true,
               writable: true,
          });
     });
});

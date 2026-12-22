import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { CurrencyState } from '../constants/currency.types';

const SELECTED_CURRENCY_KEY = 'xrplUtility.selectedCurrency';
const SELECTED_ISSUER_KEY = 'xrplUtility.selectedIssuer';

function persistSelectedCurrency(currency: string): void {
     if (typeof localStorage === 'undefined') return;
     if (currency) localStorage.setItem(SELECTED_CURRENCY_KEY, currency);
     else localStorage.removeItem(SELECTED_CURRENCY_KEY);
}

function persistSelectedIssuer(issuer: string): void {
     if (typeof localStorage === 'undefined') return;
     if (issuer) localStorage.setItem(SELECTED_ISSUER_KEY, issuer);
     else localStorage.removeItem(SELECTED_ISSUER_KEY);
}

const savedCurrency = typeof localStorage === 'undefined' ? '' : localStorage.getItem(SELECTED_CURRENCY_KEY) || '';
const savedIssuer = typeof localStorage === 'undefined' ? '' : localStorage.getItem(SELECTED_ISSUER_KEY) || '';

const initialState: CurrencyState = {
     currencyCode: savedCurrency,
     currencyIssuer: savedIssuer,
     lastCurrency: '',
     lastIssuer: '',
     userAddedissuerFields: '',
     newCurrency: '',
     newIssuer: '',
     issuerToRemove: '',
     currency: savedCurrency,
     issuer: savedIssuer,
     amount: null,
     balance: '0', // Initialize with '0' not empty string
     isIssuer: false,
     destination: '',
};

export const CurrencyStoreService = signalStore(
     { providedIn: 'root' },

     withState(initialState),

     withMethods(store => ({
          setCurrency(item: any) {
               const value = item?.value ?? item;
               persistSelectedCurrency(value || '');
               patchState(store, {
                    currency: value,
                    currencyCode: value,
               });
          },

          setIssuer(item: any) {
               const value = item?.value ?? item;
               persistSelectedIssuer(value || '');
               patchState(store, {
                    issuer: value,
                    currencyIssuer: value,
               });
          },

          setAmount(amount: number | null) {
               patchState(store, { amount });
          },

          // Generic
          setField<K extends keyof CurrencyState>(field: K, value: CurrencyState[K]) {
               patchState(store, { [field]: value });
          },

          updateField<K extends keyof CurrencyState>(field: K, updater: (current: CurrencyState[K]) => CurrencyState[K]) {
               patchState(store, state => ({
                    [field]: updater(state[field]),
               }));
          },

          reset() {
               patchState(store, initialState);
          },

          /** Snapshot */
          getAll(): CurrencyState {
               const snapshot: any = {};
               for (const [key, value] of Object.entries(store)) {
                    if (typeof value === 'function') {
                         try {
                              snapshot[key] = value();
                         } catch {
                              // ignore non-signal functions (methods)
                         }
                    }
               }
               return snapshot as CurrencyState;
          },

          resetOptions() {
               patchState(store, {
                    currencyCode: 'XRP',
                    currencyIssuer: '',
                    lastCurrency: '',
                    lastIssuer: '',
                    userAddedissuerFields: '',
                    newCurrency: '',
                    newIssuer: '',
                    issuerToRemove: '',
                    currency: '',
                    issuer: '',
               });
          },
     }))
);

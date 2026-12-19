import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';

export interface CheckState {
     checkIdField: string;
     destination: string;
     totalCheckAmount: string;
     amount: string;
     checkCreator: string;
     checkIdSearchQuery: string;
     outstandingChecks: string;
     mptIssuanceIdField: string;
     checkExpirationDate: string;
     enableExpirationDate: boolean;
     outstandingChecksCollapsed: boolean;
     deliverMinAmount: string;
     useDeliverMin: boolean;
     isCheckOwner: boolean;
     isCollapsed: boolean;
     isCheckBlocked: boolean;
     cancellableChecks: any[];
     cashableChecks: any[];
     existingChecks: any[];
     existingIOUs: any[];
}

const initialState: CheckState = {
     checkIdField: '',
     destination: '',
     amount: '',
     totalCheckAmount: '',
     checkCreator: '',
     checkIdSearchQuery: '',
     outstandingChecks: '',
     mptIssuanceIdField: '',
     checkExpirationDate: '',
     enableExpirationDate: false,
     outstandingChecksCollapsed: false,
     deliverMinAmount: '',
     useDeliverMin: false,
     isCheckOwner: false,
     isCollapsed: false,
     isCheckBlocked: false,
     cancellableChecks: [],
     cashableChecks: [],
     existingChecks: [],
     existingIOUs: [],
};

export const ChecksStoreService = signalStore(
     { providedIn: 'root' },

     withState(initialState),

     withMethods(store => ({
          /** Generic setter */
          setField<K extends keyof CheckState>(field: K, value: CheckState[K]) {
               patchState(store, { [field]: value });
          },

          setCheckExpirationDate(value: string) {
               patchState(store, { checkExpirationDate: value });
          },

          setEnableCheckExpirationDate(enabled: boolean) {
               this.setField('enableExpirationDate', enabled);
          },

          /** Generic updater */
          updateField<K extends keyof CheckState>(field: K, updater: (current: CheckState[K]) => CheckState[K]) {
               patchState(store, state => ({
                    [field]: updater(state[field]),
               }));
          },

          /** Reset entire store */
          resetAll() {
               patchState(store, structuredClone(initialState));
          },

          /** Clear expiration */
          clearOptionalExpirationDate() {
               patchState(store, { checkExpirationDate: '' });
          },

          /** Reset dropdown-related fields */
          resetChannelIdSelection() {
               patchState(store, {
                    checkIdField: '',
                    mptIssuanceIdField: '',
                    amount: '',
                    totalCheckAmount: '',
               });
          },

          /** Reset check form fields */
          resetCheckFields() {
               patchState(store, {
                    checkIdField: '',
                    checkExpirationDate: '',
                    enableExpirationDate: false,
                    destination: '',
                    checkIdSearchQuery: '',
                    outstandingChecks: '',
                    mptIssuanceIdField: '',
                    amount: '',
                    totalCheckAmount: '',
                    deliverMinAmount: '',
                    useDeliverMin: false,
                    isCheckOwner: false,
                    isCollapsed: false,
               });
          },

          clearSelectedCheck() {
               patchState(store, {
                    checkIdField: '',
                    checkCreator: '',
                    amount: '',
                    totalCheckAmount: '',
                    checkIdSearchQuery: '',
                    useDeliverMin: false,
                    deliverMinAmount: '',
               });
          },

          /** Snapshot */
          getAll(): CheckState {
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
               return snapshot as CheckState;
          },
     }))
);

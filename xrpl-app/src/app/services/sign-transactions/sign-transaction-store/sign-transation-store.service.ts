import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { ButtonLoadingState } from '../../../components/sign-transactions/constants/sign-transaction.types';

export interface SignTransactionState {
     accountInfo: any;
     selectedTransaction: string;
     jsonEditorError: string;
     account: any;
     txJson: string;
     outputField: string;
     isAppSigned: boolean;
     editedTxJson: any;
     multiSignedTxBlob: string;
     availableSigners: any[];
     requiredQuorum: number;
     selectedQuorum: number;
     flagResults: string;
     buttonLoading: ButtonLoadingState;
     pendingSignedBlob: string;
}

const initialState: SignTransactionState = {
     accountInfo: null,
     selectedTransaction: '',
     jsonEditorError: '',
     account: '',
     txJson: '',
     outputField: '',
     isAppSigned: false,
     editedTxJson: '',
     multiSignedTxBlob: '',
     availableSigners: [],
     requiredQuorum: 0,
     selectedQuorum: 0,
     flagResults: '',
     pendingSignedBlob: '',
     buttonLoading: {
          getJson: false,
          signed: false,
          submit: false,
          multiSign: false,
          regularKeySign: false,
     },
};

export const SignTransationStoreService = signalStore(
     { providedIn: 'root' },

     withState(initialState),

     withMethods(store => ({
          /** Generic setter */
          setField<K extends keyof SignTransactionState>(field: K, value: SignTransactionState[K]) {
               patchState(store, { [field]: value });
          },

          /** Update transaction JSON and invalidate anything signed from the previous JSON */
          setTxJson(value: string) {
               patchState(store, {
                    txJson: value,
                    outputField: '',
                    isAppSigned: false,
               });
          },

          setSignedOutput(value: string) {
               patchState(store, {
                    outputField: value,
                    isAppSigned: true,
               });
          },

          /** Generic updater */
          updateField<K extends keyof SignTransactionState>(field: K, updater: (current: SignTransactionState[K]) => SignTransactionState[K]) {
               patchState(store, state => ({
                    [field]: updater(state[field]),
               }));
          },

          /** Reset entire store */
          resetAll() {
               patchState(store, structuredClone(initialState));
          },

          /** Reset credential form fields */
          resetCredentailFields() {
               patchState(store, {
                    jsonEditorError: '',
                    account: '',
                    txJson: '',
                    outputField: '',
                    pendingSignedBlob: '',
                    editedTxJson: '',
                    multiSignedTxBlob: '',
                    availableSigners: [],
                    requiredQuorum: 0,
                    selectedQuorum: 0,
                    flagResults: '',
                    buttonLoading: {
                         getJson: false,
                         signed: false,
                         submit: false,
                         multiSign: false,
                         regularKeySign: false,
                    },
               });
          },

          setAppSigned(value: boolean) {
               patchState(store, { isAppSigned: value });
          },

          setPendingSignedBlob(value: string) {
               patchState(store, { pendingSignedBlob: value.trim() });
          },

          takePendingSignedBlob(): string {
               const value = store.pendingSignedBlob();
               patchState(store, { pendingSignedBlob: '' });
               return value;
          },

          /** Snapshot */
          getAll(): SignTransactionState {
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
               return snapshot as SignTransactionState;
          },
     }))
);

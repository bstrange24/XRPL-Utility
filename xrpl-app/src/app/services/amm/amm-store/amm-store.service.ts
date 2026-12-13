import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';

export interface AmmState {
     assetPool1Balance: string;
     assetPool2Balance: string;
     lpTokenBalance: string;
     lpTokenTotal: string;
     ammAccount: string;
     ammPoolCount: number;
     authorizedAccounts: string[];
     bidMaximum: string;
     bidMinimum: string;
     setMaximumLowestBid: number;
     auctionSlotPrice: string;
     currentTimeInterval: string;
     currentAuctionSlot: string;
     ammResponse: any;
     ammParticipation: any;
     ammInfoWalletAddress: string;
     weWantCurrency: string;
     weSpendCurrency: string;
     availableCurrencies: string[];
     weWantIssuer: string;
     weSpendIssuer: string;
     weWantAmount: string;
     weSpendAmount: string;
     holderField: string;
     insufficientLiquidityWarning: boolean;
     lpTokenBalanceField: string;
     tradingFeeField: string;
     withdrawlLpTokenFromPoolField: string;
     destination: string;
     amount: string;
     ammIdSearchQuery: string;
     transferFee: number;
     expiration: string;
     issuerAddress: string;
     isCollapsed: boolean;
     isLiquidityProvider: boolean;
     ammAction: 'deposit' | 'withdraw';
}

const initialState: AmmState = {
     assetPool1Balance: '',
     assetPool2Balance: '',
     lpTokenBalance: '',
     lpTokenTotal: '',
     auctionSlotPrice: '',
     currentTimeInterval: '',
     currentAuctionSlot: '',
     ammAccount: '',
     ammPoolCount: 0,
     ammResponse: null,
     ammParticipation: null,
     ammInfoWalletAddress: '',
     weWantCurrency: '',
     weSpendCurrency: 'XRP',
     availableCurrencies: [],
     weWantIssuer: '',
     weSpendIssuer: '',
     weWantAmount: '',
     weSpendAmount: '',
     holderField: '',
     insufficientLiquidityWarning: false,
     bidMaximum: '',
     bidMinimum: '',
     setMaximumLowestBid: 0,
     authorizedAccounts: [],
     lpTokenBalanceField: '0',
     tradingFeeField: '',
     withdrawlLpTokenFromPoolField: '',
     destination: '',
     amount: '',
     ammIdSearchQuery: '',
     transferFee: 0,
     issuerAddress: '',
     expiration: '',
     isCollapsed: false,
     isLiquidityProvider: false,
     ammAction: 'deposit',
};

export const AmmStoreService = signalStore(
     { providedIn: 'root' },

     withState(initialState),

     // withComputed(store => ({
     //      expiration: computed(() => store.expiration()),
     // })),

     withMethods(store => ({
          /** Generic setter */
          setField<K extends keyof AmmState>(field: K, value: AmmState[K]) {
               patchState(store, { [field]: value });
          },

          setExpiration(value: string) {
               patchState(store, { expiration: value });
          },

          /** Generic updater */
          updateField<K extends keyof AmmState>(field: K, updater: (current: AmmState[K]) => AmmState[K]) {
               patchState(store, state => ({
                    [field]: updater(state[field]),
               }));
          },

          /** Reset entire store */
          resetAll() {
               patchState(store, structuredClone(initialState));
          },

          /** Clear expiration */
          clearExpiration() {
               patchState(store, { expiration: '' });
          },

          /** Reset dropdown-related fields */
          resetNftIdSelection() {
               patchState(store, {
                    amount: '',
               });
          },

          /** Reset AMM form fields */
          resetAmmFields() {
               patchState(store, {
                    weSpendAmount: '',
                    weWantAmount: '',
                    holderField: '',
                    withdrawlLpTokenFromPoolField: '',
                    currentTimeInterval: '',
                    tradingFeeField: '',
                    expiration: '',
                    issuerAddress: '',
                    destination: '',
                    ammIdSearchQuery: '',
                    amount: '',
                    transferFee: 0,
                    bidMaximum: '',
                    bidMinimum: '',
                    authorizedAccounts: [],
                    isCollapsed: false,
               });
          },

          /** Snapshot */
          getAll(): AmmState {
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
               return snapshot as AmmState;
          },
     }))
);

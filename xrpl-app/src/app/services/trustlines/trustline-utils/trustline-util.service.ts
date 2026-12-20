import { inject, Injectable, signal } from '@angular/core';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../trustline-currency/trustline-currency.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { TrustlineStoreService } from '../trustline-store/trustline-store.service';
import * as xrpl from 'xrpl';
import { TrustlineActionTypes } from '../../../components/trustlines/constants/trustline.types';
import { formatTrustlineAmount } from '../../../components/trustlines/constants/trustline.ui';
import { UtilsService } from '../../utils/util-service/utils.service';
import { ToastService } from '../../utils/toast/toast.service';
import { PrepareTxEnvironmentResult, TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { CurrencyStoreService } from '../../currency/currency-store/currency-store.service';
import { AcccountDataService } from '../../account-data/acccount-data.service';
import { AppConstants } from '../../../core/app.constants';

export function evaluateTrustlineRemoval(args: {
     currency?: string | null;
     issuer?: string | null;
     walletAddress?: string | null;
     trustline?: any | null;
     clearFlags?: Record<string, boolean>;
}): { canRemove: boolean; reasons: string[] } {
     const currency = args.currency?.trim();
     const issuer = args.issuer?.trim();
     if (!currency || !issuer) return { canRemove: false, reasons: ['No currency or issuer selected'] };
     if (args.walletAddress && issuer === args.walletAddress) {
          return { canRemove: false, reasons: ['The selected wallet is the issuer of the selected currency. You cannot remove your own trustline.'] };
     }
     if (!args.trustline) return { canRemove: false, reasons: ['No trustline exists for this currency/issuer pair'] };

     const trustline = args.trustline;
     const clearFlags = args.clearFlags ?? {};
     const reasons: string[] = [];
     const balance = typeof trustline.balance === 'string' ? Number.parseFloat(trustline.balance) : Number(trustline.balance);

     if (!Number.isFinite(balance) || balance !== 0) {
          reasons.push(`Balance is ${formatTrustlineAmount(trustline.balance)} (must be 0 to remove)`);
     }
     if (trustline.flags?.includes('Freeze') && !clearFlags['tfClearFreeze']) reasons.push('Trustline is frozen');
     if (trustline.flags?.includes('DeepFreeze') && !clearFlags['tfClearDeepFreeze']) reasons.push('Trustline is deep-frozen');
     if (trustline.flags?.includes('NoRipple') && !clearFlags['tfClearNoRipple']) reasons.push('NoRipple flag must be cleared first');
     if (trustline.flags?.includes('Authorized')) reasons.push('Trustline is authorized');

     return { canRemove: reasons.length === 0, reasons };
}

@Injectable({
     providedIn: 'root',
})
export class TrustlineUtilService {
     private readonly walletManager = inject(WalletManagerService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly trustlineStoreService = inject(TrustlineStoreService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly utilsService = inject(UtilsService);
     public readonly toastService = inject(ToastService);
     public readonly txEnvironmentService = inject(TxEnvironmentService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly acccountDataService = inject(AcccountDataService);

     readonly activeTab = signal<TrustlineActionTypes>('setTrustline');

     async loadTrustlines(forceRefresh = false, prefetchedEnv?: PrepareTxEnvironmentResult): Promise<void> {
          const currentWallet = this.walletManager.getSelectedWallet()?.classicAddress;
          if (!currentWallet) {
               this.trustlineStoreService.setField('existingIOUs', []);
               return;
          }

          this.trustlineStoreService.setField('isLoading', true);

          try {
               // Always force refresh to ensure we have accountObjects
               const env =
                    prefetchedEnv ??
                    (await this.txEnvironmentService.refreshEnvironment(
                         {
                              includeAccountInfo: true,
                              includeAccountObject: true,
                              includeTrustlines: true,
                              includeGatewayBalance: true,
                              forceRefresh,
                         },
                         forceRefresh
                    ));

               // Safety check - if accountObjects is missing, refresh again
               if (!env.accountObjects?.result) {
                    console.warn('Account objects missing, retrying with force refresh');
                    const retryEnv = await this.txEnvironmentService.refreshEnvironment({
                         includeAccountInfo: true,
                         includeAccountObject: true,
                         includeTrustlines: true,
                         includeGatewayBalance: true,
                         forceRefresh: true,
                    });

                    if (!retryEnv.accountObjects?.result) {
                         throw new Error('Unable to fetch account objects');
                    }

                    // Update trustlines with retry data
                    const existingIOUs = this.trustlineCurrencyService.getExistingIOUs(retryEnv.accountObjects, currentWallet);
                    this.trustlineStoreService.setField('existingIOUs', existingIOUs);

                    // Update balance
                    await this.trustlineCurrencyService.refreshCurrentBalanceFromEnv(retryEnv);
                    return;
               }

               // Update trustlines
               const existingIOUs = this.trustlineCurrencyService.getExistingIOUs(env.accountObjects, currentWallet);
               this.trustlineStoreService.setField('existingIOUs', existingIOUs);

               // Check if current selection exists
               const currentCurrency = this.currencyStoreService.currency();
               const currentIssuer = this.currencyStoreService.issuer();

               if (currentCurrency && currentIssuer) {
                    const exists = existingIOUs.some((tl: any) => tl.currency === currentCurrency && tl.issuer === currentIssuer);
                    this.trustlineStoreService.setField('trustlineAlreadyExist', exists);

                    // Check if trustline can be removed
                    if (this.activeTab() === 'removeTrustline') {
                         const trustline = existingIOUs.find((tl: any) => tl.currency === currentCurrency && tl.issuer === currentIssuer);
                         const canRemove = trustline ? this.canRemoveTrustline(trustline) : { canRemove: false, reasons: ['No trustline exists for this currency/issuer pair'] };
                         this.trustlineStoreService.setField('removeTrustlineAvailable', canRemove.canRemove);
                         this.trustlineStoreService.setField('removeTrustlineMessage', canRemove.reasons);
                    } else {
                         this.trustlineStoreService.setField('removeTrustlineAvailable', true);
                         this.trustlineStoreService.setField('removeTrustlineMessage', []);
                    }
               } else {
                    this.trustlineStoreService.setField('trustlineAlreadyExist', false);
                    if (this.activeTab() === 'removeTrustline') {
                         this.trustlineStoreService.setField('removeTrustlineAvailable', false);
                         this.trustlineStoreService.setField('removeTrustlineMessage', ['Select an existing trustline to remove']);
                    }
               }

               // Update balance
               await this.trustlineCurrencyService.refreshCurrentBalanceFromEnv(env);
          } catch (error) {
               console.error('Failed to load trustlines:', error);
               this.toastService.error('Failed to load trustlines', AppConstants.TOAST.ERROR);
          } finally {
               this.trustlineStoreService.setField('isLoading', false);
          }
     }

     async onCurrencyIssuerChange(prefetchedEnv?: PrepareTxEnvironmentResult): Promise<void> {
          const currency = this.currencyStoreService.currency();
          const issuer = this.currencyStoreService.issuer();
          const tab = this.activeTab();

          this.trustlineCurrencyService.clearFlagsValue(tab as any);

          this.trustlineStoreService.setField('trustlineAlreadyExist', false);
          this.trustlineStoreService.setField('removeTrustlineAvailable', tab !== 'removeTrustline');
          this.trustlineStoreService.setField('removeTrustlineMessage', []);

          if (!currency || !issuer) {
               this.currencyStoreService.setField('amount', tab === 'removeTrustline' ? 0 : tab === 'setTrustline' ? 1000000000 : null);
               this.resetRemoveFlags();
               if (tab === 'removeTrustline') {
                    this.trustlineStoreService.setField('removeTrustlineMessage', ['Select an existing trustline to remove']);
               }
               return;
          }

          try {
               if (tab === 'removeTrustline') this.resetRemoveFlags();

               const env =
                    prefetchedEnv ??
                    (await this.txEnvironmentService.refreshEnvironment(
                         {
                              includeAccountInfo: true,
                              includeAccountObject: true,
                              includeTrustlines: true,
                              includeGatewayBalance: true,
                              forceRefresh: true,
                         },
                         true
                    ));

               const exists = this.checkForExistingTrustline(env);

               if (exists && env.accountObjects) {
                    if (tab === 'removeTrustline') {
                         this.setRemoveFlagsBasedOnExistingTrustline(env.accountObjects);
                    } else if (tab === 'setTrustline') {
                         this.updateTrustLineFlagsInUI(env.accountObjects);
                    }
               } else if (tab === 'removeTrustline') {
                    this.resetRemoveFlags();
               }

               await this.trustlineCurrencyService.refreshCurrentBalanceFromEnv(env);

               if (tab === 'removeTrustline') {
                    const trustline = this.trustlineStoreService.currentTrustline(currency, issuer);
                    const status = trustline ? this.canRemoveTrustline(trustline) : { canRemove: false, reasons: ['No trustline exists for this currency/issuer pair'] };
                    this.trustlineStoreService.setField('removeTrustlineAvailable', status.canRemove);
                    this.trustlineStoreService.setField('removeTrustlineMessage', status.reasons);
               }
          } catch (error) {
               console.error('[onCurrencyIssuerChange] Error:', error);
               if (tab === 'removeTrustline') {
                    this.trustlineStoreService.setField('removeTrustlineAvailable', false);
                    this.trustlineStoreService.setField('removeTrustlineMessage', ['Unable to verify trustline removal requirements']);
               }
          }
     }

     private resetRemoveFlags(): void {
          this.trustlineCurrencyService.flags.update(flags => ({
               ...flags,
               tfClearNoRipple: false,
               tfClearFreeze: false,
               tfClearDeepFreeze: false,
          }));
          this.trustlineCurrencyService.updateFlagTotal();
     }

     private isSelfTrustlineForCurrent(): boolean {
          const wallet = this.walletManager.getSelectedWallet()?.classicAddress;
          const issuer = this.currencyStoreService.issuer();
          return !!(wallet && issuer && wallet === issuer);
     }

     async onCurrencyChange(currency: string) {
          this.trustlineCurrencyService.selectCurrency(currency);
           await this.onCurrencyIssuerChange();
     }

     checkForExistingTrustline(env: any): boolean {
          const currency = this.currencyStoreService.currency();
          const issuer = this.currencyStoreService.issuer();

          if (!currency || !issuer) {
               this.trustlineStoreService.setField('trustlineAlreadyExist', false);
               this.trustlineStoreService.setField('removeTrustlineAvailable', true);
               this.trustlineStoreService.setField('removeTrustlineMessage', []);
               this.currencyStoreService.setField('amount', this.activeTab() === 'removeTrustline' ? 0 : this.activeTab() === 'setTrustline' ? 1000000000 : null);
               return false;
          }

          let trustLine: any = null;

          // First, try to find trustline in the environment
          if (env.trustlines?.result?.lines) {
               trustLine = env.trustlines.result.lines.find((line: any) => {
                    const lineCurrency = this.utilsService.decodeIfNeeded(line.currency);
                    return line.account === issuer && lineCurrency === this.utilsService.decodeIfNeeded(currency);
               });
          } else {
               // No trustlines returned in the environment; fall back to previously cached trustlines.
          }

          // If not found in environment, check the stored IOUs (they were loaded earlier)
          if (!trustLine) {
               const existingIOUs = this.trustlineStoreService.existingIOUs();
               const storedTrustline = existingIOUs.find((tl: any) => tl.currency === currency && tl.issuer === issuer);
               if (storedTrustline) {
                    trustLine = storedTrustline;
               }
          }

          if (trustLine) {
               this.trustlineStoreService.setField('trustlineAlreadyExist', true);

               if (this.activeTab() === 'setTrustline') {
                    // Convert limit to number in case it comes back as a string from API
                    const limitValue = typeof trustLine.limit === 'string' ? Number(trustLine.limit) : trustLine.limit;
                    this.currencyStoreService.setField('amount', limitValue);
               } else if (this.activeTab() === 'removeTrustline') {
                    this.currencyStoreService.setField('amount', 0);
               }
               return true;
          } else {
               this.trustlineStoreService.setField('trustlineAlreadyExist', false);
               if (this.activeTab() === 'setTrustline' || this.activeTab() === 'removeTrustline') {
                    this.currencyStoreService.setField('amount', this.activeTab() === 'removeTrustline' ? 0 : 1000000000);
               }
               return false;
          }
     }

     setRemoveFlagsBasedOnExistingTrustline(accountObjects: xrpl.AccountObjectsResponse) {
          const currency = this.currencyStoreService.currency();
          const issuer = this.currencyStoreService.issuer();
          if (!currency || !issuer) return;

          const encoded = this.utilsService.encodeIfNeeded(currency);
          const walletAddr = this.walletManager.getSelectedWallet()?.classicAddress || this.walletManager.getSelectedWallet()?.address;

          const state = this.trustlineCurrencyService.getTrustlineState(accountObjects, walletAddr!, issuer, encoded);
          if (!state) {
               return;
          }

          const flags = this.trustlineCurrencyService.getFlagsForAccount(state, walletAddr!);

          this.trustlineCurrencyService.flags.update(f => ({
               ...f,
               tfClearNoRipple: flags.includes('NoRipple'),
               tfClearFreeze: flags.includes('Freeze'),
               tfClearDeepFreeze: flags.includes('DeepFreeze'),
          }));

          this.trustlineCurrencyService.updateFlagTotal();
     }

     updateTrustLineFlagsInUI(accountObjects: xrpl.AccountObjectsResponse) {
          const currency = this.currencyStoreService.currency();
          const issuer = this.currencyStoreService.issuer();
          if (!currency || !issuer) return;

          const encoded = this.utilsService.encodeIfNeeded(currency);
          const walletAddr = this.walletManager.getSelectedWallet()?.classicAddress || this.walletManager.getSelectedWallet()?.address;

          const state = this.trustlineCurrencyService.getTrustlineState(accountObjects, walletAddr!, issuer, encoded);
          if (!state) {
               this.trustlineCurrencyService.clearFlagsValue(this.activeTab());
               return;
          }

          const flags = this.trustlineCurrencyService.getFlagsForAccount(state, walletAddr!);

          this.trustlineCurrencyService.flags.update(f => ({
               tfSetfAuth: false,
               tfSetNoRipple: flags.includes('NoRipple'),
               tfClearNoRipple: false,
               tfSetFreeze: flags.includes('Freeze'),
               tfClearFreeze: false,
               tfSetDeepFreeze: flags.includes('DeepFreeze'),
               tfClearDeepFreeze: false,
          }));

          this.trustlineCurrencyService.updateFlagTotal();
     }

     isAddValid(): boolean {
          const currency = this.currencyStoreService.newCurrency()?.trim();
          const issuer = this.currencyStoreService.newIssuer()?.trim();

          if (!currency || !issuer) return false;
          if (!this.utilsService.isValidCurrencyCode(currency)) return false;
          if (!xrpl.isValidAddress(issuer)) return false;

          const existing = this.trustlineCurrencyService.getIssuersForCurrency(currency);
          return !existing.includes(issuer);
     }

     isRemoveValid(): boolean {
          const currency = this.currencyStoreService.currency();
          const issuer = this.currencyStoreService.issuer();
          return !!currency && currency !== 'XRP' && !!issuer;
     }

     addNewCurrencyIssuer(): void {
          const currency = this.currencyStoreService.newCurrency();
          const issuer = this.currencyStoreService.newIssuer();

          if (!this.isAddValid()) {
               this.toastService.error(`Invalid currency code or issuer address, or already exists.`, AppConstants.TOAST.ERROR);
               return;
          }

          this.trustlineCurrencyService.addToken(currency, issuer);

          this.onCurrencyChange(currency);

          this.currencyStoreService.setField('newCurrency', '');
          this.currencyStoreService.setField('newIssuer', '');

          this.toastService.success('Currency/Issuer added successfully');
     }

     removeCurrentCurrencyIssuer(): void {
          const currency = this.currencyStoreService.currency();
          const issuer = this.currencyStoreService.issuer();

          if (!this.isRemoveValid()) {
               this.toastService.error(`No valid currency or issuer selected to remove.`, AppConstants.TOAST.ERROR);
               return;
          }

          this.trustlineCurrencyService.removeToken(currency, issuer);

          this.toastService.success('Currency/Issuer removed successfully');

          const remainingIssuers = this.trustlineCurrencyService.getIssuersForCurrency(currency);
          if (remainingIssuers.length === 0) {
               const available = this.trustlineCurrencyService.currencies();
               if (available.length > 0) {
                    this.onCurrencyChange(available[0]);
               }
          }
     }

     canRemoveTrustline(trustline: any): { canRemove: boolean; reasons: string[] } {
          return evaluateTrustlineRemoval({
               currency: this.currencyStoreService.currency(),
               issuer: this.currencyStoreService.issuer(),
               walletAddress: this.walletManager.getSelectedWallet()?.classicAddress,
               trustline,
               clearFlags: this.trustlineCurrencyService.flags(),
          });
     }
}

import { computed, inject, Injectable, signal } from '@angular/core';
import * as xrpl from 'xrpl';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { StorageService } from '../../shared/local-storage/storage.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { TxEnvironmentService, PrepareTxEnvironmentResult } from '../../transaction-environment/tx-environment.service';
import { CurrencyStoreService } from '../../currency/currency-store/currency-store.service';
import { TrustlineFlagKey } from '../../../components/trustlines/constants/trustline.types';
import { IssuerItem } from '../../../models/interface-items.model';
import { CLEAR_FLAGS, SET_FLAGS, TRUSTLINE } from '../../../components/trustlines/constants/trustline.constants';
import { PerformanceBaseComponent } from '../../../components/shared/performance-base/performance-base.component';
import Decimal from 'decimal.js';

@Injectable({ providedIn: 'root' })
export class TrustlineCurrencyService extends PerformanceBaseComponent {
     private readonly currencyStore = inject(CurrencyStoreService);
     private readonly walletManager = inject(WalletManagerService);
     private readonly storage = inject(StorageService);
     private readonly utils = inject(UtilsService);
     public readonly utilsService = inject(UtilsService);
     public readonly txEnvironmentService = inject(TxEnvironmentService);

     private readonly knownIssuers = signal<Record<string, string[]>>({ XRP: [] });
     private readonly knownTrustLinesIssuers = signal<Record<string, string[]>>({ XRP: [] });
     private balanceRefreshRequest = 0;
     private balanceRefreshInFlight: { key: string; promise: Promise<void> } | null = null;
     private lastBalanceRefresh: { key: string; timestamp: number } | null = null;
     private readonly BALANCE_REFRESH_THROTTLE_MS = 3000;
     public readonly knownTrustLinesIssuers$ = this.knownTrustLinesIssuers.asReadonly();
     public readonly preferXrpAsDefault = signal<boolean>(false);
     public readonly addMptInCurrencyDropdown = signal<boolean>(false);
     public readonly addXrpInCurrencyDropdown = signal<boolean>(false);

     public readonly trustlineFlags: Record<string, boolean> = { ...TRUSTLINE.FLAGS };
     public readonly trustlineFlagList = TRUSTLINE.FLAG_LIST;
     public readonly flagMap = TRUSTLINE.FLAG_MAP;
     public readonly ledgerFlagMap = TRUSTLINE.LEDGER_FLAG_MAP;
     public readonly setFlags = SET_FLAGS;
     public readonly clearFlags = CLEAR_FLAGS;

     constructor() {
          super();
          this.load();
     }

     // Force issuerItems to recompute (especially for self-issuer)
     private readonly issuerRefreshTrigger = signal(0);

     private readonly flagValues = {
          tfSetfAuth: 0x00010000,
          tfSetNoRipple: 0x00020000,
          tfClearNoRipple: 0x00040000,
          tfSetFreeze: 0x00100000,
          tfClearFreeze: 0x00200000,
          tfSetDeepFreeze: 0x00400000,
          tfClearDeepFreeze: 0x00800000,
     };

     flags = signal<Record<TrustlineFlagKey, boolean>>({
          tfSetfAuth: false,
          tfSetNoRipple: false,
          tfClearNoRipple: false,
          tfSetFreeze: false,
          tfClearFreeze: false,
          tfSetDeepFreeze: false,
          tfClearDeepFreeze: false,
     });
     totalFlagsValue = signal<number>(0);
     totalFlagsHex = signal<string>('0x0');

     readonly currencies = computed(() => {
          const map = this.knownIssuers();
          const addXrp = this.addXrpInCurrencyDropdown();
          const addMpt = this.addMptInCurrencyDropdown();

          const nonXrp = Object.keys(map)
               .filter(c => c !== 'XRP' && c.trim() !== '' && c !== 'MPT')
               .sort((a, b) => a.localeCompare(b));

          const result: string[] = [];

          if (addXrp) result.push('XRP');
          if (addMpt) result.push('MPT');

          result.push(...nonXrp);

          return result;
     });

     readonly issuers = computed<IssuerItem[]>(() => {
          const currency = this.currencyStore.currency();
          const map = this.knownIssuers();

          if (!currency || currency === 'XRP') return [];

          return (map[currency] || []).map(addr => ({
               address: addr,
               name: this.getNiceName(addr, currency),
          }));
     });

     readonly currencyItems = computed(() => {
          const active = this.currencyStore.currency();

          return this.currencies().map(c => ({
               id: c,
               display: c,
               secondary: c === 'XRP' ? 'Native currency' : `${this.getIssuersForCurrency(c).length} issuer(s)`,
               isCurrentCode: c === active,
          }));
     });

     readonly issuerItems = computed(() => {
          this.issuerRefreshTrigger(); // ← force recompute

          const currency = this.currencyStore.currency();
          const activeIssuer = this.currencyStore.issuer();
          const currentWallet = this.walletManager.getSelectedWallet()?.classicAddress;

          let items: any[] = this.issuers().map(i => ({
               id: i.address,
               display: i.name,
               secondary: i.address,
               isCurrentAccount: i.address === activeIssuer,
          }));

          if (currency && currentWallet && this.getIssuersForCurrency(currency).includes(currentWallet)) {
               const alreadyExists = items.some(item => item.id === currentWallet);
               if (!alreadyExists) {
                    items.unshift({
                         id: currentWallet,
                         display: 'Self (Issuer)',
                         secondary: currentWallet.slice(0, 8) + '...' + currentWallet.slice(-4),
                         isCurrentAccount: true,
                    });
               }
          }

          return items;
     });

     selectedIssuerItem = computed(() => {
          const issuer = this.currencyStore.issuer();

          return this.issuerItems().find(i => i.id === issuer);
     });

     /** Trust lines of the wallet currently shown on the Trustline page, used to pick a relevant issuer. */
     private walletTrustlinesProvider: (() => any[]) | null = null;

     setWalletTrustlinesProvider(provider: (() => any[]) | null): void {
          this.walletTrustlinesProvider = provider;
     }

     /**
      * Picks the issuer for a newly selected currency.
      * Keeps the current issuer when it also issues the new currency. Otherwise prefers an issuer
      * this wallet holds the currency from, then this wallet itself when it issues the currency,
      * and finally the first known issuer.
      */
     private pickIssuerForCurrency(currency: string, issuers: string[]): string {
          const previousIssuer = this.currencyStore.issuer()?.trim() || '';
          if (previousIssuer && issuers.includes(previousIssuer)) return previousIssuer;

          const wallet = this.walletManager.getSelectedWallet()?.classicAddress || '';
          const lines = this.walletTrustlinesProvider?.() ?? [];
          const held = lines.find((line: any) => line?.currency === currency && !line?.walletIsIssuer && line?.issuer && issuers.includes(line.issuer));
          if (held) return held.issuer;
          if (wallet && (issuers.includes(wallet) || lines.some((line: any) => line?.currency === currency && line?.walletIsIssuer))) return wallet;
          return issuers[0];
     }

     selectCurrency(item: any, refreshBalance = true) {
          const currency = item?.id ?? item;
          this.balanceRefreshRequest++;
          if (this.currencyStore.currency() !== currency) this.currencyStore.setField('balance', '0');
          this.currencyStore.setCurrency(currency);

          const issuers = this.getIssuersForCurrency(currency);
          if (!issuers.length) {
               this.currencyStore.setIssuer('');
               this.currencyStore.setField('balance', '0');
               return;
          }
          const nextIssuer = this.pickIssuerForCurrency(currency, issuers);
          if (this.currencyStore.issuer() !== nextIssuer) this.currencyStore.setField('balance', '0');
          this.currencyStore.setIssuer(nextIssuer);
          if (refreshBalance) this.refreshCurrentBalance().catch(console.error);
     }

     selectIssuer(item: any, refreshBalance = true) {
          const value = item?.id ?? item;
          this.balanceRefreshRequest++;
          if (this.currencyStore.issuer() !== value) this.currencyStore.setField('balance', '0');
          this.currencyStore.setIssuer(value);
          if (refreshBalance) this.refreshCurrentBalance().catch(console.error);
     }

     addToken(currency: string, issuer: string) {
          if (!currency || !issuer) return;

          this.knownIssuers.update(map => {
               const next = { ...map };
               next[currency] = next[currency] || [];

               if (!next[currency].includes(issuer)) next[currency].push(issuer);

               return next;
          });

          this.save();
     }

     removeToken(currency: string, issuer?: string) {
          this.knownIssuers.update(map => {
               const next = { ...map };

               if (!next[currency]) return next;

               if (issuer) {
                    next[currency] = next[currency].filter(i => i !== issuer);
                    if (!next[currency].length) delete next[currency];
               } else delete next[currency];

               return next;
          });

          this.save();
     }

     private extractBalance(gatewayBalances: any, wallet: string, currency: string, issuer: string, trustlines?: xrpl.AccountLinesResponse): string {
          const result = gatewayBalances?.result;

          const walletAddr = this.utils.normalizeAddress(wallet); // add this helper if you don't have it
          const issuerAddr = this.utils.normalizeAddress(issuer);

          if (walletAddr !== issuerAddr && trustlines?.result?.lines) {
               const trustline = trustlines.result.lines.find(line => line.account === issuerAddr && this.normalizeCurrencyForBalance(line.currency) === this.normalizeCurrencyForBalance(currency));
               return trustline ? this.utils.formatTokenBalance(trustline.balance, 18) : '0';
          }

          if (!result) return '0';

          const normCurrency = this.utils.normalizeCurrencyCode(currency);

          // Issuer view (obligation = total issued / negative balance)
          if (walletAddr === issuerAddr) {
               // obligations keys are usually the raw currency code (same as ledger)
               const obligation = result.obligations?.[normCurrency] || result.obligations?.[currency];

               if (!obligation) return '0';

               return '-' + this.utils.formatTokenBalance(obligation, 18);
          }

          // Holder view (positive balance)
          const balances = result.balances?.[issuer] || result.assets?.[issuer] || [];
          const entry = balances.find((b: any) => this.utils.normalizeCurrencyCode(b.currency) === normCurrency);

          return entry ? this.utils.formatTokenBalance(entry.value, 18) : '0';
     }

     private normalizeCurrencyForBalance(currency: string): string {
          if (/^[A-Fa-f0-9]{40}$/.test(currency)) return currency.toUpperCase();
          return currency.length > 3 ? this.utils.encodeIfNeeded(currency).toUpperCase() : currency;
     }

     setPreferXrpAsDefault(prefer: boolean) {
          this.preferXrpAsDefault.set(prefer);
          // Optionally re-apply default immediately
          this.initializeDefaultCurrency();
     }

     private initializeDefaultCurrency() {
          // Only auto-select if preferXrpAsDefault is true
          if (this.preferXrpAsDefault()) {
               if (this.currencyStore.currency() === 'XRP' || !this.currencyStore.currency()) return;

               this.selectCurrency('XRP');
               return;
          }

          // Otherwise fall back to first available non-XRP (or nothing)
          const currencies = this.currencies();
          if (currencies.length > 0) {
               const firstNonXrp = currencies.find(c => c !== 'XRP') || currencies[0];
               this.selectCurrency(firstNonXrp);
          }
     }

     getIssuersForCurrency(currency: string): string[] {
          return this.knownIssuers()[currency] || [];
     }

     getCurrenciesForIssuer(issuer: string): string[] {
          return Object.entries(this.knownIssuers())
               .filter(([currency, issuers]) => currency !== 'XRP' && issuers.includes(issuer))
               .map(([currency]) => currency)
               .sort((a, b) => a.localeCompare(b));
     }

     private getNiceName(address: string, currency: string): string {
          const wallet = this.walletManager.wallets()?.find(w => w.address === address);
          if (wallet?.name) return wallet.name;

          const short = address.slice(0, 6) + '...' + address.slice(-4);
          return `${currency} – ${short}`;
     }

     private save() {
          this.storage.setKnownIssuers('knownIssuers', this.knownIssuers());
     }

     load() {
          const data = this.storage.getKnownIssuers('knownIssuers');
          const normalized: Record<string, string[]> = {};

          for (const [currency, issuers] of Object.entries(data || {})) {
               normalized[currency] = Array.isArray(issuers) ? issuers : Object.values(issuers as any);
          }

          normalized['XRP'] = [];
          this.knownIssuers.set(normalized);
     }

     async refreshCurrentBalance(force = false): Promise<void> {
          const walletAddress = this.walletManager.getSelectedWallet()?.classicAddress ?? '';
          const currency = this.currencyStore.currency();
          const issuer = this.currencyStore.issuer();
          const refreshKey = `${walletAddress}|${currency}|${issuer}`;

          if (!force) {
               if (this.balanceRefreshInFlight?.key === refreshKey) {
                    await this.balanceRefreshInFlight.promise;
                    return;
               }

               if (
                    this.lastBalanceRefresh?.key === refreshKey &&
                    Date.now() - this.lastBalanceRefresh.timestamp < this.BALANCE_REFRESH_THROTTLE_MS
               ) {
                    return;
               }
          }

          const refreshPromise = this.performBalanceRefresh(force, refreshKey);
          this.balanceRefreshInFlight = { key: refreshKey, promise: refreshPromise };

          try {
               await refreshPromise;
          } finally {
               if (this.balanceRefreshInFlight?.promise === refreshPromise) {
                    this.balanceRefreshInFlight = null;
               }
          }
     }

     private async performBalanceRefresh(force: boolean, refreshKey: string): Promise<void> {
          const requestId = ++this.balanceRefreshRequest;

          await this.withPerf('refreshCurrentBalance', async () => {
               const walletAddress = this.walletManager.getSelectedWallet()?.classicAddress;
               const currency = this.currencyStore.currency();
               const issuer = this.currencyStore.issuer();

               if (!walletAddress || !currency) {
                    this.currencyStore.setField('balance', '0');
                    return;
               }

               // Always fetch fresh - no cache
               const walletIsIssuer = !!issuer && this.utilsService.normalizeAddress(walletAddress) === this.utilsService.normalizeAddress(issuer);
               const env = await this.txEnvironmentService.refreshEnvironment({
                    includeAccountInfo: true,
                    includeGatewayBalance: currency !== 'XRP' && walletIsIssuer,
                    includeTrustlines: currency !== 'XRP' && !!issuer && !walletIsIssuer,
                    forceRefresh: true,
               }, force);

               if (!this.isCurrentBalanceRefresh(requestId, walletAddress, currency, issuer)) return;

               if (currency === 'XRP') {
                    try {
                         const bal = Number(env.accountInfo?.result.account_data.Balance ?? 0) / 1_000_000;
                         this.currencyStore.setField('balance', this.utilsService.formatTokenBalance(bal.toString(), 6));
                    } catch {
                         this.currencyStore.setField('balance', '0');
                    }
                    return;
               }

               if (!issuer) {
                    this.currencyStore.setField('balance', '0');
                    return;
               }

               try {
                    const balance = this.extractBalance(env.gatewayBalanceObject, walletAddress, currency, issuer, env.trustlines);
                    if (!this.isCurrentBalanceRefresh(requestId, walletAddress, currency, issuer)) return;
                    this.currencyStore.setField('balance', balance);
               } catch (err) {
                    if (!this.isCurrentBalanceRefresh(requestId, walletAddress, currency, issuer)) return;
                    console.warn('Failed to fetch token balance:', err);
                    this.currencyStore.setField('balance', '0');
               }
          });

          this.lastBalanceRefresh = { key: refreshKey, timestamp: Date.now() };
     }

     private isCurrentBalanceRefresh(requestId: number, walletAddress: string, currency: string, issuer: string): boolean {
          return (
               requestId === this.balanceRefreshRequest &&
               this.walletManager.getSelectedWallet()?.classicAddress === walletAddress &&
               this.currencyStore.currency() === currency &&
               this.currencyStore.issuer() === issuer
          );
     }

     public async refreshCurrentBalanceFromEnv(env: PrepareTxEnvironmentResult): Promise<void> {
          const requestId = ++this.balanceRefreshRequest;
          const walletAddress = this.walletManager.getSelectedWallet()?.classicAddress;
          const currency = this.currencyStore.currency();
          const issuer = this.currencyStore.issuer();

          if (!walletAddress || !currency) {
               this.currencyStore.setField('balance', '0');
               return;
          }

          if (currency === 'XRP') {
               try {
                    if (!env.accountInfo?.result?.account_data?.Balance) {
                         console.warn('No account info available for XRP balance');
                         this.currencyStore.setField('balance', '0');
                         return;
                    }
                    const bal = Number(env.accountInfo.result.account_data.Balance) / 1_000_000;
                    const formatted = this.utilsService.formatTokenBalance(bal.toString(), 6);
                    this.currencyStore.setField('balance', formatted);
               } catch {
                    this.currencyStore.setField('balance', '0');
               }
               return;
          }

          if (!issuer) {
               this.currencyStore.setField('balance', '0');
               return;
          }

          try {
               const walletIsIssuer = this.utilsService.normalizeAddress(walletAddress) === this.utilsService.normalizeAddress(issuer);
               const missingRequiredBalanceData = walletIsIssuer ? !env.gatewayBalanceObject : !env.trustlines?.result?.lines;
               let balanceEnv = env;

               if (missingRequiredBalanceData) {
                    balanceEnv = await this.txEnvironmentService.refreshEnvironment({
                         includeGatewayBalance: walletIsIssuer,
                         includeTrustlines: !walletIsIssuer,
                         forceRefresh: true,
                    }, true);
               }

               if (!this.isCurrentBalanceRefresh(requestId, walletAddress, currency, issuer)) return;

               const balance = this.extractBalance(balanceEnv.gatewayBalanceObject, walletAddress, currency, issuer, balanceEnv.trustlines);
               if (!this.isCurrentBalanceRefresh(requestId, walletAddress, currency, issuer)) return;
               this.currencyStore.setField('balance', balance);
          } catch (err) {
               if (!this.isCurrentBalanceRefresh(requestId, walletAddress, currency, issuer)) return;
               console.warn('Failed to extract token balance from env:', err);
               this.currencyStore.setField('balance', '0');
          }
     }

     getTrustlineState(accountObjects: xrpl.AccountObjectsResponse, walletAddr: string, issuer: string, encodedCurrency: string): xrpl.LedgerEntry.RippleState | undefined {
          return accountObjects.result.account_objects.find((obj): obj is xrpl.LedgerEntry.RippleState => obj.LedgerEntryType === 'RippleState' && obj.Balance?.currency === encodedCurrency && ((obj.LowLimit?.issuer === walletAddr && obj.HighLimit?.issuer === issuer) || (obj.HighLimit?.issuer === walletAddr && obj.LowLimit?.issuer === issuer)));
     }

     getFlagsForAccount(state: xrpl.LedgerEntry.RippleState, accountAddress: string): string[] {
          const side = state.LowLimit.issuer === accountAddress ? 'Low' : state.HighLimit.issuer === accountAddress ? 'High' : null;
          if (!side) return [];

          const sideFlags =
               side === 'Low'
                    ? {
                           authorized: this.ledgerFlagMap.lsfLowAuth,
                           noRipple: this.ledgerFlagMap.lsfLowNoRipple,
                           freeze: this.ledgerFlagMap.lsfLowFreeze,
                           deepFreeze: this.ledgerFlagMap.lsfLowDeepFreeze,
                      }
                    : {
                           authorized: this.ledgerFlagMap.lsfHighAuth,
                           noRipple: this.ledgerFlagMap.lsfHighNoRipple,
                           freeze: this.ledgerFlagMap.lsfHighFreeze,
                           deepFreeze: this.ledgerFlagMap.lsfHighDeepFreeze,
                      };
          const ledgerFlags = state.Flags ?? 0;
          const flags: string[] = [];

          if (ledgerFlags & sideFlags.authorized) flags.push('Authorized');
          if (ledgerFlags & sideFlags.noRipple) flags.push('NoRipple');
          if (ledgerFlags & sideFlags.freeze) flags.push('Freeze');
          if (ledgerFlags & sideFlags.deepFreeze) flags.push('DeepFreeze');

          return flags;
     }

     getExistingIOUs(accountObjects: xrpl.AccountObjectsResponse | undefined, classicAddress: string) {
          // Add safety check
          if (!accountObjects?.result?.account_objects) {
               console.warn('getExistingIOUs: No account objects provided, returning empty array');
               return [];
          }

          const mapped = (accountObjects.result.account_objects ?? [])
               .filter((obj): obj is xrpl.LedgerEntry.RippleState => obj.LedgerEntryType === 'RippleState')
               .filter(obj => {
                    const bal = Number(obj.Balance?.value ?? 0);
                    const myLimitVal = obj.LowLimit?.issuer === classicAddress ? obj.LowLimit?.value : obj.HighLimit?.value;
                    const peerLimitVal = obj.LowLimit?.issuer === classicAddress ? obj.HighLimit?.value : obj.LowLimit?.value;

                    // Keep only meaningful trustlines (your existing filter logic)
                    return !(bal === 0 && myLimitVal === '0' && peerLimitVal === '0');
               })
               .map(obj => {
                    const isHighSide = obj.HighLimit.issuer === classicAddress;

                    const myLimitObj = isHighSide ? obj.HighLimit : obj.LowLimit;
                    const peerLimitObj = isHighSide ? obj.LowLimit : obj.HighLimit;

                    const myLimitValue = new Decimal(myLimitObj.value);
                    const peerLimitValue = new Decimal(peerLimitObj.value);
                    const limit = Decimal.max(myLimitValue, peerLimitValue);

                    // The issuer is the one whose limit is typically non-zero while the holder's is set
                    // But more reliably: the issuer sees negative balance when tokens are issued
                    const rawBalance = new Decimal(obj.Balance.value ?? '0').toFixed();

                    // Balance is always expressed from the perspective of the LowLimit holder
                    // If we're the high side, we need to invert the sign
                    const signedBalance = isHighSide ? -rawBalance : rawBalance;

                    const currency = this.utilsService.normalizeCurrencyCode(obj.Balance?.currency ?? '');

                    // The balance is negative from this wallet's perspective when this wallet issued the tokens.
                    // With a zero balance, the issuer side normally has a limit of 0 while the holder set a limit.
                    const signed = new Decimal(signedBalance);
                    const walletIsIssuer = signed.lt(0) || (signed.eq(0) && myLimitValue.eq(0) && peerLimitValue.gt(0));

                    return {
                         currency,
                         issuer: peerLimitObj.issuer,
                         walletIsIssuer,
                         tokenIssuer: walletIsIssuer ? classicAddress : peerLimitObj.issuer,
                         balance: signedBalance.toString(),
                         limit,
                         flags: this.getFlagsForAccount(obj, classicAddress),
                         isIssuer: new Decimal(signedBalance).lt(0) && myLimitValue.gt(0),
                         rawLedgerBalance: rawBalance,
                         isHighSide,
                    };
               })
               .sort((a, b) => a.issuer.localeCompare(b.issuer));

          return mapped;
     }

     refreshNonNativeCurrency(): void {
          const currency = this.currencyStore.currency() ?? 'XRP';
          if (currency === 'XRP' || currency === 'MPT') return;
          this.selectCurrency(currency);
     }

     async hasTrustline(trustlines: xrpl.AccountLinesResponse, currency: string, issuer: string): Promise<boolean> {
          const normalizedCurrency = this.utilsService.decodeIfNeeded(currency);

          return trustlines.result.lines.some((line: { account: string; currency: string; limit: string }) => {
               const currencyMatches = this.utilsService.decodeIfNeeded(line.currency) === normalizedCurrency;
               const issuerMatches = line.account === issuer;
               const limitIsPositive = Number.parseFloat(line.limit) > 0;
               return issuerMatches && currencyMatches && limitIsPositive;
          });
     }

     toggleFlag(key: TrustlineFlagKey) {
          this.flags.update(f => {
               f[key] = !f[key];
               return f;
          });
          this.updateFlagTotal();
     }

     updateFlagTotal() {
          let sum = 0;
          if (this.flags().tfSetfAuth) sum |= this.flagValues.tfSetfAuth;
          if (this.flags().tfSetNoRipple) sum |= this.flagValues.tfSetNoRipple;
          if (this.flags().tfClearNoRipple) sum |= this.flagValues.tfClearNoRipple;
          if (this.flags().tfSetFreeze) sum |= this.flagValues.tfSetFreeze;
          if (this.flags().tfClearFreeze) sum |= this.flagValues.tfClearFreeze;
          if (this.flags().tfSetDeepFreeze) sum |= this.flagValues.tfSetDeepFreeze;
          if (this.flags().tfClearDeepFreeze) sum |= this.flagValues.tfClearDeepFreeze;

          this.totalFlagsValue.set(sum);
          this.totalFlagsHex.set('0x' + sum.toString(16).toUpperCase().padStart(8, '0'));
     }

     clearFlagsValue(activeTab: string) {
          if (activeTab === 'removeTrustline') return;

          this.flags.set({
               tfSetfAuth: false,
               tfSetNoRipple: false,
               tfClearNoRipple: false,
               tfSetFreeze: false,
               tfClearFreeze: false,
               tfSetDeepFreeze: false,
               tfClearDeepFreeze: false,
          });

          this.totalFlagsValue.set(0);
          this.totalFlagsHex.set('0x0');
     }

     // clearFlagsValue(activeTab: string) {
     //      if (activeTab !== 'removeTrustline') {
     //           this.flags.set({
     //                tfSetfAuth: false,
     //                tfSetNoRipple: false,
     //                tfClearNoRipple: false,
     //                tfSetFreeze: false,
     //                tfClearFreeze: false,
     //                tfSetDeepFreeze: false,
     //                tfClearDeepFreeze: false,
     //           });
     //           this.totalFlagsValue.set(0);
     //           this.totalFlagsHex.set('0x0');
     //      }
     // }

     setFlag(key: TrustlineFlagKey, value: boolean) {
          this.flags.update(f => {
               f[key] = value;
               return f;
          });
          this.updateFlagTotal();
     }

     forceIssuerRefresh() {
          this.issuerRefreshTrigger.update(v => v + 1);
     }
}

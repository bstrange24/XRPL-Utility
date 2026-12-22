import { effect, inject, Injectable, signal } from '@angular/core';
import { StorageService } from '../../shared/local-storage/storage.service';
import { XrplService } from '../../xrpl-services/xrpl.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { CurrencyStoreService } from '../../currency/currency-store/currency-store.service';

export interface IssuerItem {
     name: string;
     address: string;
}

export interface CurrencySideState {
     currency: ReturnType<typeof signal<string>>;
     issuer: ReturnType<typeof signal<string>>;
     issuers: ReturnType<typeof signal<IssuerItem[]>>;
     balance: ReturnType<typeof signal<string>>;
}

@Injectable({
     providedIn: 'root',
})
export class OfferCurrencyService {
     public readonly storage = inject(StorageService);
     public readonly xrplService = inject(XrplService);
     public readonly utils = inject(UtilsService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly currencyStore = inject(CurrencyStoreService);

     private readonly knownTrustLinesIssuers = signal<Record<string, string[]>>({ XRP: [] });
     public readonly weWant: CurrencySideState;
     public readonly weSpend: CurrencySideState;
     private readonly walletAddress = signal<string>('');
     private readonly balanceCache = new Map<string, { data: any; timestamp: number }>();
     private readonly balanceRefreshRequests = new WeakMap<CurrencySideState, number>();

     constructor() {
          this.loadKnownIssuersFromStorage();

          // Initialize the side states
          this.weWant = this.createSideState();
          this.weSpend = this.createSideState();

          const savedCurrency = typeof localStorage === 'undefined' ? '' : localStorage.getItem('xrplUtility.selectedCurrency') || '';
          const savedIssuer = typeof localStorage === 'undefined' ? '' : localStorage.getItem('xrplUtility.selectedIssuer') || '';

          if (savedCurrency) {
               this.weWant.currency.set(savedCurrency);
               this.currencyStore.setCurrency(savedCurrency);
          }
          if (savedIssuer) {
               this.weWant.issuer.set(savedIssuer);
               this.currencyStore.setIssuer(savedIssuer);
          }

          // Keep AMM's pool asset in sync with the application-wide currency/issuer selection.
          effect(() => {
               const currency = this.currencyStore.currency();
               if (currency && this.weWant.currency() !== currency) {
                    this.weWant.currency.set(currency);
               }
          });

          effect(() => {
               const issuer = this.currencyStore.issuer();
               if (issuer && this.weWant.issuer() !== issuer) {
                    this.weWant.issuer.set(issuer);
               }
          });

          // Watch for currency changes without infinite loops
          effect(() => {
               const currency = this.weWant.currency();
               if (currency && currency !== 'XRP') {
                    this.loadIssuersForSide(currency, this.weWant);
               }
          });

          effect(() => {
               const currency = this.weSpend.currency();
               if (currency && currency !== 'XRP') {
                    this.loadIssuersForSide(currency, this.weSpend);
               }
          });
     }

     private createSideState(): CurrencySideState {
          return {
               currency: signal(''),
               issuer: signal(''),
               issuers: signal<IssuerItem[]>([]),
               balance: signal('0'),
          };
     }

     private loadKnownIssuersFromStorage() {
          try {
               const data = this.storage.getKnownIssuers('knownIssuers');

               if (data && typeof data === 'object') {
                    this.knownTrustLinesIssuers.set({ ...data });
               } else {
                    this.knownTrustLinesIssuers.set({ XRP: [] });
               }
          } catch (e) {
               console.error('Failed to load known issuers from storage', e);
               this.knownTrustLinesIssuers.set({ XRP: [] });
          }
     }

     refreshKnownIssuers(): void {
          this.loadKnownIssuersFromStorage();
          this.refreshIssuerOptions(this.weWant);
          this.refreshIssuerOptions(this.weSpend);
     }

     private refreshIssuerOptions(side: CurrencySideState): void {
          const currency = side.currency();
          if (currency && currency !== 'XRP') {
               this.loadIssuersForSide(currency, side);
          }
     }

     setWalletAddress(address: string) {
          if (this.walletAddress() === address) return;

          this.walletAddress.set(address);
          this.balanceCache.clear();
          this.invalidateBalanceRefresh(this.weWant);
          this.invalidateBalanceRefresh(this.weSpend);
          this.weWant.balance.set('0');
          this.weSpend.balance.set('0');
     }

     getAvailableCurrencies(includeXrp = false): string[] {
          let currencies = Object.keys(this.knownTrustLinesIssuers());
          if (!includeXrp) {
               currencies = currencies.filter(c => c !== 'XRP');
          }
          return currencies.sort((a, b) => a.localeCompare(b));
     }

     async selectWeWantCurrency(currency: string, currentWallet: any): Promise<void> {
          if (!currency) return;

          this.weWant.currency.set(currency);
          this.currencyStore.setCurrency(currency);

          if (currency === 'XRP') {
               this.weWant.issuers.set([]);
               this.weWant.issuer.set(''); // XRP has no issuer
               this.currencyStore.setIssuer('');
          } else {
               await this.loadIssuersForSide(currency, this.weWant);
               this.currencyStore.setIssuer(this.weWant.issuer());
          }

          await new Promise(resolve => setTimeout(resolve, 50));
          await this.updateBalanceForSide(this.weWant, currentWallet);
     }

     async selectWeWantIssuer(issuer: string, currentWallet: any): Promise<void> {
          if (!issuer) return;

          this.weWant.issuer.set(issuer);
          this.currencyStore.setIssuer(issuer);
          await this.updateBalanceForSide(this.weWant, currentWallet);
     }

     async selectWeSpendCurrency(currency: string, currentWallet: any): Promise<void> {
          if (!currency) return;

          this.weSpend.currency.set(currency);

          if (currency === 'XRP') {
               this.weSpend.issuers.set([]);
               this.weSpend.issuer.set(''); // XRP has no issuer
          } else {
               await this.loadIssuersForSide(currency, this.weSpend);
          }

          await new Promise(resolve => setTimeout(resolve, 50));
          await this.updateBalanceForSide(this.weSpend, currentWallet);
     }

     async selectWeSpendIssuer(issuer: string, currentWallet: any): Promise<void> {
          if (!issuer) return;

          this.weSpend.issuer.set(issuer);
          await this.updateBalanceForSide(this.weSpend, currentWallet);
     }

     private async loadIssuersForSide(currency: string, side: CurrencySideState) {
          if (!currency || currency === 'XRP') {
               side.issuers.set([]);
               side.issuer.set('');
               return;
          }

          const known = this.knownTrustLinesIssuers()[currency] || [];

          const issuers: IssuerItem[] = known
               .map(addr => ({
                    name: this.getNiceName(addr, currency),
                    address: addr,
               }))
               .sort((a, b) => a.name.localeCompare(b.name));

          side.issuers.set(issuers);

          if (issuers.length > 0) {
               const currentIssuer = side.issuer();
               const selected = issuers.some(issuer => issuer.address === currentIssuer) ? currentIssuer : issuers[0].address;
               side.issuer.set(selected);
          } else {
               side.issuer.set('');
          }
     }

     private getNiceName(address: string, currency: string): string {
          // Check wallet names
          const wallet = this.walletManagerService.wallets()?.find(w => w.address === address);
          if (wallet?.name) return wallet.name;

          // Check custom destinations
          try {
               const custom = this.storage.get('customDestinations');
               if (custom) {
                    const list = JSON.parse(custom);
                    const found = list.find((d: any) => d.address === address);
                    if (found?.name) return found.name;
               }
          } catch (e) {
               console.warn('Error parsing customDestinations', e);
          }

          return `${currency} Issuer (${address.slice(0, 8)}...)`;
     }

     private async updateBalanceForSide(side: CurrencySideState, currentWallet: any): Promise<void> {
          const requestId = this.nextBalanceRefreshRequest(side);
          const currency = side.currency();
          const issuer = side.issuer();
          const walletAddr = this.walletAddress() || currentWallet?.classicAddress || currentWallet?.address;

          try {
               if (!walletAddr || !currency) {
                    side.balance.set('0');
                    return;
               }

               if (currency === 'XRP') {
                    let xrpBalance = currentWallet?.balance ?? currentWallet?.xrpBalance ?? this.walletManagerService.getSelectedWallet()?.balance ?? '0';
                    if (!this.isCurrentBalanceRefresh(side, requestId, walletAddr, currency, issuer)) return;
                    side.balance.set(xrpBalance);
                    return;
               }

               if (!issuer) {
                    side.balance.set('0');
                    return;
               }

               const cacheKey = `${walletAddr}_${currency}_${issuer}`;
               const cached = this.balanceCache.get(cacheKey);

               if (cached && Date.now() - cached.timestamp < 15000) {
                    const balance = this.extractBalance(cached.data, currency, issuer);
                    if (!this.isCurrentBalanceRefresh(side, requestId, walletAddr, currency, issuer)) return;
                    side.balance.set(balance || '0');
                    return;
               }

               const client = await this.xrplService.getClient();
               if (!this.isCurrentBalanceRefresh(side, requestId, walletAddr, currency, issuer)) return;
               const wallet = await this.utils.getWalletFromAddress(walletAddr);
               if (!this.isCurrentBalanceRefresh(side, requestId, walletAddr, currency, issuer)) return;

               const balanceData =
                    walletAddr === issuer
                         ? await this.xrplService.getTokenBalance(client, wallet.classicAddress, 'validated', '')
                         : await this.xrplService.getAccountLines(client, wallet.classicAddress, 'validated', '');

               if (!this.isCurrentBalanceRefresh(side, requestId, walletAddr, currency, issuer)) return;

               this.balanceCache.set(cacheKey, { data: balanceData, timestamp: Date.now() });

               const balance = this.extractBalance(balanceData, currency, issuer);
               side.balance.set(balance || '0');
          } catch (e) {
               if (!this.isCurrentBalanceRefresh(side, requestId, walletAddr, currency, issuer)) return;
               console.error('Failed to load balance', side.currency(), side.issuer(), e);
               side.balance.set('0');
          }
     }

     private nextBalanceRefreshRequest(side: CurrencySideState): number {
          const requestId = (this.balanceRefreshRequests.get(side) ?? 0) + 1;
          this.balanceRefreshRequests.set(side, requestId);
          return requestId;
     }

     private invalidateBalanceRefresh(side: CurrencySideState): void {
          this.balanceRefreshRequests.set(side, (this.balanceRefreshRequests.get(side) ?? 0) + 1);
     }

     private isCurrentBalanceRefresh(side: CurrencySideState, requestId: number, walletAddress: string, currency: string, issuer: string): boolean {
          const selectedWallet = this.walletManagerService.getSelectedWallet();
          const currentWalletAddress = this.walletAddress() || selectedWallet?.classicAddress || selectedWallet?.address;

          return this.balanceRefreshRequests.get(side) === requestId && currentWalletAddress === walletAddress && side.currency() === currency && side.issuer() === issuer;
     }

     refreshXrpBalance(wallet: any) {
          const walletAddress = wallet?.classicAddress ?? wallet?.address;
          const selectedWallet = this.walletManagerService.getSelectedWallet();
          const currentWalletAddress = this.walletAddress() || selectedWallet?.classicAddress || selectedWallet?.address;
          if (walletAddress && currentWalletAddress && walletAddress !== currentWalletAddress) return;

          if (wallet?.balance) {
               // Update both sides if they are XRP
               if (this.weWant.currency() === 'XRP') this.weWant.balance.set(wallet.balance);
               if (this.weSpend.currency() === 'XRP') this.weSpend.balance.set(wallet.balance);
          }
     }

     private extractBalance(gatewayBalances: any, currency: string, issuer: string): string {
          const result = gatewayBalances?.result || gatewayBalances;
          if (!result) return '0';

          const normalized = this.utils.normalizeCurrencyCode(currency);

          if (Array.isArray(result.lines)) {
               const trustline = result.lines.find((line: any) => line.account === issuer && this.normalizeCurrencyForBalance(line.currency) === this.normalizeCurrencyForBalance(currency));
               return trustline ? this.utils.formatTokenBalance(trustline.balance, 18) : '0';
          }

          if (result.obligations?.[normalized]) {
               return `-${this.utils.formatTokenBalance(result.obligations[normalized], 18)}`;
          }

          if (result.assets?.[issuer]) {
               const asset = result.assets[issuer].find((a: any) => this.utils.normalizeCurrencyCode(a.currency) === normalized);
               if (asset) return this.utils.formatTokenBalance(asset.value, 18);
          }

          if (result.balances?.[issuer]) {
               const bal = result.balances[issuer].find((b: any) => this.utils.normalizeCurrencyCode(b.currency) === normalized);
               if (bal) return this.utils.formatTokenBalance(bal.value, 18);
          }

          return '0';
     }

     private normalizeCurrencyForBalance(currency: string): string {
          if (/^[A-Fa-f0-9]{40}$/.test(currency)) return currency.toUpperCase();
          return currency.length > 3 ? this.utils.encodeIfNeeded(currency).toUpperCase() : currency;
     }

     async refreshBothBalances(currentWallet: any): Promise<void> {
          if (!currentWallet) return;

          await Promise.all([this.updateBalanceForSide(this.weWant, currentWallet), this.updateBalanceForSide(this.weSpend, currentWallet)]);
     }

     getIssuersForCurrency(currency: string): string[] {
          if (!currency || currency === 'XRP') return [];
          return this.knownTrustLinesIssuers()[currency] || [];
     }

     reset() {
          this.weWant.currency.set('');
          this.weWant.issuer.set('');
          this.weWant.issuers.set([]);
          this.weWant.balance.set('0');

          this.weSpend.currency.set('');
          this.weSpend.issuer.set('');
          this.weSpend.issuers.set([]);
          this.weSpend.balance.set('0');
     }
}

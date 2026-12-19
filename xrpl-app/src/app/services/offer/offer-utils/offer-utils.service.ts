import { computed, inject, Injectable } from '@angular/core';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { OfferStoreService } from '../offer-store/offer-store.service';
import { OfferTransactionViewModelService } from '../offer-transaction-view-model/offer-transaction-view-model.service';
import * as xrpl from 'xrpl';
import BigNumber from 'bignumber.js';
import { AppConstants } from '../../../core/app.constants';
import { OfferCurrencyService } from '../offer-currency/offer-currency.service';
import { XrplService } from '../../xrpl-services/xrpl.service';
import { ToastService } from '../../utils/toast/toast.service';

@Injectable({
     providedIn: 'root',
})
export class OfferUtilsService {
     public readonly offerStoreService = inject(OfferStoreService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly utilsService = inject(UtilsService);
     public readonly offerCurrency = inject(OfferCurrencyService);
     public readonly offerTransactionViewModelService = inject(OfferTransactionViewModelService);
     public readonly xrplService = inject(XrplService);
     public readonly toastService = inject(ToastService);
     private amountTimeout: ReturnType<typeof setTimeout> | null = null;
     private isUpdatingExchange = false;
     private isInternalUpdate = false;
     private quoteRequestId = 0;
     private orderBookRequestId = 0;
     private readonly orderBookCache = new Map<string, { timestamp: number; stats: any; pair: string }>();

     async invertOrder(): Promise<void> {
          // Prevent any recalculation during invert
          if (this.amountTimeout) {
               clearTimeout(this.amountTimeout);
               this.amountTimeout = null;
          }

          // Store current values
          const tempCurr = this.offerStoreService.weWantCurrency();
          const tempIss = this.offerStoreService.weWantIssuer();
          const tempAmt = this.offerStoreService.weWantAmount();

          const spendCurr = this.offerStoreService.weSpendCurrency();
          const spendIss = this.offerStoreService.weSpendIssuer();
          const spendAmt = this.offerStoreService.weSpendAmount();

          // Swap values in store - do this synchronously
          this.offerStoreService.setField('weWantCurrency', spendCurr);
          this.offerStoreService.setField('weSpendCurrency', tempCurr);
          this.offerStoreService.setField('weWantIssuer', spendCurr === 'XRP' ? '' : spendIss);
          this.offerStoreService.setField('weSpendIssuer', tempCurr === 'XRP' ? '' : tempIss);
          this.offerStoreService.setField('weWantAmount', spendAmt);
          this.offerStoreService.setField('weSpendAmount', tempAmt || '');

          const currentWallet = this.offerTransactionViewModelService.walletManagerService.getSelectedWallet();

          if (currentWallet) {
               try {
                    await this.offerCurrency.selectWeWantCurrency(spendCurr, currentWallet);
                    await this.offerCurrency.selectWeSpendCurrency(tempCurr, currentWallet);
                    if (spendCurr !== 'XRP' && spendIss) {
                         await this.offerCurrency.selectWeWantIssuer(spendIss, currentWallet);
                    }
                    if (tempCurr !== 'XRP' && tempIss) {
                         await this.offerCurrency.selectWeSpendIssuer(tempIss, currentWallet);
                    }
               } catch (error) {
                    console.error('Error during invert currency update:', error);
               }
          }
     }

     getExistingOffers(accountObjects: xrpl.AccountObjectsResponse, classicAddress: string): any[] {
          const objects = accountObjects.result?.account_objects ?? accountObjects.result.account_objects ?? [];
          const offers = objects.filter((obj: any) => obj.LedgerEntryType === 'Offer' && obj.Account === classicAddress);

          const mapped = offers.map((obj: any): any => {
               let takerGetsUI: string = '';
               let takerPaysUI: string = '';

               const tg = obj.TakerGets;
               const tp = obj.TakerPays;

               if (typeof tg === 'string') {
                    takerGetsUI = String(xrpl.dropsToXrp(tg));
               } else if (tg?.value) {
                    const currency = this.utilsService.normalizeCurrencyCode(tg.currency);
                    takerGetsUI = `${tg.value} ${currency} ${tg.issuer || ''}`;
               }

               if (typeof tp === 'string') {
                    takerPaysUI = String(xrpl.dropsToXrp(tp));
               } else if (tp?.value) {
                    const currency = this.utilsService.normalizeCurrencyCode(tp.currency);
                    takerPaysUI = `${tp.value} ${currency} ${tp.issuer || ''}`;
               }

               return {
                    LedgerEntryType: obj.LedgerEntryType,
                    Account: obj.Account,
                    TakerGets: takerGetsUI,
                    TakerPays: takerPaysUI,
                    Flags: obj.Flags,
                    BookDirectory: obj.BookDirectory,
                    TxHash: obj.index,
                    Sequence: obj.Sequence,
               };
          });

          this.offerStoreService.setField('existingOffers', mapped);
          return mapped;
     }

     async fetchOrderBook(client: xrpl.Client, wallet: xrpl.Wallet, forceRefresh = false): Promise<void> {
          if (!client || !wallet) {
               console.warn('Cannot fetch order book: missing client or wallet');
               return;
          }

          this.txUiService.clearAllOptionsAndMessages();
          const requestId = ++this.orderBookRequestId;
          this.offerStoreService.setField('isOrderBookLoading', true);

          try {
               const weWantCurr = this.offerStoreService.weWantCurrency();
               const weSpendCurr = this.offerStoreService.weSpendCurrency();
               const weWantIssuer = this.offerStoreService.weWantIssuer();
               const weSpendIssuer = this.offerStoreService.weSpendIssuer();

               console.log(`fetchOrderBook - weWantCurr: ${weWantCurr}, weSpendCurr: ${weSpendCurr}`);

               if (!weWantCurr || !weSpendCurr) {
                    this.offerStoreService.setField('orderBookStats', this.getEmptyStats());
                    this.offerStoreService.setField('orderBookPair', '');
                    this.offerStoreService.setField('isOrderBookLoading', false);
                    return;
               }

               const wantIsXrp = weWantCurr === AppConstants.XRP_CURRENCY;
               const spendIsXrp = weSpendCurr === AppConstants.XRP_CURRENCY;
               if ((!wantIsXrp && !weWantIssuer) || (!spendIsXrp && !weSpendIssuer)) {
                    this.offerStoreService.setField('orderBookStats', this.getEmptyStats());
                    this.offerStoreService.setField('orderBookPair', '');
                    this.toastService.error('Select an issuer for each issued currency.', AppConstants.TOAST.ERROR);
                    this.offerStoreService.setField('isOrderBookLoading', false);
                    return;
               }

               const sameAsset =
                    weWantCurr.toUpperCase() === weSpendCurr.toUpperCase() &&
                    (wantIsXrp || weWantIssuer.toLowerCase() === weSpendIssuer.toLowerCase());
               if (sameAsset) {
                    console.warn('Cannot fetch order book for the same asset');
                    this.offerStoreService.setField('orderBookStats', this.getEmptyStats());
                    this.offerStoreService.setField('orderBookPair', '');
                    this.toastService.error('Choose two different assets to fetch an order book.', AppConstants.TOAST.ERROR);
                     this.offerStoreService.setField('isOrderBookLoading', false);
                    return;
               }

               const displayPair = `${this.utilsService.decodeIfNeeded(weWantCurr)}/${this.utilsService.decodeIfNeeded(weSpendCurr)}`;
               const cacheKey = `${displayPair}:${weWantIssuer}:${weSpendIssuer}`;
               const cached = this.orderBookCache.get(cacheKey);
               if (!forceRefresh && cached && Date.now() - cached.timestamp < 4000) {
                     if (requestId === this.orderBookRequestId) {
                          this.offerStoreService.setField('orderBookPair', cached.pair);
                          this.offerStoreService.setField('orderBookStats', cached.stats);
                          this.offerStoreService.setField('isOrderBookLoading', false);
                     }
                     return;
               }

               const we_want: any =
                    weWantCurr === AppConstants.XRP_CURRENCY
                         ? { currency: 'XRP' }
                         : {
                                currency: this.utilsService.encodeIfNeeded(weWantCurr),
                                issuer: weWantIssuer,
                           };

               const we_spend: any =
                    weSpendCurr === AppConstants.XRP_CURRENCY
                         ? { currency: 'XRP' }
                         : {
                                currency: this.utilsService.encodeIfNeeded(weSpendCurr),
                                issuer: weSpendIssuer,
                           };

               console.log(`we_want: ${JSON.stringify(we_want)}, we_spend: ${JSON.stringify(we_spend)}`);

               // Add value only if provided
               if (this.offerStoreService.weWantAmount()) {
                    we_want.value = this.offerStoreService.weWantAmount();
               }
               if (this.offerStoreService.weSpendAmount()) {
                    we_spend.value = this.offerStoreService.weSpendAmount();
               }

               const displayWeWant = this.utilsService.decodeIfNeeded(we_want.currency);
               const displayWeSpend = this.utilsService.decodeIfNeeded(we_spend.currency);

               const [forwardBook, reverseBook] = await Promise.all([
                    client.request({
                         command: 'book_offers',
                         taker: wallet.classicAddress,
                         ledger_index: 'current',
                         taker_gets: we_want,
                         taker_pays: we_spend,
                         limit: 200,
                    }),
                    client.request({
                         command: 'book_offers',
                         taker: wallet.classicAddress,
                         ledger_index: 'current',
                         taker_gets: we_spend,
                         taker_pays: we_want,
                         limit: 200,
                    }),
               ]);

               const forwardOffers = forwardBook.result.offers || [];
               const reverseOffers = reverseBook.result.offers || [];
               if (requestId !== this.orderBookRequestId) return;
               const pair = `${displayWeWant}/${displayWeSpend}`;
               const stats = this.computeOrderBookStats(forwardOffers, reverseOffers, displayWeWant, displayWeSpend);
               this.orderBookCache.set(`${displayPair}:${weWantIssuer}:${weSpendIssuer}`, { timestamp: Date.now(), stats, pair });
               this.offerStoreService.setField('orderBookPair', pair);
               this.offerStoreService.setField('orderBookStats', stats);
               this.offerStoreService.setField('isOrderBookLoading', false);
          } catch (error: any) {
               console.error('Error in fetchOrderBook:', error);
               // Don't show error toast for "No such market" - it's expected for some pairs
               if (!error.message?.includes('No such market')) {
                    this.toastService.error(error.message || 'Failed to fetch order book', AppConstants.TOAST.ERROR);
               }
               this.offerStoreService.setField('orderBookStats', this.getEmptyStats());
               this.offerStoreService.setField('orderBookPair', '');
                this.offerStoreService.setField('isOrderBookLoading', false);
          }
     }

     private computeOrderBookStats(forwardOffers: any[], reverseOffers: any[], wantCurrency: string, spendCurrency: string) {
          const amountValue = (amount: any): number => {
               const value = typeof amount === 'string' ? Number(xrpl.dropsToXrp(amount)) : Number(amount?.value);
               return Number.isFinite(value) ? value : 0;
          };
          const offers = forwardOffers
               .map(offer => {
                    const want = amountValue(offer.TakerGets);
                    const spend = amountValue(offer.TakerPays);
                    return { want, spend, rate: spend > 0 ? want / spend : 0 };
               })
               .filter(offer => offer.want > 0 && offer.spend > 0)
               .sort((a, b) => b.rate - a.rate);
          const reverse = reverseOffers
               .map(offer => {
                    const spend = amountValue(offer.TakerGets);
                    const want = amountValue(offer.TakerPays);
                    return { want, spend, rate: want > 0 ? spend / want : 0 };
               })
               .filter(offer => offer.want > 0 && offer.spend > 0);

          if (offers.length === 0) {
               return this.getEmptyStats();
          }

          const totalWant = offers.reduce((total, offer) => total + offer.want, 0);
          const totalSpend = offers.reduce((total, offer) => total + offer.spend, 0);
          const rates = offers.map(offer => offer.rate);
          const meanRate = rates.reduce((total, rate) => total + rate, 0) / rates.length;
          const variance = rates.reduce((total, rate) => total + (rate - meanRate) ** 2, 0) / rates.length;
          const bestRate = offers[0].rate;

          let depthWant = 0;
          let depthSpend = 0;
          for (const offer of offers) {
               if (offer.rate < bestRate * 0.7) break;
               depthWant += offer.want;
               depthSpend += offer.spend;
          }

          let remainingSpend = 15;
          let executionWant = 0;
          let executionSpend = 0;
          for (const offer of offers) {
               if (remainingSpend <= 0) break;
               const usedSpend = Math.min(remainingSpend, offer.spend);
               executionWant += usedSpend * offer.rate;
               executionSpend += usedSpend;
               remainingSpend -= usedSpend;
          }

          const bestReverseRate = reverse.length > 0 ? Math.max(...reverse.map(offer => offer.rate)) : 0;
          const comparableReverseRate = bestReverseRate > 0 ? 1 / bestReverseRate : 0;
          const spread = comparableReverseRate > 0 ? Math.abs(bestRate - comparableReverseRate) : 0;
          const midpoint = comparableReverseRate > 0 ? (bestRate + comparableReverseRate) / 2 : 0;
          const reverseWantDepth = reverse.reduce((total, offer) => total + offer.want, 0);
          const liquidityRatio = reverseWantDepth > 0 ? totalWant / reverseWantDepth : 0;

          return {
               vwap: (totalWant / totalSpend).toFixed(8),
               simpleAvg: meanRate.toFixed(8),
               bestRate: bestRate.toFixed(8),
               spread: comparableReverseRate > 0 ? spread.toFixed(8) : 'N/A',
               spreadPercent: midpoint > 0 ? ((spread / midpoint) * 100).toFixed(2) : 'N/A',
               liquidityRatio: reverseWantDepth > 0 ? liquidityRatio.toFixed(2) : 'N/A',
               depth: `${depthWant.toFixed(2)} ${wantCurrency} for ${depthSpend.toFixed(2)} ${spendCurrency}`,
               execution: remainingSpend > 0 ? `Insufficient liquidity (${executionWant.toFixed(2)} ${wantCurrency} for ${executionSpend.toFixed(2)} ${spendCurrency})` : `Receive ${executionWant.toFixed(2)} ${wantCurrency} for 15 ${spendCurrency}`,
               volatility: `${Math.sqrt(variance).toFixed(8)} (${meanRate > 0 ? ((Math.sqrt(variance) / meanRate) * 100).toFixed(2) : '0.00'}%)`,
          };
     }

     private getEmptyStats() {
          return {
               vwap: '0',
               simpleAvg: '0',
               bestRate: '0',
               spread: 'N/A',
               spreadPercent: 'N/A',
               liquidityRatio: 'N/A',
               depth: 'N/A',
               execution: 'N/A',
               volatility: 'N/A',
          };
     }

     onWeSpendAmountChange(): void {
          if (this.isInternalUpdate) return;
          this.offerStoreService.setField('isQuoteStale', true);
          const requestId = ++this.quoteRequestId;
          if (this.amountTimeout) clearTimeout(this.amountTimeout);
          this.amountTimeout = setTimeout(() => this.calculateFromSpend(requestId), 500);
     }

     onWeWantAmountChange(): void {
          if (this.isInternalUpdate) return;
          this.offerStoreService.setField('isQuoteStale', true);
          const requestId = ++this.quoteRequestId;
          if (this.amountTimeout) clearTimeout(this.amountTimeout);
          this.amountTimeout = setTimeout(() => this.calculateFromWant(requestId), 500);
     }

     private async calculateFromSpend(requestId?: number): Promise<void> {
          if (this.isUpdatingExchange) return;
          if (requestId !== undefined && requestId !== this.quoteRequestId) return;
          this.offerStoreService.setField('isQuoteLoading', true);

          const weSpendAmt = this.offerStoreService.weSpendAmount();
          if (!weSpendAmt || Number.parseFloat(weSpendAmt) <= 0) {
               this.isInternalUpdate = true;
               this.offerStoreService.setField('weWantAmount', '0');
               this.isInternalUpdate = false;
               this.offerStoreService.setField('isQuoteLoading', false);
               this.offerStoreService.setField('isQuoteStale', false);
               return;
          }

          const weSpendCurr = this.offerStoreService.weSpendCurrency();
          const weWantCurr = this.offerStoreService.weWantCurrency();

          if (weSpendCurr === 'XRP' && weWantCurr !== 'XRP') {
               await this.updateTokenBalanceAndExchange(); // spend XRP → want token
          } else if (weSpendCurr !== 'XRP' && weWantCurr === 'XRP') {
               await this.calculateSpendTokenForXRP(); // spend token → want XRP
          } else {
               await this.updateTokenBalanceAndExchange(); // both non‑XRP or both XRP (invalid pair)
          }
     }

     private async calculateFromWant(requestId?: number): Promise<void> {
          if (this.isUpdatingExchange) return;
          if (requestId !== undefined && requestId !== this.quoteRequestId) return;
          this.offerStoreService.setField('isQuoteLoading', true);

          const weWantAmt = this.offerStoreService.weWantAmount();
          if (!weWantAmt || Number.parseFloat(weWantAmt) <= 0) {
               this.isInternalUpdate = true;
               this.offerStoreService.setField('weSpendAmount', '0');
               this.isInternalUpdate = false;
               this.offerStoreService.setField('isQuoteLoading', false);
               this.offerStoreService.setField('isQuoteStale', false);
               return;
          }

          const weSpendCurr = this.offerStoreService.weSpendCurrency();
          const weWantCurr = this.offerStoreService.weWantCurrency();

          if (weWantCurr === 'XRP' && weSpendCurr !== 'XRP') {
               await this.updateTokenBalanceAndExchangeReverse(); // want XRP → spend token
          } else if (weWantCurr !== 'XRP' && weSpendCurr === 'XRP') {
               await this.calculateWantTokenForXRP(); // want token → spend XRP
          } else {
               await this.updateTokenBalanceAndExchangeReverse(); // both non‑XRP or both XRP
          }
     }

     private async calculateSpendTokenForXRP(): Promise<void> {
          if (this.isUpdatingExchange) return;

          const spendAmount = this.offerStoreService.weSpendAmount();
          if (!spendAmount || Number.parseFloat(spendAmount) <= 0) {
               this.isInternalUpdate = true;
               this.offerStoreService.setField('weWantAmount', '0');
               this.isInternalUpdate = false;
               return;
          }

          this.isUpdatingExchange = true;

          try {
               const wallet = this.offerTransactionViewModelService.walletManagerService.getSelectedWallet();
               if (!wallet) return;

               const weWantCurr = this.offerStoreService.weWantCurrency();
               const weSpendCurr = this.offerStoreService.weSpendCurrency();
               const weSpendIssuer = this.offerStoreService.weSpendIssuer();

               const takerGets =
                    weWantCurr === 'XRP'
                         ? { currency: 'XRP', value: '0' }
                         : {
                                currency: weWantCurr,
                                issuer: this.offerStoreService.weWantIssuer(),
                                value: '0',
                           };

               const takerPays =
                    weSpendCurr === 'XRP'
                         ? { currency: 'XRP', value: spendAmount }
                         : {
                                currency: weSpendCurr,
                                issuer: weSpendIssuer,
                                value: spendAmount,
                           };

               const client = await this.getClient();
               if (!client) return;

               const orderBook = await client.request({
                    command: 'book_offers',
                    taker_gets: takerGets,
                    taker_pays: takerPays,
                    limit: 400,
                    ledger_index: 'current',
                    taker: wallet.classicAddress,
               });

               const allOffers = orderBook.result.offers || [];

               if (allOffers.length === 0) {
                    const ammQuote = await this.quoteAmmTokenForXrp(client, spendAmount);
                    this.isInternalUpdate = true;
                    this.offerStoreService.setField('weWantAmount', ammQuote ?? '0');
                    this.isInternalUpdate = false;
                    this.offerStoreService.setField('insufficientLiquidityWarning', ammQuote === null);
                    return;
               }

               allOffers.sort((a: any, b: any) => {
                    const rateA = new BigNumber(this.utilsService.normalizeAmount(a.TakerGets)).dividedBy(this.utilsService.normalizeAmount(a.TakerPays));
                    const rateB = new BigNumber(this.utilsService.normalizeAmount(b.TakerGets)).dividedBy(this.utilsService.normalizeAmount(b.TakerPays));
                    return rateA.minus(rateB).toNumber();
               });

               let remainingSpend = new BigNumber(spendAmount);
               let totalReceived = new BigNumber(0);

               for (const offer of allOffers) {
                    if (remainingSpend.lte(0)) break;

                    const pays = new BigNumber(this.utilsService.normalizeAmount(offer.TakerPays));
                    const gets = new BigNumber(this.utilsService.normalizeAmount(offer.TakerGets));

                    if (pays.isZero()) continue;

                    const useSpend = BigNumber.min(remainingSpend, pays);
                    const received = useSpend.multipliedBy(gets).dividedBy(pays);
                    totalReceived = totalReceived.plus(received);
                    remainingSpend = remainingSpend.minus(useSpend);
               }

               const roundedAmount = this.utilsService.roundAmount(totalReceived.toNumber(), weWantCurr, 6);

               // Use internal update flag to prevent circular calculation
               this.isInternalUpdate = true;
               this.offerStoreService.setField('weWantAmount', roundedAmount);
               this.isInternalUpdate = false;

               this.offerStoreService.setField('insufficientLiquidityWarning', remainingSpend.gt(0));
          } catch (error) {
               console.error('Error in calculateSpendTokenForXRP:', error);
               this.isInternalUpdate = true;
               this.offerStoreService.setField('weWantAmount', '0');
               this.isInternalUpdate = false;
          } finally {
               this.isUpdatingExchange = false;
               this.offerStoreService.setField('isQuoteLoading', false);
               this.offerStoreService.setField('isQuoteStale', false);
          }
     }

     private async calculateWantTokenForXRP(): Promise<void> {
          if (this.isUpdatingExchange) return;

          const wantAmount = this.offerStoreService.weWantAmount();
          if (!wantAmount || Number.parseFloat(wantAmount) <= 0) {
               this.isInternalUpdate = true;
               this.offerStoreService.setField('weSpendAmount', '0');
               this.isInternalUpdate = false;
               return;
          }

          this.isUpdatingExchange = true;

          try {
               const wallet = this.offerTransactionViewModelService.walletManagerService.getSelectedWallet();
               if (!wallet) return;

               const weWantCurr = this.offerStoreService.weWantCurrency();
               const weSpendCurr = this.offerStoreService.weSpendCurrency();
               const weWantIssuer = this.offerStoreService.weWantIssuer();

               const takerGets =
                    weWantCurr === 'XRP'
                         ? { currency: 'XRP', value: wantAmount }
                         : {
                                currency: weWantCurr,
                                issuer: weWantIssuer,
                                value: wantAmount,
                           };

               const takerPays =
                    weSpendCurr === 'XRP'
                         ? { currency: 'XRP', value: '0' }
                         : {
                                currency: weSpendCurr,
                                issuer: this.offerStoreService.weSpendIssuer(),
                                value: '0',
                           };

               const client = await this.getClient();
               if (!client) return;

               const orderBook = await client.request({
                    command: 'book_offers',
                    taker_gets: takerGets,
                    taker_pays: takerPays,
                    limit: 400,
                    ledger_index: 'current',
                    taker: wallet.classicAddress,
               });

               const allOffers = orderBook.result.offers || [];

               if (allOffers.length === 0) {
                    const ammQuote = await this.quoteXrpForToken(client, wantAmount);
                    this.isInternalUpdate = true;
                    this.offerStoreService.setField('weSpendAmount', ammQuote ?? '0');
                    this.isInternalUpdate = false;
                    this.offerStoreService.setField('insufficientLiquidityWarning', ammQuote === null);
                    return;
               }

               allOffers.sort((a: any, b: any) => {
                    const rateA = new BigNumber(this.utilsService.normalizeAmount(a.TakerPays)).dividedBy(this.utilsService.normalizeAmount(a.TakerGets));
                    const rateB = new BigNumber(this.utilsService.normalizeAmount(b.TakerPays)).dividedBy(this.utilsService.normalizeAmount(b.TakerGets));
                    return rateA.minus(rateB).toNumber();
               });

               let remainingReceive = new BigNumber(wantAmount);
               let totalPay = new BigNumber(0);

               for (const offer of allOffers) {
                    if (remainingReceive.lte(0)) break;

                    const availableReceive = new BigNumber(this.utilsService.normalizeAmount(offer.TakerGets));
                    const payForThis = new BigNumber(this.utilsService.normalizeAmount(offer.TakerPays));

                    if (availableReceive.isZero()) continue;

                    const rate = payForThis.dividedBy(availableReceive);
                    const useReceive = BigNumber.min(remainingReceive, availableReceive);
                    const requiredPay = useReceive.multipliedBy(rate);
                    totalPay = totalPay.plus(requiredPay);
                    remainingReceive = remainingReceive.minus(useReceive);
               }

               const roundedAmount = this.utilsService.roundAmount(totalPay.toNumber(), weSpendCurr, 6);

               // Use internal update flag to prevent circular calculation
               this.isInternalUpdate = true;
               this.offerStoreService.setField('weSpendAmount', roundedAmount);
               this.isInternalUpdate = false;

               this.offerStoreService.setField('insufficientLiquidityWarning', remainingReceive.gt(0));
          } catch (error) {
               console.error('Error in calculateWantTokenForXRP:', error);
               this.isInternalUpdate = true;
               this.offerStoreService.setField('weSpendAmount', '0');
               this.isInternalUpdate = false;
          } finally {
               this.isUpdatingExchange = false;
               this.offerStoreService.setField('isQuoteLoading', false);
               this.offerStoreService.setField('isQuoteStale', false);
          }
     }

     async updateTokenBalanceAndExchange(): Promise<void> {
          if (this.isUpdatingExchange) return;

          const weSpendAmt = this.offerStoreService.weSpendAmount();
          if (!weSpendAmt || Number.parseFloat(weSpendAmt) <= 0) {
               this.isInternalUpdate = true;
               this.offerStoreService.setField('weWantAmount', '0');
               this.isInternalUpdate = false;
               return;
          }

          this.isUpdatingExchange = true;

          try {
               const wallet = this.offerTransactionViewModelService.walletManagerService.getSelectedWallet();
               if (!wallet) return;

               const weWantCurr = this.offerStoreService.weWantCurrency();
               const weSpendCurr = this.offerStoreService.weSpendCurrency();

               if (!weWantCurr || !weSpendCurr) return;

               const weWant: any =
                    weWantCurr === 'XRP'
                         ? { currency: 'XRP', value: '0' }
                         : {
                                currency: weWantCurr.length > 3 ? this.utilsService.encodeCurrencyCode(weWantCurr) : weWantCurr,
                                issuer: this.offerStoreService.weWantIssuer(),
                                value: '0',
                           };

               const weSpend: any =
                    weSpendCurr === 'XRP'
                         ? { currency: 'XRP', value: weSpendAmt }
                         : {
                                currency: weSpendCurr.length > 3 ? this.utilsService.encodeCurrencyCode(weSpendCurr) : weSpendCurr,
                                issuer: this.offerStoreService.weSpendIssuer(),
                                value: weSpendAmt,
                           };

               const client = await this.getClient();
               if (!client) return;

               const orderBook = await client.request({
                    command: 'book_offers',
                    taker_gets: weWant,
                    taker_pays: weSpend,
                    limit: 400,
                    ledger_index: 'current',
                    taker: wallet.classicAddress,
               });

               const allOffers = orderBook.result.offers || [];

               if (allOffers.length === 0) {
                    const ammQuote = await this.quoteAmmTokenForXrp(client, weSpendAmt);
                    this.isInternalUpdate = true;
                    this.offerStoreService.setField('weWantAmount', ammQuote ?? '0');
                    this.isInternalUpdate = false;
                    this.offerStoreService.setField('insufficientLiquidityWarning', ammQuote === null);
                    return;
               }

               allOffers.sort((a: any, b: any) => {
                    const rateA = new BigNumber(this.utilsService.normalizeAmount(a.TakerGets)).dividedBy(this.utilsService.normalizeAmount(a.TakerPays));
                    const rateB = new BigNumber(this.utilsService.normalizeAmount(b.TakerGets)).dividedBy(this.utilsService.normalizeAmount(b.TakerPays));
                    return rateA.minus(rateB).toNumber();
               });

               let remaining = new BigNumber(weSpendAmt);
               let totalReceived = new BigNumber(0);

               for (const offer of allOffers) {
                    if (remaining.lte(0)) break;

                    const pays = new BigNumber(this.utilsService.normalizeAmount(offer.TakerPays));
                    const gets = new BigNumber(this.utilsService.normalizeAmount(offer.TakerGets));

                    if (pays.isZero()) continue;

                    const use = BigNumber.min(remaining, pays);
                    const received = use.multipliedBy(gets).dividedBy(pays);
                    totalReceived = totalReceived.plus(received);
                    remaining = remaining.minus(use);
               }

               // Round based on currency type
               const roundedAmount = this.utilsService.roundAmount(totalReceived.toNumber(), weWantCurr, 6);

               this.isInternalUpdate = true;
               this.offerStoreService.setField('weWantAmount', roundedAmount);
               this.isInternalUpdate = false;
               this.offerStoreService.setField('insufficientLiquidityWarning', remaining.gt(0));
          } catch (error: any) {
               console.error('Error in calculateWantTokenForXRP:', error);
               this.isInternalUpdate = true;
               this.offerStoreService.setField('weSpendAmount', '0');
               this.isInternalUpdate = false;
          } finally {
               this.isUpdatingExchange = false;
               this.offerStoreService.setField('isQuoteLoading', false);
               this.offerStoreService.setField('isQuoteStale', false);
          }
     }

     async updateTokenBalanceAndExchangeReverse(): Promise<void> {
          if (this.isUpdatingExchange) return;

          const weWantAmt = this.offerStoreService.weWantAmount();
          if (!weWantAmt || Number.parseFloat(weWantAmt) <= 0) {
               this.isInternalUpdate = true;
               this.offerStoreService.setField('weSpendAmount', '0');
               this.isInternalUpdate = false;
               return;
          }

          this.isUpdatingExchange = true;

          try {
               const wallet = this.offerTransactionViewModelService.walletManagerService.getSelectedWallet();
               if (!wallet) return;

               const weWantCurr = this.offerStoreService.weWantCurrency();
               const weSpendCurr = this.offerStoreService.weSpendCurrency();

               if (!weWantCurr || !weSpendCurr) return;

               const weWant: any =
                    weWantCurr === 'XRP'
                         ? { currency: 'XRP', value: weWantAmt }
                         : {
                                currency: weWantCurr.length > 3 ? this.utilsService.encodeCurrencyCode(weWantCurr) : weWantCurr,
                                issuer: this.offerStoreService.weWantIssuer(),
                                value: weWantAmt,
                           };

               const weSpend: any =
                    weSpendCurr === 'XRP'
                         ? { currency: 'XRP', value: '0' }
                         : {
                                currency: weSpendCurr.length > 3 ? this.utilsService.encodeCurrencyCode(weSpendCurr) : weSpendCurr,
                                issuer: this.offerStoreService.weSpendIssuer(),
                                value: '0',
                           };

               const client = await this.getClient();
               if (!client) return;

               const orderBook = await client.request({
                    command: 'book_offers',
                    taker_gets: weWant,
                    taker_pays: weSpend,
                    limit: 400,
                    ledger_index: 'current',
                    taker: wallet.classicAddress,
               });

               const allOffers = orderBook.result.offers || [];

               if (allOffers.length === 0) {
                    const ammQuote = await this.quoteXrpForToken(client, weWantAmt);
                    this.isInternalUpdate = true;
                    this.offerStoreService.setField('weSpendAmount', ammQuote ?? '0');
                    this.isInternalUpdate = false;
                    this.offerStoreService.setField('insufficientLiquidityWarning', ammQuote === null);
                    return;
               }

               allOffers.sort((a: any, b: any) => {
                    const rateA = new BigNumber(this.utilsService.normalizeAmount(a.TakerPays)).dividedBy(this.utilsService.normalizeAmount(a.TakerGets));
                    const rateB = new BigNumber(this.utilsService.normalizeAmount(b.TakerPays)).dividedBy(this.utilsService.normalizeAmount(b.TakerGets));
                    return rateA.minus(rateB).toNumber();
               });

               let remainingReceive = new BigNumber(weWantAmt);
               let totalPay = new BigNumber(0);

               for (const offer of allOffers) {
                    if (remainingReceive.lte(0)) break;

                    const availableReceive = new BigNumber(this.utilsService.normalizeAmount(offer.TakerGets));
                    const payForThis = new BigNumber(this.utilsService.normalizeAmount(offer.TakerPays));

                    if (availableReceive.isZero()) continue;

                    const rate = payForThis.dividedBy(availableReceive);
                    const useReceive = BigNumber.min(remainingReceive, availableReceive);
                    const requiredPay = useReceive.multipliedBy(rate);
                    totalPay = totalPay.plus(requiredPay);
                    remainingReceive = remainingReceive.minus(useReceive);
               }

               // Round based on currency type
               const roundedAmount = this.utilsService.roundAmount(totalPay.toNumber(), weSpendCurr, 6);

               this.isInternalUpdate = true;
               this.offerStoreService.setField('weSpendAmount', roundedAmount);
               this.isInternalUpdate = false;
               this.offerStoreService.setField('insufficientLiquidityWarning', remainingReceive.gt(0));
          } catch (error: any) {
               console.error('Error in updateTokenBalanceAndExchangeReverse:', error);
               this.isInternalUpdate = true;
               this.offerStoreService.setField('weSpendAmount', '0');
               this.isInternalUpdate = false;
          } finally {
               this.isUpdatingExchange = false;
               this.offerStoreService.setField('isQuoteLoading', false);
               this.offerStoreService.setField('isQuoteStale', false);
          }
     }

     private async getClient(): Promise<xrpl.Client | null> {
          try {
               return await this.xrplService.getClient();
          } catch {
               return null;
          }
     }

     private async getAmmReserves(client: xrpl.Client): Promise<{ token: BigNumber; xrp: BigNumber; feeRate: BigNumber } | null> {
          const currency = this.offerStoreService.weWantCurrency();
          const issuer = this.offerStoreService.weWantIssuer();
          if (!currency || currency === 'XRP' || !issuer || this.offerStoreService.weSpendCurrency() !== 'XRP') {
               return null;
          }

          const response = await this.xrplService.getAMMInfo(
               client,
               { currency: this.utilsService.encodeIfNeeded(currency), issuer },
               { currency: 'XRP' },
               undefined,
               'validated'
          );
          const amm = response?.result?.amm;
          if (!amm) return null;

          const xrpAmount = typeof amm.amount === 'string' ? amm.amount : amm.amount2;
          const tokenAmount = typeof amm.amount === 'string' ? amm.amount2 : amm.amount;
          const xrpReserve = new BigNumber(this.utilsService.normalizeAmount(xrpAmount));
          const tokenReserve = new BigNumber(this.utilsService.normalizeAmount(tokenAmount));
          const tradingFee = new BigNumber(amm.trading_fee ?? 0);
          const feeRate = tradingFee.dividedBy(100_000);

          if (!xrpReserve.isFinite() || !tokenReserve.isFinite() || xrpReserve.lte(0) || tokenReserve.lte(0) || !feeRate.isFinite() || feeRate.lt(0) || feeRate.gte(1)) {
               return null;
          }

          return { token: tokenReserve, xrp: xrpReserve, feeRate };
     }

     private async quoteAmmTokenForXrp(client: xrpl.Client, xrpInput: string): Promise<string | null> {
          const reserves = await this.getAmmReserves(client);
          if (!reserves) return null;

          const effectiveInput = new BigNumber(xrpInput).multipliedBy(new BigNumber(1).minus(reserves.feeRate));
          const tokenOutput = reserves.token.multipliedBy(effectiveInput).dividedBy(reserves.xrp.plus(effectiveInput));
          return this.utilsService.roundAmount(tokenOutput.toNumber(), this.offerStoreService.weWantCurrency(), 6);
     }

     private async quoteXrpForToken(client: xrpl.Client, tokenOutput: string): Promise<string | null> {
          const reserves = await this.getAmmReserves(client);
          if (!reserves) return null;

          const desiredOutput = new BigNumber(tokenOutput);
          if (desiredOutput.gte(reserves.token)) return null;

          const effectiveInput = reserves.xrp.multipliedBy(desiredOutput).dividedBy(reserves.token.minus(desiredOutput));
          const xrpInput = effectiveInput.dividedBy(new BigNumber(1).minus(reserves.feeRate));
          return this.utilsService.roundAmount(xrpInput.toNumber(), 'XRP', 6);
     }

     private computeBidAskSpread(tokenXrpOffers: any[], xrpTokenOffers: any[]) {
          let bestTokenXrp = 0;
          if (tokenXrpOffers.length > 0) {
               const o = tokenXrpOffers[0];
               const getsValue = o.TakerGets?.value ? Number.parseFloat(o.TakerGets.value) : Number.parseFloat(o.TakerGets) / 1_000_000;
               const paysValue = o.TakerPays?.value ? Number.parseFloat(o.TakerPays.value) : Number.parseFloat(o.TakerPays) / 1_000_000;
               bestTokenXrp = getsValue / paysValue;
          }
          let bestXrpToken = 0;
          if (xrpTokenOffers.length > 0) {
               const o = xrpTokenOffers[0];
               const getsValue = o.TakerGets?.value ? Number.parseFloat(o.TakerGets.value) : Number.parseFloat(o.TakerGets) / 1_000_000;
               const paysValue = o.TakerPays?.value ? Number.parseFloat(o.TakerPays.value) : Number.parseFloat(o.TakerPays) / 1_000_000;
               bestXrpToken = getsValue / paysValue;
          }
          const bestXrpTokenInverse = bestXrpToken > 0 ? 1 / bestXrpToken : 0;
          const spread = bestTokenXrp > 0 && bestXrpToken > 0 ? Math.abs(bestTokenXrp - bestXrpTokenInverse) : 0;
          const midPrice = bestTokenXrp > 0 && bestXrpToken > 0 ? (bestTokenXrp + bestXrpTokenInverse) / 2 : 0;
          const spreadPercent = midPrice > 0 ? (spread / midPrice) * 100 : 0;
          return { spread, spreadPercent, bestTokenXrp, bestXrpToken };
     }

     computeAverageExchangeRateBothWays(offers: any[], tradeSizeXRP = 15) {
          let totalPays = 0;
          let totalGets = 0;
          const forwardRates = [];
          const inverseRates = [];
          let bestQuality = Infinity;

          for (const offer of offers) {
               const getsValue = typeof offer.TakerGets === 'string' ? Number.parseFloat(offer.TakerGets) / 1_000_000 : Number.parseFloat(offer.TakerGets?.value ?? '0');
               const paysValue = typeof offer.TakerPays === 'string' ? Number.parseFloat(offer.TakerPays) / 1_000_000 : Number.parseFloat(offer.TakerPays?.value ?? '0');
               if (getsValue > 0 && paysValue > 0) {
                    totalPays += paysValue;
                    totalGets += getsValue;
                    forwardRates.push(getsValue / paysValue);
                    inverseRates.push(paysValue / getsValue);
                    bestQuality = Math.min(bestQuality, paysValue / getsValue);
               }
          }

          const maxQuality = bestQuality * 1.05;
          let depthGets = 0;
          let depthPays = 0;
          for (const offer of offers) {
               const gv = typeof offer.TakerGets === 'string' ? Number.parseFloat(offer.TakerGets) / 1_000_000 : Number.parseFloat(offer.TakerGets?.value ?? '0');
               const pv = typeof offer.TakerPays === 'string' ? Number.parseFloat(offer.TakerPays) / 1_000_000 : Number.parseFloat(offer.TakerPays?.value ?? '0');
               if (pv > 0 && gv > 0 && pv / gv <= maxQuality) {
                    depthGets += gv;
                    depthPays += pv;
               }
          }

          let execGets = 0;
          let execPays = 0;
          let remainingPays = tradeSizeXRP;
          let insufficientLiquidity = false;
          for (const offer of offers) {
               const gv = typeof offer.TakerGets === 'string' ? Number.parseFloat(offer.TakerGets) / 1_000_000 : Number.parseFloat(offer.TakerGets?.value ?? '0');
               const pv = typeof offer.TakerPays === 'string' ? Number.parseFloat(offer.TakerPays) / 1_000_000 : Number.parseFloat(offer.TakerPays?.value ?? '0');
               const xrpValue = typeof offer.TakerGets === 'string' ? gv : pv;
               const tokenValue = typeof offer.TakerGets === 'string' ? pv : gv;
               const paysToUse = Math.min(remainingPays, xrpValue);
               if (paysToUse > 0) {
                    execGets += xrpValue > 0 ? (paysToUse / xrpValue) * tokenValue : 0;
                    execPays += paysToUse;
                    remainingPays -= paysToUse;
               }
               if (remainingPays <= 0) break;
          }
          if (remainingPays > 0) insufficientLiquidity = true;

          const meanForward = forwardRates.length > 0 ? forwardRates.reduce((a, b) => a + b, 0) / forwardRates.length : 0;
          const varianceForward = forwardRates.length > 0 ? forwardRates.reduce((sum, r) => sum + Math.pow(r - meanForward, 2), 0) / forwardRates.length : 0;
          const stdDevForward = Math.sqrt(varianceForward);

          return {
               forward: {
                    vwap: totalPays > 0 ? totalGets / totalPays : 0,
                    simpleAvg: meanForward,
                    bestRate: forwardRates.length > 0 ? Math.max(...forwardRates) : 0,
                    worstRate: forwardRates.length > 0 ? Math.min(...forwardRates) : 0,
                    depthToken: depthGets,
                    depthXRP: depthPays,
                    executionPrice: execPays > 0 ? execGets / execPays : 0,
                    executionPriceToken: execGets,
                    executionXRP: execPays,
                    insufficientLiquidity,
                    volatility: stdDevForward,
                    volatilityPercent: meanForward > 0 ? (stdDevForward / meanForward) * 100 : 0,
               },
               inverse: {
                    vwap: totalGets > 0 ? totalPays / totalGets : 0,
                    simpleAvg: inverseRates.length > 0 ? inverseRates.reduce((a, b) => a + b, 0) / inverseRates.length : 0,
                    bestRate: inverseRates.length > 0 ? Math.max(...inverseRates) : 0,
                    worstRate: inverseRates.length > 0 ? Math.min(...inverseRates) : 0,
               },
          };
     }

     private computeAverageExchangeRateBothWays12(offers: any[], tradeSizeXRP = 15) {
          let totalPays = 0;
          let totalGets = 0;
          const forwardRates: number[] = [];
          const inverseRates: number[] = [];
          let bestQuality = Infinity;

          for (const offer of offers) {
               const getsValue = typeof offer.TakerGets === 'string' ? Number.parseFloat(offer.TakerGets) / 1_000_000 : Number.parseFloat(offer.TakerGets?.value ?? '0');
               const paysValue = typeof offer.TakerPays === 'string' ? Number.parseFloat(offer.TakerPays) / 1_000_000 : Number.parseFloat(offer.TakerPays?.value ?? '0');
               if (getsValue > 0 && paysValue > 0) {
                    totalPays += paysValue;
                    totalGets += getsValue;
                    forwardRates.push(getsValue / paysValue);
                    inverseRates.push(paysValue / getsValue);
                    bestQuality = Math.min(bestQuality, paysValue / getsValue);
               }
          }

          const maxQuality = bestQuality * 1.05;
          let depthGets = 0;
          let depthPays = 0;
          for (const offer of offers) {
               const gv = typeof offer.TakerGets === 'string' ? Number.parseFloat(offer.TakerGets) / 1_000_000 : Number.parseFloat(offer.TakerGets?.value ?? '0');
               const pv = typeof offer.TakerPays === 'string' ? Number.parseFloat(offer.TakerPays) / 1_000_000 : Number.parseFloat(offer.TakerPays?.value ?? '0');
               if (pv / gv <= maxQuality) {
                    depthGets += gv;
                    depthPays += pv;
               }
          }

          let execGets = 0;
          let execPays = 0;
          let remainingPays = tradeSizeXRP;
          let insufficientLiquidity = false;
          for (const offer of offers) {
               const gv = typeof offer.TakerGets === 'string' ? Number.parseFloat(offer.TakerGets) / 1_000_000 : Number.parseFloat(offer.TakerGets?.value ?? '0');
               const pv = typeof offer.TakerPays === 'string' ? Number.parseFloat(offer.TakerPays) / 1_000_000 : Number.parseFloat(offer.TakerPays?.value ?? '0');
               const paysToUse = Math.min(remainingPays, pv);
               if (paysToUse > 0) {
                    execGets += (paysToUse / pv) * gv;
                    execPays += paysToUse;
                    remainingPays -= paysToUse;
               }
               if (remainingPays <= 0) break;
          }
          if (remainingPays > 0) insufficientLiquidity = true;

          const meanForward = forwardRates.length > 0 ? forwardRates.reduce((a, b) => a + b, 0) / forwardRates.length : 0;
          const varianceForward = forwardRates.length > 0 ? forwardRates.reduce((sum, r) => sum + Math.pow(r - meanForward, 2), 0) / forwardRates.length : 0;
          const stdDevForward = Math.sqrt(varianceForward);

          return {
               forward: {
                    vwap: totalPays > 0 ? totalGets / totalPays : 0,
                    simpleAvg: meanForward,
                    bestRate: forwardRates.length > 0 ? Math.max(...forwardRates) : 0,
                    worstRate: forwardRates.length > 0 ? Math.min(...forwardRates) : 0,
                    depthToken: depthGets,
                    depthXRP: depthPays,
                    executionPrice: execPays > 0 ? execGets / execPays : 0,
                    executionPriceToken: execGets,
                    executionXRP: execPays,
                    insufficientLiquidity,
                    volatility: stdDevForward,
                    volatilityPercent: meanForward > 0 ? (stdDevForward / meanForward) * 100 : 0,
               },
               inverse: {
                    vwap: totalGets > 0 ? totalPays / totalGets : 0,
                    simpleAvg: inverseRates.length > 0 ? inverseRates.reduce((a, b) => a + b, 0) / inverseRates.length : 0,
                    bestRate: inverseRates.length > 0 ? Math.max(...inverseRates) : 0,
                    worstRate: inverseRates.length > 0 ? Math.min(...inverseRates) : 0,
               },
          };
     }

     canCreateOffer = computed(() => {
          const weWantAmount = this.offerStoreService.weWantAmount() ?? '';
          const weSpendAmount = this.offerStoreService.weSpendAmount() ?? '';
          const weWantCurrency = this.offerStoreService.weWantCurrency();
          const weSpendCurrency = this.offerStoreService.weSpendCurrency();
          const weWantIssuer = this.offerStoreService.weWantIssuer();
          const weSpendIssuer = this.offerStoreService.weSpendIssuer();
          const isValidAmount = (value: string): boolean => {
               const trimmed = value.trim();
               return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed) && Number(trimmed) > 0;
          };
          if (!isValidAmount(weWantAmount) || !isValidAmount(weSpendAmount)) return false;
          if (!weWantCurrency || !weSpendCurrency) return false;
          if (weWantCurrency !== 'XRP' && !weWantIssuer) return false;
          if (weSpendCurrency !== 'XRP' && !weSpendIssuer) return false;
          if (weWantCurrency.toUpperCase() === weSpendCurrency.toUpperCase()) {
               if (weWantCurrency === 'XRP') return false;
               if (weWantIssuer.toLowerCase() === weSpendIssuer.toLowerCase()) return false;
          }
          return true;
     });

     canCancelOffer = computed(() => {
          const selected = this.offerStoreService.selectedOffersToCancel?.();
          return selected && selected.length > 0;
     });

     setIsUpdatingExchange(value: boolean): void {
          this.isUpdatingExchange = value;
     }

     readonly actionButtonLabel = computed(() => {
          const tab = this.offerTransactionViewModelService.activeTab();
          switch (tab) {
               case 'createOffer':
                    return 'Create Offer';
               case 'getOrderBook':
                    return 'Get Order Book';
               case 'cancelOffer':
                    return 'Cancel Offer';
               default:
                    return 'Submit';
          }
     });

     readonly actionButtonClass = computed(() => {
          const tab = this.offerTransactionViewModelService.activeTab();
          switch (tab) {
               case 'createOffer':
                    return 'btn-primary';
               case 'getOrderBook':
                    return 'btn-primary';
               case 'cancelOffer':
                    return 'btn-red';
               default:
                    return 'btn-blue';
          }
     });

     clearInputFields(): void {
          this.offerStoreService.resetOfferFields();
          if (this.amountTimeout) {
               clearTimeout(this.amountTimeout);
               this.amountTimeout = null;
          }
     }

     resetAmountsAfterSuccess(): void {
          ++this.quoteRequestId;
          if (this.amountTimeout) {
               clearTimeout(this.amountTimeout);
               this.amountTimeout = null;
          }
          this.isUpdatingExchange = false;
          this.isInternalUpdate = true;
          this.offerStoreService.setField('weWantAmount', '');
          this.offerStoreService.setField('weSpendAmount', '');
          this.offerStoreService.setField('insufficientLiquidityWarning', false);
          this.offerStoreService.setField('isQuoteLoading', false);
          this.offerStoreService.setField('isQuoteStale', false);
          this.isInternalUpdate = false;
     }
}

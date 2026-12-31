import { inject, Injectable, NgZone } from '@angular/core';
import * as xrpl from 'xrpl';
import { UtilsService } from '../../utils/util-service/utils.service';
import { Wallet, WalletManagerService } from '../manager/wallet-manager.service';
import { AppConstants } from '../../../core/app.constants';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { ToastService } from '../../utils/toast/toast.service';
import { PerformanceBaseComponent } from '../../../components/shared/performance-base/performance-base.component';

interface RefreshPayload {
     client: xrpl.Client;
     wallets: Wallet[];
     selectedWalletIndex: number;
     addressesToRefresh?: string[];
     onUpdate?: (updatedWallets: Wallet[], newCurrentWallet: Wallet) => void;
     resolve: () => void;
}

@Injectable({
     providedIn: 'root',
})
export class WalletDataService extends PerformanceBaseComponent {
     private readonly REFRESH_THRESHOLD_MS = 3000;
     private readonly REFRESH_DEBOUNCE_MS = 250;
     private pendingRefreshes: RefreshPayload[] = [];
     private refreshTimer: ReturnType<typeof setTimeout> | null = null;
     private refreshRunning = false;
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly utilsService = inject(UtilsService);
     public readonly ngZone = inject(NgZone);
     public readonly txUiService = inject(TransactionUiService);
     public readonly toastService = inject(ToastService);

     //  This only queues a refresh request.
     async refreshWallets(client: xrpl.Client, addressesToRefresh?: string[], onUpdate?: (updatedWallets: Wallet[], newCurrentWallet: Wallet) => void): Promise<void> {
          return new Promise<void>(resolve => {
               this.pendingRefreshes.push({
                    client,
                    wallets: [],
                    selectedWalletIndex: this.walletManagerService.getSelectedIndex() || 0,
                    addressesToRefresh,
                    onUpdate,
                    resolve, // pass resolver forward
               });

               // Requests that arrive while a refresh is running wait for it to finish.
               // Previously they were dropped, and their promises never resolved.
               if (!this.refreshRunning) {
                    this.scheduleRefresh();
               }
          });
     }

     private scheduleRefresh(): void {
          if (this.refreshTimer) {
               clearTimeout(this.refreshTimer);
          }
          this.refreshTimer = setTimeout(() => {
               this.refreshTimer = null;
               void this.flushRefreshes();
          }, this.REFRESH_DEBOUNCE_MS);
     }

     private async flushRefreshes(): Promise<void> {
          if (this.refreshRunning || !this.pendingRefreshes.length) {
               return;
          }

          const batch = this.pendingRefreshes;
          this.pendingRefreshes = [];
          this.refreshRunning = true;

          try {
               const latest = batch[batch.length - 1];
               const refreshAll = batch.some(item => !item.addressesToRefresh);
               const addressesToRefresh = refreshAll ? undefined : [...new Set(batch.flatMap(item => item.addressesToRefresh ?? []))];
               const callbacks = batch.map(item => item.onUpdate).filter((callback): callback is NonNullable<RefreshPayload['onUpdate']> => !!callback);
               const onUpdate = callbacks.length
                    ? (updatedWallets: Wallet[], newCurrentWallet: Wallet) => {
                           for (const callback of callbacks) {
                                callback(updatedWallets, newCurrentWallet);
                           }
                      }
                    : undefined;

               await this.performRefreshWallets(latest.client, latest.wallets, latest.selectedWalletIndex, addressesToRefresh, onUpdate);
          } finally {
               for (const item of batch) {
                    item.resolve();
               }
               this.refreshRunning = false;
               if (this.pendingRefreshes.length) {
                    this.scheduleRefresh();
               }
          }
     }

     private async performRefreshWallets(client: xrpl.Client, wallets: Wallet[], selectedWalletIndex: number, addressesToRefresh?: string[], onUpdate?: (updatedWallets: Wallet[], newCurrentWallet: Wallet) => void, resolve?: () => void): Promise<void> {
          await this.measure('performRefreshWallets', true, async () => {
               const now = Date.now();

               try {
                    const currentWallets = this.walletManagerService.wallets();
                    const normalize = (w: Wallet) => w.classicAddress ?? w.address;

                    const addressFilter = addressesToRefresh ? new Set(addressesToRefresh) : null;

                    const walletsToUpdate = currentWallets.filter(w => {
                         const address = normalize(w);
                         const needsUpdate = !w.lastUpdated || now - w.lastUpdated > this.REFRESH_THRESHOLD_MS;
                         const inFilter = addressFilter ? addressFilter.has(address) : true;
                         return needsUpdate && inFilter;
                    });

                    if (!walletsToUpdate.length) {
                         console.info('No wallets need update');

                         this.ngZone.run(() => {
                              const currentWallet = currentWallets[selectedWalletIndex];
                              onUpdate?.(currentWallets, currentWallet);
                         });

                         return;
                    }

                    // Parallel account fetch
                    const accountInfos = await Promise.all(walletsToUpdate.map(w => this.xrplService.getAccountInfo(client, normalize(w), 'validated', '')));

                    // Reserve rates are the same for every wallet on this network, so fetch them once.
                    const reserveRates = await this.xrplService.getXrplReserve(client);

                    // Heavy computation outside Angular
                    const updatedWallets = await this.ngZone.runOutsideAngular(async () => {
                         const results: Wallet[] = [];

                         for (let i = 0; i < walletsToUpdate.length; i++) {
                              const wallet = walletsToUpdate[i];
                              const accountInfo = accountInfos[i];
                              const address = normalize(wallet);

                              try {
                                   const balanceDrops = accountInfo.result.account_data.Balance;

                                   const balanceXrp = Number(xrpl.dropsToXrp(balanceDrops));

                                   const { ownerCount, totalXrpReserves, sponsorshipReserve } = await this.xrplService.updateOwnerCountAndReserves(client, accountInfo, address, reserveRates);

                                   const reserves = Number(totalXrpReserves || 0);
                                   const spendable = balanceXrp - reserves;

                                   results.push({
                                        ...wallet,
                                        ownerCount,
                                        xrpReserves: totalXrpReserves,
                                        sponsorshipReserve,
                                        balance: spendable.toFixed(6),
                                        spendableXrp: spendable.toFixed(6),
                                        lastUpdated: now,
                                   });
                              } catch (err) {
                                   console.error(`Wallet update failed: ${address}`, err);
                                   results.push(wallet);
                              }
                         }

                         return results;
                    });

                    // Re-enter Angular zone for state updates
                    this.ngZone.run(() => {
                         const walletMap = new Map(updatedWallets.map(w => [normalize(w), w]));

                         currentWallets.forEach((wallet, index) => {
                              const updated = walletMap.get(normalize(wallet));
                              if (updated) {
                                   this.walletManagerService.updateWallet(index, updated);
                              }
                         });

                         const currentWallet = wallets[selectedWalletIndex];
                         if (currentWallet) {
                              const updatedCurrent = walletMap.get(normalize(currentWallet)) ?? currentWallet;

                              onUpdate?.(wallets, { ...updatedCurrent });
                         }
                    });
               } catch (error: any) {
                    console.error('Error in performRefreshWallets:', error);
                    this.toastService.error(`${error.message || 'Transaction failed'}`, AppConstants.TOAST.ERROR);
               } finally {
                    resolve?.();
               }
          });
     }
}

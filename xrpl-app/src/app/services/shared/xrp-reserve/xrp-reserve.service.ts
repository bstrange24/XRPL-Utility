import { computed, inject, Injectable, signal } from '@angular/core';
import { calculateSponsorshipReserveDrops, calculateXrpReserveDrops, XrpReserveRates } from '../../../core/xrp-reserve';
import { AccountObjectsStoreService } from '../account-objects-store/account-objects-store.service';
import { NetworkService } from '../../utils/network/network-service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { XrplService } from '../../xrpl-services/xrpl.service';

@Injectable({ providedIn: 'root' })
export class XrpReserveService {
     private readonly accountStore = inject(AccountObjectsStoreService);
     private readonly walletManager = inject(WalletManagerService);
     private readonly networkService = inject(NetworkService);
     private readonly xrplService = inject(XrplService);
     private readonly rates = signal<{ address: string; network: string; base: bigint; increment: bigint } | null>(null);

     readonly network = computed(() => {
          this.networkService.networkChanged();
          const revision = this.networkService.networkRevision();
          const { environment, net } = this.xrplService.getNet();
          return `${environment}:${net}:${revision}`;
     });

     readonly amounts = computed(() => {
          const address = this.walletManager.getSelectedWallet()?.classicAddress;
          const rates = this.rates();
          const account = this.accountStore.accountInfo()?.result?.account_data;
          if (!address || this.accountStore.address() !== address || rates?.address !== address || rates.network !== this.network() || typeof account?.Balance !== 'string' || !/^\d+$/.test(account.Balance)) return null;

          try {
               const balance = BigInt(account.Balance);
               const reserve = calculateXrpReserveDrops(account, rates.base, rates.increment);
               const sponsorshipReserve = calculateSponsorshipReserveDrops(account, rates.base, rates.increment);
               return { balance, reserve, sponsorshipReserve, spendable: balance > reserve ? balance - reserve : 0n };
          } catch (error) {
               console.error('Unable to calculate XRP reserves:', error);
               return null;
          }
     });

     clearReserves(address: string, network: string): void {
          if (network === this.network() && address === this.walletManager.getSelectedWallet()?.classicAddress) this.rates.set(null);
     }

     refreshReserves(address: string, network: string, rates: XrpReserveRates | undefined): void {
          if (network !== this.network() || address !== this.walletManager.getSelectedWallet()?.classicAddress) return;
          this.clearReserves(address, network);
          if (!rates || !Number.isSafeInteger(rates.reserveBaseXRP) || !Number.isSafeInteger(rates.reserveIncrementXRP) || rates.reserveBaseXRP < 0 || rates.reserveIncrementXRP < 0) {
               throw new Error('Unable to retrieve valid XRP reserve requirements.');
          }
          this.rates.set({ address, network, base: BigInt(rates.reserveBaseXRP), increment: BigInt(rates.reserveIncrementXRP) });
     }
}

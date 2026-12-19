import { computed, inject, Injectable, signal } from '@angular/core';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { XrpReserveService } from '../../shared/xrp-reserve/xrp-reserve.service';
import * as xrpl from 'xrpl';

@Injectable({
     providedIn: 'root',
})
export class SendXrpViewModelService {
     public readonly walletManager = inject(WalletManagerService);
     private readonly reserveService = inject(XrpReserveService);
     activeTab = signal<any>('sendXrp');

     // Current wallet
     currentWallet = computed(() => this.walletManager.walletVm());

     // Info data for template
     readonly infoData = computed(() => {
          const currentAddr = this.currentWallet()?.address;
          if (!currentAddr) return null;

          const wallet = this.walletManager.wallets().find(w => w.address === currentAddr);
          if (!wallet?.address) return null;

          const walletName = wallet.name || 'Selected wallet';

          const amounts = this.reserveService.amounts();
          if (!amounts) {
               return `<code>${walletName}</code> wallet's available XRP is unavailable until balance and reserve data are loaded.`;
          }

          return `<code>${walletName}</code> wallet has <strong class="object-count">${xrpl.dropsToXrp(amounts.spendable.toString())} XRP</strong> available for sending after ${xrpl.dropsToXrp(amounts.reserve.toString())} XRP in reserves.<br><br><em>Note: Transaction fees are not included.</em>`;
     });
}

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { XrpReserveService } from '../../shared/xrp-reserve/xrp-reserve.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { SendXrpViewModelService } from './send-xrp-view-model.service';

describe('SendXrpViewModelService', () => {
     const walletVm = signal({ address: 'rTestAddress' });
     const wallets = signal([{ address: 'rTestAddress', name: 'Wallet 1' }]);
     const amounts = signal<{ balance: bigint; reserve: bigint; sponsorshipReserve: bigint; spendable: bigint } | null>(null);
     let service: SendXrpViewModelService;

     beforeEach(() => {
          walletVm.set({ address: 'rTestAddress' });
          wallets.set([{ address: 'rTestAddress', name: 'Wallet 1' }]);
          amounts.set(null);
          TestBed.configureTestingModule({
               providers: [
                    SendXrpViewModelService,
                    { provide: WalletManagerService, useValue: { walletVm, wallets } },
                    { provide: XrpReserveService, useValue: { amounts } },
               ],
          });
          service = TestBed.inject(SendXrpViewModelService);
     });

     it('shows shared spendable and reserve amounts', () => {
          amounts.set({ balance: 99714967n, reserve: 2000000n, sponsorshipReserve: 1000000n, spendable: 97714967n });
          expect(service.infoData()).toContain('97.714967 XRP');
          expect(service.infoData()).toContain('2 XRP in reserves');
          expect(service.infoData()).toContain('Transaction fees are not included');
     });

     it('does not present a balance when shared reserve data is unavailable', () => {
          expect(service.infoData()).toContain('available XRP is unavailable');
          walletVm.set({ address: 'rOther' });
          expect(service.infoData()).toBeNull();
     });

     it('handles a missing wallet and fallback wallet name', () => {
          walletVm.set({ address: '' });
          expect(service.infoData()).toBeNull();
          walletVm.set({ address: 'rTestAddress' });
          wallets.set([{ address: 'rTestAddress', name: '' }]);
          amounts.set({ balance: 100n, reserve: 10n, sponsorshipReserve: 0n, spendable: 90n });
          expect(service.infoData()).toContain('Selected wallet');
     });
});

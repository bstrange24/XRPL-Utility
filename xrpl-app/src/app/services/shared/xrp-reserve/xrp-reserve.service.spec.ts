import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { XrpReserveAccount } from '../../../core/xrp-reserve';
import { NetworkService } from '../../utils/network/network-service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { XrplService } from '../../xrpl-services/xrpl.service';
import { AccountObjectsStoreService } from '../account-objects-store/account-objects-store.service';
import { XrpReserveService } from './xrp-reserve.service';

describe('XrpReserveService', () => {
     const wallet = signal({ classicAddress: 'rWallet' });
     const accountAddress = signal('rWallet');
     const accountInfo = signal<{ result: { account_data: XrpReserveAccount & { Balance: string } } }>({ result: { account_data: { Balance: '99714967', OwnerCount: 0 } } });
     const networkChanged = signal<string | undefined>(undefined);
     const networkRevision = signal(0);
     const rates = { reserveBaseXRP: 1000000, reserveIncrementXRP: 200000 };
     let net: { environment: string; net: string };
     let service: XrpReserveService;

     beforeEach(() => {
          wallet.set({ classicAddress: 'rWallet' });
          accountAddress.set('rWallet');
          accountInfo.set({ result: { account_data: { Balance: '99714967', OwnerCount: 0 } } });
          networkChanged.set(undefined);
          networkRevision.set(0);
          net = { environment: 'devnet', net: 'devnet-server' };
          TestBed.configureTestingModule({
               providers: [
                    XrpReserveService,
                    { provide: WalletManagerService, useValue: { getSelectedWallet: wallet } },
                    { provide: AccountObjectsStoreService, useValue: { address: accountAddress, accountInfo } },
                    { provide: NetworkService, useValue: { networkChanged, networkRevision } },
                    { provide: XrplService, useValue: { getNet: () => net } },
               ],
          });
          service = TestBed.inject(XrpReserveService);
     });

     it('calculates spendable XRP and sponsored account and object reserves', () => {
          accountInfo.set({ result: { account_data: { Balance: '99714967', OwnerCount: 2, SponsoringAccountCount: 1, SponsoringOwnerCount: 1, SponsoredOwnerCount: 1 } } });
          service.refreshReserves('rWallet', service.network(), rates);
          expect(service.amounts()).toEqual({ balance: 99714967n, reserve: 2400000n, sponsorshipReserve: 1200000n, spendable: 97314967n });
          accountInfo.set({ result: { account_data: { Balance: '500000', OwnerCount: 0 } } });
          expect(service.amounts()?.spendable).toBe(0n);
     });

     it('handles a sponsored base and sponsored objects', () => {
          accountInfo.set({ result: { account_data: { Balance: '5000000', OwnerCount: 3, SponsoringOwnerCount: 2, SponsoredOwnerCount: 1, Sponsor: 'rSponsor' } } });
          service.refreshReserves('rWallet', service.network(), rates);
          expect(service.amounts()).toEqual({ balance: 5000000n, reserve: 800000n, sponsorshipReserve: 400000n, spendable: 4200000n });
     });

     it('does not expose data for a different wallet or account', () => {
          service.refreshReserves('rWallet', service.network(), rates);
          accountAddress.set('rOther');
          expect(service.amounts()).toBeNull();
          wallet.set({ classicAddress: 'rOther' });
          accountAddress.set('rOther');
          expect(service.amounts()).toBeNull();
          service.refreshReserves('rWallet', service.network(), rates);
          expect(service.amounts()).toBeNull();
     });

     it('invalidates rates on a network change and ignores an old response', () => {
          const previousNetwork = service.network();
          service.refreshReserves('rWallet', previousNetwork, rates);
          net = { environment: 'testnet', net: 'testnet-server' };
          networkChanged.set('testnet');
          networkRevision.set(1);
          expect(service.amounts()).toBeNull();
          service.refreshReserves('rWallet', previousNetwork, rates);
          expect(service.amounts()).toBeNull();
          service.refreshReserves('rWallet', service.network(), rates);
          expect(service.amounts()?.reserve).toBe(1000000n);
     });

     it('invalidates rates when a network is reselected', () => {
          const previousNetwork = service.network();
          service.refreshReserves('rWallet', previousNetwork, rates);
          networkRevision.set(1);
          expect(service.amounts()).toBeNull();
          service.refreshReserves('rWallet', previousNetwork, rates);
          expect(service.amounts()).toBeNull();
     });

     it('rejects invalid reserve data and clears previously loaded amounts', () => {
          service.refreshReserves('rWallet', service.network(), rates);
          expect(() => service.refreshReserves('rWallet', service.network(), undefined)).toThrowError(/reserve requirements/);
          expect(service.amounts()).toBeNull();
     });

     it('does not expose malformed account reserve data', () => {
          service.refreshReserves('rWallet', service.network(), rates);
          spyOn(console, 'error');
          accountInfo.set({ result: { account_data: { Balance: '99714967', OwnerCount: 0, SponsoredOwnerCount: 1 } } });
          expect(service.amounts()).toBeNull();
          expect(console.error).toHaveBeenCalled();
     });
});

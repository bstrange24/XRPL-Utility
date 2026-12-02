import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { XrpReserveService } from '../../../../services/shared/xrp-reserve/xrp-reserve.service';
import { SponsorshipTransactionViewModelService } from '../../../../services/sponsorship/sponsorship-transaction-view-model/sponsorship-transaction-view-model.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { SponsorshipSummaryComponent } from './sponsorship-summary.component';

describe('SponsorshipSummaryComponent', () => {
     it('displays shared reserve and sponsorship amounts, including when there are no ledger entries', () => {
          const amounts = signal<{ balance: bigint; reserve: bigint; sponsorshipReserve: bigint; spendable: bigint } | null>({
               balance: 99714967n, reserve: 2000000n, sponsorshipReserve: 1000000n, spendable: 97714967n,
          });
          TestBed.configureTestingModule({
               providers: [
                    { provide: SponsorshipTransactionViewModelService, useValue: { accountSummary: signal({ walletName: 'Wallet', address: 'rWallet', sponsorshipEntries: 0, sponsoredEntries: 0, accountSponsor: null }) } },
                    { provide: XrpReserveService, useValue: { amounts } },
                    { provide: CopyUtilService, useValue: {} },
               ],
          });
          const component = TestBed.runInInjectionContext(() => new SponsorshipSummaryComponent());
          expect(component.summaryText()).toContain('97.714967 XRP');
          expect(component.summaryText()).toContain('including 1 XRP for sponsorships');
          amounts.set(null);
          expect(component.summaryText()).toContain('reserve information is unavailable');
     });
});

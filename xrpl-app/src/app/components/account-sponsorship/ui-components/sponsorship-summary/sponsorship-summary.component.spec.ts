import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SponsorshipTransactionViewModelService } from '../../../../services/sponsorship/sponsorship-transaction-view-model/sponsorship-transaction-view-model.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { SponsorshipSummaryComponent } from './sponsorship-summary.component';

describe('SponsorshipSummaryComponent', () => {
     it('displays sponsorship relationship counts and handles no selected account', () => {
          TestBed.configureTestingModule({
               providers: [
                    { provide: SponsorshipTransactionViewModelService, useValue: { accountSummary: signal({ walletName: 'Wallet', address: 'rWallet', sponsorshipEntries: 0, sponsoredEntries: 0, accountSponsor: null }) } },
                    { provide: CopyUtilService, useValue: {} },
               ],
          });
          const component = TestBed.runInInjectionContext(() => new SponsorshipSummaryComponent());
          expect(component.itemCount()).toBe(0);
          expect(component.summaryText()).toContain('0</strong> sponsorship relationships');
          expect(component.summaryText()).toContain('0</strong> sponsored objects');
     });

     it('handles singular counts and a missing account summary', () => {
          TestBed.configureTestingModule({
               providers: [
                    { provide: SponsorshipTransactionViewModelService, useValue: { accountSummary: signal({ walletName: 'Wallet', address: 'rWallet', sponsorshipEntries: 1, sponsoredEntries: 1, accountSponsor: null }) } },
                    { provide: CopyUtilService, useValue: {} },
               ],
          });
          const component = TestBed.runInInjectionContext(() => new SponsorshipSummaryComponent());
          expect(component.itemCount()).toBe(2);
          expect(component.summaryText()).toContain('1</strong> sponsorship relationship ');
          expect(component.summaryText()).toContain('1</strong> sponsored object.');

          TestBed.resetTestingModule();
          TestBed.configureTestingModule({
               providers: [
                    { provide: SponsorshipTransactionViewModelService, useValue: { accountSummary: signal(null) } },
                    { provide: CopyUtilService, useValue: {} },
               ],
          });
          const emptyComponent = TestBed.runInInjectionContext(() => new SponsorshipSummaryComponent());
          expect(emptyComponent.itemCount()).toBe(0);
          expect(emptyComponent.summaryText()).toBe('');
     });
});

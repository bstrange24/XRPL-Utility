import { computed, inject, Injectable, signal } from '@angular/core';
import * as xrpl from 'xrpl';

import { SponsorshipTab } from '../../../components/account-sponsorship/constants/sponsorship.constants';
import { SponsorshipLedgerState } from '../../../components/account-sponsorship/constants/sponsorship.types';
import { PrepareTxEnvironmentResult } from '../../transaction-environment/tx-environment.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { SponsorshipStoreService } from '../sponsorship-store/sponsorship-store.service';

@Injectable({ providedIn: 'root' })
export class SponsorshipTransactionViewModelService {
     readonly walletManagerService = inject(WalletManagerService);
     readonly sponsorshipStore = inject(SponsorshipStoreService);
     readonly activeTab = signal<SponsorshipTab>('manage');

     readonly accountSummary = computed(() => {
          const wallet = this.walletManagerService.getSelectedWallet();
          if (!wallet) return null;
          const sponsorshipEntries = this.sponsorshipStore.ledgerObjects().filter(entry => entry.LedgerEntryType === 'Sponsorship').length;
          const sponsoredEntries = this.sponsorshipStore.ledgerObjects().filter(entry => this.getLedgerEntrySponsor(entry) !== null).length;
          return {
               address: wallet.classicAddress || wallet.address,
               walletName: wallet.name || 'Selected wallet',
               sponsorshipEntries,
               sponsoredEntries,
               accountSponsor: this.sponsorshipStore.accountSponsor(),
          };
     });

     buildLedgerState(env: PrepareTxEnvironmentResult): SponsorshipLedgerState {
          const entries = env.accountObjects?.result?.account_objects ?? [];
          return {
               ledgerObjects: entries.filter(entry => entry.LedgerEntryType === 'Sponsorship' || this.getLedgerEntrySponsor(entry) !== null),
               accountSponsor: env.accountInfo?.result?.account_data?.Sponsor ?? null,
          };
     }

     getLedgerEntrySponsor(entry: xrpl.AccountObject): string | null {
          return 'Sponsor' in entry && typeof entry.Sponsor === 'string' ? entry.Sponsor : null;
     }

     getLedgerEntryType(entry: xrpl.AccountObject): string {
          return 'LedgerEntryType' in entry ? entry.LedgerEntryType : 'Sponsored ledger entry';
     }

     getLedgerFields(entry: xrpl.AccountObject): { key: string; value: string }[] {
          return Object.entries(entry)
               .filter(([key]) => key !== 'Flags')
               .map(([key, value]) => ({ key, value: typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value)) }));
     }
}

import { computed, inject, Injectable, signal } from '@angular/core';
import * as xrpl from 'xrpl';

import { SponsorshipTab } from '../../../components/account-sponsorship/constants/sponsorship.constants';
import { SponsorshipLedgerState } from '../../../components/account-sponsorship/constants/sponsorship.types';
import { PrepareTxEnvironmentResult } from '../../transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { SponsorshipStoreService } from '../sponsorship-store/sponsorship-store.service';

@Injectable({ providedIn: 'root' })
export class SponsorshipTransactionViewModelService {
     readonly walletManagerService = inject(WalletManagerService);
     readonly sponsorshipStore = inject(SponsorshipStoreService);
     readonly txUiService = inject(TransactionUiService);
     readonly activeTab = signal<SponsorshipTab>('manage');
     readonly manageButtonLabel = this.buildTxLabel('Submit Sponsorship');
     readonly deleteButtonLabel = this.buildTxLabel('Delete Sponsorship');
     readonly transferButtonLabel = this.buildTxLabel('Submit Sponsorship Transfer');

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
               .map(([key, value]) => ({ key, value: this.formatLedgerFieldValue(key, value) }));
     }

     private formatLedgerFieldValue(key: string, value: unknown): string {
          const valueString = typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value));
          if ((key !== 'FeeAmount' && key !== 'MaxFee') || !/^\d+$/.test(valueString)) return valueString;

          const drops = BigInt(valueString);
          if (drops < 1_000_000n) {
               return `0.${drops.toString().padStart(6, '0')} Drops`;
          }

          const milliXrp = (drops + 500n) / 1_000n;
          const xrp = `${milliXrp / 1_000n}.${(milliXrp % 1_000n).toString().padStart(3, '0')}`;
          return `${valueString} (${xrp} XRP)`;
     }

     private buildTxLabel(defaultText: string) {
          return computed(() => {
               const step = this.txUiService.currentStep();
               if (step === 'idle' || step === 'waiting_validation') return defaultText;
               return this.txUiService.stepMessage();
          });
     }
}

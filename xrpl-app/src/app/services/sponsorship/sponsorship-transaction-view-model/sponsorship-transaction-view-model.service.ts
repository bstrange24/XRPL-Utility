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
     readonly transferButtonLabel = this.buildTxLabel('Submit Transfer');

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

     getLedgerRelationshipType(entry: xrpl.AccountObject): string {
          if (entry.LedgerEntryType === 'Sponsorship') return 'Prefunded sponsorship relationship';
          if (this.getLedgerEntrySponsor(entry)) return 'Sponsored ledger object';
          return 'Ledger entry';
     }

     getLedgerFieldLabel(key: string): string {
          const labels: Record<string, string> = {
               FeeAmount: 'Fee budget',
               MaxFee: 'Maximum sponsored fee',
               RemainingOwnerCount: 'Remaining reserve allowance',
               Owner: 'Owner',
               Sponsee: 'Sponsee',
               ObjectID: 'Object ID',
          };
          return labels[key] || key.replace(/([A-Z])/g, ' $1').trim();
     }

     getDisplayAddress(address: string | null | undefined): string {
          if (!address) return '';
          const normalizedAddress = address.toLowerCase();
          const wallet = this.walletManagerService.wallets().find(item => (item.classicAddress || item.address)?.toLowerCase() === normalizedAddress);
          return wallet?.name?.trim() || address;
     }

     getLedgerFields(entry: xrpl.AccountObject): { key: string; value: string }[] {
          const hiddenFields = new Set(['LedgerEntryType', 'OwnerNode', 'PreviousTxnLgrSeq', 'SponseeNode', 'index', 'PreviousTxnID']);
          const fieldOrder = ['Owner', 'Sponsee', 'FeeAmount', 'MaxFee', 'RemainingOwnerCount', 'Object ID'];
          const fields = Object.entries(entry)
               .filter(([key]) => key !== 'Flags' && !hiddenFields.has(key))
               .map(([key, value]) => ({ key, value: this.formatLedgerFieldValue(key, value) }));
          const fieldMap = new Map(fields.map(field => [field.key, field]));
          const indexField = fieldMap.get('index');

          let objectIdField: { key: string; value: string } | null = null;
          if ('ObjectID' in entry && typeof entry.ObjectID === 'string' && entry.ObjectID.trim()) {
               objectIdField = { key: 'Object ID', value: entry.ObjectID };
          } else if (this.getLedgerEntryType(entry) !== 'Sponsorship' && indexField) {
               objectIdField = { key: 'Object ID', value: indexField.value };
          } else if (this.getLedgerEntryType(entry) === 'Sponsorship') {
               objectIdField = { key: 'Object ID', value: 'N/A - account-level sponsorship' };
          }

          return [...fieldOrder.map(key => fieldMap.get(key)).filter((field): field is { key: string; value: string } => Boolean(field)), ...(objectIdField ? [objectIdField] : []), ...fields.filter(field => !fieldOrder.includes(field.key))];
     }

     private formatLedgerFieldValue(key: string, value: unknown): string {
          const valueString = typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value));
          if (key === 'Owner' || key === 'Sponsee') {
               return this.getDisplayAddress(valueString);
          }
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

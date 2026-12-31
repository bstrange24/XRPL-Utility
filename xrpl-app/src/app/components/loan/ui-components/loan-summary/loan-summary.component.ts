import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { SortChangeEvent, SortControlComponent, SortOption } from '../../../shared/sort-control/sort-control.component';
import { SummaryContainerComponent } from '../../../shared/ui-components/summary/summary-container/summary-container.component';
import { SummaryItemComponent } from '../../../shared/ui-components/summary/summary-item/summary-item.component';
import { SummaryTextConfig, SummaryTextConfigService } from '../../../../services/shared/summary-text-config/summary-text-config.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { OverlayModule } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import { TooltipLinkComponent } from '../../../shared/tooltip-link/tooltip-link.component';
import { SummaryKeyValueComponent } from '../../../shared/ui-components/summary/summary-key-value/summary-key-value.component';
import { LoanActionTypes, LoanDisplayItem } from '../../constants/loan.types';
import { LoanViewModelService } from '../../../../services/loan/loan-view-model/loan-view-model.service';
import { LoanUtilService } from '../../../../services/loan/loan-util/loan-util.service';
import { LoanBrokerStoreService } from '../../../../services/loan-broker/loan-broker-store/loan-broker-store.service';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import * as xrpl from 'xrpl';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';

const LOAN_SUMMARY_CONFIG: SummaryTextConfig = {
     itemName: 'loan',
     itemNamePlural: 'loans',
     actionMap: {
          createLoan: 'created.',
          payLoan: 'that can be paid.',
          deleteLoan: 'that can be deleted.',
     },
};

type SortKey = 'principal' | 'brokerId' | 'owner' | 'status' | 'interestRate';
type LoanQuickFilterKey = 'all' | 'active' | 'defaulted' | 'impaired' | 'closed';

@Component({
     selector: 'app-loan-summary',
     standalone: true,
     imports: [CommonModule, NgIcon, LucideAngularModule, SummaryContainerComponent, SummaryItemComponent, FormsModule, SortControlComponent, OverlayModule, TooltipLinkComponent, SummaryKeyValueComponent],
     templateUrl: './loan-summary.component.html',
     styleUrl: './loan-summary.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoanSummaryComponent {
     public readonly copyUtilService = inject(CopyUtilService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly loanUtilService = inject(LoanUtilService);
     public readonly loanViewModelService = inject(LoanViewModelService);
     private readonly loanBrokerStoreService = inject(LoanBrokerStoreService);
     private readonly vaultStoreService = inject(VaultStoreService);
     private readonly mptStoreService = inject(MptStoreService);
     private readonly mptUtilService = inject(MptUtilService);
     public readonly summaryTextConfigService = inject(SummaryTextConfigService);
     public readonly utilsService = inject(UtilsService);
     private readonly walletManagerService = inject(WalletManagerService);
     public readonly walletsUtilService = inject(WalletsUtilService);

     matchesWalletName(address: string | null | undefined, query: string): boolean {
          if (!address) return false;
          const normalizedAddress = address.toLowerCase();
          return this.walletManagerService.wallets().some(wallet => {
               const walletAddress = (wallet.classicAddress || wallet.address)?.toLowerCase();
               return (
                    walletAddress === normalizedAddress &&
                    String(wallet.name ?? '')
                         .toLowerCase()
                         .includes(query)
               );
          });
     }

     constructor() {
          // Auto-clear search when parent tells us to reset
          effect(() => {
               this.resetTrigger(); // track changes
               this.clearSearch();
          });

          effect(() => {
               this.infoData();
               this.filteredLoans();
          });
     }

     // Inputs
     wallet = input<{ address: string } | null | undefined>();
     loanLength = input.required<number>();
     tab = input.required<LoanActionTypes>();
     infoPanelExpanded = input<boolean>();
     info = input<string>();
     resetTrigger = input<number>(0);

     // Outputs
     toggleInfoPanel = output<void>();
     loanSelected = output<any>();

     // Search and Filter State
     readonly searchQuery = signal<string>('');
     readonly activeQuickFilter = signal<LoanQuickFilterKey>('all');
     readonly expandedLoanIds = signal<Set<string>>(new Set());
     readonly sortBy = signal<SortKey>('principal');
     readonly sortDirection = signal<'asc' | 'desc'>('asc');

     // Sort Options
     sortOptions: SortOption[] = [
          { key: 'principal', label: 'Principal' },
          { key: 'brokerId', label: 'Broker ID' },
          { key: 'owner', label: 'Owner' },
          { key: 'status', label: 'Status' },
          { key: 'interestRate', label: 'Interest Rate' },
     ];

     // Quick Filter Options
     quickFilters: { key: 'all' | 'active' | 'defaulted' | 'impaired' | 'closed'; label: string; icon: string; color: string }[] = [
          { key: 'all', label: 'All', icon: 'heroSquares2x2', color: 'blue' },
          { key: 'active', label: 'Active', icon: 'heroCheckCircle', color: 'green' },
          { key: 'defaulted', label: 'Defaulted', icon: 'heroExclamationTriangle', color: 'red' },
          { key: 'impaired', label: 'Impaired', icon: 'heroExclamationCircle', color: 'amber' },
          { key: 'closed', label: 'Closed', icon: 'heroXCircle', color: 'gray' },
     ];

     // Helper method for flag checking - handles both number and object flags
     hasOverpaymentFlag(flags: number | any | undefined): boolean {
          if (flags === undefined || flags === null) return false;

          // If flags is a number, check the bit
          if (typeof flags === 'number') {
               return (flags & 0x00010000) === 0x00010000;
          }

          // If flags is an object (LoanSetFlagsInterface), check the property
          if (typeof flags === 'object' && flags !== null) {
               return flags.tfLoanOverpayment === true;
          }

          return false;
     }

     explorerUrl = this.txUiService.explorerUrl;

     private getOwner(loan: LoanDisplayItem): string {
          return loan.owner || loan.Account || '';
     }

     private getBrokerId(loan: LoanDisplayItem): string {
          return loan.LoanBrokerID || '';
     }

     private getStatus(loan: LoanDisplayItem): string {
          return loan.status || 'active';
     }

     private getInterestRate(loan: LoanDisplayItem): number {
          return loan.InterestRate ?? 0;
     }

     // Computed values
     infoData = computed(() => this.loanViewModelService.infoData());
     totalCount = computed(() => this.infoData()?.loanCount ?? 0);
     hasActiveFilters = computed(() => this.searchQuery().length > 0 || this.activeQuickFilter() !== 'all');

     filteredLoans = computed(() => {
          let loans = [...(this.infoData()?.loansToShow ?? [])];
          const query = this.searchQuery().trim().toLowerCase();
          const quickFilter = this.activeQuickFilter();
          const currentAddress = this.wallet()?.address;

          // Text Search
          if (query) {
               loans = loans.filter(loan => {
                    const owner = this.getOwner(loan);
                    const borrower = loan.Borrower || loan.Account || '';
                    return (
                         this.getBrokerId(loan).toLowerCase().includes(query) ||
                         String(loan.PrincipalRequested ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         owner.toLowerCase().includes(query) ||
                         borrower.toLowerCase().includes(query) ||
                         this.walletsUtilService.getDisplayAddress(owner).toLowerCase().includes(query) ||
                         this.walletsUtilService.getDisplayAddress(loan.Counterparty).toLowerCase().includes(query) ||
                         this.matchesWalletName(owner, query) ||
                         this.matchesWalletName(loan.Counterparty, query) ||
                         this.getStatus(loan).toLowerCase().includes(query) ||
                         String(loan.Data ?? '')
                              .toLowerCase()
                              .includes(query)
                    );
               });
          }

          // Quick Filters
          if (quickFilter !== 'all') {
               loans = loans.filter(loan => this.getStatus(loan) === quickFilter);
          }

          return loans;
     });

     sortedLoans = computed(() => {
          let items = [...this.filteredLoans()];
          const sortField = this.sortBy();
          const direction = this.sortDirection();

          return items.sort((a, b) => {
               let valA: string | number = '';
               let valB: string | number = '';

               switch (sortField) {
                    case 'principal':
                         valA = parseFloat(a.PrincipalRequested || '0');
                         valB = parseFloat(b.PrincipalRequested || '0');
                         break;
                    case 'brokerId':
                         valA = this.getBrokerId(a);
                         valB = this.getBrokerId(b);
                         break;
                    case 'owner':
                         valA = this.walletsUtilService.getDisplayAddress(this.getOwner(a));
                         valB = this.walletsUtilService.getDisplayAddress(this.getOwner(b));
                         break;
                    case 'status':
                         valA = this.getStatus(a);
                         valB = this.getStatus(b);
                         break;
                    case 'interestRate':
                         valA = this.getInterestRate(a);
                         valB = this.getInterestRate(b);
                         break;
               }

               if (typeof valA === 'number' && typeof valB === 'number') {
                    return direction === 'asc' ? valA - valB : valB - valA;
               }

               const cmp = String(valA).localeCompare(String(valB));
               return direction === 'asc' ? cmp : -cmp;
          });
     });

     filteredCount = computed(() => this.sortedLoans().length);

     summaryText = computed(() => {
          const info = this.loanViewModelService.infoData();
          if (!info) return '';
          return this.summaryTextConfigService.buildSummaryText(info.walletName, info.loanCount, this.tab(), LOAN_SUMMARY_CONFIG);
     });

     emptyStateMessage = computed(() => {
          const count = this.infoData()?.loanCount ?? 0;
          const tab = this.loanViewModelService.activeTab();
          const query = this.searchQuery();
          const quickFilter = this.activeQuickFilter();

          if (query && this.filteredLoans().length === 0) {
               return `No loans matching "${query}"`;
          }
          if (quickFilter !== 'all' && this.filteredLoans().length === 0) {
               return `No ${quickFilter} loans found`;
          }
          if (count === 0) {
               switch (tab) {
                    case 'createLoan':
                         return 'This wallet has not created any Loans yet.';
                    case 'payLoan':
                         return 'No Loans available to pay.';
                    case 'deleteLoan':
                         return 'No Loans available to delete.';
                    default:
                         return 'No loans found.';
               }
          }
          return '';
     });

     emptyStateSubMessage = computed(() => {
          const tab = this.loanViewModelService.activeTab();
          const query = this.searchQuery();

          if (query && this.filteredLoans().length === 0) return 'Try a different search term';
          if (tab === 'createLoan' && this.totalCount() === 0) return 'Use the Create Loan tab to generate one.';

          if (tab === 'payLoan' && this.totalCount() === 0) return 'Create a Loan first to pay it.';
          if (tab === 'deleteLoan' && this.totalCount() === 0) return 'Create a Loan first to delete it.';

          return '';
     });

     getQuickFilterClass(filterKey: string): string {
          const isActive = this.activeQuickFilter() === filterKey;
          let colorClass = 'btn-filter-blue';

          switch (filterKey) {
               case 'all':
                    colorClass = 'btn-filter-blue';
                    break;
               case 'active':
                    colorClass = 'btn-filter-green';
                    break;
               case 'defaulted':
                    colorClass = 'btn-filter-red';
                    break;
               case 'impaired':
                    colorClass = 'btn-filter-amber';
                    break;
               case 'closed':
                    colorClass = 'btn-filter-gray';
                    break;
          }

          return isActive ? `${colorClass} ${colorClass}-active` : colorClass;
     }

     onSearchChange(value: string) {
          this.searchQuery.set(value);
     }

     setQuickFilter(filter: 'all' | 'active' | 'defaulted' | 'impaired' | 'closed') {
          this.activeQuickFilter.set(filter);
     }

     onSortChange(event: SortChangeEvent) {
          const validKeys: SortKey[] = ['principal', 'brokerId', 'owner', 'status', 'interestRate'];
          if (validKeys.includes(event.key as SortKey)) {
               this.sortBy.set(event.key as SortKey);
               this.sortDirection.set(event.direction);
          }
     }

     clearAllFilters() {
          this.searchQuery.set('');
          this.activeQuickFilter.set('all');
     }

     clearSearch() {
          this.searchQuery.set('');
     }

     isLoanExpanded(loan: LoanDisplayItem): boolean {
          return this.expandedLoanIds().has(String(loan.id || loan.index));
     }

     toggleLoanExpanded(loan: LoanDisplayItem): void {
          const id = String(loan.id || loan.index);
          this.expandedLoanIds.update(expanded => {
               const next = new Set(expanded);
               next.has(id) ? next.delete(id) : next.add(id);
               return next;
          });
     }

     onLoanClick(loan: LoanDisplayItem) {
          if (!loan) return;
          if (this.tab() === 'createLoan') return;

          this.loanUtilService.onLoanSelectedInUi(loan);
          this.loanSelected.emit(loan);
          this.toggleInfoPanel.emit();
     }

     formatLoanId(loan: LoanDisplayItem): string {
          const id = loan.id || loan.index;
          if (!id) return 'N/A';

          if (typeof id === 'string' && id.length > 16) {
               return `${id.slice(0, 4)}...${id.slice(-4)}`;
          }
          return String(id);
     }

     formatBrokerId(loan: LoanDisplayItem): string {
          const id = loan.LoanBrokerID || '';
          if (!id) return 'N/A';

          if (id.length > 16) {
               return `${id.slice(0, 4)}...${id.slice(-4)}`;
          }
          return id;
     }

     formatMinimumPayment(loan: LoanDisplayItem): string {
          if (loan.status === 'closed') return '';

          const broker = this.loanBrokerStoreService.existingBrokers().find(item => [item.id, item.index, item.LoanBrokerID].some(id => id && String(id) === String(loan.LoanBrokerID)));
          const vault = broker?.VaultID ? this.vaultStoreService.existingVaults().find(item => [item.index, item.id].some(id => id && String(id) === String(broker.VaultID))) : null;
          const asset = vault?.Asset || vault?.SendMax;

          if (asset?.mpt_issuance_id) {
               const scale = Number(loan.assetScale ?? this.mptStoreService.assetScaleCache().get(asset.mpt_issuance_id) ?? vault?.Scale);
               if (!Number.isInteger(scale) || scale < 0 || scale > 15) return '';
               const remainingDisplay = this.formatMptLoanAmount(loan.TotalValueOutstanding ?? loan.PrincipalOutstanding, scale);
               const remaining = Number(remainingDisplay);
               if (Number(loan.PaymentRemaining ?? 0) <= 1) {
                    return remaining > 0 ? `${remaining.toFixed(scale).replace(/0+$/, '').replace(/\.$/, '')} MPT` : '';
               }
               const ceilUnits = (raw: unknown): number => {
                    const text = String(raw ?? '0').trim();
                    const m = text.match(/^(\d+)(?:\.(\d*))?$/);
                    if (!m) return NaN;
                    return Number(m[1]) + (/[^0]/.test(m[2] ?? '') ? 1 : 0);
               };
               const periodic = ceilUnits(loan.PeriodicPayment);
               const fee = ceilUnits(loan.LoanServiceFee ?? 0);
               const outstanding = ceilUnits(loan.TotalValueOutstanding ?? loan.PrincipalOutstanding ?? 0);
               if (!Number.isFinite(remaining)) return '';
               const minimumBaseUnits = periodic > 0 && periodic + fee <= outstanding ? periodic + fee : outstanding;
               if (minimumBaseUnits <= 0) return '';
               return `${this.formatMptLoanAmount(minimumBaseUnits, scale)} MPT`;
          }
          const periodic = Number(loan.PeriodicPayment ?? 0);
          const serviceFee = Number(loan.LoanServiceFee ?? 0);
          if (!Number.isFinite(periodic) || !Number.isFinite(serviceFee)) return '';
          if (asset === 'XRP' || asset?.currency === 'XRP') {
               if (Number(loan.PaymentRemaining ?? 0) === 1) {
                    const total = String(loan.TotalValueOutstanding ?? loan.PrincipalOutstanding ?? '0');
                    const fee = String(loan.LoanServiceFee ?? '0');
                    if (/^\d+$/.test(total) && /^\d+$/.test(fee)) {
                         return `${this.formatXrpDrops((BigInt(total) + BigInt(fee)).toString())} XRP`;
                    }
               }
               const periodicDrops = this.selectedLoanPeriodicPaymentDrops(loan);
               const feeText = String(loan.LoanServiceFee ?? '0');
               const feeDrops = /^\d+$/.test(feeText) ? BigInt(feeText) : this.roundXrpDecimalToDrops(feeText);
               if (periodicDrops === null || feeDrops === null) return '';
               return `${this.formatXrpDrops((periodicDrops + feeDrops).toString())} XRP`;
          }
          return `${periodic + serviceFee}`;
     }

     formatRemainingBalance(loan: LoanDisplayItem): string {
          if (loan.status === 'closed') return '0 XRP';

          const broker = this.loanBrokerStoreService.existingBrokers().find(item => [item.id, item.index, item.LoanBrokerID].some(id => id && String(id) === String(loan.LoanBrokerID)));
          const vault = broker?.VaultID ? this.vaultStoreService.existingVaults().find(item => [item.index, item.id].some(id => id && String(id) === String(broker.VaultID))) : null;
          const asset = vault?.Asset || vault?.SendMax;
          const raw = loan.TotalValueOutstanding ?? loan.PrincipalOutstanding;
          if (asset?.mpt_issuance_id) {
               const scale = Number(loan.assetScale ?? this.mptStoreService.assetScaleCache().get(asset.mpt_issuance_id) ?? vault?.Scale);
               return Number.isInteger(scale) && scale >= 0 && scale <= 15 ? this.formatMptLoanAmount(raw, scale) : 'Loading...';
          }
          if ((asset === 'XRP' || asset?.currency === 'XRP') && /^\d+$/.test(String(raw))) {
               const totalDrops = BigInt(String(raw));
               const feeText = String(loan.LoanServiceFee ?? '0');
               const feeDrops = /^\d+$/.test(feeText) ? BigInt(feeText) : (this.roundXrpDecimalToDrops(feeText) ?? 0n);
               const displayedDrops = Number(loan.PaymentRemaining ?? 0) === 1 ? totalDrops + feeDrops : totalDrops;
               return `${this.formatXrpDrops(displayedDrops.toString())} XRP`;
          }
          return loan.remainingBalance || '0';
     }

     formatRippleDate(rippleSeconds: number): string {
          if (!rippleSeconds || !Number.isFinite(Number(rippleSeconds))) return '';
          return new Date((Number(rippleSeconds) + 946684800) * 1000).toLocaleString();
     }

     paymentsMade(loan: LoanDisplayItem): number {
          const total = Number(loan.PaymentTotal ?? 0);
          const remaining = Number(loan.PaymentRemaining ?? 0);
          return total > 0 ? Math.max(0, total - remaining) : 0;
     }

     private formatXrpDrops(raw: string | number): string {
          try {
               return xrpl.dropsToXrp(String(raw).trim()).toString();
          } catch {
               return String(raw);
          }
     }

     private roundXrpDecimalToDrops(raw: string): bigint | null {
          const match = raw.trim().match(/^(\d+)(?:\.(\d*))?$/);
          if (!match) return null;
          const whole = BigInt(match[1]);
          const fraction = match[2] ?? '';
          if (fraction.length <= 6) {
               return whole * 1_000_000n + BigInt(fraction.padEnd(6, '0'));
          }
          const kept = fraction.slice(0, 6);
          const remainder = fraction.slice(6);
          let drops = whole * 1_000_000n + BigInt(kept);
          if (/[^0]/.test(remainder)) drops += 1n;
          return drops;
     }

     private selectedLoanPeriodicPaymentDrops(loan: LoanDisplayItem): bigint | null {
          const raw = String(loan.PeriodicPayment ?? '0');
          // PeriodicPayment is stored in drops for XRP, and the ledger Number can include fractional drops.
          // Round those up to the next whole drop. Do not treat a decimal PeriodicPayment as an XRP amount.
          const match = raw.trim().match(/^(\d+)(?:\.(\d*))?$/);
          if (!match) return null;
          let whole = BigInt(match[1]);
          if (/[^0]/.test(match[2] ?? '')) whole += 1n;
          return whole;
     }

     private formatMptLoanAmount(raw: string | number | undefined, scale: number): string {
          if (raw === undefined || raw === null || raw === '') return '0';
          const text = String(raw);
          if (text.includes('.')) {
               return Number(text).toFixed(scale).replace(/0+$/, '').replace(/\.$/, '') || '0';
          }
          return this.mptUtilService.formatMptAmount(text, scale);
     }

     parseFloat(value: any): number {
          return parseFloat(value);
     }
}

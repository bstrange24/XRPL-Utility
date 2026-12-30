import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { NgIcon } from '@ng-icons/core';
import { TooltipLinkComponent } from '../../../shared/tooltip-link/tooltip-link.component';
import { LucideAngularModule } from 'lucide-angular';
import { PaymentChannelViewModelService } from '../../../../services/payment-channel/payment-channel-transaction-view-model/payment-channel-view-model.service';
import { PaymentChannelUtilService } from '../../../../services/payment-channel/payment-channel-util/payment-channel-util.service';
import { UnifiedPaymentChannel } from '../../constants/payment-channel.types';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';
import { SummaryContainerComponent } from '../../../shared/ui-components/summary/summary-container/summary-container.component';
import { SummaryItemComponent } from '../../../shared/ui-components/summary/summary-item/summary-item.component';
import { SummaryKeyValueComponent } from '../../../shared/ui-components/summary/summary-key-value/summary-key-value.component';
import { FormsModule } from '@angular/forms';
import { SortChangeEvent, SortControlComponent, SortOption } from '../../../shared/sort-control/sort-control.component';
import { ExpirationFilterInputComponent } from '../../../shared/expiration-filter-input/expiration-filter-input.component';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';

type SortKey = 'amount' | 'remaining' | 'expiration' | 'id';
type QuickFilter = 'all' | 'expired' | 'active' | 'claimable' | 'fullyClaimed';

@Component({
     selector: 'app-payment-channel-summary',
     standalone: true,
     imports: [NgIcon, LucideAngularModule, TooltipLinkComponent, SummaryContainerComponent, SummaryItemComponent, SummaryKeyValueComponent, FormsModule, SortControlComponent, ExpirationFilterInputComponent],
     templateUrl: './payment-channel-summary.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentChannelSummaryComponent {
     public readonly copyUtilService = inject(CopyUtilService);
     public readonly txUiService = inject(TransactionUiService);
     public viewModel = inject(PaymentChannelViewModelService);
     public readonly paymentChannelUtilService = inject(PaymentChannelUtilService);
     private readonly walletManagerService = inject(WalletManagerService);
     public readonly walletsUtilService = inject(WalletsUtilService);

     constructor() {
          // Auto-clear search when parent tells us to reset
          effect(() => {
               this.resetTrigger(); // track changes
               this.clearSearch();
          });
     }

     // Inputs
     infoPanelExpanded = input<boolean>(false);
     info = input<any>();
     tab = input<any>();
     resetTrigger = input<number>(0);

     // Outputs
     toggleInfoPanel = output<void>();
     paymentChannelSelected = output<UnifiedPaymentChannel>();

     // Search and Filter State
     readonly searchQuery = signal<string>('');
     readonly expiresAfter = signal<string>('');
     readonly expiresBefore = signal<string>('');
     readonly activeQuickFilter = signal<QuickFilter>('all');
     readonly sortBy = signal<SortKey>('remaining');
     readonly sortDirection = signal<'asc' | 'desc'>('desc');

     // Sort Options
     sortOptions: SortOption[] = [
          { key: 'amount', label: 'Amount' },
          { key: 'remaining', label: 'Remaining' },
          { key: 'expiration', label: 'Expiration' },
          { key: 'id', label: 'Channel ID' },
     ];

     // Quick Filter Options
     quickFilters = computed(() => {
          const filters: { key: QuickFilter; label: string; icon: string; color: string }[] = [
               { key: 'all', label: 'All', icon: 'heroSquares2x2', color: 'blue' },
               { key: 'active', label: 'Active', icon: 'heroClock', color: 'green' },
          ];
          if (this.viewModel.activeTab() === 'closePaymentChannel') {
               filters.push({ key: 'expired', label: 'Expired', icon: 'heroExclamationCircle', color: 'red' });
               filters.push({ key: 'fullyClaimed', label: 'Fully Claimed', icon: 'heroCheckCircle', color: 'blue' });
          }
          filters.push({ key: 'claimable', label: 'Claimable', icon: 'heroCurrencyDollar', color: 'purple' });
          return filters;
     });

     explorerUrl = this.txUiService.explorerUrl;

     // Helper function to get expiration timestamp from channel
     private getExpirationTimestamp(channel: UnifiedPaymentChannel): number {
          if (channel.expirationUnix) return channel.expirationUnix * 1000;
          if (!channel.expiration) return 0;
          const date = new Date(channel.expiration);
          return Number.isNaN(date.getTime()) ? 0 : date.getTime();
     }

     isChannelExpired(channel: UnifiedPaymentChannel): boolean {
          const timestamp = this.getExpirationTimestamp(channel);
          return timestamp > 0 ? timestamp <= Date.now() : !!channel.isExpired;
     }

     matchesWalletName(channel: UnifiedPaymentChannel, query: string): boolean {
          const address = (channel.isOwner ? channel.destination : channel.sender) ?? '';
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

     // Computed values
     infoData = computed(() => this.viewModel.infoData());

     totalCount = computed(() => this.infoData()?.channelCount ?? 0);
     hasActiveFilters = computed(() => this.searchQuery().length > 0 || this.expiresAfter() || this.expiresBefore() || this.activeQuickFilter() !== 'all');

     // Filtered and Sorted Channels
     filteredChannels = computed(() => {
          let channels = [...(this.infoData()?.channelsToShow ?? [])];
          const query = this.searchQuery().trim().toLowerCase();
          const after = this.expiresAfter();
          const before = this.expiresBefore();
          const quickFilter = this.activeQuickFilter();

          // Text Search
          if (query) {
               channels = channels.filter(
                    ch =>
                         String(ch.id ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         String(ch.destination ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         String(ch.sender ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         this.walletsUtilService.getDisplayAddress(ch).toLowerCase().includes(query) ||
                         this.matchesWalletName(ch, query) ||
                         String(ch.totalAmount ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         String(ch.remaining ?? '')
                              .toLowerCase()
                              .includes(query)
               );
          }

          // Date Range Filter (by expiration)
          if (after || before) {
               channels = channels.filter(ch => {
                    const timestamp = this.getExpirationTimestamp(ch);
                    if (!timestamp) return false;
                    const expirationDate = new Date(timestamp);
                    if (Number.isNaN(expirationDate.getTime())) return false;
                    if (after && expirationDate < new Date(after)) return false;
                    if (before && expirationDate > new Date(before)) return false;
                    return true;
               });
          }

          // Quick Filters
          if (quickFilter !== 'all') {
               channels = channels.filter(ch => {
                    switch (quickFilter) {
                         case 'expired':
                              return this.isChannelExpired(ch);
                         case 'active':
                              return !this.isChannelExpired(ch);
                         case 'claimable':
                              return !this.isChannelExpired(ch) && !ch.isOwner && Number.parseFloat(ch.remaining?.split(' ')[0] || '0') > 0;
                         case 'fullyClaimed':
                              return this.viewModel.activeTab() === 'closePaymentChannel' && Number.parseFloat(ch.remaining?.split(' ')[0] || '0') === 0;
                         default:
                              return true;
                    }
               });
          }

          return channels;
     });

     sortedChannels = computed(() => {
          let items = [...this.filteredChannels()];
          const sortField = this.sortBy();
          const direction = this.sortDirection();

          return items.sort((a, b) => {
               let valA: string | number = '';
               let valB: string | number = '';

               switch (sortField) {
                    case 'amount':
                         valA = Number.parseFloat(a.totalAmount?.split(' ')[0] || '0');
                         valB = Number.parseFloat(b.totalAmount?.split(' ')[0] || '0');
                         break;
                    case 'remaining':
                         valA = Number.parseFloat(a.remaining?.split(' ')[0] || '0');
                         valB = Number.parseFloat(b.remaining?.split(' ')[0] || '0');
                         break;
                    case 'expiration':
                         valA = this.getExpirationTimestamp(a);
                         valB = this.getExpirationTimestamp(b);
                         break;
                    case 'id':
                         valA = a.id || '';
                         valB = b.id || '';
                         break;
               }

               if (typeof valA === 'number' && typeof valB === 'number') {
                    return direction === 'asc' ? valA - valB : valB - valA;
               }

               const cmp = String(valA).localeCompare(String(valB));
               return direction === 'asc' ? cmp : -cmp;
          });
     });

     filteredCount = computed(() => this.sortedChannels().length);

     emptyStateMessage = computed(() => {
          const info = this.infoData();
          const count = info?.channelCount || 0;
          const query = this.searchQuery();
          const quickFilter = this.activeQuickFilter();

          if (query && this.filteredChannels().length === 0) {
               return `No channels matching "${query}"`;
          }
          if ((this.expiresAfter() || this.expiresBefore()) && this.filteredChannels().length === 0) {
               return `No channels expire in the selected date range`;
          }
          if (quickFilter !== 'all' && this.filteredChannels().length === 0) {
               return `No ${quickFilter} payment channels found`;
          }
          if (count === 0) {
               const tab = this.viewModel.activeTab();
               switch (tab) {
                    case 'claimPaymentChannel':
                         return this.viewModel.infoData()?.isCreatorMode ? 'This wallet has no payment channels to generate signatures for.' : 'This wallet has no payment channels with claimable funds.';
                    case 'renewPaymentChannel':
                         return 'This wallet has no payment channels to renew.';
                    case 'closePaymentChannel':
                         return 'This wallet has no payment channels to close.';
                    case 'fundPaymentChannel':
                         return 'This wallet has no payment channels to fund.';
                    default:
                         return 'This wallet has not created any payment channels.';
               }
          }
          return '';
     });

     emptyStateSubMessage = computed(() => {
          const currentTab = this.tab();
          const query = this.searchQuery();
          if (query && this.filteredChannels().length === 0) {
               return 'Try a different search term';
          }
          if ((this.expiresAfter() || this.expiresBefore()) && this.filteredChannels().length === 0) {
               return 'Try adjusting the expiration date range';
          }

          if (currentTab !== 'claimPaymentChannel' && this.totalCount() === 0) {
               return 'Use the Create tab to generate one.';
          }
          return '';
     });

     getQuickFilterClass(filterKey: string): string {
          const isActive = this.activeQuickFilter() === filterKey;

          let colorClass = '';

          switch (filterKey) {
               case 'all':
                    colorClass = 'btn-filter-blue';
                    break;
               case 'active':
                    colorClass = 'btn-filter-green';
                    break;
               case 'expired':
                    colorClass = 'btn-filter-red';
                    break;
               case 'claimable':
                    colorClass = 'btn-filter-purple';
                    break;
               case 'fullyClaimed':
                    colorClass = 'btn-filter-blue';
                    break;
               default:
                    colorClass = 'btn-filter-blue';
          }

          if (isActive) {
               return `${colorClass} ${colorClass}-active`;
          }

          return colorClass;
     }

     onSearchChange(value: string) {
          this.searchQuery.set(value);
     }

     clearSearch() {
          this.searchQuery.set('');
     }

     setQuickFilter(filter: QuickFilter) {
          this.activeQuickFilter.set(filter);
     }

     onSortChange(event: SortChangeEvent) {
          const validKeys: SortKey[] = ['amount', 'remaining', 'expiration', 'id'];
          if (validKeys.includes(event.key as SortKey)) {
               this.sortBy.set(event.key as SortKey);
               this.sortDirection.set(event.direction);
          }
     }

     clearAllFilters() {
          this.searchQuery.set('');
          this.expiresAfter.set('');
          this.expiresBefore.set('');
          this.activeQuickFilter.set('all');
     }

     onPaymentChannelClick(channel: UnifiedPaymentChannel) {
          this.paymentChannelSelected.emit(channel); // keep this for parent

          const currentTab = this.viewModel.activeTab();

          if (currentTab !== 'createPaymentChannel') {
               // ← This is the key line (mirrors what you did for checks)
               this.paymentChannelUtilService.selectPaymentChannelFromList(channel, currentTab);

               this.toggleInfoPanel.emit();
          }
     }

     // onPaymentChannelClick(channel: UnifiedPaymentChannel) {
     //      this.paymentChannelSelected.emit(channel);
     //      const currentTab = this.viewModel.activeTab();
     //      if (currentTab !== 'createPaymentChannel') {
     //           this.paymentChannelUtilService.onChannelSelected(channel);
     //           this.toggleInfoPanel.emit();
     //      }
     // }
}

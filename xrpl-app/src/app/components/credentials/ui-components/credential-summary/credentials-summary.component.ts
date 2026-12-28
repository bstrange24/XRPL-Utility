import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { CredentialUtilService } from '../../../../services/credentials/credential-util/credential-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TooltipLinkComponent } from '../../../shared/tooltip-link/tooltip-link.component';
import { CredentialActionTypes, CredentialItemVm } from '../../constants/credential.types';
import { SummaryContainerComponent } from '../../../shared/ui-components/summary/summary-container/summary-container.component';
import { SummaryItemComponent } from '../../../shared/ui-components/summary/summary-item/summary-item.component';
import { SummaryTextConfig, SummaryTextConfigService } from '../../../../services/shared/summary-text-config/summary-text-config.service';
import { SummaryKeyValueComponent } from '../../../shared/ui-components/summary/summary-key-value/summary-key-value.component';
import { FormsModule } from '@angular/forms';
import { ExpirationFilterInputComponent } from '../../../shared/expiration-filter-input/expiration-filter-input.component';
import { SortChangeEvent, SortControlComponent, SortOption } from '../../../shared/sort-control/sort-control.component';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';

const CREDENTIALS_SUMMARY_CONFIG: SummaryTextConfig = {
     itemName: 'credential',
     itemNamePlural: 'credentials',
     actionMap: {
          acceptCredential: 'awaiting acceptance.',
          createCredential: 'issued.',
          deleteCredential: 'available for deletion.',
          verifyCredential: 'available for verification.',
     },
     defaultAction: 'available.',
};

type SortKey = 'expiration' | 'index' | 'type';
type CredentialQuickFilterKey = 'all' | 'accepted' | 'expired' | 'issued' | 'received';

@Component({
     selector: 'app-credentials-summary',
     standalone: true,
     imports: [NgIcon, LucideAngularModule, TooltipLinkComponent, SummaryContainerComponent, SummaryItemComponent, SummaryKeyValueComponent, FormsModule, ExpirationFilterInputComponent, SortControlComponent],
     templateUrl: './credentials-summary.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CredentialsSummaryComponent {
     public readonly copyUtilService = inject(CopyUtilService);
     private readonly txUiService = inject(TransactionUiService);
     public readonly credentialUtilService = inject(CredentialUtilService);
     public readonly summaryTextConfigService = inject(SummaryTextConfigService);
     private readonly walletManagerService = inject(WalletManagerService);

     // Filter State
     readonly searchQuery = signal<string>('');
     readonly expiresAfter = signal<string>('');
     readonly expiresBefore = signal<string>('');
     readonly activeQuickFilter = signal<CredentialQuickFilterKey>('all');
     readonly sortBy = signal<SortKey>('expiration');
     readonly sortDirection = signal<'asc' | 'desc'>('asc');

     constructor() {
          // Auto-clear search when parent tells us to reset
          effect(() => {
               this.resetTrigger(); // track changes
               this.clearSearch();
          });
     }

     // Inputs
     wallet = input<{ address: string } | null | undefined>();
     view = input.required<{ walletName: string; summaryMessage: string }>();
     creds = input.required<{ list: CredentialItemVm[] }>();
     credsLength = input.required<number>();
     tab = input.required<CredentialActionTypes>();
     explorerUrl = this.txUiService.explorerUrl;
     resetTrigger = input<number>(0);

     // Sort Options
     sortOptions: SortOption[] = [
          { key: 'expiration', label: 'Expiration Date' },
          { key: 'type', label: 'Credential Type' },
          { key: 'index', label: 'Credential ID' },
     ];

     // Quick Filter Options
     quickFilters: { key: CredentialQuickFilterKey; label: string; icon: string; color: string }[] = [
          { key: 'all', label: 'All', icon: 'heroSquares2x2', color: 'blue' },
          { key: 'accepted', label: 'Accepted', icon: 'heroCheckBadge', color: 'purple' },
          { key: 'expired', label: 'Expired', icon: 'heroExclamationCircle', color: 'red' },
          { key: 'issued', label: 'Issued by Me', icon: 'heroPlusCircle', color: 'green' },
          { key: 'received', label: 'Received by Me', icon: 'heroArrowDown', color: 'amber' },
     ];

     // Outputs
     toggleInfoPanel = output<void>();
     credentialSelected = output<CredentialItemVm>();

     // Computed values
     totalCount = computed(() => this.credsLength());
     hasActiveFilters = computed(() => this.searchQuery() || this.expiresAfter() || this.expiresBefore() || this.activeQuickFilter() !== 'all');

     // Filtered credentials
     getDisplayAddress(address: string | null | undefined): string {
          if (!address) return '';
          const normalizedAddress = address.toLowerCase();
          const wallet = this.walletManagerService.wallets().find(item => (item.classicAddress || item.address)?.toLowerCase() === normalizedAddress);
          return wallet?.name?.trim() || address;
     }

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

     filteredCreds = computed(() => {
          let list = this.creds().list || [];
          const query = this.searchQuery().trim().toLowerCase();
          const after = this.expiresAfter();
          const before = this.expiresBefore();
          const quick = this.activeQuickFilter();

          // Text Search
          if (query) {
               list = list.filter(
                    cred =>
                         String(cred.index ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         String(cred.CredentialType ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         String(cred.Issuer ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         String(cred.Subject ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         this.getDisplayAddress(cred.Issuer).toLowerCase().includes(query) ||
                         this.getDisplayAddress(cred.Subject).toLowerCase().includes(query) ||
                         this.matchesWalletName(cred.Issuer, query) ||
                         this.matchesWalletName(cred.Subject, query)
               );
          }

          // Date Range Filter
          if (after || before) {
               list = list.filter(cred => {
                    if (!cred.Expiration || cred.Expiration === 'N/A') return false;
                    const exp = new Date(cred.Expiration);
                    if (Number.isNaN(exp.getTime())) return false;
                    if (after && exp < new Date(after)) return false;
                    if (before && exp > new Date(before)) return false;
                    return true;
               });
          }

          // Quick Filters
          if (quick !== 'all') {
               list = list.filter(cred => {
                    switch (quick) {
                         case 'accepted':
                              // return cred.accepted && !cred.expired;
                              // Show both pending (can be accepted) AND already accepted credentials
                              return true; // This will show all credentials since both pending and accepted are relevant
                         case 'expired':
                              return cred.expired;
                         case 'issued':
                              return cred.issuedByMe;
                         case 'received':
                              return !cred.issuedByMe;
                         default:
                              return true;
                    }
               });
          }

          // Sorting
          return [...list].sort((a, b) => {
               const sortField = this.sortBy();
               const direction = this.sortDirection();

               if (sortField === 'expiration') {
                    const dateA = this.getExpirationTimestamp(a.Expiration);
                    const dateB = this.getExpirationTimestamp(b.Expiration);
                    return direction === 'asc' ? dateA - dateB : dateB - dateA;
               }

               if (sortField === 'index') {
                    const indexA = a.index || '';
                    const indexB = b.index || '';
                    return direction === 'asc' ? indexA.localeCompare(indexB) : indexB.localeCompare(indexA);
               }

               if (sortField === 'type') {
                    const typeA = a.CredentialType || '';
                    const typeB = b.CredentialType || '';
                    return direction === 'asc' ? typeA.localeCompare(typeB) : typeB.localeCompare(typeA);
               }

               return 0;
          });
     });

     filteredCount = computed(() => this.filteredCreds().length);

     // Computed summary text
     summaryText = computed(() => {
          const view = this.view();
          const count = this.credsLength();
          return this.summaryTextConfigService.buildSummaryText(view.walletName, count, this.tab(), CREDENTIALS_SUMMARY_CONFIG);
     });

     emptyStateMessage = computed(() => {
          const count = this.credsLength();
          const currentTab = this.tab();
          const query = this.searchQuery();
          const quickFilter = this.activeQuickFilter();

          if (query && this.filteredCreds().length === 0) {
               return `No credentials matching "${query}"`;
          }
          if (quickFilter !== 'all' && this.filteredCreds().length === 0) {
               return `No ${quickFilter} credentials found`;
          }

          if (currentTab === 'verifyCredential' && count === 0) {
               return 'This wallet has not issued any credentials that can be verified here.';
          }

          switch (currentTab) {
               case 'acceptCredential':
                    return 'This wallet has no credentials to accept.';
               case 'createCredential':
                    return 'This wallet has not issued any credentials.';
               case 'deleteCredential':
                    return 'This wallet has no credentials to delete.';
               case 'verifyCredential':
                    return 'No credentials available for verification.';
               default:
                    return 'No credentials found.';
          }
     });

     emptyStateSubMessage = computed(() => {
          const currentTab = this.tab();
          const count = this.credsLength();
          const query = this.searchQuery();

          if (query && this.filteredCreds().length === 0) {
               return 'Try a different search term';
          }
          if (currentTab === 'verifyCredential' && count === 0) {
               return 'Verification is usually performed by the issuer or an external verifier.';
          }
          if (currentTab !== 'acceptCredential' && count === 0) {
               return 'Use the Create tab to issue one.';
          }
          return '';
     });

     // Helper methods
     private getExpirationTimestamp(expiration: string | undefined): number {
          if (!expiration || expiration === 'N/A') {
               return Number.MAX_SAFE_INTEGER;
          }
          const timestamp = Date.parse(expiration);
          return Number.isNaN(timestamp) ? Number.MAX_SAFE_INTEGER : timestamp;
     }

     getQuickFilterClass(filterKey: string): string {
          const isActive = this.activeQuickFilter() === filterKey;

          let colorClass = '';

          switch (filterKey) {
               case 'all':
                    colorClass = 'btn-filter-blue';
                    break;
               case 'accepted':
                    colorClass = 'btn-filter-purple';
                    break;
               case 'expired':
                    colorClass = 'btn-filter-red';
                    break;
               case 'issued':
                    colorClass = 'btn-filter-green';
                    break;
               case 'received':
                    colorClass = 'btn-filter-amber';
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

     onSortChange(event: SortChangeEvent) {
          const validKeys: SortKey[] = ['expiration', 'index', 'type'];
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

     setQuickFilter(filter: 'all' | 'accepted' | 'expired' | 'issued' | 'received') {
          this.activeQuickFilter.set(filter);
     }

     onCredentialClick(cred: CredentialItemVm) {
          if (this.tab() === 'createCredential') return;
          this.credentialUtilService.selectCredentialFromList(cred);
     }

     clearSearch() {
          this.searchQuery.set('');
     }
}

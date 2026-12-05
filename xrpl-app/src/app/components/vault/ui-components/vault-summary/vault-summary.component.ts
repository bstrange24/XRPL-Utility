import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, output, signal } from '@angular/core';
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
import * as xrpl from 'xrpl';
import { OverlayModule } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import { TooltipLinkComponent } from '../../../shared/tooltip-link/tooltip-link.component';
import { SummaryKeyValueComponent } from '../../../shared/ui-components/summary/summary-key-value/summary-key-value.component';
import { VaultViewModelService } from '../../../../services/vault/vault-view-model/vault-view-model.service';
import { VaultActionTypes, AnyVaultDisplayItem } from '../../constants/vault.types';
import { VaultUtilService } from '../../../../services/vault/vault-util/vault-util.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { XrplDateService } from '../../../../core/xrpl-date.service';

const VAULT_SUMMARY_CONFIG: SummaryTextConfig = {
     itemName: 'vault',
     itemNamePlural: 'vaults',
     actionMap: {
          createVault: 'created.',
          modifyVault: 'that can be modified.',
          depositVault: 'that can be deposited to.',
          clawbackVault: 'that has clawaback enabled.',
          deleteVault: 'that can be deleted.',
     },
};

type SortKey = 'amount' | 'owner' | 'sequence' | 'policy';
type VaultQuickFilterKey = 'all' | 'owned' | 'iou' | 'mpt' | 'xrp';

@Component({
     selector: 'app-vault-summary',
     standalone: true,
     imports: [CommonModule, NgIcon, LucideAngularModule, SummaryContainerComponent, SummaryItemComponent, FormsModule, SortControlComponent, OverlayModule, TooltipLinkComponent, SummaryKeyValueComponent],
     templateUrl: './vault-summary.component.html',
     styleUrl: './vault-summary.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VaultSummaryComponent {
     public readonly copyUtilService = inject(CopyUtilService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly vaultUtilService = inject(VaultUtilService);
     public readonly vaultViewModelService = inject(VaultViewModelService);
     public readonly summaryTextConfigService = inject(SummaryTextConfigService);
     public readonly utilsService = inject(UtilsService);
     public readonly mptStoreService = inject(MptStoreService);
     public readonly mptUtilService = inject(MptUtilService);
     public readonly vaultStoreService = inject(VaultStoreService);
     private readonly walletManagerService = inject(WalletManagerService);
     private readonly xrplDateService = inject(XrplDateService);
     private readonly nowTick = signal(Date.now());
     private readonly nowTimer = setInterval(() => this.nowTick.set(Date.now()), 1000);
     private readonly destroyRef = inject(DestroyRef);
     private readonly clearNowTimer = this.destroyRef.onDestroy(() => clearInterval(this.nowTimer));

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

     /** XRP vault amounts are stored in drops; show them in XRP */
     displayAmount(vault: any, value: any): string {
          const text = String(value ?? '');
          if (vault?.currency === 'XRP' && /^\d+$/.test(text)) {
               return `${xrpl.dropsToXrp(text)} XRP`;
          }
          return text;
     }

     displayVaultAmount(vault: AnyVaultDisplayItem): string {
          if (!vault.isParticipating) return vault.amountDisplay;

          const shares = String(vault.mySharesBalance ?? '0');
          if (vault.currency === 'XRP' && /^\d+$/.test(shares)) {
               return `${xrpl.dropsToXrp(shares)} XRP`;
          }
          if (vault.currency === 'MPT') {
               return `${this.mptUtilService.formatMptAmount(shares, vault.Scale)} MPT`;
          }
          return `${shares}${vault.currency ? ` ${vault.currency}` : ''}`;
     }

     displayMyShareBalance(vault: AnyVaultDisplayItem): string {
          const shares = String(vault.mySharesBalance ?? vault.myShareMpt?.MPTAmount ?? '0');
          return `${this.mptUtilService.formatMptAmount(shares, vault.myShareMpt?.AssetScale ?? 0)} shares held`;
     }

     /** Ripple epoch seconds to a local date string */
     displayRippleTime(seconds: number | undefined): string {
          if (seconds === undefined) return '';
          return new Date((seconds + 946684800) * 1000).toLocaleString();
     }

     isRippleDateExpired(seconds: number | undefined): boolean {
          this.nowTick();
          return this.xrplDateService.isRippleDateExpired(seconds, this.nowTick());
     }

     constructor() {
          // Auto-clear search when parent tells us to reset
          effect(() => {
               this.resetTrigger(); // track changes
               this.clearSearch();
          });

          effect(() => {
               const info = this.infoData();
               const walletAddr = this.wallet()?.address;
               console.log('Summary - infoData changed:', info?.vaultCount, 'vaultsToShow:', info?.vaultsToShow?.length);
               console.log('Summary - wallet address:', walletAddr);
               console.log('Summary - filteredVaults:', this.filteredVaults().length);
          });
     }

     // Inputs
     wallet = input<{ address: string } | null | undefined>();
     vaultLength = input.required<number>();
     tab = input.required<VaultActionTypes>();
     infoPanelExpanded = input<boolean>();
     info = input<string>();
     resetTrigger = input<number>(0);

     // Outputs
     toggleInfoPanel = output<void>();
     vaultSelected = output<any>();

     // Search and Filter State
     readonly searchQuery = signal<string>('');
     readonly activeQuickFilter = signal<VaultQuickFilterKey>('all');
     readonly expandedVaultIds = signal<Set<string>>(new Set());
     readonly sortBy = signal<SortKey>('sequence');
     readonly sortDirection = signal<'asc' | 'desc'>('asc');

     // Sort Options
     sortOptions: SortOption[] = [
          { key: 'amount', label: 'Amount' },
          { key: 'owner', label: 'Owner' },
          { key: 'sequence', label: 'Sequence' },
          { key: 'policy', label: 'Policy' },
     ];

     // Quick Filter Options (no expiration for vaults)
     quickFilters: { key: VaultQuickFilterKey; label: string; icon: string; color: string }[] = [
          { key: 'all', label: 'All', icon: 'heroSquares2x2', color: 'blue' },
          { key: 'owned', label: 'Owned', icon: 'heroUser', color: 'green' },
          { key: 'iou', label: 'IOU', icon: 'heroCurrencyDollar', color: 'amber' },
          { key: 'mpt', label: 'MPT', icon: 'heroCube', color: 'purple' },
          { key: 'xrp', label: 'XRP', icon: 'heroBanknotes', color: 'blue' },
     ];

     explorerUrl = this.txUiService.explorerUrl;

     private getOwner(vault: AnyVaultDisplayItem): string {
          return vault.owner || vault.sender || '';
     }

     // Computed values
     infoData = computed(() => this.vaultViewModelService.infoData());
     totalCount = computed(() => this.infoData()?.vaultCount ?? 0);
     hasActiveFilters = computed(() => this.searchQuery().length > 0 || this.activeQuickFilter() !== 'all');
     mptItems = computed(() => this.mptUtilService.computeMptItems(this.mptStoreService.existingMpts() || []) || []);

     getMyMptForVault(vault: AnyVaultDisplayItem) {
          if (vault.myShareMpt) return vault.myShareMpt;
          const shareId = vault.shareMPTID || vault.issuer || '';
          if (!shareId) return undefined;
          const normalizedShareId = String(shareId).toUpperCase();
          return this.mptItems().find(m => {
               const mptId = String(m?.id || '').toUpperCase();
               return mptId === normalizedShareId;
          });
     }

     filteredVaults = computed(() => {
          let vaults = [...(this.infoData()?.vaultsToShow ?? [])];
          const query = this.searchQuery().trim().toLowerCase();
          const quickFilter = this.activeQuickFilter();
          const currentAddress = this.wallet()?.address;

          // Text Search
          if (query) {
               vaults = vaults.filter(vault => {
                    const owner = this.getOwner(vault);
                    return (
                         String(vault.id ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         String(vault.amountDisplay ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         owner.toLowerCase().includes(query) ||
                         this.getDisplayAddress(owner).toLowerCase().includes(query) ||
                         this.matchesWalletName(owner, query) ||
                         String(vault.issuer ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         this.getDisplayAddress(vault.issuer).toLowerCase().includes(query) ||
                         this.matchesWalletName(vault.issuer, query) ||
                         String(vault.VaultSequence ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         String(vault.data ?? '')
                              .toLowerCase()
                              .includes(query) ||
                         String(vault.shareMPTID ?? '')
                              .toLowerCase()
                              .includes(query)
                    );
               });
          }

          // Quick Filters
          if (quickFilter === 'owned') {
               // If no current address, don't filter (show all)
               // OR return empty array based on your preference
               if (currentAddress) {
                    vaults = vaults.filter(vault => vault.owner === currentAddress);
               }
               // If no current address, we could either:
               // 1. Return all vaults (no filtering)
               // 2. Return empty array
               // Option 1 is usually better for UX
          } else if (quickFilter === 'iou') {
               vaults = vaults.filter(vault => this.isIouVault(vault));
          } else if (quickFilter === 'mpt') {
               vaults = vaults.filter(vault => vault.currency === 'MPT');
          } else if (quickFilter === 'xrp') {
               vaults = vaults.filter(vault => vault.currency === 'XRP');
          }

          return vaults;
     });

     private isIouVault(vault: AnyVaultDisplayItem): boolean {
          if (vault.currency === 'IOU') return true;
          if (!vault.currency || vault.currency === 'Unknown' || vault.currency === 'MPT' || vault.currency === 'XRP') return false;

          return !!vault.issuer || !!(vault.Asset?.currency && vault.Asset.currency !== 'XRP' && !vault.Asset.mpt_issuance_id);
     }

     sortedVaults = computed(() => {
          let items = [...this.filteredVaults()];
          const sortField = this.sortBy();
          const direction = this.sortDirection();

          return items.sort((a, b) => {
               let valA: string | number = '';
               let valB: string | number = '';

               switch (sortField) {
                    case 'amount':
                         valA = parseFloat(a.amount || '0');
                         valB = parseFloat(b.amount || '0');
                         break;
                    case 'owner':
                         valA = this.getDisplayAddress(this.getOwner(a));
                         valB = this.getDisplayAddress(this.getOwner(b));
                         break;
                    case 'sequence':
                         valA = a.VaultSequence || 0;
                         valB = b.VaultSequence || 0;
                         break;
                    case 'policy':
                         valA = a.withdrawalPolicyName || a.withdrawalPolicy || '';
                         valB = b.withdrawalPolicyName || b.withdrawalPolicy || '';
                         break;
               }

               if (typeof valA === 'number' && typeof valB === 'number') {
                    return direction === 'asc' ? valA - valB : valB - valA;
               }

               const cmp = String(valA).localeCompare(String(valB));
               return direction === 'asc' ? cmp : -cmp;
          });
     });

     filteredCount = computed(() => this.sortedVaults().length);

     summaryText = computed(() => {
          const info = this.vaultViewModelService.infoData();
          if (!info) return '';
          if (this.tab() === 'createVault' && info.participatingCount > 0) {
               const participatingWord = info.participatingCount === 1 ? 'vault' : 'vaults';
               if (info.ownedCount > 0) {
                    const ownedWord = info.ownedCount === 1 ? 'vault' : 'vaults';
                    return ` owns <strong>${info.ownedCount}</strong> ${ownedWord} and participates in <strong>${info.participatingCount}</strong> ${participatingWord}.`;
               }
               return ` participates in <strong>${info.participatingCount}</strong> ${participatingWord}.`;
          }
          return this.summaryTextConfigService.buildSummaryText(info.walletName, info.vaultCount, this.tab(), VAULT_SUMMARY_CONFIG);
     });

     emptyStateMessage = computed(() => {
          const count = this.infoData()?.vaultCount ?? 0;
          const tab = this.vaultViewModelService.activeTab();
          const query = this.searchQuery();
          const quickFilter = this.activeQuickFilter();

          if (query && this.filteredVaults().length === 0) {
               return `No vaults matching "${query}"`;
          }
          if (quickFilter === 'owned' && this.filteredVaults().length === 0) {
               return `No owned vaults found`;
          }
          if (quickFilter === 'iou' && this.filteredVaults().length === 0) {
               return `No IOU vaults found`;
          }
          if (quickFilter === 'mpt' && this.filteredVaults().length === 0) {
               return `No MPT vaults found`;
          }
          if (quickFilter === 'xrp' && this.filteredVaults().length === 0) {
               return `No XRP vaults found`;
          }
          if (count === 0) {
               switch (tab) {
                    case 'createVault':
                         return 'No Vault participation or ownership found.';
                    case 'modifyVault':
                         return 'This wallet has no Vaults it can modify.';
                    case 'clawbackVault':
                         return 'This wallet has no Vaults it can claw back from.';
                    case 'deleteVault':
                         return 'This wallet has no Vaults to delete.';
                    default:
                         return 'No vaults found.';
               }
          }
          return '';
     });

     emptyStateSubMessage = computed(() => {
          const tab = this.vaultViewModelService.activeTab();
          const query = this.searchQuery();

          if (query && this.filteredVaults().length === 0) return 'Try a different search term';
          if (tab === 'createVault' && this.totalCount() === 0) return 'Create a vault or participate in a vault to see it here.';
          if (tab === 'modifyVault' && this.totalCount() === 0) return 'Only vaults owned by this wallet can be modified.';
          if (tab === 'clawbackVault' && this.totalCount() === 0) return 'Only the vault owner can claw back assets.';
          if (tab === 'deleteVault' && this.totalCount() === 0) return 'Create a vault first to delete it.';

          return '';
     });

     getQuickFilterClass(filterKey: string): string {
          const isActive = this.activeQuickFilter() === filterKey;
          let colorClass: string;
          switch (filterKey) {
               case 'owned':
                    colorClass = 'btn-filter-green';
                    break;
               case 'iou':
                    colorClass = 'btn-filter-amber';
                    break;
               case 'mpt':
                    colorClass = 'btn-filter-purple';
                    break;
               case 'xrp':
                    colorClass = 'btn-filter-blue';
                    break;
               default:
                    colorClass = 'btn-filter-blue';
                    break;
          }
          return isActive ? `${colorClass} ${colorClass}-active` : colorClass;
     }

     onSearchChange(value: string) {
          this.searchQuery.set(value);
     }

     setQuickFilter(filter: VaultQuickFilterKey) {
          this.activeQuickFilter.set(filter);
     }

     onSortChange(event: SortChangeEvent) {
          const validKeys: SortKey[] = ['amount', 'owner', 'sequence'];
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

     isVaultExpanded(vault: AnyVaultDisplayItem): boolean {
          return this.expandedVaultIds().has(String(vault.index || vault.id || vault.VaultSequence));
     }

     toggleVaultExpanded(vault: AnyVaultDisplayItem): void {
          const id = String(vault.index || vault.id || vault.VaultSequence);
          this.expandedVaultIds.update(expanded => {
               const next = new Set(expanded);
               next.has(id) ? next.delete(id) : next.add(id);
               return next;
          });
     }

     onVaultClick(vault: AnyVaultDisplayItem) {
          if (!vault) return;
          if (this.tab() === 'createVault') return;

          // Pass the vault ID (index) to the util service
          this.vaultUtilService.onVaultSelectedInUi(vault);
          this.vaultSelected.emit(vault);
          this.toggleInfoPanel.emit();
     }

     onSharedMPTClick(vault: AnyVaultDisplayItem) {
          if (!vault) return;
          if (this.tab() === 'createVault') return;

          // Pass the vault ID (index) to the util service
          this.vaultUtilService.onVaultSelectedInUi(vault);
          this.vaultSelected.emit(vault);
          this.toggleInfoPanel.emit();
     }

     formatVaultId(vault: AnyVaultDisplayItem): string {
          const id = vault.index || vault.id;
          if (!id) return 'N/A';

          // If it's a string, truncate it
          if (typeof id === 'string') {
               if (id.length > 16) {
                    return `${id.slice(0, 8)}...${id.slice(-8)}`;
               }
               return id;
          }

          // If it's a number, just return it as a string
          return String(id);
     }
}

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import { DelegateTransactionViewModelService } from '../../../../services/delegate/delegate-transaction-view-model/delegate-transaction-view-model.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { SummaryContainerComponent } from '../../../shared/ui-components/summary/summary-container/summary-container.component';
import { SummaryItemComponent } from '../../../shared/ui-components/summary/summary-item/summary-item.component';
import { XRPLDelegate } from '../../constants/delegate.types';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { SortChangeEvent, SortControlComponent, SortOption } from '../../../shared/sort-control/sort-control.component';

type DelegateSortKey = 'address' | 'permissionCount';

@Component({
     selector: 'app-delegate-summary',
     standalone: true,
     imports: [FormsModule, NgIcon, SummaryContainerComponent, SummaryItemComponent, SortControlComponent],
     templateUrl: './delegate-summary.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DelegateSummaryComponent {
     public readonly viewModel = inject(DelegateTransactionViewModelService);
     public readonly copyUtilService = inject(CopyUtilService);
     private readonly walletManagerService = inject(WalletManagerService);

     readonly info = this.viewModel.infoData;
     readonly tab = this.viewModel.activeTab;
     readonly searchQuery = signal('');
     readonly sortBy = signal<DelegateSortKey>('address');
     readonly sortDirection = signal<'asc' | 'desc'>('asc');
     readonly sortOptions: SortOption[] = [
          { key: 'address', label: 'Delegate Wallet' },
          { key: 'permissionCount', label: 'Permission Count' },
     ];
     readonly delegations = computed<XRPLDelegate[]>(() => {
          const query = this.searchQuery().trim().toLowerCase();
          let list = [...(this.info()?.existingDelegations ?? [])];

          if (query) {
               list = list.filter(delegation => {
                    const address = delegation.Authorize || '';
                    return (
                         address.toLowerCase().includes(query) ||
                         this.getDisplayAddress(address).toLowerCase().includes(query) ||
                         this.matchesWalletName(address, query) ||
                         delegation.Permissions.some(permission => permission.Permission.PermissionValue.toLowerCase().includes(query))
                    );
               });
          }

          return list.sort((a, b) => {
               if (this.sortBy() === 'permissionCount') {
                    const cmp = (a.Permissions.length ?? 0) - (b.Permissions.length ?? 0);
                    return this.sortDirection() === 'asc' ? cmp : -cmp;
               }
               const cmp = this.getDisplayAddress(a.Authorize || '').localeCompare(this.getDisplayAddress(b.Authorize || ''));
               return this.sortDirection() === 'asc' ? cmp : -cmp;
          });
     });
     readonly totalCount = computed(() => this.info()?.delegationCount ?? 0);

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
               return walletAddress === normalizedAddress && String(wallet.name ?? '').toLowerCase().includes(query);
          });
     }

     onSearchChange(value: string): void {
          this.searchQuery.set(value);
     }

     onSortChange(event: SortChangeEvent): void {
          if (event.key === 'address' || event.key === 'permissionCount') {
               this.sortBy.set(event.key);
               this.sortDirection.set(event.direction);
          }
     }

     clearSearch(): void {
          this.searchQuery.set('');
     }

     onDelegationClick(delegation: XRPLDelegate): void {
          if (this.tab() !== 'delegateClear') return;
          const store = this.viewModel.delegateStore;
          store.setField('destination', delegation.Authorize || '');
          store.setField('selected', new Set<number>());
     }

     readonly summaryText = computed(() => {
          const count = this.totalCount();
          if (count === 0) return ' has not granted permissions to any delegate.';
          return ` has granted permissions to <strong>${count}</strong> delegate${count === 1 ? '' : 's'}${this.tab() === 'delegateClear' ? ' that can be changed or removed.' : '.'}`;
     });

     readonly emptyStateMessage = computed(() => (this.tab() === 'delegateClear' ? 'This wallet has not granted permissions to any delegate.' : 'This wallet has not delegated any permissions yet.'));

     readonly emptyStateSubMessage = computed(() => (this.tab() === 'delegateClear' ? 'Only the wallet that granted the permissions can change or remove them.' : 'Choose an account to receive the actions it may perform on your behalf.'));
}

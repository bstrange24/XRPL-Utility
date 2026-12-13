import { Component, inject, output, ChangeDetectionStrategy, signal, effect, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { LucideAngularModule } from 'lucide-angular';
import { AccountChangesStoreService } from '../../../../services/account-balance-changes/account-changes-store/account-changes-store.service';
import { AccountChangesViewModelService } from '../../../../services/account-balance-changes/account-changes-view-model/account-changes-view-model.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { BalanceChange } from '../../constants/account-balance.types';

@Component({
     selector: 'app-account-changes-table',
     standalone: true,
     changeDetection: ChangeDetectionStrategy.OnPush,
     imports: [CommonModule, ScrollingModule, MatButtonModule, MatTooltipModule, MatProgressSpinnerModule, LucideAngularModule],
     templateUrl: './account-changes-table.component.html',
     styleUrl: './account-changes-table.component.css',
})
export class AccountChangesTableComponent implements OnDestroy {
     public readonly store = inject(AccountChangesStoreService);
     public readonly viewModel = inject(AccountChangesViewModelService);
     public readonly txUiService = inject(TransactionUiService);
     private readonly copyUtilService = inject(CopyUtilService);

     readonly scrolledToBottom = output<void>();
     readonly endReached = signal(false);
     private readonly mobileMediaQuery = window.matchMedia('(max-width: 767px)');
     readonly rowItemSize = signal(this.mobileMediaQuery.matches ? 132 : 52);
     private readonly onMobileChange = (event: MediaQueryListEvent) => this.rowItemSize.set(event.matches ? 132 : 52);

     constructor() {
          this.mobileMediaQuery.addEventListener('change', this.onMobileChange);
          effect(() => {
               if (this.store.loadingInitial()) {
                    this.endReached.set(false);
               }
          });
     }

     ngOnDestroy(): void {
          this.mobileMediaQuery.removeEventListener('change', this.onMobileChange);
     }

     onScroll(event: Event): void {
          const el = event.target as HTMLElement;
          const nearBottom = el.scrollHeight - el.scrollTop <= el.clientHeight + 200;

          if (!nearBottom) {
               this.endReached.set(false);
               return;
          }

          if (!this.store.loadingMore() && this.store.hasMoreData()) {
               this.scrolledToBottom.emit();
          }

          if (!this.store.loadingMore() && !this.store.hasMoreData()) {
               this.endReached.set(true);
          }
     }

     copyToClipboard(text: string): void {
          this.copyUtilService.copyTxHash(text);
     }

     trackByHash(index: number, item: BalanceChange): string {
          return `${item.hash}-${index}`;
     }
}

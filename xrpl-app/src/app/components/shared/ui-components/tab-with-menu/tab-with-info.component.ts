import { ChangeDetectionStrategy, Component, input, output, computed, inject } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { toSignal } from '@angular/core/rxjs-interop';
import { TabConfig, TabMetaInfo } from '../../../../core/app.constants';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { AmmStoreService } from '../../../../services/amm/amm-store/amm-store.service';
import { LoanBrokerStoreService } from '../../../../services/loan-broker/loan-broker-store/loan-broker-store.service';

@Component({
     selector: 'app-tab-menu-with-info',
     standalone: true,
     imports: [NgIcon, LucideAngularModule],
     templateUrl: './tab-with-info.component.html',
     styleUrl: './tab-with-info.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabMenuWithInfoComponent {
     private readonly themeService = inject(ThemeService);
     private readonly mptStoreService = inject(MptStoreService);
     public readonly vaultStoreService = inject(VaultStoreService);
     public readonly ammStoreService = inject(AmmStoreService);
     public readonly loanBrokerStoreService = inject(LoanBrokerStoreService);

     // Required inputs
     tabs = input.required<TabConfig[]>();
     active = input<string>(); // current tab key
     metaMap = input<Record<string, TabMetaInfo>>({}); // key → meta

     // Output — parent handles tab change
     activeChange = output<string>();

     // Convert observable to signal
     isDark = toSignal(this.themeService.darkMode$, { initialValue: false });

     // Get icon color based on theme
     getIconColor(): string {
          const meta = this.currentMeta();
          if (!meta) return '';

          // If meta has color, use it (light mode only, will be adjusted for dark)
          if (meta.color) {
               return meta.color;
          }

          // Default colors for different variants
          return this.isDark() ? '#3b82f6' : '#2563eb';
     }

     tabButtonClasses = computed(() => {
          const count = this.tabs().length;
          return {
               // Container classes
               containerWidth: count === 1 ? 'w-full' : 'w-fit',
               containerJustify: count === 1 ? 'justify-stretch' : 'justify-start',

               // Button classes
               buttonPadding: count === 1 ? 'px-6 py-3' : count > 3 ? 'px-3 py-2' : 'px-4 py-2',
               buttonTextSize: count === 1 ? 'text-base' : 'text-sm',
               buttonGap: count === 1 ? 'gap-2' : 'gap-1.5',
               iconSize: count === 1 ? '20' : '16',
          };
     });

     getButtonClasses(tabCount: number, isActive: boolean): string {
          const baseClasses = 'menu-btn rounded-[14px] font-medium transition-all flex items-center';
          const sizeClasses = tabCount === 1 ? 'px-6 py-3 text-base gap-2' : tabCount > 3 ? 'px-3 py-2 text-sm gap-1' : 'px-4 py-2 text-sm gap-1.5';
          const activeClass = isActive ? 'active' : '';
          return `${baseClasses} ${sizeClasses} ${activeClass}`.trim();
     }

     getTabBorderColor(tab: TabConfig): string {
          return this.getTabIconColor(tab);
     }

     selectTab(key: string, event: MouseEvent): void {
          this.activeChange.emit(key);
          const target = event.currentTarget as HTMLElement | null;
          if (window.matchMedia('(max-width: 767px)').matches) {
               target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          }
     }

     onTabKeydown(event: KeyboardEvent, currentIndex: number): void {
          const tabCount = this.tabs().length;
          if (tabCount < 2) return;

          let nextIndex: number;
          switch (event.key) {
               case 'ArrowRight':
               case 'ArrowDown':
                    nextIndex = (currentIndex + 1) % tabCount;
                    break;
               case 'ArrowLeft':
               case 'ArrowUp':
                    nextIndex = (currentIndex - 1 + tabCount) % tabCount;
                    break;
               case 'Home':
                    nextIndex = 0;
                    break;
               case 'End':
                    nextIndex = tabCount - 1;
                    break;
               default:
                    return;
          }

          event.preventDefault();
          this.activeChange.emit(this.tabs()[nextIndex].key);

          const tabList = (event.currentTarget as HTMLElement | null)?.parentElement;
          const buttons = tabList?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
          buttons?.[nextIndex]?.focus();
     }

     getTabIcon(tab: TabConfig): string {
          if (this.active() === 'impairLoan' && tab.key === 'impairLoan') {
               return this.loanBrokerStoreService.impairmentAction() === 'impair' ? 'heroExclamationCircle' : 'heroCheckCircle';
          }
          if (this.active() === 'lockMpt' && tab.key === 'lockMpt') {
               return this.mptStoreService.lockAction() === 'lock' ? 'heroLockClosed' : 'heroLockOpen';
          }
          if (this.active() === 'coverDeposit' && tab.key === 'coverDeposit') {
               return this.loanBrokerStoreService.coverAction() === 'deposit' ? 'heroArrowDownCircle' : 'heroArrowUpCircle';
          }
          if (this.active() === 'depositToAMM' && tab.key === 'depositToAMM') {
               return this.ammStoreService.ammAction() === 'deposit' ? 'heroArrowDownCircle' : 'heroArrowUpCircle';
          }
          if (this.active() === 'depositVault' && tab.key === 'depositVault') {
               return this.vaultStoreService.vaultAction() === 'deposit' ? 'heroArrowDownCircle' : 'heroArrowUpCircle';
          }
          if (this.active() === 'authorizeMpt' && tab.key === 'authorizeMpt') {
               return this.mptStoreService.authAction() === 'authorize' ? 'shield-check' : 'shield-off';
          }
          return tab.icon;
     }

     getTabIconColor(tab: TabConfig): string {
          if (this.active() === 'impairLoan' && tab.key === 'impairLoan') {
               return this.loanBrokerStoreService.impairmentAction() === 'impair' ? '#f59e0b' : '#10b981';
          }
          if (this.active() === 'lockMpt' && tab.key === 'lockMpt') {
               return this.mptStoreService.lockAction() === 'lock' ? '#ef4444' : '#a855f7';
          }
          if (this.active() === 'coverDeposit' && tab.key === 'coverDeposit') {
               return this.loanBrokerStoreService.coverAction() === 'deposit' ? '#10b981' : '#3b82f6';
          }
          if (this.active() === 'depositToAMM' && tab.key === 'depositToAMM') {
               return this.ammStoreService.ammAction() === 'deposit' ? '#10b981' : '#3b82f6';
          }
          if (this.active() === 'depositVault' && tab.key === 'depositVault') {
               return this.vaultStoreService.vaultAction() === 'deposit' ? '#10b981' : '#3b82f6';
          }
          if (this.active() === 'authorizeMpt' && tab.key === 'authorizeMpt') {
               return this.mptStoreService.authAction() === 'authorize' ? '#fbbf24' : '#ef4444';
          }
          return tab.color ?? '#2563eb';
     }

     currentMeta = computed(() => {
          const key = this.active();
          const base = key ? this.metaMap()[key] : undefined;

          if (!base) return base;

          if (key === 'authorizeMpt') {
               const action = this.mptStoreService.authAction();

               return {
                    ...base,
                    title: action === 'authorize' ? 'Authorize MPT Token' : 'Revoke MPT Authorization',
                    desc: action === 'authorize' ? 'Authorize this account to hold or interact with the MPT.' : 'Remove authorization for this account to hold or interact with the MPT.',
                    icon: action === 'authorize' ? 'shield-check' : 'shield-off',
                    color: action === 'authorize' ? '#fbbf24' : '#ef4444',
               };
          }

          if (key === 'lockMpt') {
               const action = this.mptStoreService.lockAction();

               return {
                    ...base,
                    title: action === 'lock' ? 'Lock MPT' : 'Unlock MPT',
                    desc: action === 'lock' ? 'Prevent this account from sending the MPT.' : 'Allow this account to send the MPT again.',
                    icon: action === 'lock' ? 'heroLockClosed' : 'heroLockOpen',
                    color: action === 'lock' ? '#ef4444' : '#a855f7',
               };
          }

          if (key === 'depositVault') {
               const action = this.vaultStoreService.vaultAction();

               return {
                    ...base,
                    title: action === 'deposit' ? 'Deposit Asset' : 'Withdraw Asset',
                    desc: action === 'deposit' ? 'Deposit an asset in the vault.' : 'Withdraw an asset from the vault.',
                    icon: action === 'deposit' ? 'heroArrowDownCircle' : 'heroArrowUpCircle',
                    color: action === 'deposit' ? '#10b981' : '#3b82f6',
               };
          }

          if (key === 'depositToAMM') {
               const action = this.ammStoreService.ammAction();

               return {
                    ...base,
                    title: action === 'deposit' ? 'Deposit Assets to AMM' : 'Withdraw Assets from AMM',
                    desc: action === 'deposit' ? 'Deposit assets to an AMM for the selected currency pair.' : 'Withdraw assets from an AMM for the selected currency pair.',
                    icon: action === 'deposit' ? 'heroArrowDownCircle' : 'heroArrowUpCircle',
                    color: action === 'deposit' ? '#10b981' : '#3b82f6',
               };
          }

          if (key === 'coverDeposit') {
               const action = this.loanBrokerStoreService.coverAction();

               return {
                    ...base,
                    title: action === 'deposit' ? 'Deposit First-Loss Capital' : 'Withdraw First-Loss Capital',
                    desc: action === 'deposit' ? 'Deposit First-Loss Capital into the Loan Broker.' : 'Withdraw First-Loss Capital from the Loan Broker.',
                    icon: action === 'deposit' ? 'heroArrowDownCircle' : 'heroArrowUpCircle',
                    color: action === 'deposit' ? '#10b981' : '#3b82f6',
               };
          }

          if (key === 'impairLoan') {
               const action = this.loanBrokerStoreService.impairmentAction();

               return {
                    ...base,
                    title: action === 'impair' ? 'Impair Loan' : 'Unimpair Loan',
                    desc: action === 'impair' ? 'Mark a loan as impaired.' : 'Remove impairment status from a loan.',
                    icon: action === 'impair' ? 'heroExclamationCircle' : 'heroCheckCircle',
                    color: action === 'impair' ? '#f59e0b' : '#10b981',
               };
          }

          return base;
     });
}

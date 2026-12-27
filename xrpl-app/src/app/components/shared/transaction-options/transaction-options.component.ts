import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { TransactionUiService } from '../../../services/transaction-ui/transaction-ui.service';
import { UtilsService } from '../../../services/utils/util-service/utils.service';
import { SelectSearchDropdownComponent } from '../ui-components/select-search-dropdown/select-search-dropdown.component';
import { XrplTxOptionsStore } from '../stores/xrpl-tx-options.store';
import { AccountConfiguratorStoreService } from '../../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { WalletManagerService } from '../../../services/wallets/manager/wallet-manager.service';
import { ToggleSliderComponent } from '../toggle-slider/toggle-slider.component';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { ThemeService } from '../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
     selector: 'app-transaction-options',
     standalone: true,
     imports: [CommonModule, FormsModule, LucideAngularModule, SelectSearchDropdownComponent, MatSlideToggleModule, ToggleSliderComponent, NgIcon],
     templateUrl: './transaction-options.component.html',
     styleUrl: './transaction-options.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionOptionsComponent {
     private readonly themeService = inject(ThemeService);
     private readonly elementRef = inject(ElementRef);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });
     public readonly txUiService = inject(TransactionUiService);
     public readonly utilsService = inject(UtilsService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly accountConfiguratorStoreService = inject(AccountConfiguratorStoreService);
     public readonly walletManagerService = inject(WalletManagerService);
     Array = Array;
     readonly showTransactionOptions = signal(false);

     toggleTransactionOptions(): void {
          this.showTransactionOptions.update(value => !value);
     }

     // Signals
     readonly activeTab = input<() => string>();
     readonly showWhenTab = input<string | string[]>('*');

     readonly multiSigningEnabled = input.required<boolean>();
     readonly regularKeySigningEnabled = input.required<boolean>();

     readonly showMemo = input<boolean>(true);
     readonly showMultiSign = input<boolean>(true);
     readonly showRegularKey = input<boolean>(true);
     readonly showTicket = input<boolean>(true);
     readonly showSimulate = input<boolean>(true);
     readonly hideTicketForBatch = input<boolean>(false);
     readonly showBatch = input<boolean>(false);
     readonly batchChecked = input<boolean>(false);
     readonly batchChange = output<boolean>();

     private readonly clearTicketForBatchEffect = effect(() => {
          if (!this.hideTicketForBatch()) return;
          this.xrplTxOptionsStore.setField('isTicket', false);
          this.xrplTxOptionsStore.setField('selectedSingleTicket', '');
          this.xrplTxOptionsStore.setField('selectedTickets', []);
          this.xrplTxOptionsStore.setField('isSimulateEnabled', false);
     });

     readonly isDeleteAccount = computed(() => {
          const activeTab: unknown = this.activeTab?.();
          if (typeof activeTab !== 'function') return false;
          return (activeTab as () => unknown)() === 'deleteAccount';
     });

     private readonly applyDeleteAccountDividerEffect = effect(() => {
          const isDelete = this.isDeleteAccount();
          queueMicrotask(() => {
               const panel = this.elementRef.nativeElement.querySelector('.transaction-options-panel') as HTMLElement | null;
               if (!panel) return;
               // if (isDelete) {
               //      panel.style.setProperty('border', '0', 'important');
               //      panel.style.setProperty('border-bottom', `1px solid ${this.isDark() ? '#334155' : '#374151'}`, 'important');
               //      panel.style.setProperty('margin-bottom', '0', 'important');
               //      panel.style.setProperty('padding-bottom', '20px', 'important');
               // } else {
               panel.style.removeProperty('border');
               panel.style.removeProperty('border-bottom');
               panel.style.removeProperty('margin-bottom');
               panel.style.removeProperty('padding-bottom');
               // }
          });
     });

     private readonly applySimulateButtonLabelsEffect = effect(() => {
          const isSimulateEnabled = this.xrplTxOptionsStore.isSimulateEnabled();
          queueMicrotask(() => {
               const host = this.elementRef.nativeElement as HTMLElement;
               const container = host.closest('form') ?? host.parentElement;
               if (!container) return;

               const buttons = container.querySelectorAll<HTMLButtonElement>('button.btn-red, button.btn-primary, button.btn-green, button.btn-blue, button.btn-amber, button.btn-purple');

               buttons.forEach(button => {
                    const currentLabel = button.textContent?.trim() ?? '';
                    const storedOriginalLabel = button.dataset['originalActionLabel'];
                    const nonSimulationLabels = new Set(['Generate Condition', 'Generate Claim Signature', '+ Add Another Authorized Address', '+ Add Another Signer']);
                    const originalLabel = storedOriginalLabel ?? currentLabel;

                    if (nonSimulationLabels.has(originalLabel)) {
                         button.textContent = originalLabel;
                         return;
                    }

                    if (storedOriginalLabel) {
                         if (isSimulateEnabled) {
                              button.textContent = /^simulate\b/i.test(storedOriginalLabel) ? storedOriginalLabel : `Simulate ${storedOriginalLabel}`;
                         } else {
                              button.textContent = storedOriginalLabel;
                         }
                         return;
                    }

                    if (/^simulate\b/i.test(currentLabel)) return;

                    if (isSimulateEnabled) {
                         button.dataset['originalActionLabel'] = currentLabel;
                         button.textContent = `Simulate ${currentLabel}`;
                    } else {
                         button.textContent = currentLabel;
                    }
               });
          });
     });

     // Computed
     showPanel = computed(() => {
          const tab = this.activeTab()?.() ?? '';
          const allowed = this.showWhenTab();

          if (allowed === '*') return true;

          if (Array.isArray(allowed)) {
               return allowed.includes(tab);
          }

          return allowed === tab;
     });

     ticketItems = computed(() => {
          return this.xrplTxOptionsStore.ticketArray().map((ticket: any) => ({
               id: ticket,
               display: `Ticket #${ticket}`,
               secondary: `Sequence: ${ticket}`,
               isCurrentAccount: false,
               isCurrentCode: false,
               isCurrentToken: false,
          }));
     });

     selectedTicketItem = computed(() => {
          const selected = this.xrplTxOptionsStore.selectedSingleTicket();
          if (!selected) return null;
          return this.ticketItems().find((i: { id: string }) => i.id === selected) || null;
     });

     // Memo Management Methods
     addMemo() {
          const currentMemos = this.xrplTxOptionsStore.memos();
          this.xrplTxOptionsStore.updateMemos([
               ...currentMemos,
               {
                    Memo: {
                         MemoData: '',
                         MemoType: '',
                         MemoFormat: '',
                    },
               },
          ]);
     }

     removeMemo(index: number) {
          const currentMemos = this.xrplTxOptionsStore.memos();
          const updatedMemos = currentMemos.filter((_: any, i: number) => i !== index);
          this.xrplTxOptionsStore.updateMemos(updatedMemos);
     }

     updateMemoData(index: number, data: string) {
          const currentMemos = this.xrplTxOptionsStore.memos();
          const updatedMemos = [...currentMemos];
          updatedMemos[index] = {
               ...updatedMemos[index],
               Memo: {
                    ...updatedMemos[index].Memo,
                    MemoData: data,
               },
          };
          this.xrplTxOptionsStore.updateMemos(updatedMemos);
     }

     updateMemoType(index: number, type: string) {
          const currentMemos = this.xrplTxOptionsStore.memos();
          const updatedMemos = [...currentMemos];
          updatedMemos[index] = {
               ...updatedMemos[index],
               Memo: {
                    ...updatedMemos[index].Memo,
                    MemoType: type,
               },
          };
          this.xrplTxOptionsStore.updateMemos(updatedMemos);
     }

     updateMemoFormat(index: number, format: string) {
          const currentMemos = this.xrplTxOptionsStore.memos();
          const updatedMemos = [...currentMemos];
          updatedMemos[index] = {
               ...updatedMemos[index],
               Memo: {
                    ...updatedMemos[index].Memo,
                    MemoFormat: format,
               },
          };
          this.xrplTxOptionsStore.updateMemos(updatedMemos);
     }

     // Actions
     toggleSimulate(value: boolean) {
          this.xrplTxOptionsStore.setField('isSimulateEnabled', value);
          this.txUiService.toggleSimulate();
     }

     toggleShowEnableTrustline(value: boolean) {
          this.xrplTxOptionsStore.setField('showEnableTrustline', value);
     }

     onMemoToggled(enabled: boolean) {
          this.xrplTxOptionsStore.setField('isMemoEnabled', enabled);

          if (!enabled) {
               this.xrplTxOptionsStore.updateMemos([]);
          } else if (this.xrplTxOptionsStore.memos().length === 0) {
               // Add one empty memo by default when toggling on
               this.addMemo();
          }
     }

     onMemoInput(value: string) {
          const cleaned = value
               .split(',')
               .map(v => v.trim())
               .filter(Boolean);
          this.xrplTxOptionsStore.updateMemos(cleaned);
     }

     clearMemoData(index: number, event: MouseEvent) {
          event.stopPropagation();
          this.xrplTxOptionsStore.clearMemoData(index);
     }

     clearMemoType(index: number, event: MouseEvent) {
          event.stopPropagation();
          this.xrplTxOptionsStore.clearMemoType(index);
     }

     clearMemoFormat(index: number, event: MouseEvent) {
          event.stopPropagation();
          this.xrplTxOptionsStore.clearMemoFormat(index);
     }

     clearAllMemoFields(index: number) {
          this.xrplTxOptionsStore.clearAllMemoFields(index);
     }

     onMultiSignToggled(enabled: boolean) {
          this.xrplTxOptionsStore.setField('useMultiSign', enabled);

          if (this.xrplTxOptionsStore.isRegularKeyAddress()) {
               this.xrplTxOptionsStore.setField('isRegularKeyAddress', false);
          }

          if (!enabled) return;

          const store = this.accountConfiguratorStoreService;
          this.utilsService.toggleMultiSign(this.xrplTxOptionsStore.useMultiSign(), this.accountConfiguratorStoreService.signers(), this.walletManagerService.getSelectedWallet()?.classicAddress || '');

          store.setField(
               'multiSignAddress',
               this.accountConfiguratorStoreService
                    .signers()
                    .map((s: { Account: any }) => s.Account)
                    .join(',\n')
          );

          store.setField(
               'multiSignSeeds',
               this.accountConfiguratorStoreService
                    .signers()
                    .map((s: { seed: any }) => s.seed)
                    .join(',\n')
          );

          store.setField('signerQuorum', this.accountConfiguratorStoreService.signerQuorum());
     }

     onRegularKeyToggled(enabled: boolean) {
          if (this.xrplTxOptionsStore.useMultiSign()) {
               this.xrplTxOptionsStore.setField('useMultiSign', false);
          }

          this.xrplTxOptionsStore.setField('isRegularKeyAddress', enabled);
     }

     hasAnyOptionEnabled = computed(() => this.xrplTxOptionsStore.isMemoEnabled() || this.xrplTxOptionsStore.useMultiSign() || this.xrplTxOptionsStore.isRegularKeyAddress() || this.xrplTxOptionsStore.isTicket());
}

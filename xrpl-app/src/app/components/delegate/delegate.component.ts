import { CommonModule } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import * as xrpl from 'xrpl';

import { AppConstants, TabConfig, TabMetaInfo } from '../../core/app.constants';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { DelegateStoreService } from '../../services/delegate/delegate-store/delegate-store.service';
import { DelegateTransactionOrchestratorService } from '../../services/delegate/delegate-transaction-orchestrator/delegate-transaction-orchestrator.service';
import { DelegateTransactionViewModelService } from '../../services/delegate/delegate-transaction-view-model/delegate-transaction-view-model.service';
import { DelegateUtilService } from '../../services/delegate/delegate-util/delegate-util.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { Wallet, WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { DELEGATE_TAB } from './constants/delegate.constants';
import { DelegateActionTypes, DelegateTxConfig } from './constants/delegate.types';
import { DELEGATE_TAB_META, DELEGATE_TABS } from './constants/delegate.ui';
import { DelegateClearComponent } from './tab/delegate-clear/delegate-clear.component';
import { DelegateCreateComponent } from './tab/delegate-create/delegate-create.component';
import { DelegateRequirementInfoComponent } from './ui-components/delegate-requirement-info/delegate-requirement-info.component';
import { DelegateSummaryComponent } from './ui-components/delegate-summary/delegate-summary.component';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';
import { LucideAngularModule } from 'lucide-angular';

@Component({
     selector: 'app-delegate',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, WarningMessageComponent, ExecutionTimeDisplayComponent, TransactionOptionsComponent, TransactionPreviewComponent, DelegateCreateComponent, DelegateClearComponent, ButtonTooltipComponent, ValidationErrorsComponent],
     templateUrl: './delegate.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountDelegateComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     private readonly rightPanelService = inject(RightPanelService);
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly delegateTransactionOrchestratorService = inject(DelegateTransactionOrchestratorService);
     public readonly delegateUtilService = inject(DelegateUtilService);
     public readonly delegateTransactionViewModelService = inject(DelegateTransactionViewModelService);
     public readonly delegateStore = inject(DelegateStoreService);

     readonly menuTabs: TabConfig[] = DELEGATE_TABS;
     readonly tabMeta: Record<string, TabMetaInfo> = DELEGATE_TAB_META;
     private accountDetailsRequestId = 0;
     readonly showExecutionTime = signal(false);
     readonly delegateValidationErrors = signal<string[]>([]);
     readonly submissionErrors = signal<string[]>([]);

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }

     private delegateWalletAddress(): string {
          return this.currentWallet()?.classicAddress || this.currentWallet()?.address || this.walletManagerService.getSelectedWallet()?.classicAddress || '';
     }

     /** Only the account that granted a delegation can change or clear it. */
     readonly grantedDelegations = computed(() => {
          const wallet = this.delegateWalletAddress();
          return this.delegateStore.existingDelegations().filter(delegation => delegation.Account === wallet);
     });

     readonly roleValidationErrors = computed(() => {
          if (this.delegateTransactionViewModelService.activeTab() !== 'delegateClear') return [];
          if (!this.hasWallets() || this.isSummaryLoading()) return [];
          if (this.grantedDelegations().length === 0) return ['This wallet has not granted permissions to any delegate. Only the account that granted a delegation can clear it.'];
          return [];
     });

     readonly delegateFieldErrors = computed(() => {
          if (this.delegateTransactionViewModelService.activeTab() !== 'delegateCreate') return [];
          const wallet = this.delegateWalletAddress();
          const destination = (this.selectedDestinationAddress() || this.delegateStore.destination() || '').trim();
          if (wallet && destination && destination === wallet) return ['A wallet cannot delegate permissions to itself. Choose a different delegate account.'];
          return [];
     });

     readonly displayedValidationErrors = computed(() => [...new Set([...this.delegateValidationErrors(), ...this.delegateFieldErrors(), ...this.roleValidationErrors(), ...this.submissionErrors()])]);
     readonly delegateDrawerOpen = signal(false);
     private delegateReturnFocus: HTMLElement | null = null;
     private delegateBodyOverflow: string | null = null;

     readonly canPerformAction = computed(() => {
          if (!this.connectionGuard.isConnectionReady() || !this.isIdle() || !this.hasWallets()) return false;

          if (this.delegateTransactionViewModelService.activeTab() === 'delegateCreate') {
               const selectedCount = this.delegateStore.selected().size;
               if (this.delegateFieldErrors().length > 0) return false;
               return !!this.selectedDestinationAddress() && selectedCount > 0 && selectedCount <= 10;
          }
          if (this.roleValidationErrors().length > 0) return false;

          const selectedDestination = this.delegateStore.destination();
          const accountAddress = this.currentWallet()?.address;
          return !!selectedDestination && selectedDestination !== accountAddress && this.delegateStore.existingDelegations().some(delegation => delegation.Account === accountAddress && delegation.Authorize === selectedDestination);
     });

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();

          // Typed or dropdown-selected destinations on the grant tab must reach the store used by the transaction builder
          effect(() => {
               const destination = this.selectedDestinationAddress();
               if (this.delegateTransactionViewModelService.activeTab() === 'delegateCreate') {
                    untracked(() => {
                         this.delegateStore.setField('destination', destination);
                         const accountAddress = this.currentWallet()?.address || this.currentWallet()?.classicAddress || '';
                         this.delegateStore.setField('selected', this.delegateUtilService.getSelectedActionIds(accountAddress, destination));
                    });
               }
          });

          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.delegateBodyOverflow !== null) document.body.style.overflow = this.delegateBodyOverflow;
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: DelegateSummaryComponent,
               mainComponent: DelegateRequirementInfoComponent,
               summaryLabel: () => {
                    const count = this.delegateTransactionViewModelService.infoData()?.delegationCount ?? 0;
                    return `${count} ${count === 1 ? 'Delegation' : 'Delegations'}`;
               },
          });
     }

     ngOnInit(): void {
          this.showExecutionTime.set(false);
          this.clearExecutionTime();
          this.applyTabFromQueryParam(this.route, DELEGATE_TAB, tab => this.setTab(tab));
     }


     protected override clearStaleAccountData(): void {
          this.delegateStore.setField('existingDelegations', []);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.selectedDestinationAddress.set('');
          this.delegateStore.setField('destination', '');
          this.delegateStore.setField('selected', new Set<number>());
          this.delegateStore.setField('existingDelegations', []);
          await this.getAccountDetails(false);
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');
     }

     setDelegateDestination(destination: string): void {
          this.delegateStore.setField('destination', destination);
          if (this.delegateTransactionViewModelService.activeTab() === 'delegateClear') {
               this.delegateStore.setField('selected', new Set<number>());
          }
          if (this.delegateTransactionViewModelService.activeTab() === 'delegateCreate') {
               this.selectedDestinationAddress.set(destination);
               const accountAddress = this.currentWallet()?.address || this.currentWallet()?.classicAddress || '';
               this.delegateStore.setField('selected', this.delegateUtilService.getSelectedActionIds(accountAddress, destination));
          }
     }

     async setTab(tab: string): Promise<void> {
          if (!DELEGATE_TAB.includes(tab as DelegateActionTypes)) return;
          this.delegateValidationErrors.set([]);
          this.submissionErrors.set([]);
          this.showExecutionTime.set(false);
          this.delegateTransactionViewModelService.activeTab.set(tab as DelegateActionTypes);
          this.clearInputFields();
          if (this.hasWallets()) await this.getAccountDetails(false);
          this.showExecutionTime.set(false);
          this.clearExecutionTime();
     }

     openDelegateOperation(tab: string, delegation?: any): void {
          if (!DELEGATE_TAB.includes(tab as DelegateActionTypes)) return;
          this.delegateValidationErrors.set([]);
          this.submissionErrors.set([]);
          this.showExecutionTime.set(false);
          this.delegateTransactionViewModelService.activeTab.set(tab as DelegateActionTypes);
          this.clearInputFields();
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          if (delegation) {
               const destination = delegation.Authorize || '';
               this.setDelegateDestination(destination);
          }
          this.openDelegateDrawer();
          if (this.hasWallets() && !delegation) void this.getAccountDetails(false);
     }

     openDelegateDrawer(): void {
          if (typeof document !== 'undefined' && !this.delegateDrawerOpen()) {
               this.delegateReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.delegateBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.delegateDrawerOpen.set(true);
     }

     closeDelegateDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.delegateDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.delegateBodyOverflow !== null) {
               document.body.style.overflow = this.delegateBodyOverflow;
               this.delegateBodyOverflow = null;
          }
          const target = this.delegateReturnFocus;
          this.delegateReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          return this.tabMeta[this.delegateTransactionViewModelService.activeTab()]?.title || 'Delegate Transaction';
     }

     operationDescription(): string {
          return this.tabMeta[this.delegateTransactionViewModelService.activeTab()]?.desc || 'Configure this delegation operation.';
     }

     toggleSelection(id: number): void {
          const selected = new Set(this.delegateStore.selected());
          if (selected.has(id)) {
               selected.delete(id);
          } else if (selected.size < 10) {
               selected.add(id);
          }
          this.delegateStore.setField('selected', selected);
     }

     async getAccountDetails(forceRefresh = false): Promise<void> {
          this.showExecutionTime.set(false);
          const selectedAddress = this.walletManagerService.getSelectedWallet()?.address;
          const requestId = ++this.accountDetailsRequestId;
          this.isSummaryLoading.set(true);
          if (!forceRefresh && selectedAddress) this.tryPrePopulateFromCache(selectedAddress);
          await this.withPerf('getAccountDetails', async () => {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    if (!env) throw new Error('Unable to get environment.');
                    if (requestId !== this.accountDetailsRequestId || selectedAddress !== this.walletManagerService.getSelectedWallet()?.address || env.wallet.classicAddress !== selectedAddress) return;

                    this.delegateUtilService.getExistingDelegations(env.accountObjects, env.wallet.classicAddress);
               } catch (error: any) {
                    console.error('Error in getAccountDetails:', error);
                    this.toastService.error(error.message || 'Failed to get delegated actions', AppConstants.TOAST.ERROR);
               } finally {
                    if (requestId === this.accountDetailsRequestId) {
                         this.isSummaryLoading.set(false);
                         this.txUiService.resetCurrentStepToIdle();
                    }
               }
          });
     }

     getButtonTooltip(): string {
          if (!this.connectionGuard.isConnectionReady()) return 'Connection not ready. Please wait.';
          if (!this.isIdle() || !this.hasWallets()) return 'Please wait or select a wallet.';

          if (this.delegateTransactionViewModelService.activeTab() === 'delegateCreate') {
               if (!this.selectedDestinationAddress()) return 'Select or enter the delegate account address.';
               const permissionCount = this.delegateStore.selected().size;
               if (!permissionCount) return 'Select at least one permission.';
               if (permissionCount > 10) return 'A maximum of 10 permissions can be granted.';
          } else {
               const selectedDestination = this.delegateStore.destination();
               if (!selectedDestination || selectedDestination === this.currentWallet()?.address || !this.delegateStore.existingDelegations().some(delegation => delegation.Account === this.currentWallet()?.address && delegation.Authorize === selectedDestination)) {
                    return 'Select a delegate granted permissions by this wallet.';
               }
          }

          return '';
     }

     async performAction(): Promise<void> {
          this.submissionErrors.set([]);
          if (!this.canPerformAction()) {
               const reason = this.roleValidationErrors()[0] || this.delegateFieldErrors()[0] || this.getButtonTooltip();
               if (reason) this.reportPageError(reason);
               return;
          }

          const currentTab = this.delegateTransactionViewModelService.activeTab();
          const wallet = this.currentWallet();
          let env: any;

          try {
               env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
                    includeTickets: true,
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (error: any) {
               console.error('prepareTxEnvironment failed:', error);
               this.reportPageError(error.message || 'Failed to prepare transaction environment.');
               return;
          }

          const config: DelegateTxConfig = {
               delegate: this.delegateStore.getAll(),
               account: this.accountConfiguratorStoreService.getAll(),
               txOptions: this.xrplTxOptionsStore.getAll(),
               wallet,
               preFetchedEnv: env,
          };

          let txResult: { success: boolean; hash?: string; error?: string } | null = null;
          await this.withPerf('performAction', async () => {
               try {
                    txResult = await this.delegateTransactionOrchestratorService.executeDelegateTx(currentTab, config);
               } catch (error: any) {
                    console.error(`[${currentTab}] execution failed:`, error);
                    const errorMessage = error.message || 'Unexpected error when submitting transaction.';
                    this.reportPageError(errorMessage);
               }
          });

          if (!txResult) {
               if (this.submissionErrors().length === 0) this.reportPageError('Unexpected error when submitting transaction.');
               return;
          }

          const completedResult = txResult as { success: boolean; error?: string };
          if (!completedResult.success) {
               this.reportPageError(completedResult.error || 'The delegate transaction did not succeed.');
               this.txUiService.resetCurrentStepToIdle();
               return;
          }

          await this.handleTxResult(txResult, env.client, env.wallet, '', '', '', { includeTicketObjects: true });
          this.showExecutionTime.set(true);
          this.txUiService.resetCurrentStepToIdle();
     }

     clearFields(): void {
          this.submissionErrors.set([]);
          this.showExecutionTime.set(false);
          this.clearInputFields();
          this.txUiService.clearAllOptionsAndMessages();
          this.clearExecutionTime();
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          this.updateSharedObjectsStore(env);
          this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
          this.delegateUtilService.getExistingDelegations(env.accountObjects, env.wallet.classicAddress);
     }

     protected override handleCachedAccountObjects(accountObjects: xrpl.AccountObjectsResponse, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.rememberDisplayedAccount(address);
          if (this.walletManagerService.getSelectedWallet()?.classicAddress === address) {
               this.delegateUtilService.getExistingDelegations(accountObjects, address);
          }
     }

     protected clearInputFields(): void {
          this.destinationSearchQuery.set('');
          this.selectedDestinationAddress.set('');
          this.delegateStore.setField('destination', '');
          this.delegateStore.setField('selected', new Set<number>());
          this.txUiService.disableAdditionalFields();
          this.xrplTxOptionsStore.setField('selectedTicketSequences', []);
          this.xrplTxOptionsStore.setField('ticketCountField', '');
     }
}

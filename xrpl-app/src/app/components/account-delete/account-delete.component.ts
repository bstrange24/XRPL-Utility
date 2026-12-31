import { OverlayModule } from '@angular/cdk/overlay';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { DropdownItem } from '../../models/dropdown-item.model';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { Wallet, WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { AppConstants } from '../../core/app.constants';
import * as xrpl from 'xrpl';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { SelectItem } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { XrplTransactionService } from '../../services/xrpl-transactions/xrpl-transaction.service';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { ACCOUNT_DELETE_TAB_META, ACCOUNT_DELETE_TABS } from './constants/account-delete.ui';
import { AccountDeleteOrchestratorService } from '../../services/account-delete/account-delete-orchestrator/account-delete-orchestrator.service';
import { AccountDeleteUtilService } from '../../services/account-delete/account-delete-util/account-delete-util.service';
import { AccountDeleteViewModelService } from '../../services/account-delete/account-delete-view-model/account-delete-view-model.service';
import { AccountDeleteStoreService } from '../../services/account-delete/account-delete-store/account-delete-store.service';
import { AccountDeleteRequirementsInfoComponent } from './ui-components/account-delete-requirements-info/account-delete-requirements-info.component';
import { AccountDeleteFormComponent } from './tab/account-delete-form/account-delete-form.component';
import { AccountDeleteSummaryComponent } from './ui-components/account-delete-summary/account-delete-summary.component';
import { AccountDeleteConfig } from './constants/account-delete.types';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { DialogService } from '../../services/shared/dialog/dialog.service';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';
import { FieldHelperComponent } from '../shared/field-helper/field-helper.component';
import { TransactionOptionsSectionComponent } from '../shared/transaction-options-section/transaction-options-section.component';
import { NgIcon } from '@ng-icons/core';

@Component({
     selector: 'app-account-delete',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, NgIcon, OverlayModule, TransactionPreviewComponent, RouterModule, ExecutionTimeDisplayComponent, WarningMessageComponent, AccountDeleteFormComponent, TransactionOptionsComponent, TransactionOptionsSectionComponent, FieldHelperComponent, ButtonTooltipComponent, ValidationErrorsComponent],
     templateUrl: './account-delete.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountDeleteComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     private readonly deleteAccountOrchestratorService = inject(AccountDeleteOrchestratorService);
     public readonly deleteAccountUtilService = inject(AccountDeleteUtilService);
     public readonly deleteAccountViewModelService = inject(AccountDeleteViewModelService);
     public readonly deleteAccountStoreService = inject(AccountDeleteStoreService);
     private readonly rightPanelService = inject(RightPanelService);
     private readonly dialogService = inject(DialogService);
     public readonly accountDeleteTabs = ACCOUNT_DELETE_TABS;
     public readonly tabMeta = ACCOUNT_DELETE_TAB_META;

     lastIntendedDestination = signal<string>('');
     readonly isDestinationValid = signal(false);
     readonly optionsHasError = signal(false);
     readonly optionsErrors = signal<string[]>([]);
     readonly deleteDrawerOpen = signal(false);
     readonly showOptionalFieldsHelper = signal(false);
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     private deleteReturnFocus: HTMLElement | null = null;
     private deleteBodyOverflow: string | null = null;

     readonly canDeleteWallet = computed(() => {
          const eligibility = this.deleteAccountViewModelService.eligibility?.() ?? null;
          return this.canSubmit() && this.isDestinationValid() && (!this.txUiService.wantsOptions() || !this.optionsHasError()) && (!eligibility || eligibility.canDelete) && this.connectionGuard.isConnectionReady();
     });

     readonly validationErrorMessages = computed(() => {
          const errors: string[] = [];
          if (!this.isDestinationValid()) {
               errors.push('Destination address is invalid. Please enter a valid XRP address.');
          }
          if (this.txUiService.wantsOptions() && this.optionsHasError()) {
               errors.push(...this.optionsErrors());
          }
          return errors;
     });

     readonly hasValidationErrors = computed(() => !this.isDestinationValid() || (this.txUiService.wantsOptions() && this.optionsHasError()));

     onDestinationValidationChange(isValid: boolean): void {
          this.isDestinationValid.set(isValid);
     }

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }): void {
          this.optionsHasError.set(validation.hasError);
          this.optionsErrors.set(validation.errors || []);
     }

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();

          // Track intended destination for warning message
          effect(() => {
               const currentSelected = this.selectedDestinationAddress();
               if (currentSelected) {
                    this.lastIntendedDestination.set(currentSelected);
               }
          });

          effect(() => {
               const destination = this.transactionDropdownService.getFinalDestinationAddress(this.selectedDestinationAddress, this.destinationSearchQuery);
               this.deleteAccountStoreService.setField('destination', destination);
          });
     }

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, ['deleteAccount'] as const, tab => this.setTab(tab));
          this.transactionDropdownService.loadCustomDestinations();
          this.txUiService.wantsOptions.set(false);

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          this.deleteAccountStoreService.setField('savedTxJson', []);
          this.deleteAccountStoreService.setField('savedTxResult', []);
          this.txUiService.clearTxResultsHash();
          if (typeof document !== 'undefined' && this.deleteBodyOverflow !== null) document.body.style.overflow = this.deleteBodyOverflow;
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });


     protected override clearStaleAccountData(): void {
          this.deleteAccountStoreService.setField('accountObjects', null);
          this.deleteAccountStoreService.setField('accountInfo', null);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.rightPanelService.resetFilters();
          await this.getAccountDetails();
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');
     }

     trackByAddress(_index: number, item: DropdownItem): string {
          return item.address;
     }

     async setTab(tab: string): Promise<void> {
          const validTabs = ['deleteAccount'] as const;
          if (!validTabs.includes(tab as any)) return;
          this.deleteAccountViewModelService.activeTab.set(tab as 'deleteAccount');
          this.clearInputFields();
          this.txUiService.clearAllOptionsAndMessages();
          if (this.hasWallets()) await this.getAccountDetails(true);
     }

     openDeleteAccountOperation(): void {
          this.deleteAccountViewModelService.activeTab.set('deleteAccount');
          this.clearInputFields();
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          this.openDeleteDrawer();
          if (this.hasWallets()) void this.getAccountDetails(false);
     }

     openDeleteDrawer(): void {
          if (typeof document !== 'undefined' && !this.deleteDrawerOpen()) {
               this.deleteReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.deleteBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.deleteDrawerOpen.set(true);
     }

     closeDeleteDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.deleteDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.deleteBodyOverflow !== null) {
               document.body.style.overflow = this.deleteBodyOverflow;
               this.deleteBodyOverflow = null;
          }
          const target = this.deleteReturnFocus;
          this.deleteReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     toggleOptionalFieldsHelper(): void {
          this.showOptionalFieldsHelper.update(value => !value);
     }

     async getAccountDetails(forceRefresh = false): Promise<void> {
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress ?? '';
          this.isSummaryLoading.set(true);
          this.deleteAccountStoreService.setField('accountInfo', null);
          this.deleteAccountStoreService.setField('accountObjects', null);
          this.deleteAccountStoreService.setField('serverInfo', null);
          this.deleteAccountStoreService.setField('blockingObjects', null);
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('getAccountDetails', true, async () => {
               // Reset all fields and options
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    const env = await this.txEnvironmentService.prepareTxEnvironment({
                         includeAccountInfo: true,
                         includeAccountObject: true,
                         includeServerInfo: true,
                         includeBlockingObjects: true,
                         forceRefresh: forceRefresh,
                    });
                    if (!env) throw new Error('Unable to get environment.');
                    if (this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;

                    this.refreshAccountObject(env);
                    this.updateSharedObjectsStore(env);
                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
               } catch (error: any) {
                    if (this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;
                    console.error('Error in getting account details:', error);
                    this.toastService.error(error.message || 'Error getting account detail', AppConstants.TOAST.ERROR);
               } finally {
                    if (this.walletManagerService.getSelectedWallet()?.classicAddress === address) {
                         this.isSummaryLoading.set(false);
                         this.txUiService.resetCurrentStepToIdle();
                    }
               }
          });
     }

     async deleteAccount(): Promise<void> {
          this.deleteAccountStoreService.setField('savedTxJson', []);
          this.deleteAccountStoreService.setField('savedTxResult', []);

          const wallet = this.currentWallet();

          const destination = this.transactionDropdownService.getFinalDestinationAddress(this.selectedDestinationAddress, this.destinationSearchQuery);
          if (!destination || !xrpl.isValidAddress(destination)) {
               // this.toastService.error('Please enter a valid destination address.', AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError('Please enter a valid destination address.');
               return;
          }

          let env: any = null;
          try {
               env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeDestinationAccountInfo: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
                    includeBlockingObjects: true,
                    destinationAddress: destination,
                    forceRefresh: true,
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);
               // this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError('Failed to prepare transaction environment');
               return;
          }

          this.deleteAccountStoreService.setField('accountInfo', env.accountInfo);
          this.deleteAccountStoreService.setField('accountObjects', env.accountObjects);
          this.deleteAccountStoreService.setField('serverInfo', env.serverInfo);
          this.deleteAccountStoreService.setField('blockingObjects', env.blockingObjects);
          this.deleteAccountStoreService.setField('destination', destination);

          const freshBlockers = this.deleteAccountViewModelService.deleteBlockers();
          if (freshBlockers.length > 0) {
               const blockerMessage = freshBlockers.map(blocker => blocker.label).join('\n• ');
               // this.toastService.error(`Account deletion is blocked:\n• ${blockerMessage}`, AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError(`Account deletion is blocked:\n• ${blockerMessage}`);
               return;
          }

          if (!env.destinationAccountInfo?.result?.account_data) {
               // this.toastService.error('Destination account is not funded or does not exist on the ledger.', AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError('Destination account is not funded or does not exist on the ledger.');
               return;
          }

          if (destination === wallet?.address || destination === wallet?.classicAddress) {
               // this.toastService.error('Destination cannot be the account being deleted.', AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError('Destination cannot be the account being deleted.');
               return;
          }

          const accountDeleteState = this.deleteAccountStoreService.getAll();
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();

          // if (!txOptionsState.isSimulateEnabled) {
          // const sourceBalanceXrp = Number(xrpl.dropsToXrp(String(env.accountInfo?.result?.account_data?.Balance ?? '0')));
          // const reserveIncXrp = Number(env.serverInfo?.result?.info?.reserve_inc_xrp ?? env.serverInfo?.result?.info?.validated_ledger?.reserve_inc_xrp ?? 0.2);
          // const remainingXrp = Math.max(0, sourceBalanceXrp - reserveIncXrp);
          // const confirmed = await this.dialogService.confirm(`Wallet: ${wallet?.name || wallet?.classicAddress || 'Selected wallet'}\nDestination: ${destination}\nRemaining XRP: approximately ${remainingXrp.toFixed(6)} XRP\nDeletion fee: ${reserveIncXrp.toFixed(6)} XRP\n\nThis permanently removes the account ledger state and cannot be undone.`, 'Confirm Permanent Account Deletion');
          // if (!confirmed) {
          //      this.toastService.info('Account deletion cancelled.', AppConstants.TOAST.INFO);
          //      return;
          // }
          // }

          const config: AccountDeleteConfig = {
               accountDelete: accountDeleteState,
               account: accountState,
               txOptions: txOptionsState,
               wallet: wallet,
               preFetchedEnv: env,
               extra: {},
          };

          let txResult: { success: boolean; hash?: string; error?: string } | null = null;

          await this.withPerf('deleteAccount', async () => {
               try {
                    txResult = await this.deleteAccountOrchestratorService.executeDeleteAccountTx('deleteAccount', config);
               } catch (error: any) {
                    console.error('[deleteAccount] execution failed:', error);
                    // this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
                    const errorMessage = error.message || 'Unexpected error when submitting transaction.';
                    this.txUiService.reportValidationError(errorMessage);
                    return;
               }

               if (!txResult) return;

               if (txResult) {
                    if (txResult.success && this.xrplTxOptionsStore.isSimulateEnabled()) {
                         this.xrplTxOptionsStore.setField('isSimulateEnabled', false);
                         this.toastService.success('Account deletion simulation succeeded. Review the details and confirm before final submission.', AppConstants.TOAST.SUCCESS);
                         return;
                    }

                    this.isAccountDelete.set(true);
                    const successFullTx: boolean = await this.handleTxResult(txResult, env.client, env.wallet, destination, '', '');
                    if (successFullTx && !this.xrplTxOptionsStore.isSimulateEnabled()) {
                         this.deleteWalletAfterDeleteTx(this.walletManagerService.getSelectedIndex());
                         this.refreshAfterTx(env.client, env.wallet, destination, '');
                    }
                    this.isAccountDelete.set(false);
               }
          });

          this.txUiService.wantsOptions.set(false);
          this.txUiService.resetCurrentStepToIdle();
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          this.deleteAccountStoreService.setField('accountInfo', env.accountInfo);
          this.deleteAccountStoreService.setField('accountObjects', env.accountObjects);
          this.deleteAccountStoreService.setField('serverInfo', env.serverInfo);
          this.deleteAccountStoreService.setField('blockingObjects', env.blockingObjects);
     }

     protected override handleCachedAccountObjects(accountObjects: xrpl.AccountObjectsResponse, address: string): void {
          if (this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;

          this.deleteAccountStoreService.setField('accountObjects', accountObjects);

          const accountInfo = this.xrplCache.get<xrpl.AccountInfoResponse>(this.xrplCache.getAccountInfoCacheKey(address));
          if (accountInfo) this.deleteAccountStoreService.setField('accountInfo', accountInfo);

          const blockingObjects = this.xrplCache.get<any>(this.xrplCache.getBlockingObjectsCacheKey(address));
          if (blockingObjects) this.deleteAccountStoreService.setField('blockingObjects', blockingObjects);

          const serverInfo = this.xrplCache.get<xrpl.ServerInfoResponse>(`${this.environment()}:server:info:current`);
          if (serverInfo) this.deleteAccountStoreService.setField('serverInfo', serverInfo);
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               mainComponent: AccountDeleteRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.deleteAccountViewModelService.activeTab,
               },

               summaryComponent: AccountDeleteSummaryComponent,
               summaryInputs: {
                    info: this.deleteAccountViewModelService.infoData(),
                    tab: this.deleteAccountViewModelService.activeTab(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },
               summaryLabel: () => {
                    if (!this.hasWallets()) return 'No wallet selected';
                    if (this.isSummaryLoading()) return 'Loading account';
                    const eligibility = this.deleteAccountViewModelService.eligibility();
                    if (!eligibility.canDelete) return eligibility.status === 'Blocked' ? `${eligibility.blockers.length} ${eligibility.blockers.length === 1 ? 'Blocker' : 'Blockers'} found` : eligibility.status;
                    return 'Ready to delete';
               },
          });
     }

     handleSearchQueryChange(query: string) {
          this.destinationSearchQuery.set(query);
     }

     handleDestinationChange(item: SelectItem | null) {
          const addr = item?.id || '';
          this.selectedDestinationAddress.set(addr);
     }

     deleteWalletAfterDeleteTx(index: number) {
          this.deleteAccountStoreService.setField('savedTxJson', this.txUiService.txResultSignal());
          this.deleteAccountStoreService.setField('savedTxResult', this.txUiService.txResultSignal());
          this.walletManagerService.deleteWallet(index);
          if (this.walletManagerService.getSelectedIndex() >= this.wallets().length) {
               this.walletManagerService.getSelectedIndex();
               this.walletManagerService.setSelectedIndex(Math.max(0, this.wallets().length - 1));
               const wallet = this.wallets()[this.walletManagerService.getSelectedIndex()];
               this.currentWallet.set(wallet ? { ...wallet } : ({} as Wallet));
          }
     }

     protected clearInputFields(): void {
          this.selectedDestinationAddress.set('');
          this.destinationSearchQuery.set('');
     }
}

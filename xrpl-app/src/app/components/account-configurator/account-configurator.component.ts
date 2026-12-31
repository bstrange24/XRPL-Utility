import { OnInit, OnDestroy, Component, inject, ChangeDetectionStrategy, computed, effect, untracked, signal } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { OverlayModule } from '@angular/cdk/overlay';
import { AppConstants } from '../../core/app.constants';
import { XrplTransactionService } from '../../services/xrpl-transactions/xrpl-transaction.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { WalletManagerService, Wallet } from '../../services/wallets/manager/wallet-manager.service';
import { DropdownItem } from '../../models/dropdown-item.model';
import { ToastService } from '../../services/utils/toast/toast.service';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { TrustlineCurrencyService } from '../../services/trustlines/trustline-currency/trustline-currency.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { AccountConfiguratorUtilService } from '../../services/account-configurator/account-configurator-util/account-configurator-util.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { AccountConfiguratorOrchestratorService } from '../../services/account-configurator/account-configurator-orchestrator/account-configurator-orchestrator.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { AccountConfiguratorRequirementsInfoComponent } from './ui-components/account-configurator-requirements-info/account-configurator-requirements-info.component';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { AccountConfiguratorViewModelService } from '../../services/account-configurator/account-configurator-view-model/account-configurator-view-model.service';
import { ACCOUNT_CONFIG_ACTIONS, AccountConfigAction } from './constants/account-configurator.types';
import { AccountConfiguratorSummaryComponent } from './ui-components/account-configurator-summary/account-configurator-summary.component';
import { DepositAuthComponent } from './ui-components/tabs/deposit-auth/deposit-auth.component';
import { AccountFlagsComponent } from './ui-components/tabs/flags/account-flags.component';
import { AccountMetadataComponent } from './ui-components/tabs/meta-data/account-metadata.component';
import { MultiSignComponent } from './ui-components/tabs/multi-sgn/multi-sign.component';
import { RegularKeyComponent } from './ui-components/tabs/regular-key/regular-key.component';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { toastAnimation } from '../../services/utils/animations/animations.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ACCOUNT_CONFIG_TAB_META, ACCOUNT_CONFIG_TABS } from './constants/account-configurator.ui';
import * as xrpl from 'xrpl';

@Component({
     selector: 'app-account-configurator',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, OverlayModule, TransactionPreviewComponent, RouterModule, ExecutionTimeDisplayComponent, WarningMessageComponent, DepositAuthComponent, AccountFlagsComponent, AccountMetadataComponent, MultiSignComponent, RegularKeyComponent],
     animations: [toastAnimation],
     templateUrl: './account-configurator.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountConfiguratorComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly trustlineCurrency = inject(TrustlineCurrencyService);
     public readonly xrplTransactions = inject(XrplTransactionService);
     public readonly accountConfiguratorUtilService = inject(AccountConfiguratorUtilService);
     public readonly accoutDataService = inject(AcccountDataService);
     public readonly accountConfiguratorOrchestratorService = inject(AccountConfiguratorOrchestratorService);
     public readonly accountConfiguratorViewModelService = inject(AccountConfiguratorViewModelService);
     private readonly rightPanelService = inject(RightPanelService);
     private lastSelectedWalletAddress = this.getSelectedWalletAddress();
     public readonly credentialTabs = ACCOUNT_CONFIG_TABS;
     public readonly tabMeta = ACCOUNT_CONFIG_TAB_META;
     readonly accountDrawerOpen = signal(false);
     private accountReturnFocus: HTMLElement | null = null;
     private accountBodyOverflow: string | null = null;

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.txUiService.clearAllOptionsAndMessages();
          this.resetDepositAuthCredentialUi();
     }

     activeTabForRequirements = computed(() => this.accountConfiguratorViewModelService.activeTab());

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, ['modifyAccountFlags', 'modifyDepositAuth', 'modifyMetaData', 'modifyMultiSigners', 'modifyRegularKey'] as const, tab => this.setTab(tab));

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.resetDepositAuthCredentialUi();
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.accountBodyOverflow !== null) document.body.style.overflow = this.accountBodyOverflow;
     }

     private resetDepositAuthCredentialUi(): void {
          this.txUiService.wantsOptions.set(false);
          this.accountConfiguratorStoreService.setField('authorizeCredentialDrafts', []);
          this.accountConfiguratorStoreService.setField('unauthorizeCredentials', []);
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               untracked(() => this.setRightPanel());
          }
     });

     private readonly clearDelegatorOnWalletChange = effect(() => {
          const walletAddress = this.getSelectedWalletAddress();
          if (walletAddress !== this.lastSelectedWalletAddress) {
               this.accountConfiguratorStoreService.setField('delegatorAddress', '');
               this.lastSelectedWalletAddress = walletAddress;
          }
     });

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.rightPanelService.resetFilters();
          await this.getAccountDetails();
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.accountConfiguratorStoreService.setField('delegatorAddress', '');
          this.currentWallet.set(wallet);
     }

     trackByAddress(_index: number, item: DropdownItem): string {
          return item.address;
     }

     private getSelectedWalletAddress(): string | null {
          const wallet = this.walletManagerService.getSelectedWallet();
          return wallet?.classicAddress ?? wallet?.address ?? null;
     }

     async setTab(tab: string): Promise<void> {
          const isValidTab = (t: string): t is AccountConfigAction => Object.values(ACCOUNT_CONFIG_ACTIONS).includes(t as AccountConfigAction);
          if (!isValidTab(tab)) return;
          const previousTab = this.accountConfiguratorViewModelService.activeTab();
          if (tab !== previousTab) {
               this.txUiService.clearTxResultsHash();
               this.txUiService.clearAllOptionsAndMessages();
               this.resetDepositAuthCredentialUi();
               this.txUiService.resetCurrentStepToIdle();
               this.clearExecutionTime();
          }
          this.accountConfiguratorViewModelService.activeTab.set(tab);
          const accountInfo = this.accountConfiguratorViewModelService.accountInfo();
          if (tab === 'modifyAccountFlags' && accountInfo) {
               this.accountConfiguratorUtilService.setAccountFlags(tab, accountInfo);
          }
     }

     openAccountOperation(tab: string): void {
          void this.setTab(tab);
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          this.openAccountDrawer();
          if (this.hasWallets() && !this.accountConfiguratorViewModelService.accountInfo()) void this.getAccountDetails(false);
     }

     openAccountDrawer(): void {
          if (typeof document !== 'undefined' && !this.accountDrawerOpen()) {
               this.accountReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.accountBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.accountDrawerOpen.set(true);
     }

     closeAccountDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.accountDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.accountBodyOverflow !== null) {
               document.body.style.overflow = this.accountBodyOverflow;
               this.accountBodyOverflow = null;
          }
          const target = this.accountReturnFocus;
          this.accountReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          const tab = this.accountConfiguratorViewModelService.activeTab();
          return this.tabMeta[tab]?.title || this.accountConfiguratorUtilService.accountConfigTabsMeta[tab]?.title || 'Account Configuration';
     }

     operationDescription(): string {
          const tab = this.accountConfiguratorViewModelService.activeTab();
          return this.tabMeta[tab]?.desc || this.accountConfiguratorUtilService.accountConfigTabsMeta[tab]?.desc || 'Configure the selected XRPL account.';
     }

     async getAccountDetails(forceRefresh = false): Promise<void> {
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress ?? '';
          this.isSummaryLoading.set(true);
          this.accountConfiguratorViewModelService.accountInfo.set(null);
          this.accountConfiguratorStoreService.setField('accountInfo', null);
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('getAccountDetails', true, async () => {
               // Reset all fields and options
               this.txUiService.clearAllOptionsAndMessages();
               this.resetDepositAuthCredentialUi();
               this.xrplTxOptionsStore.reset();
               this.txUiService.resetCurrentStepToIdle();
               this.accountConfiguratorStoreService.setField('configurationType', null);

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    if (!env) throw new Error('Unable to get environment.');
                    if (!env.accountInfo) throw new Error('Unable to get account information.');
                    if (this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;

                    const currentTab = this.accountConfiguratorViewModelService.activeTab();
                    this.accountConfiguratorStoreService.setField('accountInfo', env.accountInfo);

                    this.accountConfiguratorUtilService.setAccountFlags(currentTab, env.accountInfo);

                    this.refreshAccountObject(env);
                    this.updateSharedObjectsStore(env);
               } catch (error: any) {
                    if (this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;
                    console.error('Error in getAccountDetails:', error);
                    this.toastService.error(error.message || 'Failed to load account', AppConstants.TOAST.ERROR);
               } finally {
                    if (this.walletManagerService.getSelectedWallet()?.classicAddress === address) {
                         this.isSummaryLoading.set(false);
                         this.txUiService.resetCurrentStepToIdle();
                    }
               }
          });
     }

     async performAction(enabled: string): Promise<void> {
          const currentTab = this.accountConfiguratorViewModelService.activeTab();
          this.txUiService.clearAllOptionsAndMessages();
          const wallet = this.currentWallet();

          let env: any = null;
          try {
               env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err.message);
               // this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError('Failed to prepare transaction environment.');
               throw new Error(err.message);
          }

          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();

          const config: any = {
               account: accountState,
               txOptions: txOptionsState,
               wallet: wallet,
               preFetchedEnv: env,
               extra: {},
          };

          let txResult: { success: boolean; hash?: string; error?: string } | null = null;

          await this.withPerf('performAction', async () => {
               try {
                    const handler = this.accountConfiguratorUtilService.actionHandlers[currentTab];
                    if (!handler) {
                         // this.toastService.error('Unknown action', AppConstants.TOAST.ERROR);
                         this.txUiService.reportValidationError('Unknown action');
                         return;
                    }

                    txResult = await handler(config, enabled);
               } catch (error: any) {
                    console.error(`[${currentTab}] execution failed:`, error);
                    // this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
                    const errorMessage = error.message || 'Unexpected error when submitting transaction.';
                    this.txUiService.reportValidationError(errorMessage);
                    return;
               }
          });

          this.isAccountConfig.set(true);
          if (txResult !== null && txResult !== undefined) {
               const successFullTx = await this.handleTxResult(txResult, env.client, env.wallet, '', '', '');
               if (successFullTx && !this.xrplTxOptionsStore.isSimulateEnabled()) {
                    env = await this.txEnvironmentService.getValidatedEnvironment(true);
                    this.accountConfiguratorUtilService.handlePostSuccess(currentTab, config, env);
                    this.refreshAccountObject(env);
                    this.accoutDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
               }
          }
          this.isAccountConfig.set(false);

          this.txUiService.resetCurrentStepToIdle();
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          this.accountConfiguratorViewModelService.accountInfo.set(env.accountInfo);
          this.updateSharedObjectsStore(env);
          this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
          this.acccountDataService.refreshUiStateAccountConfigure(env.wallet, env);
     }

     protected override handleCachedAccountObjects(accountObjects: xrpl.AccountObjectsResponse, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.rememberDisplayedAccount(address);
          if (this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;

          const accountInfo = this.xrplCache.get<xrpl.AccountInfoResponse>(this.xrplCache.getAccountInfoCacheKey(address));
          if (!accountInfo) return;

          const env = {
               accountInfo,
               accountObjects,
               wallet: this.walletManagerService.getSelectedWallet(),
          };
          const currentTab = this.accountConfiguratorViewModelService.activeTab();
          this.accountConfiguratorStoreService.setField('accountInfo', accountInfo);
          this.accountConfiguratorUtilService.setAccountFlags(currentTab, accountInfo);
          this.refreshAccountObject(env);
     }

     // In account-configurator.component.ts
     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               mainComponent: AccountConfiguratorRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.accountConfiguratorViewModelService.activeTab,
               },

               summaryComponent: AccountConfiguratorSummaryComponent,
               summaryInputs: {
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },
          });
     }

     protected clearInputFields(): void {
          this.accountConfiguratorStoreService.resetAll();
     }
}

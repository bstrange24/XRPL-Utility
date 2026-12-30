import { Component, OnInit, inject, ChangeDetectionStrategy, OnDestroy, computed, effect, signal, input, untracked, ViewChild } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { OverlayModule } from '@angular/cdk/overlay';
import { AppConstants } from '../../core/app.constants';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { Wallet, WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import * as xrpl from 'xrpl';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { SelectItem } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { XrplTransactionService } from '../../services/xrpl-transactions/xrpl-transaction.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { SendXrpTransactionOrchestratorService } from '../../services/send-xrp/send-xrp-orchestrator/send-xrp-transaction-orchestrator.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TrustlineCurrencyService } from '../../services/trustlines/trustline-currency/trustline-currency.service';
import { CredentialStore } from '../../services/credentials/credential-store/credential-store.service';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { SendXrpRequirementsInfoComponent } from './ui-components/send-xrp-requirements-info/send-xrp-requirements-info.component';
import { SendXrpFormComponent } from './tab/send-xrp-form/send-xrp-form.component';
import { ActivatedRoute } from '@angular/router';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { SendXrpViewModelService } from '../../services/send-xrp/send-xrp-view-model/send-xrp-view-model.service';
import { SendXrpUtilService } from '../../services/send-xrp/send-xrp-util/send-xrp-util.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { XrpPaymentConfig } from './constants/send-xrp.types';
import { SEND_XRP_TAB_META, SEND_XRP_TABS } from './constants/send-xrp.ui';
import { SEND_XRP_TAB } from './constants/send-xrp.constants';
import { SendXrpSummaryComponent } from './ui-components/send-xrp-summary/send-xrp-summary.component';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { XrpReserveService } from '../../services/shared/xrp-reserve/xrp-reserve.service';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';
import { FieldHelperComponent } from '../shared/field-helper/field-helper.component';
import { TransactionOptionsSectionComponent } from '../shared/transaction-options-section/transaction-options-section.component';
import { NgIcon } from '@ng-icons/core';

@Component({
     selector: 'app-send-xrp',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, NgIcon, OverlayModule, TransactionPreviewComponent, ButtonTooltipComponent, TransactionOptionsComponent, TransactionOptionsSectionComponent, FieldHelperComponent, SendXrpFormComponent, WarningMessageComponent, ExecutionTimeDisplayComponent, ValidationErrorsComponent],
     templateUrl: './send-xrp.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SendXrpComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     @ViewChild(SendXrpFormComponent) sendXrpFormComponent?: SendXrpFormComponent;
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly sendXrpTransactionOrchestratorService = inject(SendXrpTransactionOrchestratorService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly credentialStore = inject(CredentialStore);
     public readonly sendXrpViewModelService = inject(SendXrpViewModelService);
     public readonly sendXrpUtilService = inject(SendXrpUtilService);
     private readonly reserveService = inject(XrpReserveService);
     private readonly rightPanelService = inject(RightPanelService);
     private accountChangeRequest = 0;
     public readonly submissionInProgress = signal(false);
     readonly permissionedDomainItems = computed<SelectItem[]>(() => {
          const walletAddress = this.currentWallet()?.classicAddress;
          if (!walletAddress || this.sharedObjectsStore.address() !== walletAddress) return [];

          const accountObjects = this.sharedObjectsStore.accountObjects()?.result?.account_objects;
          if (!Array.isArray(accountObjects)) return [];

          return accountObjects
               .filter((object: unknown): object is { LedgerEntryType: string; Owner: string; index: string } => typeof object === 'object' && object !== null && 'LedgerEntryType' in object && object.LedgerEntryType === 'PermissionedDomain' && 'Owner' in object && object.Owner === walletAddress && 'index' in object && typeof object.index === 'string')
               .map(domain => ({
                    id: domain.index,
                    display: `${domain.index.slice(0, 10)}...${domain.index.slice(-10)}`,
                    secondary: 'Permissioned Domain',
               }))
               .sort((a, b) => a.id.localeCompare(b.id));
     });
     public readonly sendXrpTabs = SEND_XRP_TABS;
     public readonly tabMeta = SEND_XRP_TAB_META;
     public canSendXrpFrom = signal<boolean>(false);
     public lastIntendedDestination = signal<string>('');
     public resetTrigger = input<number>(0);
     readonly sendDrawerOpen = signal(false);
     readonly showOptionalFieldsHelper = signal(false);
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     private sendReturnFocus: HTMLElement | null = null;
     private sendBodyOverflow: string | null = null;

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

          // Auto-clear search when parent tells us to reset
          effect(() => {
               this.resetTrigger(); // track changes
               // this.clearSearch();
          });

          let initialized = false;
          effect(() => {
               this.reserveService.network();
               if (initialized) untracked(() => void this.onAccountChange(true));
               initialized = true;
          });
     }

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, SEND_XRP_TAB, tab => this.setTab(tab));
          this.transactionDropdownService.loadCustomDestinations();
          this.txUiService.wantsOptions.set(false);

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.accountChangeRequest++;
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.sendBodyOverflow !== null) document.body.style.overflow = this.sendBodyOverflow;
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.rightPanelService.resetFilters();
          await this.onAccountChange();
     }

     async setTab(tab: string): Promise<void> {
          if (!SEND_XRP_TABS.includes(tab as any)) return;
          this.sendXrpViewModelService.activeTab.set(tab);
          this.clearInputFields();
          if (this.hasWallets()) await this.onAccountChange(true);
     }

     async openSendXrpOperation(): Promise<void> {
          await this.setTab('sendXrp');
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          this.openSendDrawer();
     }

     openSendDrawer(): void {
          if (typeof document !== 'undefined' && !this.sendDrawerOpen()) {
               this.sendReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.sendBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.sendDrawerOpen.set(true);
     }

     closeSendDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.sendDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.sendBodyOverflow !== null) {
               document.body.style.overflow = this.sendBodyOverflow;
               this.sendBodyOverflow = null;
          }
          const target = this.sendReturnFocus;
          this.sendReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     toggleOptionalFieldsHelper(): void {
          this.showOptionalFieldsHelper.update(value => !value);
     }

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }): void {
          this.sendXrpFormComponent?.onOptionsValidationChange(validation);
     }

     async onAccountChange(forceRefresh = false): Promise<void> {
          const address = this.walletManager.getSelectedWallet()?.classicAddress ?? '';
          const network = this.reserveService.network();
          const request = ++this.accountChangeRequest;
          this.reserveService.clearReserves(address, network);
          this.isSummaryLoading.set(true);
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('onAccountChange', true, async () => {
               // Reset all fields and options
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();
               this.txUiService.resetCurrentStepToIdle();

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    // const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    const env = await this.txEnvironmentService.prepareTxEnvironment({
                         includeAccountInfo: true,
                         includeAccountObject: true,
                         includeXrpReserve: true,
                         forceRefresh: forceRefresh,
                    });
                    if (!env) throw new Error('Unable to get environment.');
                    if (request !== this.accountChangeRequest || network !== this.reserveService.network() || address !== this.walletManager.getSelectedWallet()?.classicAddress) return;

                    this.refreshAccountObject(env);
                    this.updateSharedObjectsStore(env);
                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
                    this.sendXrpUtilService.clearInputFields();
                    this.reserveService.refreshReserves(env.wallet.classicAddress, network, env.xrpReserve);
               } catch (error: any) {
                    if (request === this.accountChangeRequest && network === this.reserveService.network()) {
                         console.error('Error getting account detail: ', error);
                         this.toastService.error(error.message || 'Error getting account detail', AppConstants.TOAST.ERROR);
                    }
               } finally {
                    if (request === this.accountChangeRequest) {
                         this.isSummaryLoading.set(false);
                         this.txUiService.resetCurrentStepToIdle();
                    }
               }
          });
     }

     async performAction(): Promise<void> {
          if (this.submissionInProgress() || !this.isIdle() || !this.connectionGuard.isConnectionReady()) return;

          const currentTab = this.sendXrpViewModelService.activeTab();
          const wallet = this.currentWallet();

          let destination = this.transactionDropdownService.getFinalDestinationAddress(this.selectedDestinationAddress, this.destinationSearchQuery);
          if (!destination || !xrpl.isValidAddress(destination)) {
               // this.toastService.error('Please enter a valid destination address.', AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError('Please enter a valid destination address.');
               return;
          }
          this.accountConfiguratorStoreService.setField('destination', destination);

          this.submissionInProgress.set(true);
          let env: any = null;
          try {
               env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
                    destinationAddress: destination,
                    forceRefresh: true,
               });
               if (!env) throw new Error('Unable to get environment.');
               this.updateSharedObjectsStore(env);
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);
               // this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError('Failed to prepare transaction environment.');
               this.submissionInProgress.set(false);
               this.txUiService.resetCurrentStepToIdle();
               return;
          }

          const credentialState = this.credentialStore.getAll();
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();

          const config: XrpPaymentConfig = {
               credentialState: credentialState,
               account: accountState,
               txOptions: txOptionsState,
               wallet: wallet,
               preFetchedEnv: env,
               extra: {},
          };

          let txResult: { success: boolean; hash?: string; error?: string } | null = null;

          await this.withPerf('performAction', async () => {
               try {
                    txResult = await this.sendXrpTransactionOrchestratorService.executeXrpPayment('sendXrp', config);
               } catch (error: any) {
                    console.error(`[${currentTab}] execution failed:`, error);
                    // this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
                    const errorMessage = error.message || 'Unexpected error when submitting transaction.';
                    this.txUiService.reportValidationError(errorMessage);
                    this.submissionInProgress.set(false);
                    this.txUiService.resetCurrentStepToIdle();
                    return;
               }
          });

          if (!txResult) {
               // this.toastService.error('Unexpected error when submitting transaction.', AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError('Unexpected error when submitting transaction.');
               this.submissionInProgress.set(false);
               this.txUiService.resetCurrentStepToIdle();
               return;
          }

          const result: { success: boolean; error?: string } = txResult;
          if (!result.success) {
               try {
                    await this.refreshSourceWalletBalance(wallet);
               } catch (error) {
                    console.error('Failed to refresh XRP balance after transaction failure:', error);
                    // this.toastService.error('Failed to refresh XRP balance after transaction failure.', AppConstants.TOAST.ERROR);
                    this.txUiService.reportValidationError('Failed to refresh XRP balance after transaction failure.');
               }
          } else if (!this.xrplTxOptionsStore.isSimulateEnabled()) {
               // Do not wait for post-transaction refreshes before acknowledging the send.
               this.clearInputFields();
          }
          await this.handleTxResult(txResult, env.client, env.wallet, destination, this.credentialStore.credentialIssuer(), '');

          this.submissionInProgress.set(false);
          this.txUiService.resetCurrentStepToIdle();
     }

     protected override async refreshAfterTx(client: xrpl.Client, wallet: xrpl.Wallet, destination: string | null = null, issuer: string | null = null, extraEnvOptions: any = {}): Promise<void> {
          if (this.xrplTxOptionsStore.isSimulateEnabled()) return;

          try {
               const sourceWallet = this.walletManagerService.wallets().find(item => (item.classicAddress || item.address) === wallet.classicAddress);
               if (!sourceWallet) throw new Error('Unable to find the sending wallet.');
               await this.refreshSourceWalletBalance(sourceWallet);
               this.addCustomDestination(destination ?? issuer);
          } catch (error: any) {
               console.error('Failed to refresh XRP balance after successful send:', error);
               this.toastService.error(error.message || 'Failed to refresh XRP balance after transaction.', AppConstants.TOAST.ERROR);
          }
     }

     private async refreshSourceWalletBalance(wallet: Wallet): Promise<void> {
          const address = wallet.classicAddress;
          const network = this.reserveService.network();
          const env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
               includeAccountInfo: true,
               includeAccountObject: true,
               includeXrpReserve: true,
               forceRefresh: true,
          });

          this.updateSharedObjectsStore(env);
          this.reserveService.refreshReserves(address, network, env.xrpReserve);

          if (this.walletManagerService.getSelectedWallet()?.classicAddress === address) {
               this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
          }

          const accountInfo = env.accountInfo?.result?.account_data;
          if (typeof accountInfo?.Balance === 'string') {
               const balance = BigInt(accountInfo.Balance);
               const amounts = this.reserveService.amounts();
               const reserve = amounts?.reserve ?? 0n;
               const spendable = amounts?.spendable ?? (balance > reserve ? balance - reserve : 0n);

               this.walletManagerService.updateWalletByAddress(address, {
                    balance: xrpl.dropsToXrp(spendable.toString()).toString(),
                    spendableXrp: xrpl.dropsToXrp(spendable.toString()).toString(),
                    xrpReserves: xrpl.dropsToXrp(reserve.toString()).toString(),
                    ownerCount: typeof accountInfo.OwnerCount === 'number' ? accountInfo.OwnerCount.toString() : undefined,
                    lastUpdated: Date.now(),
               });
          }
     }

     protected async refreshAccountObject(_env: any): Promise<void> {
          return;
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: SendXrpSummaryComponent,
               summaryInputs: {
                    info: this.sendXrpViewModelService.infoData(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },

               mainComponent: SendXrpRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.sendXrpViewModelService.activeTab,
               },
          });
     }

     handleCanSendXrpChange(canSend: boolean) {
          const destination = this.transactionDropdownService.getFinalDestinationAddress(this.selectedDestinationAddress, this.destinationSearchQuery);
          const currentAddress = this.currentWallet()?.classicAddress || '';
          const destinationIsValid = !!destination && xrpl.isValidAddress(destination) && destination !== currentAddress;

          const amountValue = this.accountConfiguratorStoreService.amount();
          const amountText = amountValue == null ? '' : String(amountValue);
          const amountNumber = Number(amountText);
          const spendable = this.reserveService.amounts()?.spendable;
          const amountWithinBalance = (() => {
               if (!amountText || !Number.isFinite(amountNumber) || amountNumber <= 0) return false;
               if (/^\d+(?:\.\d{1,6})?$/.test(amountText) && spendable !== undefined) {
                    const [whole, fraction = ''] = amountText.split('.');
                    const amountDrops = BigInt(whole) * 1000000n + BigInt(fraction.padEnd(6, '0'));
                    return amountDrops <= spendable;
               }
               return false;
          })();

          if (!this.txUiService.wantsOptions()) {
               this.canSendXrpFrom.set(destinationIsValid && amountWithinBalance && this.isIdle() && this.hasWallets() && this.connectionGuard.isConnectionReady());
               return;
          }

          this.canSendXrpFrom.set(canSend && destinationIsValid && amountWithinBalance && this.isIdle() && this.hasWallets() && this.connectionGuard.isConnectionReady());
     }

     handleSearchQueryChange(query: string) {
          this.destinationSearchQuery.set(query);
     }

     handleDestinationChange(item: SelectItem | null) {
          const addr = item?.id || '';
          this.selectedDestinationAddress.set(addr);
     }

     protected clearInputFields(): void {
          this.sendXrpUtilService.clearInputFields();
          this.selectedDestinationAddress.set('');
          this.destinationSearchQuery.set('');
          this.credentialStore.setField('credentialIDs', []);
     }
}

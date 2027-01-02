import { A11yModule } from '@angular/cdk/a11y';
import { OverlayModule } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import * as xrpl from 'xrpl';

import { AppConstants } from '../../core/app.constants';
import { DropdownItem } from '../../models/dropdown-item.model';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { CheckTransactionOrchestrator } from '../../services/checks/checks-transaction-orchestrator/checks-transaction-orchestrator.service';
import { CheckUtilService } from '../../services/checks/checks-util/check-util.service';
import { CurrencyStoreService } from '../../services/currency/currency-store/currency-store.service';
import { LoanStoreService } from '../../services/loan/loan-store/loan-store.service';
import { LoanUtilService } from '../../services/loan/loan-util/loan-util.service';
import { LoanViewModelService } from '../../services/loan/loan-view-model/loan-view-model.service';
import { LoanBrokerStoreService } from '../../services/loan-broker/loan-broker-store/loan-broker-store.service';
import { LoanBrokerTransactionOrchestratorService } from '../../services/loan-broker/loan-broker-transaction-orchestrator/loan-broker-transaction-orchestrator.service';
import { LoanBrokerUtilService } from '../../services/loan-broker/loan-broker-util/loan-broker-util.service';
import { LoanBrokerViewModelService } from '../../services/loan-broker/loan-broker-view-model/loan-broker-view-model.service';
import { MptOrchestratorServiceService } from '../../services/mpt/mpt-orchestrator/mpt-orchestrator.service.service';
import { MptStoreService } from '../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../services/mpt/mpt-util/mpt-util.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { PermissionedDomainStoreService } from '../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineStoreService } from '../../services/trustlines/trustline-store/trustline-store.service';
import { TrustlineUtilService } from '../../services/trustlines/trustline-utils/trustline-util.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { VaultCacheService } from '../../services/vault/vault-cache/vault-cache.service';
import { VaultStoreService } from '../../services/vault/vault-store/vault-store.service';
import { VaultUtilService } from '../../services/vault/vault-util/vault-util.service';
import { VaultViewModelService } from '../../services/vault/vault-view-model/vault-view-model.service';
import { Wallet, WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { XrplTransactionService } from '../../services/xrpl-transactions/xrpl-transaction.service';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionOptionsSectionComponent } from '../shared/transaction-options-section/transaction-options-section.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { SelectItem } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { LOAN_BROKER_TAB, LoanBrokerConfig } from './constants/loan-broker.types';
import { LOAN_BROKER_TAB_META, LOAN_BROKER_TABS } from './constants/loan-broker.ui';
import { LendingBrokerCoverClawbackComponent } from './tab/lending-broker-cover-clawback/lending-broker-cover-clawback.component';
import { LendingBrokerCoverDepositComponent } from './tab/lending-broker-cover-deposit/lending-broker-cover-deposit.component';
import { LendingBrokerCoverWithdrawComponent } from './tab/lending-broker-cover-withdraw/lending-broker-cover-withdraw.component';
import { LendingBrokerDeleteComponent } from './tab/lending-broker-delete/lending-broker-delete.component';
import { LendingBrokerModifyComponent } from './tab/lending-broker-modify/lending-broker-modify.component';
import { LendingBrokerSetComponent } from './tab/lending-broker-set/lending-broker-set.component';
import { LoanBrokerSummaryComponent } from './ui-components/loan-broker-summary/loan-broker-summary.component';
import { LoanBrokerRequirementsInfoComponent } from './ui-components/loan-broker-requirements-info/loan-broker-requirements-info.component';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';
import { DomainIdValidatorService } from '../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { FieldHelpComponent } from '../shared/field-help/field-help.component';
import { LedgerObjectDetailsComponent } from '../../services/shared/ledger-object-details/ledger-object-details.component';

@Component({
     selector: 'app-loan-broker',
     standalone: true,
     imports: [
          A11yModule,
          CommonModule,
          FormsModule,
          LucideAngularModule,
          ButtonTooltipComponent,
          OverlayModule,
          TransactionPreviewComponent,
          ExecutionTimeDisplayComponent,
          WarningMessageComponent,
          TransactionOptionsComponent,
          TransactionOptionsSectionComponent,
          FieldHelpComponent,
          LendingBrokerSetComponent,
          LendingBrokerModifyComponent,
          LendingBrokerDeleteComponent,
          LendingBrokerCoverWithdrawComponent,
          LendingBrokerCoverDepositComponent,
          LendingBrokerCoverClawbackComponent,
          ValidationErrorsComponent,
          LedgerObjectDetailsComponent,
     ],
     templateUrl: './loan-broker.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoanBrokerComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     @ViewChild(LendingBrokerCoverDepositComponent) private coverDepositComponent?: LendingBrokerCoverDepositComponent;
     @ViewChild(LendingBrokerCoverWithdrawComponent) private coverWithdrawComponent?: LendingBrokerCoverWithdrawComponent;
     @ViewChild(LendingBrokerCoverClawbackComponent) private coverClawbackComponent?: LendingBrokerCoverClawbackComponent;
     @ViewChild(LendingBrokerSetComponent) private brokerSetComponent?: LendingBrokerSetComponent;
     @ViewChild(LendingBrokerModifyComponent) private brokerModifyComponent?: LendingBrokerModifyComponent;
     @ViewChild(LendingBrokerDeleteComponent) private brokerDeleteComponent?: LendingBrokerDeleteComponent;

     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly checkUtilService = inject(CheckUtilService);
     public readonly checkTransactionOrchestrator = inject(CheckTransactionOrchestrator);
     public readonly mptUtilService = inject(MptUtilService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly trustlineStoreService = inject(TrustlineStoreService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly mptOrchestratorServiceService = inject(MptOrchestratorServiceService);
     public readonly vaultViewModelService = inject(VaultViewModelService);
     public readonly mptStoreService = inject(MptStoreService);
     private readonly rightPanelService = inject(RightPanelService);
     public readonly vaultStoreService = inject(VaultStoreService);
     public readonly vaultUtilService = inject(VaultUtilService);
     public readonly vaultCacheService = inject(VaultCacheService);
     public readonly lendingViewModelService = inject(LoanViewModelService);
     public readonly lendingUtilService = inject(LoanUtilService);
     public readonly loanBrokerViewModelService = inject(LoanBrokerViewModelService);
     public readonly loanBrokerUtilService = inject(LoanBrokerUtilService);
     public readonly loanBrokerTransactionOrchestratorService = inject(LoanBrokerTransactionOrchestratorService);
     public readonly loanBrokerStoreService = inject(LoanBrokerStoreService);
     public readonly loanStoreService = inject(LoanStoreService);
     public readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     private readonly domainIdValidatorService = inject(DomainIdValidatorService);

     readonly permissionedDomainItems = computed<SelectItem[]>(() => {
          const walletAddress = this.currentWallet()?.classicAddress;
          if (!walletAddress || this.sharedObjectsStore.address() !== walletAddress) return [];

          const accountObjects = this.sharedObjectsStore.accountObjects()?.result?.account_objects;
          if (!Array.isArray(accountObjects)) return [];

          return accountObjects
               .filter((object: unknown): object is { LedgerEntryType: string; Owner: string; index: string } => typeof object === 'object' && object !== null && 'LedgerEntryType' in object && object.LedgerEntryType === 'PermissionedDomain' && 'Owner' in object && object.Owner === walletAddress && 'index' in object && typeof object.index === 'string')
               .map(domain => ({
                    id: domain.index,
                    display: `${domain.index.slice(0, 8)}...${domain.index.slice(-8)}`,
                    secondary: 'Permissioned Domain',
               }))
               .sort((a, b) => a.id.localeCompare(b.id));
     });

     readonly selectedPermissionedDomainItem = computed(() => {
          const domainId = this.permissionedDomainStoreService.domainId();
          return this.permissionedDomainItems().find(item => item.id === domainId) ?? null;
     });

     getCreateBrokerDataValid(): boolean {
          const data = this.loanBrokerStoreService.data();
          if (!data) return true;
          try {
               return new TextEncoder().encode(data).length <= 256;
          } catch {
               return false;
          }
     }

     getCreateBrokerDataByteLength(): number {
          try {
               return new TextEncoder().encode(this.loanBrokerStoreService.data() || '').length;
          } catch {
               return (this.loanBrokerStoreService.data() || '').length;
          }
     }

     // Role of the selected wallet, derived from the selected wallet and the ledger objects.
     private brokerRoleAddress(): string {
          return this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.address || '';
     }

     isBrokerOwner(broker: any): boolean {
          const address = this.brokerRoleAddress();
          return !!broker && !!address && broker.isParticipating !== true && broker.Owner === address;
     }

     /** Loan Brokers owned by the selected wallet. Brokers discovered only through held vault shares are excluded. */
     readonly ownedBrokers = computed(() => {
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.address || '';
          if (!address) return [] as any[];
          return (this.loanBrokerStoreService.existingBrokers() || []).filter((broker: any) => broker?.isParticipating !== true && broker?.Owner === address);
     });

     readonly ownsAnyBroker = computed(() => this.ownedBrokers().length > 0);

     readonly roleValidationErrors = computed(() => {
          const tab = this.loanBrokerViewModelService.activeTab();
          if (tab === 'createBroker' || tab === 'coverClawback') return [] as string[];
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.address || '';
          const selectedId = this.loanBrokerStoreService.selectedBrokerId();
          if (!address || !selectedId) return [] as string[];
          const broker: any = (this.loanBrokerStoreService.existingBrokers() || []).find((b: any) => [b.index, b.id, b.LoanBrokerID].some(id => id && String(id) === String(selectedId)));
          if (!broker || !broker.Owner || broker.Owner === address) return [] as string[];
          return ['Only the Loan Broker owner can manage this Loan Broker. Select the Loan Broker owner wallet.'];
     });

     getCreateBrokerValidationErrors(): string[] {
          const errors = [...this.loanBrokerValidationErrors(), ...this.roleValidationErrors(), ...this.submissionErrors()];
          if (this.loanBrokerViewModelService.activeTab() === 'createBroker' && this.loanBrokerStoreService.data() && !this.getCreateBrokerDataValid()) {
               errors.push('Data exceeds 256 bytes limit.');
          }
          return [...new Set(errors)];
     }

     onCreateBrokerPermissionedDomainSelected(item: SelectItem | null): void {
          this.permissionedDomainStoreService.setField('domainId', item?.id ?? '');
     }

     public readonly tabs = LOAN_BROKER_TABS;
     public readonly tabMeta = LOAN_BROKER_TAB_META;
     public canCreateVault = signal(false);
     public vaultValidationErrors = signal<string[]>([]);
     public loanBrokerValidationErrors = signal<string[]>([]);

     readonly submissionErrors = signal<string[]>([]);

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }
     readonly showCreateBrokerOptionalFields = signal(false);
     public resetTrigger = input<number>(0);
     private readonly _lastIntendedDestination = signal<string>('');
     public readonly lastIntendedDestination = computed(() => this._lastIntendedDestination());
     public canCoverWithdraw = signal(false);
     public canDeleteBroker = signal(false);
     public canModifyBroker = signal(false);
     public canCreateBroker = signal(false);
     public canCoverDeposit = signal(false);
     public canCoverClawback = signal(false);
     private readonly credentialOptionsErrors = signal<string[]>([]);

     onCredentialOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
          this.credentialOptionsErrors.set(validation.errors || []);
          this.loanBrokerValidationErrors.update(errors => {
               const base = errors.filter(error => !error.includes('Credential ID'));
               return [...base, ...(validation.errors || [])];
          });
     }

     onLoanBrokerValidationErrors(errors: string[]) {
          this.loanBrokerValidationErrors.set([...errors.filter(error => !error.includes('Credential ID')), ...this.credentialOptionsErrors()]);
     }

     onCoverWithdrawOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }): void {
          this.coverWithdrawComponent?.onOptionsValidationChange(validation);
     }

     onCreateBrokerOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }): void {
          this.brokerSetComponent?.onOptionsValidationChange(validation);
     }

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();

          // Auto-clear search when parent tells us to reset
          effect(() => {
               this.resetTrigger(); // track changes
          });
     }

     activeTabForRequirements = computed(() => this.loanBrokerViewModelService.activeTab());
     readonly summaryExpanded = signal<boolean>(false);
     readonly brokerDrawerOpen = signal(false);
     private brokerReturnFocus: HTMLElement | null = null;
     private brokerBodyOverflow: string | null = null;

     public async openBrokerOperation(tab: string, brokerId?: string): Promise<void> {
          if (!(await this.setTab(tab))) return;
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          if (brokerId) this.loanBrokerStoreService.setField('selectedBrokerId', brokerId);
          this.openBrokerDrawer();
     }

     public openBrokerDrawer(): void {
          if (typeof document !== 'undefined' && !this.brokerDrawerOpen()) {
               this.brokerReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.brokerBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.brokerDrawerOpen.set(true);
     }

     public closeBrokerDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.brokerDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.brokerBodyOverflow !== null) {
               document.body.style.overflow = this.brokerBodyOverflow;
               this.brokerBodyOverflow = null;
          }
          const target = this.brokerReturnFocus;
          this.brokerReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          if (this.activeTab === 'coverDeposit') return this.loanBrokerStoreService.coverAction() === 'withdraw' ? 'Withdraw First-Loss Capital' : 'Deposit First-Loss Capital';
          return this.activeTab === 'createBroker' ? 'Create Loan Broker' : this.activeTab === 'modifyBroker' ? 'Modify Loan Broker' : this.activeTab === 'deleteBroker' ? 'Delete Loan Broker' : 'Clawback First-Loss Capital';
     }

     operationDescription(): string {
          if (this.activeTab === 'coverDeposit') return this.loanBrokerStoreService.coverAction() === 'withdraw' ? 'Withdraw cover capital from a Loan Broker.' : 'Supply cover capital to a Loan Broker.';
          return this.tabMeta[this.activeTab]?.desc || 'Configure this Loan Broker transaction.';
     }

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, LOAN_BROKER_TAB, tab => this.setTab(tab));
          this.trustlineCurrencyService.load();
          this.transactionDropdownService.loadCustomDestinations();

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.brokerBodyOverflow !== null) document.body.style.overflow = this.brokerBodyOverflow;
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });

     public get activeTab() {
          return this.loanBrokerViewModelService.activeTab();
     }

     protected override clearStaleAccountData(): void {
          this.loanBrokerStoreService.setField('existingBrokers', []);
          this.loanStoreService.setField('existingLoans', []);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.vaultCacheService.setWalletAddress(this.walletManagerService.getSelectedWallet()?.classicAddress ?? null);
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.rightPanelService.resetFilters();
          this.clearInputFields();
          await this.getLoanBroker(false);
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          this.vaultCacheService.setWalletAddress(wallet.classicAddress || wallet.address);
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');
          this.trustlineCurrencyService.refreshCurrentBalance();
          this.clearInputFields();
     }

     trackByAddress(_index: number, item: DropdownItem): string {
          return item.address;
     }

     onWalletSelected(wallet: Wallet): void {
          this.selectWallet(wallet);
     }

     async setTab(tab: string): Promise<boolean> {
          if (!LOAN_BROKER_TAB.includes(tab as any)) return false;
          if (tab === 'coverWithdraw') {
               this.loanBrokerStoreService.setField('coverAction', 'withdraw');
               this.loanBrokerViewModelService.activeTab.set('coverDeposit');
          } else {
               if (tab === 'coverDeposit') {
                    this.loanBrokerStoreService.setField('coverAction', 'deposit');
               }
               this.loanBrokerViewModelService.activeTab.set(tab as any);
          }
          this.submissionErrors.set([]);
          this.clearInputFields();
          return true;
     }

     async getLoanBroker(forceRefresh = false): Promise<void> {
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress ?? '';
          this.isSummaryLoading.set(true);
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('getLoanBroker', true, async () => {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    if (!env) throw new Error('Unable to get environment.');
                    if (this.walletManagerService.getSelectedWallet()?.classicAddress !== env.wallet.classicAddress) return;

                    await this.refreshAccountObject(env);
                    if (this.walletManagerService.getSelectedWallet()?.classicAddress !== env.wallet.classicAddress) return;
                    this.updateSharedObjectsStore(env);
                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
               } catch (error: any) {
                    console.error('Failed to get loan brokers:', error);
                    this.toastService.error(error.message || 'Failed to get loan brokers', AppConstants.TOAST.ERROR);
               } finally {
                    this.isSummaryLoading.set(false);
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     public async performAction(): Promise<void> {
          this.submissionErrors.set([]);
          const selectedTab = this.loanBrokerViewModelService.activeTab();
          const currentTab = selectedTab === 'coverDeposit' ? (this.loanBrokerStoreService.coverAction() === 'withdraw' ? 'coverWithdraw' : 'coverDeposit') : selectedTab;
          const wallet = this.currentWallet();

          if (!this.canPerformAction()) {
               // this.toastService.error('Please fix the validation issues on this tab before submitting.', AppConstants.TOAST.ERROR);
               this.reportPageError('Please fix the validation issues on this tab before submitting.');
               return;
          }

          let env: any = null;
          try {
               env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
                    incudeVaults: true,
                    includeLoanBrokers: true,
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);
               // this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
               this.reportPageError('Failed to prepare transaction environment');
               return;
          }

          // Get all state
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();
          const brokerState = {
               ...this.loanBrokerStoreService.getAll(),
               domainId: this.permissionedDomainStoreService.domainId(),
               data: selectedTab === 'createBroker' && !this.txUiService.wantsOptions() ? '' : this.loanBrokerStoreService.data(),
          };
          const loanState = this.loanStoreService.getAll();

          // Get destination info for withdraw
          let destinationAddress = '';
          let destinationTag: number | null = null;
          if (currentTab === 'coverWithdraw') {
               destinationAddress = this.loanBrokerViewModelService.selectedDestinationAddress();
               if (destinationAddress && !xrpl.isValidAddress(destinationAddress)) {
                    // this.toastService.error('Please enter a valid destination address.', AppConstants.TOAST.ERROR);
                    this.reportPageError('Please enter a valid destination address.');
                    return;
               }
               destinationTag = this.loanBrokerViewModelService.selectedDestinationTag() ?? null;
          }

          const config: LoanBrokerConfig = {
               broker: {
                    ...brokerState,
                    destination: destinationAddress,
                    destinationTag: destinationTag,
               },
               loan: loanState,
               account: accountState,
               txOptions: txOptionsState,
               wallet: wallet,
               preFetchedEnv: env,
               extra: {
                    destinationAddress,
                    destinationTag,
               },
          };

          let txResult: { success: boolean; hash?: string; error?: string } | null = null;

          await this.withPerf('performAction', async () => {
               try {
                    switch (currentTab) {
                         case 'createBroker':
                              txResult = await this.loanBrokerTransactionOrchestratorService.executeLoanBrokerTx('createBroker', config);
                              break;
                         case 'modifyBroker':
                              txResult = await this.loanBrokerTransactionOrchestratorService.executeLoanBrokerTx('modifyBroker', config);
                              break;
                         case 'deleteBroker':
                              txResult = await this.loanBrokerTransactionOrchestratorService.executeLoanBrokerTx('deleteBroker', config);
                              break;
                         case 'coverDeposit':
                              txResult = await this.loanBrokerTransactionOrchestratorService.executeLoanBrokerTx('coverDeposit', config);
                              break;
                         case 'coverWithdraw':
                              txResult = await this.loanBrokerTransactionOrchestratorService.executeLoanBrokerTx('coverWithdraw', config);
                              break;
                         case 'coverClawback':
                              txResult = await this.loanBrokerTransactionOrchestratorService.executeLoanBrokerTx('coverClawback', config);
                              break;
                         default:
                              throw new Error(`Unknown tab: ${currentTab}`);
                    }
               } catch (error: any) {
                    console.error(`[${currentTab}] execution failed:`, error);
                    // this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
                    const errorMessage = error.message || 'Unexpected error when submitting transaction.';
                    this.reportPageError(errorMessage);
                    return;
               }
          });

          if (!txResult) {
               // this.toastService.error('Unexpected error when submitting transaction.', AppConstants.TOAST.ERROR);
               this.reportPageError('Unexpected error when submitting transaction.');
               return;
          }

          const completedTxResult: { success: boolean; hash?: string; error?: string } = txResult;
          if (completedTxResult.success && !this.xrplTxOptionsStore.isSimulateEnabled()) {
               this.clearInputFields();
          }
          if (!completedTxResult.success && completedTxResult.error) this.submissionErrors.set([completedTxResult.error]);
          else if (completedTxResult.success) this.submissionErrors.set([]);
          await this.handleTxResult(completedTxResult, env.client, env.wallet, '', '', '', {});
          this.txUiService.resetCurrentStepToIdle();
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          const address = env.wallet.classicAddress;
          const existingBrokers = await this.loanBrokerUtilService.getExistingBrokers(env.accountObjects, env.wallet.classicAddress);
          if (this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;
          this.loanBrokerStoreService.setField('existingBrokers', existingBrokers);

          const vaults = await this.vaultUtilService.getExistingVaults(env.accountObjects, env.wallet.classicAddress, this.vaultViewModelService.activeTab());
          const existingMpts = await this.mptUtilService.getMpts(env.accountObjects, address);
          this.mptStoreService.setField('existingMpts', existingMpts);
          this.vaultStoreService.setField('existingVaults', vaults);
          await this.vaultViewModelService.resolveParticipatingVaults(env);
          const brokerLoanResults = await Promise.all(
               existingBrokers.map(async broker => {
                    if (!broker.Account) return [];
                    try {
                         const response = await this.xrplCache.getAccountObjectsWithType(env.client, broker.Account, false, 'loan');
                         return await this.lendingUtilService.getExistingLoans(response, address);
                    } catch (error) {
                         console.warn('Failed to load loans for broker', broker.LoanBrokerID, error);
                         return [];
                    }
               })
          );
          if (this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;

          this.loanStoreService.setField('existingLoans', brokerLoanResults.flat());
          // Update cache
          vaults.forEach((vault: any) => {
               if (vault.index || vault.id) {
                    this.vaultCacheService.setVault(vault.index || vault.id, vault);
               }
          });
     }

     protected override handleCachedAccountObjects(accountObjects: xrpl.AccountObjectsResponse, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.rememberDisplayedAccount(address);
          void this.loadCachedBrokerData(accountObjects, address).catch(error => {
               console.error('Unable to populate cached loan broker account objects:', error);
          });
     }

     private async loadCachedBrokerData(accountObjects: xrpl.AccountObjectsResponse, address: string): Promise<void> {
          const client = await this.xrplCache.getClient(() => this.xrplService.getClient());
          await this.refreshAccountObject({ accountObjects, wallet: { classicAddress: address }, client });
     }

     toggleOptions(enabled: boolean): void {
          this.txUiService.wantsOptions.set(enabled);
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: LoanBrokerSummaryComponent,
               summaryInputs: {
                    info: this.loanBrokerViewModelService.infoData(),
                    tab: this.loanBrokerViewModelService.activeTab(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
                    wallet: this.currentWallet(),
                    brokerLength: this.loanBrokerViewModelService.infoData()?.brokerCount ?? 0,
               },
               mainComponent: LoanBrokerRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
               },
               summaryLabel: () => {
                    const count = this.loanBrokerViewModelService.infoData()?.brokerCount ?? 0;
                    return `${count} ${count === 1 ? 'Loan Broker' : 'Loan Brokers'}`;
               },
          });
     }

     handleSearchQueryChange(query: string) {
          this.destinationSearchQuery.set(query);
     }

     handleDestinationChange(item: SelectItem | null) {
          const addr = item?.id || '';
          this.selectedDestinationAddress.set(addr);
          this.vaultStoreService.setField('destination', addr);
     }

     handleDestinationTagChange(tag: number | null) {
          this.loanBrokerViewModelService.selectedDestinationTag.set(tag ?? null);
     }

     onCanCoverWithdrawChange(isValid: boolean) {
          this.canCoverWithdraw.set(isValid);
     }

     onCanDeleteBrokerChange(isValid: boolean) {
          this.canDeleteBroker.set(isValid);
     }

     onCanModifyBrokerChange(isValid: boolean) {
          this.canModifyBroker.set(isValid);
     }

     onCanCreateBrokerChange(isValid: boolean) {
          this.canCreateBroker.set(isValid);
     }

     onCanCoverDepositChange(isValid: boolean) {
          this.canCoverDeposit.set(isValid);
     }

     onCanCoverClawbackChange(isValid: boolean) {
          this.canCoverClawback.set(isValid);
     }

     canPerformAction = computed(() => {
          const tab = this.loanBrokerViewModelService.activeTab();

          if (this.roleValidationErrors().length > 0) return false;

          switch (tab) {
               case 'createBroker':
                    return this.canCreateBroker() && this.getCreateBrokerDataValid();
               case 'modifyBroker':
                    return this.canModifyBroker();
               case 'deleteBroker':
                    return this.canDeleteBroker();
               case 'coverWithdraw':
                    return this.canCoverWithdraw() && this.credentialOptionsErrors().length === 0;
               case 'coverDeposit':
                    return this.loanBrokerStoreService.coverAction() === 'withdraw' ? this.canCoverWithdraw() && this.credentialOptionsErrors().length === 0 : this.canCoverDeposit();
               case 'coverClawback':
                    return this.canCoverClawback();
               default:
                    return false;
          }
     });

     getButtonTooltip(): string {
          if (!this.connectionGuard.isConnectionReady()) {
               return 'Connection not ready. Please wait.';
          }

          if (!this.isIdle() || !this.hasWallets()) {
               return 'Please wait or select a wallet';
          }

          if (!this.canPerformAction()) return 'Please complete all required loan broker fields.';
          return '';
     }

     protected override clearInputFields(): void {
          this.destinationSearchQuery.set('');
          this.selectedDestinationAddress.set('');
          this.currencyStoreService.resetOptions();
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.trustlineCurrencyService.selectIssuer('XRP');
          this.txUiService.disableAdditionalFields();
          this.loanBrokerStoreService.resetFormFields();
          this.permissionedDomainStoreService.resetDomainFields();
          this.loanStoreService.resetFormFields();
          this.coverDepositComponent?.resetValidationState();
          this.coverWithdrawComponent?.resetValidationState();
          this.coverClawbackComponent?.resetValidationState();
          this.brokerSetComponent?.resetValidationState();
          this.brokerModifyComponent?.resetValidationState();
          this.brokerDeleteComponent?.resetValidationState();
          this.loanBrokerViewModelService.selectedDestinationTag.set(null);

          this.vaultStoreService.setField('amount', '');
          this.vaultStoreService.setField('vaultMetaData', '');
          this.vaultStoreService.setField('selectedVaultId', null);
          this.vaultStoreService.setField('vaultAmount', '');
          this.vaultStoreService.setField('destination', '');
     }
}

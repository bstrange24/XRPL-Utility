import { A11yModule } from '@angular/cdk/a11y';
import { OverlayModule } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import * as xrpl from 'xrpl';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionOptionsSectionComponent } from '../shared/transaction-options-section/transaction-options-section.component';
import { FieldHelperComponent } from '../shared/field-helper/field-helper.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { ActivatedRoute } from '@angular/router';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { CheckTransactionOrchestrator } from '../../services/checks/checks-transaction-orchestrator/checks-transaction-orchestrator.service';
import { CheckUtilService } from '../../services/checks/checks-util/check-util.service';
import { CurrencyStoreService } from '../../services/currency/currency-store/currency-store.service';
import { MptOrchestratorServiceService } from '../../services/mpt/mpt-orchestrator/mpt-orchestrator.service.service';
import { MptStoreService } from '../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../services/mpt/mpt-util/mpt-util.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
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
import { Wallet, WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { XrplTransactionService } from '../../services/xrpl-transactions/xrpl-transaction.service';
import { XrplCacheService } from '../../services/xrpl-cache/xrpl-cache.service';
import { DropdownItem } from '../../models/dropdown-item.model';
import { AppConstants } from '../../core/app.constants';
import { SelectItem } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { LoanSummaryComponent } from './ui-components/loan-summary/loan-summary.component';
import { LoanViewModelService } from '../../services/loan/loan-view-model/loan-view-model.service';
import { LoanUtilService } from '../../services/loan/loan-util/loan-util.service';
import { LoanPayComponent } from './tab/loan-pay/loan-pay.component';
import { LOAN_TAB_META, LOAN_TABS } from './constants/loan.ui';
import { LOAN_TAB, LoanActionTypes, LoanDisplayItem } from './constants/loan.types';
import { LoanTransactionOrchestratorService } from '../../services/loan/loan-transaction-orchestrator/loan-transaction-orchestrator.service';
import { LoanSetComponent } from './tab/loan-set/loan-set.component';
import { LoanDeleteComponent } from './tab/loan-delete/loan-delete.component';
import { LoanStoreService } from '../../services/loan/loan-store/loan-store.service';
import { LoanBrokerStoreService } from '../../services/loan-broker/loan-broker-store/loan-broker-store.service';
import { LoanBrokerUtilService } from '../../services/loan-broker/loan-broker-util/loan-broker-util.service';
import { LoanRequirementsInfoComponent } from './ui-components/loan-requirements-info/loan-requirements-info.component';
import { LoanDefaultComponent } from './tab/loan-default/loan-default.component';
import { LoanImpairComponent } from './tab/loan-impair/loan-impair.component';
import { LoanUnimpairComponent } from './tab/loan-unimpair/loan-unimpair.component';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';
import { LedgerObjectDetailsComponent } from '../../services/shared/ledger-object-details/ledger-object-details.component';

@Component({
     selector: 'app-loan',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, NgIcon, ButtonTooltipComponent, OverlayModule, TransactionPreviewComponent, ExecutionTimeDisplayComponent, WarningMessageComponent, TransactionOptionsComponent, TransactionOptionsSectionComponent, FieldHelperComponent, LoanSetComponent, LoanPayComponent, LoanDeleteComponent, LoanDefaultComponent, LoanImpairComponent, LoanUnimpairComponent, ValidationErrorsComponent, LedgerObjectDetailsComponent],
     templateUrl: './loan.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoanComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     @ViewChild(LoanPayComponent) private loanPayComponent?: LoanPayComponent;
     @ViewChild(LoanDeleteComponent) private loanDeleteComponent?: LoanDeleteComponent;
     @ViewChild(LoanSetComponent) private loanSetComponent?: LoanSetComponent;
     @ViewChild(LoanDefaultComponent) private loanDefaultComponent?: LoanDefaultComponent;
     @ViewChild(LoanImpairComponent) private loanImpairComponent?: LoanImpairComponent;
     @ViewChild(LoanUnimpairComponent) private loanUnimpairComponent?: LoanUnimpairComponent;

     private loanRefreshVersion = 0;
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
     public readonly mptStoreService = inject(MptStoreService);
     private readonly rightPanelService = inject(RightPanelService);
     private readonly loanTransactionOrchestratorService = inject(LoanTransactionOrchestratorService);
     public readonly vaultStoreService = inject(VaultStoreService);
     public readonly vaultUtilService = inject(VaultUtilService);
     public readonly vaultCacheService = inject(VaultCacheService);
     public readonly loanViewModelService = inject(LoanViewModelService);
     public readonly loanUtilService = inject(LoanUtilService);
     public readonly loanStoreService = inject(LoanStoreService);
     public readonly loanBrokerStoreService = inject(LoanBrokerStoreService);
     public readonly loanBrokerUtilService = inject(LoanBrokerUtilService);
     private readonly xrplCacheService = inject(XrplCacheService);

     public readonly tabMeta = LOAN_TAB_META;
     public canCreateLoan = signal(false);
     public canPayLoan = signal(false);
     public canDeleteLoan = signal(false);
     public canDefaultLoan = signal(false);
     public canImpairLoan = signal(false);
     public canUnimpairLoan = signal(false);
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     readonly dataHelperItems = AppConstants.LOAN_DATA_HELPER_ITEMS || [];
     readonly showOptionalFieldsHelper = signal(false);
     readonly showDataHelper = signal(false);

     public vaultValidationErrors = signal<string[]>([]);
     public resetTrigger = input<number>(0);
     private readonly _lastIntendedDestination = signal<string>('');
     public readonly lastIntendedDestination = computed(() => this._lastIntendedDestination());

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();

          effect(() => {
               if (!this.txUiService.wantsOptions()) {
                    this.loanStoreService.setField('data', '');
               }
          });

          // Auto-clear search when parent tells us to reset
          effect(() => {
               this.resetTrigger(); // track changes
          });
     }

     activeTabForRequirements = computed(() => this.loanViewModelService.activeTab());
     readonly summaryExpanded = signal<boolean>(false);
     readonly loanValidationErrors = signal<string[]>([]);

     readonly submissionErrors = signal<string[]>([]);
     readonly displayedLoanValidationErrors = computed(() => [...new Set([...this.loanValidationErrors(), ...this.roleValidationErrors(), ...this.submissionErrors()])]);

     // Role of the selected wallet, derived from the selected wallet and the ledger objects.
     private selectedWalletAddress(): string {
          return this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentAddress() || '';
     }

     private brokerIdOf(broker: any): string {
          return String(broker?.LoanBrokerID || broker?.index || broker?.id || '');
     }

     private findBroker(brokerId: string | null | undefined): any | null {
          if (!brokerId) return null;
          return this.loanBrokerStoreService.existingBrokers().find((broker: any) => [broker.id, broker.index, broker.LoanBrokerID].some(id => id && String(id) === String(brokerId))) ?? null;
     }

     /** Loan Brokers owned by the selected wallet. */
     readonly ownedBrokers = computed(() => {
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.address || '';
          if (!address) return [];
          return this.loanBrokerStoreService.existingBrokers().filter((broker: any) => broker?.Owner === address && broker?.isParticipating !== true);
     });

     readonly isBrokerOwner = computed(() => this.ownedBrokers().length > 0);

     isLoanBorrower(loan: any): boolean {
          const address = this.selectedWalletAddress();
          return !!address && !!loan?.Borrower && loan.Borrower === address;
     }

     isLoanBrokerOwner(loan: any): boolean {
          const address = this.selectedWalletAddress();
          if (!address || !loan?.LoanBrokerID) return false;
          const broker = this.findBroker(loan.LoanBrokerID);
          if (broker?.Owner) return broker.Owner === address;
          // Broker not loaded yet: a loan that is not the wallet's own and was loaded through one of its brokers.
          return loan.loadedForBrokerOwner === true;
     }

     loanHasOutstandingObligations(loan: any): boolean {
          if (!loan) return false;
          return Number(loan.PrincipalOutstanding ?? 0) !== 0 || Number(loan.TotalValueOutstanding ?? 0) !== 0 || Number(loan.PaymentRemaining ?? 0) > 0;
     }

     canPayLoanCard(loan: any): boolean {
          return this.isLoanBorrower(loan);
     }

     canManageLoanCard(loan: any): boolean {
          return this.isLoanBrokerOwner(loan);
     }

     canDeleteLoanCard(loan: any): boolean {
          return (this.isLoanBorrower(loan) || this.isLoanBrokerOwner(loan)) && !this.loanHasOutstandingObligations(loan);
     }

     readonly canPayAnyLoan = computed(() => this.loanStoreService.existingLoans().some((loan: any) => this.isLoanBorrower(loan)));
     readonly canDeleteAnyLoan = computed(() => this.loanStoreService.existingLoans().some((loan: any) => this.canDeleteLoanCard(loan)));

     readonly roleValidationErrors = computed(() => {
          const tab = this.loanViewModelService.activeTab();
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.address || '';
          if (!address) return [] as string[];
          const errors: string[] = [];

          if (tab === 'createLoan') {
               const brokerId = this.loanStoreService.loanBrokerId();
               const broker = this.findBroker(brokerId);
               if (broker?.Owner && broker.Owner !== address) {
                    errors.push('Only the Loan Broker owner can create a loan for this Loan Broker. Select the Loan Broker owner wallet.');
               } else if (!brokerId && !this.isBrokerOwner()) {
                    errors.push('Only a Loan Broker owner can create a loan. Select a wallet that owns a Loan Broker.');
               }
               return errors;
          }

          const loanId = this.loanStoreService.selectedLoanId();
          const loan: any = loanId ? this.loanUtilService.getLoanById(this.loanStoreService.existingLoans(), loanId) : null;
          if (!loan) return errors;
          const borrower = this.isLoanBorrower(loan);
          const brokerOwner = this.isLoanBrokerOwner(loan);

          if (tab === 'payLoan' && !borrower) {
               errors.push('Only the borrower can pay this loan. Select the borrower wallet before submitting.');
          } else if ((tab === 'defaultLoan' || tab === 'impairLoan' || tab === 'unimpairLoan') && !brokerOwner) {
               errors.push('Only the Loan Broker owner can default, impair, or unimpair this loan. Select the Loan Broker owner wallet.');
          } else if (tab === 'deleteLoan' && !borrower && !brokerOwner) {
               errors.push('Only the borrower or the Loan Broker owner can delete this loan.');
          }
          return errors;
     });

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }
     readonly loanDrawerOpen = signal(false);
     private loanReturnFocus: HTMLElement | null = null;
     private loanBodyOverflow: string | null = null;

     public async openLoanOperation(tab: string, loanId?: string): Promise<void> {
          if (!(await this.setTab(tab))) return;
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          if (loanId) {
               this.loanStoreService.setField('selectedLoanId', loanId);
               const loan = this.loanUtilService.getLoanById(this.loanStoreService.existingLoans(), loanId);
               this.loanStoreService.setField('loanBrokerId', loan?.LoanBrokerID || '');
          }
          this.openLoanDrawer();
     }

     public openLoanDrawer(): void {
          if (typeof document !== 'undefined' && !this.loanDrawerOpen()) {
               this.loanReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.loanBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.loanDrawerOpen.set(true);
     }

     public closeLoanDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.loanDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.loanBodyOverflow !== null) {
               document.body.style.overflow = this.loanBodyOverflow;
               this.loanBodyOverflow = null;
          }
          const target = this.loanReturnFocus;
          this.loanReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          return this.tabMeta[this.activeTab]?.title || 'Loan Transaction';
     }

     operationDescription(): string {
          return this.tabMeta[this.activeTab]?.desc || 'Configure this Loan transaction.';
     }

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, LOAN_TAB, tab => this.setTab(tab));
          this.transactionDropdownService.loadCustomDestinations();

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.loanBodyOverflow !== null) document.body.style.overflow = this.loanBodyOverflow;
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });

     tabs = computed(() => {
          return LOAN_TABS;
     });

     public get activeTab() {
          return this.loanViewModelService.activeTab();
     }

     protected override clearStaleAccountData(): void {
          this.loanStoreService.setField('existingLoans', []);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.vaultCacheService.setWalletAddress(this.walletManagerService.getSelectedWallet()?.classicAddress ?? null);
          this.rightPanelService.resetFilters();
          this.clearInputFields();
          await this.getLoans(false);
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          this.vaultCacheService.setWalletAddress(wallet.classicAddress || wallet.address);
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');
          this.clearInputFields();
     }

     trackByAddress(_index: number, item: DropdownItem): string {
          return item.address;
     }

     onWalletSelected(wallet: Wallet): void {
          this.selectWallet(wallet);
     }

     async setTab(tab: string): Promise<boolean> {
          if (!LOAN_TAB.includes(tab as any)) return false;
          this.loanViewModelService.activeTab.set(tab as LoanActionTypes);
          this.submissionErrors.set([]);
          this.clearInputFields();
          return true;
     }

     async getLoans(forceRefresh = false): Promise<void> {
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress ?? '';
          this.isSummaryLoading.set(true);
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('getLoans', true, async () => {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();
               this.trustlineStoreService.reset();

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
                    console.error('Failed to get loans:', error);
                    this.toastService.error(error.message || 'Failed to get loans', AppConstants.TOAST.ERROR);
               } finally {
                    this.isSummaryLoading.set(false);
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     async loadLoanPaymentAsset(loanBrokerId: string): Promise<void> {
          this.loanStoreService.setField('assetScale', null);
          if (!loanBrokerId) return;

          try {
               const env = await this.txEnvironmentService.getValidatedEnvironment(false);
               if (!env?.client) throw new Error('Unable to connect to the XRPL to load the loan asset.');
               await this.loadLoanBrokerAndVault(env.client, loanBrokerId);
          } catch (error) {
               console.error('Failed to load loan payment asset:', error);
               // this.toastService.error(error instanceof Error ? error.message : 'Failed to load loan asset details.', AppConstants.TOAST.ERROR);
               this.reportPageError(error instanceof Error ? error.message : 'Failed to load loan asset details.');
          }
     }

     public async performAction(): Promise<void> {
          this.submissionErrors.set([]);
          let currentTab = this.loanViewModelService.activeTab();
          let wallet = this.currentWallet();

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

          // If creating a loan, ensure we're using the vault owner
          if (currentTab === 'createLoan') {
               const loanBrokerId = this.loanStoreService.loanBrokerId();
               if (loanBrokerId) {
                    try {
                         await this.loadLoanBrokerAndVault(env.client, loanBrokerId);
                    } catch (error) {
                         // this.toastService.error(error instanceof Error ? error.message : 'Failed to load the selected loan broker and vault.', AppConstants.TOAST.ERROR);
                         this.reportPageError(error instanceof Error ? error.message : 'Failed to load the selected loan broker and vault.');
                         return;
                    }
               }
               // Get the selected LoanBroker to find its owner
               const brokers = this.loanBrokerStoreService.existingBrokers();
               const broker = brokers.find(b => (b.id || b.index) === loanBrokerId);

               if (broker) {
                    // The vault owner is the owner of the LoanBroker
                    const vaultOwnerAddress = broker.Owner || broker.Account;

                    // Find the wallet for the vault owner
                    const wallets = this.walletManagerService.wallets();
                    const vaultOwnerWallet = wallets.find(w => w.address === vaultOwnerAddress);

                    if (vaultOwnerWallet) {
                         wallet = vaultOwnerWallet;
                         this.currentWallet.set(vaultOwnerWallet);
                    } else {
                         // this.toastService.error("Vault owner wallet not found. Please select the vault owner's wallet.", AppConstants.TOAST.ERROR);
                         this.reportPageError("Vault owner wallet not found. Please select the vault owner's wallet.");
                         return;
                    }
               } else if (loanBrokerId) {
                    const brokerResult = await this.xrplCacheService.getBrokerInfo(env.client, this.loanStoreService.loanBrokerId());
                    const broker = brokerResult.result.node;
                    // The vault owner is the owner of the LoanBroker
                    const vaultOwnerAddress = broker.Owner || broker.Account;

                    // Find the wallet for the vault owner
                    const wallets = this.walletManagerService.wallets();
                    const vaultOwnerWallet = wallets.find(w => w.address === vaultOwnerAddress);

                    if (vaultOwnerWallet) {
                         wallet = vaultOwnerWallet;
                         this.currentWallet.set(vaultOwnerWallet);
                    } else {
                         // this.toastService.error("Vault owner wallet not found. Please select the vault owner's wallet.", AppConstants.TOAST.ERROR);
                         this.reportPageError("Vault owner wallet not found. Please select the vault owner's wallet.");
                         return;
                    }
               } else {
                    // this.toastService.error('Please select a Loan Broker first.', AppConstants.TOAST.ERROR);
                    this.reportPageError('Please select a Loan Broker first.');
                    return;
               }
          }

          if (currentTab === 'payLoan') {
               try {
                    let loanBrokerId = this.loanStoreService.loanBrokerId();
                    if (!loanBrokerId) {
                         const selectedLoanId = this.loanStoreService.selectedLoanId();
                         const selectedLoan = selectedLoanId ? this.loanUtilService.getLoanById(this.loanStoreService.existingLoans(), selectedLoanId) : null;
                         loanBrokerId = selectedLoan?.LoanBrokerID || '';
                         if (loanBrokerId) this.loanStoreService.setField('loanBrokerId', loanBrokerId);
                    }
                    if (!loanBrokerId) throw new Error('Select a loan before making a payment.');
                    await this.loadLoanBrokerAndVault(env.client, loanBrokerId);
               } catch (error) {
                    console.error('Failed to load the selected loan broker and vault:', error);
                    // this.toastService.error(error instanceof Error ? error.message : 'Failed to load the selected loan details.', AppConstants.TOAST.ERROR);
                    this.reportPageError(error instanceof Error ? error.message : 'Failed to load the selected loan details.');
                    return;
               }
          }

          const assetType = this.loanUtilService.getLoanAssetType();
          this.loanStoreService.setField('assetType', assetType);

          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();
          const mptState = this.mptStoreService.getAll();
          const vault = this.vaultStoreService.getAll();
          const loan = this.loanStoreService.getAll();
          const loanBroker = this.loanBrokerStoreService.getAll();

          // LoanSet signing uses a separate borrower-signed transaction blob.
          this.loanStoreService.setField('counterpartySeed', '');
          const paymentAmount = this.loanStoreService.paymentAmount();

          const config: any = {
               account: accountState,
               txOptions: txOptionsState,
               mpt: mptState,
               vault: {
                    ...vault,
                    vaultMetaData: vault.vaultMetaData,
               },
               loan: {
                    ...loan,
                    counterpartySeed: '', // Never collect borrower signing secrets
                    paymentAmount: paymentAmount,
               },
               loanBroker: loanBroker,
               wallet: wallet,
               preFetchedEnv: env,
               extra: {},
          };

          let txResult: { success: boolean; hash?: string; error?: string } | null = null;

          await this.withPerf('performAction', async () => {
               try {
                    switch (currentTab) {
                         case 'createLoan':
                              txResult = await this.loanTransactionOrchestratorService.executeLoanTx('createLoan', config);
                              break;
                         case 'payLoan':
                              txResult = await this.loanTransactionOrchestratorService.executeLoanTx('payLoan', config);
                              break;
                         case 'deleteLoan':
                              txResult = await this.loanTransactionOrchestratorService.executeLoanTx('deleteLoan', config);
                              break;
                         case 'defaultLoan':
                              txResult = await this.loanTransactionOrchestratorService.executeLoanTx('defaultLoan', config);
                              break;
                         case 'impairLoan':
                              txResult = await this.loanTransactionOrchestratorService.executeLoanTx('impairLoan', config);
                              break;
                         case 'unimpairLoan':
                              txResult = await this.loanTransactionOrchestratorService.executeLoanTx('unimpairLoan', config);
                              break;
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
          if (!completedTxResult.success && completedTxResult.error && !completedTxResult.error.startsWith('Broker-signed request prepared.')) this.submissionErrors.set([completedTxResult.error]);
          else if (completedTxResult.success) this.submissionErrors.set([]);
          await this.handleTxResult(txResult, env.client, env.wallet, '', this.mptStoreService.destination(), '', {});
          this.txUiService.resetCurrentStepToIdle();
     }

     private async loadLoanBrokerAndVault(client: xrpl.Client, loanBrokerId: string): Promise<void> {
          const brokerResult = await this.xrplCacheService.getBrokerInfo(client, loanBrokerId);
          const brokerNode = brokerResult.result?.node;
          if (!brokerNode || brokerNode.LedgerEntryType !== 'LoanBroker') {
               throw new Error(`Loan broker ${loanBrokerId} was not found on the validated ledger.`);
          }

          const vaultId = brokerNode.VaultID;
          if (!vaultId) throw new Error(`Loan broker ${loanBrokerId} does not reference a vault.`);

          const vaultResult = await this.xrplCacheService.getVaultInfo(client, vaultId);
          const vaultNode = vaultResult.result?.vault;
          if (!vaultNode) throw new Error(`Vault ${vaultId} for loan broker ${loanBrokerId} was not found.`);

          const normalizedBroker = {
               ...brokerNode,
               id: brokerNode.index || loanBrokerId,
               index: brokerNode.index || loanBrokerId,
               LoanBrokerID: brokerNode.LoanBrokerID || loanBrokerId,
          };
          const normalizedVault = {
               ...vaultNode,
               id: vaultNode.index || vaultId,
               index: vaultNode.index || vaultId,
          };

          let assetScale: number | null = null;
          const asset = normalizedVault.Asset || normalizedVault.SendMax;
          const mptIssuanceId = asset?.mpt_issuance_id;
          if (mptIssuanceId) {
               const cachedMpt = this.mptStoreService.existingMpts().find(mpt => mpt.mpt_issuance_id === mptIssuanceId || mpt.MPTokenIssuanceID === mptIssuanceId || mpt.id === mptIssuanceId);
               assetScale = this.mptStoreService.assetScaleCache().get(mptIssuanceId) ?? cachedMpt?.AssetScale ?? null;

               if (assetScale === null) {
                    const issuanceResult = await client.request({
                         command: 'ledger_entry',
                         mpt_issuance: mptIssuanceId,
                         ledger_index: 'validated',
                    } as any);
                    const issuance = (issuanceResult.result as any)?.node;
                    if (!issuance) throw new Error(`Unable to load MPT issuance ${mptIssuanceId}.`);
                    assetScale = Number(issuance.AssetScale ?? 0);
               }

               const verifiedAssetScale = assetScale;
               if (typeof verifiedAssetScale !== 'number' || !Number.isInteger(verifiedAssetScale) || verifiedAssetScale < 0 || verifiedAssetScale > 15) {
                    throw new Error(`Invalid MPT asset scale for issuance ${mptIssuanceId}.`);
               }
               assetScale = verifiedAssetScale;
               this.mptStoreService.updateField('assetScaleCache', cache => new Map(cache).set(mptIssuanceId, verifiedAssetScale));
          }

          if (this.loanStoreService.loanBrokerId() !== loanBrokerId) return;

          const currentBrokers = this.loanBrokerStoreService.existingBrokers();
          this.loanBrokerStoreService.setField('existingBrokers', [...currentBrokers.filter(broker => broker.id !== loanBrokerId && broker.index !== loanBrokerId && broker.LoanBrokerID !== loanBrokerId), { ...normalizedBroker, tab: 'modifyBroker' }]);
          this.vaultStoreService.updateField('existingVaults', vaults => [...vaults.filter(vault => (vault.index || vault.id) !== vaultId), normalizedVault]);
          this.loanStoreService.setField('assetScale', assetScale);
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          const refreshVersion = ++this.loanRefreshVersion;
          const address = env.wallet.classicAddress;
          const [existingMpts, ownedLoans, existingBrokers, vaults] = await Promise.all([this.mptUtilService.getMpts(env.accountObjects, address), this.loanUtilService.getExistingLoans(env.accountObjects, address), this.loanBrokerUtilService.getExistingBrokers(env.accountObjects, address), this.vaultUtilService.getExistingVaults(env.accountObjects, address, 'createVault')]);
          if (refreshVersion !== this.loanRefreshVersion || this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;

          // Loans are listed under the borrower, so also load loans issued by Loan Brokers this wallet owns.
          const brokerLoans = await this.loadLoansIssuedByOwnedBrokers(env, existingBrokers, address);
          if (refreshVersion !== this.loanRefreshVersion || this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;
          const ownedLoanIds = new Set(ownedLoans.map((loan: any) => String(loan.index || loan.id || '')).filter(Boolean));
          const loans = [...ownedLoans, ...brokerLoans.filter((loan: any) => !ownedLoanIds.has(String(loan.index || loan.id || '')))];

          this.mptStoreService.setField('existingMpts', existingMpts);
          this.loanBrokerStoreService.setField('existingBrokers', existingBrokers);
          this.vaultStoreService.setField('existingVaults', vaults);

          await this.normalizeLoanDisplayAmounts(loans, existingBrokers, vaults, env.client);
          if (refreshVersion !== this.loanRefreshVersion || this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;

          this.loanBrokerStoreService.setField('existingBrokers', this.uniqueLedgerObjects(existingBrokers));
          this.vaultStoreService.setField('existingVaults', this.uniqueLedgerObjects(vaults));
          this.loanStoreService.setField('existingLoans', loans);
          // Update cache
          vaults.forEach((vault: any) => {
               if (vault.index || vault.id) {
                    this.vaultCacheService.setVault(vault.index || vault.id, vault);
               }
          });
     }

     private async loadLoansIssuedByOwnedBrokers(env: any, brokers: any[], address: string): Promise<any[]> {
          const ownedBrokers = (brokers || []).filter(broker => broker?.Owner === address && broker?.Account);
          if (!ownedBrokers.length) return [];

          let client = env?.client;
          if (!client) {
               try {
                    client = (await this.txEnvironmentService.getValidatedEnvironment(false))?.client;
               } catch (error) {
                    console.warn('Unable to connect to load loans issued by owned Loan Brokers:', error);
               }
          }
          if (!client) return [];

          const results = await Promise.all(
               ownedBrokers.map(async broker => {
                    try {
                         // Loans issued by a broker are listed in the broker pseudo-account directory.
                         const response = await this.xrplCacheService.getAccountObjectsWithType(client, broker.Account, false, 'loan');
                         const loans = await this.loanUtilService.getExistingLoans(response, address);
                         const brokerId = this.brokerIdOf(broker);
                         return loans.filter((loan: any) => !loan.LoanBrokerID || String(loan.LoanBrokerID) === brokerId).map((loan: any) => ({ ...loan, loadedForBrokerOwner: true }));
                    } catch (error) {
                         console.warn('Failed to load loans for Loan Broker', this.brokerIdOf(broker), error);
                         return [];
                    }
               })
          );
          const unique = new Map<string, any>();
          for (const loan of results.flat()) {
               const id = String(loan.index || loan.id || '');
               if (id && !unique.has(id)) unique.set(id, loan);
          }
          return [...unique.values()];
     }

     private async normalizeLoanDisplayAmounts(loans: LoanDisplayItem[], brokers: any[], vaults: any[], client?: xrpl.Client): Promise<void> {
          await Promise.all(
               loans.map(async loan => {
                    let broker = brokers.find(item => [item.id, item.index, item.LoanBrokerID].some(id => id && String(id) === String(loan.LoanBrokerID)));
                    if (!broker && client && loan.LoanBrokerID) {
                         try {
                              const brokerResult = await this.xrplCacheService.getBrokerInfo(client, loan.LoanBrokerID);
                              const brokerNode = brokerResult.result?.node;
                              if (!brokerNode || brokerNode.LedgerEntryType !== 'LoanBroker') {
                                   console.warn(`Loan broker ${loan.LoanBrokerID} was not found while normalizing loan ${loan.id || loan.index}.`);
                                   return;
                              }
                              broker = {
                                   ...brokerNode,
                                   id: brokerNode.index || loan.LoanBrokerID,
                                   index: brokerNode.index || loan.LoanBrokerID,
                                   LoanBrokerID: brokerNode.LoanBrokerID || loan.LoanBrokerID,
                                   tab: 'modifyBroker',
                              };
                              brokers.push(broker);
                         } catch (error) {
                              console.warn(`Unable to load loan broker ${loan.LoanBrokerID} for loan ${loan.id || loan.index}:`, error);
                              return;
                         }
                    }

                    let vault = broker?.VaultID ? vaults.find(item => [item.index, item.id].some(id => id && String(id) === String(broker.VaultID))) : null;
                    if (!vault && client && broker?.VaultID) {
                         try {
                              const vaultResult = await this.xrplCacheService.getVaultInfo(client, broker.VaultID);
                              const vaultNode = vaultResult.result?.vault;
                              if (!vaultNode) {
                                   console.warn(`Vault ${broker.VaultID} was not found while normalizing loan ${loan.id || loan.index}.`);
                                   return;
                              }
                              vault = {
                                   ...vaultNode,
                                   id: vaultNode.index || broker.VaultID,
                                   index: vaultNode.index || broker.VaultID,
                              };
                              vaults.push(vault);
                         } catch (error) {
                              console.warn(`Unable to load vault ${broker.VaultID} for loan ${loan.id || loan.index}:`, error);
                              return;
                         }
                    }

                    const asset = vault?.Asset || vault?.SendMax;
                    if (asset === 'XRP' || asset?.currency === 'XRP') {
                         const raw = loan.TotalValueOutstanding ?? loan.PrincipalOutstanding;
                         if (raw !== undefined && raw !== null && String(raw) !== '') {
                              const text = String(raw);
                              if (/^\d+$/.test(text)) {
                                   loan.remainingBalance = xrpl.dropsToXrp(text).toString();
                              } else {
                                   loan.remainingBalance = text;
                              }
                         }
                         return;
                    }
                    if (!asset?.mpt_issuance_id) return;

                    let scale: number | undefined = this.mptStoreService.assetScaleCache().get(asset.mpt_issuance_id);
                    if (scale === undefined || scale === null) {
                         const existingMpt = this.mptStoreService.existingMpts().find(item => [item.mpt_issuance_id, item.MPTokenIssuanceID, item.id].some(id => id && String(id) === String(asset.mpt_issuance_id)));
                         const existingScale = Number(existingMpt?.AssetScale);
                         if (Number.isInteger(existingScale) && existingScale >= 0 && existingScale <= 15) {
                              scale = existingScale;
                         }
                    }

                    if (scale === undefined || scale === null) {
                         if (!client) return;
                         try {
                              scale = await this.mptUtilService.getMptAssetScale(client, asset.mpt_issuance_id);
                         } catch (error) {
                              console.warn(`Unable to load the MPT asset scale for loan ${loan.id || loan.index}:`, error);
                              return;
                         }
                    }

                    if (typeof scale !== 'number' || !Number.isInteger(scale) || scale < 0 || scale > 15) return;
                    loan.assetScale = scale;
                    this.mptStoreService.updateField('assetScaleCache', cache => new Map(cache).set(asset.mpt_issuance_id, scale));

                    const raw = loan.TotalValueOutstanding ?? loan.PrincipalOutstanding;
                    if (raw !== undefined && raw !== null && String(raw) !== '') {
                         const text = String(raw);
                         loan.remainingBalance = text.includes('.') ? text : this.mptUtilService.formatMptAmount(text, scale);
                    }
               })
          );
     }

     private uniqueLedgerObjects(items: any[]): any[] {
          const unique = new Map<string, any>();
          for (const item of items) {
               const id = item?.index || item?.id || item?.LoanBrokerID;
               if (id) unique.set(String(id), item);
          }
          return [...unique.values()];
     }

     protected override handleCachedAccountObjects(accountObjects: xrpl.AccountObjectsResponse, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.rememberDisplayedAccount(address);
          void this.refreshAccountObject({ accountObjects, wallet: { classicAddress: address } }).catch(error => {
               console.error('Unable to populate cached loan account objects:', error);
          });
     }

     toggleOptions(enabled: boolean): void {
          this.txUiService.wantsOptions.set(enabled);
     }

     toggleOptionalFieldsHelper(): void {
          this.showOptionalFieldsHelper.update(value => !value);
     }

     onLoanCreateOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }): void {
          this.loanSetComponent?.onOptionsValidationChange(validation);
     }

     toggleDataHelper(): void {
          this.showDataHelper.update(value => !value);
     }

     get data(): string {
          return this.loanStoreService.data();
     }

     set data(value: string) {
          this.loanStoreService.setField('data', value);
     }

     getDataByteLength(): number {
          try {
               return new TextEncoder().encode(this.data || '').length;
          } catch {
               return (this.data || '').length;
          }
     }

     isDataValid(): boolean {
          const value = this.data;
          return !value || this.loanUtilService.validateData(value);
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: LoanSummaryComponent,
               summaryInputs: {
                    info: this.loanViewModelService.infoData(),
                    tab: this.loanViewModelService.activeTab(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
                    wallet: this.currentWallet(),
                    loanLength: this.loanViewModelService.infoData()?.loanCount ?? 0,
               },
               mainComponent: LoanRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
               },
               summaryLabel: () => {
                    const count = this.loanViewModelService.infoData()?.loanCount ?? 0;
                    return `${count} ${count === 1 ? 'Loan' : 'Loans'}`;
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

     onCanCreateLoanChange(isValid: boolean) {
          this.canCreateLoan.set(isValid);
     }

     onCanPayLoanChange(isValid: boolean) {
          this.canPayLoan.set(isValid);
     }

     onCanDeleteLoanChange(isValid: boolean) {
          this.canDeleteLoan.set(isValid);
     }

     onCanDefaultLoanChange(isValid: boolean) {
          this.canDefaultLoan.set(isValid);
     }

     onCanImpairLoanChange(isValid: boolean) {
          this.canImpairLoan.set(isValid);
     }

     onCanUnimpairLoanChange(isValid: boolean) {
          this.canUnimpairLoan.set(isValid);
     }

     canPerformAction = computed(() => {
          const tab = this.loanViewModelService.activeTab();

          if (this.roleValidationErrors().length > 0) return false;

          switch (tab) {
               case 'createLoan':
                    return this.canCreateLoan();
               case 'payLoan':
                    return this.canPayLoan();
               case 'deleteLoan':
                    return this.canDeleteLoan();
               case 'defaultLoan':
                    return this.canDefaultLoan();
               case 'impairLoan':
                    return this.canImpairLoan();
               case 'unimpairLoan':
                    return this.canUnimpairLoan();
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

          if (!this.canPerformAction()) return 'Please complete all required loan fields.';

          // const tab = this.checksTransactionViewModelService.activeTab();
          // const hasSelection = !!this.checksStoreService.checkIdField?.();

          // if (!this.canPerformAction()) {
          //      if (tab === 'createCheck') {
          //           return 'Please fill Destination and Amount';
          //      }
          //      if (tab === 'cashCheck' || tab === 'cancelCheck') {
          //           if (!hasSelection) {
          //                return 'Please select a check from the dropdown';
          //           }
          //           if (tab === 'cashCheck') {
          //                if (this.checksTransactionViewModelService.selectedCheckIsExpired?.()) {
          //                     return 'This check has expired';
          //                }
          //                if (this.checksStoreService.amount() === '') {
          //                     return 'Amount to cash cannot be empty';
          //                }

          //                if (this.checksStoreService.amount()) {
          //                     const num = Number.parseFloat(this.checksStoreService.amount());
          //                     if (num > AppConstants.MAX_TOKEN_COUNT) {
          //                          return 'Maximum XRP/Tokens cannot exceed 10,000,000,000,000,000.';
          //                     }
          //                     if (num < 0) {
          //                          return 'Amount must be greater than 0';
          //                     }
          //                     if (num > Number.parseFloat(this.checksStoreService.totalCheckAmount())) {
          //                          return `Amount exceeds total check value.`;
          //                     }
          //                }
          //           }
          //      }
          //      return 'Cannot perform this action';
          // }

          return '';
     }

     protected override clearInputFields(): void {
          this.destinationSearchQuery.set('');
          this.selectedDestinationAddress.set('');
          this.txUiService.disableAdditionalFields();
          this.loanStoreService.resetFormFields();
          this.loanPayComponent?.resetValidationState();
          this.loanDeleteComponent?.resetValidationState();
          this.loanSetComponent?.resetValidationState();
          this.loanDefaultComponent?.resetValidationState();
          this.loanImpairComponent?.resetValidationState();
          this.loanUnimpairComponent?.resetValidationState();

          this.vaultStoreService.setField('amount', '');
          this.vaultStoreService.setField('vaultMetaData', '');
          this.vaultStoreService.setField('selectedVaultId', null);
          this.vaultStoreService.setField('vaultAmount', '');
     }
}

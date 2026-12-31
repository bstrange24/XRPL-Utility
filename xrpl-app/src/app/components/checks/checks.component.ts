import { Component, OnInit, inject, ChangeDetectionStrategy, effect, computed, signal, input, OnDestroy, ViewChild } from '@angular/core';
import { AssetTransferFeeData, describeHolderTransferFee, loadIssuedCurrencyTransferFee } from '../../services/shared/asset-transfer-fee/asset-transfer-fee';
import { XrplService } from '../../services/xrpl-services/xrpl.service';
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
import { WalletManagerService, Wallet } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { DropdownItem } from '../../models/dropdown-item.model';
import { ToastService } from '../../services/utils/toast/toast.service';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { SelectItem } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { XrplTransactionService } from '../../services/xrpl-transactions/xrpl-transaction.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { CheckUtilService } from '../../services/checks/checks-util/check-util.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { CheckTransactionOrchestrator } from '../../services/checks/checks-transaction-orchestrator/checks-transaction-orchestrator.service';
import { TrustlineCurrencyService } from '../../services/trustlines/trustline-currency/trustline-currency.service';
import { ActivatedRoute } from '@angular/router';
import { XrplDateService } from '../../core/xrpl-date.service';
import { TrustlineStoreService } from '../../services/trustlines/trustline-store/trustline-store.service';
import { CurrencyStoreService } from '../../services/currency/currency-store/currency-store.service';
import { MptUtilService } from '../../services/mpt/mpt-util/mpt-util.service';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { CHECK_TAB } from './constants/checks.constants';
import { CheckActionTypes, CheckTxConfig } from './constants/checks.types';
import { ChecksTransactionViewModelService } from '../../services/checks/checks-transaction-view-model/checks-transaction-view-model.service';
import { ChecksStoreService } from '../../services/checks/checks-store/checks-store.service';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { TrustlineUtilService } from '../../services/trustlines/trustline-utils/trustline-util.service';
import { ChecksRequirementInfoComponent } from './ui-components/checks-requirement-info/checks-requirement-info.component';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { CHECK_TAB_META, CHECK_TABS } from './constants/checks.ui';
import * as xrpl from 'xrpl';
import { ChecksCancelComponent } from './tab/checks-cancel/checks-cancel.component';
import { ChecksCashComponent } from './tab/checks-cash/checks-cash.component';
import { ChecksCreateComponent } from './tab/checks-create/checks-create.component';
import { XrplTransactionOrchestratorService } from '../../services/xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { ValidationService } from '../../services/utils/validation/transaction-validation-rule.service';
import { ChecksSummaryComponent } from './ui-components/checks-summary/checks-summary.component';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { PermissionedDomainStoreService } from '../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';
import { NgIcon } from '@ng-icons/core';
import { FieldHelperComponent } from '../shared/field-helper/field-helper.component';
import { TransactionOptionsSectionComponent } from '../shared/transaction-options-section/transaction-options-section.component';

@Component({
     selector: 'app-checks',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, NgIcon, ButtonTooltipComponent, OverlayModule, TransactionPreviewComponent, TransactionOptionsComponent, TransactionOptionsSectionComponent, FieldHelperComponent, ExecutionTimeDisplayComponent, WarningMessageComponent, ChecksCreateComponent, ChecksCashComponent, ChecksCancelComponent, ValidationErrorsComponent],
     templateUrl: './checks.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SendChecksComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     @ViewChild(ChecksCreateComponent) checksCreateComponent?: ChecksCreateComponent;
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly checkUtilService = inject(CheckUtilService);
     public readonly checkTransactionOrchestrator = inject(CheckTransactionOrchestrator);
     public readonly mptUtilService = inject(MptUtilService);
     public readonly xrplDateService = inject(XrplDateService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly trustlineStoreService = inject(TrustlineStoreService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly xrplTransactionOrchestratorService = inject(XrplTransactionOrchestratorService);
     public readonly validationService = inject(ValidationService);
     public readonly checksTransactionViewModelService = inject(ChecksTransactionViewModelService);
     public readonly checksStoreService = inject(ChecksStoreService);
     private readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     private readonly rightPanelService = inject(RightPanelService);
     public readonly tabs = CHECK_TABS;
     public readonly tabMeta = CHECK_TAB_META;
     public canCreateCheck = signal(false);
     public canCashCheck = signal(false);
     public validationErrors = signal<string[]>([]);
     readonly submissionErrors = signal<string[]>([]);
     private readonly assetXrplService = inject(XrplService);

     private checkRoleAddress(): string {
          return this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.classicAddress || '';
     }

     private findKnownCheck(id: string): any | null {
          const key = String(id || '').trim();
          if (!key) return null;
          const lists = [this.checksStoreService.existingChecks(), this.checksStoreService.cashableChecks(), this.checksStoreService.cancellableChecks()];
          for (const list of lists) {
               const found = (list || []).find((check: any) => String(check.id || check.index) === key);
               if (found) return found;
          }
          return null;
     }

     readonly walletCashableChecks = computed(() => this.checksStoreService.cashableChecks() || []);
     readonly walletCancellableChecks = computed(() => this.checksStoreService.cancellableChecks() || []);

     /** Cash is only for the check destination. It stays visible while the wallet has no checks. */
     readonly showCheckCashAction = computed(() => !this.availableChecks().length || this.walletCashableChecks().some((check: any) => !check.isExpired));
     /** Cancel is for the creator, the destination, and anyone once a check has expired. */
     readonly showCheckCancelAction = computed(() => !this.availableChecks().length || this.walletCancellableChecks().length > 0);

     checkCanCash(check: any): boolean {
          return check?.destination === this.checkRoleAddress() && !check?.isExpired;
     }

     checkCanCancel(check: any): boolean {
          const wallet = this.checkRoleAddress();
          return !!wallet && (check?.sender === wallet || check?.destination === wallet || !!check?.isExpired);
     }

     checkRoleLabel(check: any): string {
          const wallet = this.checkRoleAddress();
          if (check?.sender === wallet && check?.destination === wallet) return 'Created by this wallet for itself';
          if (check?.sender === wallet) return 'Created by this wallet';
          if (check?.destination === wallet) return 'Sent to this wallet';
          return 'Check';
     }

     readonly checkRoleNote = computed(() => {
          if (!this.availableChecks().length) return '';
          const wallet = this.checkRoleAddress();
          const receives = this.walletCashableChecks().length > 0;
          const created = (this.checksStoreService.existingChecks() || []).length > 0;
          if (receives && !created) return 'This wallet receives checks created by other accounts. It can cash them before they expire, and it can cancel them. Only the destination of a check can cash it.';
          if (created && !receives && wallet) return 'This wallet created checks. It can cancel them. Only the destination of a check can cash it.';
          return '';
     });

     readonly roleValidationErrors = computed(() => {
          const wallet = this.checkRoleAddress();
          if (!wallet) return [] as string[];
          const tab = this.checksTransactionViewModelService.activeTab();
          const check = this.findKnownCheck(this.checksStoreService.checkIdField());
          if (!check) return [] as string[];
          if (tab === 'cashCheck' && check.destination !== wallet) {
               return ['Only the destination of this check can cash it. This wallet created the check.'];
          }
          if (tab === 'cancelCheck' && check.sender !== wallet && check.destination !== wallet && !check.isExpired) {
               return ['Only the creator or the destination of this check can cancel it before it expires.'];
          }
          return [] as string[];
     });

     private extraCheckValidationErrors(): string[] {
          const tab = this.checksTransactionViewModelService.activeTab();
          const errors: string[] = [];
          if (tab === 'cashCheck' || tab === 'cancelCheck') {
               if (!this.checksStoreService.checkIdField()) errors.push('Select a check.');
          }
          if (tab === 'cashCheck') {
               const check = this.findKnownCheck(this.checksStoreService.checkIdField());
               if (check?.isExpired) errors.push('This check has expired and can no longer be cashed. It can still be cancelled.');
               const amount = String(this.checksStoreService.amount() ?? '').trim();
               const currency = String(check?.amount ?? '').split(' ')[1] || '';
               if (check && currency === 'XRP' && /^\d+\.\d{7,}$/.test(amount)) errors.push('Amount cannot have more than 6 decimal places because it is XRP.');
          }
          if (tab === 'createCheck') {
               const currency = this.currencyStoreService.currency();
               const amount = String(this.checksStoreService.amount() ?? '').trim();
               if (currency === 'XRP' && /^\d+\.\d{7,}$/.test(amount)) errors.push('Amount cannot have more than 6 decimal places because it is XRP.');
          }
          return errors;
     }

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }

     private readonly checkFeeKey = computed(() => {
          if (this.checksTransactionViewModelService.activeTab() !== 'cashCheck') return '';
          const check = this.findKnownCheck(this.checksStoreService.checkIdField());
          const wallet = this.checkRoleAddress();
          if (!check || !wallet || check.destination !== wallet) return '';
          const sendMax = check.sendMax;
          if (!sendMax || typeof sendMax === 'string' || !sendMax.issuer || !sendMax.currency) return '';
          if (sendMax.issuer === check.sender || sendMax.issuer === check.destination) return '';
          let network = '';
          try {
               const net = this.assetXrplService.getNet?.();
               network = net ? net.environment + '|' + net.net : '';
          } catch {
               network = '';
          }
          return JSON.stringify({ currency: sendMax.currency, issuer: sendMax.issuer, network });
     });
     private readonly checkFeeData = signal<{ key: string; data: AssetTransferFeeData | null; failed: boolean } | null>(null);

     readonly checkTransferFeeWarning = computed(() => {
          const key = this.checkFeeKey();
          const state = this.checkFeeData();
          if (!key || !state || state.key !== key) return '';
          const check = this.findKnownCheck(this.checksStoreService.checkIdField());
          const currency = String(check?.amount ?? '').split(' ')[1] || 'this token';
          if (state.failed) return 'Unable to check the issuer transfer fee for ' + currency + '. If the issuer charges a transfer fee, cashing this check can take more ' + currency + ' from the check creator than the amount delivered.';
          if (!state.data) return '';
          const useDeliverMin = !!this.checksStoreService.useDeliverMin?.();
          const amount = useDeliverMin ? '' : String(this.checksStoreService.amount() ?? '');
          return describeHolderTransferFee(state.data, currency, amount).replace('taken from your balance', "taken from the check creator's balance");
     });

     private readonly checkFeeEffect = effect(onCleanup => {
          const key = this.checkFeeKey();
          if (!key) {
               this.checkFeeData.set(null);
               return;
          }
          let cancelled = false;
          onCleanup(() => {
               cancelled = true;
          });
          const { currency, issuer } = JSON.parse(key);
          void (async () => {
               try {
                    const client = await this.assetXrplService.getClient();
                    if (cancelled) return;
                    const data = await loadIssuedCurrencyTransferFee(client, currency, issuer);
                    if (!cancelled) this.checkFeeData.set({ key, data, failed: false });
               } catch {
                    if (!cancelled) this.checkFeeData.set({ key, data: null, failed: true });
               }
          })();
     });
     public destinationValidationInvalid = signal<boolean>(false);
     public fieldsResetTrigger = signal<number>(0);
     public resetTrigger = input<number>(0);
     public activeTabForRequirements = computed(() => this.checksTransactionViewModelService.activeTab());
     public lastIntendedDestination = signal<string>('');
     readonly summaryExpanded = signal<boolean>(false);
     readonly checkDrawerOpen = signal(false);
     private checkReturnFocus: HTMLElement | null = null;
     private checkBodyOverflow: string | null = null;
     readonly showOptionalFieldsHelper = signal(false);
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     readonly availableChecks = computed(() => {
          const checks = [...this.checksStoreService.existingChecks(), ...this.checksStoreService.cashableChecks()];
          return [...new Map(checks.map(check => [check.id || check.index, check])).values()];
     });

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
     }

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, CHECK_TAB, tab => this.setTab(tab));
          this.trustlineCurrencyService.load();
          this.trustlineCurrencyService.preferXrpAsDefault.set(true);
          this.trustlineCurrencyService.addXrpInCurrencyDropdown.set(true);
          this.trustlineCurrencyService.addMptInCurrencyDropdown.set(false);
          this.transactionDropdownService.loadCustomDestinations();
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.trustlineCurrencyService.refreshCurrentBalance();
          this.txUiService.wantsOptions.set(false);
          if (this.hasWallets()) void this.getChecks();

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.checkBodyOverflow !== null) document.body.style.overflow = this.checkBodyOverflow;
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });

     public currencyItems() {
          return this.trustlineCurrencyService.currencyItems();
     }

     public selectedCurrencyItem() {
          const code = this.currencyStoreService.currency();
          if (!code) return null;
          return this.currencyItems().find(item => item.id === code) || null;
     }

     public issuerItems() {
          return this.trustlineCurrencyService.issuerItems();
     }

     public selectedIssuerItem() {
          const addr = this.currencyStoreService.issuer();
          if (!addr) return null;
          return this.issuerItems().find(item => item.id === addr) || null;
     }


     protected override clearStaleAccountData(): void {
          this.checksStoreService.setField('existingChecks', []);
          this.checksStoreService.setField('cashableChecks', []);
          this.checksStoreService.setField('cancellableChecks', []);
          this.checksStoreService.setField('existingIOUs', []);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.rightPanelService.resetFilters();
          this.clearInputFields();
          await this.getChecks(false);
     }

     async onCurrencyChange(item: any) {
          const currency = item?.id ?? item ?? 'XRP';
          this.trustlineCurrencyService.selectCurrency(currency);
          await this.syncAfterSelection();
     }

     async onIssuerChange(item: any) {
          const issuer = item?.id ?? item ?? 'XRP';
          this.trustlineCurrencyService.selectIssuer(issuer);
          await this.syncAfterSelection();
     }

     async onCurrencySelected(item: SelectItem | null) {
          if (!item) {
               this.currencyStoreService.setField('currency', '');
               this.currencyStoreService.setField('currencyCode', '');
               this.currencyStoreService.setField('issuer', '');
               this.currencyStoreService.setField('currencyIssuer', '');
               return;
          }

          const currency = item.id;
          this.trustlineCurrencyService.selectCurrency(currency);
          await this.trustlineUtilService.loadTrustlines(false);
          await this.trustlineCurrencyService.refreshCurrentBalance();
     }

     async onIssuerSelected(item: SelectItem | null) {
          const address = item?.id || '';
          this.trustlineCurrencyService.selectIssuer(address);

          // Add this: If both currency and issuer are set, fetch env and update flags
          if (this.currencyStoreService.currency() && address) {
               await this.trustlineUtilService.loadTrustlines(false);
          }
     }

     onCheckSelected(item: SelectItem | null) {
          if (item) {
               const [amount] = item.display.split(' ');
               this.checksStoreService.setField('amount', amount);
               this.checkUtilService.onCheckSelected(item);
          }
     }

     onCheckSelectedInUi(item: SelectItem | null) {
          if (item) {
               this.checksStoreService.setField('amount', item.amount!);
               this.checkUtilService.onCheckSelectedInUi(item);
          }
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');

          this.trustlineCurrencyService.refreshCurrentBalance();
          this.populateDefaultDateTime();
     }

     trackByAddress(_index: number, item: DropdownItem): string {
          return item.address;
     }

     toggleOutstandingIOU() {
          this.trustlineStoreService.setField('outstandingIOUCollapsed', !this.trustlineStoreService.outstandingIOUCollapsed());
     }

     toggleOutstandingChecks() {
          this.checksStoreService.setField('outstandingChecksCollapsed', !this.checksStoreService.outstandingChecksCollapsed());
     }

     onWalletSelected(wallet: Wallet): void {
          this.selectWallet(wallet);
     }

     async setTab(tab: string): Promise<void> {
          if (!CHECK_TAB.includes(tab as any)) return;
          if (tab !== this.checksTransactionViewModelService.activeTab()) {
               this.validationErrors.set([]);
               this.txUiService.clearTxResultsHash();
               this.txUiService.clearAllOptionsAndMessages();
               this.txUiService.resetCurrentStepToIdle();
               this.clearExecutionTime();
          }
          this.checksTransactionViewModelService.activeTab.set(tab as CheckActionTypes);
          this.clearInputFields();
     }

     async openCheckOperation(tab: string, check?: any): Promise<void> {
          await this.setTab(tab);
          this.submissionErrors.set([]);
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          if (check) {
               this.checksStoreService.setField('checkIdField', check.id || check.index || '');
               this.checksStoreService.setField('checkCreator', check.sender || check.Account || '');
               this.checksStoreService.setField('amount', String(check.amount || check.SendMax || ''));
               this.checksStoreService.setField('totalCheckAmount', String(check.amount || check.SendMax || ''));
          }
          this.openCheckDrawer();
          if (this.hasWallets()) void this.getChecks(false);
     }

     openCheckDrawer(): void {
          if (typeof document !== 'undefined' && !this.checkDrawerOpen()) {
               this.checkReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.checkBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.checkDrawerOpen.set(true);
     }

     closeCheckDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.checkDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.checkBodyOverflow !== null) {
               document.body.style.overflow = this.checkBodyOverflow;
               this.checkBodyOverflow = null;
          }
          const target = this.checkReturnFocus;
          this.checkReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          return this.tabMeta[this.checksTransactionViewModelService.activeTab()]?.title || 'Check Transaction';
     }

     operationDescription(): string {
          return this.tabMeta[this.checksTransactionViewModelService.activeTab()]?.desc || 'Configure this check transaction.';
     }

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }): void {
          this.checksCreateComponent?.onOptionsValidationChange(validation);
     }

     async getChecks(forceRefresh = false): Promise<void> {
          const address = this.walletManager.getSelectedWallet()?.classicAddress ?? '';
          this.isSummaryLoading.set(true);
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('getChecks', true, async () => {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();
               this.trustlineStoreService.reset();

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    if (!env) throw new Error('Unable to get environment.');

                    this.refreshAccountObject(env);
                    this.updateSharedObjectsStore(env);
                    const currencyValue = this.currencyStoreService.currency() ?? 'XRP';
                    if (currencyValue !== 'XRP' && currencyValue !== 'MPT' && this.currencyStoreService.issuer()) {
                         await this.trustlineUtilService.loadTrustlines(forceRefresh);
                         this.trustlineCurrencyService.selectCurrency(currencyValue);
                    }

                    this.updateSharedObjectsStore(env);
                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
                    this.checksStoreService.setField('isCheckBlocked', this.utilsService.isFlagEnabled(env.accountInfo, 'disallowIncomingCheck'));
               } catch (error: any) {
                    console.error('Failed to load checks:', error);
                    this.toastService.error(error.message || 'Failed to load checks', AppConstants.TOAST.ERROR);
               } finally {
                    this.isSummaryLoading.set(false);
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     async performAction(): Promise<void> {
          const currentTab = this.checksTransactionViewModelService.activeTab();
          const wallet = this.currentWallet();
          this.submissionErrors.set([]);

          if (!wallet) {
               this.reportPageError('No wallet selected.');
               return;
          }

          if (this.roleValidationErrors().length > 0) {
               this.reportPageError(this.roleValidationErrors()[0]);
               return;
          }

          let destinationAddress = '';
          if (currentTab === 'createCheck') {
               destinationAddress = this.transactionDropdownService.getFinalDestinationAddress(this.selectedDestinationAddress, this.destinationSearchQuery);
               if (!destinationAddress || !xrpl.isValidAddress(destinationAddress)) {
                    // this.toastService.error(`Please enter a valid destination address or select one from the dropdown.`, AppConstants.TOAST.ERROR);
                    this.reportPageError('Please enter a valid destination address or select one from the dropdown.');
                    return;
               }
               if (destinationAddress === wallet.classicAddress) {
                    this.reportPageError('The check destination cannot be the same as the wallet creating the check.');
                    return;
               }
               this.selectedDestinationAddress.set(destinationAddress);
               this.checksStoreService.setField('destination', destinationAddress);
          }

          if (currentTab === 'cashCheck' || currentTab === 'cancelCheck') {
               const checkId = this.checksStoreService.checkIdField();
               if (!checkId) {
                    // this.toastService.error('Please select a valid Check ID', AppConstants.TOAST.ERROR);
                    this.reportPageError('Please select a valid Check ID.');
                    return;
               }
          }

          let env: any = null;
          try {
               env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
                    includeDestinationAccountInfo: true,
                    includeChecks: true,
                    includeTrustlines: true,
                    destinationAddress,
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);
               // this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
               this.reportPageError('Failed to prepare transaction environment.');
               return;
          }

          if (currentTab === 'cancelCheck') {
               const preparedCheckObjects = env.checkObjects?.result.account_objects ?? env.accountObjects?.result.account_objects ?? [];
               const checkObject = preparedCheckObjects.find((object: any) => object.LedgerEntryType === 'Check' && object.index === this.checksStoreService.checkIdField());
               if (checkObject && checkObject.Account !== wallet.classicAddress && checkObject.Destination !== wallet.classicAddress) {
                    const now = env.ledgerInfo?.currentRippleTime;
                    if (!checkObject.Expiration || now === undefined || now < checkObject.Expiration) {
                         this.reportPageError('Only the creator or the destination of this check can cancel it before it expires.');
                         return;
                    }
               }
          }

          if (currentTab === 'cashCheck') {
               const preparedCheckObjects = env.checkObjects?.result.account_objects ?? env.accountObjects?.result.account_objects ?? [];
               const checkObject = preparedCheckObjects.find((object: any) => object.LedgerEntryType === 'Check' && object.index === this.checksStoreService.checkIdField());
               if (checkObject && checkObject.Destination !== wallet.classicAddress) {
                    this.reportPageError('Only the destination of this check can cash it.');
                    return;
               }
               // Fail fast if not found
               if (!checkObject) {
                    // return this.toastService.error(`No check found with Check ID ${this.checksStoreService.checkIdField()}`, AppConstants.TOAST.ERROR);
                    this.reportPageError(`No check found with Check ID ${this.checksStoreService.checkIdField()}.`);
                    return;
               }
               this.checksStoreService.setField('checkCreator', checkObject.Account);

               const sendMax = checkObject.SendMax;
               let checkCurrencyCode: string;
               let checkCurrencyIssuer = '';
               if (typeof sendMax === 'string') {
                    checkCurrencyCode = AppConstants.XRP_CURRENCY;
               } else if (sendMax && typeof sendMax === 'object' && 'currency' in sendMax) {
                    checkCurrencyCode = this.utilsService.decodeIfNeeded(sendMax.currency);
                    checkCurrencyIssuer = sendMax.issuer;
               } else {
                    // return this.toastService.error('The selected check has an unsupported currency amount.', AppConstants.TOAST.ERROR);
                    this.reportPageError(`The selected check has an unsupported currency amount.`);
                    return;
               }

               this.currencyStoreService.setField('currency', checkCurrencyCode);
               this.currencyStoreService.setField('currencyCode', checkCurrencyCode);
               this.currencyStoreService.setField('issuer', checkCurrencyIssuer);
               this.currencyStoreService.setField('currencyIssuer', checkCurrencyIssuer);

               // Expiration check (only if present)
               if (checkObject.Expiration) {
                    const currentRippleTime = env.ledgerInfo?.currentRippleTime;
                    if (currentRippleTime === undefined) {
                         // return this.toastService.error('Unable to verify check expiration.', AppConstants.TOAST.ERROR);
                         this.reportPageError(`Unable to verify check expiration.`);
                         return;
                    }
                    if (currentRippleTime >= checkObject.Expiration) {
                         // return this.toastService.error('This check has expired.', AppConstants.TOAST.ERROR);
                         this.reportPageError(`This check has expired.`);
                         return;
                    }
               }

               let checkIssuer;

               const currencyCode = checkCurrencyCode;
               const issuerCheckObjects = env.checkObjects?.result.account_objects;
               if (issuerCheckObjects) {
                    if (currencyCode !== AppConstants.XRP_CURRENCY) {
                         checkIssuer = this.checkUtilService.getIssuerForCheck(issuerCheckObjects, this.checksStoreService.checkIdField(), 'Token');
                         if (checkIssuer && this.currencyStoreService.currencyIssuer() !== checkIssuer) {
                              // return this.toastService.error(`Invalid issuer ${checkIssuer} for this check`, AppConstants.TOAST.ERROR);
                              this.reportPageError(`Invalid issuer ${checkIssuer} for this check.`);
                              return;
                         }
                    }
               }
          }

          const currencyState = this.currencyStoreService.getAll();
          const trustlineState = this.trustlineStoreService.getAll();
          const checkState = this.checksStoreService.getAll();
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();

          const config: CheckTxConfig = {
               check: checkState,
               account: accountState,
               trustline: trustlineState,
               currency: currencyState,
               txOptions: txOptionsState,
               wallet: wallet,
               preFetchedEnv: env,
               extra: {},
          };

          let txResult: { success: boolean; hash?: string; error?: string } | null = null;
          let executionError = '';

          await this.withPerf('performAction', async () => {
               try {
                    switch (currentTab) {
                         case 'createCheck':
                              txResult = await this.checkTransactionOrchestrator.executeCheckTx('createCheck', config);
                              break;
                         case 'cashCheck':
                              txResult = await this.checkTransactionOrchestrator.executeCheckTx('cashCheck', config);
                              break;
                         case 'cancelCheck':
                              txResult = await this.checkTransactionOrchestrator.executeCheckTx('cancelCheck', config);
                              break;
                    }
               } catch (error: any) {
                    console.error(`[${currentTab}] execution failed:`, error);
                    // this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
                    const errorMessage = error.message || 'Unexpected error when submitting transaction.';
                    executionError = errorMessage;
                    this.reportPageError(errorMessage);
                    return;
               }
          });

          if (executionError) return;

          if (!txResult) {
               // this.toastService.error('Unexpected error when submitting transaction.', AppConstants.TOAST.ERROR);
               this.reportPageError('Unexpected error when submitting transaction.');
               return;
          }

          const completedResult = txResult as { success: boolean; hash?: string; error?: string };
          if (!completedResult.success) {
               this.reportPageError(completedResult.error || 'Check transaction failed.');
               this.txUiService.resetCurrentStepToIdle();
               return;
          }

          await this.handleTxResult(txResult, env.client, env.wallet, checkState.checkCreator, this.checksStoreService.destination(), '', { includeCheckObjects: true });
          this.txUiService.resetCurrentStepToIdle();
     }

     protected override handleCachedAccountObjects(accountObjects: any, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.rememberDisplayedAccount(address);
          this.checksStoreService.setField('existingChecks', this.checkUtilService.getExistingChecks(accountObjects, address));
          this.checksStoreService.setField('cashableChecks', this.checkUtilService.getCashableChecks(accountObjects, address));
          this.checksStoreService.setField('cancellableChecks', this.checkUtilService.getCancelableChecks(accountObjects, address));
          this.checksStoreService.setField('existingIOUs', this.trustlineCurrencyService.getExistingIOUs(accountObjects, address));
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          this.checksStoreService.setField('existingChecks', this.checkUtilService.getExistingChecks(env.accountObjects, env.wallet.classicAddress));
          this.checksStoreService.setField('cashableChecks', this.checkUtilService.getCashableChecks(env.accountObjects, env.wallet.classicAddress));
          this.checksStoreService.setField('cancellableChecks', this.checkUtilService.getCancelableChecks(env.accountObjects, env.wallet.classicAddress));
          this.checksStoreService.setField('existingIOUs', this.trustlineCurrencyService.getExistingIOUs(env.accountObjects, env.wallet.classicAddress));
     }

     toggleOptions(enabled: boolean): void {
          this.txUiService.wantsOptions.set(enabled);
     }

     toggleOptionalFieldsHelper(): void {
          this.showOptionalFieldsHelper.update(value => !value);
     }

     toggleExpiration(enabled: boolean): void {
          this.checksStoreService.setField('enableExpirationDate', enabled);
          if (!enabled) {
               this.checksStoreService.setField('checkExpirationDate', '');
          }
     }

     private async syncAfterSelection(load = true) {
          if (load) await this.trustlineUtilService.loadTrustlines();
          await this.trustlineCurrencyService.refreshCurrentBalance();
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               mainComponent: ChecksRequirementInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
               },

               summaryComponent: ChecksSummaryComponent,
               summaryInputs: {
                    info: this.checksTransactionViewModelService.infoData(),
                    tab: this.checksTransactionViewModelService.activeTab(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },
               summaryLabel: () => {
                    const count = this.checksTransactionViewModelService.checkCount();
                    const tab = this.checksTransactionViewModelService.activeTab();
                    if (tab === 'cashCheck') return `${count} ${count === 1 ? 'Check' : 'Checks'} cashable`;
                    if (tab === 'cancelCheck') return `${count} ${count === 1 ? 'Check' : 'Checks'} cancellable`;
                    return `${count} ${count === 1 ? 'Check' : 'Checks'} created`;
               },
          });
     }

     onCanCreateCheckChange(isValid: boolean) {
          this.canCreateCheck.set(isValid);
     }

     onCanCashCheckChange(isValid: boolean) {
          this.canCashCheck.set(isValid);
     }

     onValidationErrorsChange(errors: string[]) {
          this.validationErrors.set(errors);
     }

     onDestinationValidationChange(isValid: boolean) {
          this.destinationValidationInvalid.set(!isValid && !!this.destinationSearchQuery().trim());
     }

     combinedValidationErrors = computed(() => {
          const errors = [...this.validationErrors(), ...this.roleValidationErrors(), ...this.extraCheckValidationErrors(), ...this.submissionErrors()];
          const destination = this.destinationSearchQuery().trim();
          if (destination && !xrpl.isValidAddress(destination) && !errors.includes('Destination address is invalid.')) {
               errors.push('Destination address is invalid.');
          }
          return errors;
     });

     handleSearchQueryChange(query: string) {
          this.destinationSearchQuery.set(query);
          this.checksStoreService.setField('checkIdSearchQuery', query);
     }

     handleDestinationChange(item: SelectItem | null) {
          const addr = item?.id || '';
          this.selectedDestinationAddress.set(addr);
          this.checksStoreService.setField('destination', addr);
     }

     populateDefaultDateTime() {
          this.checksStoreService.setField('checkExpirationDate', '');
     }

     public canPerformAction = computed(() => {
          if (!this.connectionGuard.isConnectionReady()) return false;

          if (!this.isIdle() || !this.hasWallets()) return false;
          if (this.roleValidationErrors().length > 0) return false;

          const tab = this.checksTransactionViewModelService.activeTab();

          // Force reactivity by reading key signals
          const selectedCheckId = this.checksStoreService.checkIdField?.() ?? '';

          switch (tab) {
               case 'createCheck':
                    return this.canCreateCheck();

               case 'cashCheck':
                    return this.canCashCheck();

               case 'cancelCheck':
                    return !!selectedCheckId; // Must have a selected check

               default:
                    return false;
          }
     });

     getButtonTooltip(): string {
          if (this.roleValidationErrors().length > 0) return this.roleValidationErrors()[0];
          if (!this.connectionGuard.isConnectionReady()) {
               return 'Connection not ready. Please wait.';
          }

          if (!this.isIdle() || !this.hasWallets()) {
               return 'Please wait or select a wallet';
          }

          const tab = this.checksTransactionViewModelService.activeTab();
          const hasSelection = !!this.checksStoreService.checkIdField?.();

          if (!this.canPerformAction()) {
               if (tab === 'createCheck') {
                    return 'Please fill Destination and Amount';
               }
               if (tab === 'cashCheck' || tab === 'cancelCheck') {
                    if (!hasSelection) {
                         return 'Please select a check from the dropdown';
                    }
                    if (tab === 'cashCheck') {
                         if (this.checksTransactionViewModelService.selectedCheckIsExpired?.()) {
                              return 'This check has expired';
                         }
                         if (this.checksStoreService.amount() === '') {
                              return 'Amount to cash cannot be empty';
                         }

                         if (this.checksStoreService.amount()) {
                              const num = Number.parseFloat(this.checksStoreService.amount());
                              if (num > AppConstants.MAX_TOKEN_COUNT) {
                                   return 'Maximum XRP/Tokens cannot exceed 10,000,000,000,000,000.';
                              }
                              if (num < 0) {
                                   return 'Amount must be greater than 0';
                              }
                              if (num > Number.parseFloat(this.checksStoreService.totalCheckAmount())) {
                                   return `Amount exceeds total check value.`;
                              }
                         }
                    }
               }
               return 'Cannot perform this action';
          }

          return '';
     }

     protected clearInputFields(): void {
          this.destinationValidationInvalid.set(false);
          this.fieldsResetTrigger.update(value => value + 1);
          this.validationErrors.set([]);
          this.destinationSearchQuery.set('');
          this.selectedDestinationAddress.set('');
          this.checksStoreService.resetCheckFields();
          this.checkUtilService.clearSelectedCheck();
          this.currencyStoreService.resetOptions();
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.trustlineCurrencyService.selectIssuer('XRP');
          this.xrplTxOptionsStore.reset();
          this.permissionedDomainStoreService.resetDomainFields();
          this.txUiService.wantsOptions.set(false);
          this.txUiService.disableAdditionalFields();
     }
}

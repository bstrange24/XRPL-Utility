import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import { Wallet, WalletManagerService } from '../../../services/wallets/manager/wallet-manager.service';
import { WalletDestinationBase } from '../../../services/wallets/walletDestinationBase';
import { DownloadUtilService } from '../../../services/utils/download-util/download-util.service';
import * as xrpl from 'xrpl';
import { XrplDateService } from '../../../core/xrpl-date.service';
import { CurrencyStoreService } from '../../../services/currency/currency-store/currency-store.service';
import { MptUtilService } from '../../../services/mpt/mpt-util/mpt-util.service';
import { TrustlineCurrencyService } from '../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineStoreService } from '../../../services/trustlines/trustline-store/trustline-store.service';
import { TrustlineUtilService } from '../../../services/trustlines/trustline-utils/trustline-util.service';
import { ValidationService } from '../../../services/utils/validation/transaction-validation-rule.service';
import { XrplTransactionOrchestratorService } from '../../../services/xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { XrplTransactionService } from '../../../services/xrpl-transactions/xrpl-transaction.service';
import { ActivatedRoute } from '@angular/router';
import { AcccountDataService } from '../../../services/account-data/acccount-data.service';
import { CopyUtilService } from '../../../services/utils/copy-util/copy-util.service';
import { StorageService } from '../../../services/shared/local-storage/storage.service';
import { ToastService } from '../../../services/utils/toast/toast.service';
import { TransactionDropdownService } from '../../../services/transaction-dropdown/transaction-dropdown.service';
import { TxEnvironmentService } from '../../../services/transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../../services/transaction-ui/transaction-ui.service';
import { WalletDataService } from '../../../services/wallets/refresh-wallet/refresh-wallets.service';
import { AppConstants } from '../../../core/app.constants';
import { CONDITIONAL_ESCROW_TAB_META, CONDITIONAL_ESCROW_TABS, TIME_ESCROW_TAB_META, TIME_ESCROW_TABS } from '../constants/time-escrow.ui';
import { ESCROW_TAB } from '../constants/time-escrow.constants';
import { DropdownItem } from '../../../models/dropdown-item.model';
import { SelectItem } from '../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { EscrowUtilService } from '../../../services/escrow/escrow-util/escrow-util.service';
import { EscrowStoreService } from '../../../services/escrow/escrow-store/escrow-store.service';
import { EscrowActionTypes, EscrowConfig } from '../constants/time-escrow.types';
import { EscrowTransactionViewModelService } from '../../../services/escrow/escrow-transaction-view-model/escrow-transaction-view-model.service';
import { MptStoreService } from '../../../services/mpt/mpt-store/mpt-store.service';
import { EscrowOrchestratorService } from '../../../services/escrow/escrow-orchestrator/escrow-orchestrator.service';
import { ConnectionGuardService } from '../../../services/shared/connection-guard/connection-guard.service';
import { RightPanelService } from '../../../services/utils/right-panel/right-panel.service';
import { EscrowRequirementsInfoComponent } from '../ui-components/escrow-requirements-info/escrow-requirements-info.component';
import { EscrowSummaryComponent } from '../ui-components/escrow-summary/escrow-summary.component';
import { TagValidatorService } from '../../../services/shared/validators/tag-validator/tag-validator.service';
import { escrowReadinessError } from '../constants/escrow-readiness';
import { EscrowsCreateComponent } from '../tab/escrows-create/escrows-create.component';

@Component({
     standalone: true,
     template: '',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export abstract class EscrowBaseComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     @ViewChild(EscrowsCreateComponent) public escrowCreateComponent?: EscrowsCreateComponent;
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly mptUtilService = inject(MptUtilService);
     public readonly xrplDateService = inject(XrplDateService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly trustlineStoreService = inject(TrustlineStoreService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly xrplTransactionOrchestratorService = inject(XrplTransactionOrchestratorService);
     public readonly validationService = inject(ValidationService);
     public readonly escrowTransactionViewModelService = inject(EscrowTransactionViewModelService);
     public readonly escrowOrchestratorService = inject(EscrowOrchestratorService);
     public readonly escrowUtilService = inject(EscrowUtilService);
     public readonly escrowStoreService = inject(EscrowStoreService);
     public readonly mptStoreService = inject(MptStoreService);
     public readonly tagValidatorService = inject(TagValidatorService);
     private readonly rightPanelService = inject(RightPanelService);
     public readonly timeMenuTabs = TIME_ESCROW_TABS;
     public readonly timeTabMeta = TIME_ESCROW_TAB_META;
     public readonly conditionMenuTabs = CONDITIONAL_ESCROW_TABS;
     public readonly conditionTabMeta = CONDITIONAL_ESCROW_TAB_META;
     abstract readonly isConditional: boolean;
     public canCreateEscrowForm = signal<boolean>(false);
     public canFinishEscrowForm = signal<boolean>(false);
     public canCancelEscrowForm = signal<boolean>(false);
     public resetTrigger = input<number>(0);
     public readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     public readonly escrowDestTagHelperItems = AppConstants.ESCROW_DEST_TAG_HELPER_ITEMS;
     public readonly showOptionalFieldsHelper = signal(false);
     public readonly showEscrowDestTagHelper = signal(false);
     public readonly credentialOptionsErrors = signal<string[]>([]);

     onCredentialOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }): void {
          this.credentialOptionsErrors.set(validation.errors || []);
     }
     private readonly _lastIntendedDestination = signal<string>('');
     private refreshVersion = 0;
     public readonly lastIntendedDestination = computed(() => this._lastIntendedDestination());

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();

          // Track intended destination for warning message
          effect(() => {
               const currentAddr = this.currentAddress();
               const selectedAddr = this.escrowTransactionViewModelService.selectedDestinationAddress();
               const previousIntended = this._lastIntendedDestination();

               if (!currentAddr) return;

               if (selectedAddr && selectedAddr !== currentAddr) {
                    // User selected a different address → remember it
                    this._lastIntendedDestination.set(selectedAddr);
               } else if (selectedAddr === currentAddr) {
                    // Should not happen (cleared by viewmodel), but handle anyway
                    this._lastIntendedDestination.set('');
               } else if (previousIntended === currentAddr) {
                    // We just switched TO the previously intended wallet
               } else if (previousIntended && previousIntended !== currentAddr) {
                    // Switched to a completely different wallet → keep old intended (for future)
               }
          });

          // Auto-clear search when parent tells us to reset
          effect(() => {
               this.resetTrigger(); // track changes
               // this.clearSearch();
          });

          effect(() => {
               this.escrowStoreService.setField('isConditional', this.isConditional);
               console.log('[Parent] Set isConditional in store:', this.isConditional);
          });
     }

     private setConditionalFlagEffect = effect(() => {
          // Set the isConditional flag in the store whenever it changes
          this.escrowStoreService.setField('isConditional', this.isConditional);
     });

     activeTabForRequirements = computed(() => this.escrowTransactionViewModelService.activeTab());
     readonly summaryExpanded = signal<boolean>(false);
     readonly escrowDrawerOpen = signal(false);
     private escrowReturnFocus: HTMLElement | null = null;
     private escrowBodyOverflow: string | null = null;
     readonly availableEscrows = computed(() => (this.escrowStoreService.allEscrowsRaw() ?? []).filter((escrow: any) => Boolean(escrow.Condition) === this.isConditional));

     toggleSummaryPanel() {
          this.summaryExpanded.update(expanded => !expanded);
     }

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, ESCROW_TAB, tab => this.setTab(tab));
          this.trustlineCurrencyService.load();
          this.trustlineCurrencyService.preferXrpAsDefault.set(true);
          this.trustlineCurrencyService.addXrpInCurrencyDropdown.set(true);
          this.trustlineCurrencyService.addMptInCurrencyDropdown.set(true);
          this.transactionDropdownService.loadCustomDestinations();
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.trustlineCurrencyService.refreshCurrentBalance();
          this.escrowStoreService.setEnableFinishAfter(false);
          this.escrowStoreService.setEnableCancelAfter(false);

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.refreshVersion++;
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.escrowBodyOverflow !== null) {
               document.body.style.overflow = this.escrowBodyOverflow;
          }
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });

     public get activeTab() {
          return this.escrowTransactionViewModelService.activeTab();
     }

     public override infoPanelExpanded = signal(false);

     public override toggleInfoPanel() {
          this.infoPanelExpanded.set(!this.infoPanelExpanded());
     }

     public currencyItems() {
          return this.trustlineCurrencyService.currencyItems();
     }

     public selectedCurrencyItem() {
          const code = this.currencyStoreService.currency();
          if (!code) return null;
          return this.currencyItems().find(item => item.id === code) || null;
     }

     public escrowItems() {
          return this.escrowUtilService.escrowItems(this.escrowStoreService.allEscrowsRaw(), this.currentWallet()?.address || '', this.escrowTransactionViewModelService.activeTab() === 'cancelEscrow');
     }

     public selectedEscrowItem() {
          return this.escrowTransactionViewModelService.selectedEscrowItem();
     }

     public onEscrowSelected(item: SelectItem | null) {
          if (!item?.id) {
               this.escrowStoreService.setField('escrowSequenceNumber', '');
               this.escrowStoreService.setField('escrowOwner', '');
               this.escrowStoreService.setField('lookupOwner', '');
               this.escrowStoreService.setField('lookupSequence', '');
               return;
          }

          const escrow = this.escrowStoreService.allEscrowsRaw().find((e: any) => `${e.Sender}:${e.EscrowSequence}` === item.id);
          if (escrow) {
               this.escrowStoreService.setField('escrowSequenceNumber', String(escrow.EscrowSequence));
               this.escrowStoreService.setField('escrowOwner', escrow.Sender);
               this.escrowStoreService.setField('lookupOwner', '');
               this.escrowStoreService.setField('lookupSequence', '');
          }
     }

     public selectedEscrowIsExpired(): boolean {
          const seq = this.escrowStoreService.escrowSequenceNumber();
          if (!seq) return false;
          const escrows = this.escrowStoreService.existingEscrow();
          const escrow = escrows.find(e => e.Sequence?.toString() === seq.toString());
          return this.escrowUtilService.isEscrowExpired?.(escrow?.CancelAfter, escrow?.FinishAfter, this.escrowTransactionViewModelService.activeTab()) ?? false;
     }

     public toggleEscrowFinishAfteExpiration(enabled: boolean) {
          this.escrowStoreService.setField('enableEscrowFinishAfterExpirationDate', enabled);
     }

     public toggleEscrowFinishAfterExpiration(enabled: boolean) {
          this.escrowStoreService.setField('enableEscrowFinishAfterExpirationDate', enabled);
     }

     public toggleEscrowCancelAfterExpiration(enabled: boolean) {
          this.escrowStoreService.setField('enableEscrowCancelAfterExpirationDate', enabled);
     }

     public setEscrowFinishAfterExpirationToNow() {
          return this.xrplDateService.toLocalDateTimeString(new Date());
     }

     public clearEscrowFinishAfterExpiration() {
          this.escrowStoreService.setField('escrowFinishAfterExpirationDate', '');
     }

     public setEscrowCancelAfterExpirationToNow() {
          return this.xrplDateService.toLocalDateTimeString(new Date());
     }

     public clearEscrowCancelAfterExpiration() {
          this.escrowStoreService.setField('escrowCancelAfterExpirationDate', '');
     }

     public onFocus(event: Event) {
          (event.target as HTMLInputElement).select?.();
     }

     public selectedMPT(item: SelectItem | null) {
          const id = item?.id || '';
          this.mptStoreService.setField('mptIssuanceId', id);
     }

     public issuerItems() {
          return this.trustlineCurrencyService.issuerItems();
     }

     public selectedIssuerItem() {
          const addr = this.currencyStoreService.issuer();
          if (!addr) return null;
          return this.issuerItems().find(item => item.id === addr) || null;
     }

     public mptItems() {
          const mpts = this.mptStoreService.existingMpts?.() || [];
          return this.mptUtilService.computeMptItems(mpts);
     }

     public selectedMptItem() {
          const issuanceId = this.mptStoreService.mptIssuanceId();
          return this.mptUtilService.computeSelectedMptItem(this.mptItems(), issuanceId);
     }


     protected override clearStaleAccountData(): void {
          this.escrowStoreService.setField('allEscrowsRaw', []);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.rightPanelService.resetFilters();
          this.onEscrowSelected(null);
          await this.getEscrows(false);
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
          const currency = item?.id ?? 'XRP';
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
               await this.trustlineCurrencyService.refreshCurrentBalance();
          }
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');
          this.trustlineCurrencyService.refreshCurrentBalance();
          this.resetInputFields();
     }

     trackByAddress(_index: number, item: DropdownItem): string {
          return item.address;
     }

     toggleOutstandingIOU() {
          this.trustlineStoreService.setField('outstandingIOUCollapsed', !this.trustlineStoreService.outstandingIOUCollapsed());
     }

     toggleOutstandingEscrows() {
          this.escrowStoreService.setField('outstandingEscrowCollapsed', !this.escrowStoreService.outstandingEscrowCollapsed());
     }

     onWalletSelected(wallet: Wallet): void {
          this.selectWallet(wallet);
     }

     async setTab(tab: string): Promise<void> {
          if (!ESCROW_TAB.includes(tab as any)) return;
          this.escrowTransactionViewModelService.activeTab.set(tab as EscrowActionTypes);
          this.resetInputFields();
          this.escrowStoreService.setEnableFinishAfter(false);
          this.escrowStoreService.setEnableCancelAfter(false);
          this.onEscrowSelected(null);
          const address = this.walletManager.getSelectedWallet()?.classicAddress;
          if (address) this.updateEscrowLists(this.escrowStoreService.allEscrowsRaw(), address);
     }

     async openEscrowOperation(tab: string, escrow?: any): Promise<void> {
          await this.setTab(tab);
          this.submissionErrors.set([]);
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          if (escrow) {
               this.escrowStoreService.setField('escrowSequenceNumber', String(escrow.EscrowSequence ?? ''));
               this.escrowStoreService.setField('escrowOwner', escrow.Sender ?? '');
               this.escrowStoreService.setField('condition', escrow.Condition ?? '');
               this.escrowStoreService.setField('fulfillment', '');
               this.escrowStoreService.setField('amount', this.escrowUtilService.formatEscrowAmount(escrow.Amount).split(' ')[0] ?? '');
          }
          this.openEscrowDrawer();
          if (this.hasWallets()) void this.getEscrows(false);
     }

     openEscrowDrawer(): void {
          if (typeof document !== 'undefined' && !this.escrowDrawerOpen()) {
               this.escrowReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.escrowBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.escrowDrawerOpen.set(true);
     }

     closeEscrowDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.escrowDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.escrowBodyOverflow !== null) {
               document.body.style.overflow = this.escrowBodyOverflow;
               this.escrowBodyOverflow = null;
          }
          const target = this.escrowReturnFocus;
          this.escrowReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          const meta = this.isConditional ? this.conditionTabMeta[this.escrowTransactionViewModelService.activeTab()] : this.timeTabMeta[this.escrowTransactionViewModelService.activeTab()];
          return meta?.title || 'Escrow Transaction';
     }

     operationDescription(): string {
          const meta = this.isConditional ? this.conditionTabMeta[this.escrowTransactionViewModelService.activeTab()] : this.timeTabMeta[this.escrowTransactionViewModelService.activeTab()];
          return meta?.desc || 'Configure this escrow transaction.';
     }

     workspaceKind(): string {
          return this.isConditional ? 'Conditional Escrows' : 'Time Escrows';
     }

     async getEscrows(forceRefresh = false): Promise<void> {
          const address = this.walletManager.getSelectedWallet()?.classicAddress ?? '';
          this.isSummaryLoading.set(true);
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('getEscrows', true, async () => {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();
               this.trustlineStoreService.reset();

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    if (!env) throw new Error('Unable to get environment.');

                    await this.refreshAccountObject(env);
                    this.updateSharedObjectsStore(env);
                    const currencyValue = this.currencyStoreService.currency() ?? 'XRP';
                    if (currencyValue !== 'XRP' && currencyValue !== 'MPT' && this.currencyStoreService.issuer()) {
                         await this.trustlineUtilService.loadTrustlines(forceRefresh);
                         this.trustlineCurrencyService.selectCurrency(currencyValue);
                    }

                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
               } catch (error: any) {
                    console.error('Failed to get escrows:', error);
                    this.toastService.error(error.message || 'Failed to get escrows', AppConstants.TOAST.ERROR);
               } finally {
                    this.isSummaryLoading.set(false);
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     readonly submissionErrors = signal<string[]>([]);

     protected reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }

     private escrowRoleAddress(): string {
          return this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.classicAddress || '';
     }

     escrowRoleLabel(escrow: any): string {
          const wallet = this.escrowRoleAddress();
          if (escrow?.Sender === wallet && escrow?.Destination === wallet) return 'Created by this wallet for itself';
          if (escrow?.Sender === wallet) return 'Created by this wallet';
          if (escrow?.Destination === wallet) return 'Sent to this wallet';
          return 'Escrow';
     }

     readonly escrowRoleNote = computed(() => {
          if (!this.availableEscrows().length) return '';
          return 'Any account can finish an escrow once it is ready, and any account can cancel it after its Cancel After time. Finish and Cancel are shown for escrows this wallet created and escrows sent to it.';
     });

     public async performAction(): Promise<void> {
          const currentTab = this.escrowTransactionViewModelService.activeTab();
          const wallet = this.currentWallet();
          this.submissionErrors.set([]);

          if (!wallet) {
               this.reportPageError('No wallet selected.');
               return;
          }

          let destinationAddress = '';
          if (currentTab === 'createEscrow') {
               destinationAddress = this.transactionDropdownService.getFinalDestinationAddress(this.escrowTransactionViewModelService.selectedDestinationAddress, this.escrowTransactionViewModelService.destinationSearchQuery);
               if (!destinationAddress || !xrpl.isValidAddress(destinationAddress)) {
                    // this.toastService.error(`Please enter a valid destination address or select one from the dropdown.`, AppConstants.TOAST.ERROR);
                    this.reportPageError(`Please enter a valid destination address or select one from the dropdown.`);
                    return;
               }
               this.selectedDestinationAddress.set(destinationAddress);
               this.escrowStoreService.setField('destination', destinationAddress);
          }

          if (currentTab === 'finishEscrow' || currentTab === 'cancelEscrow') {
               const escrowSequenceNumber = this.escrowStoreService.escrowSequenceNumber();
               if (!escrowSequenceNumber) {
                    // this.toastService.error('Please select a valid Escrow Sequence Number', AppConstants.TOAST.ERROR);
                    this.reportPageError('Please select a valid Escrow Sequence Number.');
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
                    includeTrustlines: true,
                    includeEscrows: false,
                    forceRefresh: true,
                    destinationAddress,
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);
               // this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
               this.reportPageError('Failed to prepare transaction environment.');
               return;
          }

          // Finish-specific safety checks
          if (currentTab === 'finishEscrow' || currentTab === 'cancelEscrow') {
               let escrowObject: { Account: string; Amount: xrpl.EscrowCreate['Amount']; Condition?: string; CancelAfter?: number; FinishAfter?: number };
               try {
                    const response = await env.client.request({
                         command: 'ledger_entry',
                         escrow: { owner: this.escrowStoreService.escrowOwner(), seq: Number(this.escrowStoreService.escrowSequenceNumber()) },
                         ledger_index: 'validated',
                    });
                    if (response.result.node?.LedgerEntryType !== 'Escrow') throw new Error('Ledger entry is not an escrow.');
                    escrowObject = response.result.node;
                    const ledgerTime = await this.xrplService.getCurrentRippleTime(env.client);
                    const reason = escrowReadinessError(escrowObject, currentTab, ledgerTime, this.escrowStoreService.condition(), this.escrowStoreService.fulfillment());
                    if (reason) {
                         // return this.toastService.error(reason, AppConstants.TOAST.ERROR);
                         this.reportPageError(reason);
                         return;
                    }
               } catch (error: any) {
                    // return this.toastService.error(`Unable to verify escrow: ${error.message || 'Unknown error'}`, AppConstants.TOAST.ERROR);
                    this.reportPageError(`Unable to verify escrow: ${error.message || 'Unknown error'}`);
                    return;
               }

               if (currentTab === 'finishEscrow') {
                    const amount = escrowObject.Amount;
                    let currencyCode: string;
                    let currencyIssuer = '';
                    let escrowAmount: string;
                    if (typeof amount === 'string') {
                         currencyCode = AppConstants.XRP_CURRENCY;
                         escrowAmount = String(xrpl.dropsToXrp(amount));
                    } else if ('mpt_issuance_id' in amount) {
                         currencyCode = 'MPT';
                         escrowAmount = String(amount.value);
                         this.mptStoreService.setField('mptIssuanceId', amount.mpt_issuance_id);
                    } else if ('currency' in amount && amount.value !== undefined) {
                         currencyCode = this.utilsService.decodeIfNeeded(amount.currency);
                         currencyIssuer = amount.issuer || '';
                         escrowAmount = String(amount.value);
                    } else {
                         // return this.toastService.error('The selected escrow has an unsupported currency amount.', AppConstants.TOAST.ERROR);
                         this.reportPageError('The selected escrow has an unsupported currency amount.');
                         return;
                    }

                    this.currencyStoreService.setField('currency', currencyCode);
                    this.currencyStoreService.setField('currencyCode', currencyCode);
                    this.currencyStoreService.setField('issuer', currencyIssuer);
                    this.currencyStoreService.setField('currencyIssuer', currencyIssuer);
                    this.escrowStoreService.setField('amount', escrowAmount);
               }
          }

          this.escrowStoreService.setField('isConditional', this.isConditional);

          const escrowState = this.escrowStoreService.getAll();
          const currencyState = this.currencyStoreService.getAll();
          const trustlineState = this.trustlineStoreService.getAll();
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();
          const mptState = this.mptStoreService.getAll();

          const config: EscrowConfig = {
               escrow: escrowState,
               account: accountState,
               trustline: trustlineState,
               currency: currencyState,
               txOptions: txOptionsState,
               mpt: mptState,
               wallet: wallet,
               preFetchedEnv: env,
               extra: {},
          };

          let executionFailed = false;
          const txResult = await this.withPerf('performAction', async () => {
               try {
                    return await this.escrowOrchestratorService.executeEscrowTx(currentTab, config);
               } catch (error: any) {
                    console.error(`[${currentTab}] execution failed:`, error);
                    // this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
                    const errorMessage = error.message || 'Unexpected error when submitting transaction.';
                    this.reportPageError(errorMessage);
                    executionFailed = true;
                    return null;
               }
          });

          if (!txResult) {
               // Keep the real execution error instead of replacing it with a generic message.
               if (!executionFailed) this.reportPageError('Unexpected error when submitting transaction.');
               return;
          }

          const transactionSucceeded = txResult.success && txResult.mode === 'simulate' ? true : await this.handleTxResult(txResult, env.client, env.wallet, this.escrowStoreService.escrowOwner(), this.escrowStoreService.destination());
          if (!transactionSucceeded && txResult.mode !== 'simulate') {
               this.submissionErrors.set([txResult.error || 'The escrow transaction did not succeed. See the transaction result for details.']);
          }
          if (currentTab === 'createEscrow' && transactionSucceeded && txResult.mode === 'submit') {
               this.escrowStoreService.setEscrowFinishAfterExpirationDate('');
               this.escrowStoreService.setEscrowCancelAfterExpirationDate('');
               this.escrowStoreService.setEnableFinishAfter(false);
               this.escrowStoreService.setEnableCancelAfter(false);
          }
          this.txUiService.resetCurrentStepToIdle();
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          const refreshVersion = ++this.refreshVersion;
          const address = env.wallet.classicAddress;
          const existingMpts = await this.mptUtilService.getMpts(env.accountObjects, address);
          const allEscrows = await this.escrowUtilService.loadAllEscrows(env.accountObjects);
          if (refreshVersion !== this.refreshVersion || this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;

          this.updateEscrowLists(allEscrows, address);
          this.mptStoreService.setField('existingMpts', existingMpts);
          this.escrowStoreService.setField('existingIOUs', this.trustlineCurrencyService.getExistingIOUs(env.accountObjects, address));
          this.escrowStoreService.setField('allEscrowsRaw', allEscrows);
     }

     private updateEscrowLists(escrows: any[], address: string): void {
          const outgoing = escrows.filter(e => e.Sender === address && !!e.Condition === this.isConditional);
          this.escrowStoreService.setField(
               'existingEscrow',
               outgoing.map(e => ({
                    Account: e.Sender,
                    Destination: e.Destination,
                    Amount: e.Amount,
                    Sequence: e.EscrowSequence,
                    FinishAfter: e.FinishAfter,
                    CancelAfter: e.CancelAfter,
                    Condition: e.Condition,
                    DestinationTag: e.DestinationTag,
                    TxHash: e.TxHash,
               }))
          );
          this.escrowStoreService.setField(
               'expiredOrFulfilledEscrows',
               escrows.filter(e => (this.activeTab === 'cancelEscrow' ? e.Sender === address : e.Destination === address))
          );
     }
     protected override handleCachedAccountObjects(accountObjects: xrpl.AccountObjectsResponse, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.rememberDisplayedAccount(address);
          void this.refreshAccountObject({ accountObjects, wallet: { classicAddress: address } }).catch(error => {
               console.error('Unable to populate cached escrow account objects:', error);
          });
     }

     toggleOptions(enabled: boolean): void {
          this.txUiService.wantsOptions.set(enabled);
     }

     toggleOptionalFieldsHelper(): void {
          this.showOptionalFieldsHelper.update(value => !value);
     }

     toggleDestinationTagHelper(): void {
          this.showEscrowDestTagHelper.update(value => !value);
     }

     private async syncAfterSelection(load = true) {
          if (load) await this.trustlineUtilService.loadTrustlines();
          await this.trustlineCurrencyService.refreshCurrentBalance();
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: EscrowSummaryComponent,
               summaryInputs: {
                    info: this.escrowTransactionViewModelService.infoData(),
                    tab: this.escrowTransactionViewModelService.activeTab(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },

               mainComponent: EscrowRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
                    page: this.isConditional,
               },
               summaryLabel: () => {
                    const count = this.escrowTransactionViewModelService.infoData()?.escrowCount ?? 0;
                    return `${count} ${count === 1 ? 'Escrow' : 'Escrows'}`;
               },
          });
     }

     handleCanCreateEscrowChange(canCreate: boolean) {
          console.log('[Parent] handleCanCreateEscrowChange received:', canCreate);
          this.canCreateEscrowForm.set(canCreate);
     }

     handleSearchQueryChange(query: string) {
          this.escrowTransactionViewModelService.destinationSearchQuery.set(query);
          this.escrowStoreService.setField('escrowIdSearchQuery', query);
     }

     handleDestinationChange(item: SelectItem | null) {
          const addr = item?.id || '';
          this.escrowTransactionViewModelService.selectedDestinationAddress.set(addr);
          this.escrowStoreService.setField('destination', addr);
     }

     populateDefaultDateTime() {
          this.escrowStoreService.setField('escrowCancelAfterExpirationDate', '');
          this.escrowStoreService.setField('escrowFinishAfterExpirationDate', '');
     }

     // In EscrowBaseComponent
     public canPerformAction = computed(() => {
          const idle = this.isIdle();
          const hasWallets = this.hasWallets();
          const tab = this.escrowTransactionViewModelService.activeTab();
          const selectedSequence = this.escrowStoreService.escrowSequenceNumber();
          const isExpired = this.escrowTransactionViewModelService.selectedEscrowIsExpired?.() ?? false;

          console.log('[Parent] canPerformAction:', {
               tab,
               idle,
               hasWallets,
               canCreateEscrowForm: this.canCreateEscrowForm(),
               selectedSequence,
               isExpired,
          });

          if (!idle || !hasWallets) return false;

          switch (tab) {
               case 'createEscrow':
                    return this.canCreateEscrowForm();
               case 'finishEscrow':
               case 'cancelEscrow':
                    return tab === 'finishEscrow' ? !!selectedSequence && !this.escrowTransactionViewModelService.readinessError() && this.credentialOptionsErrors().length === 0 : !!selectedSequence && !this.escrowTransactionViewModelService.readinessError();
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

          const tab = this.escrowTransactionViewModelService.activeTab();
          const hasSelection = !!this.escrowStoreService.escrowSequenceNumber();

          if (!this.canPerformAction()) {
               if (tab === 'createEscrow') {
                    return 'Please fill all required fields';
               }
               if (tab === 'finishEscrow' || tab === 'cancelEscrow') {
                    const readinessError = this.escrowTransactionViewModelService.readinessError();
                    if (readinessError) return readinessError;
                    if (!hasSelection) {
                         return 'Please select an escrow from the dropdown';
                    }
                    if (tab === 'finishEscrow' && this.escrowTransactionViewModelService.selectedEscrowIsExpired?.()) {
                         return 'This escrow has expired';
                    }
               }
               return 'Cannot perform this action';
          }

          return '';
     }

     resetInputFields() {
          this.destinationSearchQuery.set('');
          this.selectedDestinationAddress.set('');
          this.escrowTransactionViewModelService.selectedDestinationAddress.set('');
          this.escrowTransactionViewModelService.destinationSearchQuery.set('');
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.trustlineCurrencyService.selectIssuer('XRP');
          this.mptStoreService.resetMptFields();
          this.escrowStoreService.resetEscrowFields();
     }

     protected clearEscrowFields(): void {
          this.resetInputFields();
          this.xrplTxOptionsStore.reset();
          this.txUiService.wantsOptions.set(false);
          this.txUiService.disableAdditionalFields();
     }
}

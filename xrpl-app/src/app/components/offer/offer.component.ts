import { Component, inject, OnInit, ChangeDetectionStrategy, effect, computed, signal, OnDestroy } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { OverlayModule } from '@angular/cdk/overlay';
import { AppConstants } from '../../core/app.constants';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { WalletManagerService, Wallet } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { SelectItem, SelectSearchDropdownComponent } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { ToastService } from '../../services/utils/toast/toast.service';
import { TrustlineCurrencyService } from '../../services/trustlines/trustline-currency/trustline-currency.service';
import { ActivatedRoute } from '@angular/router';
import { AccountConfiguratorStoreService } from '../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { TabMenuWithInfoComponent } from '../shared/ui-components/tab-with-menu/tab-with-info.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { OfferStoreService } from '../../services/offer/offer-store/offer-store.service';
import { OfferTransactionViewModelService } from '../../services/offer/offer-transaction-view-model/offer-transaction-view-model.service';
import { OfferTransactionOrchestratorService } from '../../services/offer/offer-transaction-orchestrator/offer-transaction-orchestrator.service';
import { OfferUtilsService } from '../../services/offer/offer-utils/offer-utils.service';
import { OFFER_TABS, OFFER_TAB_META } from './constants/offer.ui';
import { OFFER_TAB, OFFER_TX_TYPES } from './constants/offer.constants';
import { OfferActionTypes, OfferTxConfig } from './constants/offer.types';
import { OfferFieldsComponent } from './tab/offer-fields/offer-fields.component';
import { OfferSummaryComponent } from './ui-components/offer-summary/offer-summary.component';
import { OfferRequirementsInfoComponent } from './ui-components/offer-requirements-info/offer-requirements-info.component';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { OfferCurrencyService } from '../../services/offer/offer-currency/offer-currency.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { PermissionedDomainStoreService } from '../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { FieldHelperComponent } from '../shared/field-helper/field-helper.component';
import { DomainIdValidatorService } from '../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { NgIcon } from '@ng-icons/core';
import { FocusBorderDirective } from '../../services/shared/focus-border/focus-border.directive';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';
import { describeOfferSellTransferFee, loadOfferTransferFee, OfferTransferFeeData } from '../../services/offer/offer-transfer-fee/offer-transfer-fee';

@Component({
     selector: 'app-offer',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, ButtonTooltipComponent, OverlayModule, TransactionOptionsComponent, ExecutionTimeDisplayComponent, WarningMessageComponent, TransactionPreviewComponent, OfferFieldsComponent, FieldHelperComponent, SelectSearchDropdownComponent, NgIcon, FocusBorderDirective, ValidationErrorsComponent],
     templateUrl: './offer.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateOfferComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly offerCurrency = inject(OfferCurrencyService);
     public readonly offerStoreService = inject(OfferStoreService);
     public readonly offerTransactionViewModelService = inject(OfferTransactionViewModelService);
     public readonly accountConfiguratorStore = inject(AccountConfiguratorStoreService);
     public readonly offerTransactionOrchestratorService = inject(OfferTransactionOrchestratorService);
     public readonly offerUtilsService = inject(OfferUtilsService);
     public readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     public readonly domainIdValidatorService = inject(DomainIdValidatorService);
     private readonly rightPanelService = inject(RightPanelService);
     public readonly tabs = OFFER_TABS;
     public readonly tabMeta = OFFER_TAB_META;
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     readonly domainIdHelperItems = AppConstants.DOMAIN_ID_HELPER_ITEMS;
     readonly showOptionalFieldsHelper = signal(false);
     readonly showDomainIdHelper = signal(false);
     readonly offerValidationErrors = signal<string[]>([]);
     readonly submissionErrors = signal<string[]>([]);

     private offerRoleAddress(): string {
          return this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.classicAddress || '';
     }

     /** Offers loaded for the selected wallet. getExistingOffers keeps only offers whose Account is this wallet. */
     readonly walletOwnsOffers = computed(() => (this.offerStoreService.existingOffers() || []).some((offer: any) => !offer?.Account || offer.Account === this.offerRoleAddress()));

     readonly roleValidationErrors = computed(() => {
          if (this.offerTransactionViewModelService.activeTab() !== 'cancelOffer') return [] as string[];
          if (!this.offerRoleAddress()) return [] as string[];
          if (this.walletOwnsOffers()) return [] as string[];
          return ['This wallet has no offers to cancel. Only the account that created an offer can cancel it.'];
     });

     readonly offerFormValidationErrors = computed(() => {
          const tab = this.offerTransactionViewModelService.activeTab();
          if (tab === 'createOffer') return this.offerValidationErrors();
          if (tab !== 'cancelOffer') return [] as string[];
          const errors: string[] = [];
          const field = String(this.offerStoreService.offerSequenceField() || '').trim();
          if (field) {
               const parts = field.split(',').map(part => part.trim()).filter(Boolean);
               if (parts.some(part => !/^\d+$/.test(part) || Number(part) <= 0)) {
                    errors.push('Offer Sequence must be a positive whole number.');
               }
          }
          return errors;
     });

     readonly displayedOfferValidationErrors = computed(() => [...new Set([...this.offerFormValidationErrors(), ...this.roleValidationErrors(), ...this.submissionErrors()])]);

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }

     private readonly offerFeeKey = computed(() => {
          if (this.offerTransactionViewModelService.activeTab() !== 'createOffer') return '';
          const currency = this.offerStoreService.weSpendCurrency()?.trim() || '';
          const issuer = this.offerStoreService.weSpendIssuer()?.trim() || '';
          if (!currency || currency === 'XRP' || !issuer) return '';
          let network = '';
          try {
               const net = this.xrplService.getNet?.();
               network = net ? `${net.environment}|${net.net}` : '';
          } catch {
               network = '';
          }
          return JSON.stringify({ currency, issuer, network });
     });
     private readonly offerFeeData = signal<{ key: string; data: OfferTransferFeeData | null; failed: boolean } | null>(null);

     readonly offerTransferFeeWarning = computed(() => {
          const key = this.offerFeeKey();
          const state = this.offerFeeData();
          if (!key || !state || state.key !== key) return '';
          const currency = this.offerStoreService.weSpendCurrency()?.trim() || 'token';
          if (state.failed) return `Unable to check the issuer transfer fee for ${currency}, the asset you sell (Taker Pays side). If the issuer charges a transfer fee, filling this offer can take more ${currency} from your balance than the offer amount.`;
          return describeOfferSellTransferFee(state.data, currency, String(this.offerStoreService.weSpendAmount() || ''));
     });

     private readonly offerFeeEffect = effect(onCleanup => {
          const key = this.offerFeeKey();
          if (!key) {
               this.offerFeeData.set(null);
               return;
          }
          let cancelled = false;
          onCleanup(() => {
               cancelled = true;
          });
          const { currency, issuer } = JSON.parse(key);
          void (async () => {
               try {
                    const client = await this.xrplService.getClient();
                    if (cancelled) return;
                    const data = await loadOfferTransferFee(client, currency, issuer);
                    if (!cancelled) this.offerFeeData.set({ key, data, failed: false });
               } catch {
                    if (!cancelled) this.offerFeeData.set({ key, data: null, failed: true });
               }
          })();
     });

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

     private isInitialized = false;
     readonly activeTabForRequirements = computed(() => this.offerTransactionViewModelService.activeTab());
     readonly summaryExpanded = signal<boolean>(false);
     readonly actionInProgress = signal(false);
     readonly offerFieldsResetTrigger = signal(0);
     readonly offerAmountResetTrigger = signal(0);
     private clearOnlyAmountsAfterTx = false;
     readonly offerDrawerOpen = signal(false);
     private offerReturnFocus: HTMLElement | null = null;
     private offerBodyOverflow: string | null = null;

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);

          this.txUiService.clearAllOptionsAndMessages();

          effect(() => {
               if (!this.txUiService.wantsOptions()) {
                    this.permissionedDomainStoreService.resetDomainFields();
                    this.offerStoreService.setField('domainId', '');
               }
          });
     }

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, OFFER_TAB, tab => this.setTab(tab));
          const routedTab = this.route.snapshot.data['tab'] as string | undefined;
          if (routedTab && Object.values(OFFER_TX_TYPES).includes(routedTab as any)) {
               this.setTab(routedTab).catch(console.error);
          }
          this.transactionDropdownService.loadCustomDestinations();
          this.offerCurrency.refreshKnownIssuers();
          this.setRightPanel();

          // FIXED: Only load if we have wallets
          if (this.hasWallets()) {
               this.onAccountChange(true).catch(console.error);
          }

          this.isInitialized = true;
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          this.isInitialized = false;
          if (typeof document !== 'undefined' && this.offerBodyOverflow !== null) {
               document.body.style.overflow = this.offerBodyOverflow;
          }
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address && this.isInitialized) {
               this.setRightPanel();
          }
     });


     protected override clearStaleAccountData(): void {
          this.offerStoreService.setField('existingOffers', []);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          const wallet = this.walletManagerService.getSelectedWallet();
          if (!wallet) return;

          this.currentWallet.set(wallet);
          this.offerCurrency.setWalletAddress(wallet.classicAddress || wallet.address);
          this.rightPanelService.resetFilters();
          await this.onAccountChange(true);
     }

     async selectWallet(wallet: Wallet): Promise<void> {
          if (wallet?.address === this.currentWallet()?.address) return;

          this.currentWallet.set(wallet);
          this.accountConfiguratorStoreService.resetAll();

          if (this.selectedDestinationAddress() === wallet.address) {
               this.selectedDestinationAddress.set('');
          }

          this.offerCurrency.setWalletAddress(wallet.classicAddress || wallet.address);
          this.trustlineCurrencyService.refreshCurrentBalance();

          await this.offerCurrency.refreshBothBalances(wallet);

          // FIXED: Only set XRP if no currency selected
          const currentSpendCurrency = this.offerCurrency.weSpend.currency();
          if (!currentSpendCurrency || currentSpendCurrency === '') {
               await this.offerCurrency.selectWeSpendCurrency('XRP', wallet);
          }
     }

     async openOfferOperation(tab: string, offer?: any): Promise<void> {
          if (!this.prepareOfferTab(tab)) return;
          this.submissionErrors.set([]);
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          if (offer && tab === 'cancelOffer') {
               this.offerStoreService.setField('offerSequenceField', String(offer.Sequence));
               this.offerStoreService.setField('selectedOffersToCancel', [offer]);
          }
          this.openOfferDrawer();
          if (this.hasWallets()) void this.onAccountChange(false);
     }

     openOfferDrawer(): void {
          if (typeof document !== 'undefined' && !this.offerDrawerOpen()) {
               this.offerReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.offerBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.offerDrawerOpen.set(true);
     }

     closeOfferDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.offerDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.offerBodyOverflow !== null) {
               document.body.style.overflow = this.offerBodyOverflow;
               this.offerBodyOverflow = null;
          }
          const target = this.offerReturnFocus;
          this.offerReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          return this.tabMeta[this.offerTransactionViewModelService.activeTab()]?.title || 'Offer Transaction';
     }

     operationDescription(): string {
          return this.tabMeta[this.offerTransactionViewModelService.activeTab()]?.desc || 'Configure this XRPL DEX transaction.';
     }

     existingOffersNewestFirst = computed(() => [...this.offerStoreService.existingOffers()].sort((a, b) => Number(b.Sequence) - Number(a.Sequence)));

     formatOfferGets(offer: any): string {
          const gets = this.offerTransactionViewModelService.formatAmount(offer.TakerGets);
          return `${gets.value} ${gets.currency}`.trim();
     }

     formatOfferPays(offer: any): string {
          const pays = this.offerTransactionViewModelService.formatAmount(offer.TakerPays);
          return `${pays.value} ${pays.currency}`.trim();
     }

     private prepareOfferTab(tab: string): boolean {
          const allowed = Object.values(OFFER_TX_TYPES) as string[];
          if (!allowed.includes(tab)) return false;

          this.offerTransactionViewModelService.activeTab.set(tab as OfferActionTypes);
          this.txUiService.clearAllOptionsAndMessages();
          return true;
     }

     async setTab(tab: string): Promise<void> {
          if (!this.prepareOfferTab(tab)) return;

          if (this.hasWallets() && this.isInitialized) {
               await this.onAccountChange(false);
          }
     }

     async onAccountChange(forceRefresh = false): Promise<void> {
          const wallet = this.walletManagerService.getSelectedWallet();
          if (!wallet?.classicAddress) {
               console.warn('No wallet selected');
               return;
          }

          this.offerCurrency.setWalletAddress(wallet.classicAddress);
          this.isSummaryLoading.set(true);

          if (!forceRefresh) {
               this.tryPrePopulateFromCache(wallet.classicAddress);
          }

          try {
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();
               this.txUiService.resetCurrentStepToIdle();

               const tab = this.offerTransactionViewModelService.activeTab();
               const env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: tab !== 'getOrderBook',
                    includeAccountObject: tab !== 'getOrderBook',
                    includeFee: tab !== 'getOrderBook',
                    includeLedgerInfo: tab !== 'getOrderBook',
                    includeServerInfo: tab !== 'getOrderBook',
                    forceRefresh,
               });

               if (!env) throw new Error('Unable to get environment.');

               if (env.accountInfo || env.accountObjects) {
                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
               }

               if (env.accountObjects) {
                    this.offerUtilsService.getExistingOffers(env.accountObjects, wallet.classicAddress);
               }

               this.updateSharedObjectsStore(env);

               if (this.offerTransactionViewModelService.activeTab() === 'getOrderBook') {
                    await this.offerUtilsService.fetchOrderBook(env.client, env.wallet);
               }

               if (tab === 'createOffer') {
                    this.offerCurrency.setWalletAddress(wallet.classicAddress);
                    await this.offerCurrency.refreshBothBalances(wallet);

                    const currentSpendCurrency = this.offerCurrency.weSpend.currency();
                    if (!currentSpendCurrency || currentSpendCurrency === '') {
                         await this.offerCurrency.selectWeSpendCurrency('XRP', wallet);
                    }
               }
          } catch (error: any) {
               console.error('Failed to load account:', error);
               this.toastService.error(error.message || 'Failed to load account', AppConstants.TOAST.ERROR);
          } finally {
               this.isSummaryLoading.set(false);
               this.txUiService.resetCurrentStepToIdle();
          }
     }

     async performAction(): Promise<void> {
          if (this.actionInProgress()) return;

          this.actionInProgress.set(true);
          this.submissionErrors.set([]);

          try {
               if (this.roleValidationErrors().length > 0) {
                    this.reportPageError(this.roleValidationErrors()[0]);
                    return;
               }
               const currentTab = this.offerTransactionViewModelService.activeTab();

               const wallet = this.currentWallet();

               // Validate selected wallet
               if (!wallet) {
                    this.reportPageError('No wallet selected');
                    return;
               }

               // Order book is a read-only operation.
               // Keep toast notifications for lookup failures.
               if (currentTab === 'getOrderBook') {
                    try {
                         const env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                              includeAccountInfo: false,
                              includeAccountObject: false,
                         });

                         if (env?.client) {
                              await this.offerUtilsService.fetchOrderBook(env.client, env.wallet);
                         }
                    } catch (err: any) {
                         this.reportPageError(err.message || 'Failed to fetch order book');
                    }

                    return;
               }

               // Prepare transaction environment
               let env: any = null;

               try {
                    env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                         includeAccountInfo: true,
                         includeAccountObject: true,
                         includeFee: true,
                         includeLedgerInfo: true,
                         includeServerInfo: true,
                    });

                    if (!env) {
                         throw new Error('Unable to get transaction environment.');
                    }
               } catch (err: any) {
                    console.error('prepareTxEnvironment failed:', err);

                    this.reportPageError(err.message || 'Failed to prepare transaction environment');

                    return;
               }

               // Collect transaction state
               const offerState = {
                    ...this.offerStoreService.getAll(),
                    domainId: this.permissionedDomainStoreService.domainId(),
               };

               const accountState = this.accountConfiguratorStoreService.getAll();

               const txOptionsState = this.xrplTxOptionsStore.getAll();

               const config: OfferTxConfig = {
                    offer: offerState,
                    account: accountState,
                    txOptions: txOptionsState,
                    wallet,
                    preFetchedEnv: env,
               };

               let txResult: {
                    success: boolean;
                    hash?: string;
                    error?: string;
               } | null = null;

               // Execute transaction
               try {
                    txResult = await this.offerTransactionOrchestratorService.executeOfferTx(currentTab, config);
               } catch (error: any) {
                    console.error(`[${currentTab}] execution failed:`, error);

                    const errorMessage = error.message || 'Unexpected error when submitting transaction.';
                    this.reportPageError(errorMessage);

                    return;
               }

               // Handle missing transaction result
               if (!txResult) {
                    this.reportPageError('Unexpected error when submitting transaction.');

                    return;
               }

               // Handle unsuccessful transaction
               if (!txResult.success) {
                    this.reportPageError(txResult.error || 'Offer action failed.');

                    return;
               }

               // Successful transaction
               this.clearOnlyAmountsAfterTx = true;

               try {
                    await this.handleTxResult(txResult, env.client, env.wallet, null, null, '');
               } finally {
                    this.clearOnlyAmountsAfterTx = false;
               }

               // Refresh balances
               this.trustlineCurrencyService.refreshCurrentBalance();

               await this.offerCurrency.refreshBothBalances(wallet);

               // Refresh canceled offers
               if (currentTab === 'cancelOffer') {
                    const refreshedObjects = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                         includeAccountInfo: false,
                         includeAccountObject: true,
                         forceRefresh: true,
                    });

                    if (refreshedObjects?.accountObjects) {
                         this.offerUtilsService.getExistingOffers(refreshedObjects.accountObjects, wallet.classicAddress);

                         this.offerStoreService.setField('selectedOffersToCancel', []);

                         this.offerStoreService.setField('offerSequenceField', '');
                    }
               }

               this.txUiService.resetCurrentStepToIdle();
          } finally {
               this.actionInProgress.set(false);
          }
     }

     // async performAction(): Promise<void> {
     //      if (this.actionInProgress()) return;
     //      this.actionInProgress.set(true);
     //      try {
     //      const currentTab = this.offerTransactionViewModelService.activeTab();
     //      const wallet = this.currentWallet();

     //      if (!wallet) {
     //           this.toastService.error('No wallet selected', AppConstants.TOAST.ERROR);
     //           return;
     //      }

     //      if (currentTab === 'getOrderBook') {
     //           try {
     //                const env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
     //                     includeAccountInfo: false,
     //                     includeAccountObject: false,
     //                });
     //                if (env?.client) {
     //                     await this.offerUtilsService.fetchOrderBook(env.client, env.wallet);
     //                }
     //           } catch (err: any) {
     //                this.toastService.error(err.message || 'Failed to fetch order book', AppConstants.TOAST.ERROR);
     //           }
     //           return;
     //      }

     //      let env: any = null;
     //      try {
     //           env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
     //                includeAccountInfo: true,
     //                includeAccountObject: true,
     //                includeFee: true,
     //                includeLedgerInfo: true,
     //                includeServerInfo: true,
     //           });
     //           if (!env) throw new Error('Unable to get environment.');
     //      } catch (err: any) {
     //           console.error('prepareTxEnvironment failed:', err);
     //           this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
     //           return;
     //      }

     //      const offerState = {
     //           ...this.offerStoreService.getAll(),
     //           domainId: this.permissionedDomainStoreService.domainId(),
     //      };
     //      const accountState = this.accountConfiguratorStoreService.getAll();
     //      const txOptionsState = this.xrplTxOptionsStore.getAll();

     //      const config: OfferTxConfig = {
     //           offer: offerState,
     //           account: accountState,
     //           txOptions: txOptionsState,
     //           wallet,
     //           preFetchedEnv: env,
     //      };

     //      let txResult: { success: boolean; hash?: string; error?: string } | null = null;

     //      try {
     //           txResult = await this.offerTransactionOrchestratorService.executeOfferTx(currentTab, config);
     //      } catch (error: any) {
     //           console.error(`[${currentTab}] execution failed:`, error);
     //           this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
     //           return;
     //      }

     //      if (!txResult) {
     //           this.toastService.error('Unexpected error when submitting transaction.', AppConstants.TOAST.ERROR);
     //           return;
     //      }

     //      if (txResult.success) {
     //           this.clearOnlyAmountsAfterTx = true;
     //           try {
     //                await this.handleTxResult(txResult, env.client, env.wallet, null, null, '');
     //           } finally {
     //                this.clearOnlyAmountsAfterTx = false;
     //           }
     //           this.trustlineCurrencyService.refreshCurrentBalance();
     //           await this.offerCurrency.refreshBothBalances(wallet);
     //           if (currentTab === 'cancelOffer') {
     //                const refreshedObjects = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
     //                     includeAccountInfo: false,
     //                     includeAccountObject: true,
     //                     forceRefresh: true,
     //                });
     //                if (refreshedObjects?.accountObjects) {
     //                     this.offerUtilsService.getExistingOffers(refreshedObjects.accountObjects, wallet.classicAddress);
     //                     this.offerStoreService.setField('selectedOffersToCancel', []);
     //                     this.offerStoreService.setField('offerSequenceField', '');
     //                }
     //           }
     //      } else {
     //           this.toastService.error(txResult.error || 'Offer action failed.', AppConstants.TOAST.ERROR);
     //      }

     //      this.txUiService.resetCurrentStepToIdle();
     //      } finally {
     //           this.actionInProgress.set(false);
     //      }
     // }

     protected override handleCachedAccountObjects(accountObjects: any, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.rememberDisplayedAccount(address);
          if (accountObjects) this.offerUtilsService.getExistingOffers(accountObjects, address);
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          if (env?.accountObjects) {
               const wallet = env.wallet ?? this.walletManagerService.getSelectedWallet();
               this.offerUtilsService.getExistingOffers(env.accountObjects, wallet.classicAddress);
          }
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: OfferSummaryComponent,
               summaryInputs: {
                    info: this.offerTransactionViewModelService.infoData(),
                    tab: this.offerTransactionViewModelService.activeTab(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },

               mainComponent: OfferRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
               },
               summaryLabel: () => {
                    const count = this.offerTransactionViewModelService.infoData()?.offerCount ?? 0;
                    return `${count} ${count === 1 ? 'Offer' : 'Offers'}`;
               },
          });
     }

     async onWeWantCurrencySelected(item: SelectItem | null): Promise<void> {
          if (!item) {
               this.offerStoreService.setField('weWantCurrency', '');
               this.offerStoreService.setField('weWantIssuer', '');
               this.offerTransactionViewModelService.weWantCurrency.set('');
               this.offerTransactionViewModelService.weWantIssuer.set('');
               this.offerCurrency.weWant.currency.set('');
               this.offerCurrency.weWant.issuer.set('');
               this.offerCurrency.weWant.issuers.set([]);
               this.offerCurrency.weWant.balance.set('0');
               this.offerStoreService.setField('orderBookStats', null);
               this.offerStoreService.setField('orderBookPair', '');
               return;
          }
          const currency = item.id;
          const wallet = this.currentWallet();

          if (!wallet) return;

          await this.offerCurrency.selectWeWantCurrency(currency, wallet);
          this.offerStoreService.setField('weWantCurrency', currency);
          if (currency === 'XRP') {
               this.offerStoreService.setField('weWantIssuer', '');
               this.offerTransactionViewModelService.weWantIssuer.set('');
          } else {
               this.offerStoreService.setField('weWantIssuer', this.offerCurrency.weWant.issuer());
          }
          await this.recalculateCreateOfferQuote('want');
          await this.refreshOrderBookAfterPairChange();
     }

     async onWeWantIssuerSelected(item: SelectItem | null): Promise<void> {
          if (!item) {
               this.offerStoreService.setField('weWantIssuer', '');
               this.offerTransactionViewModelService.weWantIssuer.set('');
               this.offerCurrency.weWant.issuer.set('');
               this.offerCurrency.weWant.balance.set('0');
               await this.refreshOrderBookAfterPairChange();
               return;
          }
          const issuer = item.id;
          const wallet = this.currentWallet();

          if (!wallet) return;

          await this.offerCurrency.selectWeWantIssuer(issuer, wallet);
          this.offerStoreService.setField('weWantIssuer', issuer);
          await this.recalculateCreateOfferQuote('want');
          await this.refreshOrderBookAfterPairChange();
     }

     async onWeSpendCurrencySelected(item: SelectItem | null): Promise<void> {
          if (!item) {
               this.offerStoreService.setField('weSpendCurrency', '');
               this.offerStoreService.setField('weSpendIssuer', '');
               this.offerTransactionViewModelService.weSpendCurrency.set('');
               this.offerTransactionViewModelService.weSpendIssuer.set('');
               this.offerCurrency.weSpend.currency.set('');
               this.offerCurrency.weSpend.issuer.set('');
               this.offerCurrency.weSpend.issuers.set([]);
               this.offerCurrency.weSpend.balance.set('0');
               this.offerStoreService.setField('orderBookStats', null);
               this.offerStoreService.setField('orderBookPair', '');
               return;
          }
          const currency = item.id;
          const wallet = this.currentWallet();

          if (!wallet) return;

          await this.offerCurrency.selectWeSpendCurrency(currency, wallet);
          this.offerStoreService.setField('weSpendCurrency', currency);
          if (currency === 'XRP') {
               this.offerStoreService.setField('weSpendIssuer', '');
               this.offerTransactionViewModelService.weSpendIssuer.set('');
          } else {
               this.offerStoreService.setField('weSpendIssuer', this.offerCurrency.weSpend.issuer());
          }
          await this.recalculateCreateOfferQuote('spend');
          await this.refreshOrderBookAfterPairChange();
     }

     async onWeSpendIssuerSelected(item: SelectItem | null): Promise<void> {
          if (!item) {
               this.offerStoreService.setField('weSpendIssuer', '');
               this.offerTransactionViewModelService.weSpendIssuer.set('');
               this.offerCurrency.weSpend.issuer.set('');
               this.offerCurrency.weSpend.balance.set('0');
               await this.refreshOrderBookAfterPairChange();
               return;
          }
          const issuer = item.id;
          const wallet = this.currentWallet();

          if (!wallet) return;

          await this.offerCurrency.selectWeSpendIssuer(issuer, wallet);
          this.offerStoreService.setField('weSpendIssuer', issuer);
          await this.recalculateCreateOfferQuote('spend');
          await this.refreshOrderBookAfterPairChange();
     }

     private async refreshOrderBookAfterPairChange(): Promise<void> {
          if (this.offerTransactionViewModelService.activeTab() !== 'getOrderBook') return;

          const wantCurrency = this.offerStoreService.weWantCurrency();
          const spendCurrency = this.offerStoreService.weSpendCurrency();
          const wantIssuer = this.offerStoreService.weWantIssuer();
          const spendIssuer = this.offerStoreService.weSpendIssuer();
          const wantIsXrp = wantCurrency === AppConstants.XRP_CURRENCY;
          const spendIsXrp = spendCurrency === AppConstants.XRP_CURRENCY;
          const sameAsset = wantCurrency.toUpperCase() === spendCurrency.toUpperCase() && (wantIsXrp || wantIssuer.toLowerCase() === spendIssuer.toLowerCase());

          if (!wantCurrency || !spendCurrency || (!wantIsXrp && !wantIssuer) || (!spendIsXrp && !spendIssuer) || sameAsset) {
               this.offerStoreService.setField('orderBookStats', null);
               this.offerStoreService.setField('orderBookPair', '');
               return;
          }

          const wallet = this.currentWallet();
          if (!wallet) return;

          try {
               const env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: false,
                    includeAccountObject: false,
               });
               if (!env?.client) throw new Error('Unable to prepare order book request.');
               await this.offerUtilsService.fetchOrderBook(env.client, env.wallet);
          } catch (err: any) {
               console.error('Failed to refresh order book after asset change:', err);
               this.toastService.error(err.message || 'Failed to refresh order book', AppConstants.TOAST.ERROR);
          }
     }

     private async recalculateCreateOfferQuote(changedSide: 'want' | 'spend'): Promise<void> {
          if (this.offerTransactionViewModelService.activeTab() !== 'createOffer') return;
          this.offerStoreService.setField('isQuoteStale', true);
          this.offerStoreService.setField('isQuoteLoading', true);
          try {
               if (changedSide === 'want' && Number.parseFloat(this.offerStoreService.weSpendAmount()) > 0) {
                    await this.offerUtilsService.updateTokenBalanceAndExchange();
               } else if (changedSide === 'spend' && Number.parseFloat(this.offerStoreService.weWantAmount()) > 0) {
                    await this.offerUtilsService.updateTokenBalanceAndExchangeReverse();
               }
          } finally {
               this.offerStoreService.setField('isQuoteLoading', false);
               this.offerStoreService.setField('isQuoteStale', false);
          }
     }

     handleWeWantAmountChange(): void {
          this.offerUtilsService.onWeWantAmountChange();
     }

     handleWeSpendAmountChange(): void {
          this.offerUtilsService.onWeSpendAmountChange();
     }

     async invertOrder(): Promise<void> {
          this.offerUtilsService.setIsUpdatingExchange(true);
          await this.offerUtilsService.invertOrder();
          const wallet = this.currentWallet();

          if (!wallet) {
               this.toastService.error('No wallet selected', AppConstants.TOAST.ERROR);
               this.offerUtilsService.setIsUpdatingExchange(false);
               return;
          }

          this.offerTransactionViewModelService.weWantCurrency.set(this.offerStoreService.weWantCurrency());
          this.offerTransactionViewModelService.weSpendCurrency.set(this.offerStoreService.weSpendCurrency());
          this.offerTransactionViewModelService.weWantIssuer.set(this.offerStoreService.weWantIssuer());
          this.offerTransactionViewModelService.weSpendIssuer.set(this.offerStoreService.weSpendIssuer());
          if (this.offerStoreService.weWantCurrency() === 'XRP') {
               this.offerStoreService.setField('weWantIssuer', '');
               this.offerTransactionViewModelService.weWantIssuer.set('');
               this.offerCurrency.weWant.issuer.set('');
          }
          if (this.offerStoreService.weSpendCurrency() === 'XRP') {
               this.offerStoreService.setField('weSpendIssuer', '');
               this.offerTransactionViewModelService.weSpendIssuer.set('');
               this.offerCurrency.weSpend.issuer.set('');
          }
          this.offerTransactionViewModelService.weWantIssuersTrigger.update(n => n + 1);
          this.offerTransactionViewModelService.weSpendIssuersTrigger.update(n => n + 1);
          await this.offerCurrency.refreshBothBalances(wallet);
          this.offerUtilsService.setIsUpdatingExchange(false);

          // Refresh order book if needed
          if (this.offerTransactionViewModelService.activeTab() === 'getOrderBook') {
               let env: any = null;
               try {
                    env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {});
                    if (!env) throw new Error('Unable to get environment.');
                    await this.offerUtilsService.fetchOrderBook(env.client, env.wallet);
               } catch (err: any) {
                    console.error('prepareTxEnvironment failed:', err);
                    this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
               }
          }
     }

     override toggleInfoPanel(): void {
          this.infoPanelExpanded.update(v => !v);
     }

     public canPerformAction = computed(() => {
          if (this.actionInProgress()) return false;
          if (this.roleValidationErrors().length > 0) return false;
          const idle = this.isIdle();
          if (!idle || !this.hasWallets()) return false;

          const tab = this.offerTransactionViewModelService.activeTab();

          switch (tab) {
               case 'createOffer': {
                    const canCreateOffer = this.offerUtilsService.canCreateOffer?.() ?? false;
                    const isHybrid = this.offerStoreService.isHybrid();
                    const domainId = this.permissionedDomainStoreService.domainId()?.trim() ?? '';
                    const hasValidHybridDomain = !isHybrid || (domainId.length > 0 && this.domainIdValidatorService.isDomainIdValid());
                    return canCreateOffer && hasValidHybridDomain;
               }
               case 'cancelOffer':
                    return this.offerUtilsService.canCancelOffer?.() ?? false;
               case 'getOrderBook':
                    return true;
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

          const tab = this.offerTransactionViewModelService.activeTab();

          if (!this.canPerformAction()) {
               if (tab === 'createOffer') {
                    if (this.offerStoreService.isHybrid() && !this.permissionedDomainStoreService.domainId()?.trim()) {
                         return 'Select a Permissioned Domain for this Hybrid offer';
                    }
                    return 'Please fill both sides (Taker Gets + Taker Pays)';
               }
               if (tab === 'cancelOffer') {
                    return 'Please select at least one offer to cancel';
               }
               return 'Cannot perform this action';
          }

          return '';
     }

     toggleOptionalFieldsHelper(): void {
          this.showOptionalFieldsHelper.update(value => !value);
     }

     toggleDomainIdHelper(): void {
          this.showDomainIdHelper.update(value => !value);
     }

     toggleOptions(enabled: boolean): void {
          this.txUiService.wantsOptions.set(enabled);
     }

     onPermissionedDomainSelected(item: SelectItem | null): void {
          const domainId = item?.id ?? '';
          this.permissionedDomainStoreService.setField('domainId', domainId);
          this.offerStoreService.setField('domainId', domainId);
     }

     protected clearInputFields(): void {
          if (this.clearOnlyAmountsAfterTx) {
               this.offerUtilsService.resetAmountsAfterSuccess();
               this.offerAmountResetTrigger.update(value => value + 1);
               return;
          }
          this.offerUtilsService.clearInputFields();
          this.offerCurrency.reset();
          this.offerTransactionViewModelService.weWantCurrency.set('');
          this.offerTransactionViewModelService.weWantIssuer.set('');
          this.offerTransactionViewModelService.weSpendCurrency.set('XRP');
          this.offerTransactionViewModelService.weSpendIssuer.set('');
          this.permissionedDomainStoreService.resetDomainFields();
          this.selectedDestinationAddress.set('');
          this.destinationSearchQuery.set('');
          this.txUiService.disableAdditionalFields();
          this.offerFieldsResetTrigger.update(value => value + 1);
     }
}

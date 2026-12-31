import { Component, inject, OnInit, ChangeDetectionStrategy, effect, computed, signal, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { OverlayModule } from '@angular/cdk/overlay';
import { A11yModule } from '@angular/cdk/a11y';
import { AppConstants } from '../../core/app.constants';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { WalletManagerService, Wallet } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { SelectItem } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { ToastService } from '../../services/utils/toast/toast.service';
import { TrustlineCurrencyService } from '../../services/trustlines/trustline-currency/trustline-currency.service';
import { ActivatedRoute } from '@angular/router';
import { AccountConfiguratorStoreService } from '../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { AmmRequirementsInfoComponent } from './ui-components/amm-requirements-info/amm-requirements-info.component';
import { AmmStoreService } from '../../services/amm/amm-store/amm-store.service';
import { AmmTransactionViewModelService } from '../../services/amm/amm-transaction-view-model/amm-transaction-view-model.service';
import { AMM_TAB_META, AMM_TABS } from './constants/amm.ui';
import { AMM_TX_TYPES } from './constants/amm.constants';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { AmmActionTypes, AmmTxConfig } from './constants/amm.types';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { TrustlineStoreService } from '../../services/trustlines/trustline-store/trustline-store.service';
import { TrustlineUtilService } from '../../services/trustlines/trustline-utils/trustline-util.service';
import { AmmUtilsService } from '../../services/amm/amm-utils/amm-utils.service';
import { AmmTransactionOrchestratorService } from '../../services/amm/amm-transaction-orchestrator/amm-transaction-orchestrator.service';
import { AmmFieldsComponent } from './tab/amm-fields/amm-fields.component';
import { AmmSummaryComponent } from './ui-components/amm-summary/amm-summary.component';
import { AmmTransactionBuilderService } from '../../services/amm/amm-transaction-builder/amm-transaction-builder.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { OfferCurrencyService } from '../../services/offer/offer-currency/offer-currency.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';
import * as xrpl from 'xrpl';

@Component({
     selector: 'app-amm',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, OverlayModule, TransactionOptionsComponent, ExecutionTimeDisplayComponent, WarningMessageComponent, TransactionPreviewComponent, AmmFieldsComponent, ButtonTooltipComponent, ValidationErrorsComponent],
     templateUrl: './amm.workspace.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateAmmComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly trustlineStoreService = inject(TrustlineStoreService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly offerCurrency = inject(OfferCurrencyService);
     public readonly ammStoreService = inject(AmmStoreService);
     public readonly ammTransactionViewModelService = inject(AmmTransactionViewModelService);
     public readonly accountConfiguratorStore = inject(AccountConfiguratorStoreService);
     public readonly ammTransactionOrchestratorService = inject(AmmTransactionOrchestratorService);
     public readonly ammTransactionBuilderService = inject(AmmTransactionBuilderService);
     public readonly ammUtilsService = inject(AmmUtilsService);
     private readonly rightPanelService = inject(RightPanelService);
     public readonly tabs = AMM_TABS;
     public readonly tabMeta = AMM_TAB_META;
     private refreshDebouncer: any;
     private ammRefreshRequest = 0;
     readonly ammFieldsResetTrigger = signal(0);
     readonly ammValidationErrors = signal<string[]>([]);
     readonly submissionErrors = signal<string[]>([]);

     private ammRoleAddress(): string {
          return this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.classicAddress || '';
     }

     private classicAccount(address: string): string {
          const value = String(address || '').trim();
          if (/^[TX]/.test(value)) {
               try {
                    return xrpl.xAddressToClassicAddress(value).classicAddress;
               } catch {
                    return value;
               }
          }
          return value;
     }

     /** True when the loaded pool data belongs to the selected wallet and the selected asset pair. */
     readonly ammPoolDataIsCurrent = computed(() => {
          const address = this.ammRoleAddress();
          const store = this.ammStoreService;
          return !!address && !!store.ammAccount() && store.ammInfoWalletAddress() === address;
     });

     readonly walletIsPoolLiquidityProvider = computed(() => this.ammPoolDataIsCurrent() && this.ammStoreService.isLiquidityProvider() === true && Number(this.ammStoreService.lpTokenBalance() || '0') > 0);

     readonly walletIsPoolAssetIssuer = computed(() => {
          const address = this.ammRoleAddress();
          const issuer = this.ammStoreService.weWantIssuer()?.trim() || '';
          return !!address && !!issuer && this.classicAccount(issuer) === address;
     });

     /** Withdraw, Vote, and Bid stay available until pool data for this wallet shows it holds no LP tokens. */
     readonly showLpOnlyAmmActions = computed(() => !this.ammPoolDataIsCurrent() || this.walletIsPoolLiquidityProvider());

     readonly showAmmClawbackAction = computed(() => {
          const issuer = this.ammStoreService.weWantIssuer()?.trim() || '';
          if (!issuer || !this.ammStoreService.weWantCurrency() || this.ammStoreService.weWantCurrency() === 'XRP') return true;
          return this.walletIsPoolAssetIssuer();
     });

     readonly ammCardRoleNote = computed(() => {
          if (!this.ammPoolDataIsCurrent()) return '';
          if (this.walletIsPoolLiquidityProvider()) return '';
          return 'This wallet does not hold LP tokens in this pool. Withdraw, Vote, and Bid are only available to liquidity providers. Deposit and Swap are available to any wallet.';
     });

     readonly roleValidationErrors = computed(() => {
          const address = this.ammRoleAddress();
          if (!address) return [] as string[];
          const tab = this.ammTransactionViewModelService.activeTab();
          const effectiveTab = tab === 'depositToAMM' && this.ammStoreService.ammAction() === 'withdraw' ? 'withdrawalFromAMM' : tab;
          const errors: string[] = [];
          if ((effectiveTab === 'withdrawalFromAMM' || effectiveTab === 'voteAMM' || effectiveTab === 'bidAMM') && this.ammPoolDataIsCurrent() && !this.walletIsPoolLiquidityProvider()) {
               const action = effectiveTab === 'withdrawalFromAMM' ? 'withdraw from' : effectiveTab === 'voteAMM' ? 'vote on' : 'bid for the auction slot of';
               errors.push(`Only a liquidity provider can ${action} this AMM pool. This wallet does not hold LP tokens in the selected pool.`);
          }
          if (effectiveTab === 'clawbackFromAMM') {
               const issuer = this.ammStoreService.weWantIssuer()?.trim() || '';
               if (issuer && !this.walletIsPoolAssetIssuer()) {
                    errors.push('Only the issuer of Asset 1 can claw back tokens from this AMM pool. Select the issuer wallet.');
               }
          }
          if (effectiveTab === 'deleteAMM' && this.ammPoolDataIsCurrent()) {
               const total = this.ammStoreService.lpTokenTotal();
               if (total !== '' && total !== null && total !== undefined && Number(total) > 0) {
                    errors.push('This AMM pool still has LP tokens outstanding. An AMM can only be deleted after all liquidity has been withdrawn.');
               }
          }
          return errors;
     });

     readonly displayedAmmValidationErrors = computed(() => [...new Set([...this.ammValidationErrors(), ...this.roleValidationErrors(), ...this.submissionErrors()])]);

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();

          // ===== Pool 1 (weWant) =====
          effect(() => {
               const currency = this.offerCurrency.weWant.currency();
               this.ammTransactionViewModelService.pool1Currency.set(currency);
               this.ammStoreService.setField('weWantCurrency', currency);
          });

          effect(() => {
               const issuer = this.offerCurrency.weWant.issuer();
               this.ammTransactionViewModelService.pool1Issuer.set(issuer);
               this.ammStoreService.setField('weWantIssuer', issuer);
          });

          effect(() => {
               const issuers = this.offerCurrency.weWant.issuers();

               this.ammTransactionViewModelService.pool1IssuersTrigger.update(n => n + 1);

               if (issuers.length > 0 && !this.offerCurrency.weWant.issuer()) {
                    this.offerCurrency.selectWeWantIssuer(issuers[0].address, this.currentWallet());
               }
          });

          // ===== Pool 2 (weSpend) =====
          effect(() => {
               const currency = this.offerCurrency.weSpend.currency();
               this.ammTransactionViewModelService.pool2Currency.set(currency);
               this.ammStoreService.setField('weSpendCurrency', currency);
          });

          effect(() => {
               const issuer = this.offerCurrency.weSpend.issuer();
               this.ammTransactionViewModelService.pool2Issuer.set(issuer);
               this.ammStoreService.setField('weSpendIssuer', issuer);
          });

          effect(() => {
               const issuers = this.offerCurrency.weSpend.issuers();

               this.ammTransactionViewModelService.pool2IssuersTrigger.update(n => n + 1);

               if (issuers.length > 0 && !this.offerCurrency.weSpend.issuer()) {
                    this.offerCurrency.selectWeSpendIssuer(issuers[0].address, this.currentWallet());
               }
          });

          effect(() => {
               const currency1 = this.offerCurrency.weWant.currency();
               const issuer1 = this.offerCurrency.weWant.issuer();
               const currency2 = this.offerCurrency.weSpend.currency();

               // Only refresh if we have both assets selected
               if (currency1 && issuer1 && currency2) {
                    this.refreshAmmData();
               }
          });
     }

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, AMM_TX_TYPES as any, tab => this.setTab(tab));

          this.transactionDropdownService.loadCustomDestinations();
          this.setRightPanel();

          this.trustlineCurrencyService.load();
          this.trustlineCurrencyService.preferXrpAsDefault.set(true);
          this.trustlineCurrencyService.addXrpInCurrencyDropdown.set(true);
          this.offerCurrency.refreshKnownIssuers();

          // Default pool 2
          this.offerCurrency.selectWeSpendCurrency('XRP', this.currentWallet());
          this.offerCurrency.selectWeSpendIssuer('', this.currentWallet());
     }

     ngOnDestroy(): void {
          clearTimeout(this.refreshDebouncer);
          ++this.ammRefreshRequest;
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.ammBodyOverflow !== null) document.body.style.overflow = this.ammBodyOverflow;
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });

     activeTabForRequirements = computed(() => this.ammTransactionViewModelService.activeTab());
     readonly ammDrawerOpen = signal(false);
     private ammReturnFocus: HTMLElement | null = null;
     private ammBodyOverflow: string | null = null;

     public async openAmmOperation(tab: string): Promise<void> {
          if (!this.prepareAmmTab(tab)) return;
          this.submissionErrors.set([]);
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          this.openAmmDrawer();
          if (this.hasWallets()) void this.onAccountChange(false);
     }

     public openAmmDrawer(): void {
          if (typeof document !== 'undefined' && !this.ammDrawerOpen()) {
               this.ammReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.ammBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.ammDrawerOpen.set(true);
     }

     public closeAmmDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.ammDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.ammBodyOverflow !== null) {
               document.body.style.overflow = this.ammBodyOverflow;
               this.ammBodyOverflow = null;
          }
          const target = this.ammReturnFocus;
          this.ammReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          if (this.ammTransactionViewModelService.activeTab() === 'depositToAMM') {
               return this.ammStoreService.ammAction() === 'withdraw' ? 'Withdraw AMM Assets' : 'Deposit AMM Assets';
          }
          return this.tabMeta[this.ammTransactionViewModelService.activeTab()]?.title || 'AMM Transaction';
     }

     operationDescription(): string {
          if (this.ammTransactionViewModelService.activeTab() === 'depositToAMM') {
               return this.ammStoreService.ammAction() === 'withdraw' ? 'Withdraw assets or LP tokens from an AMM pool.' : 'Supply assets to an AMM pool.';
          }
          return this.tabMeta[this.ammTransactionViewModelService.activeTab()]?.desc || 'Configure this AMM transaction.';
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: AmmSummaryComponent,
               summaryInputs: {
                    // info: this.ammTransactionViewModelService.infoData(),
                    tab: this.ammTransactionViewModelService.activeTab(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },

               mainComponent: AmmRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
               },
               summaryLabel: () => {
                    const count = this.ammStoreService.ammPoolCount();
                    return `${count} ${count === 1 ? 'AMM Pool' : 'AMM Pools'}`;
               },
          });
     }


     protected override clearStaleAccountData(): void {
          this.ammStoreService.setField('ammResponse', null);
          this.ammStoreService.setField('ammParticipation', null);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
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

          // Only set XRP if no currency selected
          const currentSpendCurrency = this.offerCurrency.weSpend.currency();
          if (!currentSpendCurrency || currentSpendCurrency === '') {
               await this.offerCurrency.selectWeSpendCurrency('XRP', wallet);
          }
     }

     private prepareAmmTab(tab: string): boolean {
          const allowed = Object.values(AMM_TX_TYPES) as string[];
          if (!allowed.includes(tab)) return false;
          this.transactionDropdownService.resetDestinationInputs(this.destinationSearchQuery, this.selectedDestinationAddress);
          if (tab === 'withdrawalFromAMM') {
               this.ammStoreService.setField('ammAction', 'withdraw');
               this.ammTransactionViewModelService.activeTab.set('depositToAMM');
          } else {
               if (tab === 'depositToAMM') {
                    this.ammStoreService.setField('ammAction', 'deposit');
               }
               this.ammTransactionViewModelService.activeTab.set(tab as AmmActionTypes);
          }
          this.clearInputFields(true);
          this.txUiService.clearAllOptionsAndMessages();
          return true;
     }

     async setTab(tab: string): Promise<boolean> {
          if (!this.prepareAmmTab(tab)) return false;
          if (this.hasWallets()) await this.onAccountChange(false);
          // Account refreshes and delayed dropdown blur events can otherwise
          // reintroduce destination state from the previous tab.
          this.transactionDropdownService.resetDestinationInputs(this.destinationSearchQuery, this.selectedDestinationAddress);
          return true;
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

               if (!this.walletManagerService.ensureWalletSelected()) return;
               const wallet = this.walletManagerService.getSelectedWallet();

               let env: any = null;
               if (this.ammStoreService.weWantCurrency() && this.ammStoreService.weSpendCurrency()) {
                    const asset = this.ammTransactionBuilderService.toXRPLCurrency(this.utilsService.encodeIfNeeded(this.ammStoreService.weWantCurrency()), this.ammStoreService.weWantIssuer());
                    const asset2 = this.ammTransactionBuilderService.toXRPLCurrency(this.utilsService.encodeIfNeeded(this.ammStoreService.weSpendCurrency()), this.ammStoreService.weSpendIssuer());

                    env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet!, {
                         includeAccountInfo: true,
                         includeAccountObject: true,
                         includeAmmResponse: true,
                         includeParticipation: true,
                         forceRefresh: forceRefresh,
                         asset,
                         asset2,
                    });
                    if (!env) throw new Error('Unable to get environment.');

                    const amm = env?.ammResponse?.result?.amm;
                    if (env?.ammResponse?.result?.amm) {
                         this.ammStoreService.setField('ammResponse', amm);
                    }
                    if (env?.ammResponse?.result?.participation) {
                         this.ammStoreService.setField('ammParticipation', env.ammResponse.result.participation);
                    }
                    this.updateSharedObjectsStore(env);
                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
                    await this.refreshAmmData();
                    this.ammUtilsService.clearInputFields();
               }
          } catch (error: any) {
               console.error('Failed to load account:', error);
               this.toastService.error(error.message || 'Failed to load account', AppConstants.TOAST.ERROR);
          } finally {
               this.isSummaryLoading.set(false);
               this.txUiService.resetCurrentStepToIdle();
          }
     }

     readonly canPerformAction = computed(() => {
          if (!this.connectionGuard.isConnectionReady() || !this.isIdle() || !this.hasWallets()) return false;
          if (this.roleValidationErrors().length > 0) return false;

          const tab = this.ammTransactionViewModelService.activeTab();
          const store = this.ammStoreService;
          const wantCurrency = store.weWantCurrency()?.trim();
          const spendCurrency = store.weSpendCurrency()?.trim();
          const wantIssuer = store.weWantIssuer()?.trim();
          const spendIssuer = store.weSpendIssuer()?.trim();

          if (!wantCurrency || !spendCurrency) return false;
          if (wantCurrency !== 'XRP' && !xrpl.isValidAddress(wantIssuer)) return false;
          if (spendCurrency !== 'XRP' && !xrpl.isValidAddress(spendIssuer)) return false;
          const isPositiveAmount = (value: string): boolean => {
               const trimmed = value?.trim() ?? '';
               return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed) && Number(trimmed) > 0;
          };
          const isTradingFeeValid = (value: string): boolean => {
               const trimmed = value?.trim() ?? '';
               return trimmed.length > 0 && /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed) && Number(trimmed) >= 0 && Number(trimmed) <= 1;
          };

          switch (tab) {
               case 'createAMM':
                    return isPositiveAmount(store.weWantAmount()) && isPositiveAmount(store.weSpendAmount()) && isTradingFeeValid(store.tradingFeeField());
               case 'depositToAMM':
                    if (store.ammAction() === 'withdraw') {
                         return isPositiveAmount(store.withdrawlLpTokenFromPoolField());
                    }
                    return isPositiveAmount(store.weWantAmount()) || isPositiveAmount(store.weSpendAmount());
               case 'clawbackFromAMM': {
                    const clawbackHolder = this.selectedDestinationAddress()?.trim() || store.holderField();
                    return xrpl.isValidAddress(clawbackHolder) && (!store.withdrawlLpTokenFromPoolField()?.trim() || isPositiveAmount(store.withdrawlLpTokenFromPoolField()));
               }
               case 'swapViaAMM':
                    return isPositiveAmount(store.weWantAmount()) && isPositiveAmount(store.weSpendAmount());
               case 'withdrawalFromAMM':
                    return isPositiveAmount(store.withdrawlLpTokenFromPoolField());
               case 'bidAMM':
                    return isPositiveAmount(store.bidMinimum()) && isPositiveAmount(store.bidMaximum()) && store.authorizedAccounts().every((address: string) => !address.trim() || xrpl.isValidAddress(address.trim()));
               case 'voteAMM':
                    return isTradingFeeValid(store.tradingFeeField());
               case 'deleteAMM':
                    return true;
               default:
                    return false;
          }
     });

     getButtonTooltip(): string {
          if (!this.connectionGuard.isConnectionReady()) return 'Connection not ready. Please wait.';
          if (this.roleValidationErrors().length > 0) return this.roleValidationErrors()[0];
          if (!this.isIdle()) return 'Wait for the current transaction to finish.';
          if (!this.hasWallets()) return 'Select a wallet first.';

          const tab = this.ammTransactionViewModelService.activeTab();
          const store = this.ammStoreService;
          if (!store.weWantCurrency()?.trim() || !store.weSpendCurrency()?.trim()) return 'Please select both AMM pool currencies.';
          if (store.weWantCurrency() !== 'XRP' && !xrpl.isValidAddress(store.weWantIssuer())) return 'Please select a valid issuer for the first pool asset.';
          if (store.weSpendCurrency() !== 'XRP' && !xrpl.isValidAddress(store.weSpendIssuer())) return 'Please select a valid issuer for the second pool asset.';

          if (tab === 'createAMM' && (Number(store.weWantAmount()) <= 0 || Number(store.weSpendAmount()) <= 0)) return 'Please enter a positive amount for both pool assets.';
          if (tab === 'createAMM' && (store.tradingFeeField() === '' || Number(store.tradingFeeField()) < 0)) return 'Please enter a valid trading fee.';
          if (tab === 'depositToAMM' && store.ammAction() === 'withdraw' && !store.withdrawlLpTokenFromPoolField()?.trim()) return 'Please enter the number of LP tokens to withdraw.';
          if (tab === 'depositToAMM' && store.ammAction() === 'deposit' && Number(store.weWantAmount()) <= 0 && Number(store.weSpendAmount()) <= 0) return 'Please enter at least one positive deposit amount.';
          if (tab === 'clawbackFromAMM' && !xrpl.isValidAddress(this.selectedDestinationAddress()?.trim() || store.holderField())) return 'Please enter a valid holder address.';
          if (tab === 'swapViaAMM' && Number(store.weWantAmount()) <= 0) return 'Please enter a positive amount to swap.';
          return 'Please complete the required AMM fields.';
     }

     async performAction(): Promise<void> {
          this.submissionErrors.set([]);
          if (this.roleValidationErrors().length > 0) {
               this.reportPageError(this.roleValidationErrors()[0]);
               return;
          }
          const currentTab = this.ammTransactionViewModelService.activeTab();
          const effectiveTab = currentTab === 'depositToAMM' && this.ammStoreService.ammAction() === 'withdraw' ? 'withdrawalFromAMM' : currentTab;
          const wallet = this.currentWallet();

          let env: any = null;
          try {
               env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
                    // includeAmmResponse: true,
                    // includeParticipation: true,
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);
               // this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
               this.reportPageError('Failed to prepare transaction environment');
               return;
          }

          const destination = this.transactionDropdownService.getFinalDestinationAddress(this.selectedDestinationAddress, this.destinationSearchQuery);
          if (currentTab === 'swapViaAMM' && this.destinationSearchQuery().trim() && !destination?.trim()) {
               // this.toastService.error('Enter a valid destination address, or clear the field to receive tokens in the selected wallet.', AppConstants.TOAST.ERROR);
               this.reportPageError('Enter a valid destination address, or clear the field to receive tokens in the selected wallet.');
               return;
          }

          this.ammStoreService.setField('holderField', destination || '');

          const ammState = this.ammStoreService.getAll();
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();

          const config: AmmTxConfig = {
               amm: ammState,
               account: accountState,
               txOptions: txOptionsState,
               wallet,
               preFetchedEnv: env,
               extra: {
                    depositOptions: this.ammUtilsService.depositOptions(),
                    withdrawOptions: this.ammUtilsService.withdrawOptions(),
                    destination,
               },
          };

          let txResult: { success: boolean; hash?: string; error?: string } | null = null;

          try {
               txResult = await this.ammTransactionOrchestratorService.executeAmmTx(effectiveTab, config);
          } catch (error: any) {
               console.error(`[${currentTab}] execution failed:`, error);
               // this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
               const errorMessage = error.message || 'Unexpected error when submitting transaction.';
               this.reportPageError(errorMessage);
               return;
          }

          if (!txResult) {
               // this.toastService.error('Unexpected error when submitting transaction.', AppConstants.TOAST.ERROR);
               this.reportPageError('Unexpected error when submitting transaction.');
               return;
          }

          if (!txResult.success) {
               this.submissionErrors.set([txResult.error || 'Transaction failed.']);
          }
          await this.handleTxResult(txResult, env.client, env.wallet, null, null, '');
          if (txResult.success) this.submissionErrors.set([]);
          this.trustlineCurrencyService.refreshCurrentBalance();
          await this.refreshAmmData();
          this.txUiService.resetCurrentStepToIdle();
     }

     protected async refreshAccountObject(_env: any): Promise<void> {
          return;
     }

     async onPool1CurrencySelected(item: SelectItem | null): Promise<void> {
          if (!item) {
               this.ammStoreService.setField('weWantCurrency', '');
               this.ammStoreService.setField('weWantIssuer', '');
               this.offerCurrency.currencyStore.setCurrency('');
               this.offerCurrency.currencyStore.setIssuer('');
               this.ammStoreService.setField('assetPool1Balance', '0');
               this.ammTransactionViewModelService.pool1Currency.set('');
               this.ammTransactionViewModelService.pool1Issuer.set('');
               this.ammTransactionViewModelService.pool1IssuersTrigger.update(value => value + 1);
               this.offerCurrency.weWant.currency.set('');
               this.offerCurrency.weWant.issuer.set('');
               this.offerCurrency.weWant.issuers.set([]);
               this.offerCurrency.weWant.balance.set('0');
               return;
          }

          const currency = item.id;
          if (currency === 'XRP') return;
          const wallet = this.currentWallet();

          if (!wallet) return;

          await this.offerCurrency.selectWeWantCurrency(currency, wallet);
          this.ammStoreService.setField('weWantCurrency', currency);
          this.ammStoreService.setField('weWantIssuer', this.offerCurrency.weWant.issuer());
          this.ammTransactionViewModelService.pool1Currency.set(currency);
     }

     async onPool1IssuerSelected(item: SelectItem | null): Promise<void> {
          if (!item) {
               this.ammStoreService.setField('weWantIssuer', '');
               this.offerCurrency.currencyStore.setIssuer('');
               this.ammTransactionViewModelService.pool1Issuer.set('');
               this.offerCurrency.weWant.issuer.set('');
               this.offerCurrency.weWant.balance.set('0');
               return;
          }

          const issuer = item.id;
          const wallet = this.currentWallet();

          if (!wallet) return;

          await this.offerCurrency.selectWeWantIssuer(issuer, wallet);
          this.ammStoreService.setField('weWantIssuer', issuer);
          this.ammTransactionViewModelService.pool1Issuer.set(issuer);
     }

     async onPool2CurrencySelected(item: SelectItem | null): Promise<void> {
          if (item?.id && item.id !== 'XRP') return;
          const currency = 'XRP';
          const wallet = this.currentWallet();

          if (!wallet) return;

          await this.offerCurrency.selectWeSpendCurrency(currency, wallet);
     }

     async onPool2IssuerSelected(item: SelectItem | null): Promise<void> {
          const issuer = item?.id || '';
          const wallet = this.currentWallet();

          if (!wallet) return;

          await this.offerCurrency.selectWeSpendIssuer(issuer, wallet);
     }

     async refreshAmmData(): Promise<void> {
          clearTimeout(this.refreshDebouncer);
          const requestId = ++this.ammRefreshRequest;
          this.refreshDebouncer = setTimeout(async () => {
               const wallet = this.walletManagerService.getSelectedWallet();
               if (!wallet?.classicAddress) return;
               const expectedWallet = wallet.classicAddress;
               const expectedAsset = this.ammStoreService.weWantCurrency();
               const expectedIssuer = this.ammStoreService.weWantIssuer();
               const expectedAsset2 = this.ammStoreService.weSpendCurrency();
               const expectedIssuer2 = this.ammStoreService.weSpendIssuer();

               try {
                    await this.offerCurrency.refreshBothBalances(wallet);
                    if (requestId !== this.ammRefreshRequest) return;

                    const asset = this.ammTransactionBuilderService.toXRPLCurrency(this.utilsService.encodeIfNeeded(expectedAsset), expectedIssuer);
                    const asset2 = this.ammTransactionBuilderService.toXRPLCurrency(this.utilsService.encodeIfNeeded(expectedAsset2), expectedIssuer2);

                    const env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                         includeAccountInfo: true,
                         includeAccountObject: true,
                         includeAmmResponse: true,
                         includeParticipation: true,
                         forceRefresh: true, // Force refresh to get latest data
                         asset,
                         asset2,
                    });
                    if (requestId !== this.ammRefreshRequest) return;
                    if (this.walletManagerService.getSelectedWallet()?.classicAddress !== expectedWallet) return;

                    if (env) {
                         this.updateSharedObjectsStore(env);
                         const amm = env?.ammResponse?.result?.amm;
                         if (amm) this.ammStoreService.setField('ammResponse', amm);
                         const participation = env?.ammResponse?.result?.participation;
                         if (participation) this.ammStoreService.setField('ammParticipation', participation);
                         this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
                         this.offerCurrency.refreshXrpBalance(wallet);
                    }
               } catch (error) {
                    console.error('Failed to refresh AMM data:', error);
               }
          }, 300);
     }

     handleSearchQueryChange(query: string): void {
          this.destinationSearchQuery.set(query);
          this.ammStoreService.setField('ammIdSearchQuery', query);
     }

     handleDestinationChange(item: SelectItem | null): void {
          const addr = item?.id || '';
          this.selectedDestinationAddress.set(addr);
          this.ammStoreService.setField('destination', addr);
     }

     protected clearInputFields(preservePool: boolean = false): void {
          this.ammUtilsService.clearInputFields();
          this.selectedDestinationAddress.set('');
          this.destinationSearchQuery.set('');
          if (!preservePool) {
               this.ammStoreService.setField('weWantCurrency', '');
               this.ammStoreService.setField('weWantIssuer', '');
               this.offerCurrency.currencyStore.setCurrency('');
               this.offerCurrency.currencyStore.setIssuer('');
               this.ammStoreService.setField('assetPool1Balance', '0');
               this.ammStoreService.setField('assetPool2Balance', '0');
               this.ammTransactionViewModelService.pool1Currency.set('');
               this.ammTransactionViewModelService.pool1Issuer.set('');
               this.offerCurrency.weWant.currency.set('');
               this.offerCurrency.weWant.issuer.set('');
               this.offerCurrency.weWant.issuers.set([]);
               this.offerCurrency.weWant.balance.set('0');
               this.offerCurrency.weSpend.balance.set('0');
               this.ammFieldsResetTrigger.update(value => value + 1);
          }
          this.txUiService.disableAdditionalFields();
     }
}

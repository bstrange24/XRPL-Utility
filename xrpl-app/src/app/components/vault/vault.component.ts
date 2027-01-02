import { A11yModule } from '@angular/cdk/a11y';
import { OverlayModule } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import * as xrpl from 'xrpl';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { VAULT_TAB_META, VAULT_TABS } from './constants/vault.ui';
import { VAULT_FLAGS_CONFIG, VAULT_TAB } from './constants/vault.constants';
import { CheckTransactionOrchestrator } from '../../services/checks/checks-transaction-orchestrator/checks-transaction-orchestrator.service';
import { CheckUtilService } from '../../services/checks/checks-util/check-util.service';
import { MptOrchestratorServiceService } from '../../services/mpt/mpt-orchestrator/mpt-orchestrator.service.service';
import { MptStoreService } from '../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../services/mpt/mpt-util/mpt-util.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { TrustlineCurrencyService } from '../../services/trustlines/trustline-currency/trustline-currency.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { Wallet, WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { XrplTransactionService } from '../../services/xrpl-transactions/xrpl-transaction.service';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { ActivatedRoute } from '@angular/router';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { SelectItem } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { VaultViewModelService } from '../../services/vault/vault-view-model/vault-view-model.service';
import { VaultCreateComponent } from './tab/vault-create/vault-create.component';
import { VaultActionTypes, VaultConfig } from './constants/vault.types';
import { CurrencyStoreService } from '../../services/currency/currency-store/currency-store.service';
import { TrustlineStoreService } from '../../services/trustlines/trustline-store/trustline-store.service';
import { TrustlineUtilService } from '../../services/trustlines/trustline-utils/trustline-util.service';
import { DropdownItem } from '../../models/dropdown-item.model';
import { AppConstants } from '../../core/app.constants';
import { VaultTransactionOrchestratorService } from '../../services/vault/vault-transaction-orchestrator/vault-transaction-orchestrator.service';
import { VaultStoreService } from '../../services/vault/vault-store/vault-store.service';
import { VaultUtilService } from '../../services/vault/vault-util/vault-util.service';
import { VaultSummaryComponent } from './ui-components/vault-summary/vault-summary.component';
import { VaultDeleteComponent } from './tab/vault-delete/vault-delete.component';
import { VaultSetComponent } from './tab/vault-set/vault-set.component';
import { VaultClawbackComponent } from './tab/vault-clawback/vault-clawback.component';
import { VaultDepositWithdrawComponent } from './tab/vault-deposit-withdrawl/vault-deposit-withdrawl.component';
import { VaultCacheService } from '../../services/vault/vault-cache/vault-cache.service';
import { MptTransactionViewModelService } from '../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { PermissionedDomainStoreService } from '../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { VaultRequirementsInfoComponent } from './ui-components/vault-requirements-info/vault-requirements-info.component';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';
import { LedgerObjectDetailsComponent } from '../../services/shared/ledger-object-details/ledger-object-details.component';

@Component({
     selector: 'app-vault',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, ButtonTooltipComponent, OverlayModule, TransactionPreviewComponent, ExecutionTimeDisplayComponent, WarningMessageComponent, TransactionOptionsComponent, VaultCreateComponent, VaultDeleteComponent, VaultSetComponent, VaultClawbackComponent, VaultDepositWithdrawComponent, ValidationErrorsComponent, LedgerObjectDetailsComponent],
     templateUrl: './vault.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VaultComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     @ViewChild(VaultCreateComponent) private vaultCreateComponent?: VaultCreateComponent;
     @ViewChild(VaultDeleteComponent) private vaultDeleteComponent?: VaultDeleteComponent;
     @ViewChild(VaultSetComponent) private vaultSetComponent?: VaultSetComponent;
     @ViewChild(VaultClawbackComponent) private vaultClawbackComponent?: VaultClawbackComponent;
     @ViewChild(VaultDepositWithdrawComponent) private vaultDepositWithdrawComponent?: VaultDepositWithdrawComponent;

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
     private readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     private readonly rightPanelService = inject(RightPanelService);
     public readonly mptViewModel = inject(MptTransactionViewModelService);
     private readonly vaultTransactionOrchestratorService = inject(VaultTransactionOrchestratorService);
     public readonly vaultStoreService = inject(VaultStoreService);
     public readonly vaultUtilService = inject(VaultUtilService);
     public readonly vaultCacheService = inject(VaultCacheService);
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

     public readonly tabMeta = VAULT_TAB_META;
     public readonly vaultFlagsConfig = VAULT_FLAGS_CONFIG;
     public canCreateVault = signal(false);
     public readonly tabValidity = signal<Record<string, boolean>>({});

     public setTabValidity(tab: string, valid: boolean): void {
          this.tabValidity.update(v => (v[tab] === valid ? v : { ...v, [tab]: valid }));
     }
     public vaultValidationErrors = signal<string[]>([]);

     readonly submissionErrors = signal<string[]>([]);
     readonly displayedVaultValidationErrors = computed(() => [...new Set([...this.vaultValidationErrors(), ...this.roleValidationErrors(), ...this.submissionErrors()])]);

     // Role of the selected wallet, derived from the selected wallet and the ledger objects.
     private vaultRoleAddress(): string {
          return this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentAddress() || '';
     }

     isVaultOwner(vault: any): boolean {
          const address = this.vaultRoleAddress();
          if (!vault || !address || vault.isParticipating === true) return false;
          const owner = vault.owner || vault.Owner || vault.sender || '';
          return owner === address;
     }

     readonly ownsAnyVault = computed(() => {
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.address || '';
          if (!address) return false;
          return (this.vaultStoreService.existingVaults() || []).some((vault: any) => vault?.isParticipating !== true && (vault?.owner || vault?.Owner || vault?.sender || '') === address);
     });

     private isVaultAssetIssuer(vault: any): boolean {
          const address = this.vaultRoleAddress();
          const asset = vault?.Asset;
          if (!address || !asset || asset.currency === 'XRP') return false;
          // IOU assets name the issuer directly. MPT assets are checked by the clawback form.
          return !!asset.issuer && asset.issuer === address;
     }

     readonly canClawbackAnyVault = computed(() => {
          if (this.ownsAnyVault()) return true;
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.address || '';
          if (!address) return false;
          return (this.vaultStoreService.existingVaults() || []).some((vault: any) => !!vault?.Asset?.issuer && vault.Asset.issuer === address);
     });

     readonly roleValidationErrors = computed(() => {
          const tab = this.vaultViewModelService.activeTab();
          if (tab !== 'modifyVault' && tab !== 'deleteVault' && tab !== 'clawbackVault') return [] as string[];
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.address || '';
          const selectedId = this.vaultStoreService.selectedVaultId();
          if (!address || !selectedId) return [] as string[];
          const vault: any = (this.vaultStoreService.existingVaults() || []).find((v: any) => [v.index, v.id].some(id => id && String(id) === String(selectedId)));
          if (!vault || this.isVaultOwner(vault)) return [] as string[];
          if (tab === 'modifyVault') return ['Only the vault owner can modify this vault. Select the vault owner wallet.'];
          if (tab === 'deleteVault') return ['Only the vault owner can delete this vault. Select the vault owner wallet.'];
          if (vault.Asset?.mpt_issuance_id) return [] as string[];
          if (this.isVaultAssetIssuer(vault)) return [] as string[];
          return ['Only the vault owner or the vault asset issuer can claw back from this vault.'];
     });

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }
     public showValidationErrors = signal(false);
     public resetTrigger = input<number>(0);
     private readonly _lastIntendedDestination = signal<string>('');
     public readonly lastIntendedDestination = computed(() => this._lastIntendedDestination());

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();

          // Auto-clear search when parent tells us to reset
          effect(() => {
               this.resetTrigger(); // track changes
          });
     }

     activeTabForRequirements = computed(() => this.vaultViewModelService.activeTab());
     readonly summaryExpanded = signal<boolean>(false);

     public readonly vaultDrawerOpen = signal(false);
     private vaultReturnFocus: HTMLElement | null = null;
     private vaultBodyOverflow: string | null = null;
     public async openVaultOperation(tab: string, vaultId?: string): Promise<void> {
          const opened = await this.setTab(tab);
          if (!opened) return;
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          if (vaultId) this.vaultStoreService.setField('selectedVaultId', vaultId);
          this.openVaultDrawer();
     }
     public scrollToVaultEditor(): void {
          this.openVaultDrawer();
     }
     public openVaultDrawer(): void {
          if (typeof document !== 'undefined' && !this.vaultDrawerOpen()) {
               this.vaultReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.vaultBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.vaultDrawerOpen.set(true);
     }
     public closeVaultDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.vaultDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.vaultBodyOverflow !== null) {
               document.body.style.overflow = this.vaultBodyOverflow;
               this.vaultBodyOverflow = null;
          }
          const target = this.vaultReturnFocus;
          this.vaultReturnFocus = null;
          setTimeout(() => {
               if (target?.isConnected) target.focus();
          }, 0);
     }

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, VAULT_TAB, tab => this.setTab(tab));
          this.trustlineCurrencyService.load();
          this.trustlineCurrencyService.preferXrpAsDefault.set(true);
          this.trustlineCurrencyService.addXrpInCurrencyDropdown.set(true);
          this.trustlineCurrencyService.addMptInCurrencyDropdown.set(true);
          this.transactionDropdownService.loadCustomDestinations();
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.trustlineCurrencyService.refreshCurrentBalance();
          this.mptStoreService.setField('metaData', this.mptStoreService.XLS89_TEMPLATE());

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.vaultBodyOverflow !== null) {
               document.body.style.overflow = this.vaultBodyOverflow;
          }
     }
     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });

     readonly tabs = VAULT_TABS;

     public get activeTab() {
          return this.vaultViewModelService.activeTab();
     }

     public currencyItems() {
          return this.trustlineCurrencyService.currencyItems();
     }

     public selectedCurrencyItem() {
          const code = this.currencyStoreService.currency();
          if (!code) return null;
          return this.currencyItems().find(item => item.id === code) || null;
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
          this.vaultStoreService.setField('existingVaults', []);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.vaultCacheService.setWalletAddress(this.walletManagerService.getSelectedWallet()?.classicAddress ?? null);
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.rightPanelService.resetFilters();
          this.clearInputFields();
          await this.getVaults(false);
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
          if (!VAULT_TAB.includes(tab as (typeof VAULT_TAB)[number])) return false;
          const activeTab = tab === 'withdrawlVault' ? 'depositVault' : (tab as VaultActionTypes);
          this.vaultViewModelService.activeTab.set(activeTab);
          this.submissionErrors.set([]);
          this.clearInputFields();
          if (activeTab === 'depositVault') this.vaultStoreService.setField('vaultAction', tab === 'withdrawlVault' ? 'withdraw' : 'deposit');
          return true;
     }

     async getVaults(forceRefresh = false): Promise<void> {
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress ?? '';
          this.isSummaryLoading.set(true);
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('getVaults', true, async () => {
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
                    const currencyValue = this.currencyStoreService.currency() ?? 'XRP';
                    if (currencyValue !== 'XRP' && currencyValue !== 'MPT' && this.currencyStoreService.issuer()) {
                         await this.trustlineUtilService.loadTrustlines(forceRefresh);
                         this.trustlineCurrencyService.selectCurrency(currencyValue);
                    }

                    this.updateSharedObjectsStore(env);
                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
               } catch (error: any) {
                    console.error('Failed to get vaults:', error);
                    this.toastService.error(error.message || 'Failed to get vaults', AppConstants.TOAST.ERROR);
               } finally {
                    this.isSummaryLoading.set(false);
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     public async performAction(): Promise<void> {
          this.submissionErrors.set([]);
          this.showValidationErrors.set(true);
          let currentTab = this.vaultViewModelService.activeTab();
          const wallet = this.currentWallet();

          if (this.tabValidity()[currentTab] !== true || this.roleValidationErrors().length > 0) {
               // this.toastService.error('Please fix the highlighted validation issues before submitting.', AppConstants.TOAST.ERROR);
               this.reportPageError('Please fix the highlighted validation issues before submitting.');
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
                    includeTrustlines: true,
                    incudeVaults: true,
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);
               // this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
               this.reportPageError('Failed to prepare transaction environment');
               return;
          }

          if (currentTab === 'depositVault') {
               const selectedVault = this.vaultStoreService.selectedVaultId();
               if (selectedVault) {
                    const allVaults = this.vaultStoreService.existingVaults() || [];
                    const vault = allVaults.find((v: any) => (v.index || v.id) === selectedVault);
                    const asset = vault?.Asset || vault?.SendMax;

                    // Check if depositing MPT
                    if (asset?.mpt_issuance_id) {
                         if (this.mptUtilService.getIssuerFromMptId(asset.mpt_issuance_id) === wallet.classicAddress) {
                              // this.toastService.error('The MPT issuer cannot hold its own issuance. Deposit from a separate holder wallet.', AppConstants.TOAST.ERROR);
                              this.reportPageError('The MPT issuer cannot hold its own issuance. Deposit from a separate holder wallet.');
                              return;
                         }

                         // Verify the wallet is authorized to hold this MPT
                         const isAuthorized = await this.vaultUtilService.checkMptAuthorization(env.client, asset.mpt_issuance_id, wallet.address);
                         if (!isAuthorized) {
                              // this.toastService.error('Cannot deposit MPT: Your wallet is not authorized to hold this MPT. Please authorize it first.', AppConstants.TOAST.ERROR);
                              this.reportPageError('Cannot deposit MPT: Your wallet is not authorized to hold this MPT. Please authorize it first.');
                              return;
                         }
                    }
               }
          }

          const currencyState = this.currencyStoreService.getAll();
          const trustlineState = this.trustlineStoreService.getAll();
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();
          const mptState = this.mptStoreService.getAll();
          const vault = this.vaultStoreService.getAll();

          const config: VaultConfig = {
               account: accountState,
               trustline: trustlineState,
               currency: currencyState,
               txOptions: txOptionsState,
               mpt: mptState,
               vault: {
                    ...vault,
                    vaultMetaData: vault.vaultMetaData,
               },
               wallet: wallet,
               preFetchedEnv: env,

               extra: {},
          };

          if (currentTab === 'depositVault') {
               const action = this.vaultStoreService.vaultAction();
               if (action === 'withdraw') {
                    currentTab = 'withdrawlVault';
               }
          }

          let txResult: { success: boolean; hash?: string; error?: string } | null = null;

          await this.withPerf('performAction', async () => {
               try {
                    switch (currentTab) {
                         case 'createVault':
                              txResult = await this.vaultTransactionOrchestratorService.executeVaultTx('createVault', config);
                              break;
                         case 'modifyVault':
                              txResult = await this.vaultTransactionOrchestratorService.executeVaultTx('modifyVault', config);
                              break;
                         case 'depositVault':
                              txResult = await this.vaultTransactionOrchestratorService.executeVaultTx('depositVault', config);
                              break;
                         case 'withdrawlVault':
                              txResult = await this.vaultTransactionOrchestratorService.executeVaultTx('withdrawlVault', config);
                              break;
                         case 'clawbackVault':
                              txResult = await this.vaultTransactionOrchestratorService.executeVaultTx('clawbackVault', config);
                              break;
                         case 'deleteVault':
                              txResult = await this.vaultTransactionOrchestratorService.executeVaultTx('deleteVault', config);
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
          if (!completedTxResult.success && completedTxResult.error) this.submissionErrors.set([completedTxResult.error]);
          else if (completedTxResult.success) this.submissionErrors.set([]);
          await this.handleTxResult(txResult, env.client, env.wallet, '', this.mptStoreService.destination(), '', {});
          this.txUiService.resetCurrentStepToIdle();
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          const address = env.wallet.classicAddress;
          const [existingMpts, vaults] = await Promise.all([this.mptUtilService.getMpts(env.accountObjects, address), this.vaultUtilService.getExistingVaults(env.accountObjects, address, this.vaultViewModelService.activeTab())]);
          if (this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;

          this.mptStoreService.setField('existingMpts', existingMpts);
          this.vaultStoreService.setField('existingIOUs', this.trustlineCurrencyService.getExistingIOUs(env.accountObjects, address));

          this.vaultStoreService.setField('existingVaults', vaults);
          await this.vaultViewModelService.resolveParticipatingVaults(env);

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
          void this.refreshAccountObject({ accountObjects, wallet: { classicAddress: address } }).catch(error => {
               console.error('Unable to populate cached vault account objects:', error);
          });
     }

     toggleOptions(enabled: boolean): void {
          this.txUiService.wantsOptions.set(enabled);
     }

     private async syncAfterSelection(load = true) {
          if (load) await this.trustlineUtilService.loadTrustlines();
          await this.trustlineCurrencyService.refreshCurrentBalance();
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: VaultSummaryComponent,
               summaryInputs: {
                    info: this.vaultViewModelService.infoData(),
                    tab: this.vaultViewModelService.activeTab(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
                    wallet: this.currentWallet(),
               },
               mainComponent: VaultRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
               },
               summaryLabel: () => {
                    const count = this.vaultViewModelService.infoData()?.vaultCount ?? 0;
                    return `${count} ${count === 1 ? 'Vault' : 'Vaults'}`;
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

     getButtonTooltip(): string {
          if (!this.connectionGuard.isConnectionReady()) {
               return 'Connection not ready. Please wait.';
          }

          if (!this.isIdle() || !this.hasWallets()) {
               return 'Please wait or select a wallet';
          }

          const tab = this.vaultViewModelService.activeTab();
          if (!this.tabValidity()[tab]) {
               switch (tab) {
                    case 'createVault':
                         return 'Please complete all required vault creation fields.';
                    case 'deleteVault':
                         return 'Please select a vault to delete.';
                    case 'modifyVault':
                         return 'Please complete all required vault modification fields.';
                    case 'depositVault':
                    case 'withdrawlVault':
                         return 'Please select a vault and enter a valid amount.';
                    case 'clawbackVault':
                         return 'Please complete all required clawback fields.';
                    default:
                         return 'Please complete the required fields.';
               }
          }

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
          this.showValidationErrors.set(false);
          this.destinationSearchQuery.set('');
          this.selectedDestinationAddress.set('');
          this.currencyStoreService.resetOptions();
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.trustlineCurrencyService.selectIssuer('XRP');
          this.txUiService.disableAdditionalFields();

          // Reset form fields but keep existing vaults
          this.vaultStoreService.setField('amount', '');
          this.vaultStoreService.setField('vaultMetaData', '');
          this.vaultStoreService.setField('domainId', '');
          this.permissionedDomainStoreService.setField('domainId', '');
          this.vaultStoreService.setField('selectedVaultId', null);
          this.vaultStoreService.setField('vaultAmount', '');
          this.vaultStoreService.setField('selectedVaultSequence', null);
          this.vaultStoreService.setField('manuallyFetchedVault', null);
          this.vaultStoreService.setField('manualVaultId', null);
          this.vaultCreateComponent?.resetValidationState();
          this.vaultDeleteComponent?.resetValidationState();
          this.vaultSetComponent?.resetValidationState();
          this.vaultClawbackComponent?.resetValidationState();
          this.vaultDepositWithdrawComponent?.resetValidationState();
     }
}

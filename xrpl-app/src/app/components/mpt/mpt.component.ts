import { OnInit, Component, inject, ChangeDetectionStrategy, ViewChild, computed, signal, effect, input, OnDestroy } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { OverlayModule } from '@angular/cdk/overlay';
import * as xrpl from 'xrpl';
import { XrplService } from '../../services/xrpl-services/xrpl.service';
import { describeHolderTransferFee, loadMptTransferFee } from '../../services/shared/asset-transfer-fee/asset-transfer-fee';
import { AppConstants } from '../../core/app.constants';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { WalletManagerService, Wallet } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { DropdownItem } from '../../models/dropdown-item.model';
import { ToastService } from '../../services/utils/toast/toast.service';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { SelectItem } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { JsonEditorComponent } from '../shared/json-editor/json-editor.component';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { CheckUtilService } from '../../services/checks/checks-util/check-util.service';
import { CheckTransactionOrchestrator } from '../../services/checks/checks-transaction-orchestrator/checks-transaction-orchestrator.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { XrplTransactionService } from '../../services/xrpl-transactions/xrpl-transaction.service';
import { TrustlineCurrencyService } from '../../services/trustlines/trustline-currency/trustline-currency.service';
import { ActivatedRoute } from '@angular/router';
import { MptOrchestratorServiceService } from '../../services/mpt/mpt-orchestrator/mpt-orchestrator.service.service';
import { MptUtilService } from '../../services/mpt/mpt-util/mpt-util.service';
import { MptRequirementsInfoComponent } from './ui-components/mpt-requirements-info/mpt-requirements-info.component';
import { MptTransactionViewModelService } from '../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { MPT_TAB_META, MPT_TABS } from './constants/mpt.ui';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { MPT_TAB, MPT_FLAGS_CONFIG } from './constants/mpt.constants';
import { MptActionTypes, MptTxConfig, MptTxType } from './constants/mpt.types';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { MptStoreService } from '../../services/mpt/mpt-store/mpt-store.service';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { MptSummaryComponent } from './ui-components/mpt-summary/mpt-summary.component';
import { MptAuthorizeUnauthorizeComponent } from './tab/mpt-authorize-unauthorize/mpt-authorize-unauthorize.component';
import { MptLockUnlockComponent } from './tab/mpt-lock-unlock/mpt-lock-unlock.component';
import { MptDelegateComponent } from './tab/mpt-delegate/mpt-delegate.component';
import { MptSendComponent } from './tab/mpt-send/mpt-send.component';
import { MptClawbackComponent } from './tab/mpt-clawback/mpt-clawback.component';
import { MptDestroyComponent } from './tab/mpt-destroy/mpt-destroy.component';
import { MptCreateComponent } from './tab/mpt-create/mpt-create.component';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { FlagSelectorComponent } from '../shared/flag-selector/flag-selector.component';
import { DialogService } from '../../services/shared/dialog/dialog.service';
import { MptAuthorizedStorageService } from '../../services/mpt/mpt-authorized-storage/mpt-authorized-storage.service';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { ToggleSliderComponent } from '../shared/toggle-slider/toggle-slider.component';
import { MptUpdateComponent } from './tab/mpt-update/mpt-update.component';
import { MptConfidentialComponent, ConfidentialMptOperation, ConfidentialMptRequest } from './tab/mpt-confidential/mpt-confidential.component';
import { MptConfidentialKeyStoreService } from '../../services/mpt/mpt-confidential-key-store/mpt-confidential-key-store.service';
import { XrplTransactionOrchestratorService } from '../../services/xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { PermissionedDomainStoreService } from '../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { DomainIdValidatorService } from '../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';
import { CredentialStore } from '../../services/credentials/credential-store/credential-store.service';
import { FieldHelperComponent } from '../shared/field-helper/field-helper.component';
import { TransactionOptionsSectionComponent } from '../shared/transaction-options-section/transaction-options-section.component';
import { NgIcon } from '@ng-icons/core';

@Component({
     selector: 'app-mpt',
     standalone: true,
     imports: [
          A11yModule,
          CommonModule,
          FormsModule,
          LucideAngularModule,
          NgIcon,
          ButtonTooltipComponent,
          OverlayModule,
          TransactionPreviewComponent,
          ExecutionTimeDisplayComponent,
          WarningMessageComponent,
          TransactionOptionsComponent,
          MptAuthorizeUnauthorizeComponent,
          MptLockUnlockComponent,
          MptSendComponent,
          MptDestroyComponent,
          MptClawbackComponent,
          MptCreateComponent,
          FlagSelectorComponent,
          MptDelegateComponent,
          MptUpdateComponent,
          MptConfidentialComponent,
          ToggleSliderComponent,
          FieldHelperComponent,
          TransactionOptionsSectionComponent,
          ValidationErrorsComponent,
     ],
     templateUrl: './mpt.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MptComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     @ViewChild('jsonEditor') jsonEditor!: JsonEditorComponent;
     @ViewChild(MptConfidentialComponent) confidentialMptComponent?: MptConfidentialComponent;
     @ViewChild(MptUpdateComponent) private mptUpdateComponent?: MptUpdateComponent;
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly trustlineCurrency = inject(TrustlineCurrencyService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly checkUtilService = inject(CheckUtilService);
     public readonly checkTransactionOrchestrator = inject(CheckTransactionOrchestrator);
     public readonly mptUtilService = inject(MptUtilService);
     public readonly mptOrchestratorServiceService = inject(MptOrchestratorServiceService);
     public readonly mptTransactionViewModelService = inject(MptTransactionViewModelService);
     public readonly mptStoreService = inject(MptStoreService);
     public readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     public readonly domainIdValidatorService = inject(DomainIdValidatorService);
     public readonly confidentialKeyStore = inject(MptConfidentialKeyStoreService);
     public readonly credentialStore = inject(CredentialStore);
     private readonly transactionOrchestrator = inject(XrplTransactionOrchestratorService);
     readonly confidentialCanSubmit = signal(false);
     readonly confidentialOperation = signal<ConfidentialMptOperation>('convert');
     readonly confidentialSubmitting = signal(false);
     readonly delegateOptionEnabled = signal(false);
     private readonly rightPanelService = inject(RightPanelService);
     private readonly dialogService = inject(DialogService);
     private readonly authorizedStorage = inject(MptAuthorizedStorageService);
     public readonly tabMeta = MPT_TAB_META;
     public readonly mptFlagsConfig = MPT_FLAGS_CONFIG;
     private _jsonEditor?: JsonEditorComponent;
     public canCreateMpt = signal(false);
     public mptOptionsValidationError = signal(false);
     public canAuthorizeMpt = signal(false);
     public mptValidationErrors = signal<string[]>([]);
     readonly submissionErrors = signal<string[]>([]);
     private readonly assetXrplService = inject(XrplService);

     private mptRoleAddress(): string {
          return this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.classicAddress || '';
     }

     private selectedMptRecord(): any | null {
          const id = (this.mptStoreService.mptIssuanceId() || '').trim().toUpperCase();
          if (!id) return null;
          return (this.mptStoreService.existingMpts?.() || []).find((m: any) => String(m.mpt_issuance_id || m.id || '').toUpperCase() === id) ?? null;
     }

     readonly walletIssuesAnyMpt = computed(() => {
          const wallet = this.mptRoleAddress();
          return !!wallet && (this.mptStoreService.existingMpts?.() || []).some((m: any) => m.Issuer === wallet);
     });

     /** True when the selected issuance is known and was issued by the selected wallet. Unknown issuances are not restricted here. */
     private selectedMptIssuedByWallet(): boolean {
          const record = this.selectedMptRecord();
          const wallet = this.mptRoleAddress();
          return !!record && !!wallet && record.Issuer === wallet;
     }

     readonly roleValidationErrors = computed(() => {
          const wallet = this.mptRoleAddress();
          if (!wallet) return [] as string[];
          const tab = this.mptTransactionViewModelService.activeTab();
          const record = this.selectedMptRecord();
          if (!record || record.Issuer === wallet) return [] as string[];
          const issuerOnly: Record<string, string> = {
               updateMpt: 'update',
               destroyMpt: 'destroy',
               clawbackMpt: 'claw back',
               lockMpt: this.mptStoreService.lockAction() === 'unlock' ? 'unlock' : 'lock',
          };
          if (tab === 'lockMpt' && this.isDelegateOptionEnabled()) return [] as string[];
          if (issuerOnly[tab]) {
               return [`Only the wallet that issued this MPT can ${issuerOnly[tab]} it. This wallet holds or knows this MPT but did not issue it.`];
          }
          return [] as string[];
     });

     readonly displayedMptValidationErrors = computed(() => [...new Set([...this.mptValidationErrors(), ...this.roleValidationErrors(), ...this.submissionErrors()])]);

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }

     readonly mptCardRoleNote = computed(() => {
          const mpts = this.mptStoreService.existingMpts() || [];
          if (!mpts.length || this.walletIssuesAnyMpt()) return '';
          return 'This wallet holds MPTs issued by other accounts. Update, Lock, Unlock, Clawback, and Destroy are only available to the issuer. A holder can authorize, unauthorize, and send.';
     });

     private selectedMptIsHolderAuthorization(): boolean {
          const record = this.selectedMptRecord();
          const wallet = this.mptRoleAddress();
          // An issuance that is not in this wallet's list may still be issued by this wallet; submit checks the ledger.
          if (!record) return true;
          return !!wallet && record.Issuer !== wallet;
     }

     private readonly mptFeeKey = computed(() => {
          if (this.mptTransactionViewModelService.activeTab() !== 'sendMpt') return '';
          const id = (this.mptStoreService.mptIssuanceId() || '').trim();
          const record = this.selectedMptRecord();
          const wallet = this.mptRoleAddress();
          if (!id || !record || !wallet) return '';
          if (record.Issuer === wallet) return '';
          const destination = (this.selectedDestinationAddress() || this.mptStoreService.destination() || '').trim();
          if (destination && destination === record.Issuer) return '';
          let network = '';
          try {
               const net = this.assetXrplService.getNet?.();
               network = net ? `${net.environment}|${net.net}` : '';
          } catch {
               network = '';
          }
          return JSON.stringify({ id, network });
     });
     private readonly mptFeeData = signal<{ key: string; rate: number | null; failed: boolean } | null>(null);

     readonly mptTransferFeeWarning = computed(() => {
          const key = this.mptFeeKey();
          const state = this.mptFeeData();
          if (!key || !state || state.key !== key) return '';
          if (state.failed) return 'Unable to check the transfer fee for this MPT. If the issuer charges a transfer fee, sending it to another holder can take more from your balance than the amount sent.';
          if (!state.rate) return '';
          const record = this.selectedMptRecord();
          const scale = Number(record?.AssetScale ?? 0) || 0;
          return describeHolderTransferFee({ rate: state.rate }, 'this MPT', String(this.mptStoreService.amount() ?? ''), scale);
     });

     private readonly mptFeeEffect = effect(onCleanup => {
          const key = this.mptFeeKey();
          if (!key) {
               this.mptFeeData.set(null);
               return;
          }
          let cancelled = false;
          onCleanup(() => {
               cancelled = true;
          });
          const { id } = JSON.parse(key);
          void (async () => {
               try {
                    const client = await this.assetXrplService.getClient();
                    if (cancelled) return;
                    const data = await loadMptTransferFee(client, id);
                    if (!cancelled) this.mptFeeData.set({ key, rate: data?.rate ?? null, failed: false });
               } catch {
                    if (!cancelled) this.mptFeeData.set({ key, rate: null, failed: true });
               }
          })();
     });
     readonly mptValidationTitle = computed(() => {
          switch (this.mptTransactionViewModelService.activeTab()) {
               case 'createMpt':
                    return 'MPT create validation issues:';
               case 'updateMpt':
                    return 'MPT update validation issues:';
               case 'authorizeMpt':
                    return 'MPT auth/unauth validation issues:';
               case 'lockMpt':
                    return 'MPT lock/unlock validation issues:';
               case 'sendMpt':
                    return 'MPT send token validation issues:';
               case 'clawbackMpt':
                    return 'MPT clawback validation issues:';
               case 'confidentialMpt':
                    return 'Confidential MPT validation issues:';
               case 'destroyMpt':
                    return 'MPT destroy validation issues:';
               default:
                    return 'MPT validation issues:';
          }
     });
     public lastIntendedDestination = signal<string>('');
     public resetTrigger = input<number>(0);
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     readonly showOptionalFieldsHelper = signal(false);
     private mptDetailsAddress = '';
     readonly mptDrawerOpen = signal(false);
     private mptReturnFocus: HTMLElement | null = null;
     private mptBodyOverflow: string | null = null;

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

     monacoOptions = {
          theme: 'vs',
          language: 'json',
          minimap: { enabled: false },
          automaticLayout: true,
          formatOnPaste: true,
          formatOnType: true,
          scrollBeyondLastLine: false,
     };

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

          effect(() => {
               if (!this.txUiService.wantsOptions()) {
                    this.permissionedDomainStoreService.resetDomainFields();
               }
          });
     }

     activeTabForRequirements = computed(() => this.mptTransactionViewModelService.activeTab());
     readonly summaryExpanded = signal<boolean>(false);

     ngOnInit(): void {
          // Load persisted authorized holders on component init
          this.mptStoreService.syncFromLocalStorage();

          this.applyTabFromQueryParam(this.route, MPT_TAB, tab => this.setTab(tab));
          this.transactionDropdownService.loadCustomDestinations();

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.mptBodyOverflow !== null) {
               document.body.style.overflow = this.mptBodyOverflow;
          }
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });


     protected override clearStaleAccountData(): void {
          this.mptStoreService.setField('existingMpts', []);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.rightPanelService.resetFilters();
          this.mptTransactionViewModelService.clearMetadataCache();
          this.mptDetailsAddress = '';
          this.clearInputFields();
          await this.getMptDetails(false);
     }

     @ViewChild('jsonEditor')
     set jsonEditorSetter(editor: JsonEditorComponent | undefined) {
          if (editor) {
               this._jsonEditor = editor;
               // Safe to call here
               queueMicrotask(() => editor.format());
          }
     }

     tabs = computed(() => {
          const authAction = this.mptStoreService.authAction();
          const lockAction = this.mptStoreService.lockAction();

          return MPT_TABS.map(tab => {
               if (tab.key === 'authorizeMpt') {
                    return {
                         ...tab,
                         label: 'Auth / Unauth MPT',
                         icon: authAction === 'authorize' ? 'shield-check' : 'shield-off',
                         color: authAction === 'authorize' ? '#fbbf24' : '#ef4444',
                    };
               }

               if (tab.key === 'lockMpt') {
                    return {
                         ...tab,
                         label: 'Lock / Unlock MPT',
                         icon: lockAction === 'lock' ? 'heroLockClosed' : 'heroLockOpen',
                         color: lockAction === 'lock' ? '#ef4444' : '#a855f7',
                    };
               }

               return tab;
          });
     });

     selectedMPT(item: SelectItem | null) {
          const id = item?.id || '';
          this.mptStoreService.setField('mptIssuanceId', id);
          if (this.mptTransactionViewModelService.activeTab() === 'destroyMpt' && id) {
               void this.refreshDestroyAuthorizedHolders(id);
          }
     }

     onMptSelectedFromSummary(mpt: any): void {
          if (!mpt) return;
          const id = mpt.mpt_issuance_id || mpt.id || '';
          this.mptStoreService.setField('mptIssuanceId', id);
          if (this.mptTransactionViewModelService.activeTab() === 'destroyMpt' && id) {
               void this.refreshDestroyAuthorizedHolders(id);
          }
     }

     private async refreshDestroyAuthorizedHolders(issuanceId: string): Promise<void> {
          try {
               const env = await this.txEnvironmentService.getValidatedEnvironment(true);
               if (!env?.client) throw new Error('Unable to get a connected XRPL client.');

               const knownWalletAddresses = this.walletManagerService
                    .wallets()
                    .map(wallet => wallet.classicAddress)
                    .filter((address): address is string => !!address);
               await this.mptUtilService.refreshAuthorizedHolders(issuanceId, env.client, knownWalletAddresses);
          } catch (error) {
               console.error('Unable to refresh authorized MPT holders for the Destroy tab:', error);
          }
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');
     }

     trackByAddress(_index: number, item: DropdownItem): string {
          return item.address;
     }

     toggleExistingMpts() {
          this.mptStoreService.setField('outstandingMptsCollapsed', !this.mptStoreService.outstandingMptsCollapsed());
     }

     onWalletSelected(wallet: Wallet): void {
          this.selectWallet(wallet);
     }

     async openMptOperation(tab: string, mpt?: any): Promise<void> {
          if (!this.prepareMptTab(tab)) return;
          this.submissionErrors.set([]);
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          const issuanceId = mpt?.mpt_issuance_id || mpt?.id || '';
          if (issuanceId) this.onMptSelectedFromSummary(mpt);
          this.openMptDrawer();
          if (this.hasWallets()) void this.getMptDetails(false);
     }

     openMptDrawer(): void {
          if (typeof document !== 'undefined' && !this.mptDrawerOpen()) {
               this.mptReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.mptBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.mptDrawerOpen.set(true);
     }

     closeMptDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.mptDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.mptBodyOverflow !== null) {
               document.body.style.overflow = this.mptBodyOverflow;
               this.mptBodyOverflow = null;
          }
          const target = this.mptReturnFocus;
          this.mptReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          const tab = this.mptTransactionViewModelService.activeTab();
          if (tab === 'authorizeMpt') return this.mptStoreService.authAction() === 'unauthorize' ? 'Unauthorize MPT' : 'Authorize MPT';
          if (tab === 'lockMpt') return this.mptStoreService.lockAction() === 'lock' ? 'Lock MPT' : 'Unlock MPT';
          return this.tabMeta[tab]?.title || 'MPT Transaction';
     }

     operationDescription(): string {
          return this.tabMeta[this.mptTransactionViewModelService.activeTab()]?.desc || 'Configure this MPT transaction.';
     }

     private prepareMptTab(tab: string): boolean {
          if (!MPT_TAB.includes(tab as any)) return false;
          if (tab === 'unauthorizeMpt') {
               this.mptStoreService.setField('authAction', 'unauthorize');
               tab = 'authorizeMpt';
          } else if (tab === 'authorizeMpt') {
               this.mptStoreService.setField('authAction', 'authorize');
          }
          if (tab === 'unlockMpt') {
               this.mptStoreService.setField('lockAction', 'unlock');
               tab = 'lockMpt';
          } else if (tab === 'lockMpt') {
               this.mptStoreService.setField('lockAction', 'lock');
          }
          this.mptTransactionViewModelService.nonIssuerMptSelection.set(null);
          this.mptTransactionViewModelService.activeTab.set(tab as MptActionTypes);
          this.clearInputFields();
          return true;
     }

     async setTab(tab: string): Promise<void> {
          if (!this.prepareMptTab(tab)) return;
          if (this.hasWallets()) await this.getMptDetails(false);
     }

     async getMptDetails(forceRefresh = false): Promise<void> {
          const address = this.walletManager.getSelectedWallet()?.classicAddress ?? '';
          if (!forceRefresh && this.mptDetailsAddress === address) {
               this.tryPrePopulateFromCache(address);
               return;
          }
          this.isSummaryLoading.set(true);
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('getMptDetails', true, async () => {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    if (!env) throw new Error('Unable to get environment.');

                    await this.refreshAccountObject(env);
                    this.updateSharedObjectsStore(env);
                    this.mptDetailsAddress = address;
               } catch (error: any) {
                    console.error('Error in getMptDetails:', error);
                    this.toastService.error(`${error.message || 'Transaction failed'}`, AppConstants.TOAST.ERROR);
               } finally {
                    this.isSummaryLoading.set(false);
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     async performAction(): Promise<void> {
          this.submissionErrors.set([]);
          if (this.roleValidationErrors().length > 0) {
               this.reportPageError(this.roleValidationErrors()[0]);
               return;
          }
          const currentTab = this.mptTransactionViewModelService.activeTab();

          if (currentTab === 'destroyMpt' && !this.isSelectedMptOwnedByCurrentWallet()) {
               // this.toastService.error('Only the wallet that issued an MPT can destroy it.', AppConstants.TOAST.ERROR);
               this.reportPageError('Only the wallet that issued an MPT can destroy it.');
               return;
          }
          if (currentTab === 'updateMpt' && !this.isSelectedMptOwnedByCurrentWallet()) {
               // this.toastService.error('Only the wallet that issued an MPT can update it.', AppConstants.TOAST.ERROR);
               this.reportPageError('Only the wallet that issued an MPT can update it.');
               return;
          }

          const wallet = this.currentWallet();

          if (!wallet) {
               this.reportPageError('No wallet selected.');
               return;
          }

          let destinationAddress = '';
          if (currentTab === 'sendMpt' || currentTab === 'clawbackMpt' || currentTab === 'authorizeMpt' || currentTab === 'lockMpt') {
               destinationAddress = this.transactionDropdownService.getFinalDestinationAddress(this.selectedDestinationAddress, this.destinationSearchQuery);
               const holderSelfAuthorization = currentTab === 'authorizeMpt' && this.selectedMptIsHolderAuthorization();
               if (!holderSelfAuthorization && (!destinationAddress || !xrpl.isValidAddress(destinationAddress))) {
                    // this.toastService.error(`Please enter a valid destination address or select one from the dropdown.`, AppConstants.TOAST.ERROR);
                    this.reportPageError('Please enter a valid destination address or select one from the dropdown.');
                    return;
               }
               this.selectedDestinationAddress.set(destinationAddress);
               this.mptStoreService.setField('destination', destinationAddress);
          }

          let env: any = null;
          try {
               const needsDestinationObject = currentTab === 'sendMpt' || currentTab === 'clawbackMpt' || currentTab === 'authorizeMpt' || currentTab === 'lockMpt';
               env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
                    includeDestinationAccountObject: needsDestinationObject,
                    destinationAddress,
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);
               // this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
               this.reportPageError('Failed to prepare transaction environment.');
               return;
          }

          if (currentTab === 'authorizeMpt' && (!destinationAddress || !xrpl.isValidAddress(destinationAddress))) {
               const issuedByWallet = env.accountObjects?.result?.account_objects?.some((obj: any) => obj.LedgerEntryType === 'MPTokenIssuance' && obj.mpt_issuance_id === this.mptStoreService.mptIssuanceId());
               if (issuedByWallet) {
                    this.reportPageError('Please enter or select the holder account to authorize or unauthorize.');
                    return;
               }
          }

          if (currentTab === 'destroyMpt') {
               try {
                    const knownWalletAddresses = this.walletManagerService
                         .wallets()
                         .map(wallet => wallet.classicAddress)
                         .filter((address): address is string => !!address);
                    await this.mptUtilService.refreshAuthorizedHolders(this.mptStoreService.mptIssuanceId(), env.client, knownWalletAddresses);
               } catch (error) {
                    console.error('Unable to verify authorized MPT holders before destruction:', error);
                    // this.toastService.error('Unable to verify authorized holders. The MPT was not submitted for destruction.', AppConstants.TOAST.ERROR);
                    this.reportPageError('Unable to verify authorized holders. The MPT was not submitted for destruction.');
                    return;
               }

               const warningMessage = this.mptUtilService.getDestroyWarningMessage();
               if (warningMessage) {
                    const confirmed = await this.dialogService.confirm(warningMessage + '\n\nDo you want to proceed with destruction anyway?', 'Warning: Authorized Holders Exist');

                    if (!confirmed) {
                         this.toastService.info('Destruction cancelled', AppConstants.TOAST.INFO);
                         return;
                    }
               }
          }

          if (currentTab === 'authorizeMpt') {
               const issuanceId = this.mptStoreService.mptIssuanceId();
               const issuance = env.accountObjects?.result?.account_objects?.find((obj: any) => obj.LedgerEntryType === 'MPTokenIssuance' && obj.mpt_issuance_id === issuanceId);
               const requiresIssuerAuthorization = !!(Number(issuance?.Flags) & 0x00000004);
               const holderEntryExists = env.destinationAccountObject?.result?.account_objects?.some((obj: any) => obj.LedgerEntryType === 'MPToken' && obj.MPTokenIssuanceID === issuanceId);

               if (requiresIssuerAuthorization && !holderEntryExists) {
                    // this.toastService.error('The holder must first authorize this MPT from their wallet. This creates the holder entry the issuer needs to authorize.', AppConstants.TOAST.ERROR);
                    this.reportPageError('The holder must first authorize this MPT from their wallet. This creates the holder entry the issuer needs to authorize.');
                    return;
               }
          }

          if (currentTab === 'destroyMpt' && !this.mptUtilService.getMPTokenIssuance(env.accountObjects)) {
               // this.toastService.error(`MPT issuance ID ${this.mptStoreService.mptIssuanceId()} was not issued by ${wallet.classicAddress}.`, AppConstants.TOAST.ERROR);
               this.reportPageError(`MPT issuance ID ${this.mptStoreService.mptIssuanceId()} was not issued by ${wallet.classicAddress}.`);
               return;
          }

          const isDelegated = !!this.mptStoreService.delegatorAddress()?.trim();

          if (currentTab === 'sendMpt' && !isDelegated) {
               if (!this.mptUtilService.isDestinationAuthorizedForMpt(env.accountObjects.result.account_objects, env.destinationAccountObject.result.account_objects, this.mptStoreService.mptIssuanceId())) {
                    // this.toastService.error(`Destination ${destinationAddress} is not authorized to receive this MPT. Please ensure authorization has been completed.`, AppConstants.TOAST.ERROR);
                    this.reportPageError(`Destination ${destinationAddress} is not authorized to receive this MPT. Please ensure authorization has been completed.`);
                    return;
               }
          }

          if (currentTab === 'lockMpt' && isDelegated && !this.mptStoreService.mptIssuanceId()) {
               // this.toastService.error('Please enter the MPT issuance ID to lock/unlock.', AppConstants.TOAST.ERROR);
               this.reportPageError(`Please enter the MPT issuance ID to lock/unlock.`);
               return;
          }

          if (currentTab === 'lockMpt' && !isDelegated) {
               const mptIssuanceId = this.mptStoreService.mptIssuanceId();
               if (!mptIssuanceId) {
                    // this.toastService.error('Please select an MPT to lock/unlock.', AppConstants.TOAST.ERROR);
                    this.reportPageError('Please select an MPT to lock/unlock.');
                    return;
               }

               // Check if the MPT exists and was issued by this account
               const issuanceExists = this.mptUtilService.getMPTokenIssuance(env.accountObjects);
               if (!issuanceExists) {
                    // this.toastService.error(`MPT issuance ID ${mptIssuanceId} was not issued by ${wallet.classicAddress}.`, AppConstants.TOAST.ERROR);
                    this.reportPageError(`MPT issuance ID ${mptIssuanceId} was not issued by ${wallet.classicAddress}.`);
                    return;
               }

               // Additional validation for lock/unlock capabilities
               const mptIssuance = env.accountObjects.result.account_objects.find((obj: any) => obj.LedgerEntryType === 'MPTokenIssuance' && obj.mpt_issuance_id === mptIssuanceId);

               if (mptIssuance) {
                    const canLock = (mptIssuance.Flags & 0x00000002) !== 0; // tfMPTCanLock flag
                    if (!canLock && this.mptStoreService.lockAction() === 'lock') {
                         // this.toastService.error('This MPT does not have the CanLock flag enabled and cannot be locked.', AppConstants.TOAST.ERROR);
                         this.reportPageError('This MPT does not have the CanLock flag enabled and cannot be locked.');
                         return;
                    }
               }

               const accountIssuerToken = this.mptUtilService.getAllMptTokens(env.accountObjects);
               if (!accountIssuerToken) {
                    // this.toastService.error(`MPT issuance ID ${this.mptStoreService.mptIssuanceId()} was not issued by ${wallet.classicAddress}.`, AppConstants.TOAST.ERROR);
                    this.reportPageError(`MPT issuance ID ${this.mptStoreService.mptIssuanceId()} was not issued by ${wallet.classicAddress}.`);
                    return;
               }
          }

          const mptState = {
               mptIssuanceId: this.mptStoreService.mptIssuanceId(),
               metaData: this.mptStoreService.metaData(),
               updateMetadataEnabled: this.mptStoreService.updateMetadataEnabled?.() ?? false,
               updateTransferFeeEnabled: this.mptStoreService.updateTransferFeeEnabled?.() ?? false,
               updateCapabilityFlags: this.mptStoreService.updateCapabilityFlags?.() ?? 0,
               immutableFlags: this.mptStoreService.immutableFlags?.() ?? 0,
               issuerEncryptionKey: this.mptStoreService.issuerEncryptionKey?.() ?? '',
               auditorEncryptionKey: this.mptStoreService.auditorEncryptionKey?.() ?? '',
               authAction: this.mptStoreService.authAction(),
               lockAction: this.mptStoreService.lockAction(),
               holderAccount: this.mptStoreService.holderAccount?.() ?? '',
               destination: this.mptStoreService.destination(),
               delegatorAddress: this.mptStoreService.delegatorAddress(),
               amount: this.mptStoreService.amount(),
               deliverMinAmount: this.mptStoreService.deliverMinAmount?.() ?? '',
               useDeliverMin: this.mptStoreService.useDeliverMin?.() ?? false,
               outstandingMpts: this.mptStoreService.outstandingMpts?.() ?? '',
               tokenCount: this.mptStoreService.tokenCount?.() ?? 0,
               assetScale: this.mptStoreService.assetScale?.() ?? 0,
               transferFee: this.mptStoreService.transferFee?.() ?? 0,
               assetScaleCache: this.mptStoreService.assetScaleCache?.() ?? new Map<string, number>(),
               domainId: this.permissionedDomainStoreService.domainId(),
          };
          const issuerIssuance = env.accountObjects?.result?.account_objects?.some((obj: any) => obj.LedgerEntryType === 'MPTokenIssuance' && obj.mpt_issuance_id === mptState.mptIssuanceId);
          const authAction = mptState.authAction;
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();

          const config: MptTxConfig = {
               mpt: mptState,
               account: accountState,
               txOptions: txOptionsState,
               wallet: wallet,
               preFetchedEnv: env,
               extra: {},
          };

          let mptExecutionFailed = false;
          const txResult = await this.withPerf('performAction', async (): Promise<{ success: boolean; hash?: string; error?: string; tx?: xrpl.Transaction } | null> => {
               try {
                    let txType: MptTxType;
                    switch (currentTab) {
                         case 'createMpt': {
                              txType = 'createMpt';
                              break;
                         }

                         case 'authorizeMpt': {
                              const action = this.mptStoreService.authAction();
                              if (action === 'authorize' || action === 'unauthorize') {
                                   txType = `${action}Mpt` as MptTxType;
                              } else {
                                   throw new Error(`Invalid auth action: ${action}`);
                              }
                              break;
                         }

                         case 'lockMpt': {
                              const lockAction = this.mptStoreService.lockAction();
                              if (lockAction === 'lock' || lockAction === 'unlock') {
                                   txType = `${lockAction}Mpt` as MptTxType;
                              } else {
                                   throw new Error(`Invalid lock action: ${lockAction}`);
                              }
                              break;
                         }

                         case 'sendMpt': {
                              txType = 'sendMpt';
                              break;
                         }

                         case 'clawbackMpt': {
                              txType = 'clawbackMpt';
                              break;
                         }

                         case 'updateMpt': {
                              txType = 'updateMpt';
                              break;
                         }

                         case 'destroyMpt': {
                              txType = 'destroyMpt';
                              break;
                         }

                         default: {
                              throw new Error(`Unknown tab: ${currentTab}`);
                         }
                    }
                    return await this.mptOrchestratorServiceService.executeMptTx(txType, config);
               } catch (error: any) {
                    console.error(`[${currentTab}] execution failed:`, error);
                    // this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
                    const errorMessage = error.message || 'Unexpected error when submitting transaction.';
                    this.reportPageError(errorMessage);
                    mptExecutionFailed = true;
                         return null;
               }
          });

          if (!txResult) {
               // this.toastService.error('Unexpected error when submitting transaction.', AppConstants.TOAST.ERROR);
               this.reportPageError('Unexpected error when submitting transaction.');
               return;
          }
          if (mptExecutionFailed) return;
          if (!txResult.success) this.submissionErrors.set([txResult.error || 'Transaction failed.']);

          if (txResult.success && !this.xrplTxOptionsStore.isSimulateEnabled() && issuerIssuance && currentTab === 'authorizeMpt' && destinationAddress) {
               const currentHolders = this.mptStoreService.getAuthorizedHolders(mptState.mptIssuanceId);
               const updatedHolders = authAction === 'unauthorize' ? currentHolders.filter(holder => holder !== destinationAddress) : [...new Set([...currentHolders, destinationAddress])];
               this.mptStoreService.setAuthorizedHolders(mptState.mptIssuanceId, updatedHolders);
          }

          const transactionSucceeded = await this.handleTxResult(txResult, env.client, env.wallet, '', this.mptStoreService.destination(), '', {});
          if (transactionSucceeded) this.submissionErrors.set([]);
          if (currentTab === 'destroyMpt' && transactionSucceeded && !this.xrplTxOptionsStore.isSimulateEnabled()) {
               this.authorizedStorage.removeIssuance(config.mpt.mptIssuanceId);
          }
          if (currentTab === 'createMpt' && transactionSucceeded && !this.xrplTxOptionsStore.isSimulateEnabled()) {
               this.mptUtilService.resetFlags();
          }
          this.txUiService.resetCurrentStepToIdle();
     }

     protected override handleCachedAccountObjects(accountObjects: xrpl.AccountObjectsResponse, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.rememberDisplayedAccount(address);
          void this.mptUtilService
               .getMpts(accountObjects, address)
               .then(existingMpts => {
                    const selectedAddress = this.walletManagerService.getSelectedWallet()?.classicAddress;
                    if (selectedAddress === address) {
                         this.mptStoreService.setField('existingMpts', existingMpts);
                    }
               })
               .catch(error => {
                    console.error('Unable to populate cached MPT account objects:', error);
               });
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          const existingMpts = await this.mptUtilService.getMpts(env.accountObjects, env.wallet.classicAddress);
          const selectedAddress = this.walletManagerService.getSelectedWallet()?.classicAddress;
          if (selectedAddress !== env.wallet.classicAddress) return;

          this.mptStoreService.setField('existingMpts', existingMpts);
          this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
     }

     onCanCreateMptChange(canCreate: boolean) {
          this.canCreateMpt.set(canCreate);
     }

     onCanAuthorizeMptChange(canAuthorize: boolean) {
          this.canAuthorizeMpt.set(canAuthorize);
     }

     onMptValidationErrorsChange(errors: string[]) {
          this.mptValidationErrors.set(errors);
     }

     onOptionsValidationChange(event: { hasError: boolean }): void {
          this.mptOptionsValidationError.set(event.hasError);
     }

     onMptOptionsValidationChange(event: { hasError: boolean; message: string; errors: string[] }): void {
          this.onOptionsValidationChange(event);
          if (this.mptTransactionViewModelService.activeTab() === 'updateMpt') {
               this.mptUpdateComponent?.onOptionsValidationChange(event);
          }
     }

     handleDestinationChange(item: SelectItem | null) {
          const addr = item?.id || '';
          this.selectedDestinationAddress.set(addr);
          this.mptStoreService.setField('destination', addr);
     }

     handleSearchQueryChange(query: string) {
          this.destinationSearchQuery.set(query);
          this.mptStoreService.setField('destination', query); // important for typed input
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: MptSummaryComponent,
               summaryInputs: {
                    info: this.mptTransactionViewModelService.infoData(),
                    tab: this.mptTransactionViewModelService.activeTab(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },

               mainComponent: MptRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
               },
               summaryLabel: () => {
                    const count = this.mptTransactionViewModelService.infoData()?.mptCount ?? 0;
                    return `${count} ${count === 1 ? 'MPT' : 'MPTs'}`;
               },
          });
     }

     protected clearInputFields(clearTransactionPreview: boolean = true) {
          this.mptUtilService.resetFlags();
          this.selectedDestinationAddress.set('');
          this.destinationSearchQuery.set('');
          this.mptStoreService.resetMptFields();
          this.mptStoreService.setField('metaData', this.mptStoreService.XLS89_TEMPLATE());
          this.permissionedDomainStoreService.resetDomainFields();
          this.delegateOptionEnabled.set(false);
          if (clearTransactionPreview) {
               this.txUiService.clearAllOptionsAndMessages();
          }
          this.xrplTxOptionsStore.reset();
          this.confidentialCanSubmit.set(false);
          this.confidentialSubmitting.set(false);
     }

     onDelegateOptionToggled(enabled: boolean): void {
          this.delegateOptionEnabled.set(enabled);
          if (!enabled) this.mptStoreService.setField('delegatorAddress', '');
     }

     private isSelectedMptOwnedByCurrentWallet(): boolean {
          const issuanceId = this.mptStoreService.mptIssuanceId();
          return !!issuanceId && this.mptTransactionViewModelService.destroyMptItems().some(item => item.id === issuanceId);
     }

     public canPerformAction = computed(() => {
          const idle = this.isIdle();
          if (!idle || !this.hasWallets()) return false;
          if (this.roleValidationErrors().length > 0) return false;

          const tab = this.mptTransactionViewModelService.activeTab();
          const isDelegateTab = tab === 'sendMpt' || tab === 'lockMpt';
          if (isDelegateTab && this.isDelegateOptionEnabled() && this.isDelegatorInvalid()) return false;

          // Force strong reactivity by reading ALL key signals
          const mptId = this.mptStoreService.mptIssuanceId() ?? '';
          const storeDestination = this.mptStoreService.destination() ?? '';
          const selectedDestination = this.selectedDestinationAddress() ?? '';
          const amount = this.mptStoreService.amount() ?? '';
          const hasOutstanding = !this.mptUtilService.hasNoOutstandingMpts();

          switch (tab) {
               case 'createMpt':
                    return this.canCreateMpt() && !this.mptOptionsValidationError();

               case 'authorizeMpt':
                    // A holder authorizes itself, so no holder/destination address is needed unless this wallet issued the MPT.
                    return this.canAuthorizeMpt() && !!mptId && (this.selectedMptIsHolderAuthorization() || !!(storeDestination || selectedDestination)) && this.roleValidationErrors().length === 0;

               case 'sendMpt':
                    return !!mptId && !!(storeDestination || selectedDestination) && !!amount.trim();

               case 'clawbackMpt':
                    return !!mptId && this.isSelectedMptOwnedByCurrentWallet() && !!(storeDestination || selectedDestination) && !!amount.trim();

               case 'lockMpt':
                    return !!mptId && this.isSelectedMptOwnedByCurrentWallet() && !!(storeDestination || selectedDestination);

               case 'destroyMpt':
                    return !!mptId && this.isSelectedMptOwnedByCurrentWallet() && !hasOutstanding;

               case 'updateMpt': {
                    const hasUpdate = this.mptStoreService.updateMetadataEnabled() || this.mptStoreService.updateTransferFeeEnabled() || !!this.mptStoreService.issuerEncryptionKey().trim() || !!this.mptStoreService.auditorEncryptionKey().trim() || this.mptStoreService.updateCapabilityFlags() !== 0 || this.mptStoreService.immutableFlags() !== 0;
                    const metadataValid = !this.mptStoreService.updateMetadataEnabled() || this.mptTransactionViewModelService.metadataIsValid();
                    const transferFeeValid = !this.mptStoreService.updateTransferFeeEnabled() || ((!!this.mptStoreService.transferFee() || this.mptStoreService.transferFee() === 0) && Number(this.mptStoreService.transferFee()) >= 0 && Number(this.mptStoreService.transferFee()) <= 50000);
                    const enablesConfidentialBalance = (this.mptStoreService.updateCapabilityFlags() & 0x00000100) !== 0;
                    const selectedIssuance = this.mptStoreService.existingMpts().find(item => (item.mpt_issuance_id || item.id) === mptId);
                    const alreadyConfidential = !!selectedIssuance && (Number(selectedIssuance.Flags) & 0x00000080) !== 0;
                    const transferFeeConflict = !this.mptStoreService.updateTransferFeeEnabled() ? false : Number(this.mptStoreService.transferFee() ?? 0) !== 0 && (enablesConfidentialBalance || alreadyConfidential);
                    return !!mptId && this.isSelectedMptOwnedByCurrentWallet() && hasUpdate && metadataValid && transferFeeValid && !transferFeeConflict && this.canCreateMpt();
               }

               case 'confidentialMpt':
                    return this.confidentialCanSubmit() && !this.confidentialSubmitting();

               default:
                    return false;
          }
     });

     readonly isDelegateOptionEnabled = computed(() => this.delegateOptionEnabled() || !!this.mptStoreService.delegatorAddress()?.trim());
     readonly isDelegatorInvalid = computed(() => {
          if (!this.isDelegateOptionEnabled()) return false;
          const address = this.mptStoreService.delegatorAddress()?.trim();
          return !address || !xrpl.isValidAddress(address) || address === this.currentWallet()?.address;
     });

     async performConfidentialAction(request: ConfidentialMptRequest): Promise<void> {
          if (this.confidentialSubmitting()) return;
          const wallet = this.currentWallet();
          if (!wallet || !this.walletManagerService.ensureWalletSelected()) {
               // this.toastService.error('Select a wallet before using confidential MPT operations.', AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError('Select a wallet before using confidential MPT operations.');
               return;
          }

          this.confidentialSubmitting.set(true);
          try {
               const env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
               });
               if (!env?.client || !env.fee || !env.ledgerInfo?.lastIndex) throw new Error('Unable to prepare the confidential MPT transaction environment.');

               const issuance = await xrpl.fetchMPTokenIssuance(env.client, request.issuanceId);
               const issuer = issuance.Issuer;
               const account = wallet.classicAddress;
               if ((Number(issuance.Flags) & 0x80) === 0) {
                    throw new Error('Confidential-balance capability is not enabled. Enable it on the Update tab before using confidential operations.');
               }
               if (!issuance.IssuerEncryptionKey) {
                    throw new Error('IssuerEncryptionKey is not registered. Use the Update tab to register an issuer key before using confidential operations.');
               }
               if (Number(issuance.TransferFee ?? 0) !== 0) {
                    throw new Error('Confidential MPT operations require TransferFee to be 0. Set it to 0 on the Update tab.');
               }
               if (request.operation === 'send' && (Number(issuance.Flags) & 0x00000020) === 0) {
                    throw new Error('This MPT does not have MPTCanTransfer enabled. Enable it from the Update tab before sending confidential balance.');
               }
               const assetScale = Number(issuance.AssetScale ?? 0);
               const amount = ['convert', 'send', 'convertBack'].includes(request.operation) ? this.toConfidentialBaseUnits(request.amount, assetScale) : 0n;
               const holderKeypair = this.confidentialKeyStore.get('holder', account, request.issuanceId);
               const issuerKeypair = this.confidentialKeyStore.get('issuer', account, request.issuanceId);
               let tx: xrpl.Transaction;

               switch (request.operation) {
                    case 'convert':
                         if (!holderKeypair) throw new Error('Generate or import a holder keypair before converting to confidential balance.');
                         try {
                              tx = await xrpl.prepareConfidentialConvert(env.client, {
                                   account,
                                   mptIssuanceID: request.issuanceId,
                                   amount,
                                   holderKeypair,
                              });
                         } catch (error: any) {
                              throw new Error(`Failed to prepare confidential convert transaction: ${error.message}`);
                         }
                         break;
                    case 'send':
                         if (!holderKeypair) throw new Error('Generate or import a holder keypair before sending confidential balance.');
                         if (!xrpl.isValidAddress(request.destination)) throw new Error('Enter a valid recipient address.');
                         if (request.destination === account) throw new Error('The destination cannot be the sender account.');
                         let senderToken: Awaited<ReturnType<typeof xrpl.fetchMPToken>>;
                         let destinationToken: Awaited<ReturnType<typeof xrpl.fetchMPToken>>;
                         try {
                              senderToken = await xrpl.fetchMPToken(env.client, account, request.issuanceId);
                         } catch {
                              throw new Error('The sender has no MPToken entry for this issuance. Convert public balance to confidential before sending.');
                         }
                         try {
                              destinationToken = await xrpl.fetchMPToken(env.client, request.destination, request.issuanceId);
                         } catch {
                              throw new Error('The destination has no MPToken entry for this issuance. The recipient must hold or register this MPT before it can receive confidential balance.');
                         }
                         if (!senderToken.HolderEncryptionKey || senderToken.HolderEncryptionKey.toUpperCase() !== holderKeypair.publicKey.toUpperCase()) {
                              throw new Error('The stored sender holder keypair does not match the HolderEncryptionKey registered on the ledger.');
                         }
                         if (!destinationToken.HolderEncryptionKey) {
                              throw new Error('The destination has not registered a HolderEncryptionKey. Convert public balance to confidential at the destination first (a zero or positive convert can register its key).');
                         }
                         if ((Number(issuance.Flags) & 0x00000004) !== 0) {
                              if ((Number(senderToken.Flags) & 0x00000002) === 0) {
                                   throw new Error('The sender is not authorized to hold this MPT. Authorize the sender on the Authorize/Unauthorize tab before sending.');
                              }
                              if ((Number(destinationToken.Flags) & 0x00000002) === 0) {
                                   throw new Error('The destination is not authorized to hold this MPT. Authorize the destination on the Authorize/Unauthorize tab before sending.');
                              }
                         }
                         if (!/^0[23][A-Fa-f0-9]{64}$/.test(destinationToken.HolderEncryptionKey)) {
                              throw new Error('The destination registered an invalid HolderEncryptionKey.');
                         }
                         if (!senderToken.ConfidentialBalanceSpending) {
                              throw new Error('The sender has no confidential spending balance.');
                         }
                         let spendingBalance: bigint;
                         try {
                              const crypto = await xrpl.loadMptCrypto();
                              const balanceBound = BigInt(issuance.ConfidentialOutstandingAmount ?? 0);
                              spendingBalance = await crypto.decryptAmount(senderToken.ConfidentialBalanceSpending, holderKeypair.privateKey, balanceBound);
                         } catch (error: any) {
                              throw new Error(`Unable to validate the sender's confidential balance: ${error.message}`);
                         }
                         if (amount > spendingBalance) {
                              throw new Error(`Insufficient confidential spending balance. Available: ${spendingBalance}; requested: ${amount}.`);
                         }
                         try {
                              tx = await xrpl.prepareConfidentialSend(env.client, {
                                   account,
                                   mptIssuanceID: request.issuanceId,
                                   amount,
                                   senderKeypair: holderKeypair,
                                   destination: request.destination,
                              });
                         } catch (error: any) {
                              throw new Error(`Failed to prepare confidential send transaction: ${error.message}`);
                         }
                         break;
                    case 'mergeInbox':
                         try {
                              tx = await xrpl.prepareConfidentialMergeInbox(env.client, {
                                   account,
                                   mptIssuanceID: request.issuanceId,
                              });
                         } catch (error: any) {
                              throw new Error(`Failed to prepare confidential merge inbox transaction: ${error.message}`);
                         }
                         break;
                    case 'convertBack':
                         if (!holderKeypair) throw new Error('Generate or import a holder keypair before converting to public balance.');
                         try {
                              tx = await xrpl.prepareConfidentialConvertBack(env.client, {
                                   account,
                                   mptIssuanceID: request.issuanceId,
                                   amount,
                                   holderKeypair,
                              });
                         } catch (error: any) {
                              throw new Error(`Failed to prepare confidential convert back transaction: ${error.message}`);
                         }
                         break;
                    case 'clawback':
                         if (issuer !== account) throw new Error('Only the issuing account can confidentially claw back balances.');
                         if (!issuerKeypair) throw new Error('Generate or import the issuer keypair on the Update tab before clawing back.');
                         if (!xrpl.isValidAddress(request.destination)) throw new Error('Enter a valid holder address.');
                         try {
                              tx = await xrpl.prepareConfidentialClawback(env.client, {
                                   account,
                                   mptIssuanceID: request.issuanceId,
                                   holder: request.destination,
                                   issuerKeypair,
                              });
                         } catch (error: any) {
                              throw new Error(`Failed to prepare confidential clawback transaction: ${error.message}`);
                         }
                         break;
               }

               const confidentialFee = String(Math.ceil(Number(env.fee) * 10));
               if (!Number.isFinite(Number(confidentialFee)) || Number(confidentialFee) <= 0) throw new Error('The network returned an invalid transaction fee.');
               tx.Fee = confidentialFee;
               if (request.operation === 'send' && this.txUiService.wantsOptions()) {
                    const credentialIds = this.credentialStore.credentialIDs();
                    if (credentialIds.length > 0) {
                         tx.CredentialIDs = [...credentialIds];
                    }
               }
               const lastLedgerSequence = env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME;
               tx.LastLedgerSequence = lastLedgerSequence;
               this.txUiService.setTxSignal(tx);

               const accountConfig = this.accountConfiguratorStoreService.getAll();
               const txOptions = this.xrplTxOptionsStore.getAll();
               const executionEnv = { ...env, fee: confidentialFee };
               const execution = await this.transactionOrchestrator.executeTx({
                    client: env.client,
                    wallet: env.wallet || wallet,
                    env: executionEnv,
                    mode: txOptions?.isSimulateEnabled ? 'simulate' : 'submit',
                    skipBalanceCheck: false,
                    ui: {
                         suppressPreview: true,
                    },
                    signing: {
                         useMultiSign: txOptions?.useMultiSign,
                         multiSignAddress: accountConfig?.multiSignAddress,
                         multiSignSeeds: accountConfig?.multiSignSeeds,
                         isRegularKeyAddress: txOptions?.isRegularKeyAddress,
                         regularKeySeed: accountConfig?.regularKeySeed,
                         regularKeyAddress: accountConfig?.regularKeyAddress,
                    },
                    buildTx: () => tx,
               });

               if (!execution.success) throw new Error(execution.error || 'Confidential MPT transaction failed.');
               if (execution.mode === 'simulate') {
                    this.toastService.success('Confidential MPT transaction simulated successfully.', AppConstants.TOAST.SUCCESS, false, execution.hash, this.txUiService.explorerUrl() + 'tx/');
                    return;
               }
               if (!execution.hash) throw new Error('Transaction was submitted without a hash.');

               const finalResult = await this.xrplTransactionService.waitForFinalOutcome(env.client, execution.hash, lastLedgerSequence);
               this.txUiService.setTxResultSignal(finalResult);
               this.xrplTransactionService.processTxFinalResult(finalResult, `Successfully completed confidential MPT ${request.operation}.`, { success: true, hash: execution.hash });
               await this.refreshAfterTx(env.client, env.wallet || wallet);
          } catch (error) {
               console.error('Confidential MPT operation failed:', error);
               this.xrplTransactionService.processTxError(error);
               const message = error instanceof Error ? error.message : typeof error === 'string' ? error : (error as any)?.message || 'Confidential MPT transaction failed.';
               this.submissionErrors.set([message]);
          } finally {
               this.confidentialSubmitting.set(false);
               this.txUiService.resetCurrentStepToIdle();
          }
     }

     private toConfidentialBaseUnits(value: string, assetScale: number): bigint {
          if (!Number.isInteger(assetScale) || assetScale < 0 || assetScale > 15) throw new Error('The MPT has an invalid asset scale.');
          const normalized = value.trim();
          const match = /^(0|[1-9]\d*)(?:\.(\d+))?$/.exec(normalized);
          if (!match) throw new Error('Amount must be a positive decimal number.');
          const fraction = match[2] || '';
          if (fraction.length > assetScale) throw new Error(`Amount supports at most ${assetScale} decimal places.`);
          const baseUnits = BigInt(match[1] + fraction.padEnd(assetScale, '0'));
          if (baseUnits <= 0n) throw new Error('Amount must be greater than zero.');
          if (baseUnits > (1n << 64n) - 1n) throw new Error('Amount exceeds the confidential MPT uint64 limit.');
          return baseUnits;
     }

     submitConfidentialAction(): void {
          this.confidentialMptComponent?.submit();
     }

     getButtonTooltip(): string {
          if (this.roleValidationErrors().length > 0) return this.roleValidationErrors()[0];
          if (!this.connectionGuard.isConnectionReady()) {
               return 'Connection not ready. Please wait.';
          }

          if (!this.isIdle() || !this.hasWallets()) {
               return 'Please wait or select a wallet';
          }

          const tab = this.mptTransactionViewModelService.activeTab();
          const mptId = this.mptStoreService.mptIssuanceId() ?? '';
          const destination = this.mptStoreService.destination() || this.selectedDestinationAddress() || '';
          const amount = this.mptStoreService.amount() ?? '';

          if (!this.canPerformAction()) {
               switch (tab) {
                    case 'createMpt':
                         return 'Please fill all required MPT fields';
                    case 'authorizeMpt':
                         return 'Please select MPT and Destination';
                    case 'sendMpt':
                         if (!mptId) return 'Please select an MPT';
                         if (!destination) return 'Please enter a Destination';
                         if (!amount.trim()) return 'Please enter an Amount';
                         return 'Please fill MPT, Destination and Amount';
                    case 'clawbackMpt':
                         if (!mptId) return 'Please select an MPT';
                         if (!this.isSelectedMptOwnedByCurrentWallet()) return 'Only the wallet that issued an MPT can claw it back';
                         if (!destination) return 'Please enter a Destination';
                         if (!amount.trim()) return 'Please enter an Amount';
                         return 'Please fill MPT, Destination and Amount';
                    case 'lockMpt':
                         if (!mptId) return 'Please select an MPT';
                         if (!this.isSelectedMptOwnedByCurrentWallet()) return 'Only the wallet that issued an MPT can lock or unlock it';
                         if (!destination) return 'Please enter a Destination';
                         return 'Please fill MPT and Destination';
                    case 'destroyMpt':
                         if (!mptId) return 'Please select MPT to destroy';
                         if (!this.isSelectedMptOwnedByCurrentWallet()) return 'Only the wallet that issued an MPT can destroy it';
                         return 'Cannot destroy MPT with outstanding tokens';
                    case 'updateMpt':
                         if (!mptId) return 'Please select an MPT to update';
                         if (!this.isSelectedMptOwnedByCurrentWallet()) return 'Only the wallet that issued an MPT can update it';
                         return 'Enable at least one field, capability, or immutable option';
                    case 'confidentialMpt':
                         return 'Resolve the confidential MPT validation issues';
                    default:
                         return 'Cannot perform this action';
               }
          }
          return '';
     }

     toggleOptionalFieldsHelper(): void {
          this.showOptionalFieldsHelper.update(value => !value);
     }

     toggleOptions(enabled: boolean): void {
          this.txUiService.wantsOptions.set(enabled);
     }

     clearFields(clearAllFields: boolean) {
          if (clearAllFields) {
               this.mptUtilService.resetFlags();
               this.mptStoreService.resetMptFields();
               this.mptStoreService.setField('metaData', this.mptStoreService.XLS89_TEMPLATE());
          }

          this.selectedDestinationAddress.set('');
          this.txUiService.clearAllOptionsAndMessages();
     }
}

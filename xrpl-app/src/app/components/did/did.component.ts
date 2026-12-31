import { OverlayModule } from '@angular/cdk/overlay';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, Component, computed, effect, inject, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { Wallet, WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { AppConstants } from '../../core/app.constants';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { JsonEditorComponent } from '../shared/json-editor/json-editor.component';
import { DidUtilService } from '../../services/did/did-util/did-util.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { DidTransactionOrchestratorService } from '../../services/did/did-transaction-orchestrator/did-transaction-orchestrator.service';
import { XrplTransactionService } from '../../services/xrpl-transactions/xrpl-transaction.service';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { ActivatedRoute } from '@angular/router';
import { DidStoreService } from '../../services/did/did-store/did-store.service';
import { DidViewModelService } from '../../services/did/did-view-model/did-view-model.service';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { DidSummaryComponent } from './ui-components/did-summary/did-summary.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { DID_TAB_META, DID_TABS } from './constants/did.ui';
import { DidTxConfig, DidTxType } from './constants/did.types';
import { DidDeleteComponent } from './tab/did-delete/did-delete.component';
import { DidSetComponent } from './tab/did-set/did-set.component';
import { DID_TAB } from './constants/did.constants';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { DidRequirementsInfoComponent } from './ui-components/did-requirements-info/did-requirements-info.component';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';

@Component({
     selector: 'app-did',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, ButtonTooltipComponent, ValidationErrorsComponent, OverlayModule, TransactionPreviewComponent, TransactionOptionsComponent, ExecutionTimeDisplayComponent, WarningMessageComponent, DidDeleteComponent, DidSetComponent],
     templateUrl: './did.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DidComponent extends WalletDestinationBase implements OnInit, AfterViewInit, OnDestroy {
     private didLoadSequence = 0;
     private didLoadedAddress = '';

     @ViewChild('didDocumentEditor') didDocumentEditor!: JsonEditorComponent;
     @ViewChild('uriEditor') uriEditor!: JsonEditorComponent;
     @ViewChild('didDataEditor') didDataEditor!: JsonEditorComponent;

     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     private readonly didTransactionOrchestratorService = inject(DidTransactionOrchestratorService);
     public readonly didUtilService = inject(DidUtilService);
     public readonly didStoreService = inject(DidStoreService);
     public readonly didViewModelService = inject(DidViewModelService);
     private readonly rightPanelService = inject(RightPanelService);
     public readonly didTabs = DID_TABS;
     public readonly tabMeta = DID_TAB_META;
     readonly didDrawerOpen = signal(false);
     readonly submissionErrors = signal<string[]>([]);

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }

     /** A DID belongs to the account that published it. This page only loads the selected wallet's own DID. */
     readonly roleValidationErrors = computed(() => {
          if (this.didViewModelService.activeTab() !== 'deleteDid') return [];
          if (!this.hasWallets() || this.isSummaryLoading()) return [];
          if (this.hasNoExistingDid()) return ['This wallet has no DID to delete. Only the account that owns a DID can delete it.'];
          return [];
     });

     readonly didFieldValidationErrors = computed(() => {
          if (this.didViewModelService.activeTab() !== 'setDid') return [];
          const errors: string[] = [];
          const fields: Array<[string, string, boolean]> = [
               ['DID Document', this.didStoreService.didDocumentData() ?? '', true],
               ['URI', this.didStoreService.uriData() ?? '', false],
               ['DID Data', this.didStoreService.didData() ?? '', true],
          ];
          const existing = this.didStoreService.existingDid()[0];
          const existingValues = existing ? [existing.DIDDocument, existing.URI, existing.Data].map((value: any) => !!value && value !== 'N/A') : [];
          let anyPresent = false;
          fields.forEach(([name, raw, mustBeObject], index) => {
               const value = raw.trim();
               if (!value) return;
               anyPresent = true;
               const bytes = new TextEncoder().encode(raw).length;
               if (bytes > 256) errors.push(`${name} is ${bytes} bytes. Each DID field is limited to 256 bytes.`);
               if (!mustBeObject) return;
               try {
                    const parsed = JSON.parse(value);
                    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) errors.push(`${name} must be a JSON object, not an array or a single value.`);
               } catch {
                    errors.push(`${name} is not valid JSON.`);
               }
          });
          if (!anyPresent) {
               const clearsExisting = existingValues.some(Boolean);
               if (!clearsExisting) errors.push('Enter at least one DID field: DID Document, URI, or DID Data.');
          }
          if ((this.didViewModelService.hasDidDataJsonError() || this.didViewModelService.hasDidDocumentJsonError()) && errors.length === 0) errors.push('Fix the JSON errors shown in the DID editor.');
          return errors;
     });

     readonly displayedValidationErrors = computed(() => [...new Set([...this.didFieldValidationErrors(), ...this.roleValidationErrors(), ...this.submissionErrors()])]);
     private didReturnFocus: HTMLElement | null = null;
     private didBodyOverflow: string | null = null;

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();
     }

     ngOnInit(): void {
          this.didViewModelService.activeTab.set('setDid');
          this.applyTabFromQueryParam(this.route, DID_TAB, tab => this.setTab(tab));
          this.setRightPanel();
     }

     ngOnDestroy() {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.didBodyOverflow !== null) document.body.style.overflow = this.didBodyOverflow;
     }

     ngAfterViewInit() {
          this.didViewModelService.setDidDataEditor(this.didDataEditor);
          void this.getDidForAccount();
     }

     private readonly retryDidLoadEffect = effect(() => {
          this.xrplService.connectionStatus$();
          if (!this.xrplService.isConnectionReady()) return;

          const address = this.walletManagerService.getSelectedWallet()?.classicAddress ?? '';
          if (address && this.didLoadedAddress !== address) {
               void this.getDidForAccount();
          }
     });

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          this.didViewModelService.activeTab();
          this.didStoreService.existingDid();
          this.isSummaryLoading();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });

     public canPerformAction = computed(() => {
          const idle = this.isIdle(); // from WalletDestinationBase
          if (!idle) return false;

          const tab = this.didViewModelService.activeTab();
          if (this.roleValidationErrors().length > 0) return false;

          if (tab === 'setDid') {
               return this.didViewModelService.allFieldsValid() || this.canClearExistingDidFields();
          }

          if (tab === 'deleteDid') {
               return this.didViewModelService.infoData()?.didCount! > 0;
          }

          return false;
     });

     hasNoExistingDid = computed(() => this.didStoreService.existingDid().length <= 0);

     /** Clearing a field that the existing DID has removes that field, so an update with cleared fields is allowed. */
     readonly canClearExistingDidFields = computed(() => {
          const existing = this.didStoreService.existingDid()[0];
          if (!existing) return false;
          const pairs: Array<[string, any]> = [
               [this.didStoreService.didDocumentData() ?? '', existing.DIDDocument],
               [this.didStoreService.uriData() ?? '', existing.URI],
               [this.didStoreService.didData() ?? '', existing.Data],
          ];
          return pairs.some(([value, previous]) => !value.trim() && !!previous && previous !== 'N/A') && this.didFieldValidationErrors().length === 0;
     });

     actionButtonText = computed(() => {
          if (this.isSummaryLoading()) return 'Loading DID...';
          const tab = this.didViewModelService.activeTab();
          if (tab === 'deleteDid') return 'Delete DID';
          return this.hasNoExistingDid() ? 'Set DID' : 'Update DID';
     });


     protected override clearStaleAccountData(): void {
          this.didStoreService.setField('existingDid', []);
          this.didLoadedAddress = '';
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.rightPanelService.resetFilters();
          this.didStoreService.setField('didDocumentData', '');
          this.didStoreService.setField('uriData', '');
          this.didStoreService.setField('didData', '');
          this.didStoreService.setField('didFieldsDirty', false);
          await this.getDidForAccount();
     }

     onWalletSelected(wallet: Wallet): void {
          this.selectWallet(wallet);
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;

          this.didStoreService.setField('didDocumentData', '');
          this.didStoreService.setField('uriData', '');
          this.didStoreService.setField('didData', '');
          this.didStoreService.setField('didFieldsDirty', false);
          this.currentWallet.set(wallet);
     }

     async setTab(tab: string): Promise<void> {
          if (!DID_TAB.includes(tab as any)) return;
          this.didViewModelService.activeTab.set(tab as DidTxType);
          this.submissionErrors.set([]);
          this.txUiService.clearAllOptionsAndMessages();
          this.setRightPanel();
     }

     openDidOperation(tab: string): void {
          if (!DID_TAB.includes(tab as any)) return;
          this.didViewModelService.activeTab.set(tab as DidTxType);
          this.submissionErrors.set([]);
          this.txUiService.clearAllOptionsAndMessages();
          this.txUiService.clearTxResultsHash();
          this.clearExecutionTime();
          this.openDidDrawer();
          if (this.hasWallets() && !this.didDrawerOpen()) void this.getDidForAccount(false);
     }

     openDidDrawer(): void {
          if (typeof document !== 'undefined' && !this.didDrawerOpen()) {
               this.didReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.didBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.didDrawerOpen.set(true);
     }

     closeDidDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.didDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.didBodyOverflow !== null) {
               document.body.style.overflow = this.didBodyOverflow;
               this.didBodyOverflow = null;
          }
          const target = this.didReturnFocus;
          this.didReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          return this.tabMeta[this.didViewModelService.activeTab()]?.title || 'DID Transaction';
     }

     operationDescription(): string {
          return this.tabMeta[this.didViewModelService.activeTab()]?.desc || 'Configure this DID operation.';
     }

     async getDidForAccount(forceRefresh = false): Promise<void> {
          const address = this.walletManager.getSelectedWallet()?.classicAddress ?? '';
          const sequence = ++this.didLoadSequence;
          let prePopulated = false;

          if (forceRefresh || (this.didLoadedAddress && this.didLoadedAddress !== address)) {
               this.didStoreService.setField('existingDid', []);
          }
          if (!forceRefresh) {
               prePopulated = this.tryPrePopulateFromCache(address);
          }

          if (!this.connectionGuard.isConnectionReady()) {
               this.isSummaryLoading.set(false);
               return;
          }

          this.isSummaryLoading.set(prePopulated ? false : true);
          await this.measure('getDidForAccount', true, async () => {
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();
               this.txUiService.resetCurrentStepToIdle();

               try {
                    if (!this.walletManagerService.ensureWalletSelected()) return;

                    const envPromise = this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    const timeoutPromise = new Promise<never>((_, reject) => {
                         setTimeout(() => reject(new Error('Timed out loading DID data.')), 10_000);
                    });
                    const env = await Promise.race([envPromise, timeoutPromise]);
                    if (!env) throw new Error('Unable to get environment.');
                    if (sequence !== this.didLoadSequence || this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;

                    await this.refreshAccountObject(env);
                    this.updateSharedObjectsStore(env);
                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
                    this.didLoadedAddress = address;
               } catch (error: any) {
                    if (sequence !== this.didLoadSequence || this.walletManagerService.getSelectedWallet()?.classicAddress !== address) return;
                    console.error('Error in getDidForAccount:', error);
                    this.toastService.error(error.message || 'Error getting did detail', AppConstants.TOAST.ERROR);
               } finally {
                    if (sequence === this.didLoadSequence) {
                         this.isSummaryLoading.set(false);
                         this.txUiService.resetCurrentStepToIdle();
                    }
               }
          });
     }

     async performAction(): Promise<void> {
          const currentTab = this.didViewModelService.activeTab();
          const wallet = this.currentWallet();
          this.submissionErrors.set([]);

          if (!wallet?.classicAddress && !wallet?.address) {
               this.reportPageError('No wallet selected.');
               return;
          }
          if (this.roleValidationErrors().length > 0) {
               this.reportPageError(this.roleValidationErrors()[0]);
               return;
          }
          if (currentTab === 'setDid' && this.didFieldValidationErrors().length > 0) {
               this.reportPageError(this.didFieldValidationErrors()[0]);
               return;
          }
          if (currentTab === 'setDid' && !this.canPerformAction()) {
               this.reportPageError('Enter at least one valid DID field.');
               return;
          }
          if (currentTab === 'deleteDid' && this.hasNoExistingDid()) {
               this.reportPageError('This wallet has no DID to delete.');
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
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);
               this.reportPageError(err?.message || 'Failed to prepare transaction environment.');
               return;
          }

          const didState = this.didStoreService.getAll();
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();

          const config: DidTxConfig = {
               did: didState,
               account: accountState,
               txOptions: txOptionsState,
               wallet: wallet,
               preFetchedEnv: env,
               extra: {},
          };

          const txResult = await this.withPerf<{ success: boolean; hash?: string; error?: string } | null>('performAction', async () => {
               try {
                    return await this.didTransactionOrchestratorService.executeDidTx(currentTab, config);
               } catch (error: any) {
                    console.error(`[${currentTab}] execution failed:`, error);
                    const errorMessage = error.message || 'Unexpected error when submitting transaction.';
                    this.reportPageError(errorMessage);
                    return null;
               }
          });

          if (!txResult) {
               if (this.submissionErrors().length === 0) this.reportPageError('Unexpected error when submitting transaction.');
               return;
          }

          if (!txResult.success) {
               this.reportPageError(txResult.error || 'The DID transaction did not succeed.');
               return;
          }

          if (!this.xrplTxOptionsStore.isSimulateEnabled()) {
               await this.refreshDidAfterTransaction(env.wallet);
               this.clearInputFields();
          }

          this.txUiService.resetCurrentStepToIdle();
     }

     private async refreshDidAfterTransaction(wallet: any): Promise<void> {
          const env = await this.txEnvironmentService.prepareTxEnvironment({
               includeAccountObject: true,
               forceRefresh: true,
          });
          this.refreshAccountObject(env);
          this.updateSharedObjectsStore(env);
          this.acccountDataService.refreshUiState(wallet, env.accountInfo ?? null, env.accountObjects);
     }

     protected override handleCachedAccountObjects(accountObjects: any, _address: string): void {
          if (!this.canApplyAccountData(_address)) return;
          this.rememberDisplayedAccount(_address);
          this.didUtilService.getExistingDid(accountObjects);
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          this.didUtilService.getExistingDid(env.accountObjects);
     }

     get hideMainButtonSection(): boolean {
          const tab = this.didViewModelService.activeTab();
          return tab === 'deleteDid' && this.hasNoExistingDid();
     }

     getButtonTooltip(): string {
          if (!this.connectionGuard.isConnectionReady()) {
               return 'Connection not ready. Please wait.';
          }

          if (!this.isIdle() || !this.hasWallets()) {
               return 'Please wait or select a wallet';
          }

          const tab = this.didViewModelService.activeTab();

          if (!this.canPerformAction()) {
               if (tab === 'setDid') {
                    return this.didFieldValidationErrors()[0] || 'Enter at least one valid DID field: DID Document, URI, or DID Data.';
               }
               if (tab === 'deleteDid') {
                    return 'This wallet has no DID to delete';
               }
          }

          return '';
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: DidSummaryComponent,
               summaryInputs: {
                    info: this.didViewModelService.infoData(),
                    infoPanelExpanded: signal(true),
                    resetTrigger: this.rightPanelService.resetTrigger(),
                    loading: this.isSummaryLoading(),
               },

               mainComponent: DidRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.didViewModelService.activeTab,
               },
          });
     }

     protected clearInputFields(): void {
          this.submissionErrors.set([]);
          this.didStoreService.clearDidFields();
     }
}

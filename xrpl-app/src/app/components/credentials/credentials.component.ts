import { OverlayModule } from '@angular/cdk/overlay';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, effect, inject, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import * as xrpl from 'xrpl';
import { AppConstants } from '../../core/app.constants';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { Wallet, WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { SelectItem } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { CredentialTransactionOrchestratorService } from '../../services/credentials/credential-transaction-orchestrator/credential-transaction-orchestrator.service';
import { CredentialUtilService } from '../../services/credentials/credential-util/credential-util.service';
import { ActivatedRoute } from '@angular/router';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { XrplDateService } from '../../core/xrpl-date.service';
import { CredentialStore } from '../../services/credentials/credential-store/credential-store.service';
import { CredentialViewModelService } from '../../services/credentials/credential-view-model/credential-view-model.service';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { CredentialsSummaryComponent } from './ui-components/credential-summary/credentials-summary.component';
import { CredentialDeleteComponent } from './tab/credential-delete/credential-delete.component';
import { CredentialVerifyComponent } from './tab/credential-verify/credential-verify.component';
import { CredentialCreateComponent } from './tab/credential-create/credential-create.component';
import { CredentialAcceptComponent } from './tab/credential-accept/credential-accept.component';
import { NgIcon } from '@ng-icons/core';
import { CREDENTIAL_TAB_META, CREDENTIAL_TABS } from './constants/credential.ui';
import { CredentialActionTypes, CredentialItem, CredentialItemVm, CredentialTxConfig } from './constants/credential.types';
import { CREDENTIAL_REGEX, CREDENTIAL_TAB } from './constants/credential.constants';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { CredentialRequirementsInfoComponent } from './ui-components/credential-requirements-info/credential-requirements-info.component';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';
import { FieldHelperComponent } from '../shared/field-helper/field-helper.component';
import { TransactionOptionsSectionComponent } from '../shared/transaction-options-section/transaction-options-section.component';

@Component({
     selector: 'app-credentials',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, NgIcon, OverlayModule, ButtonTooltipComponent, ValidationErrorsComponent, TransactionPreviewComponent, TransactionOptionsComponent, TransactionOptionsSectionComponent, FieldHelperComponent, ExecutionTimeDisplayComponent, WarningMessageComponent, CredentialDeleteComponent, CredentialVerifyComponent, CredentialCreateComponent, CredentialAcceptComponent],
     templateUrl: './credentials.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateCredentialsComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     @ViewChild(CredentialCreateComponent) private credentialCreateComponent?: CredentialCreateComponent;
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     private readonly credentialTransactionOrchestratorService = inject(CredentialTransactionOrchestratorService);
     public readonly transactionUiService = inject(TransactionUiService);
     public readonly xrplDateService = inject(XrplDateService);
     public readonly credentialUtilService = inject(CredentialUtilService);
     public readonly credentialStore = inject(CredentialStore);
     public readonly credentialViewModelService = inject(CredentialViewModelService);
     private readonly rightPanelService = inject(RightPanelService);
     public readonly credentialTabs = CREDENTIAL_TABS;
     public readonly tabMeta = CREDENTIAL_TAB_META;
     public canCreateCredential = signal(false);
     public resetCredentialValidation = signal(0);
     public credentialValidationErrors = signal<string[]>([]);
     /** Submit and transaction errors for the open operation. Kept apart so tab validation updates do not erase them. */
     public readonly submissionErrors = signal<string[]>([]);

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }

     private walletAddress(): string {
          const wallet = this.currentWallet();
          return wallet?.classicAddress || wallet?.address || '';
     }

     private credentialExpired(credential: any): boolean {
          return !!credential && this.credentialUtilService.isCredentialExpired(credential);
     }

     private selectedCredential(): any {
          const selected = this.credentialStore.selectedCredentials();
          const id = this.credentialStore.credentialID();
          if (selected && (!id || selected.index === id)) return selected;
          return this.credentialViewModelService.workspaceCredentials().find(c => c.index === id) ?? null;
     }

     /** Credentials issued to this wallet that are still waiting for acceptance and have not expired. */
     readonly acceptableCredentials = computed(() => {
          const wallet = this.walletAddress();
          if (!wallet) return [];
          return this.credentialViewModelService.workspaceCredentials().filter(c => c.Subject === wallet && !c.accepted && !c.expired);
     });

     readonly deletableCredentials = computed(() => {
          const wallet = this.walletAddress();
          if (!wallet) return [];
          return this.credentialViewModelService.workspaceCredentials().filter(c => c.Issuer === wallet || c.Subject === wallet || c.expired);
     });

     readonly verifiableCredentials = computed(() => this.credentialViewModelService.workspaceCredentials());

     private credentialDataReady(): boolean {
          return this.hasWallets() && !this.isSummaryLoading();
     }

     readonly showAcceptAction = computed(() => !this.credentialDataReady() || this.acceptableCredentials().length > 0);
     readonly showDeleteAction = computed(() => !this.credentialDataReady() || this.deletableCredentials().length > 0);
     readonly showVerifyAction = computed(() => !this.credentialDataReady() || this.verifiableCredentials().length > 0);

     readonly credentialRoleNotes = computed(() => {
          if (!this.credentialDataReady()) return [];
          const notes: string[] = [];
          const all = this.credentialViewModelService.workspaceCredentials();
          if (this.acceptableCredentials().length === 0) {
               const pendingExpired = all.some(c => c.Subject === this.walletAddress() && !c.accepted && c.expired);
               notes.push(pendingExpired ? 'Accept is hidden because the credentials waiting for this wallet have expired. An expired credential cannot be accepted; the issuer or the subject can delete it.' : 'Accept is hidden because no credential issued to this wallet is waiting for acceptance. Only the subject of a credential can accept it.');
          }
          if (this.deletableCredentials().length === 0) {
               notes.push('Delete is hidden because this wallet has no credentials. The issuer or the subject can delete a credential, and anyone can delete one after it expires.');
          }
          return notes;
     });

     credentialRoleLabel(credential: any): string {
          const wallet = this.walletAddress();
          const issuer = credential?.Issuer === wallet;
          const subject = credential?.Subject === wallet;
          if (issuer && subject) return 'You are the issuer and the subject';
          if (issuer) return 'You are the issuer';
          if (subject) return 'You are the subject';
          return '';
     }

     canAcceptCredential(credential: any): boolean {
          return credential?.Subject === this.walletAddress() && !credential?.accepted && !credential?.expired;
     }

     canDeleteCredential(credential: any): boolean {
          const wallet = this.walletAddress();
          return !!wallet && (credential?.Issuer === wallet || credential?.Subject === wallet || !!credential?.expired);
     }

     /** Reasons the active wallet cannot perform the open operation, based on ledger data. */
     readonly roleValidationErrors = computed(() => {
          if (!this.credentialDataReady()) return [];
          const tab = this.credentialViewModelService.activeTab();
          const wallet = this.walletAddress();
          const selected = this.selectedCredential();

          if (tab === 'acceptCredential') {
               if (this.acceptableCredentials().length === 0 && !selected) {
                    return ['No credential issued to this wallet is waiting for acceptance. Only the subject of a credential can accept it, and only before it expires.'];
               }
               if (!selected) return [];
               if (selected.Subject !== wallet) return ['Only the subject of a credential can accept it. This wallet is not the subject of the selected credential.'];
               if (selected.accepted ?? this.credentialUtilService.isCredentialAccepted(selected)) return ['This credential has already been accepted.'];
               if (this.credentialExpired(selected)) return ['This credential has expired and cannot be accepted. The issuer or the subject can delete it.'];
               return [];
          }

          if (tab === 'deleteCredential') {
               if (this.deletableCredentials().length === 0 && !selected) {
                    return ['This wallet has no credentials to delete. The issuer or the subject can delete a credential, and anyone can delete one after it expires.'];
               }
               if (!selected) return [];
               if (selected.Issuer !== wallet && selected.Subject !== wallet && !this.credentialExpired(selected)) {
                    return ['Only the issuer or the subject can delete this credential until it expires.'];
               }
               return [];
          }

          if (tab === 'verifyCredential' && this.verifiableCredentials().length === 0 && !selected) {
               return ['This wallet has no credentials to verify.'];
          }

          return [];
     });

     readonly displayedValidationErrors = computed(() => [...new Set([...this.credentialValidationErrors(), ...this.roleValidationErrors(), ...this.submissionErrors()])]);
     public credentialValidationTitle = computed(() => {
          switch (this.credentialViewModelService.activeTab()) {
               case 'acceptCredential':
                    return 'Credential accept validation issues:';
               case 'verifyCredential':
                    return 'Credential verify validation issues:';
               case 'deleteCredential':
                    return 'Credential delete validation issues:';
               default:
                    return 'Credential create validation issues:';
          }
     });
     public activeTabForRequirements = computed(() => this.credentialViewModelService.activeTab());
     public lastIntendedDestination = signal<string>('');
     readonly credentialDrawerOpen = signal(false);
     readonly showOptionalFieldsHelper = signal(false);
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     private credentialReturnFocus: HTMLElement | null = null;
     private credentialBodyOverflow: string | null = null;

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
     }

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, CREDENTIAL_TAB, tab => this.setTab(tab));
          this.transactionDropdownService.loadCustomDestinations();
          this.txUiService.wantsOptions.set(false);

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.credentialBodyOverflow !== null) document.body.style.overflow = this.credentialBodyOverflow;
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.submissionErrors.set([]);
          this.rightPanelService.resetFilters();
          await this.getCredentialsForAccount(false);
     }

     canSelectCredential(cred: any): boolean {
          const wallet = this.currentWallet();
          if (!wallet) return false;

          const tab = this.credentialViewModelService.activeTab();
          if (tab === 'createCredential') return false;
          return true;
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');
     }

     trackByCredentialIndex(_index: number, cred: CredentialItem) {
          return cred.index;
     }

     async setTab(tab: string): Promise<void> {
          if (!CREDENTIAL_TAB.includes(tab as any)) return;
          this.credentialValidationErrors.set([]);
          this.submissionErrors.set([]);
          this.credentialViewModelService.activeTab.set(tab as CredentialActionTypes);
          this.resetCredentialValidation.update(value => value + 1);
          this.clearInputFields();
          if (this.hasWallets()) await this.getCredentialsForAccount();
     }

     openCredentialOperation(tab: string, credential?: CredentialItemVm): void {
          if (!CREDENTIAL_TAB.includes(tab as any)) return;
          this.credentialValidationErrors.set([]);
          this.submissionErrors.set([]);
          this.credentialViewModelService.activeTab.set(tab as CredentialActionTypes);
          this.resetCredentialValidation.update(value => value + 1);
          this.clearInputFields();
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          if (credential) this.selectCredential(credential, 'list');
          this.openCredentialDrawer();
          if (this.hasWallets() && !credential) void this.getCredentialsForAccount(false);
     }

     openCredentialDrawer(): void {
          if (typeof document !== 'undefined' && !this.credentialDrawerOpen()) {
               this.credentialReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.credentialBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.credentialDrawerOpen.set(true);
     }

     closeCredentialDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.credentialDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.credentialBodyOverflow !== null) {
               document.body.style.overflow = this.credentialBodyOverflow;
               this.credentialBodyOverflow = null;
          }
          const target = this.credentialReturnFocus;
          this.credentialReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          return this.tabMeta[this.credentialViewModelService.activeTab()]?.title || 'Credential Transaction';
     }

     operationDescription(): string {
          return this.tabMeta[this.credentialViewModelService.activeTab()]?.desc || 'Configure this credential operation.';
     }

     toggleOptionalFieldsHelper(): void {
          this.showOptionalFieldsHelper.update(value => !value);
     }

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }): void {
          this.credentialCreateComponent?.onOptionsValidationChange(validation);
     }

     public canPerformAction = computed(() => {
          const tab = this.credentialViewModelService.activeTab();
          const idle = this.isIdle();
          if (!idle || !this.hasWallets()) return false;

          switch (tab) {
               case 'createCredential':
                    return this.canCreateCredential(); // uses validation from Create component

               case 'acceptCredential':
               case 'deleteCredential':
               case 'verifyCredential':
                    if (this.roleValidationErrors().length > 0) return false;
                    return !!this.credentialStore.credentialID(); // just needs a selection

               default:
                    return false;
          }
     });

     async getCredentialsForAccount(forceRefresh = false): Promise<void> {
          const address = this.walletManager.getSelectedWallet()?.classicAddress ?? '';
          this.isSummaryLoading.set(true);
          if (this.credentialStore.loadedAddress() && this.credentialStore.loadedAddress() !== address) {
               this.clearStaleAccountData();
          }
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('getCredentialsForAccount', true, async () => {
               // Reset all fields and options
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();
               this.txUiService.resetCurrentStepToIdle();
               this.credentialStore.resetCredentailFields();

               if (!this.walletManagerService.ensureWalletSelected()) {
                    this.isSummaryLoading.set(false);
                    return;
               }

               try {
                    const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    if (!env) throw new Error('Unable to get environment.');
                    if (this.walletManagerService.getSelectedWallet()?.classicAddress !== env.wallet.classicAddress) return;

                    this.refreshAccountObject(env);
                    this.updateSharedObjectsStore(env);
                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
               } catch (error: any) {
                    console.error('Error getting credential detail: ', error);
                    this.toastService.error(error.message || 'Error getting credential detail', AppConstants.TOAST.ERROR);
               } finally {
                    this.isSummaryLoading.set(false);
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     async performAction(): Promise<void> {
          const currentTab = this.credentialViewModelService.activeTab();
          const wallet = this.currentWallet();
          this.submissionErrors.set([]);

          if (this.roleValidationErrors().length > 0) {
               this.reportPageError(this.roleValidationErrors()[0]);
               return;
          }

          if (currentTab === 'verifyCredential') {
               await this.handleVerifyCredential();
               return;
          }

          let subjectDestination: string | undefined;
          if (currentTab === 'createCredential') {
               // The subject check used to run only when no subject was stored, so a stored subject skipped validation.
               const storedSubject = this.credentialStore.subject()?.trim() ?? '';
               if (storedSubject) this.selectedDestinationAddress.set(storedSubject);
               if (storedSubject && storedSubject === this.walletAddress() && !this.destinationSearchQuery()?.trim()) {
                    // Self-issued credential: the shared destination handling clears an address that equals the active wallet.
                    subjectDestination = storedSubject;
               } else {
                    subjectDestination = this.transactionDropdownService.getFinalDestinationAddress(this.selectedDestinationAddress, this.destinationSearchQuery);
               }
               if (!subjectDestination && storedSubject && storedSubject === this.walletAddress()) subjectDestination = storedSubject;
               if (!subjectDestination || !xrpl.isValidAddress(subjectDestination)) {
                    this.reportPageError('Enter a valid subject address. The subject is the account the credential is issued to.');
                    return;
               }
               if (subjectDestination !== this.walletAddress()) this.selectedDestinationAddress.set(subjectDestination);
               this.credentialStore.setField('subject', subjectDestination);
          }

          if ((currentTab === 'acceptCredential' || currentTab === 'deleteCredential') && !this.credentialStore.credentialID()) {
               // this.toastService.error('No credential selected.', AppConstants.TOAST.ERROR);
               this.reportPageError(currentTab === 'deleteCredential' ? 'Select the credential to delete.' : 'Select the credential to accept.');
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
                    ...(currentTab === 'createCredential' ? { destinationAddress: subjectDestination } : {}),
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);
               // this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
               this.reportPageError(err?.message || 'Failed to prepare transaction environment.');
               return;
          }

          const credentialState = this.credentialStore.getAll();
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();

          const config: CredentialTxConfig = {
               credential: credentialState,
               account: accountState,
               txOptions: txOptionsState,
               wallet: wallet,
               preFetchedEnv: env,
               extra: {},
          };

          const txResult = await this.withPerf<{ success: boolean; hash?: string; error?: string } | null>('performAction', async () => {
               try {
                    switch (currentTab) {
                         case 'createCredential':
                              return await this.credentialTransactionOrchestratorService.executeCredentialTx('createCredential', config);
                              break;
                         case 'acceptCredential':
                              return await this.credentialTransactionOrchestratorService.executeCredentialTx('acceptCredentials', config);
                              break;
                         case 'deleteCredential':
                              return await this.credentialTransactionOrchestratorService.executeCredentialTx('deleteCredentials', config);
                    }
                    return null;
               } catch (error: any) {
                    console.error(`[${currentTab}] execution failed:`, error);
                    // this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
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
               this.reportPageError(txResult.error || 'The credential transaction did not succeed.');
               this.txUiService.resetCurrentStepToIdle();
               return;
          }

          const successFullTx: boolean = await this.handleTxResult(txResult, env.client, env.wallet, subjectDestination, this.credentialStore.credentialIssuer(), '');
          if (successFullTx && !this.xrplTxOptionsStore.isSimulateEnabled()) {
               if (currentTab === 'createCredential' || currentTab === 'acceptCredential' || currentTab === 'deleteCredential') {
                    this.clearInputFields();
               }
          }
          if (currentTab === 'deleteCredential' && successFullTx && !this.xrplTxOptionsStore.isSimulateEnabled()) {
               this.credentialStore.resetCredentialIdDropDown();
          }

          this.txUiService.resetCurrentStepToIdle();
     }

     private async handleVerifyCredential(): Promise<boolean> {
          if (!this.walletManagerService.ensureWalletSelected()) return false;

          let env: any;
          try {
               env = await this.txEnvironmentService.prepareTxEnvironment({ includeAccountInfo: true, includeLedgerInfo: true });
          } catch (error: any) {
               this.reportPageError(error?.message || 'Failed to prepare the ledger connection for verification.');
               return false;
          }
          const { client, ledgerInfo } = env;

          if (!this.credentialStore.credentialID() || !this.credentialStore.credentialType()) {
               this.reportPageError('Select a credential to verify.');
               return false;
          }

          const selected = this.credentialStore.selectedCredentials();
          if (!selected) {
               this.reportPageError('Select a credential to verify.');
               return false;
          }

          // Encode credential type
          const credentialTypeHex = xrpl.convertStringToHex(selected.CredentialType ?? '').toUpperCase();
          console.info(`Raw credential_type: ${selected.CredentialType ?? ''}, Encoded: ${credentialTypeHex}`);

          if (credentialTypeHex.length % 2 !== 0 || !CREDENTIAL_REGEX.test(credentialTypeHex)) {
               this.reportPageError('The credential type of the selected credential could not be read from the ledger data.');
               return false;
          }

          const ledgerEntryRequest = {
               command: 'ledger_entry',
               credential: {
                    subject: selected.Subject ?? '',
                    issuer: selected.Issuer,
                    credential_type: credentialTypeHex,
               },
               ledger_index: 'validated',
          };

          console.info('Looking up credential...', ledgerEntryRequest);
          this.txUiService.clearTxResultSignal();

          let xrplResponse;

          try {
               xrplResponse = await client.request(ledgerEntryRequest as any);
          } catch (error: any) {
               if (error.data?.error === 'entryNotFound') {
                    console.info('Credential was not found');
                    this.reportPageError('Credential not found on the ledger. It may have been deleted.');
                    return false;
               }

               this.reportPageError(`Failed to check credential: ${error.message || 'Unknown error'}`);
               return false;
          }

          this.txUiService.setTxResultSignal(xrplResponse.result);

          const credential = (xrplResponse.result as any).node;
          console.info('Found credential:', credential);

          // Accepted check
          if (!(credential.Flags & AppConstants.LSF_ACCEPTED)) {
               console.info('Credential is not accepted.');
               this.reportPageError('Credential is not verified: the subject has not accepted it yet.');
               return false;
          }

          if (credential.Expiration) {
               if (this.xrplDateService.isExpired(credential.Expiration, ledgerInfo.currentRippleTime)) {
                    console.info('Credential is verified but has expired.');
                    this.reportPageError('Credential was accepted but has expired, so it is no longer valid.');
                    return false;
               }

               const expirationISO = this.xrplDateService.rippleToISO(credential.Expiration);
               console.info(`Credential expires at: ${expirationISO}`);
          }

          console.info('Credential is verified.');
          this.toastService.success('Credential is verified.', AppConstants.TOAST.SUCCESS, false);

          return true;
     }

     protected override clearStaleAccountData(): void {
          this.credentialStore.setField('existingCredentials', []);
          this.credentialStore.setField('subjectCredentials', []);
          this.credentialStore.setField('loadedAddress', '');
          this.credentialStore.resetCredentailFields();
     }

     protected override handleCachedAccountObjects(accountObjects: any, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.credentialStore.setField('existingCredentials', this.credentialUtilService.parseIssuedCredentials(accountObjects, address));
          this.credentialStore.setField('subjectCredentials', this.credentialUtilService.parseSubjectCredentials(accountObjects, address));
          this.credentialStore.setField('loadedAddress', address);
          this.rememberDisplayedAccount(address);
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          const address = env?.wallet?.classicAddress;
          if (!this.canApplyAccountData(address)) return;
          this.credentialStore.setField('existingCredentials', this.credentialUtilService.parseIssuedCredentials(env.accountObjects, address));
          this.credentialStore.setField('subjectCredentials', this.credentialUtilService.parseSubjectCredentials(env.accountObjects, address));
          this.credentialStore.setField('loadedAddress', address);
          this.rememberDisplayedAccount(address);
     }

     private setRightPanel(): void {
          const currentTab = this.credentialViewModelService.activeTab();
          const credentialVm = this.credentialViewModelService.credentialVm();

          this.rightPanelService.setPanel({
               mainComponent: CredentialRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
               },

               summaryComponent: CredentialsSummaryComponent,
               summaryInputs: {
                    wallet: this.currentWallet(),
                    view: {
                         walletName: this.currentWallet()?.name || 'Selected wallet',
                         summaryMessage: this.credentialViewModelService.summaryMessage(currentTab),
                    },
                    creds: credentialVm,
                    credsLength: credentialVm.list?.length || 0,
                    tab: currentTab,
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },
               summaryLabel: () => {
                    const vm = this.credentialViewModelService.credentialVm();
                    const count = vm.list?.length || 0;
                    return `${count} ${count === 1 ? 'Credential' : 'Credentials'}`;
               },
          });
     }

     onCanCreateCredentialChange(isValid: boolean) {
          this.canCreateCredential.set(isValid);
     }

     handleSearchQueryChange(query: string) {
          this.destinationSearchQuery.set(query);
          this.credentialStore.setField('credentialIdSearchQuery', query);
     }

     handleDestinationChange(item: SelectItem | null) {
          const addr = item?.id || '';
          this.selectedDestinationAddress.set(addr);
          this.credentialStore.setField('subject', addr);
     }

     onCredentialSelected(cred: CredentialItemVm) {
          this.selectCredential(cred, 'list');
     }

     selectCredential(item: SelectItem | CredentialItem | null, source: 'dropdown' | 'list' = 'list') {
          const activeTab = this.credentialViewModelService.activeTab();
          const walletVm = this.walletManager.walletVm();
          const walletAddress = walletVm?.address;

          this.credentialUtilService.selectCredential(item, activeTab, walletAddress, source);

          // Only UI-specific behavior stays here
          if (source === 'list' && activeTab !== 'createCredential') {
               this.infoPanelExpanded.set(false);
          }
     }

     getButtonTooltip(): string {
          if (!this.connectionGuard.isConnectionReady()) {
               return 'Connection not ready. Please wait.';
          }

          if (!this.isIdle() || !this.hasWallets()) {
               return 'Please wait or select a wallet';
          }

          const tab = this.credentialViewModelService.activeTab();

          if (!this.canPerformAction()) {
               if (tab === 'createCredential') {
                    return 'Subject and Credential Type are required';
               }
               if (this.roleValidationErrors().length > 0) return this.roleValidationErrors()[0];
               return 'Select a credential';
          }

          if (tab === 'acceptCredential' && this.credentialViewModelService.selectedCredentialIsExpired?.()) {
               return 'Cannot accept expired credential.';
          }

          return '';
     }

     protected clearInputFields(): void {
          this.resetCredentialValidation.update(value => value + 1);
          this.credentialValidationErrors.set([]);
          this.submissionErrors.set([]);
          this.credentialUtilService.clearInputFields();
          this.selectedDestinationAddress.set('');
          this.destinationSearchQuery.set('');
     }
}

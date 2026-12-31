import { OverlayModule } from '@angular/cdk/overlay';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import * as xrpl from 'xrpl';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AppConstants } from '../../core/app.constants';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { Wallet, WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { SelectItem } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { PermissionedDomainUtilService } from '../../services/permissioned-domain/permissioned-domain-util/permissioned-domain-util.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { XrplTransactionService } from '../../services/xrpl-transactions/xrpl-transaction.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { PermissionedDomainOrchestratorService } from '../../services/permissioned-domain/permissioned-domain-orchestrator/permissioned-domain-orchestrator.service';
import { ActivatedRoute } from '@angular/router';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { CredentialViewModelService } from '../../services/credentials/credential-view-model/credential-view-model.service';
import { PermissionedDomainViewModelService } from '../../services/permissioned-domain/permissioned-domain-view-model/permissioned-domain-view-model.service';
import { CredentialUtilService } from '../../services/credentials/credential-util/credential-util.service';
import { PermissionedDomainStoreService } from '../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { PermissionedDomainsSummaryComponent } from './ui-components/permissioned-domain-summary/permissioned-domains-summary.component';
import { PERMISSION_DOMAIN_TAB_META, PERMISSION_DOMAIN_TABS } from './constants/permissioned-domain.ui';
import { PermissionDomainConfig } from './constants/permissioned-domain.types';
import { PermissionDomainDeleteFormComponent } from './tab/permission-domain-delete-form/permission-domain-delete-form.component';
import { PermissionDomainSetFormComponent } from './tab/permission-domain-set-form/permission-domain-set-form.component';
import { PERMISSION_DOMAIN_TAB, PermissionDomainActionTypes } from './constants/permissioned-domain.constants';
import { CredentialStore } from '../../services/credentials/credential-store/credential-store.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { PermissionedDomainRequirementsInfoComponent } from './ui-components/permissioned-domain-requirements-info/permissioned-domain-requirements-info.component';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';

@Component({
     selector: 'app-permissioned-domain',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, ButtonTooltipComponent, ValidationErrorsComponent, OverlayModule, TransactionPreviewComponent, TransactionOptionsComponent, ExecutionTimeDisplayComponent, WarningMessageComponent, PermissionDomainDeleteFormComponent, PermissionDomainSetFormComponent],
     templateUrl: './permissioned-domain.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PermissionedDomainComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     @ViewChild('setForm') setFormComponent!: PermissionDomainSetFormComponent;
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly permissionedDomainUtilService = inject(PermissionedDomainUtilService);
     public readonly permissionedDomainOrchestratorService = inject(PermissionedDomainOrchestratorService);
     public readonly credentialUtilService = inject(CredentialUtilService);
     public readonly credentialViewModelService = inject(CredentialViewModelService);
     public readonly permissionedDomainViewModelService = inject(PermissionedDomainViewModelService);
     public readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     public readonly credentialStore = inject(CredentialStore);
     private readonly rightPanelService = inject(RightPanelService);
     public readonly permisisonDoaminTabs = PERMISSION_DOMAIN_TABS;
     public readonly tabMeta = PERMISSION_DOMAIN_TAB_META;
     readonly validationErrors = signal<string[]>([]);
     readonly submissionErrors = signal<string[]>([]);

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }

     /** Only the account that created a Permissioned Domain can update or delete it. This page lists only domains owned by the selected wallet. */
     readonly roleValidationErrors = computed(() => {
          if (!this.hasWallets() || this.isSummaryLoading()) return [];
          const tab = this.permissionedDomainViewModelService.activeTab();
          const isUpdate = tab === 'setPermissionedDomain' && this.permissionedDomainStoreService.domainMode() === 'update';
          if (tab !== 'deletePermissionedDomain' && !isUpdate) return [];
          if (this.permissionedDomainStoreService.createdPermissionedDomains().length === 0) {
               return [`This wallet does not own any Permissioned Domains to ${tab === 'deletePermissionedDomain' ? 'delete' : 'update'}. Only the account that created a domain can change or delete it.`];
          }
          return [];
     });

     readonly displayedValidationErrors = computed(() => [...new Set([...this.validationErrors(), ...this.roleValidationErrors(), ...this.submissionErrors()])]);

     canSetPermissionDomainForm = signal(false);
     activeTabForRequirements = computed(() => this.permissionedDomainViewModelService.activeTab());
     readonly summaryExpanded = signal<boolean>(false);
     readonly domainDrawerOpen = signal(false);
     private domainReturnFocus: HTMLElement | null = null;
     private domainBodyOverflow: string | null = null;

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();
     }

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, ['deletePermissionedDomain'] as const, tab => this.setTab(tab));
          this.transactionDropdownService.loadCustomDestinations();
          this.permissionedDomainUtilService.clearFields();
          this.txUiService.wantsOptions.set(false);

          // Initial setup
          this.setRightPanel();

          // Force load credentials
          // if (this.hasWallets()) {
          //      this.getPermissionedDomainForAccount(true);
          // }
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.domainBodyOverflow !== null) document.body.style.overflow = this.domainBodyOverflow;
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });


     protected override clearStaleAccountData(): void {
          this.permissionedDomainStoreService.setField('createdPermissionedDomains', []);
          this.permissionedDomainStoreService.setField('createdDomains', []);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.rightPanelService.resetFilters();
          await this.getPermissionedDomainForAccount(false);
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          this.accountConfiguratorStoreService.resetAll();
          this.permissionedDomainUtilService.clearFields();
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');
     }

     async setTab(tab: string): Promise<void> {
          if (!PERMISSION_DOMAIN_TAB.includes(tab as any)) return;
          this.validationErrors.set([]);
          this.submissionErrors.set([]);
          this.permissionedDomainUtilService.clearFields();
          this.permissionedDomainViewModelService.activeTab.set(tab as PermissionDomainActionTypes);
          this.clearInputFields();
          if (this.hasWallets()) await this.getPermissionedDomainForAccount();
     }

     openDomainOperation(tab: string, domain?: any, mode: 'create' | 'update' = 'create'): void {
          if (!PERMISSION_DOMAIN_TAB.includes(tab as any)) return;
          this.validationErrors.set([]);
          this.submissionErrors.set([]);
          this.permissionedDomainViewModelService.activeTab.set(tab as PermissionDomainActionTypes);
          this.clearInputFields();
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          if (domain) {
               if (tab === 'setPermissionedDomain') {
                    this.permissionedDomainStoreService.setField('domainMode', 'update');
                    // The update form and transaction use domainId. Without it the submit would create a new domain instead.
                    this.permissionedDomainStoreService.setField('domainId', domain.index);
               }
               this.selectPermissionedDomainFromList(domain);
          } else if (tab === 'setPermissionedDomain') {
               this.permissionedDomainStoreService.setField('domainMode', mode);
          }
          this.openDomainDrawer();
          if (this.hasWallets() && !domain) void this.getPermissionedDomainForAccount(false);
     }

     openDomainDrawer(): void {
          if (typeof document !== 'undefined' && !this.domainDrawerOpen()) {
               this.domainReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.domainBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.domainDrawerOpen.set(true);
     }

     closeDomainDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.domainDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.domainBodyOverflow !== null) {
               document.body.style.overflow = this.domainBodyOverflow;
               this.domainBodyOverflow = null;
          }
          const target = this.domainReturnFocus;
          this.domainReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          if (this.permissionedDomainViewModelService.activeTab() === 'setPermissionedDomain' && this.permissionedDomainStoreService.domainMode() === 'update') {
               return 'Update Permissioned Domain';
          }
          return this.tabMeta[this.permissionedDomainViewModelService.activeTab()]?.title || 'Permissioned Domain Transaction';
     }

     operationDescription(): string {
          if (this.permissionedDomainViewModelService.activeTab() === 'setPermissionedDomain' && this.permissionedDomainStoreService.domainMode() === 'update') {
               return 'Replace the accepted credentials for an existing Permissioned Domain.';
          }
          return this.tabMeta[this.permissionedDomainViewModelService.activeTab()]?.desc || 'Configure this permissioned domain operation.';
     }

     public canPerformAction = computed(() => {
          const tab = this.permissionedDomainViewModelService.activeTab();
          const idle = this.isIdle(); // from WalletDestinationBase

          if (!idle) return false;
          if (this.roleValidationErrors().length > 0) return false;

          switch (tab) {
               case 'setPermissionedDomain':
                    return this.canSetPermissionDomainForm();

               case 'deletePermissionedDomain':
                    return !!this.permissionedDomainStoreService.selectedDomainId(); // needs selection

               default:
                    return false;
          }
     });

     async getPermissionedDomainForAccount(forceRefresh = false): Promise<void> {
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress ?? '';
          this.isSummaryLoading.set(true);
          this.permissionedDomainStoreService.resetDomainDropDown();
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('getPermissionedDomainForAccount', true, async () => {
               // Reset all fields and options
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();
               this.txUiService.resetCurrentStepToIdle();

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    if (!env) throw new Error('Unable to get environment.');
                    if (this.walletManagerService.getSelectedWallet()?.classicAddress !== env.wallet.classicAddress) return;

                    this.refreshAccountObject(env);
                    this.updateSharedObjectsStore(env);
                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
                    this.permissionedDomainUtilService.clearFields();
               } catch (error: any) {
                    console.error('Error in getPermissionedDomainForAccount:', error);
                    this.toastService.error(error.message || 'Error getting permissioned domain detail', AppConstants.TOAST.ERROR);
               } finally {
                    this.isSummaryLoading.set(false);
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     async performAction(): Promise<void> {
          const currentTab = this.permissionedDomainViewModelService.activeTab();

          const wallet = this.currentWallet();

          this.submissionErrors.set([]);

          // Validate wallet selection
          if (!wallet) {
               this.reportPageError('No wallet selected.');
               return;
          }

          if (this.roleValidationErrors().length > 0) {
               this.reportPageError(this.roleValidationErrors()[0]);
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
                    throw new Error('Unable to get environment.');
               }
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);

               this.reportPageError(err.message || 'Failed to prepare transaction environment.');

               return;
          }

          // DELETE PERMISSIONED DOMAIN
          if (currentTab === 'deletePermissionedDomain') {
               const selectedId = this.permissionedDomainStoreService.selectedDomainId();

               if (!selectedId) {
                    this.reportPageError('No permissioned domain selected to delete.');
                    return;
               }

               const found = env.accountObjects?.result?.account_objects?.some((obj: any) => obj.LedgerEntryType === 'PermissionedDomain' && obj.index === selectedId);

               if (!found) {
                    this.reportPageError(`Permissioned Domain ${selectedId} is not owned by the selected wallet. Only the account that created a domain can delete it.`);
                    return;
               }
          }

          // SET PERMISSIONED DOMAIN
          if (currentTab === 'setPermissionedDomain') {
               let finalCredentials: Array<{
                    issuer: string;
                    credentialType: string;
               }> = [];

               if (this.setFormComponent) {
                    finalCredentials = this.setFormComponent.getAllCredentialsForSubmit();
               } else {
                    finalCredentials = this.permissionedDomainStoreService.getAll().setAcceptedCredentials ?? [];
               }

               // Validate credential count
               if (finalCredentials.length === 0 || finalCredentials.length > 10) {
                    this.reportPageError(`Add between 1 and 10 accepted credentials ` + `(currently ${finalCredentials.length}).`);
                    return;
               }

               if (this.permissionedDomainStoreService.domainMode() === 'update') {
                    const domainId = this.permissionedDomainStoreService.domainId();
                    if (!domainId) {
                         this.reportPageError('Select the Permissioned Domain to update.');
                         return;
                    }
                    const owned = this.permissionedDomainStoreService.createdPermissionedDomains().some((domain: any) => domain.index === domainId);
                    if (!owned) {
                         this.reportPageError('The selected Permissioned Domain is not owned by this wallet. Only the account that created a domain can update it.');
                         return;
                    }
               }

               // Store the final credentials for the transaction builder
               this.permissionedDomainStoreService.setField('setAcceptedCredentials', finalCredentials);
          }

          // Collect transaction state
          const permissionedDomainState = this.permissionedDomainStoreService.getAll();

          const accountState = this.accountConfiguratorStoreService.getAll();

          const txOptionsState = this.xrplTxOptionsStore.getAll();

          const config: PermissionDomainConfig = {
               permissionedDomain: permissionedDomainState,
               account: accountState,
               txOptions: txOptionsState,
               wallet,
               preFetchedEnv: env,
               extra: {},
          };

          let txResult: {
               success: boolean;
               hash?: string;
               error?: string;
          } | null = null;

          // Execute transaction
          try {
               txResult = await this.withPerf('performAction', async () => {
                    switch (currentTab) {
                         case 'setPermissionedDomain':
                              return await this.permissionedDomainOrchestratorService.executePermissionDomainTx('setPermissionedDomain', config);

                         case 'deletePermissionedDomain':
                              return await this.permissionedDomainOrchestratorService.executePermissionDomainTx('deletePermissionedDomain', config);

                         default:
                              return null;
                    }
               });
          } catch (error: any) {
               console.error(`[${currentTab}] execution failed:`, error);

               this.reportPageError(error.message || 'Transaction failed.');

               return;
          }

          // Handle missing transaction result
          if (!txResult) {
               this.reportPageError('Unexpected error when submitting transaction.');
               return;
          }

          // Handle unsuccessful transaction
          if (!txResult.success) {
               this.reportPageError(txResult.error || 'Permissioned Domain transaction failed.');

               this.txUiService.resetCurrentStepToIdle();
               return;
          }

          // Process successful transaction
          const successFullTx: boolean = await this.handleTxResult(txResult, env.client, env.wallet, '', this.permissionedDomainStoreService.credentialIssuer(), '', { includePermissionedDomains: true });

          if (successFullTx) {
               if (currentTab === 'setPermissionedDomain') {
                    this.clearInputFields();
               } else if (currentTab === 'deletePermissionedDomain' && !this.xrplTxOptionsStore.isSimulateEnabled()) {
                    this.permissionedDomainStoreService.resetDomainDropDown();
               }
          }

          this.txUiService.resetCurrentStepToIdle();
     }

     // async performAction(): Promise<void> {
     //      const currentTab = this.permissionedDomainViewModelService.activeTab();
     //      const wallet = this.currentWallet();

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

     //      if (currentTab === 'deletePermissionedDomain') {
     //           const selectedId = this.permissionedDomainStoreService.selectedDomainId();
     //           if (!selectedId) {
     //                this.toastService.error('No permissioned domain selected to delete.', AppConstants.TOAST.ERROR);
     //                return;
     //           }

     //           const found = env.accountObjects?.result?.account_objects?.some((obj: any) => obj.LedgerEntryType === 'PermissionedDomain' && obj.index === selectedId);

     //           if (!found) {
     //                this.toastService.error(`Permissioned domain with ID ${selectedId} not found.`, AppConstants.TOAST.ERROR);
     //                return;
     //           }
     //      }

     //      if (currentTab === 'setPermissionedDomain') {
     //           let finalCredentials: Array<{ issuer: string; credentialType: string }> = [];

     //           if (this.setFormComponent) {
     //                finalCredentials = this.setFormComponent.getAllCredentialsForSubmit();
     //           } else {
     //                // fallback (should never happen)
     //                finalCredentials = this.permissionedDomainStoreService.getAll().setAcceptedCredentials ?? [];
     //           }

     //           if (finalCredentials.length === 0 || finalCredentials.length > 10) {
     //                this.toastService.error(`Exactly 1–10 credentials required (got ${finalCredentials.length})`, AppConstants.TOAST.ERROR);
     //                return;
     //           }

     //           // Push the final list into the store so the transaction builder uses it
     //           this.permissionedDomainStoreService.setField('setAcceptedCredentials', finalCredentials);
     //      }

     //      const permissionedDomainState = this.permissionedDomainStoreService.getAll();
     //      const accountState = this.accountConfiguratorStoreService.getAll();
     //      const txOptionsState = this.xrplTxOptionsStore.getAll();

     //      const config: PermissionDomainConfig = {
     //           permissionedDomain: permissionedDomainState,
     //           account: accountState,
     //           txOptions: txOptionsState,
     //           wallet: wallet,
     //           preFetchedEnv: env,
     //           extra: {},
     //      };

     //      let txResult: { success: boolean; hash?: string; error?: string } | null = null;

     //      await this.withPerf('performAction', async () => {
     //           try {
     //                switch (currentTab) {
     //                     case 'setPermissionedDomain':
     //                          txResult = await this.permissionedDomainOrchestratorService.executePermissionDomainTx('setPermissionedDomain', config);
     //                          break;
     //                     case 'deletePermissionedDomain':
     //                          txResult = await this.permissionedDomainOrchestratorService.executePermissionDomainTx('deletePermissionedDomain', config);
     //                          break;
     //                }
     //           } catch (error: any) {
     //                console.error(`[${currentTab}] execution failed:`, error);
     //                this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
     //                return;
     //           }
     //      });

     //      if (!txResult) {
     //           this.toastService.error('Unexpected error when submitting transaction.', AppConstants.TOAST.ERROR);
     //           return;
     //      }

     //      const successFullTx: boolean = await this.handleTxResult(txResult, env.client, env.wallet, '', this.permissionedDomainStoreService.credentialIssuer(), '', { includePermissionedDomains: true });
     //      if (successFullTx) {
     //           if (currentTab === 'setPermissionedDomain') {
     //                this.clearInputFields();
     //           } else if (currentTab === 'deletePermissionedDomain' && !this.xrplTxOptionsStore.isSimulateEnabled()) {
     //                this.permissionedDomainStoreService.resetDomainDropDown();
     //           }
     //      }

     //      this.txUiService.resetCurrentStepToIdle();
     // }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          this.permissionedDomainViewModelService.getCreatedPermissionedDomains(env.accountObjects, env.wallet.classicAddress);
     }

     protected override handleCachedAccountObjects(accountObjects: xrpl.AccountObjectsResponse, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.rememberDisplayedAccount(address);
          if (this.walletManagerService.getSelectedWallet()?.classicAddress === address) {
               this.permissionedDomainViewModelService.getCreatedPermissionedDomains(accountObjects, address);
          }
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: PermissionedDomainsSummaryComponent,
               summaryInputs: {
                    info: this.permissionedDomainViewModelService.infoData(),
                    tab: this.permissionedDomainViewModelService.activeTab(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },

               mainComponent: PermissionedDomainRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
               },
               summaryLabel: () => {
                    const count = this.permissionedDomainViewModelService.infoData()?.permissionedDomainCount ?? 0;
                    return `${count} ${count === 1 ? 'Permissioned Domain' : 'Permissioned Domains'}`;
               },
          });
     }

     onCanSetPermissionDomainChange(isValid: boolean) {
          this.canSetPermissionDomainForm.set(isValid);
     }

     handleSearchQueryChange(query: string) {
          this.destinationSearchQuery.set(query);
          this.permissionedDomainStoreService.setField('credentialIdSearchQuery', query);
     }

     handleDestinationChange(item: SelectItem | null) {
          const addr = item?.id || '';
          this.selectedDestinationAddress.set(addr);
          this.permissionedDomainStoreService.setField('subject', addr);
     }

     selectPermissionedDomainFromList(domain: any) {
          this.permissionedDomainUtilService.onDomainSelected({
               id: domain.index,
               display: domain.index.slice(0, 10) + '...' + domain.index.slice(-8),
               secondary: domain.AcceptedCredentials ? `Credentials: ${domain.AcceptedCredentials.length}` : 'No credentials',
               isCurrentAccount: false,
               isCurrentCode: false,
               isCurrentToken: false,
          });

          this.infoPanelExpanded.set(false);
     }

     toggleSummaryPanel() {
          this.summaryExpanded.update(expanded => !expanded);
     }

     getButtonTooltip(): string {
          if (!this.connectionGuard.isConnectionReady()) {
               return 'Connection not ready. Please wait.';
          }

          if (!this.isIdle() || !this.hasWallets()) {
               return 'Please wait or select a wallet';
          }

          if (!this.canPerformAction()) {
               const tab = this.permissionedDomainViewModelService.activeTab();
               if (tab === 'setPermissionedDomain') {
                    if (this.permissionedDomainStoreService.domainMode() === 'create') {
                         return 'Please fill in the required fields (Issuer + Credential Type)';
                    } else {
                         return 'Please fill in the required fields (Issuer + Credential Type + Domain to update)';
                    }
               }
               if (tab === 'deletePermissionedDomain') {
                    return 'Please select a Permissioned Domain to delete';
               }
               return 'Cannot perform action at this time';
          }

          return '';
     }

     readonly currentInfo = computed(
          () =>
               this.permissionedDomainViewModelService.infoData() ?? {
                    actionButtonClass: '',
                    actionButtonLabel: 'Action',
               }
     );

     protected clearInputFields(): void {
          this.permissionedDomainUtilService.clearInputFields();
          this.destinationSearchQuery.set('');
          this.selectedDestinationAddress.set('');
     }
}

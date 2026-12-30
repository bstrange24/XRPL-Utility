import { Component, OnInit, OnDestroy, ChangeDetectorRef, ViewChild, inject, computed, effect, untracked, ChangeDetectionStrategy, ElementRef, signal } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { OverlayModule } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import * as xrpl from 'xrpl';
import { AppConstants } from '../../core/app.constants';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { WalletManagerService, Wallet } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { SelectItem } from '../../services/shared/destination-dropdown/destination-dropdown.service';
import { SelectSearchDropdownComponent } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { ToastService } from '../../services/utils/toast/toast.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { SignTransactionUtilService } from '../../services/sign-transactions/sign-transactions-util/sign-transaction-util.service';
import { SignTransactionsOrchestratorService } from '../../services/sign-transactions/sign-transactions-orchestrator/sign-transactions-orchestrator.service';
import { JsonEditorComponent } from '../shared/json-editor/json-editor.component';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { ActivatedRoute } from '@angular/router';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { SignTransationStoreService } from '../../services/sign-transactions/sign-transaction-store/sign-transation-store.service';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { SIGN_TRANSACTION_TAB_META, SIGN_TRANSACTION_TABS } from './constants/sign-transaction.ui';
import { SIGN_TRANSACTION_TAB } from './constants/sign-transaction.constants';
import { NgIcon } from '@ng-icons/core';
import { expandCollapse } from '../../services/utils/animations/animations.service';
import { SignTransactionValidatorService } from '../../services/shared/validators/sign-transaction-validator/sign-transaction-validator.service';
import { FieldHelperComponent } from '../shared/field-helper/field-helper.component';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { BatchTransactionsComponent } from '../batch-transactions/batch-transactions.component';
import { ToggleSliderComponent } from '../shared/toggle-slider/toggle-slider.component';
import { FieldHelpComponent } from '../shared/field-help/field-help.component';

@Component({
     selector: 'app-sign-transactions',
     standalone: true,
     imports: [A11yModule, OverlayModule, CommonModule, FormsModule, FieldHelperComponent, FieldHelpComponent, ButtonTooltipComponent, NgIcon, LucideAngularModule, SelectSearchDropdownComponent, TransactionPreviewComponent, JsonEditorComponent, WarningMessageComponent, ExecutionTimeDisplayComponent, TransactionOptionsComponent, BatchTransactionsComponent, ToggleSliderComponent],
     templateUrl: './sign-transactions.component.html',
     animations: [expandCollapse],
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignTransactionsComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     @ViewChild('jsonEditor') jsonEditor!: JsonEditorComponent;
     @ViewChild('signedEditable') signedEditable!: ElementRef<HTMLTextAreaElement>;

     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly signTransactionUtilService = inject(SignTransactionUtilService);
     public readonly signTransactionsOrchestratorService = inject(SignTransactionsOrchestratorService);
     public readonly signTransationStoreService = inject(SignTransationStoreService);
     public readonly signTransactionValidatorService = inject(SignTransactionValidatorService);
     readonly isBatchTransaction = computed(() => {
          try {
               return JSON.parse(this.signTransationStoreService.txJson())?.TransactionType === 'Batch';
          } catch {
               return false;
          }
     });
     readonly isBatchAccountMatch = computed(() => {
          if (!this.isBatchTransaction()) return true;
          try {
               return JSON.parse(this.signTransationStoreService.txJson())?.Account === this.currentWallet()?.classicAddress;
          } catch {
               return false;
          }
     });
     private readonly rightPanelService = inject(RightPanelService);
     private readonly cdr = inject(ChangeDetectorRef);
     public readonly signTxTabs = SIGN_TRANSACTION_TABS;
     public readonly tabMeta = SIGN_TRANSACTION_TAB_META;
     readonly isBatchMode = signal(false);
     readonly signingConfirmed = signal(false);
     readonly signDrawerOpen = signal(false);
     private signReturnFocus: HTMLElement | null = null;
     private signBodyOverflow: string | null = null;
     readonly signedBlobMatchesJson = computed(() => {
          const blob = this.signTransationStoreService.outputField().trim();
          const txJson = this.signTransationStoreService.txJson();
          if (!blob) return false;
          if (this.isExternallySignedTx()) return this.signTransactionValidatorService.blobDecodes(blob);
          if (!txJson.trim()) return this.signTransactionValidatorService.blobDecodes(blob);
          return this.signTransactionValidatorService.signedBlobMatchesJson(blob, txJson);
     });
     readonly isSponsorshipTransactionType = computed(() => {
          const selected = this.signTransationStoreService.selectedTransaction();
          return ['sponsorshipSet', 'sponsorshipTransfer', 'sponsorshipDelete'].includes(selected);
     });
     // === Helper Items ===
     readonly signTransactionDetailsHelperItems = AppConstants.SIGN_TRANSACTION_DETAILS_HELPER_ITEMS;
     // UI State
     showSignTransactionDetailsHelper = signal(false);

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();

          // Reactively update TX JSON when ticket is toggled on/off or ticket selection changes
          effect(() => {
               const isTicket = this.xrplTxOptionsStore.isTicket();
               const selectedTicket = this.xrplTxOptionsStore.selectedSingleTicket();

               if (this.isBatchTransaction()) return;
               if (untracked(() => this.signTransationStoreService.outputField().trim())) return;

               const txJson = untracked(() => this.signTransationStoreService.txJson());
               if (!txJson.trim()) return;

               let updated: string;
               if (isTicket && selectedTicket) {
                    updated = this.signTransactionsOrchestratorService.applyTicketToJson(txJson, selectedTicket);
               } else if (isTicket) {
                    return;
               } else {
                    const accountInfo = untracked(() => this.signTransationStoreService.accountInfo());
                    const originalSeq: number = accountInfo?.result?.account_data?.Sequence ?? 0;
                    updated = this.signTransactionsOrchestratorService.removeTicketFromJson(txJson, originalSeq);
               }

                    this.signingConfirmed.set(false);
                    this.signTransationStoreService.setTxJson(updated);
               this.cdr.markForCheck();
          });

          // Reactively update TX JSON when memo is toggled on/off or memo content changes
          effect(() => {
               const isMemo = this.xrplTxOptionsStore.isMemoEnabled();
               const memos = this.xrplTxOptionsStore.memos(); // This is now an array of objects, not strings

               if (this.isBatchTransaction()) return;

               const txJson = untracked(() => this.signTransationStoreService.txJson());
               if (!txJson.trim()) return;

               let updated: string;
               if (isMemo && memos.length > 0) {
                    // Pass the memos array directly (now objects, not strings)
                    updated = this.signTransactionsOrchestratorService.applyMemoToJson(txJson, memos);
               } else if (isMemo) {
                    return;
               } else {
                    updated = this.signTransactionsOrchestratorService.removeMemoFromJson(txJson);
               }

               this.signingConfirmed.set(false);
               this.signTransationStoreService.setTxJson(updated);
               this.cdr.markForCheck();
          });

          // effect(() => {
          //      const isMemo = this.xrplTxOptionsStore.isMemoEnabled();
          //      const memos: string[] = this.xrplTxOptionsStore.memos();

          //      const txJson = untracked(() => this.signTransationStoreService.txJson());
          //      if (!txJson.trim()) return;

          //      let updated: string;
          //      if (isMemo && memos.length > 0) {
          //           updated = this.signTransactionsOrchestratorService.applyMemoToJson(txJson, memos);
          //      } else if (isMemo) {
          //           return;
          //      } else {
          //           updated = this.signTransactionsOrchestratorService.removeMemoFromJson(txJson);
          //      }

          //      this.signTransationStoreService.setField('txJson', updated);
          //      this.cdr.markForCheck();
          // });

          this.rightPanelService.clearPanel();
     }

     selectedTransactionItem = computed(() => {
          const id = this.signTransationStoreService.selectedTransaction();
          if (!id) return null;
          return this.signTransactionUtilService.transactionTypeItems().find(i => i.id === id) || null;
     });

     isExternallySignedTx = computed(() => {
          const output = this.signTransationStoreService.outputField().trim();
          const isAppSigned = this.signTransationStoreService.isAppSigned(); // new

          if (!output) return false;

          try {
               const decoded: any = xrpl.decode(output);
               const hasSignature = decoded['TxnSignature'] != null || (Array.isArray(decoded['Signers']) && decoded['Signers'].length > 0);

               // Show "external" only if it has signature AND was NOT signed by this app
               return hasSignature && !isAppSigned;
          } catch {
               return false;
          }
     });

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, SIGN_TRANSACTION_TAB, tab => this.setTab(tab));
          this.isBatchMode.set(false);
          this.signTransationStoreService.setField('selectedTransaction', 'sendXrp');
          this.clearMessages();
          this.txUiService.clearAllOptionsAndMessages();

          const pendingBlob = this.signTransationStoreService.takePendingSignedBlob?.() ?? '';
          if (pendingBlob && this.signTransactionValidatorService.isValidBlob(pendingBlob)) {
               this.tryImportSignedBlobAsJson(pendingBlob);
               this.signTransationStoreService.setField('outputField', pendingBlob);
               this.signTransationStoreService.setAppSigned(false);
               this.updateSignedEditorContent(pendingBlob);
               this.cdr.markForCheck();
          } else {
               this.clearSignedJsonField();
          }
          this.clearFields();
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.signBodyOverflow !== null) document.body.style.overflow = this.signBodyOverflow;
     }

     openSignDrawer(): void {
          if (typeof document !== 'undefined' && !this.signDrawerOpen()) {
               this.signReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.signBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.signDrawerOpen.set(true);
     }

     closeSignDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.signDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.signBodyOverflow !== null) {
               document.body.style.overflow = this.signBodyOverflow;
               this.signBodyOverflow = null;
          }
          const target = this.signReturnFocus;
          this.signReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     signingModeLabel(): string {
          if (this.xrplTxOptionsStore.useMultiSign()) return 'Multi-sign';
          if (this.xrplTxOptionsStore.isRegularKeyAddress()) return 'Regular key';
          return 'Master/selected key';
     }

     async setTab(tab: string): Promise<void> {
          if (!SIGN_TRANSACTION_TABS.includes(tab as any)) return;
          this.clearInputFields();
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.rightPanelService.resetFilters();
          await this.getAccountDetails();
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');
     }

     async onTransactionChange(): Promise<void> {
          this.signingConfirmed.set(false);
          this.signTransationStoreService.setTxJson('');
          this.xrplTxOptionsStore.reset();
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearAllOptionsAndMessages();
          this.txUiService.isError.set(false);
          this.clearMessages();
          await this.generateTransactionJson();
          this.signTransationStoreService.setAppSigned(false);
          this.cdr.detectChanges();
     }

     async getTransactionJSON(): Promise<void> {
          await this.onTransactionChange();
     }

     async getAccountDetails(forceRefresh = false): Promise<void> {
          this.isSummaryLoading.set(true);
          await this.measure('getAccountDetails', true, async () => {
               // Reset all fields and options
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();
               this.txUiService.resetCurrentStepToIdle();

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    if (!env) throw new Error('Unable to get environment.');

                    this.refreshAccountObject(env);
                    this.updateSharedObjectsStore(env);
                    this.signTransationStoreService.setField('accountInfo', env.accountInfo);
                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
                    await this.generateTransactionJson();
               } catch (error: any) {
                    console.error('Failed to load account:', error);
                    this.toastService.error(error.message || 'Failed to load account', AppConstants.TOAST.ERROR);
               } finally {
                    this.isSummaryLoading.set(false);
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     async generateTransactionJson(): Promise<void> {
          await this.measure('generateTransactionJson', true, async () => {
               this.txUiService.clearAllOptionsAndMessages();

               if (!this.walletManagerService.ensureWalletSelected()) {
                    this.toastService.error('No wallets exist. Create a new wallet before continuing.', AppConstants.TOAST.ERROR);
                    return;
               }

               try {
                    this.signTransationStoreService.updateField('buttonLoading', s => ({ ...s, getJson: true }));
                    this.signTransationStoreService.setAppSigned(false);
                    const wallet = this.currentWallet();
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
                         this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
                         return;
                    }

                    const jsonStr = await this.signTransactionsOrchestratorService.generateTransactionJson({
                         wallet,
                         env,
                         selectedTransaction: this.signTransationStoreService.selectedTransaction(),
                         isTicketEnabled: this.xrplTxOptionsStore.isTicket(),
                         ticketSequence: this.xrplTxOptionsStore.selectedSingleTicket(),
                         isMemoEnabled: this.xrplTxOptionsStore.isMemoEnabled(),
                    });

                    const updatedJson = this.xrplTxOptionsStore.isSponsorshipEnabled() ? this.signTransactionsOrchestratorService.applySponsorshipToJson(jsonStr) : this.signTransactionsOrchestratorService.removeSponsorshipFromJson(jsonStr);
                    this.signingConfirmed.set(false);
                    this.signTransationStoreService.setTxJson(updatedJson);
                    this.cdr.detectChanges();
               } catch (err: any) {
                    if (err.message === 'No wallets exist. Create a new wallet before continuing.') {
                         this.txUiService.setWarning(err.message);
                         this.toastService.error('');
                         return;
                    }
                    this.toastService.error(err.message, AppConstants.TOAST.ERROR);
               } finally {
                    this.signTransationStoreService.updateField('buttonLoading', s => ({ ...s, getJson: false }));
               }
          });
     }

     async signedTransaction(): Promise<void> {
          await this.measure('signedTransaction', true, async () => {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();

               try {
                    this.signTransationStoreService.updateField('buttonLoading', s => ({ ...s, signed: true }));

                    if (!this.signTransationStoreService.txJson().trim()) {
                         return this.toastService.error('Transaction cannot be empty', AppConstants.TOAST.ERROR);
                    }

                    if (this.isBatchTransaction()) {
                         const transaction = JSON.parse(this.signTransationStoreService.txJson());
                         if (transaction.Account !== this.currentWallet()?.classicAddress) {
                              throw new Error('The Batch Account must match the selected signing wallet.');
                         }
                         if (this.xrplTxOptionsStore.useMultiSign()) {
                              throw new Error('Batch transactions cannot use the Sign page multi-signing flow. Use a single signing key or provide BatchSigners in the transaction.');
                         }
                    }

                    const env = await this.txEnvironmentService.prepareTxEnvironment({ includeLedgerIndex: true });

                    const txBlob = await this.signTransactionsOrchestratorService.signTransaction({
                         txJson: this.signTransationStoreService.txJson(),
                         env,
                         isRegularKeyAddress: this.xrplTxOptionsStore.isRegularKeyAddress(),
                         regularKeyAddress: this.accountConfiguratorStoreService.regularKeyAddress(),
                         regularKeySeed: this.accountConfiguratorStoreService.regularKeySeed(),
                    });

                    if (!txBlob) throw new Error('Signing failed.');

                    this.signTransationStoreService.setSignedOutput(txBlob);
                    this.updateSignedEditorContent(txBlob);
                    this.signingConfirmed.set(false);
               } catch (error: any) {
                    console.error('Error in signedTransaction:', error);
                    this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
               } finally {
                    this.signTransationStoreService.updateField('buttonLoading', s => ({ ...s, signed: false }));
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     async signForMultiSign(): Promise<void> {
          await this.withPerf('signForMultiSign', async () => {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();

               try {
                    this.signTransationStoreService.updateField('buttonLoading', s => ({ ...s, multiSign: true }));

                    if (this.isBatchTransaction()) {
                         throw new Error('Batch transactions cannot use the Sign page multi-signing flow. Use a single signing key or provide BatchSigners in the transaction.');
                    }

                    if (!this.signTransationStoreService.txJson().trim()) {
                         return this.toastService.error('Transaction cannot be empty', AppConstants.TOAST.ERROR);
                    }

                    const env = await this.txEnvironmentService.prepareTxEnvironment({ includeLedgerIndex: true });

                    const txBlob = await this.signTransactionsOrchestratorService.signForMultiSign({
                         txJson: this.signTransationStoreService.txJson(),
                         env,
                         signers: this.accountConfiguratorStoreService.signers(),
                    });

                    if (!txBlob) throw new Error('Signing failed.');
                    this.signTransationStoreService.setSignedOutput(txBlob);
                    this.updateSignedEditorContent(txBlob);
                    this.signingConfirmed.set(false);
               } catch (error: any) {
                    console.error('Error in signForMultiSign:', error);
                    this.toastService.error(error.message || 'Error in signForMultiSign', AppConstants.TOAST.ERROR);
               } finally {
                    this.signTransationStoreService.updateField('buttonLoading', s => ({ ...s, multiSign: false }));
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     async signWithRegularKey(): Promise<void> {
          await this.withPerf('signWithRegularKey', async () => {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();

               try {
                    this.signTransationStoreService.updateField('buttonLoading', s => ({ ...s, regularKeySign: true }));

                    if (!this.signTransationStoreService.txJson().trim()) {
                         return this.toastService.error('Transaction cannot be empty', AppConstants.TOAST.ERROR);
                    }

                    const env = await this.txEnvironmentService.prepareTxEnvironment({ includeLedgerIndex: true });

                    const txBlob = await this.signTransactionsOrchestratorService.signTransaction({
                         txJson: this.signTransationStoreService.txJson(),
                         env,
                         isRegularKeyAddress: true,
                         regularKeyAddress: this.accountConfiguratorStoreService.regularKeyAddress(),
                         regularKeySeed: this.accountConfiguratorStoreService.regularKeySeed(),
                    });

                    if (!txBlob) throw new Error('Signing failed.');

                    this.signTransationStoreService.setSignedOutput(txBlob);
                    this.updateSignedEditorContent(txBlob);
                    this.signingConfirmed.set(false);
               } catch (error: any) {
                    console.error('Error in signWithRegularKey:', error);
                    this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
               } finally {
                    this.signTransationStoreService.updateField('buttonLoading', s => ({ ...s, regularKeySign: false }));
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     async submitTransaction(): Promise<void> {
          await this.withPerf('submitTransaction', async () => {
               this.txUiService.isSignedTx.set(true);
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();

               try {
                    this.signTransationStoreService.updateField('buttonLoading', s => ({ ...s, submit: true }));

                    if (!this.signTransationStoreService.outputField().trim()) {
                         return this.toastService.error('Signed tx blob can not be empty', AppConstants.TOAST.ERROR);
                    }
                    if (!this.signTransactionValidatorService.blobDecodes(this.signTransationStoreService.outputField())) {
                         return this.toastService.error('The signed transaction blob is not a valid XRPL transaction.', AppConstants.TOAST.ERROR);
                    }
                    if (this.isBatchTransaction() && !this.isBatchAccountMatch()) {
                         return this.toastService.error('The Batch Account must match the selected signing wallet.', AppConstants.TOAST.ERROR);
                    }
                    if (!this.signedBlobMatchesJson()) {
                         return this.toastService.error('The signed blob does not match the current transaction JSON. Re-sign after your latest edits.', AppConstants.TOAST.ERROR);
                    }

                    const wallet = this.currentWallet();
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
                         this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
                         return;
                    }

                    const txType = this.getTransactionLabel(this.signTransationStoreService.selectedTransaction() ?? '');
                    const result = await this.signTransactionsOrchestratorService.submitTransaction({
                         txJson: this.signTransationStoreService.txJson(),
                         outputField: this.signTransationStoreService.outputField(),
                         env,
                         isSimulateEnabled: this.xrplTxOptionsStore.isSimulateEnabled(),
                         txType,
                    });

                    if (!result.success) {
                         const response = (result as any).response;
                         const rawResult = response?.result ?? response ?? {
                             engine_result: 'XRPL_ERROR',
                             engine_result_message: result.error ?? 'Transaction failed',
                         };
                         let txJson: any = null;
                         try {
                             txJson = this.signTransationStoreService.txJson().trim()
                                  ? JSON.parse(this.signTransationStoreService.txJson())
                                  : null;
                         } catch {
                             txJson = null;
                         }
                         this.txUiService.setTxResultSignal({
                             ...rawResult,
                             tx_json: rawResult.tx_json || txJson,
                         });
                         this.txUiService.currentStep.set('failed');
                         this.txUiService.setError(result.error ?? 'Transaction failed');
                         return this.toastService.error(result.error ?? 'Transaction failed', AppConstants.TOAST.ERROR);
                    }

                    const response = (result as any).response;
                    const rawResult = response?.result ?? response;
                    if (rawResult) {
                         let txJson: any = null;
                         try {
                              txJson = this.signTransationStoreService.txJson().trim()
                                   ? JSON.parse(this.signTransationStoreService.txJson())
                                   : null;
                         } catch {
                              txJson = null;
                         }
                         this.txUiService.setTxResultSignal({
                              ...rawResult,
                              tx_json: rawResult.tx_json || txJson,
                         });
                    }
                    if (result.hash) this.txUiService.addTxHashSignal(result.hash);

                    if (!this.xrplTxOptionsStore.isSimulateEnabled()) {
                         await this.refreshAfterTx(env.client, env.wallet, null);
                         this.clearFields();
                         this.cdr.detectChanges();
                    }
               } catch (error: any) {
                    console.error('Error in submitTransaction:', error);
                    this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
               } finally {
                    this.signTransationStoreService.updateField('buttonLoading', s => ({ ...s, submit: false }));
                    this.txUiService.resetCurrentStepToIdle();
                    this.txUiService.isSignedTx.set(false);
               }
          });
     }

     toggleSponsorship(enabled: boolean): void {
          this.xrplTxOptionsStore.setField('isSponsorshipEnabled', enabled);
          if (this.isBatchTransaction()) return;

          const txJson = this.signTransationStoreService.txJson();
          if (!txJson.trim()) return;

          const updated = enabled ? this.signTransactionsOrchestratorService.applySponsorshipToJson(txJson) : this.signTransactionsOrchestratorService.removeSponsorshipFromJson(txJson);

          if (updated !== txJson) {
               this.signingConfirmed.set(false);
               this.signTransationStoreService.setTxJson(updated);
               this.cdr.markForCheck();
          }
     }

     async onTransactionSelected(item: SelectItem | null) {
          const tx = item?.id || '';
           if (['sponsorshipSet', 'sponsorshipTransfer', 'sponsorshipDelete'].includes(tx)) {
                this.xrplTxOptionsStore.setField('isSponsorshipEnabled', false);
                this.signingConfirmed.set(false);
                this.signTransationStoreService.setTxJson('');
           }
          if (tx === 'batch') {
               this.isBatchMode.set(true);
               this.xrplTxOptionsStore.reset();
               this.signTransationStoreService.setField('selectedTransaction', 'batch');
               this.signingConfirmed.set(false);
               this.signTransationStoreService.setTxJson('');
               this.signTransactionUtilService.onTxJsonChange('');
               this.txUiService.isSignedTx.set(false);
               this.cdr.markForCheck();
               return;
          }
          this.isBatchMode.set(false);
          this.signTransationStoreService.setField('selectedTransaction', tx);
          await this.onTransactionChange();
     }

     onBatchPrepared(batch: xrpl.Batch | null): void {
          this.signTransationStoreService.setField('outputField', '');
          this.signTransationStoreService.setAppSigned(false);
          this.updateSignedEditorContent('');
          this.txUiService.isSignedTx.set(false);
          this.signTransactionUtilService.onTxJsonChange(batch ? JSON.stringify(batch, null, 2) : '');
          this.cdr.markForCheck();
     }

     populateTxDetails(): void {
          const output = this.signTransationStoreService.outputField().trim();
          if (!output) {
               this.toastService.error('Signed transaction field is empty');
               return;
          }

          try {
               const decoded: any = xrpl.decode(output);

               // Create clean copy without signature fields
               const cleanTx = { ...decoded };

               delete cleanTx['TxnSignature'];
               delete cleanTx['Signers'];
               delete cleanTx['SigningPubKey']; // optional

               const formattedJson = JSON.stringify(cleanTx, null, 3);

               this.signTransactionUtilService.onTxJsonChange(formattedJson);

               this.cdr.markForCheck();
               this.toastService.success('Signed TX decoded and cleaned for re-signing');
          } catch (e) {
               console.error(e);
               this.toastService.error('Failed to decode signed transaction. Invalid blob.', AppConstants.TOAST.ERROR);
          }
     }

     private tryImportSignedBlobAsJson(blob: string): boolean {
          if (!this.signTransactionValidatorService.blobDecodes(blob)) return false;
          try {
               const decoded = xrpl.decode(blob.trim()) as Record<string, unknown>;
               delete decoded['TxnSignature'];
               delete decoded['Signers'];
               delete decoded['SigningPubKey'];
               delete decoded['hash'];
               delete decoded['date'];
               const formatted = JSON.stringify(decoded, null, 2);
               this.signTransationStoreService.setTxJson(formatted);
               this.signTransationStoreService.setField('jsonEditorError', '');
               this.signingConfirmed.set(false);
               return true;
          } catch {
               return false;
          }
     }

     preventTyping(event: KeyboardEvent): boolean {
          // Allow all Ctrl/Cmd shortcuts
          if (event.ctrlKey || event.metaKey) {
               return true;
          }

          // Allow navigation keys
          const allowedKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta'];

          if (allowedKeys.includes(event.key)) {
               return true;
          }

          // Block everything else
          event.preventDefault();
          return false;
     }

     // Handle paste event
     onPaste(event: ClipboardEvent) {
          event.preventDefault();

          // Get pasted content
          const pastedText = event.clipboardData?.getData('text/plain');

          if (pastedText) {
               // Validate it's a proper blob (hex string)
               const trimmed = pastedText.trim();
               if (this.signTransactionValidatorService.isValidBlob(trimmed)) {
                    if (!this.signTransactionValidatorService.blobDecodes(trimmed)) {
                         this.toastService.error('Invalid transaction blob. The hex value cannot be decoded.', AppConstants.TOAST.ERROR);
                         return;
                    }
                    this.tryImportSignedBlobAsJson(trimmed);
                    this.signTransationStoreService.setField('outputField', trimmed);
                    this.signTransationStoreService.setAppSigned(false);
                    this.updateSignedEditorContent(trimmed);
                    this.cdr.markForCheck();
                    this.toastService.success('Valid transaction blob pasted', AppConstants.TOAST.SUCCESS);
               } else {
                    // Show error for invalid blob
                    this.toastService.error('Invalid transaction blob format. Expected hex string.', AppConstants.TOAST.ERROR);
               }
          }
     }

     clearSignedJsonField(): void {
         this.signingConfirmed.set(false);
         this.signTransationStoreService.setField('outputField', '');
         this.signTransationStoreService.setAppSigned(false);
          this.updateSignedEditorContent('');
          this.txUiService.isSignedTx.set(false);
          this.cdr.markForCheck();
     }

     private updateSignedEditorContent(content: string): void {
          if (this.signedEditable?.nativeElement) {
               this.signedEditable.nativeElement.value = content || '';
          }
     }

     handleSearchQueryChange(query: string) {
          this.destinationSearchQuery.set(query);
     }

     handleDestinationChange(item: SelectItem | null) {
          const addr = item?.id || '';
          this.selectedDestinationAddress.set(addr);
     }

     protected clearInputFields(): void {
         this.signingConfirmed.set(false);
         this.signTransationStoreService.setField('outputField', '');
         this.signTransationStoreService.setAppSigned(false);
          this.updateSignedEditorContent('');
          this.txUiService.isSignedTx.set(false);
          this.txUiService.clearAllOptionsAndMessages();
         this.txUiService.resetCurrentStepToIdle();
          this.cdr.markForCheck();
     }

     private clearFields() {
          if (this.xrplTxOptionsStore.isSimulateEnabled()) return;
          this.txUiService.disableAdditionalFields();
          this.cdr.markForCheck();
     }

     private clearMessages() {
          this.txUiService.result.set('');
          this.txUiService.isError.set(false);
          this.txUiService.isSuccess.set(false);
          this.cdr.markForCheck();
     }

     private getTransactionLabel(key: string): string {
          return (AppConstants.SIGN_TRANSACTION_LABEL_MAP as Record<string, string>)[key] || key;
     }

     protected async refreshAccountObject(_env: any): Promise<void> {
          return;
     }

     // Called when user types/pastes
     onSignedTxInput(event: Event) {
          const target = event.target as HTMLTextAreaElement;
          const value = target.value.trim();

          this.signTransationStoreService.setField('outputField', value);
          this.signTransationStoreService.setAppSigned(false);
          this.signingConfirmed.set(false);
     }

     // Final sync on blur (recommended for performance)
     onSignedTxBlur() {
          if (!this.signedEditable) return;
          const target = this.signedEditable.nativeElement;
          const value = target.value.trim();
          if (!value) {
               this.clearSignedJsonField();
               return;
          }
          if (!this.signTransactionValidatorService.blobDecodes(value)) {
               this.signTransationStoreService.setField('outputField', value);
               this.toastService.error('Signed transaction blob is not valid hexadecimal XRPL binary.', AppConstants.TOAST.ERROR);
               return;
          }
          this.signTransationStoreService.setField('outputField', value);
          this.signTransationStoreService.setAppSigned(false);
          this.tryImportSignedBlobAsJson(value);
          this.signTransationStoreService.setField('outputField', value);
          this.signTransationStoreService.setAppSigned(false);
     }

     // Toggle Method
     toggleTransactionDetailsHelper() {
          this.showSignTransactionDetailsHelper.set(!this.showSignTransactionDetailsHelper());
     }

     // ====================== BUTTON ENABLE LOGIC ======================

     canGetJson = computed(() => {
          return this.isIdle() && this.hasWallets();
     });

     canSign = computed(() => {
          return this.isIdle() && this.hasWallets() && this.signTransactionValidatorService.jsonIsValid() && this.signingConfirmed() && !this.signTransationStoreService.outputField().trim() && !this.isExternallySignedTx() && this.isBatchAccountMatch() && !(this.isBatchTransaction() && this.xrplTxOptionsStore.useMultiSign());
     });

     canSubmitTx = computed(() => {
          const blob = this.signTransationStoreService.outputField().trim();
          if (!blob || !this.signTransactionValidatorService.blobDecodes(blob)) return false;
          return this.isIdle() && this.hasWallets() && this.isBatchAccountMatch() && this.signedBlobMatchesJson();
     });

     // ====================== TOOLTIPS ======================

     getJsonTooltip(): string {
          if (!this.hasWallets()) return 'No wallet selected';
          if (!this.isIdle()) return 'Please wait...';
          return '';
     }

     signTooltip(): string {
          if (!this.hasWallets()) return 'No wallet selected';
          if (!this.isIdle()) return 'Please wait...';
          if (!this.signTransactionValidatorService.jsonIsValid()) return 'Invalid Transaction JSON';
          if (!this.signingConfirmed()) return 'Review the transaction and confirm before signing';
          if (this.signTransationStoreService.outputField().trim()) return 'Transaction already signed. Clear the signed blob or edit the JSON to re-sign';
          if (this.isBatchTransaction() && !this.isBatchAccountMatch()) return 'The Batch Account must match the selected signing wallet';
          if (this.isBatchTransaction() && this.xrplTxOptionsStore.useMultiSign()) return 'Batch transactions require a single signing key or pre-supplied BatchSigners';
          if (this.isExternallySignedTx()) return 'This transaction is already signed externally';
          return '';
     }

     signMultiSignTooltip(): string {
          return this.signTooltip();
     }

     signRegularKeyTooltip(): string {
          return this.signTooltip();
     }

     submitTooltip(): string {
          if (!this.hasWallets()) return 'No wallet selected';
          if (!this.isIdle()) return 'Please wait...';
          const blob = this.signTransationStoreService.outputField().trim();
          if (!blob) return 'Sign or paste a signed transaction blob first';
          if (!this.signTransactionValidatorService.blobDecodes(blob)) return 'Invalid signed transaction blob';
          if (this.isBatchTransaction() && !this.isBatchAccountMatch()) return 'The Batch Account must match the selected signing wallet';
          if (!this.signedBlobMatchesJson()) return 'Signed blob does not match the current transaction JSON';
          return '';
     }
}

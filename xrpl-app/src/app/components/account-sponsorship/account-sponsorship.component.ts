import { CommonModule } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, computed, effect, inject, OnDestroy, OnInit, signal, untracked } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import * as xrpl from 'xrpl';
import { Subscription } from 'rxjs';
import { AppConstants } from '../../core/app.constants';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { XrpReserveService } from '../../services/shared/xrp-reserve/xrp-reserve.service';
import { SponsorshipStoreService } from '../../services/sponsorship/sponsorship-store/sponsorship-store.service';
import { SponsorshipTransactionBuilderService } from '../../services/sponsorship/sponsorship-transaction-builder/sponsorship-transaction-builder.service';
import { SponsorshipTransactionOrchestratorService } from '../../services/sponsorship/sponsorship-transaction-orchestrator/sponsorship-transaction-orchestrator.service';
import { SponsorshipTransactionViewModelService } from '../../services/sponsorship/sponsorship-transaction-view-model/sponsorship-transaction-view-model.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { PrepareTxEnvironmentResult, TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { SPONSORSHIP_ROLE, SPONSORSHIP_TAB, SponsorshipTab } from './constants/sponsorship.constants';
import { SPONSORSHIP_TAB_META, SPONSORSHIP_TABS } from './constants/sponsorship.ui';
import { SponsorshipFormState } from './constants/sponsorship.types';
import { SponsorshipCosignComponent } from './tab/sponsorship-cosign/sponsorship-cosign.component';
import { SponsorshipDeleteComponent } from './tab/sponsorship-delete/sponsorship-delete.component';
import { SponsorshipLedgerComponent } from './tab/sponsorship-ledger/sponsorship-ledger.component';
import { SponsorshipManageComponent } from './tab/sponsorship-manage/sponsorship-manage.component';
import { SponsorshipTransferComponent } from './tab/sponsorship-transfer/sponsorship-transfer.component';
import { SponsorshipRequirementInfoComponent } from './ui-components/sponsorship-requirement-info/sponsorship-requirement-info.component';
import { SponsorshipSummaryComponent } from './ui-components/sponsorship-summary/sponsorship-summary.component';
import { FormsModule } from '@angular/forms';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';
import { LucideAngularModule } from 'lucide-angular';

@Component({
     selector: 'app-account-sponsorship',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, WarningMessageComponent, ButtonTooltipComponent, ValidationErrorsComponent, TransactionOptionsComponent, TransactionPreviewComponent, ExecutionTimeDisplayComponent, SponsorshipManageComponent, SponsorshipTransferComponent, SponsorshipCosignComponent, SponsorshipDeleteComponent, SponsorshipLedgerComponent],
     templateUrl: './account-sponsorship.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountSponsorshipComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     readonly connectionGuard = inject(ConnectionGuardService);
     readonly walletManagerService = inject(WalletManagerService);
     readonly sponsorshipStore = inject(SponsorshipStoreService);
     readonly sponsorshipBuilder = inject(SponsorshipTransactionBuilderService);
     readonly sponsorshipOrchestrator = inject(SponsorshipTransactionOrchestratorService);
     readonly sponsorshipViewModel = inject(SponsorshipTransactionViewModelService);
     private readonly rightPanelService = inject(RightPanelService);
     private readonly reserveService = inject(XrpReserveService);
     private accountDetailsRequestId = 0;
     private accountDetailsInFlightKey = '';
     private accountDetailsLoadingRequestId: number | null = null;
     private routeQueryParamsSubscription?: Subscription;
     readonly sponsorshipDrawerOpen = signal(false);
     private sponsorshipReturnFocus: HTMLElement | null = null;
     private sponsorshipBodyOverflow: string | null = null;

     readonly menuTabs = SPONSORSHIP_TABS;
     readonly tabMeta = SPONSORSHIP_TAB_META;
     readonly validationErrors = signal<string[]>([]);
     readonly submissionErrors = signal<string[]>([]);

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }

     readonly displayedValidationErrors = computed(() => [...new Set([...this.validationErrors(), ...this.sponsorshipFieldErrors(), ...this.submissionErrors()])]);

     private sponsorshipWalletAddress(): string {
          return this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.classicAddress || this.currentWallet()?.address || '';
     }

     /** Sponsor is the Owner of a Sponsorship object. The sponsee is its Sponsee. A sponsored ledger object names its sponsor in Sponsor and its owner is the sponsee. */
     sponsorshipEntryRole(entry: any): 'sponsor' | 'sponsee' | '' {
          const wallet = this.sponsorshipWalletAddress();
          if (!entry || !wallet) return '';
          if (entry.LedgerEntryType === 'Sponsorship') {
               if (entry.Owner === wallet) return 'sponsor';
               if (entry.Sponsee === wallet) return 'sponsee';
               return '';
          }
          if (entry.Sponsor) {
               if (entry.Owner === wallet) return 'sponsee';
               if (entry.Sponsor === wallet) return 'sponsor';
          }
          return '';
     }

     sponsorshipEntryRoleLabel(entry: any): string {
          const role = this.sponsorshipEntryRole(entry);
          if (role === 'sponsor') return 'You are the sponsor';
          if (role === 'sponsee') return 'You are the sponsee';
          return '';
     }

     canManageSponsorshipEntry(entry: any): boolean {
          return entry?.LedgerEntryType === 'Sponsorship' && this.sponsorshipEntryRole(entry) === 'sponsor';
     }

     canDeleteSponsorshipEntry(entry: any): boolean {
          return entry?.LedgerEntryType === 'Sponsorship';
     }

     private sponsorshipCounterparty(entry: any): string {
          const role = this.sponsorshipEntryRole(entry);
          if (entry?.LedgerEntryType === 'Sponsorship') return String((role === 'sponsee' ? entry.Owner : entry.Sponsee) || '');
          if (entry?.Sponsor) return String((role === 'sponsor' ? entry.Owner : entry.Sponsor) || '');
          return String(entry?.Owner || '');
     }

     readonly sponsorshipFieldErrors = computed(() => {
          const tab = this.sponsorshipViewModel.activeTab();
          const wallet = this.sponsorshipWalletAddress();
          const errors: string[] = [];
          if (!wallet) return errors;
          if (tab === 'manage' || tab === 'delete') {
               const counterparty = this.sponsorshipStore.counterpartyAddress().trim();
               if (counterparty && counterparty === wallet) errors.push('The counterparty account must differ from the selected wallet. An account cannot sponsor itself.');
          }
          if (tab === 'delete') {
               const counterparty = this.sponsorshipStore.counterpartyAddress().trim();
               const role = this.sponsorshipStore.sponsorshipRole();
               if (counterparty && xrpl.isValidAddress(counterparty) && counterparty !== wallet) {
                   const relationships = this.sponsorshipStore.ledgerObjects().filter((entry: any) => entry.LedgerEntryType === 'Sponsorship');
                   const matches = relationships.some((entry: any) => (role === SPONSORSHIP_ROLE.SPONSOR ? entry.Owner === wallet && entry.Sponsee === counterparty : entry.Sponsee === wallet && entry.Owner === counterparty));
                   if (relationships.length > 0 && !matches) {
                        errors.push(role === SPONSORSHIP_ROLE.SPONSOR ? 'No sponsorship relationship was found where this wallet is the sponsor and the counterparty is the sponsee. Check the role and the counterparty account.' : 'No sponsorship relationship was found where this wallet is the sponsee and the counterparty is the sponsor. Check the role and the counterparty account.');
                   }
               }
          }
          if (tab === 'transfer' && this.sponsorshipStore.transferAction() === 'end') {
               const sponsee = this.sponsorshipStore.transferSponsee().trim();
               if (sponsee && sponsee === wallet) errors.push('The sponsee account must differ from the selected wallet. Leave it blank if this wallet is the sponsee.');
          }
          return errors;
     });
     readonly canPerformAction = computed(() => {
          if (!this.connectionGuard.isConnectionReady() || !this.canSubmit()) return false;
          const tab = this.sponsorshipViewModel.activeTab();
          const form = this.sponsorshipStore.getFormState();

          switch (tab) {
               case 'manage':
                    return xrpl.isValidAddress(form.counterpartyAddress) && this.hasValidManageModification(form);
               case 'delete':
                    return xrpl.isValidAddress(form.counterpartyAddress);
               case 'transfer':
                    if (form.objectId.trim() && !/^[A-Fa-f0-9]{64}$/.test(form.objectId.trim())) return false;
                    if (form.transferAction === 'end') {
                         if (form.objectId.trim()) {
                              if (form.transferSponsee.trim()) {
                                   return xrpl.isValidAddress(form.transferSponsee) && form.transferSponsee !== this.currentWallet()?.classicAddress;
                              }
                              return true;
                         }
                         if (!form.transferSponsee.trim()) {
                              return !!this.sponsorshipStore.accountSponsor();
                         }
                         return xrpl.isValidAddress(form.transferSponsee) && form.transferSponsee !== this.currentWallet()?.classicAddress;
                    }
                    if (!xrpl.isValidAddress(form.newSponsorAddress)) return false;
                    if (form.newSponsorAddress === this.currentWallet()?.classicAddress) return false;
                    return true;
               case 'cosign':
                    return form.signedTransactionInput.trim() !== '' && !this.sponsorshipStore.cosignValidationError();
               case 'ledger':
                    return !this.sponsorshipStore.isLedgerLoading() && this.hasWallets();
               default:
                    return false;
          }
     });

     getButtonTooltip(): string {
          if (!this.connectionGuard.isConnectionReady()) return 'Connection not ready. Please wait.';
          if (!this.isIdle()) return 'Wait for the current transaction to finish.';
          if (!this.hasWallets()) return 'Select a wallet first.';

          const tab = this.sponsorshipViewModel.activeTab();
          const form = this.sponsorshipStore.getFormState();
          if (tab === 'manage') {
               if (!xrpl.isValidAddress(form.counterpartyAddress)) return 'Please enter or select a valid sponsee account.';
               if (!this.hasValidManageModification(form)) return this.getManageModificationTooltip(form);
          }
          if (tab === 'delete' && !xrpl.isValidAddress(form.counterpartyAddress)) return 'Please enter or select a valid counterparty account.';
          if (tab === 'transfer') {
               if (form.objectId.trim() && !/^[A-Fa-f0-9]{64}$/.test(form.objectId.trim())) return 'Object ID must be a 64-character hexadecimal ledger index.';
               if (form.transferAction === 'end') {
                    if (form.objectId.trim()) {
                         if (form.transferSponsee.trim() && !xrpl.isValidAddress(form.transferSponsee)) return 'Please enter or select a valid sponsee account.';
                         if (form.transferSponsee.trim() === this.currentWallet()?.classicAddress) return 'The sponsee account must differ from the selected wallet.';
                    } else if (!form.transferSponsee.trim()) {
                         if (!this.sponsorshipStore.accountSponsor()) return 'Please enter or select the sponsee account.';
                    } else {
                         if (!xrpl.isValidAddress(form.transferSponsee)) return 'Please enter or select a valid sponsee account.';
                         if (form.transferSponsee === this.currentWallet()?.classicAddress) return 'The sponsee account must differ from the selected wallet.';
                    }
               } else {
                    if (!xrpl.isValidAddress(form.newSponsorAddress)) return 'Please select a valid new sponsor.';
                    if (form.newSponsorAddress === this.currentWallet()?.classicAddress) return 'The new sponsor account must differ from the selected wallet.';
               }
          }
          if (tab === 'cosign') {
               if (!form.signedTransactionInput.trim()) return 'Paste a signed transaction JSON or transaction blob.';
               if (this.sponsorshipStore.cosignValidationError()) return this.sponsorshipStore.cosignValidationError();
          }
          if (tab === 'ledger' && this.sponsorshipStore.isLedgerLoading()) return 'Ledger data is loading. Please wait.';
          return 'Please complete all required sponsorship fields.';
     }

     private hasValidManageModification(form: SponsorshipFormState): boolean {
          const feeValid = this.isOptionalXrpDeltaValid(form.feeBudgetDeltaXrp);
          const maxFeeValid = this.isOptionalMaxFeeValid(form.maxFeeXrp);
          const ownerCountValid = this.isOptionalOwnerCountValid(form.ownerCountDelta);
          if (!feeValid || !maxFeeValid || !ownerCountValid) return false;

          return form.feeBudgetDeltaXrp.trim() !== '' || form.maxFeeXrp.trim() !== '' || form.ownerCountDelta.trim() !== '' || form.feeSignatureRequirement !== 'unchanged' || form.reserveSignatureRequirement !== 'unchanged';
     }

     private getManageModificationTooltip(form: SponsorshipFormState): string {
          if (!this.isOptionalXrpDeltaValid(form.feeBudgetDeltaXrp)) return 'Fee budget change must be a non-zero XRP amount with no more than six decimal places.';
          if (!this.isOptionalMaxFeeValid(form.maxFeeXrp)) return 'Maximum sponsored fee must be zero or a positive XRP amount with no more than six decimal places.';
          if (!this.isOptionalOwnerCountValid(form.ownerCountDelta)) return 'Reserve allowance change must be a non-zero whole number.';
          return 'Please enter at least one fee, reserve, or signature setting to update.';
     }

     private isOptionalXrpDeltaValid(value: string): boolean {
          const trimmed = value.trim();
          if (!trimmed) return true;
          return /^-?(?:0|[1-9]\d*)(?:\.\d{1,6})?$/.test(trimmed) && !/^[-]?0+(?:\.0+)?$/.test(trimmed);
     }

     private isOptionalMaxFeeValid(value: string): boolean {
          const trimmed = value.trim();
          if (!trimmed) return true;
          return /^(?:0|[1-9]\d*)(?:\.\d{1,6})?$/.test(trimmed);
     }

     private isOptionalOwnerCountValid(value: string): boolean {
          const trimmed = value.trim();
          if (!trimmed) return true;
          return /^-?\d+$/.test(trimmed) && Number(trimmed) !== 0 && Number.isSafeInteger(Number(trimmed));
     }

     constructor() {
          super(inject(WalletManagerService), inject(TransactionUiService), inject(TransactionDropdownService), inject(WalletDataService), inject(TxEnvironmentService), inject(CopyUtilService), inject(ToastService), inject(AcccountDataService), inject(ActivatedRoute), inject(StorageService));
          let initialized = false;
          effect(() => {
               this.reserveService.network();
               if (initialized) untracked(() => void this.getAccountDetails(true));
               initialized = true;
          });
     }

     ngOnInit(): void {
          this.transactionDropdownService.loadCustomDestinations();
          this.setRightPanel();
          this.applyTabFromQueryParam(this.route, SPONSORSHIP_TAB, tab => this.setTab(tab));
          this.routeQueryParamsSubscription = this.route.queryParamMap.subscribe(queryParams => {
               const tab = queryParams.get('tab');
               if (tab && SPONSORSHIP_TAB.includes(tab as SponsorshipTab)) {
                    this.setTab(tab as SponsorshipTab);
               }
          });
          void this.getAccountDetails(false);
     }

     ngOnDestroy(): void {
          this.routeQueryParamsSubscription?.unsubscribe();
          this.accountDetailsRequestId++;
          this.accountDetailsLoadingRequestId = null;
          this.accountDetailsInFlightKey = '';
          this.isSummaryLoading.set(false);
          this.sponsorshipStore.setField('isLedgerLoading', false);
          this.sponsorshipStore.clearCosignTransaction();
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.sponsorshipBodyOverflow !== null) document.body.style.overflow = this.sponsorshipBodyOverflow;
     }

     private setRightPanel(): void {
          const tab = this.sponsorshipViewModel.activeTab();
          this.rightPanelService.setPanel({
               summaryComponent: SponsorshipSummaryComponent,
               mainComponent: SponsorshipRequirementInfoComponent,
               summaryLabel: () => {
                    const summary = this.sponsorshipViewModel.accountSummary();
                    const count = (summary?.sponsorshipEntries ?? 0) + (summary?.sponsoredEntries ?? 0);
                    return `${count} ${count === 1 ? 'Sponsorship Object' : 'Sponsorship Objects'}`;
               },
               executionSteps:
                    tab === 'cosign'
                         ? [
                                {
                                     title: 'Co-sign as Transaction',
                                     body: 'This tab signs a transaction for a submitting account; it does not submit the transaction.',
                                },
                                {
                                     title: 'Step One: Wallet B constructs and signs',
                                     body: 'Construct a Payment transaction with Account set to Wallet B, Destination set to Wallet C, the XRP Amount, Sponsor set to Wallet A, and SponsorFlags set to 1. Use a reasonable Fee value before signing. Wallet A must sign the exact Fee value; changing it later invalidates the sponsor signature.',
                                },
                                {
                                     title: 'Step Two: Wallet A adds the sponsor signature',
                                     body: '1. Select Wallet A in the wallet panel.\n2. Paste the signed transaction JSON or blob from Wallet B.\n3. Confirm that Sponsor is Wallet A and SponsorFlags is 1.\n4. Select Add Sponsor Signature.\n5. Copy the resulting signed transaction blob containing both signatures.',
                                },
                                {
                                     title: 'Step Three: Wallet B submits',
                                     body: 'Return to Wallet B and paste the final signed blob into the submission interface, then submit it to the XRPL network.',
                                },
                                {
                                     title: 'Important Notes',
                                     body: 'The fee is deducted from the prefunded Sponsorship balance before falling back to Wallet A. The Fee cannot exceed the Sponsorship MaxFee or the transaction will fail. Sponsorship does not transfer XRP; Wallet B must hold enough XRP for the Amount transfer.',
                                },
                           ]
                         : tab === 'transfer'
                           ? [
                                  {
                                       title: 'Transfer Reserve',
                                       body: 'Change reserve sponsorship by ending, creating, or reassigning sponsorship.',
                                  },
                                  {
                                       title: 'Step One: Choose the Transfer action',
                                       body: 'End sponsorship: leave Object ID blank for account-level sponsorship or enter a 64-character ledger index for an object. If the selected wallet is the sponsor, select the sponsee; if it is the sponsee, leave that field blank.\n\nSponsor or reassign: enter an Object ID for object-level sponsorship or leave it blank for account-level sponsorship. Select the New sponsor account wallet.',
                                  },
                                  {
                                       title: 'Step Two: Review and submit',
                                       body: 'Review the preview and select Submit Transfer for direct submission, or Build Blob for start and reassign operations that need external co-signing. Account-level create and reassign operations require signatures from the submitting account and new sponsor.',
                                  },
                                  {
                                       title: 'Step Three: Add the new sponsor signature if required',
                                       body: 'If the app provides a partially signed transaction, select the new sponsor wallet, paste the transaction JSON or blob, confirm its sponsorship fields, and select Add Sponsor Signature. Copy the resulting blob containing both signatures.',
                                  },
                                  {
                                       title: 'Step Four: Submit the final transaction',
                                       body: 'Return to the submitting account, paste the final blob containing both signatures, and submit it to the XRPL network.',
                                  },
                                  {
                                       title: 'Important Notes',
                                       body: 'Sponsorship shifts reserve responsibility; it does not transfer funds. The sponsor must have enough available reserve. A multi-sign sponsor may require additional signer weight. Object-level operations affect only the selected ledger object.',
                                  },
                             ]
                           : null,
          });
     }

     setTab(tab: string): void {
          if (SPONSORSHIP_TAB.includes(tab as SponsorshipTab)) {
               const nextTab = tab as SponsorshipTab;
               if (this.sponsorshipViewModel.activeTab() !== nextTab) {
                    this.clearTransactionPreview();
                    this.clearExecutionTime();
                    this.validationErrors.set([]);
                    this.submissionErrors.set([]);
                    this.sponsorshipStore.resetForm();
                    this.sponsorshipStore.setField('objectId', '');
                    this.sponsorshipStore.clearCosignTransaction();
               }
               if (nextTab === 'cosign') {
                    this.sponsorshipStore.clearCosignTransaction();
               }
               this.sponsorshipViewModel.activeTab.set(nextTab);
               this.setRightPanel();
          }
     }

     openSponsorshipOperation(tab: string, entry?: any): void {
          this.setTab(tab);
          this.validationErrors.set([]);
          this.submissionErrors.set([]);
          this.clearTransactionPreview();
          this.clearExecutionTime();
          if (entry) {
               const role = this.sponsorshipEntryRole(entry);
               const counterparty = this.sponsorshipCounterparty(entry);
               const objectId = entry.ObjectID || (entry.LedgerEntryType === 'Sponsorship' ? '' : entry.index) || '';
               if (counterparty) this.sponsorshipStore.setField('counterpartyAddress', String(counterparty));
               if (objectId) this.sponsorshipStore.setField('objectId', String(objectId));
               if (tab === 'delete' && role) {
                    this.sponsorshipStore.setField('sponsorshipRole', role === 'sponsee' ? SPONSORSHIP_ROLE.SPONSEE : SPONSORSHIP_ROLE.SPONSOR);
               }
               if (tab === 'transfer') {
                    // The sponsor names the sponsee. The sponsee leaves this blank.
                    const sponsee = entry.LedgerEntryType === 'Sponsorship' ? entry.Sponsee : entry.Owner;
                    this.sponsorshipStore.setField('transferSponsee', role === 'sponsor' ? String(sponsee || '') : '');
                    if (entry.LedgerEntryType !== 'Sponsorship') this.sponsorshipStore.setField('transferAction', 'end');
               }
          }
          this.openSponsorshipDrawer();
          if (tab === 'ledger' && this.hasWallets()) void this.getAccountDetails(false);
     }

     openSponsorshipDrawer(): void {
          if (typeof document !== 'undefined' && !this.sponsorshipDrawerOpen()) {
               this.sponsorshipReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.sponsorshipBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.sponsorshipDrawerOpen.set(true);
     }

     closeSponsorshipDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.sponsorshipDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.sponsorshipBodyOverflow !== null) {
               document.body.style.overflow = this.sponsorshipBodyOverflow;
               this.sponsorshipBodyOverflow = null;
          }
          const target = this.sponsorshipReturnFocus;
          this.sponsorshipReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          return this.tabMeta[this.sponsorshipViewModel.activeTab()]?.title || 'Sponsorship Operation';
     }

     operationDescription(): string {
          return this.tabMeta[this.sponsorshipViewModel.activeTab()]?.desc || 'Configure this sponsorship operation.';
     }

     operationEntryTitle(entry: any): string {
          return this.sponsorshipViewModel.getLedgerEntryType(entry);
     }

     async submitSponsorshipSet(isDelete = false): Promise<void> {
          try {
               const account = this.currentWallet()?.classicAddress;

               this.submissionErrors.set([]);
               if (!account) {
                    this.reportPageError('Select a wallet first.');
                    return;
               }

               if (this.sponsorshipFieldErrors().length > 0) {
                    this.reportPageError(this.sponsorshipFieldErrors()[0]);
                    return;
               }

               const form = this.sponsorshipStore.getFormState();

               form.sponsorshipRole = isDelete ? form.sponsorshipRole : SPONSORSHIP_ROLE.SPONSOR;

               form.deleteSponsorship = isDelete;

               const tx = this.sponsorshipBuilder.buildSponsorshipSet(account, form);

               await this.executeTransaction(tx);
          } catch (error) {
               this.reportPageError(error instanceof Error ? error.message : 'Unable to prepare sponsorship transaction.');
          }
     }

     // async submitSponsorshipSet(isDelete = false): Promise<void> {
     //      try {
     //           const account = this.currentWallet()?.classicAddress;
     //           if (!account) throw new Error('Select a wallet first.');
     //           const form = this.sponsorshipStore.getFormState();
     //           form.sponsorshipRole = isDelete ? form.sponsorshipRole : SPONSORSHIP_ROLE.SPONSOR;
     //           form.deleteSponsorship = isDelete;
     //           const tx = this.sponsorshipBuilder.buildSponsorshipSet(account, form);
     //           await this.executeTransaction(tx);
     //      } catch (error) {
     //           this.toastService.error(error instanceof Error ? error.message : 'Unable to prepare sponsorship transaction.', AppConstants.TOAST.ERROR);
     //      }
     // }

     async submitSponsorshipTransfer(): Promise<void> {
          try {
               const account = this.currentWallet()?.classicAddress;

               this.submissionErrors.set([]);
               if (!account) {
                    this.reportPageError('Select a wallet first.');
                    return;
               }

               if (this.sponsorshipFieldErrors().length > 0) {
                    this.reportPageError(this.sponsorshipFieldErrors()[0]);
                    return;
               }

               const form = this.sponsorshipStore.getFormState();

               const tx = this.sponsorshipBuilder.buildSponsorshipTransfer(account, form);

               const relatedAccount = form.transferAction === 'end' ? form.transferSponsee.trim() : form.newSponsorAddress.trim();

               const sponsorAddress = 'Sponsor' in tx && typeof tx.Sponsor === 'string' ? tx.Sponsor : '';

               await this.executeTransaction(tx, sponsorAddress, relatedAccount);
          } catch (error) {
               this.reportPageError(error instanceof Error ? error.message : 'Unable to prepare sponsorship transfer.');
          }
     }

     // async submitSponsorshipTransfer(): Promise<void> {
     //      try {
     //           const account = this.currentWallet()?.classicAddress;
     //           if (!account) throw new Error('Select a wallet first.');
     //           const form = this.sponsorshipStore.getFormState();
     //           const tx = this.sponsorshipBuilder.buildSponsorshipTransfer(account, form);
     //           const relatedAccount = form.transferAction === 'end' ? form.transferSponsee.trim() : form.newSponsorAddress.trim();
     //           const sponsorAddress = 'Sponsor' in tx && typeof tx.Sponsor === 'string' ? tx.Sponsor : '';
     //           await this.executeTransaction(tx, sponsorAddress, relatedAccount);
     //      } catch (error) {
     //           this.toastService.error(error instanceof Error ? error.message : 'Unable to prepare sponsorship transfer.', AppConstants.TOAST.ERROR);
     //      }
     // }

     async buildSponsorshipTransferBlob(): Promise<void> {
          try {
               this.submissionErrors.set([]);
               const account = this.currentWallet()?.classicAddress;
               if (!account) throw new Error('Select a wallet first.');
               const form = this.sponsorshipStore.getFormState();
               if (form.transferAction === 'end') throw new Error('Building a blob is available only for start and reassign reserve sponsorship.');

               const tx = this.sponsorshipBuilder.buildSponsorshipTransfer(account, form);
               const result = await this.sponsorshipOrchestrator.prepareSponsorshipTransferBlob(tx);

               this.sponsorshipStore.clearCosignTransaction();
               this.sponsorshipStore.setField('signedTransactionInput', result.txBlob);
               this.sponsorshipStore.setField('signedTransactionBlob', '');
               this.sponsorshipStore.setField('signingHash', '');
               this.sponsorshipStore.setField('signedTransactionJson', JSON.stringify(result.txJson, null, 2));
               this.sponsorshipStore.setField('cosignReferenceFee', typeof result.txJson.Fee === 'string' ? result.txJson.Fee : '');
               this.sponsorshipStore.setField('cosignValidationError', '');
               this.sponsorshipViewModel.activeTab.set('cosign');
               this.setRightPanel();
               this.toastService.success('The submitting account signed the transaction. Continue in Co-sign Transaction to add the sponsor signature.', AppConstants.TOAST.SUCCESS);
          } catch (error) {
               const message = error instanceof Error ? error.message : 'Unable to build the sponsorship transfer blob.';

               this.reportPageError(message);
          }
          // } catch (error) {
          //      const message = error instanceof Error ? error.message : 'Unable to build the sponsorship transfer blob.';
          //      this.toastService.error(message, AppConstants.TOAST.ERROR);
          // }
     }

     signAsSponsor(): void {
          try {
               this.submissionErrors.set([]);
               const wallet = this.walletManagerService.getSelectedWallet();
               if (!wallet) throw new Error('Select the sponsor wallet first.');
               this.sponsorshipStore.clearSignedTransaction();
               const signed = this.sponsorshipOrchestrator.signAsSponsor(this.sponsorshipStore.signedTransactionInput(), wallet, this.sponsorshipStore.cosignReferenceFee());
               this.sponsorshipStore.setField('signedTransactionJson', JSON.stringify(signed.tx, null, 2));
               this.sponsorshipStore.setField('signedTransactionBlob', signed.txBlob);
               this.sponsorshipStore.setField('signingHash', signed.hash);
               this.sponsorshipStore.setField('cosignValidationError', '');
               this.toastService.success('Sponsor signature added. Share the signed transaction blob with the submitting account.', AppConstants.TOAST.SUCCESS);
          } catch (error) {
               console.error('Sponsor co-signing failed:', error);

               const message = error instanceof Error ? error.message : 'Unable to sign as sponsor.';

               this.sponsorshipStore.setField('cosignValidationError', message);

               this.reportPageError(message);
          }
          // } catch (error) {
          //      console.error('Sponsor co-signing failed:', error);
          //      const message = error instanceof Error ? error.message : 'Unable to sign as sponsor.';
          //      this.sponsorshipStore.setField('cosignValidationError', message);
          //      this.toastService.error(message, AppConstants.TOAST.ERROR);
          // }
     }

     clearFields(): void {
          this.validationErrors.set([]);
          this.submissionErrors.set([]);
          this.sponsorshipStore.resetForm();
          this.sponsorshipStore.clearSignedTransaction();
          this.txUiService.clearAllOptionsAndMessages();
          this.clearTransactionPreview();
          this.xrplTxOptionsStore.reset();
     }


     protected override clearStaleAccountData(): void {
          this.sponsorshipStore.setField('ledgerObjects', []);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          await this.getAccountDetails(false);
     }

     protected async refreshAccountObject(env: PrepareTxEnvironmentResult): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          this.updateSharedObjectsStore(env);
          this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
          this.setLedgerData(env);
     }

     protected clearInputFields(): void {
          this.sponsorshipStore.resetForm();
     }

     async getAccountDetails(forceRefresh = false): Promise<void> {
          const wallet = this.walletManagerService.getSelectedWallet();
          const selectedAddress = wallet?.classicAddress;
          if (!wallet || !selectedAddress) {
               this.accountDetailsRequestId++;
               this.accountDetailsLoadingRequestId = null;
               this.accountDetailsInFlightKey = '';
               this.isSummaryLoading.set(false);
               this.sponsorshipStore.setField('isLedgerLoading', false);
               this.sponsorshipStore.setField('ledgerObjects', []);
               this.sponsorshipStore.setField('accountObjects', []);
               this.sponsorshipStore.setField('accountSponsor', null);
               return;
          }

          const network = this.reserveService.network();
          const inFlightKey = `${selectedAddress}:${network}:${forceRefresh ? 'force' : 'cache'}`;
          if (!forceRefresh && this.accountDetailsInFlightKey === inFlightKey) return;
          const requestId = ++this.accountDetailsRequestId;
          this.accountDetailsLoadingRequestId = requestId;
          this.accountDetailsInFlightKey = inFlightKey;
          this.reserveService.clearReserves(selectedAddress, network);
          this.isSummaryLoading.set(true);
          this.sponsorshipStore.setField('isLedgerLoading', true);
          try {
               const env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: false,
                    forceRefresh,
               });
               if (requestId !== this.accountDetailsRequestId || network !== this.reserveService.network() || selectedAddress !== this.walletManagerService.getSelectedWallet()?.classicAddress) return;
               this.updateSharedObjectsStore(env);
               this.setLedgerData(env);
               const rates = await this.xrplCache.getXrpReserve(env.client, selectedAddress, forceRefresh);
               if (requestId !== this.accountDetailsRequestId || network !== this.reserveService.network() || selectedAddress !== this.walletManagerService.getSelectedWallet()?.classicAddress) return;
               this.reserveService.refreshReserves(selectedAddress, network, rates);
          } catch (error) {
               if (requestId === this.accountDetailsRequestId && network === this.reserveService.network()) {
                    console.error('Failed to load sponsorship ledger or reserve data:', error);
                    this.toastService.error(error instanceof Error ? error.message : 'Failed to load sponsorship ledger or reserve data.', AppConstants.TOAST.ERROR);
               }
          } finally {
               if (this.accountDetailsLoadingRequestId === requestId) {
                    this.isSummaryLoading.set(false);
                    this.sponsorshipStore.setField('isLedgerLoading', false);
                    this.accountDetailsInFlightKey = '';
                    this.accountDetailsLoadingRequestId = null;
               }
          }
     }

     private setLedgerData(env: PrepareTxEnvironmentResult): void {
          const ledger = this.sponsorshipViewModel.buildLedgerState(env);
          this.sponsorshipStore.setField('ledgerObjects', ledger.ledgerObjects);
          this.sponsorshipStore.setField('accountObjects', env.accountObjects?.result?.account_objects ?? []);
          this.sponsorshipStore.setField('accountSponsor', ledger.accountSponsor);
     }

     private async executeTransaction(tx: xrpl.SponsorshipSet | xrpl.SponsorshipTransfer, sponsorAddress = '', relatedAccount = ''): Promise<void> {
          await this.withPerf('executeSponsorshipTransaction', async () => {
               this.clearTransactionPreview();

               const result = await this.sponsorshipOrchestrator.executeTransaction(tx, sponsorAddress);

               // Transaction failed
               if (!result.success) {
                    this.reportPageError(result.error || `${tx.TransactionType} failed.`);
                    return;
               }

               // Additional sponsor signature required
               if (result.needsSponsorSignature && result.partialSignedTxBlob) {
                    this.sponsorshipStore.clearSignedTransaction();

                    this.sponsorshipStore.setField('signedTransactionInput', result.partialSignedTxBlob);

                    this.sponsorshipStore.setField('signedTransactionBlob', '');

                    this.sponsorshipStore.setField('signingHash', result.partialSignedTxHash || '');

                    try {
                         const decoded = xrpl.decode(result.partialSignedTxBlob) as Record<string, unknown>;

                         this.sponsorshipStore.setField('signedTransactionJson', JSON.stringify(decoded, null, 2));

                         this.sponsorshipStore.setField('cosignReferenceFee', typeof decoded['Fee'] === 'string' ? decoded['Fee'] : '');
                    } catch {
                         this.sponsorshipStore.setField('signedTransactionJson', '');
                    }

                    this.sponsorshipViewModel.activeTab.set('cosign');
                    this.setRightPanel();

                    this.toastService.success('The submitting account signed the transaction. Continue in Co-sign Transaction to add the sponsor signature.', AppConstants.TOAST.SUCCESS);

                    return;
               }

               // Simulation completed
               if (result.simulated) {
                    this.toastService.success(`Simulated ${tx.TransactionType}.`, AppConstants.TOAST.SUCCESS, false, result.hash, this.txUiService.explorerUrl() + 'tx/');
                    return;
               }

               // Missing refresh context
               if (!result.client || !result.wallet) {
                    this.reportPageError('Transaction completed without an account refresh context.');
                    return;
               }

               // Successful transaction
               await this.handleTxResult({ success: true }, result.client, result.wallet, relatedAccount || null, null, '', { includeTicketObjects: true });
          });
     }

     // private async executeTransaction(tx: xrpl.SponsorshipSet | xrpl.SponsorshipTransfer, sponsorAddress = '', relatedAccount = ''): Promise<void> {
     //      await this.withPerf('executeSponsorshipTransaction', async () => {
     //           this.clearTransactionPreview();
     //           const result = await this.sponsorshipOrchestrator.executeTransaction(tx, sponsorAddress);
     //           if (!result.success) {
     //                this.toastService.error(result.error || `${tx.TransactionType} failed.`, AppConstants.TOAST.ERROR);
     //                return;
     //           }
     //           if (result.needsSponsorSignature && result.partialSignedTxBlob) {
     //                this.sponsorshipStore.clearSignedTransaction();
     //                this.sponsorshipStore.setField('signedTransactionInput', result.partialSignedTxBlob);
     //                this.sponsorshipStore.setField('signedTransactionBlob', '');
     //                this.sponsorshipStore.setField('signingHash', result.partialSignedTxHash || '');
     //                try {
     //                     const decoded = xrpl.decode(result.partialSignedTxBlob) as Record<string, unknown>;
     //                     this.sponsorshipStore.setField('signedTransactionJson', JSON.stringify(decoded, null, 2));
     //                     this.sponsorshipStore.setField('cosignReferenceFee', typeof decoded['Fee'] === 'string' ? decoded['Fee'] : '');
     //                } catch {
     //                     this.sponsorshipStore.setField('signedTransactionJson', '');
     //                }
     //                this.sponsorshipViewModel.activeTab.set('cosign');
     //                this.setRightPanel();
     //                this.toastService.success('The submitting account signed the transaction. Continue in Co-sign Transaction to add the sponsor signature.', AppConstants.TOAST.SUCCESS);
     //                return;
     //           }
     //           if (result.simulated) {
     //                this.toastService.success(`Simulated ${tx.TransactionType}.`, AppConstants.TOAST.SUCCESS, false, result.hash, this.txUiService.explorerUrl() + 'tx/');
     //                return;
     //           }
     //           if (!result.client || !result.wallet) {
     //                this.toastService.error('Transaction completed without an account refresh context.', AppConstants.TOAST.ERROR);
     //                return;
     //           }
     //           await this.handleTxResult({ success: true }, result.client, result.wallet, relatedAccount || null, null, '', { includeTicketObjects: true });
     //      });
     // }

     private clearTransactionPreview(): void {
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
     }
}

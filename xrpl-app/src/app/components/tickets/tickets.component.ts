import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, ChangeDetectorRef, computed, effect, signal, output } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import * as xrpl from 'xrpl';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { OverlayModule } from '@angular/cdk/overlay';
import { AppConstants } from '../../core/app.constants';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { WalletManagerService, Wallet } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { XrplTransactionService } from '../../services/xrpl-transactions/xrpl-transaction.service';
import { TicketsOrchestratorService } from '../../services/tickets/tickets-orchestrator/tickets-orchestrator.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { TicketsUtilService } from '../../services/tickets/tickets-util/tickets-util.service';
import { ActivatedRoute } from '@angular/router';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { TICKET_TAB_META, TICKET_TABS } from './constants/tickets.ui';
import { TICKET_TAB } from './constants/tickets.constants';
import { TicketsViewModelService } from '../../services/tickets/tickets-view-model/tickets-view-model.service';
import { TicketActionTypes, TicketTxConfig } from './constants/tickets.types';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { TicketStore } from '../../services/tickets/tickets-store/tickets-store.service';
import { TicketsRequirementsInfoComponent } from './ui-components/tickets-requirements-info/tickets-requirements-info.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { TicketsCreateComponent } from './tabs/tickets-create/tickets-create.component';
import { TicketsDeleteComponent } from './tabs/tickets-delete/tickets-delete.component';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { TicketsSummaryComponent } from './ui-components/tickets-summary/tickets-summary.component';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';

@Component({
     selector: 'app-tickets',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, ButtonTooltipComponent, ValidationErrorsComponent, OverlayModule, TransactionPreviewComponent, WarningMessageComponent, ExecutionTimeDisplayComponent, TransactionOptionsComponent, TicketsCreateComponent, TicketsDeleteComponent],
     templateUrl: './tickets.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateTicketsComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly ticketsOrchestratorService = inject(TicketsOrchestratorService);
     public readonly ticketsUtilService = inject(TicketsUtilService);
     public readonly ticketsViewModelService = inject(TicketsViewModelService);
     public readonly ticketStore = inject(TicketStore);
     private readonly rightPanelService = inject(RightPanelService);
     public readonly cdr = inject(ChangeDetectorRef);
     public readonly tabs = TICKET_TABS;
     public readonly tabMeta = TICKET_TAB_META;
     public canCreateTicket = signal(false);
     readonly validationErrors = signal<string[]>([]);

     readonly submissionErrors = signal<string[]>([]);

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }

     readonly displayedValidationErrors = computed(() => [...new Set([...this.validationErrors(), ...this.roleValidationErrors(), ...this.submissionErrors()])]);

     /** Tickets belong to the account that created them, and this page only loads the selected wallet's own tickets. */
     readonly roleValidationErrors = computed(() => {
          if (this.ticketsViewModelService.activeTab() !== 'deleteTicket') return [];
          if (!this.hasWallets() || this.isSummaryLoading()) return [];
          const count = this.xrplTxOptionsStore.walletTicketCount();
          if (typeof count === 'number' && count <= 0 && this.xrplTxOptionsStore.selectedTicketSequences().length === 0) return ['This wallet has no tickets to delete. Only the account that created a ticket can delete it.'];
          return [];
     });
     readonly ticketDrawerOpen = signal(false);
     private ticketReturnFocus: HTMLElement | null = null;
     private ticketBodyOverflow: string | null = null;

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();
     }

     activeTabForRequirements = computed(() => this.ticketsViewModelService.activeTab());
     readonly summaryExpanded = signal<boolean>(false);
     readonly shouldShowTransactionOptions = computed(() => {
          const tab = this.ticketsViewModelService.activeTab();
          return tab === 'createTicket' || (tab === 'deleteTicket' && this.xrplTxOptionsStore.walletTicketCount() > 0);
     });

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, TICKET_TAB, tab => this.setTab(tab));

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.ticketBodyOverflow !== null) document.body.style.overflow = this.ticketBodyOverflow;
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });


     protected override clearStaleAccountData(): void {
          this.xrplTxOptionsStore.setField('ticketArray', []);
          this.xrplTxOptionsStore.setField('allTicketsForWallet', []);
          this.xrplTxOptionsStore.setField('walletTicketCount', 0);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.rightPanelService.resetFilters();
          await this.getTickets(false);
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');
     }

     onWalletSelected(wallet: Wallet): void {
          this.selectWallet(wallet);
     }

     async setTab(tab: string): Promise<void> {
          if (!TICKET_TAB.includes(tab as any)) return;
          this.validationErrors.set([]);
          this.submissionErrors.set([]);
          this.ticketsViewModelService.activeTab.set(tab as TicketActionTypes);
          this.clearInputFields();
          if (this.hasWallets()) await this.getTickets(false);
     }

     openTicketOperation(tab: string, sequence?: string): void {
          if (!TICKET_TAB.includes(tab as any)) return;
          this.validationErrors.set([]);
          this.submissionErrors.set([]);
          this.ticketsViewModelService.activeTab.set(tab as TicketActionTypes);
          this.clearInputFields();
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          if (sequence) this.xrplTxOptionsStore.setField('selectedTicketSequences', [sequence]);
          this.openTicketDrawer();
          if (this.hasWallets() && !sequence) void this.getTickets(false);
     }

     openTicketDrawer(): void {
          if (typeof document !== 'undefined' && !this.ticketDrawerOpen()) {
               this.ticketReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.ticketBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.ticketDrawerOpen.set(true);
     }

     closeTicketDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.ticketDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.ticketBodyOverflow !== null) {
               document.body.style.overflow = this.ticketBodyOverflow;
               this.ticketBodyOverflow = null;
          }
          const target = this.ticketReturnFocus;
          this.ticketReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          return this.tabMeta[this.ticketsViewModelService.activeTab()]?.title || 'Ticket Transaction';
     }

     operationDescription(): string {
          return this.tabMeta[this.ticketsViewModelService.activeTab()]?.desc || 'Configure this ticket operation.';
     }

     async getTickets(forceRefresh = false): Promise<void> {
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress ?? '';
          this.isSummaryLoading.set(true);
          await this.measure('getTickets', true, async () => {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();
               if (!forceRefresh) this.tryPrePopulateFromCache(address);

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    if (!env) throw new Error('Unable to get environment.');
                    if (this.walletManagerService.getSelectedWallet()?.classicAddress !== env.wallet.classicAddress) return;

                    this.refreshAccountObject(env);
                    this.updateSharedObjectsStore(env);
               } catch (error: any) {
                    console.error('Error in getTickets:', error);
                    this.toastService.error(error.message || 'Failed to get tickets account', AppConstants.TOAST.ERROR);
               } finally {
                    this.isSummaryLoading.set(false);
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     async performAction(): Promise<void> {
          const currentTab = this.ticketsViewModelService.activeTab();
          const wallet = this.currentWallet();
          this.submissionErrors.set([]);

          if (this.roleValidationErrors().length > 0) {
               this.reportPageError(this.roleValidationErrors()[0]);
               return;
          }

          if (currentTab === 'createTicket') {
               const ticketCount = this.xrplTxOptionsStore.ticketCountField();
               const countText = String(ticketCount ?? '').trim();
               const count = Number(countText);
               if (!countText || !Number.isInteger(count) || count < 1 || count > 250) {
                    this.reportPageError('Enter a whole number of tickets to create, from 1 to 250.');
                    return;
               }
               if (this.xrplTxOptionsStore.walletTicketCount() + count > 250) {
                    this.reportPageError(`An XRPL account cannot hold more than 250 tickets at one time. This account already has ${this.xrplTxOptionsStore.walletTicketCount()}, so it can create at most ${Math.max(0, 250 - this.xrplTxOptionsStore.walletTicketCount())} more.`);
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
                    includeTickets: true,
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);
               this.reportPageError(err?.message || 'Failed to prepare transaction environment.');
               return;
          }

          if (currentTab === 'deleteTicket') {
               const ticketsToDelete = this.xrplTxOptionsStore.selectedTicketSequences();
               if (ticketsToDelete.length === 0) {
                    this.reportPageError('No tickets selected to delete.');
                    return;
               }

               if (ticketsToDelete.length > 30) {
                    this.reportPageError(`You can delete at most 30 tickets at one time. You selected ${ticketsToDelete.length}.`);
                    return;
               }

               const availableTickets = new Set(this.xrplTxOptionsStore.allTicketsForWallet() ?? []);
               const missingTickets = ticketsToDelete.filter(ticket => !availableTickets.has(String(ticket)));
               if (availableTickets.size > 0 && missingTickets.length > 0) {
                    this.reportPageError(`These tickets do not belong to the selected wallet or no longer exist: ${missingTickets.join(', ')}.`);
                    return;
               }
          }

          const ticketState = this.ticketStore.getAll();
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();

          const config: TicketTxConfig = {
               ticket: ticketState,
               account: accountState,
               txOptions: txOptionsState,
               wallet: wallet,
               preFetchedEnv: env,
               extra: {},
          };

          let txResult: { success: boolean; hash?: string; error?: string } | null = null;

          await this.withPerf('performAction', async () => {
               try {
                    switch (currentTab) {
                         case 'createTicket':
                              txResult = await this.ticketsOrchestratorService.executeTicketTx('createTicket', config);
                              break;
                         case 'deleteTicket':
                              txResult = await this.ticketsOrchestratorService.executeTicketTx('deleteTicket', config);
                              break;
                    }
               } catch (error: any) {
                    console.error(`[${currentTab}] execution failed:`, error);
                    const errorMessage = error.message || 'Unexpected error when submitting transaction.';
                    this.reportPageError(errorMessage);
                    return;
               }
          });

          if (!txResult) {
               this.reportPageError('Unexpected error when submitting transaction.');
               return;
          }

          const completedResult = txResult as { success: boolean; error?: string };
          if (!completedResult.success) {
               this.reportPageError(completedResult.error || 'The ticket transaction did not succeed.');
               this.txUiService.resetCurrentStepToIdle();
               return;
          }

          await this.handleTxResult(txResult, env.client, env.wallet, '', '', '', { includeTicketObjects: true });

          const failedTickets = (txResult as any).failedTickets as string[] | undefined;
          if (failedTickets?.length) {
               this.submissionErrors.set([`Some tickets could not be deleted: ${failedTickets.join('; ')}`]);
          }
          this.txUiService.resetCurrentStepToIdle();
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
          this.populateTicketData(env.accountObjects);
     }

     protected override handleCachedAccountObjects(accountObjects: xrpl.AccountObjectsResponse, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.rememberDisplayedAccount(address);
          if (this.walletManagerService.getSelectedWallet()?.classicAddress === address) {
               this.populateTicketData(accountObjects);
          }
     }

     private populateTicketData(accountObjects: xrpl.AccountObjectsResponse): void {
          const ticketObjects = this.ticketsUtilService.filterAccountObjectsByTypes(accountObjects, ['Ticket']);
          const newCount = ticketObjects?.result?.account_objects?.length ?? 0;
          this.xrplTxOptionsStore.setField('walletTicketCount', newCount);
          const allTicketsForWallet: string[] = (ticketObjects?.result?.account_objects ?? []).map((ticket: any) => String(ticket.TicketSequence)).sort((a, b) => Number(a) - Number(b)); // keeps them in ascending order
          this.xrplTxOptionsStore.setField('allTicketsForWallet', allTicketsForWallet);
          this.xrplTxOptionsStore.setField('ticketArray', allTicketsForWallet);
          const availableTickets = new Set(allTicketsForWallet);
          this.xrplTxOptionsStore.updateField('selectedTicketSequences', selected => selected.filter(ticket => availableTickets.has(ticket)));
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: TicketsSummaryComponent,
               summaryInputs: {
                    infoData: this.ticketsViewModelService.infoData(),
                    tab: this.ticketsViewModelService.activeTab(),
                    walletName: this.walletName(),
                    ticketCount: this.xrplTxOptionsStore.walletTicketCount(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },

               mainComponent: TicketsRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
               },
               summaryLabel: () => {
                    const count = this.xrplTxOptionsStore.walletTicketCount();
                    return `${count} ${count === 1 ? 'Ticket' : 'Tickets'}`;
               },
          });
     }

     onCanCreateTicketChange(isValid: boolean) {
          this.canCreateTicket.set(isValid);
     }

     public canPerformAction = computed(() => {
          const idle = this.isIdle();
          if (!idle || !this.hasWallets()) return false;

          const tab = this.ticketsViewModelService.activeTab();
          if (this.roleValidationErrors().length > 0) return false;

          switch (tab) {
               case 'createTicket':
                    return this.canCreateTicket();

               case 'deleteTicket':
                    return this.xrplTxOptionsStore.walletTicketCount() > 0 && this.xrplTxOptionsStore.selectedTicketSequences().length > 0;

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

          const tab = this.ticketsViewModelService.activeTab();

          if (!this.canPerformAction()) {
               if (tab === 'createTicket') {
                    return 'Please enter a valid number of tickets (1-250)';
               }
               if (tab === 'deleteTicket') {
                    if (this.xrplTxOptionsStore.walletTicketCount() <= 0) {
                         return 'This wallet has no tickets to delete';
                    }
                    return 'Please select at least one ticket to delete';
               }
               return 'Cannot perform this action';
          }

          return '';
     }

     protected clearInputFields(): void {
          this.validationErrors.set([]);
          this.submissionErrors.set([]);
          this.destinationSearchQuery.set('');
          this.selectedDestinationAddress.set('');
          this.txUiService.disableAdditionalFields();
          this.xrplTxOptionsStore.setField('selectedTicketSequences', []);
          this.xrplTxOptionsStore.setField('ticketCountField', '');
     }
}

import { Component, OnInit, inject, ChangeDetectionStrategy, OnDestroy, effect, signal, computed, input, ViewChild } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { OverlayModule } from '@angular/cdk/overlay';
import * as xrpl from 'xrpl';
import { AppConstants } from '../../core/app.constants';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { WalletManagerService, Wallet } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { SelectItem } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { XrplTransactionService } from '../../services/xrpl-transactions/xrpl-transaction.service';
import { PaymentChannelUtilService } from '../../services/payment-channel/payment-channel-util/payment-channel-util.service';
import { PaymentChannelOrchestratorService } from '../../services/payment-channel/payment-channel-orchestrator/payment-channel-orchestrator.service';
import { DropdownItem } from '../../models/dropdown-item.model';
import { ActivatedRoute } from '@angular/router';
import { XrplDateService } from '../../core/xrpl-date.service';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { PaymentChannelRequirementsInfoComponent } from './ui-components/payment-channel-requirements-info/payment-channel-requirements-info.component';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { PaymentChannelViewModelService } from '../../services/payment-channel/payment-channel-transaction-view-model/payment-channel-view-model.service';
import { PAYMENT_CHANNEL_TAB_META, PAYMENT_CHANNEL_TABS } from './constants/payment-channel.ui';
import { PAYMENT_CHANNEL_TAB } from './constants/payment-channel.constants';
import { PaymentChannelActionTypes, PaymentChannelObject, PaymentChannelTxConfig, UnifiedPaymentChannel } from './constants/payment-channel.types';
import { PaymentChannelStoreService } from '../../services/payment-channel/payment-channel-store/payment-channel-store.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { PaymentChannelSummaryComponent } from './ui-components/payment-channel-summary/payment-channel-summary.component';
import { PaymentChannelCreateComponent } from './tab/payment-channel-create/payment-channel-create.component';
import { PaymentChannelFundComponent } from './tab/payment-channel-fund/payment-channel-fund.component';
import { PaymentChannelClaimComponent } from './tab/payment-channel-claim/payment-channel-claim.component';
import { PaymentChannelCloseComponent } from './tab/payment-channel-close/payment-channel-close.component';
import { PaymentChannelRenewComponent } from './tab/payment-channel-renew/payment-channel-renew.component';
import { PaymentChannelFlagsComponent } from './tab/payment-channel-flags/payment-channel-flags.component';
import { Subscription } from 'rxjs';
import { PaymentChannelSignatureContextService } from '../../services/payment-channel/payment-channel-signature-context/payment-channel-signature-context.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { DialogService } from '../../services/shared/dialog/dialog.service';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';
import { FieldHelperComponent } from '../shared/field-helper/field-helper.component';
import { TransactionOptionsSectionComponent } from '../shared/transaction-options-section/transaction-options-section.component';
import { NgIcon } from '@ng-icons/core';

@Component({
     selector: 'app-account',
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
          TransactionOptionsComponent,
          TransactionOptionsSectionComponent,
          FieldHelperComponent,
          ExecutionTimeDisplayComponent,
          PaymentChannelCreateComponent,
          PaymentChannelFundComponent,
          PaymentChannelRenewComponent,
          PaymentChannelClaimComponent,
          PaymentChannelCloseComponent,
          PaymentChannelFlagsComponent,
          WarningMessageComponent,
          ValidationErrorsComponent,
     ],
     templateUrl: './payment-channel.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreatePaymentChannelComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     @ViewChild('theForm') private theForm?: NgForm;
     @ViewChild(PaymentChannelCreateComponent) private createChannelComponent?: PaymentChannelCreateComponent;
     @ViewChild(PaymentChannelFundComponent) private fundChannelComponent?: PaymentChannelFundComponent;
     @ViewChild(PaymentChannelClaimComponent) private claimChannelComponent?: PaymentChannelClaimComponent;
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly paymentChannelUtilService = inject(PaymentChannelUtilService);
     public readonly paymentChannelOrchestratorService = inject(PaymentChannelOrchestratorService);
     public readonly xrplDateService = inject(XrplDateService);
     public readonly paymentChannelViewModelService = inject(PaymentChannelViewModelService);
     public readonly paymentChannelStoreService = inject(PaymentChannelStoreService);
     public readonly paymentChannelSignatureContextService = inject(PaymentChannelSignatureContextService);
     private readonly signatureSubscription: Subscription = new Subscription();
     private readonly signatureEffect: any;
     private readonly rightPanelService = inject(RightPanelService);
     private readonly dialogService = inject(DialogService);
     public readonly tabs = PAYMENT_CHANNEL_TABS;
     public readonly tabMeta = PAYMENT_CHANNEL_TAB_META;
     public canCreatePaymentChannelForm = signal<boolean>(false);
     public canFundPaymentChannelForm = signal<boolean>(false);
     public canClaimPaymentChannelForm = signal<boolean>(false);
     public readonly paymentChannelResetTrigger = signal(0);
     public createValidationErrors = signal<string[]>([]);
     public fundValidationErrors = signal<string[]>([]);
     public claimValidationErrors = signal<string[]>([]);
     public renewValidationErrors = signal<string[]>([]);
     public closeValidationErrors = signal<string[]>([]);
     readonly submissionErrors = signal<string[]>([]);

     private channelRoleAddress(): string {
          return this.walletManagerService.getSelectedWallet()?.classicAddress || this.currentWallet()?.classicAddress || '';
     }

     private findKnownChannel(id: string): UnifiedPaymentChannel | null {
          const key = String(id || '').trim();
          if (!key) return null;
          const lists = [this.paymentChannelStoreService.existingPaymentChannels(), this.paymentChannelStoreService.receivablePaymentChannels(), this.paymentChannelStoreService.closablePaymentChannels()];
          for (const list of lists) {
               const found = (list || []).find(channel => String(channel.id) === key);
               if (found) return found;
          }
          return null;
     }

     private channelAmount(value: string | undefined): number {
          return Number(String(value ?? '').split(' ')[0]) || 0;
     }

     private closeChannelValidationError(channel: UnifiedPaymentChannel | null): string | null {
          if (!channel || channel.isOwner || channel.isExpired) return null;

          const remainingDrops = channel.remainingDrops;
          const remaining = Number(remainingDrops && typeof remainingDrops !== 'string'
               ? remainingDrops.toString()
               : String(remainingDrops ?? '').replace(/[^0-9]/g, ''));
          const remainingFromLabel = this.channelAmount(channel.remaining);

          if ((remainingDrops !== undefined && remaining > 0) || (!remainingDrops && remainingFromLabel > 0)) {
               const remainingLabel = remainingFromLabel > 0
                    ? `${remainingFromLabel} XRP`
                    : `${xrpl.dropsToXrp(String(remaining))} XRP`;
               return `Cannot close channel with non-zero balance. ${remainingLabel} still available to claim.`;
          }
          return null;
     }

     readonly walletCreatedChannels = computed(() => this.paymentChannelStoreService.existingPaymentChannels() || []);
     readonly walletReceivableChannels = computed(() => this.paymentChannelStoreService.receivablePaymentChannels() || []);

     /** Fund and Renew are only for the channel source. They stay visible while the wallet has no channels. */
     readonly showChannelSourceActions = computed(() => !this.availableChannels().length || this.walletCreatedChannels().length > 0);
     /** Claim is for the channel destination. */
     readonly showChannelClaimAction = computed(() => !this.availableChannels().length || this.walletReceivableChannels().some(channel => !channel.isExpired));
     /** The creator generates the claim signature the destination uses. */
     readonly showChannelSignatureAction = computed(() => !this.availableChannels().length || this.walletCreatedChannels().some(channel => !channel.isExpired));

     readonly channelRoleNote = computed(() => {
          if (!this.availableChannels().length) return '';
          if (!this.walletCreatedChannels().length && this.walletReceivableChannels().length) {
               return 'This wallet only receives payment channels created by other accounts. It can claim from them with a signature from the creator, or close them. Fund and Renew are only available to the channel creator.';
          }
          if (this.walletCreatedChannels().length && !this.walletReceivableChannels().length) {
               return 'This wallet created payment channels. It can fund, renew, or close them, and it can generate the claim signature the destination uses. The destination can also close a channel it receives.';
          }
          return '';
     });

     readonly roleValidationErrors = computed(() => {
          const wallet = this.channelRoleAddress();
          if (!wallet) return [] as string[];
          const tab = this.paymentChannelViewModelService.activeTab();
          if (tab === 'createPaymentChannel') return [] as string[];
          const channel = this.findKnownChannel(this.paymentChannelStoreService.channelIDField());
          if (!channel) return [] as string[];
          if ((tab === 'fundPaymentChannel' || tab === 'renewPaymentChannel') && !channel.isOwner) {
               return ['Only the wallet that created this payment channel can ' + (tab === 'fundPaymentChannel' ? 'fund' : 'renew') + ' it. This wallet is the destination of the channel.'];
          }
          if (tab === 'claimPaymentChannel' && channel.isOwner && !this.paymentChannelStoreService.isCreatorMode()) {
               return ['Only the destination of this payment channel can claim from it. This wallet created the channel. Switch to Generate Signature (as Creator) to create a claim signature for the destination.'];
          }
          return [] as string[];
     });

     private extraValidationErrors(tab: string): string[] {
          const errors: string[] = [];
          const id = this.paymentChannelStoreService.channelIDField();
          const channel = this.findKnownChannel(id);
          const amount = String(this.paymentChannelStoreService.amount() ?? '').trim();
          const xrpDecimals = (value: string) => /^\d+\.\d{7,}$/.test(value);
          if (tab === 'createPaymentChannel') {
               const destination = (this.selectedDestinationAddress() || this.paymentChannelStoreService.destination() || '').trim();
               if (destination && destination === this.channelRoleAddress()) errors.push('The destination cannot be the same as the channel creator.');
               if (amount && xrpDecimals(amount)) errors.push('Amount cannot have more than 6 decimal places because it is XRP.');
          }
          if (tab !== 'createPaymentChannel' && !id) {
               errors.push('Select a payment channel.');
          }
          if (tab === 'fundPaymentChannel') {
               if (amount && xrpDecimals(amount)) errors.push('Amount cannot have more than 6 decimal places because it is XRP.');
               if (channel?.isExpired) errors.push('This payment channel has expired and can no longer be funded. It can only be closed.');
          }
          if (tab === 'claimPaymentChannel' && !this.paymentChannelStoreService.isCreatorMode()) {
               if (amount && xrpDecimals(amount)) errors.push('Amount cannot have more than 6 decimal places because it is XRP.');
               if (channel?.isExpired) errors.push('This payment channel has expired and can no longer be claimed. It can only be closed.');
               if (channel && amount && Number.isFinite(Number(amount))) {
                    const total = this.channelAmount(channel.totalAmount);
                    const delivered = this.channelAmount(channel.balance);
                    if (Number(amount) > total) errors.push('Amount cannot exceed the channel total of ' + channel.totalAmount + '.');
                    else if (Number(amount) <= delivered) errors.push('Amount is the cumulative XRP delivered by the channel and must be more than the ' + channel.balance + ' already delivered.');
               }
          }
          if (tab === 'renewPaymentChannel' && channel?.isExpired) errors.push('This payment channel has expired and can no longer be renewed. It can only be closed.');
         if (tab === 'closePaymentChannel') {
              const selectedChannel = channel || this.paymentChannelViewModelService.selectedChannel?.();
              const closeError = this.closeChannelValidationError(selectedChannel);
              if (closeError) errors.push(closeError);
         }
          return errors;
     }

     readonly displayedCreateValidationErrors = computed(() => [...new Set([...this.createValidationErrors(), ...this.extraValidationErrors('createPaymentChannel'), ...this.submissionErrors()])]);
     readonly displayedFundValidationErrors = computed(() => [...new Set([...this.fundValidationErrors(), ...this.roleValidationErrors(), ...this.extraValidationErrors('fundPaymentChannel'), ...this.submissionErrors()])]);
     readonly displayedClaimValidationErrors = computed(() => [...new Set([...this.claimValidationErrors(), ...this.roleValidationErrors(), ...this.extraValidationErrors('claimPaymentChannel'), ...this.submissionErrors()])]);
     readonly displayedRenewValidationErrors = computed(() => [...new Set([...this.renewValidationErrors(), ...this.roleValidationErrors(), ...this.extraValidationErrors('renewPaymentChannel'), ...this.submissionErrors()])]);
     readonly displayedCloseValidationErrors = computed(() => [...new Set([...this.closeValidationErrors(), ...this.roleValidationErrors(), ...this.extraValidationErrors('closePaymentChannel'), ...this.submissionErrors()])]);

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }
     public lastIntendedDestination = signal<string>('');
     public resetTrigger = input<number>(0);
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     readonly showOptionalFieldsHelper = signal(false);

     readonly summaryExpanded = signal<boolean>(false);
     readonly channelDrawerOpen = signal(false);
     private channelReturnFocus: HTMLElement | null = null;
     private channelBodyOverflow: string | null = null;
     readonly availableChannels = computed(() => {
          const channels = [...this.paymentChannelStoreService.existingPaymentChannels(), ...this.paymentChannelStoreService.receivablePaymentChannels()];
          return [...new Map(channels.map(channel => [channel.id, channel])).values()];
     });

     toggleSummaryPanel() {
          this.summaryExpanded.update(expanded => !expanded);
     }

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();

          this.signatureEffect = effect(() => {
               const signature = this.paymentChannelStoreService.channelClaimSignatureField();
               if (signature) {
                    this.paymentChannelUtilService.loadFlagsFromSignature(signature);
               }
          });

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
     }

     activeTabForRequirements = computed(() => this.paymentChannelViewModelService.activeTab());

     async ngOnInit(): Promise<void> {
          this.applyTabFromQueryParam(this.route, PAYMENT_CHANNEL_TAB, tab => this.setTab(tab));
          this.transactionDropdownService.loadCustomDestinations();

          const signature = this.route.snapshot.queryParams['signature'];
          if (signature) {
               const context = this.paymentChannelSignatureContextService.getSignatureContext(signature);
               if (context) {
                    this.paymentChannelStoreService.setField('channelClaimSignatureField', signature);
                    this.paymentChannelStoreService.setField('channelIDField', context.channelId);
                    this.paymentChannelStoreService.setField('amount', context.amount);

                    // Load flags from context
                    if (context.flags) {
                         this.paymentChannelStoreService.updateField('flags', () => ({
                              renew: context.flags.renew ?? false,
                              close: context.flags.close ?? true,
                              claimAndClose: context.flags.claimAndClose ?? false,
                         }));
                         this.paymentChannelUtilService.updateFlagTotal();
                    }
               }
          }

          // Initial setup
          this.setRightPanel();
          if (this.hasWallets()) {
               await this.getPaymentChannels(false);
          }
     }

     ngOnDestroy() {
          // Clean up effect
          if (this.signatureEffect) {
               this.signatureEffect.destroy();
          }

          // Clean up subscription if using toObservable
          if (this.signatureSubscription) {
               this.signatureSubscription.unsubscribe();
          }

          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.channelBodyOverflow !== null) document.body.style.overflow = this.channelBodyOverflow;
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });

     public canPerformAction = computed(() => {
          const idle = this.isIdle();
          if (!idle) return false;
          if (this.roleValidationErrors().length > 0) return false;

          const tab = this.paymentChannelViewModelService.activeTab();
          const hasChannelSelected = !!this.paymentChannelStoreService.channelIDField();

          switch (tab) {
               case 'createPaymentChannel': {
                    const destination = (this.selectedDestinationAddress() || this.destinationSearchQuery() || '').trim();
                    if (destination && destination === this.channelRoleAddress()) return false;
                    return this.canCreatePaymentChannelForm();
               }

               case 'fundPaymentChannel':
                    return this.canFundPaymentChannelForm() && !this.paymentChannelViewModelService.selectedIsExpired();

               case 'claimPaymentChannel':
                    return this.canClaimPaymentChannelForm() && !this.paymentChannelViewModelService.selectedIsExpired();

               case 'renewPaymentChannel': {
                    const channel = this.paymentChannelViewModelService.selectedChannel();
                    return hasChannelSelected && !!channel?.isOwner && !channel?.isExpired;
               }
               case 'closePaymentChannel': {
                    const channel = this.paymentChannelViewModelService.selectedChannel();
                    return hasChannelSelected && !!channel?.canClose && !this.closeChannelValidationError(channel);
               }

               default:
                    return false;
          }
     });

     protected override clearStaleAccountData(): void {
          this.paymentChannelStoreService.setField('walletPaymentChannelCount', 0);
          this.paymentChannelStoreService.setField('existingPaymentChannels', []);
          this.paymentChannelStoreService.setField('receivablePaymentChannels', []);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.rightPanelService.resetFilters();
          await this.getPaymentChannels(false);
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');
          this.populateDefaultDateTime();
     }

     trackByAddress(_index: number, item: DropdownItem): string {
          return item.address;
     }

     async setTab(tab: string): Promise<void> {
          if (!PAYMENT_CHANNEL_TAB.includes(tab as any)) return;
          this.paymentChannelViewModelService.activeTab.set(tab as PaymentChannelActionTypes);
          this.resetPaymentChannelTransactionState(true);
     }

     async openCreatorClaimSignature(channel?: UnifiedPaymentChannel): Promise<void> {
          await this.openChannelOperation('claimPaymentChannel', channel, true);
     }

     async openChannelOperation(tab: string, channel?: UnifiedPaymentChannel, creatorSignature = false): Promise<void> {
          await this.setTab(tab);
          this.paymentChannelStoreService.setField('isCreatorMode', tab === 'claimPaymentChannel' && creatorSignature);
          this.submissionErrors.set([]);
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          if (channel) this.paymentChannelSelected(channel);
          this.openChannelDrawer();
          if (this.hasWallets()) void this.getPaymentChannels(false, true);
     }

     openChannelDrawer(): void {
          if (typeof document !== 'undefined' && !this.channelDrawerOpen()) {
               this.channelReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.channelBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.channelDrawerOpen.set(true);
     }

     closeChannelDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.channelDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.channelBodyOverflow !== null) {
               document.body.style.overflow = this.channelBodyOverflow;
               this.channelBodyOverflow = null;
          }
          const target = this.channelReturnFocus;
          this.channelReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          return this.tabMeta[this.paymentChannelViewModelService.activeTab()]?.title || 'Payment Channel Transaction';
     }

     operationDescription(): string {
          return this.tabMeta[this.paymentChannelViewModelService.activeTab()]?.desc || 'Configure this payment channel operation.';
     }

     toggleOptionalFieldsHelper(): void {
          this.showOptionalFieldsHelper.update(value => !value);
     }

     onPaymentChannelOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }): void {
          switch (this.paymentChannelViewModelService.activeTab()) {
               case 'createPaymentChannel':
                    this.createChannelComponent?.onOptionsValidationChange(validation);
                    break;
               case 'fundPaymentChannel':
                    this.fundChannelComponent?.onOptionsValidationChange(validation);
                    break;
               case 'claimPaymentChannel':
                    this.claimChannelComponent?.onOptionsValidationChange(validation);
                    break;
          }
     }

     // async getPaymentChannels(forceRefresh = false): Promise<void> {
     async getPaymentChannels(forceRefresh = false, preserveTransactionResults = false): Promise<void> {
          const address = this.walletManagerService.getSelectedWallet()?.classicAddress ?? '';
          this.isSummaryLoading.set(true);
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('getPaymentChannels', true, async () => {
               // Reset all fields and options
               if (!preserveTransactionResults) {
                    this.txUiService.clearAllOptionsAndMessages();
                    this.xrplTxOptionsStore.reset();
                    this.txUiService.resetCurrentStepToIdle();
                    this.paymentChannelStoreService.resetChannelIdSelection();
               }
               // this.txUiService.clearAllOptionsAndMessages();
               // this.xrplTxOptionsStore.reset();
               // this.txUiService.resetCurrentStepToIdle();
               // this.paymentChannelStoreService.resetChannelIdSelection();

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    const env = await this.txEnvironmentService.prepareTxEnvironment({
                         includeAccountInfo: true,
                         includeAccountObject: true,
                         forceRefresh: forceRefresh,
                    });

                    if (!env) throw new Error('Unable to get environment.');
                    if (this.walletManagerService.getSelectedWallet()?.classicAddress !== env.wallet.classicAddress) return;

                    this.refreshAccountObject(env);
                    this.updateSharedObjectsStore(env);
                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
                    this.paymentChannelUtilService.clearInputFields();
               } catch (error: any) {
                    console.error('Error in getPaymentChannels:', error);
                    this.toastService.error(error.message || 'Error getting payment channel detail', AppConstants.TOAST.ERROR);
               } finally {
                    this.isSummaryLoading.set(false);

                    if (!preserveTransactionResults) {
                         this.txUiService.resetCurrentStepToIdle();
                    }
               }
          });
     }

     async handlePaymentChannelAction(): Promise<void> {
          const currentTab = this.paymentChannelViewModelService.activeTab();
          const wallet = this.currentWallet();
          this.submissionErrors.set([]);

          if (!wallet) {
               this.reportPageError('No wallet selected.');
               return;
          }

          if (this.roleValidationErrors().length > 0) {
               this.reportPageError(this.roleValidationErrors()[0]);
               return;
          }

          let destinationAddress = '';

          // CREATE PAYMENT CHANNEL
          if (currentTab === 'createPaymentChannel') {
               destinationAddress = this.transactionDropdownService.getFinalDestinationAddress(this.selectedDestinationAddress, this.destinationSearchQuery);

               if (!destinationAddress || !xrpl.isValidAddress(destinationAddress)) {
                    this.reportPageError('Please enter a valid destination address or select one from the dropdown.');
                    return;
               }
               if (destinationAddress === wallet.classicAddress) {
                    this.reportPageError('The destination cannot be the same as the channel creator.');
                    return;
               }

               this.selectedDestinationAddress.set(destinationAddress);
               this.paymentChannelStoreService.setField('destination', destinationAddress);
          }

          // VALIDATE CHANNEL SELECTION
          if (currentTab !== 'createPaymentChannel' && !this.paymentChannelStoreService.channelIDField()) {
               this.reportPageError('No channel ID selected.');
               return;
          }

          // CLOSE PAYMENT CHANNEL
          if (currentTab === 'closePaymentChannel') {
               const channel = this.paymentChannelViewModelService.selectedChannel() ?? this.findKnownChannel(this.paymentChannelStoreService.channelIDField());

               if (channel && !channel.canClose) {
                    this.reportPageError('This channel is not eligible to close yet.');
                    return;
               }

               const remainingDrops = BigInt(channel?.remainingDrops?.toString() ?? '0');

               if (channel && remainingDrops > 0n && !channel.isExpired) {
                    const explanation = channel.isOwner ? 'Closing it schedules the channel to close after its settle delay of ' + channel.settleDelay + ' seconds, so the destination can still claim. Any XRP still unclaimed when it closes returns to the channel creator.' : 'Closing it as the destination closes the channel immediately, and any unclaimed XRP returns to the channel creator.';
                    // const confirmed = await this.dialogService.confirm('This channel still has ' + channel.remaining + ' available. ' + explanation, 'Confirm Payment Channel Close');

                    // if (!confirmed) {
                    //      this.reportPageError('Payment channel close cancelled.');
                    //      return;
                    // }
               }
          }

          // RENEW PAYMENT CHANNEL
          if (currentTab === 'renewPaymentChannel') {
               if (!this.paymentChannelViewModelService.isValidRenewTab()) {
                    this.reportPageError('Invalid renew setup. Ensure you are the source/creator and a channel is selected.');
                    return;
               }

               if (!this.paymentChannelViewModelService.isCurrentWalletSource()) {
                    this.reportPageError('You can only renew a payment channel if you are the creator (source) of the channel.');
                    return;
               }

               if (this.paymentChannelViewModelService.selectedIsExpired()) {
                    this.reportPageError('This payment channel has expired and can no longer be renewed. It can only be closed.');
                    return;
               }
          }

          // CLAIM PAYMENT CHANNEL
          if (currentTab === 'claimPaymentChannel') {
               if (!this.paymentChannelViewModelService.isValidClaimTab()) {
                    this.reportPageError('Invalid claim setup. Ensure you are the destination and a channel is selected.');
                    return;
               }

               if (!this.paymentChannelViewModelService.isCurrentWalletDestination()) {
                    this.reportPageError('You can only claim from a payment channel if you are the destination account.');
                    return;
               }

               if (this.paymentChannelViewModelService.selectedIsExpired()) {
                    this.reportPageError('This payment channel has expired and can no longer be claimed. It can only be closed.');
                    return;
               }
          }

          // PREPARE TRANSACTION ENVIRONMENT
          let env: any = null;

          try {
               env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
                    includeDestinationAccountInfo: true,
                    includePaymentChannelObjects: true,
                    destinationAddress,
               });

               if (!env) {
                    throw new Error('Unable to get environment.');
               }
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);

               this.reportPageError(err.message || 'Failed to prepare transaction environment.');

               return;
          }

          // VERIFY CLAIM SIGNATURE
          if (currentTab === 'claimPaymentChannel') {
               const channelId = this.paymentChannelStoreService.channelIDField();
               const amount = this.paymentChannelStoreService.amount();
               const selectedChannel = this.paymentChannelViewModelService.selectedChannel();
               const signature = this.paymentChannelStoreService.channelClaimSignatureField();

               const signatureContext = this.paymentChannelSignatureContextService.getSignatureContext(signature);

               const publicKey = signatureContext?.publicKey || this.paymentChannelStoreService.publicKeyField() || selectedChannel?.publicKey || '';

               if (publicKey !== this.paymentChannelStoreService.publicKeyField()) {
                    this.paymentChannelStoreService.setField('publicKeyField', publicKey);
               }

               try {
                    const signatureVerified = await this.xrplService.getChannelVerifiy(env.client, channelId, amount, publicKey, signature);

                    if (!signatureVerified.result.signature_verified) {
                         this.reportPageError('Invalid payment channel claim signature.');
                         return;
                    }
               } catch (error: any) {
                    this.reportPageError(error.message || 'Unable to verify payment channel signature.');
                    return;
               }
          }

          // COLLECT TRANSACTION STATE
          const paymentChannelState = this.paymentChannelStoreService.getAll();
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();

          const config: PaymentChannelTxConfig = {
               paymentChannel: paymentChannelState,
               account: accountState,
               txOptions: txOptionsState,
               wallet,
               preFetchedEnv: env,
               extra: {},
          };

          // EXECUTE TRANSACTION
          let txResult: {
               success: boolean;
               hash?: string;
               error?: string;
          } | null = null;

          try {
               txResult = await this.withPerf('performAction', async () => {
                    switch (currentTab) {
                         case 'createPaymentChannel':
                              return await this.paymentChannelOrchestratorService.executePaymentChannelTx('createPaymentChannel', config);

                         case 'fundPaymentChannel':
                              return await this.paymentChannelOrchestratorService.executePaymentChannelTx('fundPaymentChannel', config);

                         case 'claimPaymentChannel':
                              return await this.paymentChannelOrchestratorService.executePaymentChannelTx('claimPaymentChannel', config);

                         case 'renewPaymentChannel':
                              return await this.paymentChannelOrchestratorService.executePaymentChannelTx('renewPaymentChannel', config);

                         case 'closePaymentChannel':
                              return await this.paymentChannelOrchestratorService.executePaymentChannelTx('closePaymentChannel', config);

                         default:
                              return null;
                    }
               });
          } catch (error: any) {
               console.error(`[${currentTab}] execution failed:`, error);

               this.reportPageError(error.message || 'Transaction failed.');

               return;
          }

          // HANDLE MISSING RESULT
          if (!txResult) {
               this.reportPageError('Unexpected error when submitting transaction.');
               return;
          }

          // HANDLE FAILED TRANSACTION
          if (!txResult.success) {
               this.reportPageError(txResult.error || 'Payment channel transaction failed.');

               this.txUiService.resetCurrentStepToIdle();
               return;
          }

          // HANDLE SUCCESSFUL TRANSACTION
          await this.handleTxResult(txResult, env.client, env.wallet, destinationAddress, this.paymentChannelStoreService.destination(), '', { includePaymentChannelObjects: true });

          // Refresh payment channels without clearing
          // the completed transaction preview or results.
          await this.getPaymentChannels(true, true);

          // Reset input fields for the next transaction.
          this.resetPaymentChannelTransactionState(false);

          this.txUiService.resetCurrentStepToIdle();
     }

     // async handlePaymentChannelAction() {
     //      const currentTab = this.paymentChannelViewModelService.activeTab();
     //      const wallet = this.currentWallet();

     //      let destinationAddress = '';
     //      if (currentTab === 'createPaymentChannel') {
     //           destinationAddress = this.transactionDropdownService.getFinalDestinationAddress(this.selectedDestinationAddress, this.destinationSearchQuery);
     //           if (!destinationAddress || !xrpl.isValidAddress(destinationAddress)) {
     //                this.toastService.error(`Please enter a valid destination address or select one from the dropdown.`, AppConstants.TOAST.ERROR);
     //                return;
     //           }
     //           this.selectedDestinationAddress.set(destinationAddress);
     //           this.paymentChannelStoreService.setField('destination', destinationAddress);
     //      }

     //      if (currentTab !== 'createPaymentChannel' && !this.paymentChannelStoreService.channelIDField()) {
     //           this.toastService.error('No channel ID selected.', AppConstants.TOAST.ERROR);
     //           return;
     //      }

     //      if (currentTab === 'closePaymentChannel') {
     //           const channel = this.paymentChannelViewModelService.selectedChannel();
     //           if (!channel?.isOwner) {
     //                this.toastService.error('Only the channel creator can close this payment channel.', AppConstants.TOAST.ERROR);
     //                return;
     //           }
     //           if (!channel.canClose) {
     //                this.toastService.error('This channel is not eligible to close yet.', AppConstants.TOAST.ERROR);
     //                return;
     //           }

     //           const remainingDrops = BigInt(channel.remainingDrops?.toString() ?? '0');
     //           if (remainingDrops > 0n) {
     //                const confirmed = await this.dialogService.confirm(
     //                     `This channel still has ${channel.remaining} available. Closing it forfeits unclaimed XRP to the channel creator after settlement conditions are met.`,
     //                     'Confirm Payment Channel Close'
     //                );
     //                if (!confirmed) {
     //                     this.toastService.info('Payment channel close cancelled', AppConstants.TOAST.INFO);
     //                     return;
     //                }
     //           }
     //      }

     //      if (currentTab === 'renewPaymentChannel') {
     //           if (!this.paymentChannelViewModelService.isValidRenewTab()) {
     //                this.toastService.error('Invalid renew setup. Ensure you are the source/creator and a channel is selected.');
     //                return;
     //           }

     //           if (!this.paymentChannelViewModelService.isCurrentWalletSource()) {
     //                this.toastService.error('You can only renew a payment channel if you are the creator (source) of the channel.');
     //                return;
     //           }
     //      }

     //      if (currentTab === 'claimPaymentChannel') {
     //           if (!this.paymentChannelViewModelService.isValidClaimTab()) {
     //                this.toastService.error('Invalid claim setup. Ensure you are the destination and a channel is selected.');
     //                return;
     //           }

     //           if (!this.paymentChannelViewModelService.isCurrentWalletDestination()) {
     //                this.toastService.error('You can only claim from a payment channel if you are the destination account.');
     //                return;
     //           }
     //      }

     //      let env: any = null;
     //      try {
     //           env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
     //                includeAccountInfo: true,
     //                includeAccountObject: true,
     //                includeFee: true,
     //                includeLedgerInfo: true,
     //                includeServerInfo: true,
     //                includeDestinationAccountInfo: true,
     //                includePaymentChannelObjects: true,
     //                destinationAddress,
     //           });
     //           if (!env) throw new Error('Unable to get environment.');
     //      } catch (err: any) {
     //           console.error('prepareTxEnvironment failed:', err);
     //           this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
     //           return;
     //      }

     //      if (currentTab === 'claimPaymentChannel') {
     //           const channelId = this.paymentChannelStoreService.channelIDField();
     //           const amount = this.paymentChannelStoreService.amount();
     //           const selectedChannel = this.paymentChannelViewModelService.selectedChannel();
     //           const signature = this.paymentChannelStoreService.channelClaimSignatureField();
     //           const signatureContext = this.paymentChannelSignatureContextService.getSignatureContext(signature);
     //           const publicKey = signatureContext?.publicKey || this.paymentChannelStoreService.publicKeyField() || selectedChannel?.publicKey || '';

     //           if (publicKey !== this.paymentChannelStoreService.publicKeyField()) {
     //                this.paymentChannelStoreService.setField('publicKeyField', publicKey);
     //           }

     //           const signatureVerified = await this.xrplService.getChannelVerifiy(env.client, channelId, amount, publicKey, signature);
     //           if (!signatureVerified.result.signature_verified) {
     //                this.toastService.error('Invalid signature');
     //                return;
     //           }
     //      }

     //      const paymentChannelState = this.paymentChannelStoreService.getAll();
     //      const accountState = this.accountConfiguratorStoreService.getAll();
     //      const txOptionsState = this.xrplTxOptionsStore.getAll();

     //      const config: PaymentChannelTxConfig = {
     //           paymentChannel: paymentChannelState,
     //           account: accountState,
     //           txOptions: txOptionsState,
     //           wallet: wallet,
     //           preFetchedEnv: env,
     //           extra: {},
     //      };

     //      const txResult = await this.withPerf('performAction', async (): Promise<{ success: boolean; hash?: string; error?: string } | null> => {
     //           try {
     //                switch (currentTab) {
     //                     case 'createPaymentChannel':
     //                          return await this.paymentChannelOrchestratorService.executePaymentChannelTx('createPaymentChannel', config);
     //                     case 'fundPaymentChannel':
     //                          return await this.paymentChannelOrchestratorService.executePaymentChannelTx('fundPaymentChannel', config);
     //                     case 'claimPaymentChannel':
     //                          return await this.paymentChannelOrchestratorService.executePaymentChannelTx('claimPaymentChannel', config);
     //                     case 'renewPaymentChannel':
     //                          return await this.paymentChannelOrchestratorService.executePaymentChannelTx('renewPaymentChannel', config);
     //                     case 'closePaymentChannel':
     //                          return await this.paymentChannelOrchestratorService.executePaymentChannelTx('closePaymentChannel', config);
     //                }
     //                return null;
     //           } catch (error: any) {
     //                console.error(`[${currentTab}] execution failed:`, error);
     //                this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
     //                return null;
     //           }
     //      });

     //      if (!txResult) {
     //           this.toastService.error('Unexpected error when submitting transaction.', AppConstants.TOAST.ERROR);
     //           return;
     //      }

     //      await this.handleTxResult(txResult, env.client, env.wallet, destinationAddress, this.paymentChannelStoreService.destination(), '', { includePaymentChannelObjects: true });
     //      if (txResult?.success === true) {
     //           // Refresh payment channels without clearing
     //           // the completed transaction preview or results.
     //           await this.getPaymentChannels(true, true);

     //           // Reset input fields for the next transaction.
     //           this.resetPaymentChannelTransactionState(false);
     //      }
     //      // if (txResult?.success === true) {
     //      //      await this.getPaymentChannels(true);
     //      //      this.resetPaymentChannelTransactionState(false);
     //      // }
     //      this.txUiService.resetCurrentStepToIdle();
     // }

     protected override handleCachedAccountObjects(accountObjects: any, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.rememberDisplayedAccount(address);
          if (accountObjects?.result?.account_objects) {
               this.paymentChannelUtilService.processPaymentChannels(accountObjects.result.account_objects as PaymentChannelObject[], address);
               this.paymentChannelStoreService.setField('walletPaymentChannelCount', accountObjects.result.account_objects.length);
          }
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          if (env.accountObjects?.result?.account_objects) {
               this.paymentChannelUtilService.processPaymentChannels(env.accountObjects?.result?.account_objects as PaymentChannelObject[], env.wallet.classicAddress);
               this.paymentChannelStoreService.setField('walletPaymentChannelCount', env.accountObjects?.result?.account_objects?.length);
          }
     }

     getClaimAndCloseTooltip(): string {
          if (this.paymentChannelStoreService.isCreatorMode()) {
               return 'Adding this flag allows the recipient to claim AND close the channel in one transaction. ' + 'The recipient must include this exact signature to close the channel.';
          } else {
               return 'If the creator included the tfClose flag in their signature, you can claim and close ' + 'the channel in one transaction. Check the signature hex to verify.';
          }
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: PaymentChannelSummaryComponent,
               summaryInputs: {
                    info: this.paymentChannelViewModelService.infoData(),
                    tab: this.paymentChannelViewModelService.activeTab(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },

               mainComponent: PaymentChannelRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
               },
               summaryLabel: () => {
                    const count = this.paymentChannelViewModelService.infoData()?.channelCount ?? 0;
                    return `${count} ${count === 1 ? 'Payment Channel' : 'Payment Channels'}`;
               },
          });
     }

     getButtonTooltip(): string {
          if (this.roleValidationErrors().length > 0) return this.roleValidationErrors()[0];
          if (!this.connectionGuard.isConnectionReady()) {
               return 'Connection not ready. Please wait.';
          }

          if (!this.isIdle() || !this.hasWallets()) {
               return 'Please wait or select a wallet';
          }

          const tab = this.paymentChannelViewModelService.activeTab();

          if (!this.canPerformAction()) {
               if (tab === 'createPaymentChannel') {
                    return 'Please fill all required fields';
               }
               if (tab === 'fundPaymentChannel' || tab === 'claimPaymentChannel') {
                    return this.paymentChannelViewModelService.selectedIsExpired() ? 'This payment channel has expired' : 'Please fill required fields';
               }
               if (tab === 'renewPaymentChannel' || tab === 'closePaymentChannel') {
                    if (tab === 'closePaymentChannel') {
                         const channel = this.paymentChannelViewModelService.selectedChannel();
                         const closeError = this.closeChannelValidationError(channel);
                         if (closeError) return closeError;
                    }
                    return 'Please select a Payment Channel';
               }
               return 'Action not available';
          }

          return '';
     }

     handleCanCreatePaymentChannelChange(canCreate: boolean) {
          this.canCreatePaymentChannelForm.set(canCreate);
     }

     handleCanFundPaymentChannelChange(canFund: boolean) {
          this.canFundPaymentChannelForm.set(canFund);
     }

     handleCanClaimPaymentChannelChange(canClaim: boolean) {
          this.canClaimPaymentChannelForm.set(canClaim);
     }

     handleSearchQueryChange(query: string) {
          this.destinationSearchQuery.set(query);
          this.paymentChannelStoreService.setField('paymentChannelIdSearchQuery', query);
     }

     handleDestinationChange(item: SelectItem | null) {
          const addr = item?.id || '';
          this.selectedDestinationAddress.set(addr);
          this.paymentChannelStoreService.setField('destination', addr);
     }

     paymentChannelSelected(event: UnifiedPaymentChannel) {
          this.paymentChannelUtilService.selectPaymentChannelFromList(event, this.paymentChannelViewModelService.activeTab());
     }

     populateDefaultDateTime() {
          this.paymentChannelStoreService.setField('paymentChannelCancelAfterTimeField', '');
     }

     async generateCreatorClaimSignature() {
          this.paymentChannelUtilService.generateCreatorClaimSignature(this.currentWallet());
     }

     protected clearInputFields(): void {
          this.selectedDestinationAddress.set('');
          this.destinationSearchQuery.set('');
          this.paymentChannelStoreService.resetChannelData();
     }

     public resetPaymentChannelTransactionState(clearPreview: boolean): void {
          this.paymentChannelResetTrigger.update(value => value + 1);
          this.clearInputFields();
          this.populateDefaultDateTime();
          this.paymentChannelStoreService.setField('isCreatorMode', false);
          this.paymentChannelStoreService.setEnableExpirationDate(false);
          this.paymentChannelStoreService.clearOptionalExpirationDate();
          this.paymentChannelStoreService.resetChannelIdSelection();
          this.paymentChannelUtilService.clearFlagsValue();
          this.xrplTxOptionsStore.reset();
          this.txUiService.disableAdditionalFields();

          if (clearPreview) {
               this.txUiService.clearAllOptionsAndMessages();
          }

          queueMicrotask(() => {
               this.theForm?.resetForm();
          });
     }
}

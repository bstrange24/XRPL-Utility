import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { PaymentChannelStoreService } from '../../../../services/payment-channel/payment-channel-store/payment-channel-store.service';
import { PaymentChannelViewModelService } from '../../../../services/payment-channel/payment-channel-transaction-view-model/payment-channel-view-model.service';
import { PaymentChannelUtilService } from '../../../../services/payment-channel/payment-channel-util/payment-channel-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { LucideAngularModule } from 'lucide-angular';
import { AccountConfiguratorUtilService } from '../../../../services/account-configurator/account-configurator-util/account-configurator-util.service';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { PaymentChannelValidatorService } from '../../../../services/shared/validators/payment-channel-validator/payment-channel-validator.service';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { AppConstants } from '../../../../core/app.constants';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { ErrorMessageComponent } from '../../../shared/ui-components/error-message/error-message.component';
import { TransactionOptionsSectionComponent } from '../../../shared/transaction-options-section/transaction-options-section.component';

@Component({
     selector: 'app-payment-channel-claim',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, NgIcon, LucideAngularModule, SelectSearchDropdownComponent, MatSlideToggleModule, InputIconsComponent, ErrorMessageComponent, TransactionOptionsSectionComponent],
     templateUrl: './payment-channel-claim.component.html',
     styleUrl: './payment-channel-claim.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentChannelClaimComponent {
     public readonly viewModel = inject(PaymentChannelViewModelService);
     public readonly paymentChannelUtilService = inject(PaymentChannelUtilService);
     public readonly paymentChannelStoreService = inject(PaymentChannelStoreService);
     public readonly copyUtilService = inject(CopyUtilService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly utilsService = inject(UtilsService);
     public readonly accountConfiguratorUtilService = inject(AccountConfiguratorUtilService);
     public readonly amountValidatorService = inject(AmountValidatorService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly paymentChannelValidatorService = inject(PaymentChannelValidatorService);

     // === Helper Items ===
     readonly fundPaymentChannelSelectionHelperItems = AppConstants.CHANNEL_SELECTOR_HELPER_ITEMS;
     readonly fundPaymentChannelDetailsHelperItems = AppConstants.FUND_PAYMENT_CHANNEL_DETAILS_HELPER_ITEMS;
     readonly paymentChannelIdHelperItems = AppConstants.PAYMENT_CHANNEL_ID_HELPER_ITEMS;
     readonly fundPaymentChannelAmountHelperItems = AppConstants.FUND_PAYMENT_CHANNEL_AMOUNT_HELPER_ITEMS;
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;

     private readonly optionsHasError = signal(false);
     private readonly optionsErrorMsg = signal('');
     private readonly optionsErrors = signal<string[]>([]);

     readonly isIdle = computed(() => this.txUiService.currentStep() === 'idle');

     // Inputs from parent
     wantsOptions = input.required<boolean>();
     canSubmit = input<boolean>(false);
     tab = input.required<string>();
     resetTrigger = input<number>(0);

     // Outputs to parent
     performAction = output<void>();
     clearFields = output<void>();
     optionsToggled = output<boolean>();
     toggleOptions = output<boolean>();
     canClaimPaymentChannelChange = output<boolean>();
     validationErrorsChange = output<string[]>();

     // UI State
     showFundPaymentSelectionDetailsHelper = signal(false);
     showFundPaymentChannelDetailsHelper = signal(false);
     showPaymentChannelIdHelper = signal(false);
     showFundPaymentChannelAmountHelper = signal(false);
     showOptionalFieldsHelper = signal(false);
     showGeneratedSignatureHelper = signal(false);
     showClaimSignatureHelper = signal(false);
     isFocused = signal(false);
     private readonly channelSearchQuery = signal('');
     private readonly channelInteracted = signal(false);
     private readonly isChannelValid = signal(true);

     constructor() {
          effect(() => {
               this.resetTrigger();
               this.channelSearchQuery.set('');
               this.channelInteracted.set(false);
               this.isChannelValid.set(true);
          });

          // Emit overall validation status whenever relevant signals change
          effect(() => {
               this.canClaimPaymentChannelChange.emit(this.canClaimPaymentChannel());
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });
     }
     toggleCreatorMode(isChecked: boolean): void {
          this.paymentChannelStoreService.setField('isCreatorMode', isChecked);
          this.paymentChannelStoreService.setField('channelIDField', '');
          this.paymentChannelStoreService.setField('amount', '');
     }

     onClaimSignatureInput(event: Event): void {
          const value = (event.target as HTMLInputElement).value.trim().toUpperCase();

          // Update store immediately (for UI binding)
          this.paymentChannelStoreService.setField('channelClaimSignatureField', value);
     }

     async generateCreatorClaimSignature(): Promise<void> {
          const wallet = this.walletManagerService.getSelectedWallet();
          if (!wallet) return;
          await this.paymentChannelUtilService.generateCreatorClaimSignature(wallet);
     }

     get amount() {
          return this.paymentChannelStoreService.amount();
     }

     set amount(value: string) {
          this.paymentChannelStoreService.setField('amount', value);
     }

     canClaimPaymentChannel = computed(() => {
          if (!this.amountValidatorService.isPaymentChannelAmountValid()) return false;
          if (!this.paymentChannelStoreService.isCreatorMode() && !this.paymentChannelValidatorService.isValidClaimSignature()) return false;
          if (this.wantsOptions() && this.optionsHasError()) return false;

          return true;
     });

     handleChannelSearchQueryChange(query: string) {
          const trimmedQuery = query?.trim() ?? '';
          this.channelSearchQuery.set(trimmedQuery);
          if (trimmedQuery) {
               this.channelInteracted.set(true);
          } else {
               this.channelInteracted.set(false);
          }
     }

     handleChannelSelected(item: any) {
          if (!item) {
               this.channelSearchQuery.set('');
               this.channelInteracted.set(false);
          }
          this.paymentChannelUtilService.selectChannel(item?.id ?? '', this.viewModel.activeTab());
     }

     onChannelValidationChange(isValid: boolean) {
          this.isChannelValid.set(isValid);
     }

     validationErrorMessages = computed(() => {
          const errors: string[] = [];

          if (this.channelInteracted() && this.channelSearchQuery() && !this.isChannelValid()) {
               errors.push('No matching payment channel found.');
          }

          if (this.amountValidatorService.isPaymentChannelAmountInvalid()) {
               errors.push('Amount must be greater than 0');
          }

          const claimSignatureError = this.paymentChannelValidatorService.claimSignatureError();
          if (claimSignatureError) {
               errors.push(claimSignatureError);
          }

          // if (this.paymentChannelValidatorService.hasClaimSignature() && !this.paymentChannelValidatorService.isValidClaimSignature()) {
          //      errors.push('Claim Signature is invalid');
          // }

          if (this.txUiService.wantsOptions() && this.optionsHasError()) {
               errors.push(...this.optionsErrors());
          }

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     hasAnyOptionEnabled = computed(() => this.xrplTxOptionsStore.isMemoEnabled() || this.xrplTxOptionsStore.useMultiSign() || this.xrplTxOptionsStore.isRegularKeyAddress() || this.xrplTxOptionsStore.isTicket() || this.xrplTxOptionsStore.isSimulateEnabled());

     onFocus(event: FocusEvent): void {
          const input = event.target as HTMLInputElement;
          if (input) input.select();
     }

     // Toggle Methods
     toggleFundPaymentChannelDetailsHelper() {
          this.showFundPaymentChannelDetailsHelper.set(!this.showFundPaymentChannelDetailsHelper());
     }

     toggleChannelSelectorHelper() {
          this.showFundPaymentSelectionDetailsHelper.set(!this.showFundPaymentSelectionDetailsHelper());
     }

     toggleChannelIdHelper() {
          this.showPaymentChannelIdHelper.set(!this.showPaymentChannelIdHelper());
     }

     toggleFundAmountHelper() {
          this.showFundPaymentChannelAmountHelper.set(!this.showFundPaymentChannelAmountHelper());
     }

     toggleOptionalFieldsHelper() {
          this.showOptionalFieldsHelper.set(!this.showOptionalFieldsHelper());
     }

     toggleGeneratedSignatureHelper() {
          this.showGeneratedSignatureHelper.set(!this.showGeneratedSignatureHelper());
     }

      onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
           this.optionsHasError.set(validation.hasError);
           this.optionsErrorMsg.set(validation.message || '');
           this.optionsErrors.set(validation.errors || []);
      }

     toggleClaimSignatureHelper() {
          this.showClaimSignatureHelper.set(!this.showClaimSignatureHelper());
     }
}

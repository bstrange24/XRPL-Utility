import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnDestroy, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { PaymentChannelStoreService } from '../../../../services/payment-channel/payment-channel-store/payment-channel-store.service';
import { PaymentChannelViewModelService } from '../../../../services/payment-channel/payment-channel-transaction-view-model/payment-channel-view-model.service';
import { PaymentChannelUtilService } from '../../../../services/payment-channel/payment-channel-util/payment-channel-util.service';
import { SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { LucideAngularModule } from 'lucide-angular';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { PaymentChannelValidatorService } from '../../../../services/shared/validators/payment-channel-validator/payment-channel-validator.service';
import { AccountConfiguratorUtilService } from '../../../../services/account-configurator/account-configurator-util/account-configurator-util.service';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { AppConstants } from '../../../../core/app.constants';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { ErrorMessageComponent } from '../../../shared/ui-components/error-message/error-message.component';

@Component({
     selector: 'app-payment-channel-fund',
     standalone: true,
     imports: [CommonModule, FormsModule, NgIcon, FocusBorderDirective, FieldHelperComponent, LucideAngularModule, SelectSearchDropdownComponent, MatSlideToggleModule, InputIconsComponent, ErrorMessageComponent],
     templateUrl: './payment-channel-fund.component.html',
     styleUrl: './payment-channel-fund.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentChannelFundComponent implements OnDestroy {
     public readonly paymentChannelStoreService = inject(PaymentChannelStoreService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly viewModel = inject(PaymentChannelViewModelService);
     public readonly utilsService = inject(UtilsService);
     public readonly accountConfiguratorUtilService = inject(AccountConfiguratorUtilService);
     public readonly paymentChannelUtilService = inject(PaymentChannelUtilService);
     public readonly amountValidatorService = inject(AmountValidatorService);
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
     canFundPaymentChannelChange = output<boolean>();
     validationErrorsChange = output<string[]>();

     // UI State
     showFundPaymentSelectionDetailsHelper = signal(false);
     showFundPaymentChannelDetailsHelper = signal(false);
     showPaymentChannelIdHelper = signal(false);
     showFundPaymentChannelAmountHelper = signal(false);
     showOptionalFieldsHelper = signal(false);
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
               this.canFundPaymentChannelChange.emit(this.canFundPaymentChannel());
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });

          effect(() => {
               const wantsOptions = this.txUiService.wantsOptions();
               if (!wantsOptions) {
                    this.paymentChannelStoreService.setPaymentChannelCancelAfterTime('');
                    this.xrplTxOptionsStore.setIsExpirationEnabled(false);
               }
          });
     }

     ngOnDestroy(): void {
          this.paymentChannelStoreService.setPaymentChannelCancelAfterTime('');
          this.xrplTxOptionsStore.setIsExpirationEnabled(false);
     }

     onOptionsToggled(enabled: boolean) {
          this.txUiService.toggleOptions(enabled);
          this.optionsToggled.emit(enabled);
     }

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
          this.optionsHasError.set(validation.hasError);
          this.optionsErrorMsg.set(validation.message || '');
          this.optionsErrors.set(validation.errors || []);
     }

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

     get amount() {
          return this.paymentChannelStoreService.amount();
     }

     set amount(value: string) {
          this.paymentChannelStoreService.setField('amount', value);
     }

     canFundPaymentChannel = computed(() => {
          if (!this.amountValidatorService.isPaymentChannelAmountValid()) return false;
          if (this.amountValidatorService.isAmountOverSpendable(this.amount)) return false;
          if (!this.paymentChannelStoreService.channelIDField()) return false;
          if (this.wantsOptions() && this.optionsHasError()) return false;

          if (this.txUiService.wantsOptions() && this.xrplTxOptionsStore.isExpirationEnabled() && this.paymentChannelStoreService.paymentChannelCancelAfterTimeField()) {
               if (this.paymentChannelValidatorService.hasInvalidPaymentChannelExpiration()) {
                    return false;
               }
          }

          return true;
     });

     validationErrorMessages = computed(() => {
          const errors: string[] = [];

          if (this.channelInteracted() && this.channelSearchQuery() && !this.isChannelValid()) {
               errors.push('No matching payment channel found.');
          }

          if (this.amountValidatorService.isPaymentChannelAmountInvalid()) {
               errors.push('Amount must be greater than 0');
          }

          if (this.amountValidatorService.isAmountOverSpendable(this.amount)) {
               errors.push(`Amount exceeds your spendable balance of ${this.amountValidatorService.spendableXrp()} XRP.`);
          }

          // Only show expiration error if wantsOptions is enabled AND expiration is enabled AND expiration has a value
          if (this.txUiService.wantsOptions() && this.xrplTxOptionsStore.isExpirationEnabled() && this.paymentChannelStoreService.paymentChannelCancelAfterTimeField()) {
               if (this.paymentChannelValidatorService.hasInvalidPaymentChannelExpiration()) {
                    errors.push(this.paymentChannelValidatorService.getPaymentChannelExpirationErrorMessage());
               }
          }

          if (this.txUiService.wantsOptions() && this.optionsHasError()) {
               errors.push(...this.optionsErrors());
          }

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     hasAnyOptionEnabled = computed(() => this.xrplTxOptionsStore.isMemoEnabled() || this.xrplTxOptionsStore.useMultiSign() || this.xrplTxOptionsStore.isRegularKeyAddress() || this.xrplTxOptionsStore.isTicket() || this.xrplTxOptionsStore.isSimulateEnabled());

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
}

import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, Input, OnDestroy, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { XrplExpirationInputComponent } from '../../../shared/xrpl-expiration-input/xrpl-expiration-input.component';
import { SelectSearchDropdownComponent, SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { EscrowStoreService } from '../../../../services/escrow/escrow-store/escrow-store.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TransactionDropdownService } from '../../../../services/transaction-dropdown/transaction-dropdown.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { EscrowTransactionViewModelService } from '../../../../services/escrow/escrow-transaction-view-model/escrow-transaction-view-model.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { LucideAngularModule } from 'lucide-angular';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { TagValidatorService } from '../../../../services/shared/validators/tag-validator/tag-validator.service';
import { NgIcon } from '@ng-icons/core';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { EscrowValidatorService } from '../../../../services/shared/validators/escrow-validator/escrow-validator.service';
import { MptValidatorService } from '../../../../services/shared/validators/mpt/mpt-validator/mpt-validator.service';
import { AppConstants } from '../../../../core/app.constants';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import * as xrpl from 'xrpl';
import { escrowCreateErrors } from '../../constants/escrow-create-validation';
import Decimal from 'decimal.js';
import { TransactionOptionsSectionComponent } from '../../../shared/transaction-options-section/transaction-options-section.component';

@Component({
     selector: 'app-escrows-create',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, FocusBorderDirective, LucideAngularModule, NgIcon, MatSlideToggleModule, XrplExpirationInputComponent, SelectSearchDropdownComponent, InputIconsComponent, TransactionOptionsSectionComponent],
     templateUrl: './escrows-create.component.html',
     styleUrl: './escrows-create.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EscrowsCreateComponent implements OnDestroy {
     public readonly escrowStoreService = inject(EscrowStoreService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly mptStoreService = inject(MptStoreService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly transactionDropdownService = inject(TransactionDropdownService);
     public readonly mptUtilService = inject(MptUtilService);
     public readonly utilsService = inject(UtilsService);
     public readonly viewModel = inject(EscrowTransactionViewModelService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly tagValidatorService = inject(TagValidatorService);
     public readonly amountValidatorService = inject(AmountValidatorService);
     public readonly escrowValidatorService = inject(EscrowValidatorService);
     public readonly mptValidatorService = inject(MptValidatorService);
     public readonly copyUtilService = inject(CopyUtilService);

     constructor() {
          effect(() => {
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });
          // Emit overall validation status whenever relevant signals change
          effect(() => {
               this.canCreateEscrowChange.emit(this.canCreateEscrow());
          });

          effect(() => {
               const wantsOptions = this.txUiService.wantsOptions();
               if (!wantsOptions) {
                    this.xrplTxOptionsStore.setIsExpirationEnabled(false);
                    this.xrplTxOptionsStore.setField('destinationTag', '');
               }
          });
     }

     // Helper Items
     readonly escrowCurrencyCodeHelperItems = AppConstants.ESCROW_CURRENCY_CODE_HELPER_ITEMS;
     readonly escrowAmountHelperItems = AppConstants.ESCROW_AMOUNT_HELPER_ITEMS;
     readonly escrowIssuerHelperItems = AppConstants.ESCROW_ISSUER_HELPER_ITEMS;
     readonly escrowMptHelperItems = AppConstants.ESCROW_MPT_HELPER_ITEMS;
     readonly escrowDestinationHelperItems = AppConstants.ESCROW_DESTINATION_HELPER_ITEMS;
     readonly escrowDestTagHelperItems = AppConstants.ESCROW_DEST_TAG_HELPER_ITEMS;
     readonly escrowConditionHelperItems = AppConstants.ESCROW_CONDITION_HELPER_ITEMS;
     readonly escrowFulfillmentHelperItems = AppConstants.ESCROW_FULFILLMENT_HELPER_ITEMS;
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;

     private readonly optionsHasError = signal(false);
     private readonly optionsErrorMsg = signal('');
     private readonly optionsErrors = signal<string[]>([]);
     readonly createInteracted = signal(false);

     private markCreateInteracted(): void {
          this.createInteracted.set(true);
     }

     @Input() isConditional = false;

     // Inputs from parent
     wantsOptions = input<boolean>(true);
     canSubmit = input<boolean>(false);
     tab = input<string>();
     selectedDestinationAddress = input<string>();
     currentAddress = input<string>('');
     lastIntendedDestination = input<string>('');

     // Outputs to parent
     performAction = output<void>();
     clearFields = output<void>();
     searchQueryChange = output<string>();
     destinationChange = output<any>();
     optionsToggled = output<boolean>();
     toggleOptions = output<boolean>();
     canCreateEscrowChange = output<boolean>();
     validationErrorsChange = output<string[]>();
     canFinishEscrowChange = output<boolean>();
     canCancelEscrowChange = output<boolean>();

     // Signals
     isDestinationValid = signal(true);
     isCurrencyValid = signal(true);
     isIssuerValid = signal(true);
     isMptValid = signal(true);
     mptInteracted = signal(false);
     destinationInteracted = signal(false);
     destinationSearchValue = signal('');
     showEscrowCurrencyCodeHelper = signal(false);
     showEscrowAmountHelper = signal(false);
     showEscrowIssuerHelper = signal(false);
     showEscrowMptHelper = signal(false);
     showEscrowDestinationHelper = signal(false);
     showEscrowDestTagHelper = signal(false);
     showOptionalFieldsHelper = signal(false);
     showEscrowConditionHelper = signal(false);
     showEscrowFulfillmentHelper = signal(false);
     showMptIssuanceIdHelper = signal(false);
     showCurrencyBalanceHelper = signal(false);
     isFocused = signal(false);

     ngOnDestroy(): void {
          this.escrowStoreService.setEscrowCancelAfterExpirationDate('');
          this.escrowStoreService.setEscrowFinishAfterExpirationDate('');
          this.xrplTxOptionsStore.setIsExpirationEnabled(false);
     }

     public async onCurrencySelected(item: SelectItem | null) {
          this.markCreateInteracted();
          this.isCurrencyValid.set(!!item);
          if (!item) {
               this.currencyStoreService.setField('currency', '');
               this.currencyStoreService.setField('currencyCode', '');
               this.currencyStoreService.setField('issuer', '');
               this.currencyStoreService.setField('currencyIssuer', '');
               this.isIssuerValid.set(true);
               this.isMptValid.set(true);
               this.mptInteracted.set(false);
               return;
          }
          const currency = item.id;
          this.trustlineCurrencyService.selectCurrency(currency, false);
          if (currency === 'MPT') {
               this.isMptValid.set(true);
               this.mptInteracted.set(false);
               await this.viewModel.refreshMpts();
          } else {
               await this.trustlineUtilService.loadTrustlines(false);
          }
     }

     public async onIssuerSelected(item: SelectItem | null) {
          this.markCreateInteracted();
          this.isIssuerValid.set(!!item);
          const address = item?.id || '';
          this.trustlineCurrencyService.selectIssuer(address, false);
          if (this.currencyStoreService.currency() && address) {
               await this.trustlineUtilService.loadTrustlines(false);
          }
     }

     public currencyItems() {
          return this.trustlineCurrencyService.currencyItems();
     }

     public selectedCurrencyItem() {
          const code = this.currencyStoreService.currency();
          if (!code) return null;
          return this.currencyItems().find(item => item.id === code) || null;
     }

     public issuerItems() {
          return this.trustlineCurrencyService.issuerItems();
     }

     public selectedIssuerItem() {
          const addr = this.currencyStoreService.issuer();
          if (!addr) return null;
          return this.issuerItems().find(item => item.id === addr) || null;
     }

     public mptItems() {
          const mpts = this.mptStoreService.existingMpts?.() || [];
          return this.mptUtilService.computeMptItems(mpts);
     }

     public selectedMptItem() {
          const issuanceId = this.mptStoreService.mptIssuanceId();
          return this.mptUtilService.computeSelectedMptItem(this.mptItems(), issuanceId);
     }

     public destinationItems() {
          return this.viewModel.destinationItems();
     }

     public selectedDestinationItem() {
          return this.viewModel.selectedDestinationItem();
     }

     public destinationSearchQuery() {
          return this.viewModel.destinationSearchQuery();
     }

     public handleSearchQueryChange(query: string) {
           this.markCreateInteracted();
           const trimmedQuery = query?.trim() ?? '';
           this.destinationSearchValue.set(trimmedQuery);
           this.destinationInteracted.set(trimmedQuery.length > 0);
          this.viewModel.destinationSearchQuery.set(query);
           this.searchQueryChange.emit(query);
     }

     public handleDestinationChange(item: SelectItem | null) {
          this.markCreateInteracted();
          const addr = item?.id || '';
           this.destinationSearchValue.set(addr);
           this.destinationInteracted.set(!!addr);
          this.viewModel.selectedDestinationAddress.set(addr);
          this.escrowStoreService.setField('destination', addr);
           this.destinationChange.emit(item);
     }

     public selectedMPT(item: any) {
          this.markCreateInteracted();
          if (!item) {
               this.isMptValid.set(false);
               this.mptInteracted.set(true);
               this.mptStoreService.setField('mptIssuanceId', '');
               return;
          }
          this.isMptValid.set(true);
          this.mptInteracted.set(true);
          this.mptStoreService.setField('mptIssuanceId', item.id || '');
     }

     isSelectedMptIssuer = computed(() => {
          if (this.currencyStoreService.currency() !== 'MPT') return false;

          const issuanceId = this.mptStoreService.mptIssuanceId();
          const currentAddress = this.currentAddress();
          if (!issuanceId || !currentAddress) return false;

          const issuance = this.mptStoreService.existingMpts().find((mpt: any) => mpt.mpt_issuance_id === issuanceId || mpt.id === issuanceId);
          return !!issuance && issuance.Issuer === currentAddress;
     });

     get amount() {
          return this.escrowStoreService.amount();
     }

     set amount(value: string) {
          this.markCreateInteracted();
          this.escrowStoreService.setField('amount', value);
     }

     public onFocus(event: Event) {
          (event.target as HTMLInputElement).select?.();
     }

     public toggleEscrowFinishAfterExpiration(enabled: boolean) {
          this.markCreateInteracted();
          this.escrowStoreService.setField('enableEscrowFinishAfterExpirationDate', enabled);
     }

     public toggleEscrowCancelAfterExpiration(enabled: boolean) {
          this.markCreateInteracted();
          this.escrowStoreService.setField('enableEscrowCancelAfterExpirationDate', enabled);
     }

     setCreateField(field: 'amount' | 'condition' | 'fulfillment', value: string): void {
          this.markCreateInteracted();
          this.escrowStoreService.setField(field, value);
     }

     getAvailableBalance(): string {
          const currency = this.currencyStoreService.currency();
          if (currency === 'XRP') return this.amountValidatorService.spendableXrp();

          if (currency === 'MPT') {
               const issuanceId = this.mptStoreService.mptIssuanceId();
               const mpt = this.mptStoreService.existingMpts().find((item: any) => item.mpt_issuance_id === issuanceId || item.id === issuanceId);
               if (!mpt) return '0';

               const rawAmount = mpt.MPTAmount || '0';
               return this.mptUtilService.formatMptAmount(rawAmount, mpt.AssetScale);
          }

          const balance = this.currencyStoreService.balance();
          const balanceValue = new Decimal(balance || '0');
          return balanceValue.gt(0) ? balanceValue.toFixed() : '0';
     }

     isEscrowAmountOverAvailableBalance(amount: string | null | undefined): boolean {
          if (!amount?.trim()) return false;

          const currency = this.currencyStoreService.currency();
          if (currency === 'XRP') {
               return this.amountValidatorService.isAmountOverSpendable(amount);
          }

          let balance: string;
          if (currency === 'MPT') {
               if (!this.mptStoreService.mptIssuanceId()) return false;
               balance = this.getAvailableBalance();
          } else {
               if (!this.isIssuerValid()) return false;
               balance = this.getAvailableBalance();
          }

          try {
               return new Decimal(amount).gt(new Decimal(balance || '0'));
          } catch {
               return false;
          }
     }

     setFinishAfterExpiration(value: string): void {
          this.markCreateInteracted();
          this.escrowStoreService.setEscrowFinishAfterExpirationDate(value);
     }

     setCancelAfterExpiration(value: string): void {
          this.markCreateInteracted();
          this.escrowStoreService.setEscrowCancelAfterExpirationDate(value);
     }

     showClearFulfillmentButton(): boolean {
          return this.escrowValidatorService.hasInvalidFulfillment() || (this.escrowValidatorService.hasInvalidConditionFulfillmentPair() && !this.escrowValidatorService.hasInvalidCondition());
     }

     onOptionsToggled(enabled: boolean) {
          this.markCreateInteracted();
          this.txUiService.toggleOptions(enabled);
          this.optionsToggled.emit(enabled);
     }

     toggleOptionalFieldsHelper() {
          this.showOptionalFieldsHelper.update(value => !value);
     }

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
          this.optionsHasError.set(validation.hasError);
          this.optionsErrorMsg.set(validation.message || '');
          this.optionsErrors.set(validation.errors || []);
     }

     canCreateEscrow = computed(() => {
          const destAddr = this.viewModel.selectedDestinationAddress?.() ?? '';
          const amountStr = this.escrowStoreService.amount()?.trim() ?? '';
          const isDestinationValid = this.isDestinationValid();
          const amountValid = !this.amountValidatorService.isEscrowAmountInvalid();

          if (this.isSelectedMptIssuer()) {
               return false;
          }

          if (!destAddr || !isDestinationValid) {
               return false;
          }
          if (!this.isCurrencyValid()) return false;
          if (this.currencyStoreService.currency() !== 'XRP' && this.currencyStoreService.currency() !== 'MPT' && !this.isIssuerValid()) return false;
          if (this.currencyStoreService.currency() === 'MPT' && !this.isMptValid()) return false;
          if (!amountStr || !amountValid) {
               return false;
          }
          if (this.isEscrowAmountOverAvailableBalance(amountStr)) {
               return false;
          }

          if (this.createRuleErrors().length || this.escrowValidatorService.hasMissingFinishAfter() || this.escrowValidatorService.hasMissingCancelAfter()) return false;
          if (this.escrowValidatorService.hasInvalidEscrowFinishAfterExpiration() || this.escrowValidatorService.hasInvalidEscrowCancelAfterExpiration()) return false;

          if (this.isConditional) {
               // Condition validation - only check format if condition is provided
               const condition = this.escrowStoreService.condition();
               if (condition && condition.trim().length > 0) {
                    if (this.escrowValidatorService.hasInvalidCondition()) {
                         return false;
                    }
               }

               // Fulfillment validation - only check format if fulfillment is provided
               const fulfillment = this.escrowStoreService.fulfillment();
               if (fulfillment && fulfillment.trim().length > 0) {
                    if (this.escrowValidatorService.hasInvalidFulfillment()) {
                         return false;
                    }
               }

               // Check for invalid pair (fulfillment without condition)
               if (this.escrowValidatorService.hasInvalidConditionFulfillmentPair()) {
                    return false;
               }

          } else {
               // Read all relevant signals
               const enableFinish = this.escrowStoreService.enableEscrowFinishAfterExpirationDate();
               const enableCancel = this.escrowStoreService.enableEscrowCancelAfterExpirationDate();
               const hasMissingFinish = this.escrowValidatorService.hasMissingFinishAfter();
               const hasMissingCancel = this.escrowValidatorService.hasMissingCancelAfter();

               if (hasMissingFinish) {
                    return false;
               }
               if (hasMissingCancel) {
                    return false;
               }

               // Check date validity if enabled
               if (enableFinish) {
                    const invalidFinish = this.escrowValidatorService.hasInvalidEscrowFinishAfterExpiration();
                    if (invalidFinish) return false;
               }

               if (enableCancel) {
                    const invalidCancel = this.escrowValidatorService.hasInvalidEscrowCancelAfterExpiration();
                    if (invalidCancel) return false;
               }
          }

          const wantsOptions = this.txUiService.wantsOptions();
          const optionsError = this.optionsHasError();

          if (wantsOptions && optionsError) {
               return false;
          }

          return true;
     });

     readonly createRuleErrors = computed(() => {
          const finish = this.escrowStoreService.enableEscrowFinishAfterExpirationDate() ? this.escrowStoreService.escrowFinishAfterExpirationDate() : '';
          const cancel = this.escrowStoreService.enableEscrowCancelAfterExpirationDate() ? this.escrowStoreService.escrowCancelAfterExpirationDate() : '';
          return escrowCreateErrors({
               isConditional: this.isConditional,
               isToken: this.currencyStoreService.currency() !== 'XRP',
               condition: this.escrowStoreService.condition(),
               finishAfter: finish ? Date.parse(finish) : null,
               cancelAfter: cancel ? Date.parse(cancel) : null,
          });
     });

     validationErrorMessages = computed(() => {
          if (!this.createInteracted()) return [];
          const errors: string[] = [...this.createRuleErrors()];
          const destAddr = this.destinationSearchValue() || this.viewModel.destinationSearchQuery()?.trim() || this.viewModel.selectedDestinationAddress?.() || '';
          const amountStr = this.escrowStoreService.amount()?.trim() ?? '';

          if (this.isSelectedMptIssuer()) {
               errors.push('An MPT issuer cannot create an escrow for its own MPT.');
          }

          if (!this.isCurrencyValid()) errors.push('Currency code is invalid.');
          if (this.currencyStoreService.currency() !== 'XRP' && this.currencyStoreService.currency() !== 'MPT' && !this.isIssuerValid()) errors.push('Issuer address is invalid.');
          if (this.currencyStoreService.currency() === 'MPT' && this.mptInteracted() && !this.isMptValid()) errors.push('Select a valid MPT.');

          if (this.destinationInteracted() && destAddr && !xrpl.isValidAddress(destAddr)) errors.push('Destination address is invalid.');

          if (amountStr) {
               const err = this.escrowValidatorService.getAmountErrorMessage();
               if (err) errors.push(err);
               if (this.isEscrowAmountOverAvailableBalance(amountStr)) {
                    const currency = this.currencyStoreService.currency();
                    const balance = this.getAvailableBalance();
                    errors.push(currency === 'XRP'
                         ? `Amount exceeds your spendable balance of ${balance} XRP.`
                         : `Amount exceeds your available balance of ${balance} ${currency}.`);
               }
          }

          if (this.isConditional) {
               if (this.escrowValidatorService.hasInvalidCondition()) errors.push(this.escrowValidatorService.getConditionErrorMessage());
               if (this.escrowValidatorService.hasInvalidFulfillment()) errors.push(this.escrowValidatorService.getFulfillmentErrorMessage());
               if (this.escrowValidatorService.hasInvalidConditionFulfillmentPair()) errors.push(this.escrowValidatorService.getConditionFulfillmentPairErrorMessage());
          }

          // if (!this.isConditional && this.escrowValidatorService.hasMissingTimeBasedExpiration()) {
          //      errors.push(this.escrowValidatorService.getMissingTimeBasedErrorMessage());
          // }
          // if (this.isConditional && this.escrowValidatorService.hasMissingConditionalExpiration()) {
          //      errors.push(this.escrowValidatorService.getMissingConditionalExpirationErrorMessage());
          // }

          if (this.escrowValidatorService.hasMissingFinishAfter()) {
               errors.push('Finish After is enabled but no date is set.');
          }

          if (this.escrowValidatorService.hasMissingCancelAfter()) {
               errors.push('Cancel After is enabled but no date is set.');
          }

          if (this.escrowStoreService.enableEscrowFinishAfterExpirationDate() && this.escrowValidatorService.hasInvalidEscrowFinishAfterExpiration()) {
               errors.push(this.escrowValidatorService.getFinishAfterErrorMessage());
          }
          if (this.escrowStoreService.enableEscrowCancelAfterExpirationDate() && this.escrowValidatorService.hasInvalidEscrowCancelAfterExpiration()) {
               errors.push(this.escrowValidatorService.getCancelAfterErrorMessage());
          }

          if (this.txUiService.wantsOptions() && this.optionsHasError()) {
               errors.push(...this.optionsErrors());
          }

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     hasAnyOptionEnabled = computed(() => this.xrplTxOptionsStore.isMemoEnabled() || this.xrplTxOptionsStore.useMultiSign() || this.xrplTxOptionsStore.isRegularKeyAddress() || this.xrplTxOptionsStore.isTicket() || this.xrplTxOptionsStore.isSimulateEnabled());

     onDestinationValidationChange(isValid: boolean) {
          this.isDestinationValid.set(isValid);
     }

     onCurrencyValidationChange(isValid: boolean) {
          this.isCurrencyValid.set(isValid);
     }

     onIssuerValidationChange(isValid: boolean) {
          this.isIssuerValid.set(isValid);
     }

     onMptValidationChange(isValid: boolean) {
          if (this.mptStoreService.mptIssuanceId()) {
               this.isMptValid.set(true);
          } else {
               this.isMptValid.set(isValid);
          }
     }

     onMptSearchChange(query: string) {
          this.markCreateInteracted();
          this.mptInteracted.set(query.trim().length > 0);
     }

     toggleCurrencyCodeHelper() {
          this.showEscrowCurrencyCodeHelper.set(!this.showEscrowCurrencyCodeHelper());
     }

     toggleAmountHelper() {
          this.showEscrowAmountHelper.set(!this.showEscrowAmountHelper());
     }

     toggleIssuerHelper() {
          this.showEscrowIssuerHelper.set(!this.showEscrowIssuerHelper());
     }

     toggleMptHelper() {
          this.showEscrowMptHelper.set(!this.showEscrowMptHelper());
     }

     toggleDestinationHelper() {
          this.showEscrowDestinationHelper.set(!this.showEscrowDestinationHelper());
     }

     toggleDestinationTagHelper() {
          this.showEscrowDestTagHelper.set(!this.showEscrowDestTagHelper());
     }

     toggleConditionHelper() {
          this.showEscrowConditionHelper.set(!this.showEscrowConditionHelper());
     }

     toggleFulfillmentHelper() {
          this.showEscrowFulfillmentHelper.set(!this.showEscrowFulfillmentHelper());
     }

     toggleMptIssuanceIdHelper() {
          this.showMptIssuanceIdHelper.set(!this.showMptIssuanceIdHelper());
     }

     toggleCurrencyBalanceHelper() {
          this.showCurrencyBalanceHelper.set(!this.showCurrencyBalanceHelper());
     }
}

import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnDestroy, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { ChecksStoreService } from '../../../../services/checks/checks-store/checks-store.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { ChecksTransactionViewModelService } from '../../../../services/checks/checks-transaction-view-model/checks-transaction-view-model.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { XrplDateService } from '../../../../core/xrpl-date.service';
import { CheckUtilService } from '../../../../services/checks/checks-util/check-util.service';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { LucideAngularModule } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { CheckValidatorService } from '../../../../services/shared/validators/check-validator/check-validator.service';
import { TagValidatorService } from '../../../../services/shared/validators/tag-validator/tag-validator.service';
import { InvoiceIdValidatorService } from '../../../../services/shared/validators/invoice-id-validator/invoice-id-validator.service';
import { DomainIdValidatorService } from '../../../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { CredentialValidatorService } from '../../../../services/shared/validators/credential-validator/credential-validator.service';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { AppConstants } from '../../../../core/app.constants';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';

@Component({
     selector: 'app-checks-create',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, SelectSearchDropdownComponent, NgIcon, LucideAngularModule, MatSlideToggleModule, InputIconsComponent],
     templateUrl: './checks-create.component.html',
     styleUrl: './checks-create.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChecksCreateComponent implements OnDestroy {
     public readonly txUiService = inject(TransactionUiService);
     public readonly checksStoreService = inject(ChecksStoreService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly checksTransactionViewModelService = inject(ChecksTransactionViewModelService);
     public readonly utilsService = inject(UtilsService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly xrplDateService = inject(XrplDateService);
     public readonly checkUtilService = inject(CheckUtilService);
     public readonly amountValidatorService = inject(AmountValidatorService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly checkValidatorService = inject(CheckValidatorService);
     public readonly tagValidatorService = inject(TagValidatorService);
     public readonly invoiceIdValidatorService = inject(InvoiceIdValidatorService);
     public readonly domainIdValidatorService = inject(DomainIdValidatorService);
     public readonly credentialValidatorService = inject(CredentialValidatorService);
     public readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);

     constructor() {
          // Emit overall validation status whenever relevant signals change
          effect(() => {
               this.canCreateCheckChange.emit(this.canCreateCheck());
          });

          effect(() => {
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });

          effect(() => {
               const wantsOptions = this.txUiService.wantsOptions();
               if (!wantsOptions) {
                    this.checksStoreService.setCheckExpirationDate('');
                    this.xrplTxOptionsStore.setIsExpirationEnabled(false);
               }
          });
     }

     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     readonly checkCurrencyCodeHelperItems = AppConstants.CHECK_CURRENCY_CODE_HELPER_ITEMS;
     readonly checkAmountHelperItems = AppConstants.CHECK_AMOUNT_HELPER_ITEMS;
     readonly checkIssuerHelperItems = AppConstants.CHECK_ISSUER_HELPER_ITEMS;
     readonly checkDestinationHelperItems = AppConstants.CHECK_DESTINATION_HELPER_ITEMS;
     readonly checkCurrencyBalanceHelperItems = AppConstants.CHECK_CURRENCY_BALANCE_HELPER_ITEMS;

     private readonly optionsHasError = signal(false);
     private readonly optionsErrorMsg = signal('');
     private readonly optionsErrors = signal<string[]>([]);

     // Inputs from parent
     destinationItems = input.required<any[]>();
     selectedDestinationItem = input.required<any>();
     destinationSearchQuery = input.required<string>();
     wantsOptions = input.required<boolean>();
     canSubmit = input<boolean>(false);
     tab = input.required<string>();
     selectedDestinationAddress = input<string>();
     currentAddress = input<string>('');
     lastIntendedDestination = input<string>('');

     // Outputs to parent
     issuerSelected = output<SelectItem | null>();
     currencySelected = output<SelectItem | null>();
     canCreateCheckChange = output<boolean>();
     validationErrorsChange = output<string[]>();
     destinationValidationChange = output<boolean>();
     performAction = output<void>();
     clearFields = output<void>();
     searchQueryChange = output<string>();
     destinationChange = output<any>();
     optionsToggled = output<boolean>();
     toggleOptions = output<boolean>();
     canCreateCredentialChange = output<boolean>();

     // UI Signals
     isDestinationValid = signal(true);
     isCurrencyValid = signal(true);
     isIssuerValid = signal(true);
     destinationInteracted = signal(false);
     destinationSearchValue = signal('');
     showCheckCurrencyCodeHelper = signal(false);
     showCheckAmountHelper = signal(false);
     showCheckIssuerHelper = signal(false);
     showCheckDestinationHelper = signal(false);
     showOptionalFieldsHelper = signal(false);
     showCheckCurrencyBalanceHelper = signal(false);
     isFocused = signal(false);

     ngOnDestroy(): void {
          this.checksStoreService.setCheckExpirationDate('');
          this.xrplTxOptionsStore.setIsExpirationEnabled(false);
     }

     public async onCurrencySelected(item: SelectItem | null) {
          if (!item) {
               this.isCurrencyValid.set(false);
               this.currencyStoreService.setField('currency', '');
               this.currencyStoreService.setField('currencyCode', '');
               this.currencyStoreService.setField('issuer', '');
               this.currencyStoreService.setField('currencyIssuer', '');
               return;
          }

          this.isCurrencyValid.set(true);
          const currency = item.id;
          this.trustlineCurrencyService.selectCurrency(currency, false);
          await this.trustlineUtilService.loadTrustlines(false);
     }

     public async onIssuerSelected(item: SelectItem | null) {
          const address = item?.id || '';
          this.isIssuerValid.set(!item ? false : true);
          this.trustlineCurrencyService.selectIssuer(address, false);
          if (this.currencyStoreService.currency() && address) {
               await this.trustlineUtilService.loadTrustlines(false);
          }
     }

     onDestinationValidationChange(isValid: boolean) {
          if (isValid || this.destinationInteracted()) {
               this.isDestinationValid.set(isValid);
          }
          queueMicrotask(() => this.validationErrorsChange.emit(this.validationErrorMessages()));
     }

     onCurrencyValidationChange(isValid: boolean) {
          this.isCurrencyValid.set(isValid);
     }

     onIssuerValidationChange(isValid: boolean) {
          this.isIssuerValid.set(isValid);
     }

     handleDestinationSearchQueryChange(query: string) {
          const trimmedQuery = query?.trim() ?? '';
          this.destinationSearchValue.set(trimmedQuery);
          if (trimmedQuery) {
               this.destinationInteracted.set(true);
          } else {
               this.destinationInteracted.set(false);
          }
          this.searchQueryChange.emit(query);
          queueMicrotask(() => this.validationErrorsChange.emit(this.validationErrorMessages()));
     }

     handleDestinationChange(item: any) {
          if (!item) {
               this.destinationSearchValue.set('');
               this.destinationInteracted.set(false);
          } else {
               this.destinationInteracted.set(true);
          }
          this.destinationChange.emit(item);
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

     onFocus(event: FocusEvent): void {
          const input = event.target as HTMLInputElement;
          if (input.value) {
               const num = Number.parseFloat(input.value);
               if (!Number.isNaN(num)) input.value = num.toFixed(6);
          }
     }

     getCheckAmountErrorMessage = computed(() => {
          const amount = this.checksStoreService.amount();

          if (!amount || amount.trim().length === 0) return '';

          const num = Number.parseFloat(amount);
          if (num > AppConstants.MAX_TOKEN_COUNT) return 'Maximum XRP/Tokens cannot exceed 10,000,000,000,000,000.';
          if (num < 0) return 'Amount must be greater than 0';

          return '';
     });

     get amount() {
          return this.checksStoreService.amount();
     }

     set amount(value: string) {
          this.checksStoreService.setField('amount', value);
     }

     isCheckAmountOverIouBalance(amount: string | null | undefined): boolean {
          if (!amount?.trim()) return false;
          if (this.currencyStoreService.currency() === 'XRP') return false;
          if (!this.isIssuerValid()) return false;

          const amountValue = Number(amount);
          const balanceValue = Number(this.currencyStoreService.balance() || '0');
          return Number.isFinite(amountValue) && Number.isFinite(balanceValue) && amountValue > balanceValue;
     }

     canCreateCheck = computed(() => {
          const destAddr = this.destinationSearchQuery?.()?.trim() || this.destinationSearchValue() || this.selectedDestinationAddress?.() || '';
          const amountStr = this.checksStoreService.amount()?.trim() ?? '';

          if (!destAddr || !this.isDestinationValid()) return false;
          if (!amountStr) return false;
          if (!this.isCurrencyValid()) return false;
          if (this.currencyStoreService.currency() !== 'XRP' && !this.isIssuerValid()) return false;
          if (this.amountValidatorService.isCheckAmountInvalid()) return false;
          if (this.currencyStoreService.currency() === 'XRP' && this.amountValidatorService.isAmountOverSpendable(amountStr)) return false;
          if (this.currencyStoreService.currency() !== 'XRP' && this.isCheckAmountOverIouBalance(amountStr)) return false;

          if (this.txUiService.wantsOptions() && this.optionsHasError()) return false;
          if (this.checkValidatorService.hasInvalidCheckExpiration()) return false;
          if (this.currentAddress() && destAddr === this.currentAddress()) return false;

          return true;
     });

     validationErrorMessages = computed(() => {
          const errors: string[] = [];
          const amountStr = this.checksStoreService.amount()?.trim() ?? '';

          if (!this.isCurrencyValid()) {
               errors.push('Currency code is invalid.');
          }

          if (this.currencyStoreService.currency() !== 'XRP' && !this.isIssuerValid()) {
               errors.push('Issuer address is invalid.');
          }

          // Destination
          const destinationValue = this.destinationSearchQuery?.()?.trim() || this.destinationSearchValue().trim();
          if (destinationValue && !this.isDestinationValid()) {
               errors.push('Destination address is invalid.');
          }

          // Amount (only if user entered value)
          if (amountStr) {
               const amountErr = this.checkValidatorService.getAmountErrorMessage();
               if (amountErr) errors.push(amountErr);
               if (this.currencyStoreService.currency() === 'XRP' && this.amountValidatorService.isAmountOverSpendable(amountStr)) {
                    errors.push(`Amount exceeds your spendable balance of ${this.amountValidatorService.spendableXrp()} XRP.`);
               }
               if (this.currencyStoreService.currency() !== 'XRP' && this.isCheckAmountOverIouBalance(amountStr)) {
                    errors.push(`Amount exceeds your available balance of ${this.currencyStoreService.balance()} ${this.currencyStoreService.currency()}.`);
               }
          }

          if (this.checkValidatorService.hasInvalidCheckExpiration()) {
               errors.push('The check expiration must be a valid date and time in the future.');
          }

          const destination = this.destinationSearchQuery?.()?.trim() || this.destinationSearchValue().trim() || this.selectedDestinationAddress?.() || '';
          if (destination && this.currentAddress() && destination === this.currentAddress()) {
               errors.push('The check destination cannot be the same as the wallet creating the check.');
          }

          // Options
          if (this.txUiService.wantsOptions() && this.optionsHasError()) {
               errors.push(...this.optionsErrors());
          }

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     hasAnyOptionEnabled = computed(() => this.xrplTxOptionsStore.isMemoEnabled() || this.xrplTxOptionsStore.useMultiSign() || this.xrplTxOptionsStore.isRegularKeyAddress() || this.xrplTxOptionsStore.isTicket() || this.xrplTxOptionsStore.isSimulateEnabled());

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
          this.optionsHasError.set(validation.hasError);
          this.optionsErrorMsg.set(validation.message || '');
          this.optionsErrors.set(validation.errors || []);
     }

     // Toggle Methods
     toggleCurrencyCodeHelper() {
          this.showCheckCurrencyCodeHelper.set(!this.showCheckCurrencyCodeHelper());
     }

     toggleAmountHelper() {
          this.showCheckAmountHelper.set(!this.showCheckAmountHelper());
     }

     toggleIssuerHelper() {
          this.showCheckIssuerHelper.set(!this.showCheckIssuerHelper());
     }

     toggleDestinationHelper() {
          this.showCheckDestinationHelper.set(!this.showCheckDestinationHelper());
     }

     toggleOptionalFieldsHelper() {
          this.showOptionalFieldsHelper.set(!this.showOptionalFieldsHelper());
     }

     toggleCurrencyBalanceHelper() {
          this.showCheckCurrencyBalanceHelper.set(!this.showCheckCurrencyBalanceHelper());
     }
}

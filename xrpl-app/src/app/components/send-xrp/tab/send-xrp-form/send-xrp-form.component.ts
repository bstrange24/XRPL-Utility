import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { TransactionOptionsSectionComponent } from '../../../shared/transaction-options-section/transaction-options-section.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { AccountConfiguratorStoreService } from '../../../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { ToggleSliderComponent } from '../../../shared/toggle-slider/toggle-slider.component';
import { NgIcon } from '@ng-icons/core';
import { AccountConfiguratorUtilService } from '../../../../services/account-configurator/account-configurator-util/account-configurator-util.service';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { LucideAngularModule } from 'lucide-angular';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { AppConstants } from '../../../../core/app.constants';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { XrplService } from '../../../../services/xrpl-services/xrpl.service';
import { XrplCacheService } from '../../../../services/xrpl-cache/xrpl-cache.service';
import * as xrpl from 'xrpl';

@Component({
     selector: 'app-send-xrp-form',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, SelectSearchDropdownComponent, FieldHelperComponent, FieldHelperComponent, TransactionOptionsSectionComponent, MatSlideToggleModule, ToggleSliderComponent, NgIcon, LucideAngularModule, InputIconsComponent],
     templateUrl: './send-xrp-form.component.html',
     styleUrl: './send-xrp-form.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SendXrpFormComponent {
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly utilsService = inject(UtilsService);
     public readonly accountConfiguratorStoreService = inject(AccountConfiguratorStoreService);
     public readonly accountConfiguratorUtilService = inject(AccountConfiguratorUtilService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly amountValidatorService = inject(AmountValidatorService);
     private readonly xrplService = inject(XrplService);
     private readonly xrplCache = inject(XrplCacheService);

     private readonly optionsHasError = signal(false);
     private readonly optionsErrorMsg = signal('');
     private readonly optionsErrors = signal<string[]>([]);
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     readonly sendXrpDestinationHelperItems = AppConstants.SEND_XRP_DESTINATION_HELPER_ITEMS;
     readonly sendXrpAmountHelperItems = AppConstants.SEND_XRP_AMOUNT_HELPER_ITEMS;

     constructor() {
          // Emit overall validation status whenever relevant signals change
          effect(() => {
               this.canSendXrpChange.emit(this.canSendXrp());
          });

          effect(() => {
               const destination = this.resolvedDestinationAddress();
               this.isDestinationValid.set(!!destination && xrpl.isValidAddress(destination));
          });

          effect(() => {
               if (!this.resolvedDestinationAddress() && !this.amount.trim()) {
                    this.hasUserInteracted.set(false);
               }
          });
     }

     // Inputs from parent
     view = input.required<any>();
     info = input.required<any>();
     destinationItems = input.required<any[]>();
     permissionedDomainItems = input<SelectItem[]>([]);
     selectedDestinationItem = input.required<any>();
     destinationSearchQuery = input.required<string>();
     wantsOptions = input.required<boolean>();
     canSubmit = input<boolean>(false);
     tab = input.required<string>();
     selectedDestinationAddress = input<string>();
     currentAddress = input<string>('');
     lastIntendedDestination = input<string>('');

     // Outputs to parent
     performAction = output<void>();
     clearFields = output<void>();
     searchQueryChange = output<string>();
     destinationChange = output<any>();
     toggleOptions = output<boolean>();
     canSendXrpChange = output<boolean>();

     // UI State
     isDestinationValid = signal(false);
     showSendXrpDestinationHelper = signal(false);
     showSendXrpAmountHelper = signal(false);
     showOptionalFieldsHelper = signal(false);
     isFocused = signal(false);
     readonly hasUserInteracted = signal(false);

     markUserInteracted(): void {
          this.hasUserInteracted.set(true);
     }

     resetValidationState(): void {
          this.hasUserInteracted.set(false);
          this.isDestinationValid.set(false);
          this.optionsHasError.set(false);
          this.optionsErrorMsg.set('');
          this.optionsErrors.set([]);
     }

     get amount() {
          const value = this.accountConfiguratorStoreService.amount();
          return value === null || value === undefined ? '' : String(value);
     }

     set amount(value: string) {
          this.accountConfiguratorStoreService.setField('amount', value);
     }


     canSendXrp = computed(() => {
          if (!this.connectionGuard.isConnectionReady()) return false;
          if (this.isSendingToCurrentWallet()) return false;

          // Must have valid destination (from dropdown validation)
          if (!this.resolvedDestinationAddress()) return false;
          if (!this.isDestinationValid()) return false;

          // Must have valid amount (> 0)
          if (!this.amountValidatorService.isAmountValid()) return false;
          if (this.amountValidatorService.isAmountOverSpendable(this.amount)) return false;

          // Check options validation if enabled
          if (this.wantsOptions() && this.optionsHasError()) return false;

          return true;
     });

     readonly resolvedDestinationAddress = computed(() => {
          const selectedAddress = (this.selectedDestinationAddress() || '').toString().trim();
          if (selectedAddress) return selectedAddress;
          return (this.destinationSearchQuery() || '').toString().trim();
     });

     readonly isSendingToCurrentWallet = computed(() => {
          const destination = this.resolvedDestinationAddress();
          const currentAddress = (this.currentAddress() || '').toString().trim();
          return !!destination && !!currentAddress && destination === currentAddress;
     });

     readonly remainingSpendableXrp = computed(() => {
          const spendable = this.amountValidatorService.spendableXrp();
          const spendableDrops = this.toDrops(spendable);
          const amountDrops = this.toDrops(this.amount);
          if (spendableDrops === null || amountDrops === null) return spendable;
          const remaining = spendableDrops - amountDrops;
          return this.formatDrops(remaining < 0n ? 0n : remaining);
     });

     async setMaxAmount(): Promise<void> {
          const spendable = this.amountValidatorService.spendableXrp();
          const spendableDrops = this.toDrops(spendable);
          if (spendableDrops === null) return;

          let baseFeeDrops = 12n;
          try {
               const fee = await this.xrplCache.getFee(this.xrplService, false);
               if (/^\d+$/.test(fee)) baseFeeDrops = BigInt(fee);
          } catch (error) {
               const baseFee = this.xrplService.baseFee$();
               if (Number.isSafeInteger(baseFee) && baseFee > 0) baseFeeDrops = BigInt(baseFee);
          }

          let signerCount = 0;
          if (this.xrplTxOptionsStore.useMultiSign()) {
               signerCount = this.utilsService.getMultiSignAddress(this.accountConfiguratorStoreService.multiSignAddress()).length;
               if (signerCount === 0) {
                    signerCount = this.utilsService.getMultiSignSeeds(this.accountConfiguratorStoreService.multiSignSeeds()).length;
               }
          }

          const feeDrops = baseFeeDrops * (BigInt(signerCount + 1));
          const maxDrops = spendableDrops - feeDrops;
          this.accountConfiguratorStoreService.setField('amount', this.formatDrops(maxDrops < 0n ? 0n : maxDrops));
     }

     private toDrops(value: string): bigint | null {
          const trimmed = value.trim();
          if (!/^\d+(?:\.\d{1,6})?$/.test(trimmed)) return null;
          const [whole, fraction = ''] = trimmed.split('.');
          return BigInt(whole) * 1000000n + BigInt(fraction.padEnd(6, '0'));
     }

     private formatDrops(drops: bigint): string {
          const whole = drops / 1000000n;
          const fraction = (drops % 1000000n).toString().padStart(6, '0').replace(/0+$/, '');
          return fraction ? `${whole}.${fraction}` : whole.toString();
     }

     onDestinationValidationChange(isValid: boolean) {
         const destination = this.resolvedDestinationAddress();
         this.isDestinationValid.set(isValid && !!destination && xrpl.isValidAddress(destination));
     }

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
          this.optionsHasError.set(validation.hasError);
          this.optionsErrorMsg.set(validation.message || '');
          this.optionsErrors.set(validation.errors || []);
     }

     // Validation error messages for summary
     validationErrorMessages = computed(() => {
          const errors: string[] = [];

          if (this.isSendingToCurrentWallet()) {
               errors.push('Destination cannot be the currently active wallet.');
          }

          // Destination error
          if (!this.resolvedDestinationAddress()) {
               errors.push('Destination address is required.');
          } else if (!this.isDestinationValid()) {
               errors.push('Destination address is invalid. Please enter a valid XRP address.');
          }

          // Amount error
          if (this.amountValidatorService.isAmountInvalid()) {
               errors.push('Amount must be a positive number greater than 0.');
          }
          if (this.amountValidatorService.isAmountOverSpendable(this.amount)) {
               errors.push(`Amount exceeds your spendable balance of ${this.amountValidatorService.spendableXrp()} XRP.`);
          }

          // Options errors
          if (this.wantsOptions() && this.optionsHasError()) {
               errors.push(...this.optionsErrors());
          }

          return errors;
     });

     // Check if there are any validation errors
     hasValidationErrors = computed(() => {
          return this.validationErrorMessages().length > 0;
     });

     hasAnyOptionEnabled = computed(() => this.xrplTxOptionsStore.isMemoEnabled() || this.xrplTxOptionsStore.useMultiSign() || this.xrplTxOptionsStore.isRegularKeyAddress() || this.xrplTxOptionsStore.isTicket() || this.xrplTxOptionsStore.isSimulateEnabled());

     // Toggle Methods
     toggleDestinationHelper() {
          this.showSendXrpDestinationHelper.set(!this.showSendXrpDestinationHelper());
     }

     toggleAmountHelper() {
          this.showSendXrpAmountHelper.set(!this.showSendXrpAmountHelper());
     }

     toggleOptionalFieldsHelper() {
          this.showOptionalFieldsHelper.set(!this.showOptionalFieldsHelper());
     }
}

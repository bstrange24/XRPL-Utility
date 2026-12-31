import { Component, inject, output, ChangeDetectionStrategy, signal, input, computed, effect, ViewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule, NgModel } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { OfferStoreService } from '../../../../services/offer/offer-store/offer-store.service';
import { OfferTransactionViewModelService } from '../../../../services/offer/offer-transaction-view-model/offer-transaction-view-model.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { NgIcon } from '@ng-icons/core';
import { AppConstants } from '../../../../core/app.constants';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { DomainIdValidatorService } from '../../../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import * as xrpl from 'xrpl';

@Component({
     selector: 'app-create-offer',
     standalone: true,
     changeDetection: ChangeDetectionStrategy.OnPush,
     imports: [CommonModule, FormsModule, FieldHelperComponent, LucideAngularModule, SelectSearchDropdownComponent, NgIcon, FocusBorderDirective, InputIconsComponent],
     templateUrl: './create-offer.component.html',
     styleUrl: './create-offer.component.css',
})
export class CreateOfferTabComponent {
     private readonly themeService = inject(ThemeService);
     readonly isDarkTheme = toSignal(this.themeService.darkMode$, { initialValue: this.themeService.isDark });
     readonly hoveredOfferFlag = signal<string | null>(null);

     setOfferFlagHover(key: string | null): void {
          this.hoveredOfferFlag.set(key);
     }

     public readonly offerStoreService = inject(OfferStoreService);
     public readonly view = inject(OfferTransactionViewModelService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     public readonly domainIdValidatorService = inject(DomainIdValidatorService);

     readonly weWantCurrencySelected = output<SelectItem | null>();
     readonly weWantIssuerSelected = output<SelectItem | null>();
     readonly weSpendCurrencySelected = output<SelectItem | null>();
     readonly weSpendIssuerSelected = output<SelectItem | null>();
     readonly weWantAmountChange = output<void>();
     readonly weSpendAmountChange = output<void>();
     readonly invertOrder = output<void>();
     readonly validationErrorsChange = output<string[]>();
     readonly orderSwitchDisabled = input(false);
     readonly permissionedDomainItems = input<SelectItem[]>([]);
     readonly resetTrigger = input<number>(0);
     readonly amountResetTrigger = input<number>(0);
     @ViewChild('weWantAmountControl') weWantAmountControl?: NgModel;
     @ViewChild('weSpendAmountControl') weSpendAmountControl?: NgModel;
     selectedPermissionedDomainItem = computed(() => {
          const domainId = this.permissionedDomainStoreService.domainId();
          return this.permissionedDomainItems().find(item => item.id === domainId) ?? null;
     });

     // Helper Items
     readonly takerGetsCurrencyHelperItems = AppConstants.TAKER_GETS_CURRENCY_HELPER_ITEMS;
     readonly takerGetsIssuerHelperItems = AppConstants.TAKER_GETS_ISSUER_HELPER_ITEMS;
     readonly takerGetsAmountHelperItems = AppConstants.TAKER_GETS_AMOUNT_HELPER_ITEMS;
     readonly takerPaysCurrencyHelperItems = AppConstants.TAKER_PAYS_CURRENCY_HELPER_ITEMS;
     readonly takerPaysIssuerHelperItems = AppConstants.TAKER_PAYS_ISSUER_HELPER_ITEMS;
     readonly takerPaysAmountHelperItems = AppConstants.TAKER_PAYS_AMOUNT_HELPER_ITEMS;
     readonly balance1HelperItems = AppConstants.BALANCE1_HELPER_ITEMS;
     readonly balance2HelperItems = AppConstants.BALANCE2_HELPER_ITEMS;
     readonly domainIdHelperItems = AppConstants.DOMAIN_ID_HELPER_ITEMS;

     // UI Signals
     showTakerGetsCurrencyHelper = signal(false);
     showTakerGetsIssuerHelper = signal(false);
     showTakerGetsAmountHelper = signal(false);
     showTakerPaysCurrencyHelper = signal(false);
     showTakerPaysIssuerHelper = signal(false);
     showTakerPaysAmountHelper = signal(false);
     showBalance1Helper = signal(false);
     showBalance2Helper = signal(false);
     showTakerGetsDomainIdHelper = signal(false);
     showTakerPaysDomainIdHelper = signal(false);
     weWantAmountTouched = signal(false);
     weSpendAmountTouched = signal(false);
     readonly createInteracted = signal(false);
     readonly isWeWantCurrencyValid = signal(true);
     readonly isWeWantIssuerValid = signal(true);
     readonly isWeSpendCurrencyValid = signal(true);
     readonly isWeSpendIssuerValid = signal(true);
     readonly shouldShowWeWantIssuer = computed(() => this.offerStoreService.weWantCurrency() !== 'XRP');
     readonly shouldShowWeSpendIssuer = computed(() => this.offerStoreService.weSpendCurrency() !== 'XRP');
     private lastAmountResetTrigger = -1;
     private lastResetTrigger = -1;
     private suppressAmountTouched = false;

     constructor() {
          effect(() => {
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });
          effect(() => {
               const trigger = this.resetTrigger();
               if (trigger === this.lastResetTrigger) return;
               this.lastResetTrigger = trigger;
               if (trigger === 0) return;

               this.suppressAmountTouched = true;
               this.weWantAmountTouched.set(false);
               this.weSpendAmountTouched.set(false);
               this.createInteracted.set(false);
               this.isWeWantCurrencyValid.set(true);
               this.isWeWantIssuerValid.set(true);
               this.isWeSpendCurrencyValid.set(true);
               this.isWeSpendIssuerValid.set(true);
               queueMicrotask(() => {
                    this.weWantAmountControl?.reset('');
                    this.weSpendAmountControl?.reset('');
                    this.suppressAmountTouched = false;
               });
          });

          effect(() => {
               const trigger = this.amountResetTrigger();
               if (trigger === this.lastAmountResetTrigger) return;
               this.lastAmountResetTrigger = trigger;
               if (trigger === 0) return;

               this.suppressAmountTouched = true;
               this.weWantAmountTouched.set(false);
               this.weSpendAmountTouched.set(false);
               this.createInteracted.set(false);
               this.isWeWantCurrencyValid.set(true);
               this.isWeWantIssuerValid.set(true);
               this.isWeSpendCurrencyValid.set(true);
               this.isWeSpendIssuerValid.set(true);
               queueMicrotask(() => {
                    this.weWantAmountControl?.reset('');
                    this.weSpendAmountControl?.reset('');
                    this.suppressAmountTouched = false;
               });
          });
     }

     private isValidAmount(value: string): boolean {
          const trimmed = value?.trim() ?? '';
          return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed) && Number(trimmed) > 0;
     }

     isWeWantAmountInvalid(): boolean {
          const value = this.offerStoreService.weWantAmount();
          return this.weWantAmountTouched() && value.trim().length > 0 && !this.isValidAmount(value);
     }

     isWeSpendAmountInvalid(): boolean {
          const value = this.offerStoreService.weSpendAmount();
          return this.weSpendAmountTouched() && value.trim().length > 0 && !this.isValidAmount(value);
     }

     onWeWantAmountChange(value: string): void {
          this.createInteracted.set(true);
          this.offerStoreService.setField('weWantAmount', value);
          if (!this.suppressAmountTouched) {
               this.weWantAmountTouched.set(true);
          }
          this.weWantAmountChange.emit();
     }

     onWeSpendAmountChange(value: string): void {
          this.createInteracted.set(true);
          this.offerStoreService.setField('weSpendAmount', value);
          if (!this.suppressAmountTouched) {
               this.weSpendAmountTouched.set(true);
          }
          this.weSpendAmountChange.emit();
     }

     clearWeWantAmount(): void {
          this.onWeWantAmountChange('');
     }

     clearWeSpendAmount(): void {
          this.onWeSpendAmountChange('');
     }

     onWeWantAmountBlur(): void {
          if (!this.suppressAmountTouched) {
               this.weWantAmountTouched.set(true);
          }
     }

     onWeSpendAmountBlur(): void {
          if (!this.suppressAmountTouched) {
               this.weSpendAmountTouched.set(true);
          }
     }

     amountValidationErrors = () => {
          const errors: string[] = [];
          if (this.weWantAmountTouched() && !this.offerStoreService.weWantAmount().trim()) {
               errors.push('Amount – Taker Gets is required.');
          } else if (this.isWeWantAmountInvalid()) {
               errors.push('Amount – Taker Gets must be a positive number.');
          }
          if (this.weSpendAmountTouched() && !this.offerStoreService.weSpendAmount().trim()) {
               errors.push('Amount – Taker Pays is required.');
          } else if (this.isWeSpendAmountInvalid()) {
               errors.push('Amount – Taker Pays must be a positive number.');
          }
          return [...new Set(errors)];
     };

     validationErrorMessages = computed(() => {
          const errors: string[] = [];
          if (this.offerStoreService.isHybrid() && !this.offerStoreService.domainId()?.trim()) {
               errors.push('Hybrid offers require a Permissioned Domain ID.');
          }
          if (this.offerStoreService.isHybrid() && this.domainIdValidatorService.hasInvalidDomainId()) {
               errors.push('Permissioned Domain ID is invalid.');
          }

          if (!this.createInteracted()) return [...new Set(errors)];

          errors.push(...this.amountValidationErrors());
          if (!this.isWeWantCurrencyValid()) errors.push('No matching currency code found.');
          if (!this.isWeSpendCurrencyValid()) errors.push('No matching currency code found.');
          if (this.offerStoreService.weWantCurrency() !== 'XRP' && !this.offerStoreService.weWantIssuer()) {
               errors.push('Issuer address is invalid.');
          }
          if (this.offerStoreService.weSpendCurrency() !== 'XRP' && !this.offerStoreService.weSpendIssuer()) {
               errors.push('Issuer address is invalid.');
          }
          const tooManyXrpDecimals = (value: string): boolean => {
               const trimmed = value?.trim() ?? '';
               const fraction = trimmed.includes('.') ? trimmed.split('.')[1] : '';
               return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed) && fraction.length > 6;
          };
          if (this.offerStoreService.weWantCurrency() === 'XRP' && tooManyXrpDecimals(this.offerStoreService.weWantAmount())) {
               errors.push('Amount – Taker Gets cannot have more than 6 decimal places because it is XRP.');
          }
          if (this.offerStoreService.weSpendCurrency() === 'XRP' && tooManyXrpDecimals(this.offerStoreService.weSpendAmount())) {
               errors.push('Amount – Taker Pays cannot have more than 6 decimal places because it is XRP.');
          }
          const wantCurrency = this.offerStoreService.weWantCurrency();
          const spendCurrency = this.offerStoreService.weSpendCurrency();
          const wantIssuer = this.offerStoreService.weWantIssuer();
          const spendIssuer = this.offerStoreService.weSpendIssuer();
          if (wantCurrency && spendCurrency && wantCurrency.toUpperCase() === spendCurrency.toUpperCase()) {
               if (wantCurrency === 'XRP' || wantIssuer.toLowerCase() === spendIssuer.toLowerCase()) {
                    errors.push('Taker Gets and Taker Pays must be different assets.');
               }
          }
          return [...new Set(errors)];
     });

     onWeWantCurrencyValidationChange(isValid: boolean): void {
          this.isWeWantCurrencyValid.set(isValid);
     }

     onWeWantIssuerValidationChange(isValid: boolean): void {
          this.isWeWantIssuerValid.set(isValid);
     }

     onWeSpendCurrencyValidationChange(isValid: boolean): void {
          this.isWeSpendCurrencyValid.set(isValid);
     }

     onWeSpendIssuerValidationChange(isValid: boolean): void {
          this.isWeSpendIssuerValid.set(isValid);
     }

     onWeWantIssuerSearchChange(query: string): void {
          this.createInteracted.set(true);
          const value = query?.trim() ?? '';
          const valid = !value || xrpl.isValidAddress(value);
          this.isWeWantIssuerValid.set(valid);
          if (!value || !valid) {
               this.offerStoreService.setField('weWantIssuer', '');
          }
     }

     onWeSpendIssuerSearchChange(query: string): void {
          this.createInteracted.set(true);
          const value = query?.trim() ?? '';
          const valid = !value || xrpl.isValidAddress(value);
          this.isWeSpendIssuerValid.set(valid);
          if (!value || !valid) {
               this.offerStoreService.setField('weSpendIssuer', '');
          }
     }

     readonly offerFlagsConfig = [
          { key: 'isPassive' as const, title: 'Passive', desc: 'The offer does not consume offers that exactly match it, and instead becomes an Offer object in the ledger.' },
          { key: 'isFillOrKill' as const, title: 'Fill Or Kill', desc: 'Only try to match existing offers in the ledger, and only do so if the entire TakerPays quantity can be obtained.' },
          { key: 'isMarketOrder' as const, title: 'Immediate Or Cancel', desc: 'The offer never becomes a ledger object: it only tries to match existing offers in the ledger.' },
          { key: 'isHybrid' as const, title: 'Hybrid', desc: 'The offer is a hybrid order type that combines characteristics of both passive and aggressive orders.' },
     ] as const;

     selectFlag(key: 'isPassive' | 'isFillOrKill' | 'isMarketOrder' | 'isHybrid'): void {
          this.offerStoreService.setField('isPassive', false);
          this.offerStoreService.setField('isFillOrKill', false);
          this.offerStoreService.setField('isMarketOrder', false);
          this.offerStoreService.setField('isHybrid', false);

          this.offerStoreService.setField(key, true);

          if (key === 'isHybrid') {
               this.txUiService.wantsOptions.set(true);
          }
     }

     // Toggle Methods
     toggleTakerGetsCurrencyHelper() {
          this.showTakerGetsCurrencyHelper.set(!this.showTakerGetsCurrencyHelper());
     }

     toggleTakerGetsIssuerHelper() {
          this.showTakerGetsIssuerHelper.set(!this.showTakerGetsIssuerHelper());
     }

     toggleTakerGetsAmountHelper() {
          this.showTakerGetsAmountHelper.set(!this.showTakerGetsAmountHelper());
     }

     toggleTakerPaysCurrencyHelper() {
          this.showTakerPaysCurrencyHelper.set(!this.showTakerPaysCurrencyHelper());
     }

     toggleTakerPaysIssuerHelper() {
          this.showTakerPaysIssuerHelper.set(!this.showTakerPaysIssuerHelper());
     }

     toggleTakerPaysAmountHelper() {
          this.showTakerPaysAmountHelper.set(!this.showTakerPaysAmountHelper());
     }

     toggleBalance1Helper() {
          this.showBalance1Helper.set(!this.showBalance1Helper());
     }

     toggleBalance2Helper() {
          this.showBalance2Helper.set(!this.showBalance2Helper());
     }

     onPermissionedDomainSelected(item: SelectItem | null): void {
          this.permissionedDomainStoreService.setField('domainId', item?.id ?? '');
          this.offerStoreService.setField('domainId', item?.id ?? '');
     }

     toggleTakerGetsDomainIdHelper() {
          this.showTakerGetsDomainIdHelper.set(!this.showTakerGetsDomainIdHelper());
     }

     toggleTakerPaysDomainIdHelper() {
          this.showTakerPaysDomainIdHelper.set(!this.showTakerPaysDomainIdHelper());
     }
}

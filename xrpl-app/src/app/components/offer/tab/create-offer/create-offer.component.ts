import { Component, inject, output, ChangeDetectionStrategy, signal, input, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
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
import { ValidationErrorsComponent } from '../../../shared/validation-errors/validation-errors.component';
import { ThemeService } from '../../../../services/utils/theme/theme.service';

@Component({
     selector: 'app-create-offer',
     standalone: true,
     changeDetection: ChangeDetectionStrategy.OnPush,
     imports: [CommonModule, FormsModule, FieldHelperComponent, LucideAngularModule, SelectSearchDropdownComponent, NgIcon, ValidationErrorsComponent],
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
     readonly orderSwitchDisabled = input(false);
     readonly permissionedDomainItems = input<SelectItem[]>([]);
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
          this.offerStoreService.setField('weWantAmount', value);
          this.weWantAmountTouched.set(value.trim().length > 0);
          this.weWantAmountChange.emit();
     }

     onWeSpendAmountChange(value: string): void {
          this.offerStoreService.setField('weSpendAmount', value);
          this.weSpendAmountTouched.set(value.trim().length > 0);
          this.weSpendAmountChange.emit();
     }

     clearWeWantAmount(): void {
          this.onWeWantAmountChange('');
     }

     clearWeSpendAmount(): void {
          this.onWeSpendAmountChange('');
     }

     amountValidationErrors = () => {
          const errors: string[] = [];
          if (this.isWeWantAmountInvalid()) {
               errors.push('Amount – Taker Gets must be a positive number.');
          }
          if (this.isWeSpendAmountInvalid()) {
               errors.push('Amount – Taker Pays must be a positive number.');
          }
          return errors;
     };

     readonly offerFlagsConfig = [
          { key: 'isPassive' as const, title: 'Passive', desc: 'The offer does not consume offers that exactly match it, and instead becomes an Offer object in the ledger.' },
          { key: 'isFillOrKill' as const, title: 'Fill Or Kill', desc: 'Only try to match existing offers in the ledger, and only do so if the entire TakerPays quantity can be obtained.' },
          { key: 'isMarketOrder' as const, title: 'Immediate Or Cancel', desc: 'The offer never becomes a ledger object: it only tries to match existing offers in the ledger.' },
     ] as const;

     selectFlag(key: 'isPassive' | 'isFillOrKill' | 'isMarketOrder'): void {
          // Reset all flags
          this.offerStoreService.setField('isPassive', false);
          this.offerStoreService.setField('isFillOrKill', false);
          this.offerStoreService.setField('isMarketOrder', false);

          // Set the selected flag
          this.offerStoreService.setField(key, true);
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

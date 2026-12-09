import { ChangeDetectionStrategy, Component, computed, EventEmitter, inject, Input, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SelectSearchDropdownComponent, SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component'; // ← adjust path if needed
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineViewModelService } from '../../../../services/trustlines/trustline-view-model/trustline-view-model.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import * as xrpl from 'xrpl';
import { convertStringToHex } from 'xrpl';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { AppConstants } from '../../../../core/app.constants';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { ValidationErrorsComponent } from '../../../shared/validation-errors/validation-errors.component';

@Component({
     selector: 'app-trustline-issuers',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, NgIcon, LucideAngularModule, FocusBorderDirective, SelectSearchDropdownComponent, ValidationErrorsComponent],
     templateUrl: './trustline-issuers.component.html',
     styleUrl: './trustline-issuers.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrustlineIssuersComponent {
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly trustlineViewModelService = inject(TrustlineViewModelService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly currencyStoreService = inject(CurrencyStoreService);

     @Input() isIdle: boolean = false;

     @Output() currencySelected = new EventEmitter<SelectItem | null>();
     @Output() issuerSelected = new EventEmitter<SelectItem | null>();

     // Helper Items
     readonly newCurrencyCodeHelperItems = AppConstants.NEW_CURRENCY_CODE_HELPER_ITEMS;
     readonly newIssuerHelperItems = AppConstants.NEW_ISSUER_HELPER_ITEMS;
     readonly removeCurrencyHelperItems = AppConstants.REMOVE_CURRENCY_HELPER_ITEMS;
     readonly removeIssuerHelperItems = AppConstants.REMOVE_ISSUER_HELPER_ITEMS;

     // UI Signals
     showNewCurrencyCodeHelper = signal(false);
     showNewIssuerHelper = signal(false);
     showRemoveCurrencyHelper = signal(false);
     showRemoveIssuerHelper = signal(false);
     removeCurrencySearchQuery = signal('');
     removeIssuerSearchQuery = signal('');
     removeCurrencyInteracted = signal(false);
     removeIssuerInteracted = signal(false);
     isRemoveCurrencyValid = signal(true);
     isRemoveIssuerValid = signal(true);

     handleRemoveCurrencySearchQueryChange(query: string) {
          const trimmedQuery = query?.trim() ?? '';
          this.removeCurrencySearchQuery.set(trimmedQuery);
          this.removeCurrencyInteracted.set(trimmedQuery.length > 0);
     }

     handleRemoveIssuerSearchQueryChange(query: string) {
          const trimmedQuery = query?.trim() ?? '';
          this.removeIssuerSearchQuery.set(trimmedQuery);
          this.removeIssuerInteracted.set(trimmedQuery.length > 0);
     }

     onRemoveCurrencyValidationChange(isValid: boolean) {
          this.isRemoveCurrencyValid.set(isValid);
     }

     onRemoveIssuerValidationChange(isValid: boolean) {
          this.isRemoveIssuerValid.set(isValid);
     }

     handleRemoveCurrencyChange(item: SelectItem | null) {
          if (!item) {
               this.removeCurrencySearchQuery.set('');
               this.removeCurrencyInteracted.set(false);
          }
          this.currencySelected.emit(item);
     }

     handleRemoveIssuerChange(item: SelectItem | null) {
          if (!item) {
               this.removeIssuerSearchQuery.set('');
               this.removeIssuerInteracted.set(false);
          }
          this.issuerSelected.emit(item);
     }

     validationErrorMessages = computed(() => {
          const errors: string[] = [];
          if (this.removeCurrencyInteracted() && this.removeCurrencySearchQuery() && !this.isRemoveCurrencyValid()) {
               errors.push('No matching currency found.');
          }
          if (this.removeIssuerInteracted() && this.removeIssuerSearchQuery() && !this.isRemoveIssuerValid()) {
               errors.push('No matching issuer found.');
          }
          if (this.hasInvalidCurrencyCode()) errors.push('Invalid Currency Code');
          if (this.isInvalidAddress()) errors.push('Please enter a valid XRP address.');
          return errors;
     });

     hasValidCurrencyCode = computed(() => {
          const code = this.currencyStoreService.newCurrency()?.trim();
          if (!code) return false;

          // Reject raw XRP
          if (code.toUpperCase() === 'XRP') return false;

          // If user already entered a valid 3-char code, accept it
          if (/^[A-Za-z0-9?!@#$%^&*<>(){}[\]|]{3}$/.test(code)) {
               return true;
          }

          // Otherwise, assume it's a ticker like "APEX" and convert to hex
          try {
               const hexCode = convertStringToHex(code).padEnd(40, '0').toUpperCase();
               // Validate the converted hex is 40 chars and doesn't start with 00
               return /^[A-F0-9]{40}$/.test(hexCode) && !hexCode.startsWith('00');
          } catch {
               return false;
          }
     });

     // hasValidCurrencyCode = computed(() => {
     //      const code = this.currencyStoreService.newCurrency()?.trim();

     //      if (!code) return false;

     //      if (code.toUpperCase() === 'XRP') {
     //           return false;
     //      }

     //      const isStandardCode = /^[A-Za-z0-9]{3}$/.test(code);
     //      const isHexCode = /^[A-Fa-f0-9]{40}$/.test(code);

     //      return isStandardCode || isHexCode;
     // });

     hasInvalidCurrencyCode = computed(() => {
          const code = this.currencyStoreService.newCurrency()?.trim();

          if (!code) return false;

          return !this.hasValidCurrencyCode();
     });

     hasValidAddress = computed(() => {
          const addr = this.currencyStoreService.newIssuer()?.trim();
          if (!addr) return false;
          return xrpl.isValidAddress(addr);
     });

     isInvalidAddress = computed(() => {
          const addr = this.currencyStoreService.newIssuer()?.trim();
          if (!addr) return false;
          return !xrpl.isValidAddress(addr);
     });

     // Toggle Methods
     toggleNewCurrencyCodeHelper() {
          this.showNewCurrencyCodeHelper.set(!this.showNewCurrencyCodeHelper());
     }

     toggleNewIssuerHelper() {
          this.showNewIssuerHelper.set(!this.showNewIssuerHelper());
     }

     toggleRemoveCurrencyHelper() {
          this.showRemoveCurrencyHelper.set(!this.showRemoveCurrencyHelper());
     }

     toggleRemoveIssuerHelper() {
          this.showRemoveIssuerHelper.set(!this.showRemoveIssuerHelper());
     }
}

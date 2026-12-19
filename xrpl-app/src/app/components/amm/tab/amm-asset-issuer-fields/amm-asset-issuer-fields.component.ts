import { CommonModule } from '@angular/common';
import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { AmmStoreService } from '../../../../services/amm/amm-store/amm-store.service';
import { AmmTransactionViewModelService } from '../../../../services/amm/amm-transaction-view-model/amm-transaction-view-model.service';
import { AmmUtilsService } from '../../../../services/amm/amm-utils/amm-utils.service';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { PoolOptions } from '../../constants/amm.types';
import { LucideAngularModule } from 'lucide-angular';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { AppConstants } from '../../../../core/app.constants';
import * as xrpl from 'xrpl';

@Component({
     selector: 'amm-asset-issuer-fields',
     standalone: true,
     imports: [CommonModule, FieldHelperComponent, FormsModule, SelectSearchDropdownComponent, NgIcon, LucideAngularModule],
     templateUrl: './amm-asset-issuer-fields.component.html',
     styleUrl: './amm-asset-issuer-fields.component.css',
})
export class AmmAssetIssuerFieldsComponent {
     resetTrigger = input<number>(0);
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly ammStoreService = inject(AmmStoreService);
     public readonly ammTransactionViewModelService = inject(AmmTransactionViewModelService);
     public readonly ammUtilsService = inject(AmmUtilsService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly utilsService = inject(UtilsService);
     public readonly walletManagerService = inject(WalletManagerService);

     // Outputs to parent
     pool1CurrencySelected = output<SelectItem | null>();
     pool1IssuerSelected = output<SelectItem | null>();
     pool2CurrencySelected = output<SelectItem | null>();
     pool2IssuerSelected = output<SelectItem | null>();
     pool1CurrencyValid = output<boolean>();
     pool1IssuerValid = output<boolean>();
     pool2CurrencyValid = output<boolean>();
     poolInteractedChange = output<boolean>();
     depositOptionChange = output<keyof PoolOptions>();
     withdrawOptionChange = output<keyof PoolOptions>();
     destinationSearchQueryChange = output<string>();
     destinationValueChange = output<SelectItem | null>();

     // Helper Items
     readonly showAsset1HelperItems = AppConstants.AMM_ASSET1_HELPER_ITEMS;
     readonly showAsset2HelperItems = AppConstants.AMM_ASSET2_HELPER_ITEMS;
     readonly showIssuerAsset1HelperItems = AppConstants.AMM_ISSUER_ASSET1_HELPER_ITEMS;
     readonly showIssuerAsset2HelperItems = AppConstants.AMM_ISSUER_ASSET1_HELPER_ITEMS;

     // UI Signals
     showAsset1Helper = signal(false);
     showAsset2Helper = signal(false);
     showIssuerAsset1Helper = signal(false);

     poolInteracted = signal(false);
     isPool1CurrencyValid = signal(true);
     isPool1IssuerValid = signal(true);
     isPool2CurrencyValid = signal(true);
     private suppressResetEvents = false;

     onPool1CurrencySelected(item: SelectItem | null): void {
          this.poolInteracted.set(true);
          this.isPool1CurrencyValid.set(!!item);
          this.pool1CurrencyValid.emit(!!item);
          this.pool1CurrencySelected.emit(item);
     }

     onPool1CurrencySearchChange(query: string): void {
          if (this.suppressResetEvents) return;
          this.poolInteracted.set(true);
          this.poolInteractedChange.emit(true);
          const value = query?.trim() ?? '';
          const valid = !value || this.ammTransactionViewModelService.pool1CurrencyItems().some(item =>
               item.id === value ||
               item.display?.toLowerCase().includes(value.toLowerCase()) ||
               item.secondary?.toLowerCase().includes(value.toLowerCase())
          );
          this.isPool1CurrencyValid.set(valid);
          this.pool1CurrencyValid.emit(valid);
     }

     onPool1CurrencyValidationChange(isValid: boolean): void {
          if (isValid || this.poolInteracted()) {
               this.isPool1CurrencyValid.set(isValid);
          }
          this.pool1CurrencyValid.emit(isValid);
     }

     onPool1IssuerSelected(item: SelectItem | null): void {
          this.poolInteracted.set(true);
          this.isPool1IssuerValid.set(!!item);
          this.pool1IssuerValid.emit(!!item);
          this.pool1IssuerSelected.emit(item);
     }

     onPool1IssuerSearchChange(query: string): void {
          if (this.suppressResetEvents) return;
          this.poolInteracted.set(true);
          this.poolInteractedChange.emit(true);
          const value = query?.trim() ?? '';
          const valid = !value || xrpl.isValidAddress(value);
          this.isPool1IssuerValid.set(valid);
          this.pool1IssuerValid.emit(valid);
          if (!value || !valid) {
               this.ammStoreService.setField('weWantIssuer', '');
          }
     }

     onPool1IssuerValidationChange(isValid: boolean): void {
          if (isValid || this.poolInteracted()) {
               this.isPool1IssuerValid.set(isValid);
          }
          this.pool1IssuerValid.emit(isValid);
     }


     onPool2CurrencySelected(item: SelectItem | null): void {
          this.poolInteracted.set(true);
          this.isPool2CurrencyValid.set(!!item && item.id === 'XRP');
          this.pool2CurrencyValid.emit(!!item && item.id === 'XRP');
          this.pool2CurrencySelected.emit(item);
     }

     onPool2CurrencyValidationChange(isValid: boolean): void {
          if (isValid || this.poolInteracted()) {
               this.isPool2CurrencyValid.set(isValid);
          }
          this.pool2CurrencyValid.emit(isValid);
     }

     constructor() {
          effect(() => {
               const trigger = this.resetTrigger();
               if (trigger === 0) return;
               this.suppressResetEvents = true;
               this.poolInteracted.set(false);
               this.isPool1CurrencyValid.set(true);
               this.isPool1IssuerValid.set(true);
               this.isPool2CurrencyValid.set(true);
               queueMicrotask(() => {
                    this.suppressResetEvents = false;
               });
          });

          effect(() => {
               this.ammTransactionViewModelService.activeTab();
               this.poolInteracted.set(false);
               this.isPool1CurrencyValid.set(true);
               this.isPool1IssuerValid.set(true);
               this.isPool2CurrencyValid.set(true);
          });
     }

     showIssuerAsset2Helper = signal(false);

     private isValidPositiveAmount(value: string): boolean {
          const trimmed = value?.trim() ?? '';
          return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed) && Number(trimmed) > 0;
     }

     isInvalidAmount(value: string): boolean {
          const trimmed = value?.trim() ?? '';
          return trimmed.length > 0 && !this.isValidPositiveAmount(trimmed);
     }

     // Toggle Methods
     toggleAsset1Helper() {
          this.showAsset1Helper.set(!this.showAsset1Helper());
     }

     toggleAsset2Helper() {
          this.showAsset2Helper.set(!this.showAsset2Helper());
     }

     toggleIssuerAsset1Helper() {
          this.showIssuerAsset1Helper.set(!this.showIssuerAsset1Helper());
     }

     toggleIssuerAsset2Helper() {
          this.showIssuerAsset2Helper.set(!this.showIssuerAsset2Helper());
     }
}

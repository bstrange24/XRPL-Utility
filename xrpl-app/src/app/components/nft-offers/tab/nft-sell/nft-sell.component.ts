import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal } from '@angular/core';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { XrplDateService } from '../../../../core/xrpl-date.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { XrplExpirationInputComponent } from '../../../shared/xrpl-expiration-input/xrpl-expiration-input.component';
import { CreateNftStoreService } from '../../../../services/nft/nft-store/nft-store.service';
import { NftUtilService } from '../../../../services/nft/nft-util/nft-util.service';
import { CurrencyAmountFormComponent } from '../../../shared/currency-amount-form/currency-amount-form.component';
import { NftOffersTransactionViewModelService } from '../../../../services/nft/nft-offers-transaction-view-model/nft-offers-transaction-view-model.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { NftTransactionViewModelService } from '../../../../services/nft/nft-transaction-view-model/nft-transaction-view-model.service';
import { NftTransactionOrchestrator } from '../../../../services/nft/nft-orchestrator/nft-orchestrator.service';
import { LucideAngularModule } from 'lucide-angular';
import { AppConstants } from '../../../../core/app.constants';
import { NgIcon } from '@ng-icons/core';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { NftSellService } from '../../../../services/shared/validators/nft-offer/nft-sell/nft-sell.service';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { NftOfferValidatorService } from '../../../../services/shared/validators/nft-offer/nft-offer-validator/nft-offer-validator.service';
import { NftValidatorService } from '../../../../services/shared/validators/nft/nft-validator/nft-validator.service';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';

@Component({
     selector: 'app-nft-sell',
     standalone: true,
     imports: [CommonModule, FormsModule, LucideAngularModule, SelectSearchDropdownComponent, XrplExpirationInputComponent, MatSlideToggleModule, CurrencyAmountFormComponent, NgIcon, FocusBorderDirective, FieldHelperComponent, InputIconsComponent],
     templateUrl: './nft-sell.component.html',
     styleUrl: './nft-sell.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NftSellComponent {
     public readonly txUiService = inject(TransactionUiService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly nftOffersTransactionViewModelService = inject(NftOffersTransactionViewModelService);
     public readonly utilsService = inject(UtilsService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly xrplDateService = inject(XrplDateService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly nftUtilService = inject(NftUtilService);
     public readonly trustlineCurrency = inject(TrustlineCurrencyService);
     public readonly nftCreateTransactionViewModelService = inject(NftTransactionViewModelService);
     public readonly nftCreateStoreService = inject(CreateNftStoreService);
     public readonly nftTransactionOrchestrator = inject(NftTransactionOrchestrator);
     public readonly nftOfferValidatorService = inject(NftOfferValidatorService);
     public readonly nftSellService = inject(NftSellService);
     public readonly nftValidatorService = inject(NftValidatorService);

     constructor() {
          // Emit validation status changes
          effect(() => {
               const balanceError = this.getSellAmountBalanceError();
               this.canSellNftChange.emit(this.nftSellService.canSellNft() && !balanceError);
               const errors = this.nftOfferValidatorService.getAllValidationErrors();
               this.validationErrorsChange.emit(balanceError ? [...errors.filter(error => !error.startsWith('Insufficient balance.')), balanceError] : errors);
          });
     }

     getSellAmountBalanceError(): string {
          const amount = Number(this.nftCreateStoreService.amount());
          if (!Number.isFinite(amount) || amount <= 0) return '';

          const currency = (this.currencyStoreService.currency() || '').trim().toUpperCase();
          if (currency && currency !== 'XRP') return '';

          const wallet = this.walletManagerService.getSelectedWallet();
          const spendable = Number(wallet?.spendableXrp);
          const walletBalance = Number(wallet?.balance);
          const available = Number.isFinite(spendable) && spendable > 0
               ? spendable
               : Number.isFinite(walletBalance) && walletBalance > 0
                    ? walletBalance
                    : Number(this.currencyStoreService.balance()) || 0;

          if (amount <= available) return '';
          return `Insufficient balance. You have ${available.toFixed(6)} XRP available.`;
     }

     // Helper info items
     readonly nftIdHelperItems = AppConstants.NFT_ID_HELPER_ITEMS;
     readonly selectNftHelperItems = AppConstants.NFT_SELECT_HELPER_ITEMS;

     // Inputs
     readonly destinationItems = input.required<SelectItem[]>();
     readonly selectedDestinationItem = input<SelectItem | null>(null);
     readonly destinationSearchQuery = input<string | null>(null);

     // Outputs
     readonly canSellNftChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();
     readonly nftSelected = output<any>();
     readonly destinationChanged = output<SelectItem | null>();
     readonly optionsToggled = output<boolean>();
     readonly expirationToggled = output<boolean>();
     readonly destinationSearchQueryChange = output<string>();
     readonly destinationValueChange = output<SelectItem | null>();
     readonly currencySelected = output<SelectItem | null>();
     readonly issuerSelected = output<SelectItem | null>();

     // UI State
     showOfferIndexHelper = signal(false);
     showNftIdHelper = signal(false);
     isNftIdFocused = signal(false);
     showSelectNftHelper = signal(false);

     get nftId() {
          return this.nftCreateStoreService.nftId();
     }

     set nftId(value: string) {
          this.nftCreateStoreService.setField('nftId', value);
     }

     onFocus(event: FocusEvent): void {
          const input = event.target as HTMLInputElement;
          if (input.value) {
               const num = Number.parseFloat(input.value);
               if (!Number.isNaN(num)) input.value = num.toFixed(6);
          }
     }

     setNftExpirationDate = (value: string): void => {
          this.nftCreateStoreService.setField('expiration', value);
     };

     onNftSelected(item: SelectItem | null) {
          if (!item) {
               this.nftCreateStoreService.setField('nftId', '');
               this.nftCreateStoreService.setField('initialURI', '');
               this.nftSelected.emit(null);
               return;
          }
          const id = item?.id || '';
          this.nftCreateStoreService.setField('nftId', id);
          this.nftSelected.emit(item); // ← Forward to parent
     }

     // Clear methods
     clearNftId() {
          this.nftCreateStoreService.setField('nftId', '');
     }

     // Helper toggles
     toggleNftIdHelper() {
          this.showNftIdHelper.set(!this.showNftIdHelper());
     }

     toggleOfferIndexHelper() {
          this.showOfferIndexHelper.set(!this.showOfferIndexHelper());
     }

     // Focus handlers
     onNftIdFocus() {
          this.isNftIdFocused.set(true);
     }

     onNftIdBlur() {
          this.isNftIdFocused.set(false);
     }

     // Get formatted balance display
     getFormattedBalance(): string {
          const balance = this.currencyStoreService.balance();
          const currency = this.currencyStoreService.currency();
          return `${Number(balance).toFixed(6)} ${currency}`;
     }
}

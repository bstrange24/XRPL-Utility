import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { AmmStoreService } from '../../../../services/amm/amm-store/amm-store.service';
import { AmmTransactionViewModelService } from '../../../../services/amm/amm-transaction-view-model/amm-transaction-view-model.service';
import { AmmUtilsService } from '../../../../services/amm/amm-utils/amm-utils.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { PoolOptions } from '../../constants/amm.types';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { NgIcon } from '@ng-icons/core';
import { AmmAssetIssuerFieldsComponent } from '../amm-asset-issuer-fields/amm-asset-issuer-fields.component';
import { AmmBalanceFieldsComponent } from '../amm-balance-fields/amm-balance-fields.component';
import { AmmAmountFieldsComponent } from '../amm-amount-fields/amm-amount-fields.component';
import { DepositAmmComponent } from '../deposit-amm/deposit-amm.component';
import { WithdrawlAmmComponent } from '../withdrawl-amm/withdrawl-amm.component';
import { AppConstants } from '../../../../core/app.constants';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import * as xrpl from 'xrpl';
import { LucideAngularModule } from 'lucide-angular';

@Component({
     selector: 'app-amm-fields',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, SelectSearchDropdownComponent, NgIcon, LucideAngularModule, AmmAssetIssuerFieldsComponent, AmmBalanceFieldsComponent, AmmAmountFieldsComponent, DepositAmmComponent, WithdrawlAmmComponent],
     templateUrl: './amm-fields.component.html',
     styleUrl: './amm-fields.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AmmFieldsComponent {
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly ammStoreService = inject(AmmStoreService);
     public readonly ammTransactionViewModelService = inject(AmmTransactionViewModelService);
     public readonly ammUtilsService = inject(AmmUtilsService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly utilsService = inject(UtilsService);
     public readonly walletManagerService = inject(WalletManagerService);

     readonly amountHintMap: Record<string, { verb: string; preposition: string }> = {
          createAMM: { verb: 'seed', preposition: 'to create' },
          depositToAMM: { verb: 'deposit', preposition: 'into' },
          withdrawalFromAMM: { verb: 'withdraw', preposition: 'from' },
          clawbackFromAMM: { verb: 'claw back', preposition: 'from' },
          swapViaAMM: { verb: 'swap', preposition: 'through' },
          voteAMM: { verb: 'vote', preposition: 'on' },
          bidAMM: { verb: 'bid', preposition: 'on' },
     };

     // Inputs from parent (destination dropdown)
     tab = input.required<string>();
     resetTrigger = input<number>(0);
     destinationItems = input.required<any[]>();
     selectedDestinationItem = input.required<any>();
     destinationSearchQuery = input.required<string>();

     // Outputs to parent
     pool1CurrencySelected = output<SelectItem | null>();
     pool1IssuerSelected = output<SelectItem | null>();
     pool2CurrencySelected = output<SelectItem | null>();
     pool2IssuerSelected = output<SelectItem | null>();
     depositOptionChange = output<keyof PoolOptions>();
     withdrawOptionChange = output<keyof PoolOptions>();
     destinationSearchQueryChange = output<string>();
     destinationValueChange = output<SelectItem | null>();
     bidMinimumChange = output<string>();
     bidMaximumChange = output<string>();
     authorizedAccountsChange = output<string[]>();
     validationErrorsChange = output<string[]>();

     // Helper Items
     readonly showTradingFeeHelperItems = AppConstants.AMM_TRADING_FEE_HELPER_ITEMS;
     readonly showLpHolderAddressHelperItems = AppConstants.AMM_LP_HOLDER_ADDRESS_HELPER_ITEMS;
     readonly showSwapDestinationHelperItems = AppConstants.AMM_SWAP_DESTINATION_HELPER_ITEMS;
     readonly showClawbackAmountHelperItems = AppConstants.AMM_CLAWBACK_AMOUNT_HELPER_ITEMS;
     readonly showClawbackHolderHelperItems = AppConstants.AMM_CLAWBACK_HOLDER_HELPER_ITEMS;
     readonly showBidMinimumHelperItems = AppConstants.AMM_BID_MINIMUM_HELPER_ITEMS;
     readonly showBidMaximumHelperItems = AppConstants.AMM_BID_MAXIMUM_HELPER_ITEMS;
     readonly showAuthorizedAccountsHelperItems = AppConstants.AMM_AUTHORIZED_ACCOUNTS_HELPER_ITEMS;
     readonly showMaximumLowestBidHelperItems = AppConstants.AMM_MAXIMUM_LOWEST_BID_HELPER_ITEMS;
     readonly showLpTokenBalanceHelperItems = AppConstants.AMM_LP_TOKEN_BALANCE_HELPER_ITEMS;
     readonly showCurrentTimeIntervalHelperItems = AppConstants.AMM_CURRENT_TIME_INTERVAL_HELPER_ITEMS;
     readonly showAuctionSlotPriceHelperItems = AppConstants.AMM_AUCTION_SLOT_PRICE_HELPER_ITEMS;

     // UI Signals
     bidMinimumHelper = signal(false);
     bidMaximumHelper = signal(false);
     maximumLowestBidHelper = signal(false);
     authorizedAccountsHelper = signal(false);
     showTradingFeeHelper = signal(false);
     showLpTokenBalanceHelper = signal(false);
     showLpHolderAddressHelper = signal(false);
     showSwapDestinationHelper = signal(false);
     showClawbackAmountHelper = signal(false);
     showClawbackHolderHelper = signal(false);
     showAuctionSlotPriceHelper = signal(false);
     showCurrentAuctionSlotHelper = signal(false);
     showCurrentTimeIntervalHelper = signal(false);
     isDestinationValid = signal(false);
     poolInteracted = signal(false);
     isPool1CurrencyValid = signal(true);
     isPool1IssuerValid = signal(true);
     isPool2CurrencyValid = signal(true);
     bidMinimum = signal('');
     bidMaximum = signal('');
     authorizedAccounts = signal<string[]>([]);
     readonly maxAuthorizedAccounts = 4;

     private isValidPositiveAmount(value: string): boolean {
          const trimmed = value?.trim() ?? '';
          return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed) && Number(trimmed) > 0;
     }

     hasTooManyXrpDecimals(value: string): boolean {
          const trimmed = value?.trim() ?? '';
          const fraction = trimmed.includes('.') ? trimmed.split('.')[1] : '';
          return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed) && fraction.length > 6;
     }

     private sameAccount(a: string, b: string): boolean {
          const classic = (address: string): string => {
               if (/^[TX]/.test(address)) {
                    try {
                         return xrpl.xAddressToClassicAddress(address).classicAddress;
                    } catch {
                         return address;
                    }
               }
               return address;
          };
          return classic(a) === classic(b);
     }

     isInvalidPositiveAmount(value: string): boolean {
          const trimmed = value?.trim() ?? '';
          return trimmed.length > 0 && !this.isValidPositiveAmount(trimmed);
     }

     isInvalidTradingFee(value: string): boolean {
          const trimmed = value?.trim() ?? '';
          if (!trimmed) return false;
          return !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed) || Number(trimmed) < 0 || Number(trimmed) > 1;
     }

     ammValidationErrors = (): string[] => {
          const tab = this.tab();
          const store = this.ammStoreService;
          const errors: string[] = [];

          if (this.poolInteracted()) {
               if (!this.isPool1CurrencyValid()) errors.push('No matching currency code found.');
               if (!this.isPool1IssuerValid()) {
                    errors.push('Issuer address is invalid.');
               }
               if (!this.isPool2CurrencyValid()) errors.push('Asset 2 must be XRP.');
          }

          if (tab === 'createAMM' || tab === 'depositToAMM' || tab === 'withdrawalFromAMM' || tab === 'swapViaAMM') {
               if (this.isInvalidPositiveAmount(store.weWantAmount())) errors.push('Asset 1 / target amount must be a positive number.');
               if (this.isInvalidPositiveAmount(store.weSpendAmount())) errors.push('Asset 2 / spend amount must be a positive number.');
          }
          // XRP supports at most 6 decimal places. Asset 2 is always XRP, and a swap spends XRP.
          if (tab === 'createAMM' || tab === 'swapViaAMM' || (tab === 'depositToAMM' && store.ammAction() === 'deposit')) {
               if (this.hasTooManyXrpDecimals(store.weSpendAmount())) {
                    errors.push(tab === 'swapViaAMM' ? 'Maximum XRP to Spend cannot have more than 6 decimal places.' : 'Asset 2 Amount cannot have more than 6 decimal places because Asset 2 is XRP.');
               }
          }
          if (tab === 'depositToAMM' && store.ammAction() === 'deposit') {
               const options = this.ammUtilsService.depositOptions();
               const wantEntered = !!store.weWantAmount()?.trim();
               const spendEntered = !!store.weSpendAmount()?.trim();
               if (options.bothPools && (wantEntered || spendEntered)) {
                    if (!this.isValidPositiveAmount(store.weWantAmount())) errors.push('Both Assets deposit requires a positive Asset 1 Amount.');
                    if (!this.isValidPositiveAmount(store.weSpendAmount())) errors.push('Both Assets deposit requires a positive Asset 2 Amount.');
               } else if (options.firstPoolOnly && !this.isValidPositiveAmount(store.weWantAmount())) {
                    errors.push('Asset 1 Only deposit requires a positive Asset 1 Amount.');
               } else if (options.secondPoolOnly && !this.isValidPositiveAmount(store.weSpendAmount())) {
                    errors.push('Asset 2 Only deposit requires a positive Asset 2 Amount.');
               }
          }
          if (tab === 'createAMM' || tab === 'voteAMM') {
               if (this.isInvalidTradingFee(store.tradingFeeField())) errors.push('Trading Fee must be a number between 0 and 1.');
          }
          if (tab === 'bidAMM') {
               if (this.isInvalidPositiveAmount(store.bidMinimum())) errors.push('Bid Minimum must be a positive number.');
               if (this.isInvalidPositiveAmount(store.bidMaximum())) errors.push('Bid Maximum must be a positive number.');
               if (this.isValidPositiveAmount(store.bidMinimum()) && this.isValidPositiveAmount(store.bidMaximum()) && Number(store.bidMinimum()) > Number(store.bidMaximum())) {
                    errors.push('Bid Minimum cannot be greater than Bid Maximum.');
               }
               for (const account of store.authorizedAccounts()) {
                    if (account.trim() && !xrpl.isValidAddress(account.trim())) errors.push('Authorized Accounts must contain valid XRP addresses.');
               }
          }
          if (tab === 'clawbackFromAMM' || tab === 'withdrawalFromAMM' || (tab === 'depositToAMM' && store.ammAction() === 'withdraw')) {
               if (this.isInvalidPositiveAmount(store.withdrawlLpTokenFromPoolField())) {
                    errors.push(tab === 'clawbackFromAMM' ? 'Maximum Token Amount must be a positive number.' : 'LP Tokens to Withdraw must be a positive number.');
               }
          }
          const destinationQuery = this.destinationSearchQuery()?.trim() ?? '';
          if (tab === 'clawbackFromAMM' && destinationQuery) {
               if (!xrpl.isValidAddress(destinationQuery)) {
                    errors.push('Holder Address must be a valid XRP address.');
               }
          }
          if (tab === 'clawbackFromAMM') {
               const holder = this.selectedDestinationItem()?.id?.trim() || destinationQuery;
               const issuer = store.weWantIssuer()?.trim();
               if (holder && issuer && xrpl.isValidAddress(holder) && this.sameAccount(holder, issuer)) {
                    errors.push('Holder Address must be different from the token issuer.');
               }
          }
          if (tab === 'swapViaAMM' && destinationQuery) {
               if (!xrpl.isValidAddress(destinationQuery)) {
                    errors.push('Destination Account must be a valid XRP address.');
               }
          }
          return [...new Set(errors)];
     };

     constructor() {
          effect(() => {
               this.validationErrorsChange.emit(this.ammValidationErrors());
          });
          effect(() => {
               const trigger = this.resetTrigger();
               if (trigger === 0) return;
               this.poolInteracted.set(false);
               this.isPool1CurrencyValid.set(true);
               this.isPool1IssuerValid.set(true);
               this.isPool2CurrencyValid.set(true);
          });

          effect(() => {
               this.tab();
               this.poolInteracted.set(false);
               this.isPool1CurrencyValid.set(true);
               this.isPool1IssuerValid.set(true);
               this.isPool2CurrencyValid.set(true);
          });

          effect(() => {
               const accounts = this.ammStoreService.authorizedAccounts?.() ?? [];
               if (accounts.length === 0) {
                    if (this.authorizedAccounts().length === 0) {
                         this.authorizedAccounts.set(['']);
                    }
                    return;
               }
               this.authorizedAccounts.set(accounts.map((address: string) => address || '').slice(0, this.maxAuthorizedAccounts));
          });
     }

     // Toggle Methods
     onAuthorizedAccountChange(index: number, value: string): void {
          const accounts = [...this.authorizedAccounts()];
          accounts[index] = value.trim();
          const normalized = accounts.slice(0, this.maxAuthorizedAccounts);
          this.authorizedAccounts.set(normalized);
          const filledAccounts = normalized.filter(address => address.length > 0);
          this.ammStoreService.setField('authorizedAccounts', filledAccounts);
          this.authorizedAccountsChange.emit(filledAccounts);
     }

     addAuthorizedAccount(): void {
          if (this.authorizedAccounts().length >= this.maxAuthorizedAccounts) return;
          this.authorizedAccounts.update(accounts => [...accounts, '']);
          const accounts = this.authorizedAccounts();
          this.ammStoreService.setField('authorizedAccounts', accounts);
          this.authorizedAccountsChange.emit(accounts.filter(address => address.length > 0));
     }

     removeAuthorizedAccount(index: number): void {
          const accounts = this.authorizedAccounts().filter((_, accountIndex) => accountIndex !== index);
          this.authorizedAccounts.set(accounts);
          this.ammStoreService.setField('authorizedAccounts', accounts);
          this.authorizedAccountsChange.emit(accounts);
     }

     isAuthorizedAccountValid(address: string): boolean {
          return !address.trim() || xrpl.isValidAddress(address.trim());
     }

     toggleBidMinimumHelper() {
          this.bidMinimumHelper.set(!this.bidMinimumHelper());
     }

     toggleBidMaximumHelper() {
          this.bidMaximumHelper.set(!this.bidMaximumHelper());
     }

     toggleAuthorizedAccountsHelper() {
          this.authorizedAccountsHelper.set(!this.authorizedAccountsHelper());
     }

     toggleTradingFeeHelper() {
          this.showTradingFeeHelper.set(!this.showTradingFeeHelper());
     }

     toggleLpTokenBalanceHelper() {
          this.showLpTokenBalanceHelper.set(!this.showLpTokenBalanceHelper());
     }

     toggleLpHolderAddressHelper() {
          this.showLpHolderAddressHelper.set(!this.showLpHolderAddressHelper());
     }

     toggleSwapDestinationHelper() {
          this.showSwapDestinationHelper.set(!this.showSwapDestinationHelper());
     }

     toggleClawbackAmountHelper() {
          this.showClawbackAmountHelper.set(!this.showClawbackAmountHelper());
     }

     toggleMaximumLowestBidHelper() {
          this.maximumLowestBidHelper.set(!this.maximumLowestBidHelper());
     }

     toggleAuctionSlotPriceHelper() {
          this.showAuctionSlotPriceHelper.set(!this.showAuctionSlotPriceHelper());
     }

     toggleCurrentAuctionSlotHelper() {
          this.showCurrentAuctionSlotHelper.set(!this.showCurrentAuctionSlotHelper());
     }

     toggleCurrentTimeIntervalHelper() {
          this.showCurrentTimeIntervalHelper.set(!this.showCurrentTimeIntervalHelper());
     }

     toggleClawbackHolderHelper() {
          this.showClawbackHolderHelper.set(!this.showClawbackHolderHelper());
     }

     onDestinationValidationChange(isValid: boolean) {
          this.isDestinationValid.set(isValid);
     }

     onPool1CurrencySelected(item: SelectItem | null): void {
          this.poolInteracted.set(true);
          this.isPool1CurrencyValid.set(!!item);
          this.pool1CurrencySelected.emit(item);
     }

     onPool1CurrencyValidationChange(isValid: boolean): void {
          this.poolInteracted.set(true);
          this.isPool1CurrencyValid.set(isValid);
     }

     onPool1IssuerSelected(item: SelectItem | null): void {
          this.poolInteracted.set(true);
          this.isPool1IssuerValid.set(!!item);
          this.pool1IssuerSelected.emit(item);
     }

     onPool1IssuerValidationChange(isValid: boolean): void {
          this.poolInteracted.set(true);
          this.isPool1IssuerValid.set(isValid);
     }

     onPool2CurrencySelected(item: SelectItem | null): void {
          this.poolInteracted.set(true);
          this.isPool2CurrencyValid.set(!!item && item.id === 'XRP');
          this.pool2CurrencySelected.emit(item);
     }

     onPool2CurrencyValidationChange(isValid: boolean): void {
          if (isValid || this.poolInteracted()) {
               this.isPool2CurrencyValid.set(isValid);
          }
     }

     onPool2IssuerSelected(item: SelectItem | null): void {
          this.pool2IssuerSelected.emit(item);
     }
}

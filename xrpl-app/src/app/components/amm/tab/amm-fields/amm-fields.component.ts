import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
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

@Component({
     selector: 'app-amm-fields',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, SelectSearchDropdownComponent, NgIcon, AmmAssetIssuerFieldsComponent, AmmBalanceFieldsComponent, AmmAmountFieldsComponent, DepositAmmComponent, WithdrawlAmmComponent],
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
     bidMinimum = signal('');
     bidMaximum = signal('');
     authorizedAccounts = signal<string[]>([]);

     // Toggle Methods
     onAuthorizedAccountsChange(value: string) {
          const accounts = value.split(',').map((item: string) => item.trim());
          this.ammStoreService.setField('authorizedAccounts', accounts);
          this.authorizedAccountsChange.emit(this.authorizedAccounts());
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
}

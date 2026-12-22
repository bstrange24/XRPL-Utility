import { computed, inject, Injectable } from '@angular/core';
import { CreateNftStoreService } from '../../../../nft/nft-store/nft-store.service';
import { NftUtilService } from '../../../../nft/nft-util/nft-util.service';
import { CurrencyStoreService } from '../../../../currency/currency-store/currency-store.service';
import { RealTimeExpirationService } from '../../../real-time-date-expiration-check/real-time-expiration.service';
import { ExpirationValidatorService } from '../../expiration-validator/expiration-validator.service';
import { WalletManagerService } from '../../../../wallets/manager/wallet-manager.service';

@Injectable({
     providedIn: 'root',
})
export class NftOfferValidatorService {
     public readonly nftCreateStoreService = inject(CreateNftStoreService);
     public readonly nftUtilService = inject(NftUtilService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     private readonly realTimeService = inject(RealTimeExpirationService);
     private readonly expirationValidator = inject(ExpirationValidatorService);
     private readonly walletManagerService = inject(WalletManagerService);

     private getAvailableXrpBalance(): number {
          const storeBalance = Number(this.currencyStoreService.balance());
          if (Number.isFinite(storeBalance) && storeBalance > 0) return storeBalance;

          const wallet = this.walletManagerService.getSelectedWallet();
          const spendable = Number(wallet?.spendableXrp);
          if (Number.isFinite(spendable) && spendable > 0) return spendable;

          const walletBalance = Number(wallet?.balance);
          return Number.isFinite(walletBalance) && walletBalance > 0 ? walletBalance : 0;
     }

     private isXrpCurrency(): boolean {
          const currency = (this.currencyStoreService.currency() || '').trim().toUpperCase();
          return currency === '' || currency === 'XRP';
     }

     // NFT Offer Index Validation
     isNftOfferIndexValid = computed(() => {
          const offerIds = (this.nftCreateStoreService.nftOfferId() || '')
               .split(',')
               .map(id => id.trim())
               .filter(Boolean);
          if (offerIds.length === 0) return false;
          const hexRegex = /^[0-9A-Fa-f]{64}$/;
          return offerIds.every(id => hexRegex.test(id));
     });

     isNftOfferIndexInvalid = computed(() => {
          const offerId = this.nftCreateStoreService.nftOfferId();

          if (!offerId || offerId.trim().length === 0) {
               return false;
          }

          return !this.isNftOfferIndexValid();
     });

     getNftOfferIndexErrorMessage = computed(() => {
          const offerIds = (this.nftCreateStoreService.nftOfferId() || '')
               .split(',')
               .map(id => id.trim())
               .filter(Boolean);
          if (offerIds.length === 0) return '';

          const invalidLength = offerIds.find(id => id.length !== 64);
          if (invalidLength) {
               return `NFT Offer Index must be exactly 64 characters (current: ${invalidLength.length} characters).`;
          }

          if (!this.isNftOfferIndexValid()) {
               return 'NFT Offer Index must be a valid 64-character hexadecimal string (0-9, A-F).';
          }

          return '';
     });

     // NFT Token ID Validation
     isNftTokenIdValid = computed(() => {
          const ids = (this.nftCreateStoreService.nftId() || '')
               .split(',')
               .map(id => id.trim())
               .filter(Boolean);
          if (ids.length === 0) return false;
          const hexRegex = /^[0-9A-Fa-f]{64}$/;
          return ids.every(id => hexRegex.test(id));
     });

     isNftTokenIdInvalid = computed(() => {
          const nftId = this.nftCreateStoreService.nftId();

          if (!nftId || nftId.trim().length === 0) {
               return false;
          }

          return !this.isNftTokenIdValid();
     });

     getNftTokenIdErrorMessage = computed(() => {
          const ids = (this.nftCreateStoreService.nftId() || '')
               .split(',')
               .map(id => id.trim())
               .filter(Boolean);
          if (ids.length === 0) return '';

          const invalidLength = ids.find(id => id.length !== 64);
          if (invalidLength) {
               return `NFT Token ID must be exactly 64 characters (current: ${invalidLength.length} characters).`;
          }

          if (!this.isNftTokenIdValid()) {
               return 'NFT Token ID must be a valid 64-character hexadecimal string (0-9, A-F).';
          }

          return '';
     });

     // Amount Validation
     isAmountValid = computed(() => {
          const amount = this.nftCreateStoreService.amount();

          if (!amount || amount.trim().length === 0) {
               return false;
          }

          const numAmount = Number(amount);
          if (Number.isNaN(numAmount) || numAmount <= 0) {
               return false;
          }

          // Check balance for XRP or token
          if (this.isXrpCurrency() && numAmount > this.getAvailableXrpBalance()) return false;

          return true;
     });

     isAmountInvalid = computed(() => {
          const amount = this.nftCreateStoreService.amount();

          if (!amount || amount.trim().length === 0) {
               return '';
          }

          return !this.isAmountValid();
     });

     getAmountErrorMessage = computed(() => {
          const amount = this.nftCreateStoreService.amount();
          const balance = this.getAvailableXrpBalance();

          if (!amount || amount.trim().length === 0) {
               return '';
          }

          const numAmount = Number(amount);
          if (Number.isNaN(numAmount)) {
               return 'Amount must be a valid number.';
          }

          if (numAmount <= 0) {
               return 'Amount must be greater than 0';
          }

          if (this.isXrpCurrency() && numAmount > balance) {
               return `Insufficient balance. You have ${balance.toFixed(6)} XRP available.`;
          }

          return '';
     });

     isNftSellExpirationValid = computed(() => {
          const expiration = this.nftCreateStoreService.expiration();
          return this.expirationValidator.isValid(expiration);
     });

     hasInvalidNftSellExpiration = computed(() => {
          const sellEnabled = true;
          const expEnabled = this.nftCreateStoreService.enableExpirationDate();
          const expiration = this.nftCreateStoreService.expiration();

          if (!sellEnabled || !expEnabled || !expiration) return false;

          // Force real-time check
          const secondsRemaining = this.realTimeService.nftOfferSecondsRemaining?.() ?? 999;
          const isExpired = secondsRemaining <= 0;

          return isExpired;
     });

     getNftOfferExpirationErrorMessage = computed(() => {
          if (!this.hasInvalidNftSellExpiration()) return '';

          const timeRemaining = this.realTimeService.nftOfferTimeRemaining?.() || 'Expired';
          return timeRemaining === 'Expired' ? 'NFT Offer has expired. Please select a future date and time.' : `Expiration is invalid (${timeRemaining}).`;
     });

     // Currency Validation
     isCurrencyValid = computed(() => {
          const currency = this.currencyStoreService.currency();
          return !!currency && currency.trim().length > 0;
     });

     // Get all validation error messages
     getAllValidationErrors = computed(() => {
          const errors: string[] = [];

          const nftIdError = this.getNftTokenIdErrorMessage();
          if (nftIdError) errors.push(`${nftIdError}`);

          const amountError = this.getAmountErrorMessage();
          if (amountError) errors.push(`${amountError}`);

          const offerIndexError = this.getNftOfferIndexErrorMessage();
          if (offerIndexError) errors.push(`${offerIndexError}`);

          const hasInvalidExp = this.hasInvalidNftSellExpiration();
          const expError = this.getNftOfferExpirationErrorMessage();
          if (hasInvalidExp && expError) {
               errors.push(expError);
          }

          if (!this.isCurrencyValid()) {
               errors.push('Currency: Please select a currency.');
          }

          return errors;
     });

     clearField(field: 'taxon' | 'transferFee' | 'nftId' | 'nftOwnerAddress' | 'nfTokenMinterAddress') {
          this.nftCreateStoreService.setField(field, null as any);
     }
}

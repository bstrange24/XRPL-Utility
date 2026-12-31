import { computed, inject, Injectable, signal } from '@angular/core';
import { CreateNftStoreService } from '../../../../nft/nft-store/nft-store.service';
import { NftUtilService } from '../../../../nft/nft-util/nft-util.service';
import { UriValidatorService } from '../../uri-validator/uri-validator.service';
import * as xrpl from 'xrpl';
import { RealTimeExpirationService } from '../../../real-time-date-expiration-check/real-time-expiration.service';
import { ExpirationValidatorService } from '../../expiration-validator/expiration-validator.service';

@Injectable({
     providedIn: 'root',
})
export class NftValidatorService {
     public readonly nftCreateStoreService = inject(CreateNftStoreService);
     public readonly uriValidatorService = inject(UriValidatorService);
     public readonly nftUtilService = inject(NftUtilService);
     private readonly realTimeService = inject(RealTimeExpirationService);
     private readonly expirationValidator = inject(ExpirationValidatorService);

     private readonly dropdownDestinationIsValid = signal<boolean>(true);

     isTaxonValid = computed(() => {
          const count = this.nftCreateStoreService.taxon();

          if (count === null || count === undefined || count === '') {
               return false;
          }

          const num = Number(count);
          return Number.isInteger(num) && num >= 0 && num <= 4_294_967_295n;
     });

     isTaxonInvalid = computed(() => {
          const count = this.nftCreateStoreService.taxon();

          if (count === null || count === undefined) {
               return false;
          }

          const num = Number(count);
          return !Number.isInteger(num) || num < 0 || num > 4_294_967_295n;
     });

     getTaxonErrorMessage = computed(() => {
          const count = this.nftCreateStoreService.taxon();
          if (count === null || count === undefined) return '';

          const num = Number(count);
          if (!Number.isInteger(num)) return 'Taxon must be a whole number.';
          if (num < 0) return 'Taxon must be at least 0.';
          if (num > 4_294_967_295n) return 'Taxon cannot exceed 4,294,967,295.';
          return '';
     });

     // Transfer Fee Validation
     isTransferFeeValid = computed(() => {
          const fee = this.nftCreateStoreService.transferFee();

          // Transfer fee is optional
          if (fee === null || fee === undefined) {
               return true;
          }

          const num = Number(fee);
          return Number.isInteger(num) && num >= 0 && num <= 50000;
     });

     isTransferFeeInvalid = computed(() => {
          const fee = this.nftCreateStoreService.transferFee();

          if (fee === null || fee === undefined) {
               return false;
          }

          const num = Number(fee);
          return !Number.isInteger(num) || num < 0 || num > 50000;
     });

     getTransferFeeErrorMessage = computed(() => {
          const fee = this.nftCreateStoreService.transferFee();
          if (fee === null || fee === undefined) return '';

          const num = Number(fee);
          if (!Number.isInteger(num)) return 'Transfer Fee must be a whole number.';
          if (num < 0) return 'Transfer Fee cannot be negative.';
          if (num > 50000) return 'Transfer Fee cannot exceed 50,000 (50%).';
          return '';
     });

     isNftMinterInvalid = computed(() => {
          const address = this.nftCreateStoreService.nfTokenMinterAddress();
          // Empty = neutral
          if (!address) return false;
          return !!address && !xrpl.isValidAddress(address);
     });

     isNftMinterValid = computed(() => {
          const address = this.nftCreateStoreService.nfTokenMinterAddress();
          if (!address) return true; // Empty is valid (means no minter)
          return xrpl.isValidAddress(address);
     });

     getNftMinterErrorMessage = computed(() => {
          const address = this.nftCreateStoreService.nfTokenMinterAddress();
          if (address === null || address === undefined) return '';

          if (this.isNftMinterInvalid()) return 'Please enter a valid XRP address.';
          return '';
     });

     isNftOwnerInvalid = computed(() => {
          const address = this.nftCreateStoreService.nftOwnerAddress();
          return !!address && !xrpl.isValidAddress(address);
     });

     isNftOwnerValid = computed(() => {
          const address = this.nftCreateStoreService.nftOwnerAddress();
          if (!address) return true; // Empty is valid (means no minter)
          return xrpl.isValidAddress(address);
     });

     getNftOwnerErrorMessage = computed(() => {
          const address = this.nftCreateStoreService.nftOwnerAddress();
          if (address === null || address === undefined) return '';

          if (this.isNftOwnerInvalid()) return 'Please enter a valid XRP address.';
          return '';
     });

     getUriErrorMessage = computed(() => {
          // Report URI problems regardless of whether a minter address was entered.
          if (!this.uriValidatorService.hasNftCreateInvalidUri()) return '';
          const uri = this.nftCreateStoreService.initialURI()?.trim() ?? '';
          const bytes = new TextEncoder().encode(uri).length;
          if (bytes > 256) return 'URI cannot exceed 256 bytes.';
          return 'Please enter a valid URI.';
     });

     isNftTokenIdValid = computed(() => {
          const nftId = this.nftCreateStoreService.nftId();

          if (!nftId || nftId.trim().length === 0) {
               return false;
          }

          const hexRegex = /^[0-9A-Fa-f]{64}$/;
          const ids = nftId.split(',').map(id => id.trim()).filter(Boolean);
          return ids.length > 0 && ids.every(id => hexRegex.test(id));
     });

     isNftTokenIdInvalid = computed(() => {
          const nftId = this.nftCreateStoreService.nftId();

          if (!nftId || nftId.trim().length === 0) {
               return false;
          }

          return !this.isNftTokenIdValid();
     });

     getNftTokenIdErrorMessage = computed(() => {
          const nftId = this.nftCreateStoreService.nftId();

          if (!nftId || nftId.trim().length === 0) {
               return '';
          }

          const ids = nftId.split(',').map(id => id.trim()).filter(Boolean);
          const invalidId = ids.find(id => id.length !== 64);
          if (invalidId) {
               return `NFT Token ID must be exactly 64 characters (current: ${invalidId.length} characters).`;
          }

          if (!this.isNftTokenIdValid()) {
               return 'NFT Token ID must be a valid 64-character hexadecimal string (0-9, A-F).';
          }

          return '';
     });

     isNftSellAmountInvalid = computed(() => {
          if (!this.nftCreateStoreService.enableSellOnNftCreation()) return false;
          const amount = String(this.nftCreateStoreService.amount() ?? '').trim();
          return amount.length === 0 || Number(amount) <= 0 || Number.isNaN(Number(amount));
     });

     getNftSellAmountErrorMessage = computed(() => {
          return this.isNftSellAmountInvalid()
               ? 'Please enter an amount for the NFT sell offer.'
               : '';
     });

     isDestinationValid = computed(() => {
          const destination = this.nftCreateStoreService.destination()?.trim() || '';

          if (!destination) return false;

          const dropdownValid = this.dropdownDestinationIsValid();
          const xrplValid = xrpl.isValidAddress(destination);
          const notSelf = destination !== this.getCurrentAddress();

          return dropdownValid && xrplValid && notSelf;
     });

     isDestinationInvalid = computed(() => {
          const destination = this.nftCreateStoreService.destination();

          if (!destination || destination.trim().length === 0) {
               return false;
          }

          return !this.isDestinationValid();
     });

     getDestinationErrorMessage = computed(() => {
          const destination = this.nftCreateStoreService.nftIdSearchQuery()?.trim() || '';
          const sellOfferEnabled = this.nftCreateStoreService.enableSellOnNftCreation();

          if (!sellOfferEnabled) return '';

          // Only show error if user entered something invalid
          if (destination && !this.dropdownDestinationIsValid()) {
               return 'Please enter a valid XRP address.';
          }

          if (destination && !xrpl.isValidAddress(destination)) {
               return 'Please enter a valid XRP address.';
          }

          const currentAddress = this.getCurrentAddress();
          if (destination && currentAddress && destination === currentAddress) {
               return 'You cannot send to your own address.';
          }

          return ''; // Empty = valid (since it's optional)
     });

     private getCurrentAddress(): string {
          // This should be injected or passed from parent
          return '';
     }

     setDestinationValidation(isValid: boolean) {
          this.dropdownDestinationIsValid.set(isValid);
     }

     checkForTransferFeeAndTransferFlag = computed(() => {
          // A transfer fee above 0 requires the Transferable flag. A transferable NFT may have a fee of 0.
          const transferFee = this.nftCreateStoreService.transferFee();
          const hasTransferFee = !!transferFee && transferFee > 0;
          const isTransferable = this.nftUtilService.nftFlags().transferableNft;

          return hasTransferFee && !isTransferable;
     });

     isNftSellExpirationValid = computed(() => {
          const expiration = this.nftCreateStoreService.expiration();
          return this.expirationValidator.isValid(expiration);
     });

     hasInvalidNftSellExpiration = computed(() => {
          const sellEnabled = this.nftCreateStoreService.enableSellOnNftCreation();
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

     // Get all validation error messages
     getAllValidationErrors = computed(() => {
          const errors: string[] = [];

          const taxonError = this.getTaxonErrorMessage();
          if (taxonError) errors.push(`${taxonError}`);

          const nftMinterError = this.getNftMinterErrorMessage();
          if (nftMinterError) errors.push(`${nftMinterError}`);

          const nftOwnerError = this.getNftOwnerErrorMessage();
          if (nftOwnerError) errors.push(`${nftOwnerError}`);

          const transferFeeError = this.getTransferFeeErrorMessage();
          if (transferFeeError) errors.push(`${transferFeeError}`);

          const uriError = this.getUriErrorMessage();
          if (uriError) errors.push(`${uriError}`);

          const nftTokenIdError = this.getNftTokenIdErrorMessage();
          if (nftTokenIdError) errors.push(`${nftTokenIdError}`);

          const destError = this.getDestinationErrorMessage();
          if (destError) errors.push(destError);

          const sellAmountError = this.getNftSellAmountErrorMessage();
          if (sellAmountError) errors.push(sellAmountError);

          const sellEnabled = this.nftCreateStoreService.enableSellOnNftCreation();
          const hasInvalidExp = this.hasInvalidNftSellExpiration();
          const expError = this.getNftOfferExpirationErrorMessage();
          if (sellEnabled && hasInvalidExp && expError) {
               errors.push(expError);
          }

          const transferFee = this.nftCreateStoreService.transferFee();
          if (transferFee && transferFee > 0 && !this.nftUtilService.nftFlags().transferableNft) {
               errors.push('Transfer Fee requires "Transferable" to be enabled in the flags section.');
          }

          return errors;
     });

     clearField(field: 'taxon' | 'transferFee' | 'nftId' | 'nftOwnerAddress' | 'nfTokenMinterAddress') {
          this.nftCreateStoreService.setField(field, null as any);
     }
}

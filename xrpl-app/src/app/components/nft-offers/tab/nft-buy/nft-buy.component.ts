import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CreateNftStoreService } from '../../../../services/nft/nft-store/nft-store.service';
import { NftUtilService } from '../../../../services/nft/nft-util/nft-util.service';
import { LucideAngularModule } from 'lucide-angular';
import { AppConstants } from '../../../../core/app.constants';
import { NftOfferValidatorService } from '../../../../services/shared/validators/nft-offer/nft-offer-validator/nft-offer-validator.service';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { NgIcon } from '@ng-icons/core';
import { NftBuyService } from '../../../../services/shared/validators/nft-offer/nft-buy/nft-buy.service';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { XrplDateService } from '../../../../core/xrpl-date.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { TrustlineStoreService } from '../../../../services/trustlines/trustline-store/trustline-store.service';
import { FieldHelpComponent } from '../../../shared/field-help/field-help.component';
import * as xrpl from 'xrpl';

@Component({
     selector: 'app-nft-buy',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, FieldHelpComponent, LucideAngularModule, NgIcon, InputIconsComponent, SelectSearchDropdownComponent],
     templateUrl: './nft-buy.component.html',
     styleUrl: './nft-buy.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NftBuyComponent {
     public readonly nftCreateStoreService = inject(CreateNftStoreService);
     public readonly nftUtilService = inject(NftUtilService);
     public readonly nftOfferValidatorService = inject(NftOfferValidatorService);
     public readonly nftBuyService = inject(NftBuyService);
     private readonly txEnvironmentService = inject(TxEnvironmentService);
     private readonly walletManagerService = inject(WalletManagerService);
     private readonly xrplDateService = inject(XrplDateService);
     private readonly currencyStoreService = inject(CurrencyStoreService);
     private readonly trustlineStoreService = inject(TrustlineStoreService);

     constructor() {
          // Emit validation status changes
          effect(() => {
               const balanceError = this.getBuyAmountBalanceError();
               this.canBuyNftChange.emit(this.nftBuyService.canBuyOffer() && !balanceError);
               const errors = this.nftOfferValidatorService.getAllValidationErrors();
               this.validationErrorsChange.emit(balanceError ? [...errors.filter(error => !error.startsWith('Insufficient balance.')), balanceError] : errors);
          });
     }

     // Helper info items
     readonly nftIdHelperItems = AppConstants.NFT_ID_HELPER_ITEMS;
     readonly offerIndexHelperItems = AppConstants.NFT_OFFER_INDEX_HELPER_ITEMS;

     // Outputs
     readonly canBuyNftChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();

     // UI State
     showOfferIndexHelper = signal(false);
     showNftIdHelper = signal(false);
     isOfferIndexFocused = signal(false);
     isNftIdFocused = signal(false);
     showManualIds = signal(false);
     isOfferLookupLoading = signal(false);
     offerLookupError = signal('');
     readonly availableSellOffers = signal<any[]>([]);

     readonly sellOfferItems = computed<SelectItem[]>(() =>
          this.availableSellOffers().map((offer: any) => {
               const offerIndex = offer.nft_offer_index || offer.offer_index || offer.nftOfferIndex || offer.OfferIndex || '';
               const nftId = offer.nFTokenID || offer.NFTokenID || offer.nftId || this.nftCreateStoreService.nftId();
               const amount = this.formatOfferAmount(offer.amount ?? offer.Amount);
               const owner = offer.owner || offer.Owner || '';
               const expiration = typeof (offer.expiration ?? offer.Expiration) === 'number'
                    ? this.xrplDateService.rippleToEst(offer.expiration ?? offer.Expiration)
                    : '';
               return {
                    id: offerIndex,
                    display: amount,
                    secondary: `NFT ${this.shortId(nftId)} | Seller ${this.shortAddress(owner)}`,
                    title: 'NFT Sell Offer',
                    icon: 'layers',
                    badge: 'Sell',
                    badgeTone: 'blue',
                    detailFields: [
                         { label: 'NFT Token ID', value: nftId || 'Unknown' },
                         { label: 'Offer Index', value: offerIndex },
                         { label: 'Seller', value: owner || 'Unknown' },
                         ...(expiration ? [{ label: 'Expires', value: expiration }] : []),
                    ],
                    isCurrentAccount: false,
                    isCurrentCode: false,
                    isCurrentToken: false,
               };
          })
     );

     readonly selectedSellOffer = computed<any | null>(() => {
          const offerId = this.nftCreateStoreService.nftOfferId().trim();
          if (!offerId) return null;
          return this.availableSellOffers().find((offer: any) =>
               (offer.nft_offer_index || offer.offer_index || offer.nftOfferIndex || offer.OfferIndex || '') === offerId
          ) ?? null;
     });

     readonly selectedSellOfferItem = computed<SelectItem | null>(() => {
          const offerId = this.nftCreateStoreService.nftOfferId().trim();
          if (!offerId) return null;
          return this.sellOfferItems().find(item => item.id === offerId) ?? null;
     });

     get nftId() {
          return this.nftCreateStoreService.nftId();
     }

     set nftId(value: string) {
          this.nftCreateStoreService.setField('nftId', value);
     }

     get nftOfferId() {
          return this.nftCreateStoreService.nftOfferId();
     }

     set nftOfferId(value: string) {
          this.nftCreateStoreService.setField('nftOfferId', value);
     }

     // Clear methods
     clearOfferIndex() {
          this.nftCreateStoreService.setField('nftOfferId', '');
     }

     // Clear methods
     clearNftId() {
          this.nftCreateStoreService.setField('nftId', '');
          this.nftCreateStoreService.setField('nftOfferId', '');
          this.availableSellOffers.set([]);
          this.offerLookupError.set('');
     }

     toggleManualIds(): void {
          this.showManualIds.update(value => !value);
     }

     onNftIdChange(value: string): void {
          const nftId = value.trim();
          this.nftCreateStoreService.setField('nftId', nftId);
          this.nftCreateStoreService.setField('nftOfferId', '');
          this.availableSellOffers.set([]);
          this.offerLookupError.set('');
          if (/^[A-Fa-f0-9]{64}$/.test(nftId)) {
               void this.lookupSellOffers();
          }
     }

     async lookupSellOffers(): Promise<void> {
          const nftId = this.nftCreateStoreService.nftId().trim();
          if (!/^[A-Fa-f0-9]{64}$/.test(nftId)) {
               this.offerLookupError.set('Enter a valid 64-character NFT Token ID.');
               return;
          }

          const wallet = this.walletManagerService.getSelectedWallet();
          if (!wallet) {
               this.offerLookupError.set('Select a wallet first.');
               return;
          }

          this.isOfferLookupLoading.set(true);
          this.offerLookupError.set('');
          try {
               const env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: false,
                    includeAccountObject: false,
                    includeFee: false,
                    includeLedgerInfo: true,
                    includeServerInfo: false,
                    includeNftSellOffers: true,
               });
               const offers = env.nftSellOffersObject?.result?.offers;
               const sellOffers = Array.isArray(offers) ? offers : [];
               this.availableSellOffers.set(sellOffers);
               if (sellOffers.length === 0) {
                    this.offerLookupError.set('No active sell offers were found for this NFT.');
               } else if (sellOffers.length === 1) {
                    this.onSellOfferSelected(this.sellOfferItems()[0] ?? null);
               }
          } catch (error) {
               this.offerLookupError.set(error instanceof Error ? error.message : 'Unable to load NFT sell offers.');
               this.availableSellOffers.set([]);
          } finally {
               this.isOfferLookupLoading.set(false);
          }
     }

     onSellOfferSelected(item: SelectItem | null): void {
          if (!item) {
               this.nftCreateStoreService.setField('nftOfferId', '');
               return;
          }
          const offer = this.availableSellOffers().find((candidate: any) =>
               (candidate.nft_offer_index || candidate.offer_index || candidate.nftOfferIndex || candidate.OfferIndex || '') === item.id
          );
          const nftId = offer?.nftId || offer?.NFTokenID || offer?.nFTokenID || this.nftCreateStoreService.nftId();
          this.nftCreateStoreService.setField('nftOfferId', item.id);
          if (nftId) this.nftCreateStoreService.setField('nftId', nftId);
     }

     getBuyAmountBalanceError(): string {
          const offer = this.selectedSellOffer();
          if (!offer) return '';

          const amount = offer.amount ?? offer.Amount;

          if (typeof amount === 'string') {
               if (!/^\d+$/.test(amount)) return '';
               const required = Number(xrpl.dropsToXrp(amount));
               const wallet = this.walletManagerService.getSelectedWallet();
               const spendable = Number(wallet?.spendableXrp);
               const walletBalance = Number(wallet?.balance);
               const available = Number.isFinite(spendable) && spendable > 0
                    ? spendable
                    : Number.isFinite(walletBalance) && walletBalance > 0
                         ? walletBalance
                         : Number(this.currencyStoreService.balance()) || 0;

               if (required <= available) return '';
               return `Insufficient balance. You have ${available.toFixed(6)} XRP available.`;
          }

          if (amount && typeof amount === 'object') {
               const iou = amount as { value?: unknown; currency?: unknown; issuer?: unknown };
               const required = Number(iou.value);
               const currency = typeof iou.currency === 'string' ? iou.currency : '';
               const issuer = typeof iou.issuer === 'string' ? iou.issuer : '';
               if (!Number.isFinite(required) || required <= 0 || !currency || !issuer) return '';

               const trustline = this.trustlineStoreService.existingIOUs().find((line: any) =>
                    line.currency === currency && line.issuer === issuer
               );
               const available = trustline ? Number(trustline.balance) : 0;
               if (trustline && available >= required) return '';
               return `Insufficient balance. You have ${available.toFixed(6)} ${currency} available.`;
          }

          return '';
     }

     formatOfferAmount(amount: unknown): string {
          if (typeof amount === 'string') {
               return /^\d+$/.test(amount) ? `${xrpl.dropsToXrp(amount)} XRP` : amount;
          }
          if (amount && typeof amount === 'object') {
               const iou = amount as { value?: unknown; currency?: unknown; issuer?: unknown };
               const value = typeof iou.value === 'string' ? iou.value : '';
               const currency = typeof iou.currency === 'string' ? iou.currency : '';
               const issuer = typeof iou.issuer === 'string' ? iou.issuer : '';
               return `${value} ${currency}${issuer ? ` (${this.shortAddress(issuer)})` : ''}`.trim();
          }
          return 'Amount unavailable';
     }

     getSelectedOfferExpiration(): string {
          const offer = this.selectedSellOffer();
          if (!offer) return '';
          const expiration = offer.expiration ?? offer.Expiration;
          return typeof expiration === 'number' ? this.xrplDateService.rippleToEst(expiration) : '';
     }

     shortId(value: unknown): string {
          const id = typeof value === 'string' ? value : '';
          return id.length > 16 ? `${id.slice(0, 8)}...${id.slice(-8)}` : id || 'Unknown';
     }

     shortAddress(value: unknown): string {
          const address = typeof value === 'string' ? value : '';
          return address.length > 16 ? `${address.slice(0, 8)}...${address.slice(-6)}` : address || 'Unknown';
     }

     // Helper toggles
     toggleOfferIndexHelper() {
          this.showOfferIndexHelper.set(!this.showOfferIndexHelper());
     }

     toggleNftIdHelper() {
          this.showNftIdHelper.set(!this.showNftIdHelper());
     }

     // Focus handlers
     onOfferIndexFocus() {
          this.isOfferIndexFocused.set(true);
     }

     onOfferIndexBlur() {
          this.isOfferIndexFocused.set(false);
     }

     onNftIdFocus() {
          this.isNftIdFocused.set(true);
     }

     onNftIdBlur() {
          this.isNftIdFocused.set(false);
     }
}

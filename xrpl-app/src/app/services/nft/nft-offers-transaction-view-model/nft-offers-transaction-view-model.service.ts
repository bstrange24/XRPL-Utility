import { computed, inject, Injectable, signal } from '@angular/core';
import { CheckUtilService } from '../../checks/checks-util/check-util.service';
import { CurrencyStoreService } from '../../currency/currency-store/currency-store.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../trustlines/trustline-currency/trustline-currency.service';
import { TrustlineStoreService } from '../../trustlines/trustline-store/trustline-store.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { CreateNftStoreService } from '../nft-store/nft-store.service';
import { NftUtilService } from '../nft-util/nft-util.service';
import { NftOfferActionTypes } from '../../../components/nft-offers/constants/nft-offers.types';
import * as xrpl from 'xrpl';
import { XrplCacheService } from '../../xrpl-cache/xrpl-cache.service';
import { normalizeNftOffer } from '../../../models/nft-offer.model';

@Injectable({
     providedIn: 'root',
})
export class NftOffersTransactionViewModelService {
     public readonly xrplCacheService = inject(XrplCacheService);
     public readonly checkUtilService = inject(CheckUtilService);
     public readonly utilsService = inject(UtilsService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly trustlineStoreService = inject(TrustlineStoreService);
     public readonly nftCreateStoreService = inject(CreateNftStoreService);
     public readonly nftUtilService = inject(NftUtilService);
     readonly activeTab = signal<NftOfferActionTypes>('sellNft');

     currencyItems = this.trustlineCurrencyService.currencyItems;
     issuerItems = this.trustlineCurrencyService.issuerItems;
     currencyBalanceField = this.currencyStoreService.balance();

     selectedIssuerAddress = computed(() => this.currencyStoreService.issuer());
     selectedCurrencyItem = computed(() => this.currencyItems().find(i => i.id === this.currencyStoreService.currency()) ?? null);
     selectedIssuerItem = computed(() => this.issuerItems().find(i => i.id === this.currencyStoreService.issuer()) ?? null);

     infoData = computed(() => {
          const wallet = this.walletManagerService.getSelectedWallet();
          if (!wallet?.address) return null;

          const walletName = wallet.name || wallet.address.slice(0, 10) + '...';

          let offers: any[] = [];
          switch (this.activeTab()) {
               case 'buyNft':
                    offers = this.nftCreateStoreService.existingBuyOffers();
                    break;
               case 'sellNft':
               case 'cancelNftOffer':
                    offers = this.nftCreateStoreService.existingSellOffers();
                    break;
          }

          const count = offers.length;

          const links = ''; // = count > 0 ? `<a href="${baseUrl}account/${address}/nft-offers" target="_blank" rel="noopener noreferrer" class="xrpl-win-link">View Offers</a>` : '';

          const offersToShow = true
               ? offers.map(o => {
                      const normalized = normalizeNftOffer(o);
                      return {
                           index: normalized.offerIndex,
                           nftId: normalized.nftId,
                           amount: typeof normalized.amount === 'string' && normalized.amount !== '' ? xrpl.dropsToXrp(normalized.amount) + ' XRP' : normalized.amount,
                           counterparty: normalized.counterparty,
                           isSell: normalized.isSell,
                           expiration: normalized.expiration,
                           isExpired: normalized.isExpired,
                      };
                 })
               : [];

          return {
               walletName,
               activeTab: this.activeTab(),
               offerCount: count,
               offersToShow,
               links,
          };
     });

     // Offer Dropdown Items
     offerItems = computed(() => this.buildOfferItems(this.nftCreateStoreService.existingSellOffers().map((o: any) => ({ ...o, offerKind: 'sell' }))));

     /** Cancel can remove both sell offers and buy offers created by this wallet. */
     cancelOfferItems = computed(() =>
          this.buildOfferItems([
               ...this.nftCreateStoreService.existingSellOffers().map((o: any) => ({ ...o, offerKind: 'sell' })),
               ...this.nftCreateStoreService.existingBuyOffers().map((o: any) => ({ ...o, offerKind: 'buy' })),
          ])
     );

     private buildOfferItems(offers: any[]) {
          return offers.map(o => {
               let display = '';
               let badge = '';

               // Check if Amount is an object (IOU token) or string (XRP)
               if (typeof o.Amount === 'object' && o.Amount !== null) {
                    // Handle IOU token
                    display = `${o.offerKind === 'buy' ? 'Buy' : 'Sell'} · ${o.Amount.value} ${o.Amount.currency} offer (issuer: ${o.Amount.issuer.slice(0, 6)}...${o.Amount.issuer.slice(-4)})`;
                    badge = `${o.Amount.value} ${o.Amount.currency}`;
               } else {
                    // Handle XRP
                    display = `${o.offerKind === 'buy' ? 'Buy' : 'Sell'} · ${xrpl.dropsToXrp(o.Amount)} XRP offer`;
                    badge = `${xrpl.dropsToXrp(o.Amount)} XRP`;
               }
               const badgeTone: 'blue' = 'blue';

               return {
                    id: o.OfferIndex,
                    display: display,
                    secondary: o.NFTokenID.slice(0, 12) + '...' + o.NFTokenID.slice(-10),
                    title: 'NFT Offer',
                    icon: 'layers',
                    badge,
                    badgeTone,
                    detailFields: [
                         { label: 'NFT Offer ID', value: o.OfferIndex },
                         { label: 'NFT ID', value: o.NFTokenID },
                    ],
                    isCurrentAccount: false,
                    isCurrentCode: false,
                    isCurrentToken: false,
                    // Optional: Add raw amount data for debugging or additional logic
                    rawAmount: o.Amount,
                    isIOU: typeof o.Amount === 'object' && o.Amount !== null,
               };
          });
     }
}

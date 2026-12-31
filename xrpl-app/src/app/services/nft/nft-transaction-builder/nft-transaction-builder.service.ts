import { inject, Injectable } from '@angular/core';
import * as xrpl from 'xrpl';
import { AppConstants } from '../../../core/app.constants';
import { PrepareTxEnvironmentResult } from '../../transaction-environment/tx-environment.service';
import { TrustlineUtilService } from '../../trustlines/trustline-utils/trustline-util.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { NftUtilService } from '../nft-util/nft-util.service';

@Injectable({ providedIn: 'root' })
export class NftTransactionBuilderService {
     public readonly utilsService = inject(UtilsService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly nftUtilService = inject(NftUtilService);

     buildCreateNftTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, nft: any, currency: any) {
          const tx: xrpl.NFTokenMint = {
               TransactionType: 'NFTokenMint',
               Account: wallet.classicAddress,
               NFTokenTaxon: Number.parseInt(nft.taxon, 10),
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          if (nft.enableSellOnNftCreation && nft.amount) {
               const flags = this.nftUtilService.decodeNftFlags(nft.nftFlags);
               tx.Amount = flags.includes('tfOnlyXRP')
                    ? xrpl.xrpToDrops(nft.amount)
                    : this.xrplTransactionService.buildSendMaxAmount(currency.currencyCode, currency.currencyIssuer || nft.nfTokenMinterAddress || wallet.classicAddress, nft.amount, false).sendMax;
          }

          if (nft.nftFlags) tx.Flags = nft.nftFlags;
          if (nft.initialURI) tx.URI = xrpl.convertStringToHex(nft.initialURI);
          if (nft.transferFee) this.utilsService.setTransferFee(tx, nft.transferFee);
          if (nft.nfTokenMinterAddress) tx.Issuer = nft.nfTokenMinterAddress;
          if (nft.enableSellOnNftCreation && nft.destination) tx.Destination = nft.destination;
          if (nft.enableSellOnNftCreation && nft.expiration) {
               const rippleTime = this.utilsService.toRippleTime(nft.expiration);
               if (rippleTime <= env.ledgerInfo.currentRippleTime) throw new Error('NFT expiration time must be in the future');
               this.utilsService.setExpiration(tx, Number(rippleTime));
          }

          return tx;
     }

     buildBurnNftTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, nft: any) {
          return {
               TransactionType: 'NFTokenBurn',
               Account: wallet.classicAddress,
               NFTokenID: nft.nftId,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          } satisfies xrpl.NFTokenBurn;
     }

     buildUpdateNftMetaDataTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, nft: any) {
          const tx: xrpl.NFTokenModify = {
               TransactionType: 'NFTokenModify',
               Account: wallet.classicAddress,
               NFTokenID: nft.nftId,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };
          // If Owner equals the sender, the field should be omitted.
          if (nft.nftOwnerAddress && nft.nftOwnerAddress !== wallet.classicAddress) tx.Owner = nft.nftOwnerAddress;
          if (nft.initialURI) tx.URI = xrpl.convertStringToHex(nft.initialURI);
          return tx;
     }

     buildBuyNftDataTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, nft: any) {
          return {
               TransactionType: 'NFTokenAcceptOffer',
               Account: wallet.classicAddress,
               NFTokenSellOffer: nft.nftOfferId,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          } satisfies xrpl.NFTokenAcceptOffer;
     }

     buildSellNftDataTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, nft: any, currency: any) {
          const sendMax = currency.currency === 'XRP'
               ? this.xrplTransactionService.buildSendMaxAmount('XRP', '', nft.amount, false).sendMax
               : this.xrplTransactionService.buildSendMaxAmount(currency.currencyCode, currency.currencyIssuer || '', nft.amount, false).sendMax;

          const tx: xrpl.NFTokenCreateOffer = {
               TransactionType: 'NFTokenCreateOffer',
               Account: wallet.classicAddress,
               NFTokenID: nft.nftId,
               Amount: sendMax,
               Fee: env.fee,
               Flags: 1,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };
          if (nft.destination) tx.Destination = nft.destination;
          if (nft.expiration) {
               const rippleTime = this.utilsService.toRippleTime(nft.expiration);
               if (rippleTime <= env.ledgerInfo.currentRippleTime) throw new Error('NFT expiration time must be in the future');
               this.utilsService.setExpiration(tx, Number(rippleTime));
          }
          return tx;
     }

     buildCancelNftOfferDataTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, nft: any) {
          return {
               TransactionType: 'NFTokenCancelOffer',
               Account: wallet.classicAddress,
               NFTokenOffers: [nft.nftOfferId],
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          } satisfies xrpl.NFTokenCancelOffer;
     }
}

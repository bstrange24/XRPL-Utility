import { inject, Injectable } from '@angular/core';
import { AppConstants } from '../../../core/app.constants';
import { UtilsService } from '../util-service/utils.service';

@Injectable({
     providedIn: 'root',
})
export class SufficentAccountBalanceService {
     private readonly utilsService = inject(UtilsService);

     async checkXrpBalance(env: any, tx: any, amount: string) {
          if (this.utilsService.isInsufficientXrpBalance1(env.serverInfo, env.accountInfo, amount, env.wallet.classicAddress, tx, env.fee)) {
               return { success: false, error: AppConstants.INSUFFICIENT_XRP_BALANCE };
          }
          return { success: true, error: '' };
     }

     async checkTokenBalance(env: any, tx: any) {
          if (this.utilsService.isInsufficientIouTrustlineBalance(env.accountLines ? env.accountLines : env.trustlines, tx, env.destination)) {
               return { success: false, error: AppConstants.INSUFFICIENT_IOU_BALANCE };
          }
          return { success: true, error: '' };
     }

     async checkIouTrustlineExists(env: any, tx: any, currencyCode?: string, currencyIssuer?: string) {
          let currency = currencyCode?.trim() ?? '';
          let issuer = currencyIssuer?.trim() ?? '';

          if (!currency || !issuer) {
               const amountField = tx?.SendMax ?? tx?.Amount;
               if (!amountField || typeof amountField === 'string') {
                    return { success: true, error: '' };
               }
               currency = typeof amountField.currency === 'string' ? amountField.currency : '';
               issuer = typeof amountField.issuer === 'string' ? amountField.issuer : '';
          }

          if (!currency || !issuer) {
               return { success: true, error: '' };
          }

          const accountLines = env?.accountLines ?? env?.trustlines;
          const lines = accountLines?.result?.lines;
          if (!Array.isArray(lines)) {
               return { success: true, error: '' };
          }

           const normalizedIssuer = issuer.trim();
           const hasTrustline = lines.some((line: any) => {
                const lineCurrency = typeof line.currency === 'string' ? line.currency : '';
                const lineIssuer = typeof line.account === 'string'
                     ? line.account
                     : typeof line.issuer === 'string'
                          ? line.issuer
                          : '';
                return this.currencyCodesMatch(currency, lineCurrency) && lineIssuer === normalizedIssuer;
           });

          return hasTrustline
               ? { success: true, error: '' }
               : { success: false, error: AppConstants.INSUFFICIENT_IOU_BALANCE };
      }

      private currencyCodesMatch(left: string, right: string): boolean {
           const leftRaw = left.trim();
           const rightRaw = right.trim();
           if (!leftRaw || !rightRaw) return false;
           if (leftRaw === rightRaw) return true;

           const leftNormalized = this.utilsService.normalizeCurrencyCode(leftRaw);
           const rightNormalized = this.utilsService.normalizeCurrencyCode(rightRaw);
           return leftNormalized === rightRaw ||
                rightNormalized === leftRaw ||
                leftNormalized === rightNormalized;
      }
}

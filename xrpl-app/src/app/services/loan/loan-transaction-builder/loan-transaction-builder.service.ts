import { inject, Injectable } from '@angular/core';
import { AppConstants } from '../../../core/app.constants';
import { PrepareTxEnvironmentResult } from '../../transaction-environment/tx-environment.service';
import * as xrpl from 'xrpl';
import { LoanSet } from '../../../components/loan/constants/loan.types';
import { LoanStoreService } from '../loan-store/loan-store.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { MptUtilService } from '../../mpt/mpt-util/mpt-util.service';

@Injectable({
     providedIn: 'root',
})
export class LoanTransactionBuilderService {
     public readonly utilsService = inject(UtilsService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly loanStoreService = inject(LoanStoreService);
     private readonly mptUtilService = inject(MptUtilService);

     /**
      * Build LoanSet transaction with cosigning support
      */
     async buildLoanSetTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, loanState: any, hasCounterparty: boolean = false): Promise<xrpl.Transaction> {
          // Build flags
          let flags = 0;
          if (loanState.tfLoanOverpayment) {
               flags |= 0x00010000; // tfLoanOverpayment
          }

          const baseFee = parseInt(env.fee || '12');
          // Calculate fee - need at least 2x base fee for cosigned transactions
          // For cosigned transactions, fee needs to be higher
          // The fee should be: baseFee * (number_of_signatures + 1)
          // For a LoanSet with counterparty, we have 2 signatures
          const feeMultiplier = hasCounterparty ? 5 : 1;
          const fee = baseFee * feeMultiplier;

          // Build the base transaction
          const tx: LoanSet = {
               TransactionType: 'LoanSet',
               Account: wallet.address, // This must be the Vault Owner
               LoanBrokerID: loanState.loanBrokerId || '',
               PrincipalRequested: this.formatAmount(loanState.principalRequested || '0'),
               Flags: flags,
               Fee: fee.toString(),
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          // Add counterparty if specified
          if (loanState.counterparty && loanState.counterparty.trim().length > 0) {
               tx.Counterparty = loanState.counterparty; // This is the Borrower
          }

          // Optional fields - all amounts must be in drops
          if (loanState.data) {
               tx.Data = xrpl.convertStringToHex(loanState.data);
          }

          if (loanState.loanOriginationFee) {
               tx.LoanOriginationFee = this.formatLoanAssetAmount(loanState.loanOriginationFee, loanState.assetScale);
          }

          if (loanState.loanServiceFee) {
               tx.LoanServiceFee = this.formatLoanAssetAmount(loanState.loanServiceFee, loanState.assetScale);
          }

          if (loanState.latePaymentFee) {
               tx.LatePaymentFee = this.formatLoanAssetAmount(loanState.latePaymentFee, loanState.assetScale);
          }

          if (loanState.closePaymentFee) {
               tx.ClosePaymentFee = this.formatLoanAssetAmount(loanState.closePaymentFee, loanState.assetScale);
          }

          if (loanState.overpaymentFee !== null && loanState.overpaymentFee !== undefined) {
               tx.OverpaymentFee = loanState.overpaymentFee;
          }

          if (loanState.interestRate !== null && loanState.interestRate !== undefined) {
               tx.InterestRate = loanState.interestRate;
          }

          if (loanState.lateInterestRate !== null && loanState.lateInterestRate !== undefined) {
               tx.LateInterestRate = loanState.lateInterestRate;
          }

          if (loanState.closeInterestRate !== null && loanState.closeInterestRate !== undefined) {
               tx.CloseInterestRate = loanState.closeInterestRate;
          }

          if (loanState.overpaymentInterestRate !== null && loanState.overpaymentInterestRate !== undefined) {
               tx.OverpaymentInterestRate = loanState.overpaymentInterestRate;
          }

          if (loanState.paymentTotal !== null && loanState.paymentTotal !== undefined) {
               tx.PaymentTotal = loanState.paymentTotal;
          }

          if (loanState.paymentInterval !== null && loanState.paymentInterval !== undefined) {
               tx.PaymentInterval = loanState.paymentInterval;
          }

          if (loanState.gracePeriod !== null && loanState.gracePeriod !== undefined) {
               tx.GracePeriod = loanState.gracePeriod;
          }

          return tx as xrpl.Transaction;
     }

     /**
      * Format amount as drops for XRP
      */
     private formatAmount(amount: string): string {
          if (!amount || amount === '0') return '0';

          try {
               // Remove any commas, spaces, and trim
               const cleanAmount = amount.toString().trim().replace(/,/g, '').replace(/\s/g, '');

               // If it's already a number, return it as-is (it's already in drops)
               // The UI should be collecting values in drops
               const numAmount = parseFloat(cleanAmount);
               if (isNaN(numAmount) || numAmount < 0) {
                    return '0';
               }
               // For XRP, we want to keep the value as-is (it's already in drops)
               // Do NOT convert to drops again
               return cleanAmount;
          } catch (error) {
               console.warn('Failed to format amount:', amount, error);
               return amount;
          }
     }

     private formatLoanAssetAmount(amount: string, assetScale: number | null | undefined): string {
          const cleanAmount = this.formatAmount(amount);
          if (cleanAmount === '0' || assetScale === null || assetScale === undefined) {
               return cleanAmount;
          }
          try {
               return this.mptUtilService.convertToBaseUnits(cleanAmount, assetScale);
          } catch {
               return cleanAmount;
          }
     }

     /**
      * Build LoanManage transaction
      */
     buildLoanManageTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, loanState: any): xrpl.Transaction {
          let flags = 0;
          if (loanState.tfLoanDefault) {
               flags |= 0x00010000; // tfLoanDefault
          }
          if (loanState.tfLoanImpair) {
               flags |= 0x00020000; // tfLoanImpair
          }
          if (loanState.tfLoanUnimpair) {
               flags |= 0x00040000; // tfLoanUnimpair
          }

          return {
               TransactionType: 'LoanManage',
               Account: wallet.address,
               LoanID: loanState.selectedLoanId || '',
               Flags: flags,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          } as xrpl.Transaction;
     }

     /**
      * Build LoanPay transaction
      */
     buildLoanPayTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, loanState: any, vault: any, loanBroker: any, amount?: string, _assetType: string = 'XRP'): xrpl.Transaction {
          let flags = 0;
          if (loanState.tfLoanOverpayment) {
               flags |= 0x00010000;
          }
          if (loanState.tfLoanFullPayment) {
               const loan = loanState.existingLoans?.find((item: any) =>
                    [item.id, item.index, item.LoanID].some(id => id && String(id) === String(loanState.selectedLoanId))
               );
               if (!loan || Number(loan.PaymentRemaining ?? 0) > 1) {
                    flags |= 0x00020000;
               }
          }
          if (loanState.tfLoanLatePayment) {
               flags |= 0x00040000;
          }

          const amountValue = this.buildPaymentAmount(loanState, vault, loanBroker, amount);

          return {
               TransactionType: 'LoanPay',
               Account: wallet.address,
               LoanID: loanState.selectedLoanId || '',
               Amount: amountValue,
               Flags: flags,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          } as xrpl.Transaction;
     }

     private buildPaymentAmount(loanState: any, vaultState: any, loanBrokerState: any, amount?: string): any {
          const paymentAmount = amount ?? loanState.paymentAmount;
          if (!paymentAmount || !Number.isFinite(Number(paymentAmount)) || Number(paymentAmount) <= 0) {
               throw new Error('Payment amount is required');
          }

          const brokerId = loanState.loanBrokerId || loanBrokerState?.selectedBrokerId;
          const broker = loanBrokerState?.existingBrokers?.find((item: any) => [item.id, item.index, item.LoanBrokerID].some(id => id && String(id) === String(brokerId)));
          if (!broker?.VaultID) {
               throw new Error('The selected loan broker could not be matched to a vault');
          }

          const selectedVault = vaultState?.existingVaults?.find((item: any) => [item.index, item.id].some(id => id && String(id) === String(broker.VaultID)));
          const asset = selectedVault?.Asset || selectedVault?.SendMax;
          if (!asset) {
               throw new Error('The loan vault asset could not be determined');
          }

          if (asset === 'XRP' || asset?.currency === 'XRP') {
               return xrpl.xrpToDrops(paymentAmount);
          } else if (asset?.mpt_issuance_id) {
               if (loanState.assetScale === null || loanState.assetScale === undefined) {
                    throw new Error('Unable to determine the MPT asset scale for this loan.');
               }
               return {
                    mpt_issuance_id: asset.mpt_issuance_id,
                    value: this.mptUtilService.convertToBaseUnits(paymentAmount, loanState.assetScale),
               };
          } else if (asset?.currency && asset?.issuer) {
               const selectedLoan = loanState.existingLoans?.find((item: any) =>
                    [item.id, item.index, item.LoanID].some(id => id && String(id) === String(loanState.selectedLoanId))
               );
               const loanScale = Number(selectedLoan?.LoanScale);
               const decimalPlaces = Number.isInteger(loanScale) && loanScale < 0
                    ? Math.min(15, Math.abs(loanScale))
                    : 15;
               return {
                    currency: this.utilsService.encodeIfNeeded(asset.currency),
                    value: this.roundIssuedCurrencyUp(paymentAmount, decimalPlaces),
                    issuer: asset.issuer,
               };
          }

          throw new Error('Unsupported asset type for loan payment');
     }

     private normalizeIssuedCurrencyAmount(raw: string): string {
          const match = raw.trim().match(/^(\d+)(?:\.(\d*))?$/);
          if (!match) throw new Error('Invalid issued currency payment amount');

         const wholeDigits = BigInt(match[1]).toString();
         const fraction = match[2] ?? '';
         const digits = `${wholeDigits}${fraction}`;
         const firstSignificant = digits.search(/[1-9]/);
         if (firstSignificant < 0) return '0';

         const keepEnd = firstSignificant + 16;
         let coefficient = digits.slice(firstSignificant, keepEnd);
         if (!coefficient) return '0';

         if (digits.length > keepEnd) {
              let rounded = BigInt(coefficient);
              if (digits[keepEnd] >= '5') rounded += 1n;
              coefficient = rounded.toString();
         }

         const decimalPosition = wholeDigits.length - firstSignificant;
         if (decimalPosition <= 0) {
              const zeros = '0'.repeat(-decimalPosition);
              return `0.${zeros}${coefficient}`.replace(/(?:\.?)0+$/, '') || '0';
         }
         if (decimalPosition >= coefficient.length) {
              const zeros = '0'.repeat(decimalPosition - coefficient.length);
              return `${coefficient}${zeros}`;
         }

         const normalized = `${coefficient.slice(0, decimalPosition)}.${coefficient.slice(decimalPosition)}`.replace(/(?:\.?)0+$/, '');
         return normalized || '0';
     }

     private roundIssuedCurrencyUp(raw: string, decimalPlaces: number): string {
         const match = raw.trim().match(/^(\d+)(?:\.(\d*))?$/);
         if (!match) throw new Error('Invalid issued currency payment amount');

         const whole = BigInt(match[1]);
         const fraction = match[2] ?? '';
         const places = Math.max(0, Math.min(15, decimalPlaces));
         const kept = fraction.slice(0, places).padEnd(places, '0');
         let roundedFraction = BigInt(kept || '0');
         if (fraction.slice(places).search(/[^0]/) >= 0) {
              roundedFraction += 1n;
              if (roundedFraction >= 10n ** BigInt(places) && places > 0) {
                   return (whole + 1n).toString();
              }
         }

         if (places === 0) return whole.toString();
         const trimmedFraction = roundedFraction.toString().padStart(places, '0').replace(/0+$/, '');
         return trimmedFraction ? `${whole}.${trimmedFraction}` : whole.toString();
     }

     /**
      * Build LoanDelete transaction
      */
     buildLoanDeleteTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, loanState: any): xrpl.Transaction {
          return {
               TransactionType: 'LoanDelete',
               Account: wallet.address,
               LoanID: loanState.selectedLoanId || '',
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          } as xrpl.Transaction;
     }
}

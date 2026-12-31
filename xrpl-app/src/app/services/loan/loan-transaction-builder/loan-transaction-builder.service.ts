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
          if (!hasCounterparty) throw new Error('LoanSet requires two-party signing; use the counterparty signing workflow.');
          if (!loanState.loanBrokerId || !/^[A-Fa-f0-9]{64}$/.test(loanState.loanBrokerId)) throw new Error('Valid LoanBrokerID required.');
          if (!loanState.counterparty || !xrpl.isValidClassicAddress(loanState.counterparty)) throw new Error('Valid borrower counterparty required.');
          this.assertPositiveAmount(loanState.principalRequested, 'PrincipalRequested');
          // PaymentTotal and PaymentInterval are optional on LoanSet; the ledger applies defaults when omitted.
          if (loanState.paymentTotal !== undefined && loanState.paymentTotal !== null && loanState.paymentTotal !== '') this.assertUInt(loanState.paymentTotal, 1, 4294967295, 'PaymentTotal');
          if (loanState.paymentInterval !== undefined && loanState.paymentInterval !== null && loanState.paymentInterval !== '') this.assertUInt(loanState.paymentInterval, 60, 4294967295, 'PaymentInterval');
          if (loanState.gracePeriod !== undefined && loanState.gracePeriod !== null && loanState.gracePeriod !== '') {
               this.assertUInt(loanState.gracePeriod, 60, 4294967295, 'GracePeriod');
               const interval = loanState.paymentInterval !== undefined && loanState.paymentInterval !== null && loanState.paymentInterval !== '' ? Number(loanState.paymentInterval) : 60;
               if (Number(loanState.gracePeriod) > interval) throw new Error('GracePeriod must not exceed PaymentInterval.');
          }
          for (const name of ['overpaymentFee', 'interestRate', 'lateInterestRate', 'closeInterestRate', 'overpaymentInterestRate']) {
               if (loanState[name] !== undefined && loanState[name] !== null) this.assertUInt(loanState[name], 0, 100000, name);
          }
          if (Number(loanState.overpaymentFee ?? 0) + Number(loanState.overpaymentInterestRate ?? 0) >= 100000) throw new Error('Overpayment fee plus interest rate must be below 100000.');
          const flags = loanState.tfLoanOverpayment ? 0x00010000 : 0; // LoanSet: enables overpayments on this loan.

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
               Account: wallet.address, // Loan Broker owner or borrower as initiator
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

          for (const field of ['loanOriginationFee', 'loanServiceFee', 'latePaymentFee', 'closePaymentFee']) {
               if (loanState[field] !== undefined && loanState[field] !== '') this.assertNonnegativeAmount(loanState[field], field);
          }

          // Optional fields - all amounts must be in drops
          if (loanState.data) {
               tx.Data = xrpl.convertStringToHex(loanState.data);
               if (tx.Data.length > 512) throw new Error('Loan metadata exceeds 256 bytes.');
          }

          if (loanState.loanOriginationFee) {
               tx.LoanOriginationFee = this.formatLoanAssetAmount(loanState.loanOriginationFee, loanState.assetScale, loanState.assetType);
          }

          if (loanState.loanServiceFee) {
               tx.LoanServiceFee = this.formatLoanAssetAmount(loanState.loanServiceFee, loanState.assetScale, loanState.assetType);
          }

          if (loanState.latePaymentFee) {
               tx.LatePaymentFee = this.formatLoanAssetAmount(loanState.latePaymentFee, loanState.assetScale, loanState.assetType);
          }

          if (loanState.closePaymentFee) {
               tx.ClosePaymentFee = this.formatLoanAssetAmount(loanState.closePaymentFee, loanState.assetScale, loanState.assetType);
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

          for (const field of ['loanOriginationFee', 'loanServiceFee', 'latePaymentFee', 'closePaymentFee']) {
               if (loanState[field] !== undefined && loanState[field] !== '') this.assertNonnegativeAmount(loanState[field], field);
          }
          return tx as xrpl.Transaction;
     }

     /**
      * Format amount as drops for XRP
      */
     private formatAmount(amount: string): string {
          const value = String(amount ?? '').trim().replace(/,/g, '');
          if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value)) throw new Error('Invalid loan amount. Enter a nonnegative decimal value.');
          return value;
     }

     private formatLoanAssetAmount(amount: string, assetScale: number | null | undefined, assetType?: string): string {
          const cleanAmount = this.formatAmount(amount);
          // XRP loan amounts are stored in drops. The form accepts XRP, the same as Principal Requested.
          if ((assetScale === null || assetScale === undefined) && assetType === 'XRP') {
               try {
                    return xrpl.xrpToDrops(cleanAmount);
               } catch {
                    throw new Error(`Invalid XRP fee amount: ${cleanAmount}. Use up to 6 decimal places.`);
               }
          }
          if (assetScale === null || assetScale === undefined) return cleanAmount;
          if (!Number.isInteger(assetScale) || assetScale < 0 || assetScale > 19) throw new Error('Invalid MPT AssetScale.');
          return this.mptUtilService.convertToBaseUnits(cleanAmount, assetScale);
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

          if ([loanState.tfLoanDefault, loanState.tfLoanImpair, loanState.tfLoanUnimpair].filter(Boolean).length !== 1) throw new Error('Select exactly one loan management operation.');
          this.assertHash(loanState.selectedLoanId, 'LoanID');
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

          if ([loanState.tfLoanOverpayment, loanState.tfLoanFullPayment, loanState.tfLoanLatePayment].filter(Boolean).length > 1) throw new Error('Loan payment flags are mutually exclusive.');
          this.assertHash(loanState.selectedLoanId, 'LoanID');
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
          if (!paymentAmount || !/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(String(paymentAmount)) || !Number.isFinite(Number(paymentAmount)) || Number(paymentAmount) <= 0) {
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

     private assertHash(value: any, name: string): void {
          if (!/^[A-Fa-f0-9]{64}$/.test(String(value ?? '')) || /^0+$/.test(String(value))) throw new Error(`${name} must be a nonzero 64-character hexadecimal ID.`);
     }
     private assertUInt(value: any, min: number, max: number, name: string): void {
          if (value === undefined || value === null || !Number.isInteger(Number(value)) || Number(value) < min || Number(value) > max) throw new Error(`${name} must be an integer from ${min} to ${max}.`);
     }
     private assertPositiveAmount(value: any, name: string): void {
          if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(String(value ?? '')) || Number(value) <= 0 || !Number.isFinite(Number(value))) throw new Error(`${name} must be positive.`);
     }
     private assertNonnegativeAmount(value: any, name: string): void {
          if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(String(value ?? '')) || !Number.isFinite(Number(value))) throw new Error(`${name} must be nonnegative.`);
     }

     /**
      * Build LoanDelete transaction
      */
     buildLoanDeleteTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, loanState: any): xrpl.Transaction {
          this.assertHash(loanState.selectedLoanId, 'LoanID');
          return {
               TransactionType: 'LoanDelete',
               Account: wallet.address,
               LoanID: loanState.selectedLoanId || '',
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          } as xrpl.Transaction;
     }
}

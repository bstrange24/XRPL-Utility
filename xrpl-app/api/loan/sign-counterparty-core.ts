import * as xrpl from 'xrpl';

export function signLoanCounterparty(blob: string, seed: string): string {
     const borrower = xrpl.Wallet.fromSeed(seed);
     const transaction = xrpl.decode(blob) as xrpl.Transaction & { Counterparty?: string };

     if (transaction.TransactionType !== 'LoanSet') {
          throw new Error('The signing request is not a LoanSet transaction.');
     }
     if (transaction.Counterparty !== borrower.address) {
          throw new Error('Counterparty address mismatch.');
     }

     const signed = xrpl.signLoanSetByCounterparty(borrower, blob);
     if (!signed?.tx_blob) {
          throw new Error('Counterparty signing did not return a transaction blob.');
     }

     return signed.tx_blob;
}

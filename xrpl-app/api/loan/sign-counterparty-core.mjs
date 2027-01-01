import * as xrpl from 'xrpl';

/**
 * @param {string} blob
 * @param {string} seed
 * @returns {string}
 */
export function signLoanCounterparty(blob, seed) {
     const borrower = xrpl.Wallet.fromSeed(seed);
     const transaction = /** @type {any} */ (xrpl.decode(blob));

     if (transaction['TransactionType'] !== 'LoanSet') {
          throw new Error('The signing request is not a LoanSet transaction.');
     }
     if (transaction['Counterparty'] !== borrower.address) {
          throw new Error('Counterparty address mismatch.');
     }

     const signed = xrpl.signLoanSetByCounterparty(borrower, blob);
     if (!signed?.tx_blob) {
          throw new Error('Counterparty signing did not return a transaction blob.');
     }

     return signed.tx_blob;
}

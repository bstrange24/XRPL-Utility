// Run locally in the borrower's trusted environment with the project's xrpl package.
// Example: LOAN_BORROWER_SEED=... node tools/sign-loan-counterparty.mjs BROKER_SIGNED_BLOB
// Never send the seed to the broker or paste it into the web app.
import * as xrpl from 'xrpl';
const blob = process.argv[2];
const seed = process.env.LOAN_BORROWER_SEED;
if (!blob || !/^[A-Fa-f0-9]+$/.test(blob) || !seed) {
     console.error('Usage: LOAN_BORROWER_SEED=... node tools/sign-loan-counterparty.mjs BROKER_SIGNED_HEX');
     process.exitCode = 2;
} else {
     try {
          const borrower = xrpl.Wallet.fromSeed(seed);
          const tx = xrpl.decode(blob);
          if (tx.TransactionType !== 'LoanSet' || tx.Counterparty !== borrower.address) throw new Error('Counterparty address mismatch.');
          console.error('Review LoanBrokerID, PrincipalRequested, all rates, fees, and payment schedule before proceeding.');
          const signed = xrpl.signLoanSetByCounterparty(borrower, blob);
          console.log(signed.tx_blob);
     } catch (error) {
          console.error(error instanceof Error ? error.message : String(error));
          process.exitCode = 1;
     }
}

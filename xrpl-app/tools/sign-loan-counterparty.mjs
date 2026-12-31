// Run locally in the borrower's trusted environment with the project's xrpl package.
// Example: LOAN_BORROWER_SEED=... node tools/sign-loan-counterparty.mjs BROKER_SIGNED_BLOB
// Never send the seed to the broker or paste it into the web app.

// node tools/sign-loan-counterparty.mjs 120050220001000024000E8CCD201B000E8F392037000000F020380000003C203C0000000520400000000120410000000120420000000120430000000120440000000150251980BE1887BBC6DCA5A8AE13F075E3182E7AA3BB274795F3AA888A6669B7224F684000000000000032732102F5F8BF6F58D868C28CB7F230A88CE47C64625D793AFF53738EF4E94F551FDA32744730450221009E74C2EA347F6215B98260B412F17602021D6FF3576238850FA5709D47BFB2A80220579A298C36FAA5F5FAB9B5938D88EB1600F35E0ED4CDEFAF9C7EFD1B012A9FB28114A1A75BC2FB74DDAB76C1F00B8C2AFA169E03C7AE801A14A8B706F71D2B439EE437B905116EBA6C4C16EB1A990DE0B6B3A7640000FFFFFFEE9A0DE0B6B3A7640000FFFFFFEE9B0DE0B6B3A7640000FFFFFFEE9C0DE0B6B3A7640000FFFFFFEE9E4563918244F40000FFFFFFF5 sasZ7khW24UcyGbivjuFwUYK1ZX4S

import * as xrpl from 'xrpl';

const blob = process.argv[2];
const seed = process.argv[3];

if (!blob || !seed) {
     console.error('Usage: node tools/sign-loan-counterparty.mjs BROKER_SIGNED_HEX BORROWER_SEED');
     process.exitCode = 2;
} else {
     try {
          const borrower = xrpl.Wallet.fromSeed(seed);

          let tx;
          try {
               tx = xrpl.decode(blob);
               console.log('decode success');
               console.log(tx.CounterpartySignature);
          } catch (e) {
               console.error('decode failed:', e.message);
          }

          if (!tx || tx.TransactionType !== 'LoanSet' || tx.Counterparty !== borrower.address) {
               throw new Error('Counterparty address mismatch.');
          }

          const signed = xrpl.signLoanSetByCounterparty(borrower, blob);
          console.log(signed.tx_blob);
     } catch (error) {
          console.error(error instanceof Error ? error.message : String(error));
          process.exitCode = 1;
     }
}

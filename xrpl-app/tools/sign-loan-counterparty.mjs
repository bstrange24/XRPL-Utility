// Run locally in the borrower's trusted environment with the project's xrpl package.
// Example: LOAN_BORROWER_SEED=... node tools/sign-loan-counterparty.mjs BROKER_SIGNED_BLOB
// Never send the seed to the broker or paste it into the web app.

// node tools/sign-loan-counterparty.mjs 120050220001000024000E8CD1201B000E93F12037000000F020380000003C203C000000052040000000012041000000012042000000012043000000012044000000015025417B9180B04BDAF5BDED92DFD3E1B092A87F6AD6630A16278B6EB5A524E451B8684000000000000032732102101AC2411DA35C5282682C1E0781A85561D7ACDC003C33D826A6222D8FBE176374473045022100E51EDBD3D26A9DC3BADC33AF7D332EF88103C71A1D775FD28DD1CD3B05633AB1022054ED57EB08EA7533D71651F65FDD64BAFCD9D37B00EE1A3AA37659F20275C85F8114A8B706F71D2B439EE437B905116EBA6C4C16EB1A801A14D78A4123ABF86DC4A782B412B12F08EE68BDE078990DE0B6B3A7640000FFFFFFF49A0DE0B6B3A7640000FFFFFFF49B0DE0B6B3A7640000FFFFFFF49C0DE0B6B3A7640000FFFFFFF49E4563918244F40000FFFFFFF6 ss9hfCNVGwiVbTyTNb23ZVT23zGiN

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

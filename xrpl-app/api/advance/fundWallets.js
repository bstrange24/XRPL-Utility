#!/usr/bin/env node
// fundWallets.js
// Usage:
// node fundWallets.js -network wss://s.devnet.rippletest.net:51233 -numberOfWallets 10 -recWallets rDx5Ge4yofrsrzyJCfnwcSeyHzNkwB8phu,rhEgM2rvUpZ1JsWCXF6dRp51Pa7fzKEzCz,rLW5nDLMvy3XjdpA6zxg5yUAD7DUinjv8U  -concurrency 8
// node fundWallets.js -network wss://s.altnet.rippletest.net:51233 -numberOfWallets 5 -recWallets rAddr1,rAddr2,rAddr3  -concurrency 8

import * as xrpl from 'xrpl';

// ─────────────────────────────────────────────────────────────
// Hard-coded additional recipient addresses (edit this list)
// ─────────────────────────────────────────────────────────────
const HARDCODED_RECIPIENTS = [
     '',
     '',
     '',
     // add as many as you want
];

function parseArgs(argv) {
     const args = {};
     for (let i = 2; i < argv.length; i += 2) {
          const key = argv[i].replace(/^--?/, '');
          args[key] = argv[i + 1];
     }
     return args;
}

// Simple concurrency limiter (no extra dependencies)
async function mapWithConcurrency(items, concurrency, mapper) {
     const results = new Array(items.length);
     let index = 0;

     async function worker() {
          while (index < items.length) {
               const current = index++;
               try {
                    results[current] = await mapper(items[current], current);
               } catch (err) {
                    results[current] = { error: err };
               }
          }
     }

     const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
     await Promise.all(workers);
     return results;
}

async function main() {
     const args = parseArgs(process.argv);
     const network = args.network;
     const count = parseInt(args.numberOfWallets, 10);
     const recWalletsRaw = args.recWallets || args.recWallet;
     const concurrency = parseInt(args.concurrency, 10) || 5;

     if (!network || !count) {
          console.error('Usage: fundWallets.js -network <ws_url> -numberOfWallets <n> [-recWallets <rAddress1,rAddress2,...>] [-concurrency <n>]');
          process.exit(1);
     }

     // Addresses from the command line
     const cliWallets = (recWalletsRaw || '')
          .split(',')
          .map(a => a.trim())
          .filter(Boolean);

     // Merge CLI addresses + hardcoded addresses, remove duplicates, preserve order
     const hardcodedWallets = HARDCODED_RECIPIENTS.map(a => a.trim()).filter(Boolean);
     const allRecipients = [...new Set([...cliWallets, ...hardcodedWallets].map(a => a.trim()).filter(Boolean))];

     if (allRecipients.length === 0) {
          console.error('No recipient addresses provided (neither via -recWallets nor hardcoded)');
          process.exit(1);
     }

     const client = new xrpl.Client(network);
     await client.connect();
     console.log(`Connected to ${network}`);
     console.log(`CLI recipients:     ${cliWallets.length}`);
     console.log(`Hardcoded recipients: ${hardcodedWallets.length}`);
     console.log(`Total unique recipients: ${allRecipients.length}`);
     console.log(`Jobs: ${allRecipients.length} × ${count} = ${allRecipients.length * count}  (concurrency: ${concurrency})\n`);

     const AMOUNT_DROPS = '98990000'; // 98.99 XRP

     // Build flat job list
     const jobs = [];
     for (const recWallet of allRecipients) {
          for (let i = 0; i < count; i++) {
               jobs.push({ recWallet, seq: i + 1 });
          }
     }

     let completed = 0;
     const total = jobs.length;

     await mapWithConcurrency(jobs, concurrency, async ({ recWallet, seq }) => {
          const label = `[${seq}/${count} → ${recWallet}]`;

          try {
               const { wallet, balance } = await client.fundWallet();
               console.log(`${label} Funded ${wallet.address} (balance: ${balance} XRP)`);

               const prepared = await client.autofill({
                    TransactionType: 'Payment',
                    Account: wallet.classicAddress,
                    Destination: recWallet,
                    Amount: AMOUNT_DROPS,
               });

               const signed = wallet.sign(prepared);
               const result = await client.submitAndWait(signed.tx_blob);

               completed++;
               console.log(`${label} Sent → ${result.result.meta.TransactionResult}  (${completed}/${total} done)`);
          } catch (err) {
               completed++;
               console.error(`${label} Failed: ${err.message || err}  (${completed}/${total} done)`);
          }
     });

     await client.disconnect();
     console.log('\nDone.');
}

main().catch(e => {
     console.error(e);
     process.exit(1);
});

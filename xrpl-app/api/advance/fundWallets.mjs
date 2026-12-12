import * as xrpl from 'xrpl';

const HARDCODED_RECIPIENTS = [];

// Your concurrency helper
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

export default async function handler(req, res) {
     // 1. Check Method
     if (req.method !== 'POST') {
          return res.status(405).json({ error: 'Method not allowed' });
     }

     try {
          // 2. Read from req.body instead of process.argv
          const { network, numberOfWallets, recWallets, concurrency = 5 } = req.body;
          const count = parseInt(numberOfWallets, 10);

          if (!network || !count) {
               return res.status(400).json({ error: 'network and numberOfWallets are required' });
          }

          const cliWallets = (recWallets || '')
               .split(',')
               .map(a => a.trim())
               .filter(Boolean);
          const hardcodedWallets = HARDCODED_RECIPIENTS.map(a => a.trim()).filter(Boolean);
          const allRecipients = [...new Set([...cliWallets, ...hardcodedWallets].map(a => a.trim()).filter(Boolean))];

          if (allRecipients.length === 0) {
               return res.status(400).json({ error: 'No recipient addresses provided' });
          }

          // 3. Connect to XRPL
          const client = new xrpl.Client(network);
          await client.connect();

          const AMOUNT_DROPS = '98990000';
          const jobs = [];
          for (const recWallet of allRecipients) {
               for (let i = 0; i < count; i++) {
                    jobs.push({ recWallet, seq: i + 1 });
               }
          }

          let logs = [];
          logs.push(`Connected to ${network}`);
          logs.push(`Jobs: ${jobs.length} (concurrency: ${concurrency})\n`);

          // 4. Execute jobs
          await mapWithConcurrency(jobs, parseInt(concurrency, 10), async ({ recWallet, seq }) => {
               const label = `[${seq}/${count} → ${recWallet}]`;
               try {
                    const { wallet, balance } = await client.fundWallet();
                    const prepared = await client.autofill({
                         TransactionType: 'Payment',
                         Account: wallet.classicAddress,
                         Destination: recWallet,
                         Amount: AMOUNT_DROPS,
                    });
                    const signed = wallet.sign(prepared);
                    const result = await client.submitAndWait(signed.tx_blob);
                    logs.push(`${label} Funded and Sent → ${result.result.meta.TransactionResult}`);
               } catch (err) {
                    logs.push(`${label} Failed: ${err.message || err}`);
               }
          });

          await client.disconnect();

          // 5. Return the logs as JSON (instead of console.log)
          return res.status(200).json({ success: true, logs: logs.join('\n') });
     } catch (error) {
          return res.status(500).json({ error: error.message });
     }
}

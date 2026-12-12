const express = require('express');
const axios = require('axios');
const cors = require('cors');
const accountlib = require('xrpl-accountlib');
const xrpl = require('xrpl');
const { Wallet } = require('xrpl');
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const bip39 = require('bip39');
const path = require('node:path');
const { spawn } = require('node:child_process');

const app = express();
app.use(cors());
app.use(express.json()); // allow JSON bodies

app.get('/api/xpmarket/token/:currencyIssuer', async (req, res) => {
     try {
          const [currency, issuer] = req.params.currencyIssuer.split('.');
          console.log(`currency ${currency} issuer ${issuer}`);
          const url = `https://api.xrpscan.com/api/v1/account/${issuer}`;
          const response = await axios.get(url);
          console.log('response', response.data.inception);
          res.json(response.data);
     } catch (err) {
          console.error(err);
          res.status(500).json({ error: 'Failed to fetch from XPMarket' });
     }
});

// Create wallet from familySeed and fund it
app.post('/api/create-wallet/familySeed', async (req, res) => {
     try {
          const { environment, algorithm = 'ed25519' } = req.body;

          console.log(`Generating account from family seed`);
          console.log(`environment ${environment}, algorithm ${algorithm}`);

          const generatedWallet = accountlib.generate.familySeed({ algorithm: algorithm });
          console.log(`account ${JSON.stringify(generatedWallet, null, 2)}`);
          let faucet = 'https://faucet.devnet.rippletest.net/accounts';

          if (environment !== 'mainnet') {
               if (environment === 'testnet') {
                    faucet = 'https://faucet.altnet.rippletest.net/accounts';
               }

               const faucetResponse = await fetch(faucet, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ destination: generatedWallet.address }),
               });

               if (!faucetResponse.ok) {
                    throw new Error(`Faucet request failed: ${faucetResponse.statusText}`);
               }

               const faucetResult = await faucetResponse.json();
               console.log(`faucetResult ${JSON.stringify(faucetResult, null, 2)}`);
          }

          // For mainnet just return generated wallet without funding
          res.json(generatedWallet);
     } catch (err) {
          console.error(err);
          res.status(500).json({ error: 'Failed to generate or fund account' });
     }
});

// Derive wallet created from a family seed
app.get('/api/derive/familySeed', async (req, res) => {
     try {
          const { familySeed, algorithm } = req.query;

          if (!familySeed) {
               return res.status(400).json({ error: 'Seed is required' });
          }

          const account = accountlib.derive.familySeed(familySeed, { algorithm });

          res.json(account);
     } catch (err) {
          console.error(err);
          res.status(500).json({ error: 'Failed to derive account' });
     }
});

// Create wallet from mnemonic
app.post('/api/create-wallet/mnemonic', async (req, res) => {
     try {
          const { environment, algorithm = 'ed25519', wordCount = 24 } = req.body;

          console.log(`Generating mnemonic wallet with ${wordCount} words`);
          console.log(`environment ${environment}, algorithm ${algorithm}`);

          // Generate mnemonic with specified word count
          // Options: 12, 15, 18, 21, 24
          // Convert word count to strength (entropy bits)
          // 12 words = 128 bits, 15 = 160, 18 = 192, 21 = 224, 24 = 256
          let strength;
          switch (wordCount) {
               case 12:
                    strength = 128;
                    break;
               case 15:
                    strength = 160;
                    break;
               case 18:
                    strength = 192;
                    break;
               case 21:
                    strength = 224;
                    break;
               case 24:
                    strength = 256;
                    break;
               default:
                    strength = 256; // Default to 24 words
          }

          console.log(`Using strength: ${strength} bits`);

          // Generate wallet with specified strength
          const generatedWallet = accountlib.generate.mnemonic({
               strength: strength, // This controls the word count!
               algorithm: algorithm,
          });

          // Generate wallet from mnemonic
          // const generatedWallet = accountlib.generate.mnemonic({
          //      mnemonic: mnemonic,
          //      algorithm,
          // });

          console.log(`Generated mnemonic: ${generatedWallet.secret.mnemonic}`);
          console.log(`Word count: ${generatedWallet.secret.mnemonic.split(' ').length}`);
          console.log(`Account address: ${generatedWallet.address}`);
          console.log(`account ${JSON.stringify(generatedWallet, null, 2)}`);

          let facet = 'https://faucet.devnet.rippletest.net/accounts';

          if (environment !== 'mainnet') {
               if (environment === 'testnet') {
                    facet = 'https://faucet.altnet.rippletest.net/accounts';
               }

               // Fund via faucet
               const faucetResponse = await fetch(facet, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ destination: generatedWallet.address }),
               });

               if (!faucetResponse.ok) {
                    throw new Error(`Faucet request failed: ${faucetResponse.statusText}`);
               }

               const faucetResult = await faucetResponse.json();
               console.log(`faucetResult ${JSON.stringify(faucetResult, null, '\t')}`);

               return res.json({
                    ...generatedWallet,
                    mnemonic: generatedWallet.secret.mnemonic, // Use the mnemonic from the wallet
               });
          }

          // For mainnet just return wallet, no faucet funding
          return res.json({
               ...generatedWallet,
               mnemonic: generatedWallet.secret.mnemonic, // Use the mnemonic from the wallet
          });
     } catch (err) {
          console.error(err);
          res.status(500).json({ error: 'Failed to generate account from mnemonic' });
     }
});

// Get wallet created from a mnemonic
app.get('/api/derive/mnemonic', async (req, res) => {
     try {
          const { mnemonic, algorithm } = req.query;

          if (!mnemonic) {
               return res.status(400).json({ error: 'Mnemonic is required' });
          }
          console.log(JSON.stringify(mnemonic));

          const account = accountlib.derive.mnemonic(mnemonic, { algorithm });

          res.json(account);
     } catch (err) {
          console.error(err);
          res.status(500).json({ error: 'Failed to derive account' });
     }
});

// Create wallet from secretNumbers
app.post('/api/create-wallet/secretNumbers', async (req, res) => {
     try {
          const { environment, algorithm = 'ed25519' } = req.body;

          console.log(`Generating account from secret numbers`);
          console.log(`environment ${environment}, algorithm ${algorithm}`);

          // Generate secretNumbers wallet
          const generatedWallet = accountlib.generate.secretNumbers({ algorithm: algorithm });
          console.log(`account ${JSON.stringify(generatedWallet, null, 2)}`);
          let facet = 'https://faucet.devnet.rippletest.net/accounts';

          if (environment !== 'mainnet') {
               if (environment === 'testnet') {
                    facet = 'https://faucet.altnet.rippletest.net/accounts';
               }

               // Fund via faucet
               const faucetResponse = await fetch(facet, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ destination: generatedWallet.address }),
               });

               if (!faucetResponse.ok) {
                    throw new Error(`Faucet request failed: ${faucetResponse.statusText}`);
               }

               const faucetResult = await faucetResponse.json();
               console.log(`faucetResult ${JSON.stringify(faucetResult, null, '\t')}`);

               return res.json(generatedWallet);
          }

          // For mainnet just return wallet, no faucet funding
          return res.json(generatedWallet);
     } catch (err) {
          console.error(err);
          res.status(500).json({ error: 'Failed to generate account from secret numbers' });
     }
});

// Get wallet created from a secret numbers
app.post('/api/derive/secretNumbers', async (req, res) => {
     try {
          const { secretNumbers, algorithm } = req.body;

          console.log(`secretNumbers:`, secretNumbers, `algorithm: ${algorithm}`);

          const derive_account_with_secret_numbers = accountlib.derive.secretNumbers(secretNumbers);
          console.log(`account ${JSON.stringify(derive_account_with_secret_numbers, null, '\t')}`);
          res.json(derive_account_with_secret_numbers);
     } catch (err) {
          console.error(err);
          res.status(500).json({ error: 'Failed to derive account from secret numbers' });
     }
});

function runSetupScript(scriptName, args, res, scriptEnv = {}) {
     const scriptsDir = path.resolve(__dirname, '../xrpl-app/api/advance');
     const scriptPath = path.join(scriptsDir, scriptName);

     console.log('========== VERCEL SCRIPT DEBUG ==========');
     console.log('Script:', scriptPath);
     console.log('Exists:', fs.existsSync(scriptPath));
     console.log('Directory:', scriptsDir);
     console.log('Directory exists:', fs.existsSync(scriptsDir));
     console.log('Node:', process.execPath);
     console.log('Working directory:', process.cwd());
     console.log('=========================================');

     const child = spawn(process.execPath, [scriptPath, ...args], {
          cwd: scriptsDir,
          env: { ...process.env, NODE_NO_WARNINGS: '1', ...scriptEnv },
          windowsHide: true,
     });

     let stdout = '';
     let stderr = '';
     child.stdout.on('data', data => {
          stdout += data.toString();
     });
     child.stderr.on('data', data => {
          stderr += data.toString();
     });
     child.on('error', error => {
          console.error('SPAWN ERROR:', error);

          if (!res.headersSent) {
               res.status(500).json({
                    success: false,
                    error: 'Failed to start script',
                    details: error.message,
               });
          }
     });

     child.on('close', (code, signal) => {
          console.log('SCRIPT EXIT CODE:', code);
          console.log('SCRIPT SIGNAL:', signal);
          console.log('SCRIPT STDOUT:', stdout);
          console.log('SCRIPT STDERR:', stderr);

          if (res.headersSent) return;

          res.status(code === 0 ? 200 : 500).json({
               success: code === 0,
               exitCode: code,
               signal,
               stdout,
               stderr,
          });
     });
}

app.post('/api/advance/fund-wallets', async (req, res) => {
     try {
          const { network, numberOfWallets, recWallets, concurrency = 5 } = req.body;
          const count = parseInt(numberOfWallets, 10);
          const maxConcurrency = parseInt(concurrency, 10) || 5;

          if (!network || !count) {
               return res.status(400).json({ error: 'Network and numberOfWallets are required.' });
          }

          const cliWallets = (recWallets || '')
               .split(',')
               .map(a => a.trim())
               .filter(Boolean);

          const allRecipients = [...new Set(cliWallets)];

          if (allRecipients.length === 0) {
               return res.status(400).json({ error: 'No recipient addresses provided.' });
          }

          const client = new xrpl.Client(network);
          await client.connect();

          const logs = [];
          logs.push(`Connected to ${network}`);
          logs.push(`Total unique recipients: ${allRecipients.length}`);
          logs.push(`Jobs: ${allRecipients.length} × ${count} = ${allRecipients.length * count}  (concurrency: ${maxConcurrency})\n`);

          const AMOUNT_DROPS = '98990000';
          const jobs = [];
          for (const recWallet of allRecipients) {
               for (let i = 0; i < count; i++) {
                    jobs.push({ recWallet, seq: i + 1 });
               }
          }

          let completed = 0;
          const total = jobs.length;

          // Concurrency helper
          const mapWithConcurrency = async (items, limit, mapper) => {
               let index = 0;
               const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
                    while (index < items.length) {
                         const current = index++;
                         await mapper(items[current]);
                    }
               });
               await Promise.all(workers);
          };

          await mapWithConcurrency(jobs, maxConcurrency, async ({ recWallet, seq }) => {
               const label = `[${seq}/${count} → ${recWallet}]`;
               try {
                    const { wallet, balance } = await client.fundWallet();
                    logs.push(`${label} Funded ${wallet.address} (balance: ${balance} XRP)`);

                    const prepared = await client.autofill({
                         TransactionType: 'Payment',
                         Account: wallet.classicAddress,
                         Destination: recWallet,
                         Amount: AMOUNT_DROPS,
                    });

                    const signed = wallet.sign(prepared);
                    const result = await client.submitAndWait(signed.tx_blob);

                    completed++;
                    logs.push(`${label} Sent → ${result.result.meta.TransactionResult}  (${completed}/${total} done)`);
               } catch (err) {
                    completed++;
                    logs.push(`${label} Failed: ${err.message || err}  (${completed}/${total} done)`);
               }
          });

          await client.disconnect();
          logs.push('\nDone.');

          res.status(200).json({ success: true, logs: logs.join('\n') });
     } catch (error) {
          console.error(error);
          res.status(500).json({ error: error.message });
     }
});

// app.post('/api/advance/fund-wallets', (req, res) => {
//      const { network, numberOfWallets, recWallets, concurrency } = req.body;
//      if (!network || !numberOfWallets) {
//           return res.status(400).json({ error: 'Network and number of wallets are required.' });
//      }
//      if (!/^wss?:\/\//i.test(network)) {
//           return res.status(400).json({ error: 'Network must be a WebSocket URL.' });
//      }

//      const args = ['--network', String(network), '--numberOfWallets', String(numberOfWallets)];
//      if (recWallets?.trim()) args.push('--recWallets', recWallets.trim());
//      if (concurrency) args.push('--concurrency', String(concurrency));
//      runSetupScript('fundWallets.js', args, res);
// });

app.post('/api/advance/fund-wallets/stream', async (req, res) => {
     const { network, numberOfWallets, recWallets, concurrency = 5 } = req.body;

     res.setHeader('Content-Type', 'text/event-stream');
     res.setHeader('Cache-Control', 'no-cache');
     res.setHeader('Connection', 'keep-alive');
     res.flushHeaders();

     const sendEvent = (type, data, exitCode) => {
          if (!res.destroyed) res.write(`data: ${JSON.stringify({ type, data, exitCode })}\n\n`);
     };

     try {
          const count = parseInt(numberOfWallets, 10);
          const maxConcurrency = parseInt(concurrency, 10) || 5;

          if (!network || !count) throw new Error('Network and numberOfWallets are required.');

          const cliWallets = (recWallets || '')
               .split(',')
               .map(a => a.trim())
               .filter(Boolean);
          const allRecipients = [...new Set(cliWallets)];

          const client = new xrpl.Client(network);
          await client.connect();

          sendEvent('stdout', `Connected to ${network}\n`);
          sendEvent('stdout', `Jobs: ${allRecipients.length * count} (concurrency: ${maxConcurrency})\n\n`);

          const AMOUNT_DROPS = '98990000';
          const jobs = [];
          for (const recWallet of allRecipients) {
               for (let i = 0; i < count; i++) jobs.push({ recWallet, seq: i + 1 });
          }

          let completed = 0;
          const total = jobs.length;

          // Concurrency helper
          let index = 0;
          const workers = Array.from({ length: Math.min(maxConcurrency, jobs.length) }, async () => {
               while (index < jobs.length) {
                    const { recWallet, seq } = jobs[index++];
                    const label = `[${seq}/${count} → ${recWallet}]`;
                    try {
                         const { wallet, balance } = await client.fundWallet();
                         sendEvent('stdout', `${label} Funded ${wallet.address} (balance: ${balance} XRP)\n`);

                         const prepared = await client.autofill({
                              TransactionType: 'Payment',
                              Account: wallet.classicAddress,
                              Destination: recWallet,
                              Amount: AMOUNT_DROPS,
                         });

                         const signed = wallet.sign(prepared);
                         const result = await client.submitAndWait(signed.tx_blob);
                         completed++;
                         sendEvent('stdout', `${label} Sent → ${result.result.meta.TransactionResult} (${completed}/${total} done)\n`);
                    } catch (err) {
                         completed++;
                         sendEvent('stderr', `${label} Failed: ${err.message || err} (${completed}/${total} done)\n`);
                    }
               }
          });

          await Promise.all(workers);
          await client.disconnect();

          sendEvent('stdout', '\nDone.\n');
          sendEvent('done', '', 0);
          res.end();
     } catch (error) {
          sendEvent('error', error.message);
          sendEvent('done', '', 1);
          res.end();
     }
});

// app.post('/api/advance/fund-wallets/stream', (req, res) => {
//      const { network, numberOfWallets, recWallets, concurrency } = req.body;
//      if (!network || !numberOfWallets) {
//           return res.status(400).json({ error: 'Network and number of wallets are required.' });
//      }
//      if (!/^wss?:\/\//i.test(network)) {
//           return res.status(400).json({ error: 'Network must be a WebSocket URL.' });
//      }

//      res.setHeader('Content-Type', 'text/event-stream');
//      res.setHeader('Cache-Control', 'no-cache');
//      res.setHeader('Connection', 'keep-alive');
//      res.flushHeaders();

//      const scriptsDir = path.resolve(__dirname, '../xrpl-app/api/advance');
//      const scriptPath = path.join(scriptsDir, 'fundWallets.js');
//      const args = ['--network', String(network), '--numberOfWallets', String(numberOfWallets)];
//      if (recWallets?.trim()) args.push('--recWallets', recWallets.trim());
//      if (concurrency) args.push('--concurrency', String(concurrency));

//      const child = spawn(process.execPath, [scriptPath, ...args], {
//           cwd: scriptsDir,
//           env: { ...process.env, NODE_NO_WARNINGS: '1' },
//           windowsHide: true,
//      });

//      const sendEvent = payload => {
//           if (!res.destroyed) res.write(`data: ${JSON.stringify(payload)}\n\n`);
//      };
//      let stderrFilterBuffer = '';
//      const sendFilteredStderr = data => {
//           stderrFilterBuffer += data;
//           const warningStart = stderrFilterBuffer.indexOf('(node:');
//           if (warningStart === 0 || (warningStart > 0 && stderrFilterBuffer.slice(warningStart).startsWith('(node:'))) {
//                const warningEnd = stderrFilterBuffer.indexOf('(Use `node --trace-warnings ...`');
//                if (warningEnd >= 0) {
//                     const lineEnd = stderrFilterBuffer.indexOf('\n', warningEnd);
//                     stderrFilterBuffer = lineEnd >= 0 ? stderrFilterBuffer.slice(lineEnd + 1) : '';
//                     if (stderrFilterBuffer) sendEvent({ type: 'stderr', data: stderrFilterBuffer });
//                     stderrFilterBuffer = '';
//                }
//                return;
//           }
//           if (stderrFilterBuffer && !stderrFilterBuffer.includes('(node:')) {
//                sendEvent({ type: 'stderr', data: stderrFilterBuffer });
//                stderrFilterBuffer = '';
//           }
//      };
//      child.stdout.on('data', data => sendEvent({ type: 'stdout', data: data.toString() }));
//      child.stderr.on('data', data => sendFilteredStderr(data.toString()));
//      child.on('error', error => sendEvent({ type: 'error', data: error.message }));
//      child.on('close', code => {
//           sendEvent({ type: 'done', exitCode: code });
//           res.end();
//      });
//      res.on('close', () => {
//           if (!res.writableEnded && child.exitCode === null) child.kill();
//      });
// });

app.post('/api/advance/create-liquidity', (req, res) => {
     const body = req.body || {};
     if (!body.net) return res.status(400).json({ error: 'Network is required.' });
     if (!body.hotSeed?.trim() || !body.warmSeed?.trim() || !body.coldSeed?.trim()) {
          return res.status(400).json({ error: 'Hot, Warm, and Cold wallet seeds are required.' });
     }

     const args = [`--net=${String(body.net)}`];
     if (body.currency) args.push(`--currency=${String(body.currency).toUpperCase()}`);
     if (body.steps) args.push(`--steps=${body.steps}`);
     if (body.base) args.push(`--base=${body.base}`);
     if (body.midPrice) args.push(`--midPrice=${body.midPrice}`);
     if (body.spread !== undefined && body.spread !== '') args.push(`--spread=${body.spread}`);
     if (body.minPrice) args.push(`--minPrice=${body.minPrice}`);
     if (body.maxPrice) args.push(`--maxPrice=${body.maxPrice}`);
     if (body.fund) args.push(`--fund=${body.fund}`);
     if (body.reportFormat) args.push(`--reportFormat=${body.reportFormat}`);
     if (body.reportDepth) args.push(`--reportDepth=${body.reportDepth}`);
     for (const flag of ['trust', 'issue', 'buy', 'sell', 'cancel', 'reset', 'report', 'dry-run']) {
          if (body[flag] === true) args.push(`--${flag}`);
     }
     runSetupScript('create_liquidity.js', args, res, {
          HOT_WALLET_SEED: body.hotSeed.trim(),
          WARM_WALLET_SEED: body.warmSeed.trim(),
          COLD_WALLET_SEED: body.coldSeed.trim(),
     });
});

app.listen(3000, () => console.log('Proxy running on http://localhost:3000'));

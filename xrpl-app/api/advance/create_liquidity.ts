// @ts-nocheck
import * as xrpl from 'xrpl';

/**
 * XRPL Liquidity Provider
 *
 * Wallet roles:
 *   HOT  = BUY offers only (XRP -> token)
 *   WARM = SELL offers only (token -> XRP)
 *   COLD = token issuer
 *
 * Safety characteristics:
 *   - Wallet seeds are read from environment variables.
 *   - Offer price ladder and size multipliers are preserved from the original.
 *   - Transactions are autofilled, signed and submitted in sequence order;
 *     validation polling uses a bounded worker pool.
 *   - No automatic transaction retries (avoids unsafe sequence/replay behavior).
 *   - Account-offer and order-book pagination is handled where supported.
 *   - Reserve values are read from server_info rather than hardcoded.
 *
 * Run with Node's built-in env-file support:
 *   npx tsx create_liquidity.ts --net=devnet --currency=BOB --buy --sell --report
 *   npx tsx create_liquidity.ts --net=devnet --currency=APEX --steps=5 --base=5 --midPrice=1.1 --spread=20 --minPrice=0.05 --maxPrice=2.1 --trust --issue --fund=all --buy --sell --reportFormat=table --reportDepth=15
 */

const DEFAULTS = {
     netnames: {
          devnet: 'wss://s.devnet.rippletest.net:51233/',
          testnet: 'wss://s.altnet.rippletest.net:51233/',
     },
     currency: 'APEX',
     steps: 5,
     baseAmount: 5,
     midPrice: 1.1,
     spreadPercent: 20,
     minPrice: 0.05,
     maxPrice: 2.1,
     reportDepth: 15,
     validationTimeoutMs: 60_000,
     requestTimeoutMs: 20_000,
     maxPages: 100,
};

const XRPL_CONCURRENCY = 8;
const XRPL_VALIDATION_TIMEOUT_MS = 60000;
const XRPL_REQUEST_TIMEOUT_MS = 20000;
const XRPL_MAX_PAGES = 100;

const CONCURRENCY = parsePositiveInt(XRPL_CONCURRENCY, 8, 'XRPL_CONCURRENCY');
const VALIDATION_TIMEOUT_MS = parsePositiveInt(XRPL_VALIDATION_TIMEOUT_MS, DEFAULTS.validationTimeoutMs, 'XRPL_VALIDATION_TIMEOUT_MS');
const REQUEST_TIMEOUT_MS = parsePositiveInt(XRPL_REQUEST_TIMEOUT_MS, DEFAULTS.requestTimeoutMs, 'XRPL_REQUEST_TIMEOUT_MS');
const MAX_PAGES = parsePositiveInt(XRPL_MAX_PAGES, DEFAULTS.maxPages, 'XRPL_MAX_PAGES');

const WALLET_SEEDS = {
     warm: process.env['WARM_WALLET_SEED'] || '',
     hot: process.env['HOT_WALLET_SEED'] || '',
     cold: process.env['COLD_WALLET_SEED'] || '',
};

// const WALLET_SEEDS = {
//      warm: 'shu53FFrfuqGNKDNf3qQBafi3QrjY',
//      hot: 'shprpRV3dCzfUcd7Ab4C7EpPQYy5j',
//      cold: 'ssNu5gTe8LeLRndZaCBimgTDtBgC1',
// };

export async function main(
     argv: string[] = process.argv.slice(2),
     walletSeeds: { warm: string; hot: string; cold: string } = WALLET_SEEDS,
) {
     const args = parseArgs(argv);
     if (args['help'] || args['h']) {
          printHelp();
          return;
     }

     validateWalletSeeds(walletSeeds);

     const netArg = String(args['net'] || 'devnet');
     const NET = (DEFAULTS.netnames as Record<string, string>)[netArg] || netArg;
     const CURRENCY = validateCurrency(args['currency'] || DEFAULTS.currency);
     const steps = parsePositiveInt(args['steps'], DEFAULTS.steps, 'steps');
     const baseAmount = parsePositiveNumber(args['base'], DEFAULTS.baseAmount, 'base');
     const midPrice = parsePositiveNumber(args['midPrice'], DEFAULTS.midPrice, 'midPrice');
     const spreadPercent = parseNonNegativeNumber(args['spread'], DEFAULTS.spreadPercent, 'spread');
     const minPrice = parsePositiveNumber(args['minPrice'], DEFAULTS.minPrice, 'minPrice');
     const maxPrice = parsePositiveNumber(args['maxPrice'], DEFAULTS.maxPrice, 'maxPrice');
     const reportDepth = parsePositiveNumber(args['reportDepth'], DEFAULTS.reportDepth, 'reportDepth');

     if (minPrice >= maxPrice) throw new Error('--minPrice must be lower than --maxPrice.');
     if (spreadPercent >= 200) throw new Error('--spread must be less than 200%.');

     const doTrust = Boolean(args['trust']);
     const doIssue = Boolean(args['issue']);
     const doBuy = Boolean(args['buy']);
     const doSell = Boolean(args['sell']);
     const doReport = Boolean(args['report']);
     const doDryRun = Boolean(args['dry-run'] || args.dry);
     const doCancel = Boolean(args['cancel'] || args['reset']);
     const reportFormat = String(args['reportFormat'] || 'table').toLowerCase();
     const fundOpt = args['fund'] || false;
     const offerFlag = String(args['offerFlag'] || 'passive');
     const domainId = String(args['domainId'] || '').trim();

     const offerFlagValues: Record<string, number> = {
          passive: xrpl.OfferCreateFlags.tfPassive,
          fillOrKill: xrpl.OfferCreateFlags.tfFillOrKill,
          immediateOrCancel: xrpl.OfferCreateFlags.tfImmediateOrCancel,
          hybrid: xrpl.OfferCreateFlags.tfHybrid,
     };
     const offerFlags = offerFlagValues[offerFlag];
     if (offerFlags === undefined) {
          throw new Error('--offerFlag must be passive, fillOrKill, immediateOrCancel, or hybrid.');
     }
     if (offerFlag === 'hybrid' && !domainId) {
          throw new Error('--domainId is required when --offerFlag=hybrid.');
     }

     if (!['table', 'json'].includes(reportFormat)) {
          throw new Error('--reportFormat must be table or json.');
     }

     const cold = xrpl.Wallet.fromSeed(walletSeeds.cold, { algorithm: xrpl.ECDSA.secp256k1 });
     const hot = xrpl.Wallet.fromSeed(walletSeeds.hot, { algorithm: xrpl.ECDSA.secp256k1 });
     const warm = xrpl.Wallet.fromSeed(walletSeeds.warm, { algorithm: xrpl.ECDSA.secp256k1 });

     console.log(`Connecting to ${NET}`);
     console.log(`Concurrency: ${CONCURRENCY}`);
     console.log(`Dry run: ${doDryRun ? 'YES' : 'NO'}`);

     const client = new xrpl.Client(NET, { connectionTimeout: REQUEST_TIMEOUT_MS });
     await client.connect();

     try {
          console.log('\n=== Wallet Configuration ===');
          console.table([
               { Role: 'Hot (Buy side)', Address: hot.address },
               { Role: 'Warm (Sell side)', Address: warm.address },
               { Role: 'Cold (Issuer)', Address: cold.address },
          ]);

          if (fundOpt) {
               console.log('\n=== Funding Accounts ===');
               await fundAccounts(client, fundOpt, [hot, warm, cold], doDryRun);
          }

          if (doTrust) {
               console.log('\n=== Setting Up Trustlines ===');
               await setupTrustlines(client, CURRENCY, cold, [hot, warm], doDryRun);
          }

          if (doIssue) {
               console.log('\n=== Issuing Tokens ===');
               const totalTokens = baseAmount * steps * 50;
               await issueTokens(client, CURRENCY, cold, [hot.address, warm.address], totalTokens, doDryRun);
          }

          if (doCancel) {
               console.log('\n=== Resetting Order Book ===');
               const cancelResults = await Promise.all([cancelAllOffers(client, hot, doDryRun, 'HOT'), cancelAllOffers(client, warm, doDryRun, 'WARM'), cancelAllOffers(client, cold, doDryRun, 'COLD')]);
               assertNoBatchErrors(cancelResults.flat(), 'Offer cancellation');
               console.log('Order book cancellation requests completed.');
          }

          // Diagnostics are read-only. An AMM lookup failure is reported distinctly
          // from a confirmed absence of an AMM.
          await checkAmm(client, cold, CURRENCY);
          await checkBalances(client, hot, warm, CURRENCY);
          await checkExistingBook(client, cold, CURRENCY);

          const priceRange = ensureNoCrossing(midPrice, spreadPercent, minPrice, maxPrice);
          if (priceRange.adjusted) {
               console.warn('\nPrice range adjusted to preserve a non-crossing spread:');
               console.warn(`  Max buy: ${priceRange.maxBuyPrice.toFixed(6)} XRP`);
               console.warn(`  Min sell: ${priceRange.minSellPrice.toFixed(6)} XRP`);
          }

          let buyResults = [];
          let sellResults = [];

          if (doBuy) {
               const reserveAvailable = await checkReserveRequirement(client, hot, steps);
               console.log(`\n=== Creating ${steps} Buy Offers (XRP → ${CURRENCY}) ===`);
               buyResults = await createBuyOffers(client, hot, cold, CURRENCY, steps, baseAmount, minPrice, doDryRun, priceRange, reserveAvailable, offerFlags, domainId);
               await debugOffers(client, hot, 'HOT (BUY)');
          }

          if (doSell) {
               await checkReserveRequirement(client, warm, steps);
               console.log(`\n=== Creating ${steps} Sell Offers (${CURRENCY} → XRP) ===`);
               sellResults = await createSellOffers(client, warm, cold, CURRENCY, steps, baseAmount, doDryRun, priceRange, offerFlags, domainId);
               await debugOffers(client, warm, 'WARM (SELL)');
          }

          if (!doDryRun && (doBuy || doSell)) {
               await assertBookNotCrossed(client, cold, CURRENCY);
          }

          if (doReport) {
               console.log('\n=== Generating Order Book Report ===');
               await generateReport(client, cold, CURRENCY, reportDepth, reportFormat);
          }

          const allResults = [...buyResults, ...sellResults].filter(Boolean);
          if (allResults.length) printBatchSummary(allResults);
     } finally {
          if (client.isConnected()) await client.disconnect();
          console.log('\nDone.');
     }
}

// -----------------------------------------------------------------------------
// CLI, validation and utilities
// -----------------------------------------------------------------------------

function printHelp() {
     console.log(`
Usage: npx tsx create_liquidity.ts [options]

Options:
  --net=devnet|testnet|WSS_URL
  --currency=APEX
  --steps=5
  --base=5
  --midPrice=1.1
  --spread=20
  --minPrice=0.05
  --maxPrice=2.1
  --trust                 Create issuer trustlines for Hot and Warm
  --issue                 Issue base * steps * 50 tokens to Hot and Warm
  --fund=all|hot|warm|cold|rAddress
  --buy                   Create Hot wallet buy offers
  --sell                  Create Warm wallet sell offers
  --cancel | --reset      Cancel offers belonging to Hot, Warm and Cold
  --report                Generate order-book report
  --reportFormat=table|json
  --reportDepth=15        XRP depth used for liquidity sufficiency
  --offerFlag=passive|fillOrKill|immediateOrCancel|hybrid
  --domainId=HEX_ID       Required for Hybrid offers
  --dry-run | --dry       Preview without submitting transactions
  --help

Environment:
  HOT_WALLET_SEED, WARM_WALLET_SEED, COLD_WALLET_SEED (required)
  XRPL_CONCURRENCY (default 8)
  XRPL_VALIDATION_TIMEOUT_MS (default 60000)
  XRPL_REQUEST_TIMEOUT_MS (default 20000)
  XRPL_MAX_PAGES (default 100)
`);
}

function parseArgs(argv = process.argv.slice(2)) {
     const args: Record<string, string | boolean> = {};
     for (const raw of argv) {
          if (!raw.startsWith('--')) continue;
          const value = raw.slice(2);
          const separator = value.indexOf('=');
          if (separator === -1) args[value] = true;
          else {
               const key = value.slice(0, separator);
               args[key] = value.slice(separator + 1);
          }
     }
     return args;
}

function validateWalletSeeds(walletSeeds: { warm: string; hot: string; cold: string }) {
     const missing = Object.entries(walletSeeds)
          .filter(([, seed]) => !seed)
          .map(([role]) => `${role.toUpperCase()}_WALLET_SEED`);
     if (missing.length) {
          throw new Error(`Missing wallet environment variable(s): ${missing.join(', ')}. Do not put wallet seeds in source code.`);
     }
}

function validateCurrency(currency) {
     if (typeof currency !== 'string' || !currency.trim()) {
          throw new Error('Currency cannot be empty.');
     }

     const value = currency.trim().toUpperCase();

     // Standard 3-character currency code
     if (/^[A-Z0-9]{3}$/.test(value)) {
          return value;
     }

     // 160-bit hexadecimal currency code
     if (/^[A-F0-9]{40}$/.test(value)) {
          return value;
     }

     // Extended currency code: 1–20 ASCII characters,
     // excluding the reserved XRP currency code.
     if (/^[A-Z0-9]{1,20}$/.test(value) && value !== 'XRP') {
          return xrpl.convertStringToHex(value).padEnd(40, '0');
     }

     throw new Error('Currency must be a valid 3-character code, extended currency code, or 160-bit hexadecimal code.');
}

function parsePositiveInt(value, fallback, name) {
     const parsed = value === undefined || value === null || value === '' ? fallback : Number(value);
     if (!Number.isSafeInteger(parsed) || parsed <= 0) throw new Error(`${name} must be a positive integer.`);
     return parsed;
}

function parsePositiveNumber(value, fallback, name) {
     const parsed = value === undefined || value === null || value === '' ? fallback : Number(value);
     if (!Number.isFinite(parsed) || parsed <= 0) throw new Error(`${name} must be a positive number.`);
     return parsed;
}

function parseNonNegativeNumber(value, fallback, name) {
     const parsed = value === undefined || value === null || value === '' ? fallback : Number(value);
     if (!Number.isFinite(parsed) || parsed < 0) throw new Error(`${name} must be a non-negative number.`);
     return parsed;
}

function sleep(ms) {
     return new Promise(resolve => setTimeout(resolve, ms));
}

function formatError(error) {
     return error?.message || String(error);
}

function assertBatchSuccess(results, label) {
     const failures = results.filter(result => !result || result.ok !== true);
     if (failures.length) {
          const summary = failures.map(result => result?.message || 'Unknown failure').join('; ');
          throw new Error(`${label}: ${failures.length}/${results.length} operation(s) failed. ${summary}`);
     }
}

function assertNoBatchErrors(results, label) {
     const failures = results.filter(result => result?.error || result?.Success === false);
     if (failures.length) {
          const details = failures.map(result => (result?.error ? formatError(result.error) : `${result.Result}: ${result.Message || 'transaction failed'}`));
          throw new Error(`${label}: ${failures.length} operation(s) failed: ${details.join('; ')}`);
     }
}

// -----------------------------------------------------------------------------
// Bounded concurrency
// -----------------------------------------------------------------------------

async function pool(items, limit, worker) {
     const results = new Array(items.length);
     let next = 0;
     const workerCount = Math.min(Math.max(1, limit), items.length);
     await Promise.all(
          Array.from({ length: workerCount }, async () => {
               while (true) {
                    const index = next++;
                    if (index >= items.length) return;
                    try {
                         results[index] = await worker(items[index], index);
                    } catch (error) {
                         results[index] = { error };
                    }
               }
          })
     );
     return results;
}

// -----------------------------------------------------------------------------
// Transaction preparation, submission and validation
// -----------------------------------------------------------------------------

async function signAll(client, wallet, txs) {
     const signed = [];
     // Keep autofill sequential: it is the conservative path for fee/ledger
     // autofill and explicit sequence handling. Signing itself is local.
     for (const tx of txs) {
          const prepared = await client.autofill({ ...tx });
          prepared.Sequence = tx.Sequence;
          const signedTx = wallet.sign(prepared);
          signed.push({
               txJson: prepared,
               txBlob: signedTx.tx_blob,
               hash: signedTx.hash,
               sequence: prepared.Sequence,
               account: wallet.address,
          });
     }
     return signed;
}

async function submitSignedConcurrent(client, signedTxs, label, timeoutMs = VALIDATION_TIMEOUT_MS) {
     // Submit in sequence order for a single account. This avoids a later
     // Sequence reaching rippled before an earlier one. Validation polling is
     // then parallelized with the configured bounded worker pool.
     const submitted = [];
     for (let index = 0; index < signedTxs.length; index++) {
          const signedTx = signedTxs[index];
          const startedAt = Date.now();
          try {
               const response = await client.submit(signedTx.txBlob);
               const engineResult = response?.result?.engine_result || 'unknown';
               const engineMessage = response?.result?.engine_result_message || '';
               const hash = response?.result?.tx_json?.hash || response?.result?.hash || signedTx.hash;

               if (/^(tef|tem|tel|tec)/.test(engineResult)) {
                    submitted.push({
                         immediate: makeTxResult(signedTx, index, false, engineResult, engineMessage, Date.now() - startedAt),
                    });
               } else if (!hash) {
                    submitted.push({
                         immediate: makeTxResult(signedTx, index, false, engineResult, 'Submit response did not contain a transaction hash.', Date.now() - startedAt),
                    });
               } else {
                    submitted.push({ signedTx, index, hash, engineResult, engineMessage, startedAt });
               }
          } catch (error) {
               submitted.push({
                    immediate: makeTxResult(signedTx, index, false, 'SUBMIT_EXCEPTION', formatError(error), Date.now() - startedAt),
               });
          }
     }

     const pending = submitted.filter(item => !item.immediate);
     const validatedResults = await pool(pending, CONCURRENCY, async item => {
          const final = await waitForValidation(client, item.hash, timeoutMs);
          if (!final) {
               return makeTxResult(item.signedTx, item.index, false, 'VALIDATION_TIMEOUT', item.engineMessage || 'Timed out waiting for validated ledger inclusion.', Date.now() - item.startedAt);
          }

          const txResult = final.meta?.TransactionResult || final.engine_result || 'unknown';
          const restingOffer = metaRestingOffer(final.meta, item.signedTx.account);
          const success = txResult === 'tesSUCCESS';
          let status;
          let message;
          if (success && restingOffer) {
               status = '✓ Offer Resting';
               message = restingOffer === 'created' ? 'CreatedNode Offer' : 'Offer remainder resting';
          } else if (success) {
               status = '⚠ Filled / no resting offer';
               message = 'Transaction validated successfully; no offer remains on the book.';
          } else {
               status = '✗ Failed';
               message = final.engine_result_message || txResult;
          }

          return {
               ...makeTxResult(item.signedTx, item.index, success, txResult, message, Date.now() - item.startedAt),
               Status: status,
               RestingOffer: restingOffer,
               Hash: item.hash,
          };
     });

     const resultsByIndex = new Map();
     for (const item of submitted) {
          if (item.immediate) resultsByIndex.set(item.immediate.Index, item.immediate);
     }
     for (const result of validatedResults) resultsByIndex.set(result.Index, result);
     const results = signedTxs.map((_, index) => resultsByIndex.get(index + 1));

     console.log(`\n${label} Transaction Results:`);
     console.table(
          results.map(result => ({
               '#': result.Index,
               Sequence: result.Sequence,
               Status: result.Status,
               Result: result.Result,
               Message: result.Message,
               'Elapsed ms': result.ElapsedMs,
          }))
     );
     const succeeded = results.filter(result => result.Success).length;
     console.log(`  ${succeeded}/${signedTxs.length} validated successfully`);
     return results;
}

function makeTxResult(tx, index, success, result, message, elapsedMs) {
     return {
          Index: index + 1,
          Sequence: tx.sequence,
          Account: tx.account,
          Success: success,
          Status: success ? '✓ Validated' : '✗ Failed',
          Result: result,
          Message: message || '',
          ElapsedMs: elapsedMs,
     };
}

function metaRestingOffer(meta, account) {
     if (!Array.isArray(meta?.AffectedNodes)) return null;
     let created = false;
     let modified = false;
     for (const affected of meta.AffectedNodes) {
          const node = affected.CreatedNode;
          if (node?.LedgerEntryType === 'Offer' && node.NewFields?.Account === account) {
               created = true;
               continue;
          }
          const modifiedNode = affected.ModifiedNode;
          if (modifiedNode?.LedgerEntryType === 'Offer' && modifiedNode.FinalFields?.Account === account && modifiedNode.FinalFields?.TakerGets !== undefined && modifiedNode.FinalFields?.TakerPays !== undefined) {
               modified = true;
          }
     }
     if (created) return 'created';
     if (modified) return 'modified';
     return null;
}

async function waitForValidation(client, txHash, timeoutMs) {
     const startedAt = Date.now();
     let delay = 250;
     while (Date.now() - startedAt < timeoutMs) {
          try {
               const response = await client.request({
                    command: 'tx',
                    transaction: txHash,
                    binary: false,
               });
               if (response?.result?.validated) return response.result;
          } catch {
               // A transaction may not be indexed immediately after submission.
          }
          await sleep(delay);
          delay = Math.min(Math.round(delay * 1.6), 2_000);
     }
     return null;
}

function printBatchSummary(results) {
     const succeeded = results.filter(result => result.Success).length;
     const failed = results.length - succeeded;
     console.log('\n=== Overall Transaction Summary ===');
     console.table([{ Total: results.length, Validated: succeeded, FailedOrTimedOut: failed }]);
     if (failed) console.warn('One or more transactions did not validate successfully. Review individual results; no automatic retries were attempted.');
}

// -----------------------------------------------------------------------------
// Funding, trustlines and issuance
// -----------------------------------------------------------------------------

async function fundAccounts(client, fundOpt, wallets, dryRun) {
     const targets = [];
     if (fundOpt === true || fundOpt === 'all') targets.push(...wallets.map(wallet => wallet.address));
     else if (fundOpt === 'hot') targets.push(wallets[0].address);
     else if (fundOpt === 'warm') targets.push(wallets[1].address);
     else if (fundOpt === 'cold') targets.push(wallets[2].address);
     else if (typeof fundOpt === 'string' && fundOpt.startsWith('r')) targets.push(fundOpt);
     else throw new Error('--fund must be all, hot, warm, cold, or an r-address.');

     const results = await pool(targets, Math.min(3, CONCURRENCY), async address => {
          if (dryRun) return { Address: address, Status: '[dry-run] Would fund' };
          const response = await fundAddress(address, client.connection.url);
          return {
               Address: address,
               Status: response?.account ? '✓ Funded' : '⚠ Faucet did not confirm funding',
               Response: response?.account ? 'Success' : 'Check faucet response',
          };
     });
     console.table(results);
}

async function fundAddress(address, networkUrl) {
     let faucetUrl;
     if (networkUrl.includes('devnet')) faucetUrl = 'https://faucet.devnet.rippletest.net/accounts';
     else if (networkUrl.includes('altnet')) faucetUrl = 'https://faucet.altnet.rippletest.net/accounts';
     else throw new Error('Faucet funding is supported only for Devnet and Testnet.');

     const controller = new AbortController();
     const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
     try {
          const response = await fetch(faucetUrl, {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify({ destination: address }),
               signal: controller.signal,
          });
          const body = await response.json().catch(() => null);
          if (!response.ok) throw new Error(`Faucet HTTP ${response.status}: ${JSON.stringify(body)}`);
          return body;
     } finally {
          clearTimeout(timeout);
     }
}

async function setupTrustlines(client, currency, issuer, wallets, dryRun) {
     const results = await pool(wallets, wallets.length, async wallet => {
          const tx = {
               TransactionType: 'TrustSet',
               Account: wallet.address,
               LimitAmount: { currency, issuer: issuer.address, value: '1000000000' },
          };
          if (dryRun) return { Wallet: wallet.address, Status: '[dry-run] Would set trustline', ok: true };
          try {
               const response = await client.submitAndWait(tx, { wallet });
               const result = response.result.meta?.TransactionResult || 'unknown';
               return { Wallet: wallet.address, Status: result === 'tesSUCCESS' ? '✓ Trustline set' : '✗ Failed', Result: result, ok: result === 'tesSUCCESS' };
          } catch (error) {
               return { Wallet: wallet.address, Status: '✗ Failed', Result: formatError(error), ok: false };
          }
     });
     console.table(results);
     assertBatchSuccess(results, 'Trustline setup');
}

async function issueTokens(client, currency, issuer, destinations, totalTokens, dryRun) {
     const results = [];
     // Both payments use the issuer account. Submit sequentially so the second
     // transaction cannot race the issuer's sequence advancement.
     for (const destination of destinations) {
          if (dryRun) {
               results.push({ Destination: destination, Status: '[dry-run] Would issue', ok: true });
               continue;
          }
          const tx = {
               TransactionType: 'Payment',
               Account: issuer.address,
               Destination: destination,
               Amount: { currency, issuer: issuer.address, value: String(totalTokens) },
          };
          try {
               const response = await client.submitAndWait(tx, { wallet: issuer });
               const result = response.result.meta?.TransactionResult || 'unknown';
               results.push({ Destination: destination, Status: result === 'tesSUCCESS' ? '✓ Issued' : '✗ Failed', Result: result, ok: result === 'tesSUCCESS' });
          } catch (error) {
               results.push({ Destination: destination, Status: '✗ Failed', Result: formatError(error), ok: false });
          }
     }
     console.table(results);
     assertBatchSuccess(results, 'Token issuance');
}

// -----------------------------------------------------------------------------
// AMM and account diagnostics
// -----------------------------------------------------------------------------

async function checkAmm(client: xrpl.Client, issuer: xrpl.Wallet, currency: string) {
     try {
          const response = await client.request({
               command: 'amm_info',
               asset: { currency, issuer: issuer.address },
               asset2: { currency: 'XRP' },
               ledger_index: 'validated',
          });
          const amm = response?.result?.amm;
          if (!amm) {
               console.log('\n✓ No AMM exists for this pair.');
               return { exists: false, confirmed: true };
          }
          console.warn('\n🚨 AMM EXISTS for this pair. Offers may trade against AMM liquidity.');
          console.warn(`   AMM account: ${amm.account}`);
          const poolAmount = JSON.stringify(amm.amount).replace(/[A-F0-9]{40}/g, code => formatCurrencyCode(code));
          const poolAmount2 = JSON.stringify(amm.amount2).replace(/[A-F0-9]{40}/g, code => formatCurrencyCode(code));
          console.warn(`   Pool: ${poolAmount} / ${poolAmount2}`);
          console.warn('   tfPassive does not prevent an offer from trading with an AMM.');
          return { exists: true, confirmed: true, amm };
     } catch (error) {
          console.warn(`\n⚠ AMM check failed; absence of an AMM was NOT confirmed: ${formatError(error)}`);
          return { exists: null, confirmed: false, error };
     }
}

async function getAccountSnapshot(client: xrpl.Client, address: string) {
     const [infoResponse, linesResponse] = await Promise.all([client.request({ command: 'account_info', account: address, ledger_index: 'validated' }), client.request({ command: 'account_lines', account: address, ledger_index: 'validated' })]);
     return {
          account: infoResponse.result.account_data,
          lines: linesResponse.result.lines || [],
     };
}

async function checkBalances(client: xrpl.Client, hot: xrpl.Wallet, warm: xrpl.Wallet, currency: string) {
     const [hotSnapshot, warmSnapshot] = await Promise.all([getAccountSnapshot(client, hot.address), getAccountSnapshot(client, warm.address)]);
     const displayCurrency = formatCurrencyCode(currency);
     console.log('\n=== Pre-Offer Balances ===');
     console.table([
          {
               Wallet: 'Hot (Buy)',
               XRP: dropsToXrp(hotSnapshot.account.Balance).toFixed(2),
               [displayCurrency]: hotSnapshot.lines.find((line: any) => line.currency === currency)?.balance || '0',
          },
          {
               Wallet: 'Warm (Sell)',
               XRP: dropsToXrp(warmSnapshot.account.Balance).toFixed(2),
               [displayCurrency]: warmSnapshot.lines.find((line: any) => line.currency === currency)?.balance || '0',
          },
     ]);
     return { hotSnapshot, warmSnapshot };
}

async function getAllAccountOffers(client: xrpl.Client, address: string) {
     const allOffers: any[] = [];
     let marker;
     for (let page = 0; page < MAX_PAGES; page++) {
          const request: any = { command: 'account_offers', account: address, ledger_index: 'validated', limit: 400 };
          if (marker !== undefined) request.marker = marker;
          const response = await client.request(request);
          const result = (response.result as any);
          allOffers.push(...(result.offers || []));
          marker = result.marker;
          if (marker === undefined) return allOffers;
     }
     throw new Error(`account_offers pagination exceeded XRPL_MAX_PAGES=${MAX_PAGES} for ${address}.`);
}

async function checkExistingBook(client: xrpl.Client, issuer: xrpl.Wallet, currency: string) {
     try {
          const [bidOffers, askOffers] = await Promise.all([getAllBookOffers(client, { currency: 'XRP' }, { currency, issuer: issuer.address }), getAllBookOffers(client, { currency, issuer: issuer.address }, { currency: 'XRP' })]);
          const displayCurrency = formatCurrencyCode(currency);
          console.log(`\nExisting BID offers (XRP → ${displayCurrency}): ${bidOffers.length}`);
          console.log(`Existing ASK offers (${displayCurrency} → XRP): ${askOffers.length}`);
          return { bidOffers, askOffers };
     } catch (error) {
          console.error('Book check failed:', formatError(error));
          return { bidOffers: [], askOffers: [], error };
     }
}

async function getAllBookOffers(client: xrpl.Client, takerGets: any, takerPays: any) {
     const offers: any[] = [];
     let marker;
     for (let page = 0; page < MAX_PAGES; page++) {
          const request: any = {
               command: 'book_offers',
               taker_gets: takerGets,
               taker_pays: takerPays,
               ledger_index: 'validated',
               limit: 400,
          };
          if (marker !== undefined) request.marker = marker;
          const response = await client.request(request);
          const result = (response.result as any);
          offers.push(...(result.offers || []));
          marker = result.marker;
          if (marker === undefined) return offers;
     }
     throw new Error(`book_offers pagination exceeded XRPL_MAX_PAGES=${MAX_PAGES}.`);
}

// -----------------------------------------------------------------------------
// Offer creation — original ladder formulas intentionally retained
// -----------------------------------------------------------------------------

interface PriceRange {
     maxBuyPrice: number;
     minBuyPrice: number;
     minSellPrice: number;
     maxSellPrice: number;
     adjusted: boolean;
}

async function createBuyOffers(
     client: xrpl.Client,
     wallet: xrpl.Wallet,
     issuer: xrpl.Wallet,
     currency: string,
     steps: number,
     baseAmount: number,
     minPrice: number,
     dryRun: boolean,
     priceRange: PriceRange,
     reserveAvailable: number,
     offerFlags: number,
     domainId: string,
) {
     const { maxBuyPrice, minBuyPrice, minSellPrice } = priceRange;
     const displayCurrency = formatCurrencyCode(currency);
     console.log(`  Buy price range: ${minBuyPrice.toFixed(6)} - ${maxBuyPrice.toFixed(6)} XRP per ${displayCurrency}`);
     console.log(`  Maximum buy must remain below minimum sell: ${minSellPrice.toFixed(6)}`);

     const [accountInfo, existingOffers] = await Promise.all([client.request({ command: 'account_info', account: wallet.address, ledger_index: 'current' }), getAllAccountOffers(client, wallet.address)]);
     const startingSequence = accountInfo.result.account_data.Sequence;
     const existingBuyXrp = existingOffers.reduce((sum, offer) => {
          const gets = offer.taker_gets ?? offer.TakerGets;
          return sum + (typeof gets === 'string' ? dropsToXrp(gets) : 0);
     }, 0);
     const priceStep = steps > 1 ? (maxBuyPrice - minBuyPrice) / (steps - 1) : 0;
     const txs = [];
     const preview = [];
     let requiredXrp = 0;

     for (let index = 0; index < steps; index++) {
          const price = maxBuyPrice - index * priceStep;
          const tokenAmount = baseAmount * (1 + index * 0.1);
          const xrpAmount = tokenAmount * price;
          if (price >= minSellPrice) {
               preview.push({ '#': index + 1, Status: '⚠ Skipped', Token: tokenAmount.toFixed(2), Price: price.toFixed(6), Reason: 'Would cross minimum sell' });
               continue;
          }
          requiredXrp += xrpAmount;
          txs.push({
               TransactionType: 'OfferCreate',
               Account: wallet.address,
               Sequence: startingSequence + txs.length,
               Flags: offerFlags,
               TakerGets: xrpl.xrpToDrops(xrpAmount.toFixed(6)),
               TakerPays: { currency, issuer: issuer.address, value: tokenAmount.toFixed(6) },
               ...(offerFlags === xrpl.OfferCreateFlags.tfHybrid ? { DomainID: domainId } : {}),
          });
          preview.push({ '#': index + 1, Status: 'Pending', Token: `${tokenAmount.toFixed(2)} ${displayCurrency}`, Price: price.toFixed(6), XRP: `${xrpAmount.toFixed(6)} XRP` });
     }

     console.log('\nBuy offers to create:');
     console.table(preview);
     if (!txs.length) {
          console.log('  No valid buy offers.');
          return [];
     }
     const availableAfterExistingOffers = reserveAvailable - existingBuyXrp;
     console.log(`  XRP committed to existing buy offers: ${existingBuyXrp.toFixed(6)} XRP`);
     console.log(`  Estimated XRP committed to new offers: ${requiredXrp.toFixed(6)} XRP`);
     if (reserveAvailable !== undefined && requiredXrp > availableAfterExistingOffers) {
          throw new Error(`Hot wallet does not have enough XRP above estimated reserve. Required ${requiredXrp.toFixed(6)} XRP; available after existing offers ${availableAfterExistingOffers.toFixed(6)} XRP.`);
     }
     if (dryRun) {
          console.log(`  [dry-run] Would create ${txs.length} buy offers.`);
          return [];
     }
     const signed = await signAll(client, wallet, txs);
     return submitSignedConcurrent(client, signed, 'BUY');
}

async function createSellOffers(
     client: xrpl.Client,
     wallet: xrpl.Wallet,
     issuer: xrpl.Wallet,
     currency: string,
     steps: number,
     baseAmount: number,
     dryRun: boolean,
     priceRange: PriceRange,
     offerFlags: number,
     domainId: string,
) {
     const { minSellPrice, maxSellPrice, maxBuyPrice } = priceRange;
     const displayCurrency = formatCurrencyCode(currency);
     console.log(`  Sell price range: ${minSellPrice.toFixed(6)} - ${maxSellPrice.toFixed(6)} XRP per ${displayCurrency}`);
     console.log(`  Minimum sell must remain above maximum buy: ${maxBuyPrice.toFixed(6)}`);

     const [accountInfo, linesResponse, existingOffers] = await Promise.all([client.request({ command: 'account_info', account: wallet.address, ledger_index: 'current' }), client.request({ command: 'account_lines', account: wallet.address, ledger_index: 'validated' }), getAllAccountOffers(client, wallet.address)]);
     const startingSequence = accountInfo.result.account_data.Sequence;
     const trustlineBalance = Number(linesResponse.result.lines.find((line: any) => line.currency === currency && line.account === issuer.address)?.balance || 0);
     const alreadyOfferedTokens = existingOffers.reduce((sum, offer) => {
          const gets = offer.taker_gets ?? offer.TakerGets;
          if (!gets || typeof gets !== 'object' || gets.currency !== currency) return sum;
          if (gets.issuer && gets.issuer !== issuer.address) return sum;
          return sum + Number(gets.value || 0);
     }, 0);
     const tokenBalance = Math.max(0, trustlineBalance - alreadyOfferedTokens);
     const priceStep = steps > 1 ? (maxSellPrice - minSellPrice) / (steps - 1) : 0;
     const txs = [];
     const preview = [];
     let requiredTokens = 0;

     for (let index = 0; index < steps; index++) {
          const price = minSellPrice + index * priceStep;
          const tokenAmount = baseAmount * (1 + index * 0.5);
          const xrpAmount = tokenAmount * price;
          if (price <= maxBuyPrice) {
               preview.push({ '#': index + 1, Status: '⚠ Skipped', Token: tokenAmount.toFixed(2), Price: price.toFixed(6), Reason: 'Would cross maximum buy' });
               continue;
          }
          requiredTokens += tokenAmount;
          txs.push({
               TransactionType: 'OfferCreate',
               Account: wallet.address,
               Sequence: startingSequence + txs.length,
               Flags: offerFlags,
               TakerGets: { currency, issuer: issuer.address, value: tokenAmount.toFixed(6) },
               TakerPays: xrpl.xrpToDrops(xrpAmount.toFixed(6)),
               ...(offerFlags === xrpl.OfferCreateFlags.tfHybrid ? { DomainID: domainId } : {}),
          });
          preview.push({ '#': index + 1, Status: 'Pending', Token: `${tokenAmount.toFixed(2)} ${displayCurrency}`, Price: price.toFixed(6), XRP: `${xrpAmount.toFixed(6)} XRP` });
     }

     console.log('\nSell offers to create:');
     console.table(preview);
     console.log(`  Trustline balance ${displayCurrency}: ${trustlineBalance.toFixed(6)}`);
     console.log(`  Existing sell offers: ${alreadyOfferedTokens.toFixed(6)} ${displayCurrency}`);
     console.log(`  Available after existing offers: ${tokenBalance.toFixed(6)} ${displayCurrency}`);
     console.log(`  Required by new offers: ${requiredTokens.toFixed(6)} ${displayCurrency}`);
     if (requiredTokens > tokenBalance + 1e-9) {
          throw new Error(`Warm wallet token balance is insufficient. Required ${requiredTokens.toFixed(6)} ${currency}; available ${tokenBalance.toFixed(6)}.`);
     }
     if (!txs.length) {
          console.log('  No valid sell offers.');
          return [];
     }
     if (dryRun) {
          console.log(`  [dry-run] Would create ${txs.length} sell offers.`);
          return [];
     }
     const signed = await signAll(client, wallet, txs);
     return submitSignedConcurrent(client, signed, 'SELL');
}

// -----------------------------------------------------------------------------
// Offer cancellation
// -----------------------------------------------------------------------------

async function cancelAllOffers(client: xrpl.Client, wallet: xrpl.Wallet, dryRun: boolean, label = 'WALLET') {
     try {
          const offers = await getAllAccountOffers(client, wallet.address);
          if (!offers.length) {
               console.log(`  No open offers for ${label} (${wallet.address}).`);
               return [];
          }
          console.log(`  Found ${offers.length} open offers to cancel for ${label}.`);
          if (dryRun) {
               console.log(`  [dry-run] Would cancel ${offers.length} offers.`);
               return [];
          }
          const info = await client.request({ command: 'account_info', account: wallet.address, ledger_index: 'current' });
          const startingSequence = info.result.account_data.Sequence;
          const txs = offers.map((offer: any, index: number) => ({
               TransactionType: 'OfferCancel',
               Account: wallet.address,
               Sequence: startingSequence + index,
               OfferSequence: offer.seq,
          }));
          const signed = await signAll(client, wallet, txs);
          return await submitSignedConcurrent(client, signed, `CANCEL ${label}`);
     } catch (error) {
          console.error(`  ✗ Cancel error (${label}): ${formatError(error)}`);
          return [{ error }];
     }
}

// -----------------------------------------------------------------------------
// Reserve checks
// -----------------------------------------------------------------------------

async function getReserveRequirements(client: xrpl.Client) {
     const response = await client.request({ command: 'server_info' });
     const validated = response.result.info?.validated_ledger;
     const base = Number(validated?.reserve_base_xrp);
     const increment = Number(validated?.reserve_inc_xrp);
     if (!Number.isFinite(base) || !Number.isFinite(increment)) {
          throw new Error('Could not read reserve_base_xrp and reserve_inc_xrp from server_info.');
     }
     return { baseReserveXrp: base, ownerReserveXrp: increment };
}

async function checkReserveRequirement(client: xrpl.Client, wallet: xrpl.Wallet, numNewOffers = 0) {
     const [infoResponse, reserves] = await Promise.all([client.request({ command: 'account_info', account: wallet.address, ledger_index: 'current' }), getReserveRequirements(client)]);
     const account = infoResponse.result.account_data;
     const balance = dropsToXrp(account.Balance);
     const ownerCount = Number(account.OwnerCount || 0);
     const estimatedReserve = reserves.baseReserveXrp + (ownerCount + numNewOffers) * reserves.ownerReserveXrp;
     const available = balance - estimatedReserve;

     console.log(`\n=== Reserve Check ${wallet.address} ===`);
     console.log(`  Balance: ${balance.toFixed(6)} XRP`);
     console.log(`  OwnerCount: ${ownerCount}; planned offers: ${numNewOffers}`);
     console.log(`  Base reserve: ${reserves.baseReserveXrp} XRP; owner reserve: ${reserves.ownerReserveXrp} XRP`);
     console.log(`  Estimated reserve after offers: ${estimatedReserve.toFixed(6)} XRP`);
     console.log(`  Available above estimated reserve: ${available.toFixed(6)} XRP`);
     if (available <= 0) throw new Error('Insufficient XRP to meet the estimated reserve after placing the planned offers.');
     return available;
}

function dropsToXrp(value: string | number) {
     return Number(value) / 1_000_000;
}

// -----------------------------------------------------------------------------
// Order-book verification and reporting
// -----------------------------------------------------------------------------

async function debugOffers(client: xrpl.Client, wallet: xrpl.Wallet, label: string) {
     try {
          const offers = await getAllAccountOffers(client, wallet.address);
          console.log(`\n=== ${label} offers on ${wallet.address}: ${offers.length} ===`);
          if (!offers.length) return;
          console.table(
               offers.map((offer: any, index: number) => ({
                    '#': index + 1,
                    Sequence: offer.seq,
                    Quality: offer.quality,
                    TakerGets: formatLedgerAmount(offer.taker_gets ?? offer.TakerGets),
                    TakerPays: formatLedgerAmount(offer.taker_pays ?? offer.TakerPays),
               }))
          );
     } catch (error) {
          console.error('debugOffers failed:', formatError(error));
     }
}

function formatLedgerAmount(value: unknown) {
     if (typeof value === 'string') return `${dropsToXrp(value).toFixed(6)} XRP`;
     if (value && typeof value === 'object') {
          const amount = value as { value?: string | number; currency?: string };
          return `${amount.value} ${formatCurrencyCode(amount.currency)}`;
     }
     return '0';
}

function formatCurrencyCode(currency: string | undefined): string {
     if (!currency) return 'XRP';
     if (/^[A-Z0-9]{3}$/.test(currency)) return currency;
     if (/^[A-F0-9]{40}$/.test(currency)) {
          try {
               return xrpl.convertHexToString(currency).replace(/\0/g, '').trim();
          } catch {
               return currency;
          }
     }
     return currency;
}

async function assertBookNotCrossed(client: xrpl.Client, issuer: xrpl.Wallet, currency: string) {
     try {
          const [bids, asks] = await Promise.all([getAllBookOffers(client, { currency: 'XRP' }, { currency, issuer: issuer.address }), getAllBookOffers(client, { currency, issuer: issuer.address }, { currency: 'XRP' })]);
          if (!bids.length || !asks.length) {
               console.log('\nOrder book has only one side (or is empty); no cross detected.');
               return;
          }
          const bestBid = bestRate(bids[0], 'bid');
          const bestAsk = bestRate(asks[0], 'ask');
          if (bestBid >= bestAsk) console.error(`❌ Book crossed: best bid ${bestBid.toFixed(8)} >= best ask ${bestAsk.toFixed(8)} XRP.`);
          else console.log(`✓ Book not crossed — spread ${(bestAsk - bestBid).toFixed(8)} XRP.`);
     } catch (error) {
          console.error('assertBookNotCrossed failed:', formatError(error));
     }
}

function bestRate(offer: any, side: 'bid' | 'ask') {
     const gets = getOfferAmount(offer.taker_gets_funded ?? offer.taker_gets ?? offer.TakerGets);
     const pays = getOfferAmount(offer.taker_pays_funded ?? offer.taker_pays ?? offer.TakerPays);
     if (gets <= 0 || pays <= 0) return side === 'bid' ? 0 : Infinity;
     return side === 'bid' ? gets / pays : pays / gets;
}

async function generateReport(client: xrpl.Client, issuer: xrpl.Wallet, currency: string, tradeDepthXrp: number, format: string) {
     try {
          const [askOffers, bidOffers] = await Promise.all([getAllBookOffers(client, { currency, issuer: issuer.address }, { currency: 'XRP' }), getAllBookOffers(client, { currency: 'XRP' }, { currency, issuer: issuer.address })]);
          const displayCurrency = formatCurrencyCode(currency);
          console.log(`  ASK offers (${displayCurrency} → XRP): ${askOffers.length}`);
          console.log(`  BID offers (XRP → ${displayCurrency}): ${bidOffers.length}`);
          const report = {
               currency: displayCurrency,
               tradeDepthXRP: tradeDepthXrp,
               askMetrics: computeBookMetrics(askOffers, tradeDepthXrp, 'ask'),
               bidMetrics: computeBookMetrics(bidOffers, tradeDepthXrp, 'bid'),
          };
          if (format === 'json') console.log(JSON.stringify(report, null, 2));
          else printReportTable(report);
          return report;
     } catch (error) {
          console.warn('Report failed:', formatError(error));
          return null;
     }
}

function printReportTable(report: any) {
     console.log('\n=== Order Book Report ===');
     console.log(`Currency: ${report.currency}\n`);
     for (const [label, metrics] of [
          ['ASK', report.askMetrics],
          ['BID', report.bidMetrics],
     ]) {
          console.log(`--- ${label} ---`);
          console.table([
               {
                    side: label,
                    totalToken: metrics.totalToken.toFixed(6),
                    totalXRP: metrics.totalXRP.toFixed(6),
                    vwap: metrics.vwap.toFixed(8),
                    bestRate: metrics.bestRate.toFixed(8),
                    worstRate: metrics.worstRate.toFixed(8),
                    offers: metrics.offerCount,
                    insufficient: metrics.insufficientLiquidity ? 'Yes' : 'No',
                    volatility: metrics.volatility.toFixed(8),
               },
          ]);
     }
     console.log('========================\n');
}

function computeBookMetrics(offers: any[], tradeDepthXrp: number, side: 'bid' | 'ask') {
     let totalToken = 0;
     let totalXrp = 0;
     const rates = [];
     let remainingDepth = tradeDepthXrp;
     let depthToken = 0;
     let depthXrp = 0;

      for (const offer of offers) {
          const gets = getFundedGets(offer);
          const pays = getFundedPays(offer);
          if (gets <= 0 || pays <= 0) continue;

          const xrpAmount = side === 'bid' ? gets : pays;
          const tokenAmount = side === 'bid' ? pays : gets;
          if (xrpAmount <= 0 || tokenAmount <= 0) continue;

          totalToken += tokenAmount;
          totalXrp += xrpAmount;
          rates.push(xrpAmount / tokenAmount);

          // Measure whether the requested XRP depth is available, consuming
          // only the proportional part of the final offer when necessary.
          if (remainingDepth > 0) {
               const consumedXrp = Math.min(remainingDepth, xrpAmount);
               const consumedToken = tokenAmount * (consumedXrp / xrpAmount);
               depthXrp += consumedXrp;
               depthToken += consumedToken;
               remainingDepth -= consumedXrp;
          }
     }

     const mean = rates.length ? rates.reduce((sum, rate) => sum + rate, 0) / rates.length : 0;
     const variance = rates.length ? rates.reduce((sum, rate) => sum + (rate - mean) ** 2, 0) / rates.length : 0;
     const bestRateValue = rates.length ? rates.reduce((best, rate) => (side === 'bid' ? Math.max(best, rate) : Math.min(best, rate)), rates[0]) : 0;
     const worstRateValue = rates.length ? rates.reduce((worst, rate) => (side === 'bid' ? Math.min(worst, rate) : Math.max(worst, rate)), rates[0]) : 0;

     return {
          totalToken,
          totalXRP: totalXrp,
          vwap: totalToken > 0 ? totalXrp / totalToken : 0,
          bestRate: bestRateValue,
          worstRate: worstRateValue,
          volatility: Math.sqrt(variance),
          insufficientLiquidity: depthXrp + 1e-9 < tradeDepthXrp,
          requestedDepthXRP: tradeDepthXrp,
          availableDepthXRP: depthXrp,
          tokenAtRequestedDepth: depthToken,
          offerCount: rates.length,
     };
}

function getFundedGets(offer: any) {
     return getOfferAmount(offer.taker_gets_funded ?? offer.taker_gets ?? offer.TakerGets);
}

function getFundedPays(offer: any) {
     return getOfferAmount(offer.taker_pays_funded ?? offer.taker_pays ?? offer.TakerPays);
}

function getOfferAmount(value: unknown) {
     if (value == null) return 0;
     if (typeof value === 'string') {
          if (/^\d+$/.test(value)) return dropsToXrp(value);
          return Number(value) || 0;
     }
     if (typeof value === 'object') {
          const amount = value as { value?: string | number };
          if (amount.value !== undefined) return Number(amount.value) || 0;
     }
     return 0;
}

// -----------------------------------------------------------------------------
// Price ladder
// -----------------------------------------------------------------------------

function ensureNoCrossing(midPrice: number, spreadPercent: number, minPrice: number, maxPrice: number) {
     const halfSpread = spreadPercent / 200;
     let maxBuyPrice = midPrice * (1 - halfSpread);
     let minSellPrice = midPrice * (1 + halfSpread);
     let adjusted = false;

     if (!(maxBuyPrice < minSellPrice)) {
          const safeHalfSpread = Math.max(spreadPercent / 200, 0.025);
          maxBuyPrice = midPrice * (1 - safeHalfSpread);
          minSellPrice = midPrice * (1 + safeHalfSpread);
          adjusted = true;
     }

     // Preserve the original intent: use configured bounds while ensuring the
     // generated buy/sell ranges remain on their respective sides of mid-price.
     const minBuyPrice = Math.min(minPrice, maxBuyPrice * 0.5);
     const maxSellPrice = Math.max(maxPrice, minSellPrice * 1.5);
     if (!(minBuyPrice > 0 && minBuyPrice <= maxBuyPrice && maxSellPrice >= minSellPrice)) {
          throw new Error('Calculated price ladder is invalid. Check --midPrice, --spread, --minPrice and --maxPrice.');
     }

     return { maxBuyPrice, minBuyPrice, minSellPrice, maxSellPrice, adjusted };
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('/create_liquidity.ts')) {
     main().catch(error => {
          console.error('\nFatal error:', formatError(error));
          process.exitCode = 1;
     });
}


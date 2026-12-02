/**
 * XRPL Devnet Sponsorship (XLS-68) Test Harness
 *
 * Run:
 *   npx tsx sponsorship-harness.ts --dev --full-test
 *   npx tsx sponsorship-harness.ts --dev --status
 *
 * This harness covers:
 *   - Sponsored account creation (tfSponsorCreatedAccount)
 *   - Co-signed fee/reserve sponsorship (spfSponsorFee / spfSponsorReserve)
 *   - Pre-funded SponsorshipSet pool
 *   - SponsorshipTransfer (create / reassign / end)
 *
 * Sponsor amendment is Devnet-only as of this writing.
 */

import { Client, Wallet, PaymentFlags, SponsorFlags, SponsorshipTransferFlags, signAsSponsor, validate, decode } from 'xrpl';
import fs from 'node:fs';

const DEVNET_WS = 'wss://s.devnet.rippletest.net:51233';

const DEFAULTS = {
     feeAmount: '1000000', // 1 XRP in drops for pre-funded pool
     ownerCount: 5, // number of owner reserves to pre-fund
     maxFee: '1000', // max fee per tx from pool
};

type ArgValue = string | boolean;
type Args = Record<string, ArgValue>;

function parseArgs(argv = process.argv.slice(2)): Args {
     const result: Args = {};
     const valueFlags = new Set(['tx-blob', 'fee-amount', 'owner-count', 'max-fee', 'new-sponsor', 'sponsee', 'object-id', 'profile']);
     for (let i = 0; i < argv.length; i++) {
          const raw = argv[i];
          if (!raw.startsWith('-')) continue;
          const clean = raw.replace(/^-+/, '');
          const split = clean.indexOf('=');
          if (split >= 0) {
               result[clean.slice(0, split)] = clean.slice(split + 1);
          } else if (valueFlags.has(clean) && argv[i + 1] && !argv[i + 1].startsWith('-')) {
               result[clean] = argv[++i];
          } else {
               result[clean] = true;
          }
     }
     return result;
}

const args = parseArgs();
const has = (k: string) => args[k] === true || args[k] === 'true';
const value = (k: string, fb?: string) => (typeof args[k] === 'string' ? String(args[k]) : fb);

interface State {
     sponsorSeed?: string;
     sponsorAddress?: string;
     sponseeSeed?: string;
     sponseeAddress?: string;
     sponsorshipObjectId?: string;
     preauthId?: string;
     preparedTxBlob?: string;
     testFlags: Record<string, boolean>;
}

function loadState(file: string): State {
     if (!fs.existsSync(file)) return { testFlags: {} };
     return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function saveState(file: string, state: State) {
     fs.writeFileSync(file, JSON.stringify(state, null, 2));
}

function assertSuccess(response: any, label: string) {
     const code = response?.result?.meta?.TransactionResult;
     if (code !== 'tesSUCCESS') {
          throw new Error(`${label} failed: ${code}\n${JSON.stringify(response?.result?.meta ?? response, null, 2)}`);
     }
}

async function fundAndSave(client: Client, state: State, stateFile: string, role: 'sponsor' | 'sponsee') {
     // If --save-wallets is present and the corresponding seed already exists in state, reuse it directly
     if (has('save-wallets')) {
          const existingSeed = role === 'sponsor' ? state.sponsorSeed : state.sponseeSeed;
          const existingAddr = role === 'sponsor' ? state.sponsorAddress : state.sponseeAddress;

          if (existingSeed) {
               console.log(`♻️  Reusing existing ${role}: ${existingAddr}`);
               return Wallet.fromSeed(existingSeed);
          }
          // If --save-wallets is specified but the state has no record, fall through to create new
          console.warn(`⚠️  --save-wallets specified but no existing ${role} found in state. Creating new.`);
     }

     // Original logic: create new wallet and fund it
     const { wallet } = await client.fundWallet();
     if (role === 'sponsor') {
          state.sponsorSeed = wallet.seed!;
          state.sponsorAddress = wallet.address;
     } else {
          state.sponseeSeed = wallet.seed!;
          state.sponseeAddress = wallet.address;
     }
     saveState(stateFile, state);
     console.log(`✅ ${role}: ${wallet.address}`);
     return wallet;
}

function loadWallet(seed: string | undefined): Wallet {
     if (!seed) throw new Error('Missing wallet seed. Run with --create-sponsee or --full-test first.');
     return Wallet.fromSeed(seed);
}

async function main() {
     if (has('help')) {
          console.log(`
XRPL Devnet Sponsorship (XLS-68) Harness
=========================================
--dev                    Connect to Devnet (default)
--full-test              Run end-to-end co-signed sponsorship test
--create-sponsee         Create a new zero-XRP sponsee account (sponsored by sponsor)
--prepare-sponsee-tx     Sponsee prepares a DepositPreauth tx for sponsor co-sign
--cosign                 Sponsor co-signs the prepared tx (requires --tx-blob or state)
--create-pool            Sponsor creates pre-funded SponsorshipSet pool
--sponsee-use-pool       Sponsee submits a sponsored tx using the pre-funded pool
--transfer-sponsorship   Transfer sponsorship to --new-sponsor <address>
--end-sponsorship        End sponsorship (sponsor exits)
--status                 Show saved state
--reset-state            Clear local state file
--fee-amount <drops>     Pre-funded pool fee budget (default: ${DEFAULTS.feeAmount})
--owner-count <n>        Pre-funded owner reserves (default: ${DEFAULTS.ownerCount})
--max-fee <drops>        Max fee per tx from pool (default: ${DEFAULTS.maxFee})
--new-sponsor <addr>     New sponsor address for transfer
--sponsee <addr>         Sponsee address (defaults to saved)
--object-id <hex>        Ledger object ID for sponsorship transfer
--profile <name>         Isolate state file, e.g. --profile test1
--save-wallets           Save generated wallets in state for reuse (Devnet only)

# Sponsee independently initiates a transaction (requiring Sponsor co-signing)
npx tsx sponsorship-harness.ts --dev --prepare-sponsee-tx

# Sponsor co-signs a prepared transaction
npx tsx sponsorship-harness.ts --dev --cosign --tx-blob <blob>

# Create a pre-funded pool (Sponsor pre-funds fees/reserves)
npx tsx sponsorship-harness.ts --dev --create-pool --fee-amount 1000000 --owner-count 5

# Sponsee uses a pre-funded pool to send a transaction (no Sponsor co-signing required)
npx tsx sponsorship-harness.ts --dev --sponsee-use-pool

# Transfer sponsorship (Sponsor A → Sponsor B)
npx tsx sponsorship-harness.ts --dev --transfer-sponsorship --new-sponsor <address>

# End sponsorship
npx tsx sponsorship-harness.ts --dev --end-sponsorship

# View status
npx tsx sponsorship-harness.ts --dev --status

# Reset local state (does not affect the ledger)
npx tsx sponsorship-harness.ts --dev --reset-state
`);
          return;
     }

     const profile = value('profile');
     const suffix = profile ? `.${profile}` : '';
     const stateFile = `sponsorship-state${suffix}.json`;

     if (has('reset-state')) {
          saveState(stateFile, { testFlags: {} });
          console.log(`Reset ${stateFile}. Files kept; no ledger changes.`);
          return;
     }

     const client = new Client(DEVNET_WS);
     await client.connect();
     console.log(`Connected to Devnet. State file: ${stateFile}`);

     try {
          const state = loadState(stateFile);

          if (has('status')) {
               console.log(JSON.stringify(state, null, 2));
               return;
          }

          // ---- Full test -------------------------------------------------------
          if (has('full-test')) {
               console.log('\n=== Creating sponsor and sponsee ===');
               const sponsor = await fundAndSave(client, state, stateFile, 'sponsor');

               let sponsee: Wallet;
               if (has('save-wallets') && state.sponseeSeed) {
                    sponsee = Wallet.fromSeed(state.sponseeSeed);
                    console.log(`♻️  Reusing existing sponsee: ${sponsee.address}`);
               } else {
                    sponsee = Wallet.generate();
                    state.sponseeSeed = sponsee.seed!;
                    state.sponseeAddress = sponsee.address;
                    saveState(stateFile, state);
                    console.log(`Sponsee (zero XRP): ${sponsee.address}`);
               }

               console.log('\n=== Sponsor creates sponsee account (tfSponsorCreatedAccount) ===');
               const createAccountTx = {
                    TransactionType: 'Payment' as const,
                    Account: sponsor.address,
                    Destination: sponsee.address,
                    Amount: '1',
                    Flags: PaymentFlags.tfSponsorCreatedAccount,
               };
               validate(createAccountTx);
               const createRes = await client.submitAndWait(createAccountTx, { wallet: sponsor, autofill: true });
               assertSuccess(createRes, 'CreateAccount');
               const accountNode = (createRes.result.meta as any)?.AffectedNodes?.find((n: any) => n.CreatedNode?.LedgerEntryType === 'AccountRoot')?.CreatedNode;
               console.log(`Account created. Reserve sponsored by: ${accountNode?.NewFields?.Sponsor}`);

               console.log('\n=== Sponsee prepares DepositPreauth (sponsored fee + reserve) ===');
               const depositPreauthTx = {
                    TransactionType: 'DepositPreauth' as const,
                    Account: sponsee.address,
                    Authorize: sponsor.address,
                    Sponsor: sponsor.address,
                    SponsorFlags: SponsorFlags.spfSponsorFee | SponsorFlags.spfSponsorReserve,
               };
               validate(depositPreauthTx);
               const prepared = await client.autofill(depositPreauthTx);
               const sponseeSigned = sponsee.sign(prepared);
               state.preparedTxBlob = sponseeSigned.tx_blob;
               saveState(stateFile, state);
               console.log(`Sponsee signed. Tx blob saved to state.`);

               console.log('\n=== Sponsor co-signs ===');
               const sponsorSigned = signAsSponsor(sponsor, state.preparedTxBlob);
               const submitRes = await client.submitAndWait(sponsorSigned.tx_blob);
               assertSuccess(submitRes, 'Sponsored DepositPreauth');

               const preauthNode = (submitRes.result.meta as any)?.AffectedNodes?.find((n: any) => n.CreatedNode?.LedgerEntryType === 'DepositPreauth')?.CreatedNode;
               if (preauthNode) {
                    state.preauthId = preauthNode.LedgerIndex;
                    saveState(stateFile, state);
                    console.log(`DepositPreauth ID: ${preauthNode.LedgerIndex}`);
                    console.log(`Reserve sponsored by: ${preauthNode.NewFields?.Sponsor}`);
               }

               console.log(`\n✅ Full test complete. Hash: ${submitRes.result.hash}`);
               state.testFlags.fullTestDone = true;
               saveState(stateFile, state);
               return;
          }

          // ---- Create sponsee account -----------------------------------------
          if (has('create-sponsee')) {
               const sponsor = loadWallet(state.sponsorSeed);
               const sponsee = Wallet.generate();
               state.sponseeSeed = sponsee.seed!;
               state.sponseeAddress = sponsee.address;
               saveState(stateFile, state);

               const tx = {
                    TransactionType: 'Payment' as const,
                    Account: sponsor.address,
                    Destination: sponsee.address,
                    Amount: '1',
                    Flags: PaymentFlags.tfSponsorCreatedAccount,
               };
               validate(tx);
               const res = await client.submitAndWait(tx, { wallet: sponsor, autofill: true });
               assertSuccess(res, 'CreateAccount');
               console.log(`✅ Sponsee account created: ${sponsee.address}`);
               return;
          }

          // ---- Prepare sponsee tx ---------------------------------------------
          if (has('prepare-sponsee-tx')) {
               const sponsee = loadWallet(state.sponseeSeed);
               const sponsor = loadWallet(state.sponsorSeed);

               const tx = {
                    TransactionType: 'DepositPreauth' as const,
                    Account: sponsee.address,
                    Authorize: sponsor.address,
                    Sponsor: sponsor.address,
                    SponsorFlags: SponsorFlags.spfSponsorFee | SponsorFlags.spfSponsorReserve,
               };
               validate(tx);
               const prepared = await client.autofill(tx);
               const signed = sponsee.sign(prepared);
               state.preparedTxBlob = signed.tx_blob;
               saveState(stateFile, state);
               console.log(`✅ Prepared tx blob saved. Sponsor can now run --cosign.`);
               return;
          }

          // ---- Sponsor co-signs ------------------------------------------------
          if (has('cosign')) {
               const sponsor = loadWallet(state.sponsorSeed);
               const blob = value('tx-blob') ?? state.preparedTxBlob;
               if (!blob) throw new Error('No tx blob. Run --prepare-sponsee-tx first or pass --tx-blob.');

               const signed = signAsSponsor(sponsor, blob);
               const res = await client.submitAndWait(signed.tx_blob);
               assertSuccess(res, 'Cosigned transaction');
               console.log(`✅ Co-signed tx submitted: ${res.result.hash}`);

               const preauthNode = (res.result.meta as any)?.AffectedNodes?.find((n: any) => n.CreatedNode?.LedgerEntryType === 'DepositPreauth')?.CreatedNode;
               if (preauthNode) {
                    state.preauthId = preauthNode.LedgerIndex;
                    saveState(stateFile, state);
               }
               return;
          }

          // ---- Create pre-funded pool -----------------------------------------
          if (has('create-pool')) {
               const sponsor = loadWallet(state.sponsorSeed);
               const sponseeAddr = value('sponsee') ?? state.sponseeAddress;
               if (!sponseeAddr) throw new Error('Need --sponsee <address> or run --full-test first.');

               // NOTE: On current Devnet, SponsorshipSet may not be finalized in xrpl.js.
               // This uses the documented field names: FeeAmountDelta, RemainingOwnerCountDelta.
               const tx: any = {
                    TransactionType: 'SponsorshipSet',
                    Account: sponsor.address,
                    Sponsee: sponseeAddr,
                    FeeAmountDelta: value('fee-amount', DEFAULTS.feeAmount),
                    RemainingOwnerCountDelta: Number(value('owner-count', String(DEFAULTS.ownerCount))),
                    MaxFee: value('max-fee', DEFAULTS.maxFee),
               };
               console.log('SponsorshipSet tx:', tx);
               validate(tx);
               const res = await client.submitAndWait(tx, { wallet: sponsor, autofill: true });
               assertSuccess(res, 'SponsorshipSet');

               const node = (res.result.meta as any)?.AffectedNodes?.find((n: any) => n.CreatedNode?.LedgerEntryType === 'Sponsorship')?.CreatedNode;
               if (node) {
                    state.sponsorshipObjectId = node.LedgerIndex;
                    saveState(stateFile, state);
                    console.log(`✅ Pre-funded pool created. Object ID: ${node.LedgerIndex}`);
               }
               return;
          }

          // ---- Sponsee uses pre-funded pool -----------------------------------
          if (has('sponsee-use-pool')) {
               const sponsee = loadWallet(state.sponseeSeed);
               const sponsor = loadWallet(state.sponsorSeed);

               const tx = {
                    TransactionType: 'DepositPreauth' as const,
                    Account: sponsee.address,
                    Authorize: sponsor.address,
                    Sponsor: sponsor.address,
                    SponsorFlags: SponsorFlags.spfSponsorFee,
                    // No SponsorSignature needed if pre-funded pool exists
               };
               validate(tx);
               const res = await client.submitAndWait(tx, { wallet: sponsee, autofill: true });
               assertSuccess(res, 'Sponsee pool tx');
               console.log(`✅ Sponsee used pre-funded pool. Hash: ${res.result.hash}`);
               return;
          }

          // ---- Transfer sponsorship -------------------------------------------
          if (has('transfer-sponsorship')) {
               const sponsee = loadWallet(state.sponseeSeed);
               const newSponsorAddr = value('new-sponsor');
               if (!newSponsorAddr) throw new Error('--transfer-sponsorship requires --new-sponsor <address>.');
               if (!state.preauthId) throw new Error('No preauthId in state. Run --full-test or --prepare-sponsee-tx first.');

               const tx = {
                    TransactionType: 'SponsorshipTransfer' as const,
                    Account: sponsee.address,
                    ObjectID: state.preauthId,
                    Sponsor: newSponsorAddr,
                    SponsorFlags: SponsorFlags.spfSponsorReserve,
                    Flags: SponsorshipTransferFlags.tfSponsorshipCreate,
               };
               validate(tx);
               const prepared = await client.autofill(tx);
               const sponseeSigned = sponsee.sign(prepared);

               // New sponsor must co-sign to accept
               const newSponsor = Wallet.fromSeed(''); // placeholder; in practice load from --new-sponsor-seed
               throw new Error('Transfer requires new sponsor seed. Add --new-sponsor-seed or use UI flow.');
          }

          // ---- End sponsorship ------------------------------------------------
          if (has('end-sponsorship')) {
               const sponsor = loadWallet(state.sponsorSeed);
               if (!state.preauthId) throw new Error('No preauthId in state.');

               const tx = {
                    TransactionType: 'SponsorshipTransfer' as const,
                    Account: sponsor.address,
                    ObjectID: state.preauthId,
                    Sponsee: state.sponseeAddress,
                    Flags: SponsorshipTransferFlags.tfSponsorshipEnd,
               };
               validate(tx);
               const res = await client.submitAndWait(tx, { wallet: sponsor, autofill: true });
               assertSuccess(res, 'SponsorshipTransfer end');
               console.log(`✅ Sponsorship ended for object ${state.preauthId}. Hash: ${res.result.hash}`);
               return;
          }

          // Default: no operation
          console.log('No operation specified. Use --help for usage.');
     } finally {
          if (client.isConnected()) await client.disconnect();
     }
}

main().catch(err => {
     console.error('Script failed:', err?.message ?? err);
     if (err?.data) console.error('Data:', JSON.stringify(err.data, null, 2));
     process.exitCode = 1;
});

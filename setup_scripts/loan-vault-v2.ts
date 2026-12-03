/**
 * XRPL Devnet / Testnet Vault / Loan Broker / Loan test harness
 *
 * Run:
 *   npx tsx loan-vault-v2.ts --dev --full-test
 *   npx tsx loan-vault-v2.ts --test --full-test
 *
 * Environment selection:
 *   --dev      Use XRPL Devnet  (wss://s.devnet.rippletest.net:51233)
 *   --test     Use XRPL Testnet (wss://s.altnet.rippletest.net:51233)
 *   Default: devnet.
 *
 * Each environment has its own wallet/state files so they never collide:
 *   devnet  -> wallets.devnet.json  , vault-setup.devnet.json
 *   testnet -> wallets.testnet.json , vault-setup.testnet.json
 *
 * Existing legacy wallets.json / vault-setup.json are NOT auto-migrated to the
 * per-env filenames. If you want to reuse old devnet state, copy them once:
 *   cp wallets.json wallets.devnet.json
 *   cp vault-setup.json vault-setup.devnet.json
 *
 * This script is for XRPL Devnet / Testnet testing only.
 */

import { Client, Wallet, convertStringToHex, encodeMPTokenMetadata, MPTokenIssuanceCreateFlags, VaultWithdrawalPolicy, validate, signLoanSetByCounterparty, decode, LoanSet } from 'xrpl';
import * as xrpl from 'xrpl';
import fs from 'node:fs';
import type { Amount, MPTAmount } from 'xrpl';

// ---------------------------------------------------------------------------
// Environment configuration
// ---------------------------------------------------------------------------

const DEVNET_WS = 'wss://s.devnet.rippletest.net:51233';
const TESTNET_WS = 'wss://s.altnet.rippletest.net:51233';
const MANAGEMENT_FEE_RATE = 1000;
const TF_LOAN_PAY_FULL = 0x00020000;
const TF_LOAN_LATE_PAYMENT = 0x00040000;
const TF_LOAN_DEFAULT = 0x00010000;
const TF_LOAN_IMPAIR = 0x00020000;
const TF_LOAN_UNIMPAIR = 0x00040000;

const DEFAULTS = {
     assetMintDepositor: '200000',
     assetMintBorrower: '100000',
     vaultDeposit: '5000',
     vaultWithdraw: '50',
     vaultClawback: '1',
     coverDeposit: '20000',
     principalRequested: '100',
     interestRate: 500,
     paymentTotal: 12,
     paymentInterval: 2592000,
     gracePeriod: 604800,
     originationFee: '10',
     serviceFee: '1',
};

type EnvName = 'devnet' | 'testnet';

interface EnvConfig {
     name: EnvName;
     ws: string;
     walletFile: string;
     stateFile: string;
}

// ---------------------------------------------------------------------------
// Argument parsing
// ---------------------------------------------------------------------------

type ArgValue = string | boolean;
type Args = Record<string, ArgValue>;
type AssetType = 'mpt' | 'xrp' | 'iou';

function parseArgs(argv = process.argv.slice(2)): Args {
     const result: Args = {};
     const valueFlags = new Set(['pay-installments', 'pay-amount', 'loan-id', 'vault-id', 'borrower', 'new-borrower', 'principal', 'interest-rate', 'payment-total', 'payment-interval', 'grace-period', 'origination-fee', 'service-fee', 'cover-amount', 'mint', 'vault-deposit', 'vault-withdraw', 'vault-clawback', 'vault-clawback-holder', 'vault-kind', 'profile', 'cover-withdraw', 'cover-clawback', 'copy-wallets-from', 'asset-type', 'iou-currency', 'iou-issuer', 'scale']);
     for (let i = 0; i < argv.length; i++) {
          const raw = argv[i];
          if (!raw.startsWith('-')) continue;
          const clean = raw.replace(/^-+/, '');
          const split = clean.indexOf('=');
          if (split >= 0) {
               const key = clean.slice(0, split);
               const v = clean.slice(split + 1);
               result[key] = v.toLowerCase() === 'true' ? true : v.toLowerCase() === 'false' ? false : v;
          } else if (valueFlags.has(clean) && argv[i + 1] && !argv[i + 1].startsWith('-')) {
               result[clean] = argv[++i];
          } else {
               result[clean] = true;
          }
     }
     return result;
}

const args = parseArgs();
const has = (key: string) => args[key] === true || args[key] === 'true';
const value = (key: string, fallback?: string) => (typeof args[key] === 'string' ? String(args[key]) : fallback);
const numberArg = (key: string, fallback: number) => {
     const raw = value(key);
     if (raw === undefined) return fallback;
     const n = Number(raw);
     if (!Number.isSafeInteger(n) || n < 0) throw new Error(`--${key} must be a non-negative integer.`);
     return n;
};

function resolveEnv(): EnvConfig {
     const dev = has('dev');
     const test = has('test');
     if (dev && test) throw new Error('Choose one environment: --dev or --test (not both).');

     const profile = value('profile');
     if (profile !== undefined && !/^[A-Za-z0-9_-]+$/.test(profile)) {
          throw new Error('--profile must contain only letters, digits, "_" or "-".');
     }
     const suffix = profile ? `.${profile}` : '';

     const base = test ? { name: 'testnet' as const, ws: TESTNET_WS } : { name: 'devnet' as const, ws: DEVNET_WS };

     return {
          ...base,
          walletFile: `wallets.${base.name}${suffix}.json`,
          stateFile: `vault-setup.${base.name}${suffix}.json`,
     };
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface WalletRecord {
     address: string;
     seed: string;
}

interface WalletFile {
     vaultOwner: WalletRecord;
     depositor: WalletRecord;
     borrower?: WalletRecord; // legacy single-borrower format
     borrowers?: Record<string, WalletRecord>;
     iouIssuer?: WalletRecord;
}

interface LoanRecord {
     loanID: string;
     borrowerAddress: string;
     borrowerKey: string;
     principalRequested?: string;
     createdAt: string;
     status: 'open' | 'settled' | 'deleted' | 'unknown';

     ledger?: LoanLedgerSnapshot;
     paymentHistory?: PaymentEntry[];
}

interface LoanLedgerSnapshot {
     asOf: string;
     ledgerIndex?: number;
     periodicPayment?: string;
     paymentRemaining?: number;
     paymentTotal?: number;
     totalValueOutstanding?: string;
     principalOutstanding?: string;
     principalRequested?: string;
     interestRate?: number;
     loanOriginationFee?: string;
     loanServiceFee?: string;
     startDate?: number;
     nextPaymentDueDate?: number;
     gracePeriod?: number;
     paymentInterval?: number;
     flags?: number;
     summary?: string;
}

interface PaymentEntry {
     at: string;
     txHash?: string;
     amount: string; // MPT base units
     kind: 'installment' | 'partial' | 'full';
     ledgerIndexBefore?: number;
     ledgerIndexAfter?: number;
     outstandingBefore?: string;
     outstandingAfter?: string;
}

interface VaultSetup {
     vaultID?: string;
     assetMPTIssuanceId?: string;
     shareMPTIssuanceId?: string;
     vaultOwnerAddress?: string;
     vaultPseudoAccount?: string;
     subscriptionDate?: number;
     redemptionDate?: number;
     loanBrokerID?: string;
     loans: LoanRecord[];
     loanID?: string; // legacy convenience pointer to newest loan
     testState: Record<string, boolean>;
}

interface RuntimeWallets {
     vaultOwner: Wallet;
     depositor: Wallet;
     borrowers: Record<string, Wallet>;
     iouIssuer?: Wallet;
}

// ---------------------------------------------------------------------------
// File I/O (environment-aware)
// ---------------------------------------------------------------------------

function copyWalletsFrom(env: EnvConfig, sourceProfile?: string): void {
     // "default" and "closed" both mean the non-profiled file
     const isDefault = !sourceProfile || sourceProfile === 'default' || sourceProfile === 'closed';

     const sourceSuffix = isDefault ? '' : `.${sourceProfile}`;
     const sourceFile = `wallets.${env.name}${sourceSuffix}.json`;

     if (!fs.existsSync(sourceFile)) {
          throw new Error(`Source wallet file not found: ${sourceFile}`);
     }
     if (sourceFile === env.walletFile) {
          console.log('Source and destination wallet files are the same; nothing to copy.');
          return;
     }

     fs.copyFileSync(sourceFile, env.walletFile);
     console.log(`✅ Copied wallets: ${sourceFile} → ${env.walletFile}`);
}

function loadState(stateFile: string): VaultSetup {
     if (!fs.existsSync(stateFile)) {
          return { loans: [], testState: {} };
     }
     const raw = JSON.parse(fs.readFileSync(stateFile, 'utf8')) as Partial<VaultSetup>;
     const loans = Array.isArray(raw.loans) ? raw.loans : [];
     if (raw.loanID && !loans.some(x => x.loanID === raw.loanID)) {
          loans.push({
               loanID: raw.loanID,
               borrowerAddress: '',
               borrowerKey: 'default',
               createdAt: new Date().toISOString(),
               status: 'open',
          });
     }
     return { ...raw, loans, testState: raw.testState ?? {} };
}

function saveState(stateFile: string, state: VaultSetup): void {
     fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
}

function loadWalletFile(walletFile: string): WalletFile {
     if (!fs.existsSync(walletFile)) {
          throw new Error(`${walletFile} not found. Run without --save-wallets first to generate and fund wallets.`);
     }
     const file = JSON.parse(fs.readFileSync(walletFile, 'utf8')) as WalletFile;
     if (!file.vaultOwner?.seed || !file.depositor?.seed) {
          throw new Error(`${walletFile} must contain vaultOwner and depositor seeds.`);
     }
     file.borrowers ??= {};
     if (file.borrower?.seed && !file.borrowers.default) file.borrowers.default = file.borrower;
     return file;
}

function saveWalletFile(walletFile: string, file: WalletFile): void {
     fs.writeFileSync(walletFile, JSON.stringify(file, null, 2));
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function getAssetContext(state: VaultSetup) {
     const assetType = ((state as any).assetType ?? value('asset-type', 'mpt')) as AssetType;
     const iouCurrency = (state as any).iouCurrency as string | undefined;
     const iouIssuer = (state as any).iouIssuer as string | undefined;
     return { assetType, iouCurrency, iouIssuer };
}

function encodeCurrency(code: string): string {
     if (code.length <= 3) return code.toUpperCase();
     // Pad to 20 bytes, then hex
     const hex = convertStringToHex(code).toUpperCase();
     return hex.padEnd(40, '0').slice(0, 40);
}

function buildAmount(assetType: AssetType, value: string, mptId?: string, currency?: string, issuer?: string): string | { mpt_issuance_id: string; value: string } | { currency: string; issuer: string; value: string } {
     if (assetType === 'xrp') {
          return value; // drops
     }
     if (assetType === 'mpt') {
          if (!mptId) throw new Error('mptId is required for MPT amounts');
          return { mpt_issuance_id: mptId, value };
     }
     if (!currency || !issuer) throw new Error('currency and issuer are required for IOU amounts');
     const encodedCurrency = encodeCurrency(currency);
     return { currency: encodedCurrency, issuer, value };
}

function txResult(response: any): string | undefined {
     return response?.result?.meta?.TransactionResult;
}

function assertSuccess(response: any, label: string): void {
     const code = txResult(response);
     if (code !== 'tesSUCCESS') {
          throw new Error(`${label} failed: ${code ?? 'missing TransactionResult'}\n` + JSON.stringify(response?.result?.meta ?? response, null, 2));
     }
}

async function getAssetScale(client: Client, assetID: string): Promise<number> {
     try {
          const r = await client.request({
               command: 'ledger_entry',
               mpt_issuance: assetID,
               ledger_index: 'validated',
          });
          return Number((r.result as any).node?.AssetScale ?? 6);
     } catch {
          return 6;
     }
}

/**
 * Convert a decimal amount (as string or number) to MPT base units (integer).
 * Uses ceiling rounding when requested (needed for PeriodicPayment).
 */
function toBaseUnits(decimalAmount: string | number, scale: number, ceiling = false): number {
     const factor = 10 ** scale;
     const n = Number(decimalAmount) * factor;
     const result = ceiling ? Math.ceil(n - 1e-10) : Math.round(n);
     if (!Number.isSafeInteger(result) || result < 0) {
          throw new Error(`Invalid base-unit amount computed from ${decimalAmount} at scale ${scale}: ${result}`);
     }
     return result;
}

function formatDecimal(baseUnits: number, scale: number): string {
     return (baseUnits / 10 ** scale).toFixed(scale);
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// ---------------------------------------------------------------------------
// Wallets
// ---------------------------------------------------------------------------

async function setupWallets(client: Client, create: boolean, walletFile: string): Promise<RuntimeWallets> {
     let file: WalletFile;
     if (create && !has('save-wallets') && !has('pay-only')) {
          const vaultOwner = Wallet.generate();
          const depositor = Wallet.generate();
          const borrower = Wallet.generate();
          const iouIssuer = Wallet.generate();

          // Fund all three in parallel
          await Promise.all([client.fundWallet(vaultOwner), client.fundWallet(depositor), client.fundWallet(borrower), client.fundWallet(iouIssuer)]);

          file = {
               vaultOwner: { address: vaultOwner.address, seed: vaultOwner.seed! },
               depositor: { address: depositor.address, seed: depositor.seed! },
               borrowers: { default: { address: borrower.address, seed: borrower.seed! } },
               iouIssuer: { address: iouIssuer.address, seed: iouIssuer.seed! },
          };
          saveWalletFile(walletFile, file);
          console.log(`✅ Generated and funded wallets → ${walletFile}`);
     } else {
          console.log(`Loading wallets from ${walletFile}`);
          file = loadWalletFile(walletFile);
     }

     const vaultOwner = Wallet.fromSeed(file.vaultOwner.seed);
     const depositor = Wallet.fromSeed(file.depositor.seed);
     const borrowers: Record<string, Wallet> = {};
     for (const [key, record] of Object.entries(file.borrowers ?? {})) {
          if (record?.seed) borrowers[key] = Wallet.fromSeed(record.seed);
     }
     if (Object.keys(borrowers).length === 0 && file.borrower?.seed) {
          borrowers.default = Wallet.fromSeed(file.borrower.seed);
     }
     if (Object.keys(borrowers).length === 0 && create) {
          const borrower = Wallet.generate();
          await client.fundWallet(borrower);
          borrowers.default = borrower;
          file.borrowers = { default: { address: borrower.address, seed: borrower.seed! } };
          saveWalletFile(walletFile, file);
     }
     if (Object.keys(borrowers).length === 0) {
          throw new Error('No borrower wallet found. Create one first or add borrowers to the wallet file.');
     }
     let iouIssuer: Wallet | undefined;
     if (file.iouIssuer?.seed) {
          iouIssuer = Wallet.fromSeed(file.iouIssuer.seed);
     } else if (create) {
          const w = Wallet.generate();
          await client.fundWallet(w);
          file.iouIssuer = { address: w.address, seed: w.seed! };
          saveWalletFile(walletFile, file);
          iouIssuer = w;
     }
     return { vaultOwner, depositor, iouIssuer, borrowers };
}

function persistNewBorrower(wallets: RuntimeWallets, key: string, wallet: Wallet, walletFile: string): void {
     const file = loadWalletFile(walletFile);
     file.borrowers ??= {};
     file.borrowers[key] = { address: wallet.address, seed: wallet.seed! };
     saveWalletFile(walletFile, file);
     wallets.borrowers[key] = wallet;
}

async function addBorrower(client: Client, wallets: RuntimeWallets, key: string, walletFile: string): Promise<Wallet> {
     if (wallets.borrowers[key]) return wallets.borrowers[key];
     const wallet = Wallet.generate();
     await client.fundWallet(wallet);
     persistNewBorrower(wallets, key, wallet, walletFile);
     console.log(`✅ Created borrower wallet "${key}": ${wallet.address}`);
     return wallet;
}

function borrowerKeyFromArgs(wallets: RuntimeWallets): string {
     const requested = value('borrower', 'default')!;
     if (!wallets.borrowers[requested]) {
          throw new Error(`Borrower "${requested}" is not in the wallet file. Use --new-borrower <key> to create one.`);
     }
     return requested;
}

function getLoan(state: VaultSetup, id?: string): LoanRecord {
     const selected = id ?? state.loans[state.loans.length - 1]?.loanID;
     if (!selected) throw new Error('No loan ID is recorded. Create a loan first or specify --loan-id.');
     const loan = state.loans.find(x => x.loanID === selected);
     if (!loan) throw new Error(`Loan ${selected} is not recorded in the state file.`);
     return loan;
}

function getBorrowerForLoan(wallets: RuntimeWallets, loan: LoanRecord): Wallet {
     const wallet = wallets.borrowers[loan.borrowerKey];
     if (!wallet) {
          throw new Error(`Borrower wallet "${loan.borrowerKey}" required by loan ${loan.loanID} is missing.`);
     }
     return wallet;
}

// ---------------------------------------------------------------------------
// MPT / Vault / Broker creation
// ---------------------------------------------------------------------------

async function createAssetMPT(client: Client, issuer: Wallet): Promise<string> {
     const tx = {
          TransactionType: 'MPTokenIssuanceCreate' as const,
          Account: issuer.address,
          AssetScale: 6,
          Flags: MPTokenIssuanceCreateFlags.tfMPTCanTransfer | MPTokenIssuanceCreateFlags.tfMPTCanClawback | MPTokenIssuanceCreateFlags.tfMPTCanTrade | MPTokenIssuanceCreateFlags.tfMPTCanEscrow | MPTokenIssuanceCreateFlags.tfMPTCanLock,
          MPTokenMetadata: encodeMPTokenMetadata({
               ticker: 'DEMO',
               name: 'Demo Asset',
               desc: 'Test asset for lending / vault demo',
               icon: 'https://example.com/demo.png',
               asset_class: 'defi',
               issuer_name: 'Test Issuer',
          }),
     };
     console.log('Create Asset tx:', tx);
     const response = await client.submitAndWait(tx, { wallet: issuer, autofill: true });
     assertSuccess(response, 'MPTokenIssuanceCreate');
     const id = (response.result.meta as any)?.mpt_issuance_id;
     if (!id) throw new Error('MPT issuance ID missing from transaction metadata.');
     return id;
}

async function authorizeMPT(client: Client, holder: Wallet, id: string, label: string): Promise<void> {
     const response = await client.submitAndWait(
          {
               TransactionType: 'MPTokenAuthorize',
               Account: holder.address,
               MPTokenIssuanceID: id,
          },
          { wallet: holder, autofill: true }
     );
     assertSuccess(response, `MPTokenAuthorize (${label})`);
     console.log(`✅ ${label} MPT authorized for ${holder.address}`);
}

async function mintAsset(client: Client, issuer: Wallet, recipient: string, id: string, amount: string): Promise<void> {
     if (recipient === issuer.address) return;
     const response = await client.submitAndWait(
          {
               TransactionType: 'Payment',
               Account: issuer.address,
               Destination: recipient,
               Amount: { mpt_issuance_id: id, value: amount },
          },
          { wallet: issuer, autofill: true }
     );
     assertSuccess(response, `MPT mint ${amount} to ${recipient}`);
     console.log(`✅ Minted ${amount} base units to ${recipient}`);
}

async function createVault(client: Client, owner: Wallet, kind: 'open' | 'closed' = 'closed', assetType: AssetType = 'mpt', assetMPTId?: string, iouCurrency?: string, iouIssuer?: string, scale?: number): Promise<VaultSetup> {
     const nowRipple = Math.floor(Date.now() / 1000) - 946684800;

     let Asset: any;
     if (assetType === 'mpt') {
          if (!assetMPTId) throw new Error('MPT asset type requires an assetMPTIssuanceId.');
          Asset = { mpt_issuance_id: assetMPTId };
     } else if (assetType === 'xrp') {
          Asset = { currency: 'XRP' };
     } else if (assetType === 'iou') {
          if (!iouCurrency || !iouIssuer) throw new Error('--iou-currency and --iou-issuer are required for IOU vaults.');
          const encodedCurrency = encodeCurrency(iouCurrency);
          Asset = { currency: encodedCurrency, issuer: iouIssuer };
     } else {
          throw new Error(`Unknown asset type: ${assetType}`);
     }

     const tx: any = {
          TransactionType: 'VaultCreate',
          Account: owner.address,
          Asset,
          Flags: 0,
          Data: convertStringToHex(JSON.stringify({ n: 'Combined Demo Vault', w: 'example.com' })),
          MPTokenMetadata: encodeMPTokenMetadata({
               ticker: 'VLT',
               name: 'Vault Shares',
               desc: 'Pro-rata ownership shares',
               icon: 'https://example.com/vault-icon.png',
               issuer_name: owner.address,
               asset_class: 'defi',
          }),
          AssetsMaximum: '0',
          WithdrawalPolicy: VaultWithdrawalPolicy.vaultStrategyFirstComeFirstServe,
     };

     // Scale is only valid for IOU
     if (assetType === 'iou' && scale !== undefined) {
          tx.Scale = scale;
     }

     if (kind === 'open') {
          tx.VaultKind = 0;
          console.log('Create Vault tx (OPEN-ENDED):', tx);
     } else {
          const subscriptionDate = nowRipple + 120;
          const redemptionDate = subscriptionDate + 86400 * 400;
          tx.VaultKind = 1;
          tx.SubscriptionDate = subscriptionDate;
          tx.RedemptionDate = redemptionDate;
          console.log('Create Vault tx (CLOSED-ENDED):', tx);
     }

     validate(tx);
     const response = await client.submitAndWait(tx, { wallet: owner, autofill: true });
     assertSuccess(response, 'VaultCreate');

     const nodes = (response.result.meta as any)?.AffectedNodes ?? [];
     const node = nodes.find((n: any) => n.CreatedNode?.LedgerEntryType === 'Vault')?.CreatedNode;
     if (!node) throw new Error('Vault ledger node not found.');

     const result: VaultSetup = {
          vaultID: node.LedgerIndex,
          assetMPTIssuanceId: assetType === 'mpt' ? assetMPTId : undefined,
          shareMPTIssuanceId: node.NewFields?.ShareMPTID,
          vaultOwnerAddress: owner.address,
          vaultPseudoAccount: node.NewFields?.Account,
          loans: [],
          testState: {},
     };

     if (kind === 'closed') {
          result.subscriptionDate = tx.SubscriptionDate;
          result.redemptionDate = tx.RedemptionDate;
     }

     return result;
}

async function depositToVault(client: Client, depositor: Wallet, vaultID: string, amount: string, assetType: AssetType, mptId?: string, currency?: string, issuer?: string): Promise<void> {
     const r = await client.submitAndWait(
          {
               TransactionType: 'VaultDeposit',
               Account: depositor.address,
               VaultID: vaultID,
               Amount: buildAmount(assetType, amount, mptId, currency, issuer) as Amount | MPTAmount,
          },
          { wallet: depositor, autofill: true }
     );
     assertSuccess(r, 'VaultDeposit');
}

async function withdrawFromVault(client: Client, depositor: Wallet, vaultID: string, amount: string, assetType: AssetType, mptId?: string, currency?: string, issuer?: string): Promise<void> {
     const r = await client.submitAndWait(
          {
               TransactionType: 'VaultWithdraw',
               Account: depositor.address,
               VaultID: vaultID,
               Amount: buildAmount(assetType, amount, mptId, currency, issuer) as any,
          },
          { wallet: depositor, autofill: true }
     );
     assertSuccess(r, 'VaultWithdraw');
}

async function clawbackToVault(client: Client, owner: Wallet, holder: string, vaultID: string, amount: string, assetType: AssetType, mptId?: string, currency?: string, issuer?: string): Promise<void> {
     const tx: any = {
          TransactionType: 'VaultClawback',
          Account: owner.address,
          VaultID: vaultID,
          Amount: buildAmount(assetType, amount, mptId, currency, issuer),
          Holder: holder,
     };
     console.log('Clawback to vault tx:', tx);
     const r = await client.submitAndWait(tx, { wallet: owner, autofill: true });
     assertSuccess(r, 'VaultClawback');
}

async function printVaultInfo(client: Client, vaultID: string): Promise<void> {
     try {
          const info = await client.request({
               command: 'vault_info',
               vault_id: vaultID,
               ledger_index: 'validated',
          });
          console.log('Vault:', JSON.stringify((info.result as any).vault, null, 2));
     } catch (error) {
          console.warn('Unable to read vault_info:', error);
     }
}

async function createLoanBroker(client: Client, owner: Wallet, vaultID: string): Promise<string> {
     const r = await client.submitAndWait(
          {
               TransactionType: 'LoanBrokerSet',
               Account: owner.address,
               VaultID: vaultID,
               ManagementFeeRate: MANAGEMENT_FEE_RATE,
               CoverRateMinimum: 1000,
               CoverRateLiquidation: 500,
               DebtMaximum: '1000000',
          },
          { wallet: owner, autofill: true }
     );
     assertSuccess(r, 'LoanBrokerSet');
     const nodes = (r.result.meta as any)?.AffectedNodes ?? [];
     const node = nodes.find((n: any) => n.CreatedNode?.LedgerEntryType === 'LoanBroker')?.CreatedNode;
     if (!node) throw new Error('LoanBroker ledger node not found in metadata.');
     return node.LedgerIndex;
}

async function depositFirstLossCapital(client: Client, owner: Wallet, brokerID: string, amount: string, assetType: AssetType, mptId?: string, currency?: string, issuer?: string): Promise<void> {
     const r = await client.submitAndWait(
          {
               TransactionType: 'LoanBrokerCoverDeposit',
               Account: owner.address,
               LoanBrokerID: brokerID,
               Amount: buildAmount(assetType, amount, mptId, currency, issuer) as any,
          },
          { wallet: owner, autofill: true }
     );
     assertSuccess(r, 'LoanBrokerCoverDeposit');
}

// ---------------------------------------------------------------------------
// Subscription timing
// ---------------------------------------------------------------------------

async function waitForSubscriptionClose(client: Client, subscriptionDate: number): Promise<void> {
     if (has('skip-wait')) {
          const ledger = await client.request({ command: 'ledger', ledger_index: 'validated' });
          const closeTime = Number((ledger.result.ledger as any).close_time);
          if (closeTime < subscriptionDate) {
               throw new Error(`Subscription window is still open (ledger ${closeTime}, closes at ${subscriptionDate}). Omit --skip-wait to wait.`);
          }
          return;
     }
     for (;;) {
          const ledger = await client.request({ command: 'ledger', ledger_index: 'validated' });
          const closeTime = Number((ledger.result.ledger as any).close_time);
          if (closeTime >= subscriptionDate) return;
          const waitSeconds = Math.max(2, subscriptionDate - closeTime + 3);
          console.log(`Waiting for Vault subscription window to close (~${waitSeconds}s)...`);
          await sleep(waitSeconds * 1000);
     }
}

// ---------------------------------------------------------------------------
// Loan lifecycle
// ---------------------------------------------------------------------------

async function createLoan(client: Client, owner: Wallet, borrower: Wallet, brokerID: string): Promise<string> {
     // Official order: Account = loan broker (owner), Counterparty = borrower.
     // Owner signs first, borrower signs second via signLoanSetByCounterparty.
     const tx = await client.autofill({
          TransactionType: 'LoanSet',
          Account: owner.address,
          Counterparty: borrower.address,
          LoanBrokerID: brokerID,
          PrincipalRequested: value('principal', DEFAULTS.principalRequested)!,
          InterestRate: numberArg('interest-rate', DEFAULTS.interestRate),
          PaymentTotal: numberArg('payment-total', DEFAULTS.paymentTotal),
          PaymentInterval: numberArg('payment-interval', DEFAULTS.paymentInterval),
          GracePeriod: numberArg('grace-period', DEFAULTS.gracePeriod),
          LoanOriginationFee: value('origination-fee', DEFAULTS.originationFee)!,
          LoanServiceFee: value('service-fee', DEFAULTS.serviceFee)!,
          Data: convertStringToHex(JSON.stringify({ purpose: 'Devnet test loan', terms: 'Test terms' })),
     });
     console.log('Create Loan tx:', tx);
     const ownerSigned = owner.sign(tx);
     const fullySigned = signLoanSetByCounterparty(borrower, ownerSigned.tx_blob);
     const response = await client.submitAndWait(fullySigned.tx);
     assertSuccess(response, 'LoanSet');
     const nodes = (response.result.meta as any)?.AffectedNodes ?? [];
     const node = nodes.find((n: any) => n.CreatedNode?.LedgerEntryType === 'Loan')?.CreatedNode;
     if (!node?.LedgerIndex) throw new Error('Loan ledger node not found in LoanSet metadata.');
     console.log('Loan created:', node.LedgerIndex);
     console.log('Loan fields:', JSON.stringify(node.NewFields, null, 2));
     return node.LedgerIndex;
}

async function manageLoan(client: Client, owner: Wallet, loanID: string, action: 'impair' | 'unimpair' | 'default'): Promise<void> {
     const flags = action === 'impair' ? TF_LOAN_IMPAIR : action === 'unimpair' ? TF_LOAN_UNIMPAIR : TF_LOAN_DEFAULT;

     const tx = {
          TransactionType: 'LoanManage' as const,
          Account: owner.address,
          LoanID: loanID,
          Flags: flags,
     };
     console.log(`LoanManage (${action}) tx:`, tx);
     const response = await client.submitAndWait(tx, { wallet: owner, autofill: true });
     assertSuccess(response, `LoanManage ${action}`);
     console.log(`✅ Loan ${action}ed: ${loanID}`);
}

async function getLoanInfo(client: Client, loanID: string): Promise<any | null> {
     try {
          const r = await client.request({
               command: 'ledger_entry',
               index: loanID,
               ledger_index: 'validated',
          });
          return (r.result as any).node ?? null;
     } catch (error: any) {
          if (error?.data?.error === 'entryNotFound' || /entryNotFound|ledger entry.*not found/i.test(String(error?.message ?? ''))) {
               return null;
          }
          throw error;
     }
}

function paymentRemaining(node: any): number {
     return Number(node?.PaymentRemaining ?? 0);
}

function outstanding(node: any): number {
     const n = Number(node?.TotalValueOutstanding ?? 0);
     if (!Number.isFinite(n) || n < 0) {
          throw new Error(`Invalid TotalValueOutstanding: ${node?.TotalValueOutstanding}`);
     }
     return n;
}

function isSettled(node: any): boolean {
     return !!node && paymentRemaining(node) === 0 && outstanding(node) === 0;
}

function loanSummary(node: any): string {
     return `remaining=${paymentRemaining(node)} outstanding=${outstanding(node)} principal=${node?.PrincipalOutstanding ?? 0} periodic=${node?.PeriodicPayment ?? 'N/A'}`;
}

function snapshotFromLoan(node: any, ledgerIndex?: number): LoanLedgerSnapshot {
     return {
          asOf: new Date().toISOString(),
          ledgerIndex,
          periodicPayment: node?.PeriodicPayment?.toString(),
          paymentRemaining: node?.PaymentRemaining !== undefined ? Number(node.PaymentRemaining) : undefined,
          paymentTotal: node?.PaymentTotal !== undefined ? Number(node.PaymentTotal) : undefined,
          totalValueOutstanding: node?.TotalValueOutstanding?.toString(),
          principalOutstanding: node?.PrincipalOutstanding?.toString(),
          principalRequested: node?.PrincipalRequested?.toString(),
          interestRate: node?.InterestRate !== undefined ? Number(node.InterestRate) : undefined,
          loanOriginationFee: node?.LoanOriginationFee?.toString(),
          loanServiceFee: node?.LoanServiceFee?.toString(),
          startDate: node?.StartDate !== undefined ? Number(node.StartDate) : undefined,
          nextPaymentDueDate: node?.NextPaymentDueDate !== undefined ? Number(node.NextPaymentDueDate) : undefined,
          gracePeriod: node?.GracePeriod !== undefined ? Number(node.GracePeriod) : undefined,
          paymentInterval: node?.PaymentInterval !== undefined ? Number(node.PaymentInterval) : undefined,
          flags: node?.Flags,
          summary: loanSummary(node),
     };
}

async function refreshLoanRecord(client: Client, state: VaultSetup, loan: LoanRecord, ledgerIndex?: number): Promise<any | null> {
     const node = await getLoanInfo(client, loan.loanID);
     if (!node) {
          loan.status = 'deleted';
          loan.ledger = {
               asOf: new Date().toISOString(),
               ledgerIndex,
               summary: 'not found on validated ledger',
          };
          return null;
     }
     loan.status = isSettled(node) ? 'settled' : 'open';
     loan.ledger = snapshotFromLoan(node, ledgerIndex);
     return node;
}

function recordPayment(loan: LoanRecord, entry: Omit<PaymentEntry, 'at'>): void {
     loan.paymentHistory ??= [];
     loan.paymentHistory.push({ at: new Date().toISOString(), ...entry });
}

async function currentLedgerIndex(client: Client): Promise<number | undefined> {
     try {
          return await getLastLedgerIndex(client);
     } catch {
          return undefined;
     }
}

async function getBorrowerAssetBalance(client: Client, borrower: Wallet, assetType: AssetType, mptId?: string, currency?: string, issuer?: string): Promise<number> {
     if (assetType === 'xrp') {
          const info = await client.request({
               command: 'account_info',
               account: borrower.address,
               ledger_index: 'validated',
          });
          return Number((info.result as any).account_data.Balance);
     }
     if (assetType === 'mpt') {
          if (!mptId) throw new Error('mptId required for MPT balance check');
          return borrowerMptBalance(client, borrower, mptId);
     }
     // IOU
     if (!currency || !issuer) throw new Error('currency and issuer required for IOU balance check');
     const encoded = encodeCurrency(currency);
     const lines = await client.request({
          command: 'account_lines',
          account: borrower.address,
          ledger_index: 'validated',
          peer: issuer,
     });
     const line = (lines.result as any).lines?.find((l: any) => l.currency === encoded && l.account === issuer);
     return line ? Number(line.balance) : 0;
}

async function borrowerMptBalance(client: Client, borrower: Wallet, assetID: string): Promise<number> {
     let marker: any = undefined;
     do {
          const r = await client.request({
               command: 'account_objects',
               account: borrower.address,
               ledger_index: 'validated',
               marker,
          });
          const holding = r.result.account_objects.find((o: any) => o.LedgerEntryType === 'MPToken' && o.MPTokenIssuanceID === assetID);
          if (holding) return Number((holding as any).MPTAmount ?? 0);
          marker = (r.result as any).marker;
     } while (marker);
     return 0;
}

async function calculateTransactionFee(client: Client): Promise<number> {
     try {
          const response = await client.request({
               command: 'fee',
               ledger_index: 'closed',
          });
          const openLedgerFee = Number(response.result.drops.open_ledger_fee || '10');
          // Mild multiplier, hard-capped, always return an integer number of drops
          const fee = Math.min(Math.ceil(openLedgerFee * 1.5), 12);
          return Math.max(fee, 10);
     } catch (error: any) {
          console.error('Error calculating transaction fee:', error);
          return 10;
     }
}

async function getLastLedgerIndex(client: Client): Promise<number> {
     try {
          const response = await client.request({
               command: 'ledger',
               ledger_index: 'validated',
          });
          return response.result.ledger_index;
     } catch (error: any) {
          console.error('Error fetching last ledger index:', error);
          throw new Error(`Failed to fetch Ripple last ledger index: ${error.message || 'Unknown error'}`);
     }
}

async function submitLoanPayment(client: Client, borrower: Wallet, loanID: string, amount: number, full: boolean, forceFull: boolean | undefined, assetType: AssetType, mptId?: string, currency?: string, issuer?: string): Promise<void> {
     if (!Number.isSafeInteger(amount) || amount <= 0) {
          throw new Error(`Invalid LoanPay amount: ${amount}`);
     }

     const scale = assetType === 'mpt' && mptId ? await getAssetScale(client, mptId) : assetType === 'xrp' ? 6 : 6;
     const balance = await getBorrowerAssetBalance(client, borrower, assetType, mptId, currency, issuer);
     if (!Number.isSafeInteger(balance) || balance < amount) {
          throw new Error(`Insufficient borrower ${assetType} balance. Required ${amount}, available ${balance}.`);
     }

     let flags: number | undefined;

     if (full || forceFull) {
          const loanNode = await getLoanInfo(client, loanID);
          const remaining = Number(loanNode?.PaymentRemaining ?? 0);
          if (remaining > 1) {
               flags = TF_LOAN_PAY_FULL;
          }
     }

     const loanNode = await getLoanInfo(client, loanID);
     const due = Number(loanNode?.NextPaymentDueDate ?? 0);
     if (due) {
          const ledger = await client.request({ command: 'ledger', ledger_index: 'validated' });
          const closeTime = Number((ledger.result.ledger as any).close_time);
          if (closeTime >= due) {
               flags = (flags ?? 0) | TF_LOAN_LATE_PAYMENT;
               console.log('Payment is late; setting tfLoanLatePayment flag.');
          }
     }

     if (flags !== undefined && flags & TF_LOAN_LATE_PAYMENT && flags & TF_LOAN_PAY_FULL) {
          flags = TF_LOAN_LATE_PAYMENT;
          console.log('Conflicting flags detected; using tfLoanLatePayment only.');
     }

     const fee = await calculateTransactionFee(client);
     const tx: any = {
          TransactionType: 'LoanPay',
          Account: borrower.address,
          LoanID: loanID,
          Amount: buildAmount(assetType, String(amount), mptId, currency, issuer),
          ...(flags !== undefined ? { Flags: flags } : {}),
          LastLedgerSequence: (await getLastLedgerIndex(client)) + 300,
          Fee: String(fee),
     };
     console.log('LoanPay tx', tx);
     validate(tx);
     const prepared = await client.autofill(tx);
     const signed = borrower.sign(prepared);
     const response = await client.submitAndWait(signed.tx_blob);
     assertSuccess(response, full || forceFull ? 'LoanPay full' : 'LoanPay installment/partial');
     console.log(`LoanPay validated: ${amount} (${assetType}); hash=${response.result.hash ?? signed.hash}`);
}

/**
 * Submit a LoanPay.
 * `amount` is in **MPT base units** (integer).
 * `full` requests tfLoanFullPayment (early payoff) — but the flag is omitted if only 1 payment remains.
 */
async function submitLoanPayment23423(client: Client, borrower: Wallet, loanID: string, assetID: string, amount: number, full: boolean, forceFull?: boolean): Promise<void> {
     if (!Number.isSafeInteger(amount) || amount <= 0) {
          throw new Error(`Invalid LoanPay amount: ${amount}`);
     }
     const scale = await getAssetScale(client, assetID);
     const balance = await borrowerMptBalance(client, borrower, assetID);
     if (!Number.isSafeInteger(balance) || balance < amount) {
          throw new Error(`Insufficient borrower MPT balance. Required ${amount} base units (${formatDecimal(amount, scale)}), available ${balance} base units (${formatDecimal(balance, scale)}). ` + `Top up with: --mint <baseUnits> --borrower <key> (or mint 10x the next installment).`);
     }

     let flags: number | undefined;

     // Full early repayment flag (only when remaining > 1)
     if (full || forceFull) {
          const loanNode = await getLoanInfo(client, loanID);
          const remaining = Number(loanNode?.PaymentRemaining ?? 0);
          if (remaining > 1) {
               flags = TF_LOAN_PAY_FULL;
          }
     }

     // Late-payment detection — must run for ALL payments (installments, partial, full)
     const loanNode = await getLoanInfo(client, loanID);
     const due = Number(loanNode?.NextPaymentDueDate ?? 0);
     if (due) {
          const ledger = await client.request({ command: 'ledger', ledger_index: 'validated' });
          const closeTime = Number((ledger.result.ledger as any).close_time);
          if (closeTime >= due) {
               flags = (flags ?? 0) | TF_LOAN_LATE_PAYMENT;
               console.log('Payment is late; setting tfLoanLatePayment flag.');
          }
     }

     // Flags are mutually exclusive. Late takes precedence over full.
     if (flags !== undefined && flags & TF_LOAN_LATE_PAYMENT && flags & TF_LOAN_PAY_FULL) {
          flags = TF_LOAN_LATE_PAYMENT;
          console.log('Conflicting flags detected; using tfLoanLatePayment only.');
     }

     const fee = await calculateTransactionFee(client);
     const tx: any = {
          TransactionType: 'LoanPay',
          Account: borrower.address,
          LoanID: loanID,
          Amount: { mpt_issuance_id: assetID, value: String(amount) },
          ...(flags !== undefined ? { Flags: flags } : {}),
          LastLedgerSequence: (await getLastLedgerIndex(client)) + 300,
          Fee: String(fee),
     };
     console.log('LoanPay tx', tx);
     validate(tx);
     const prepared = await client.autofill(tx);
     const signed = borrower.sign(prepared);
     const response = await client.submitAndWait(signed.tx_blob);
     assertSuccess(response, full || forceFull ? 'LoanPay full' : 'LoanPay installment/partial');
     console.log(`LoanPay validated: ${amount} base units (${formatDecimal(amount, scale)}); hash=${response.result.hash ?? signed.hash}`);
}

async function withdrawFirstLossCapital(client: Client, owner: Wallet, brokerID: string, amount: string, assetType: AssetType, mptId?: string, currency?: string, issuer?: string, destination?: string): Promise<void> {
     const tx: any = {
          TransactionType: 'LoanBrokerCoverWithdraw',
          Account: owner.address,
          LoanBrokerID: brokerID,
          Amount: buildAmount(assetType, amount, mptId, currency, issuer),
     };
     if (destination) tx.Destination = destination;
     console.log('Cover withdraw tx:', tx);
     const r = await client.submitAndWait(tx, { wallet: owner, autofill: true });
     assertSuccess(r, 'LoanBrokerCoverWithdraw');
     console.log(`✅ Withdrew ${amount} of first-loss capital (${assetType})`);
}

async function clawbackFirstLossCapital(client: Client, issuer: Wallet, brokerID: string, amount: string, assetType: AssetType, mptId?: string, currency?: string, issuerAddr?: string): Promise<void> {
     if (assetType === 'xrp') {
          throw new Error('LoanBrokerCoverClawback is not supported for XRP.');
     }
     const tx: any = {
          TransactionType: 'LoanBrokerCoverClawback',
          Account: issuer.address,
          LoanBrokerID: brokerID,
          Amount: buildAmount(assetType, amount, mptId, currency, issuerAddr),
     };
     console.log('Cover clawback tx:', tx);
     const r = await client.submitAndWait(tx, { wallet: issuer, autofill: true });
     assertSuccess(r, 'LoanBrokerCoverClawback');
     console.log(`✅ Clawed back ${amount} of first-loss capital (${assetType})`);
}

async function waitForLoanChange(client: Client, loanID: string, previous: any, attempts = 30): Promise<any | null> {
     const oldOutstanding = outstanding(previous);
     const oldRemaining = paymentRemaining(previous);
     for (let i = 0; i < attempts; i++) {
          await sleep(1500);
          const current = await getLoanInfo(client, loanID);
          if (!current) return null;
          if (outstanding(current) < oldOutstanding || paymentRemaining(current) < oldRemaining || isSettled(current)) {
               return current;
          }
     }
     return getLoanInfo(client, loanID);
}

async function refreshAllLoans(client: Client, state: VaultSetup): Promise<void> {
     if (state.loans.length === 0) return;
     const ledgerIndex = await currentLedgerIndex(client);
     await Promise.all(
          state.loans.map(async loan => {
               try {
                    await refreshLoanRecord(client, state, loan, ledgerIndex);
               } catch (error: any) {
                    loan.status = 'unknown';
                    loan.ledger = {
                         asOf: new Date().toISOString(),
                         ledgerIndex,
                         summary: `refresh failed: ${error?.message ?? error}`,
                    };
                    console.warn(`Could not refresh loan ${loan.loanID}: ${error?.message ?? error}`);
               }
          })
     );
}

async function waitUntilPaymentDue(client: Client, loanNode: any): Promise<void> {
     const due = Number(loanNode?.NextPaymentDueDate ?? 0);
     if (!due) return;

     if (has('skip-wait')) {
          const ledger = await client.request({ command: 'ledger', ledger_index: 'validated' });
          const closeTime = Number((ledger.result.ledger as any).close_time);
          if (closeTime < due) {
               throw new Error(`Payment is not yet due (ledger ${closeTime}, due at ${due}). Omit --skip-wait to wait.`);
          }
          return;
     }

     // Smooth local countdown
     const ledger = await client.request({ command: 'ledger', ledger_index: 'validated' });
     const closeTime = Number((ledger.result.ledger as any).close_time);
     const secondsUntilDue = Math.max(0, due - closeTime);
     const targetMs = Date.now() + secondsUntilDue * 1000;

     process.stdout.write('Waiting for next payment due...\n');

     while (Date.now() < targetMs) {
          const remainingMs = targetMs - Date.now();
          const remainingSec = Math.ceil(remainingMs / 1000);
          const mins = Math.floor(remainingSec / 60);
          const secs = remainingSec % 60;
          const display = mins > 0 ? `${mins}m ${secs.toString().padStart(2, '0')}s` : `${secs}s`;
          process.stdout.write(`\rWaiting for next payment due... ${display} remaining   `);
          await sleep(250);
     }

     process.stdout.write('\rWaiting for next payment due... confirming on ledger...   \n');

     // Precise ledger wait — keep polling until the ledger is actually at or past due
     for (;;) {
          const finalLedger = await client.request({ command: 'ledger', ledger_index: 'validated' });
          const finalClose = Number((finalLedger.result.ledger as any).close_time);
          if (finalClose >= due) break;
          await sleep(1000);
     }
}

async function payLoanFull(client: Client, borrower: Wallet, loanID: string, assetType: AssetType, mptId?: string, currency?: string, issuer?: string): Promise<void> {
     const before = await getLoanInfo(client, loanID);
     if (!before) throw new Error(`Loan ${loanID} not found.`);
     console.log('Before full payoff:', loanSummary(before));

     if (!isSettled(before)) {
          const remaining = Number(before.PaymentRemaining ?? 0);
          const serviceFee = Number(before.LoanServiceFee ?? 0);
          const totalDue = outstanding(before);
          const scale = assetType === 'mpt' && mptId ? await getAssetScale(client, mptId) : 6;

          if (remaining === 1) {
               const finalBaseUnits = toBaseUnits(totalDue + serviceFee, scale, true);
               console.log(`Final payment (remaining=1): paying ${finalBaseUnits}`);
               await submitLoanPayment(client, borrower, loanID, finalBaseUnits, false, false, assetType, mptId, currency, issuer);
          } else {
               const dueBaseUnits = toBaseUnits(totalDue, scale, true);
               console.log(`Early full payoff: paying ${dueBaseUnits}`);
               await submitLoanPayment(client, borrower, loanID, dueBaseUnits, true, true, assetType, mptId, currency, issuer);
          }
     }

     const after = await waitForLoanChange(client, loanID, before);
     if (after && !isSettled(after)) {
          throw new Error(`Full payment validated but loan remains open: ${loanSummary(after)}`);
     }
     const stillThere = await getLoanInfo(client, loanID);
     if (stillThere) {
          if (!isSettled(stillThere)) {
               throw new Error(`Refusing LoanDelete; loan is not settled: ${loanSummary(stillThere)}`);
          }
          await deleteLoan(client, borrower, loanID);
     }
     console.log(`✅ Loan ${loanID} fully paid and removed/settled.`);
}

// async function payLoanFull123123(client: Client, borrower: Wallet, loanID: string, assetID: string): Promise<void> {
//      const before = await getLoanInfo(client, loanID);
//      if (!before) throw new Error(`Loan ${loanID} not found.`);
//      console.log('Before full payoff:', loanSummary(before));

//      if (!isSettled(before)) {
//           const remaining = Number(before.PaymentRemaining ?? 0);
//           const serviceFee = Number(before.LoanServiceFee ?? 0);
//           const totalDue = outstanding(before);
//           const scale = await getAssetScale(client, assetID);

//           if (remaining === 1) {
//                const finalBaseUnits = toBaseUnits(totalDue + serviceFee, scale, true);
//                console.log(`Final payment (remaining=1): paying ${finalBaseUnits} base units (${formatDecimal(finalBaseUnits, scale)})`);
//                await submitLoanPayment(client, borrower, loanID, assetID, finalBaseUnits, false, false);
//           } else {
//                const dueBaseUnits = toBaseUnits(totalDue, scale, true);
//                console.log(`Early full payoff: paying ${dueBaseUnits} base units (${formatDecimal(dueBaseUnits, scale)}) with tfLoanFullPayment`);
//                await submitLoanPayment(client, borrower, loanID, assetID, dueBaseUnits, true, true);
//           }
//      }

//      const after = await waitForLoanChange(client, loanID, before);
//      if (after && !isSettled(after)) {
//           throw new Error(`Full payment validated but loan remains open: ${loanSummary(after)}`);
//      }
//      const stillThere = await getLoanInfo(client, loanID);
//      if (stillThere) {
//           if (!isSettled(stillThere)) {
//                throw new Error(`Refusing LoanDelete; loan is not settled: ${loanSummary(stillThere)}`);
//           }
//           await deleteLoan(client, borrower, loanID);
//      }
//      console.log(`✅ Loan ${loanID} fully paid and removed/settled.`);
// }

async function payInstallments(client: Client, borrower: Wallet, loanID: string, count: number | 'all', assetType: AssetType, mptId?: string, currency?: string, issuer?: string): Promise<void> {
     const scale = assetType === 'mpt' && mptId ? await getAssetScale(client, mptId) : 6;
     let completed = 0;
     while (count === 'all' || completed < count) {
          const before = await getLoanInfo(client, loanID);
          if (!before) throw new Error(`Loan ${loanID} no longer exists.`);
          if (isSettled(before)) {
               console.log('Loan is settled; no more installment payments are required.');
               break;
          }

          await waitUntilPaymentDue(client, before);

          const periodicDecimal = Number(before.PeriodicPayment);
          if (!Number.isFinite(periodicDecimal) || periodicDecimal <= 0) {
               throw new Error(`Loan ledger entry has no valid PeriodicPayment: ${before.PeriodicPayment}`);
          }
          const periodicBaseUnits = toBaseUnits(periodicDecimal, scale, true);

          console.log(`Installment ${completed + 1}: ${loanSummary(before)} (paying ${periodicBaseUnits})`);
          await submitLoanPayment(client, borrower, loanID, periodicBaseUnits, false, undefined, assetType, mptId, currency, issuer);

          const after = await waitForLoanChange(client, loanID, before);
          if (!after) {
               console.log('Loan entry disappeared after payment; treating as settled/deleted by protocol.');
               break;
          }
          if (outstanding(after) >= outstanding(before) && paymentRemaining(after) >= paymentRemaining(before)) {
               throw new Error(`LoanPay validated but no installment progress was observed. ` + `The next installment may not yet be due; stopping to avoid repeated ineffective payments. ` + `State: ${loanSummary(after)}`);
          }
          completed++;
          console.log(`Installments progressed: ${completed}; current state: ${loanSummary(after)}`);
          if (isSettled(after)) break;
     }
     console.log(`Installment run finished. Validated progress: ${completed}.`);
}

// async function payInstallments123123(client: Client, borrower: Wallet, loanID: string, assetID: string, count: number | 'all'): Promise<void> {
//      const scale = await getAssetScale(client, assetID);
//      let completed = 0;
//      while (count === 'all' || completed < count) {
//           const before = await getLoanInfo(client, loanID);
//           if (!before) throw new Error(`Loan ${loanID} no longer exists.`);
//           if (isSettled(before)) {
//                console.log('Loan is settled; no more installment payments are required.');
//                break;
//           }

//           await waitUntilPaymentDue(client, before);

//           const periodicDecimal = Number(before.PeriodicPayment);
//           if (!Number.isFinite(periodicDecimal) || periodicDecimal <= 0) {
//                throw new Error(`Loan ledger entry has no valid PeriodicPayment: ${before.PeriodicPayment}`);
//           }
//           // Ceiling rounding is required by the protocol for PeriodicPayment
//           const periodicBaseUnits = toBaseUnits(periodicDecimal, scale, true);

//           console.log(`Installment ${completed + 1}: ${loanSummary(before)} (paying ${periodicBaseUnits} base units = ${formatDecimal(periodicBaseUnits, scale)})`);
//           await submitLoanPayment(client, borrower, loanID, assetID, periodicBaseUnits, false);

//           const after = await waitForLoanChange(client, loanID, before);
//           if (!after) {
//                console.log('Loan entry disappeared after payment; treating as settled/deleted by protocol.');
//                break;
//           }
//           if (outstanding(after) >= outstanding(before) && paymentRemaining(after) >= paymentRemaining(before)) {
//                throw new Error(`LoanPay validated but no installment progress was observed. ` + `The next installment may not yet be due; stopping to avoid repeated ineffective payments. ` + `State: ${loanSummary(after)}`);
//           }
//           completed++;
//           console.log(`Installments progressed: ${completed}; current state: ${loanSummary(after)}`);
//           if (isSettled(after)) break;
//      }
//      console.log(`Installment run finished. Validated progress: ${completed}.`);
// }

async function deleteLoan(client: Client, borrower: Wallet, loanID: string): Promise<void> {
     const r = await client.submitAndWait(
          {
               TransactionType: 'LoanDelete',
               Account: borrower.address,
               LoanID: loanID,
          },
          { wallet: borrower, autofill: true }
     );
     assertSuccess(r, 'LoanDelete');
     console.log(`Loan deleted: ${loanID}`);
}

async function deleteLoanBroker(client: Client, owner: Wallet, brokerID: string): Promise<void> {
     const r = await client.submitAndWait(
          {
               TransactionType: 'LoanBrokerDelete',
               Account: owner.address,
               LoanBrokerID: brokerID,
          },
          { wallet: owner, autofill: true }
     );
     assertSuccess(r, 'LoanBrokerDelete');
     console.log(`Loan Broker deleted: ${brokerID}`);
}

async function deleteVault(client: Client, owner: Wallet, vaultID: string): Promise<void> {
     console.log(`Vault ID: ${vaultID}`);
     const r = await client.submitAndWait(
          {
               TransactionType: 'VaultDelete',
               Account: owner.address,
               VaultID: vaultID,
          },
          { wallet: owner, autofill: true }
     );
     assertSuccess(r, 'VaultDelete');
     console.log(`Vault deleted: ${vaultID}`);
}

async function showStatus(client: Client, state: VaultSetup): Promise<void> {
     console.log('\n--- Saved XRPL test state ---');
     console.log(JSON.stringify(state, null, 2));
     if (state.vaultID) await printVaultInfo(client, state.vaultID);
     for (const loan of state.loans) {
          const info = await getLoanInfo(client, loan.loanID);
          console.log(`\nLoan ${loan.loanID} (${loan.borrowerKey})`);
          console.log('  ledger:', info ? loanSummary(info) : 'not found on validated ledger');
          console.log('  saved :', loan.ledger?.summary ?? '(no snapshot yet)');
          console.log('  status:', loan.status);
          if (loan.paymentHistory?.length) {
               console.log('  payments:');
               for (const p of loan.paymentHistory) {
                    console.log(`    - ${p.at} ${p.kind} amount=${p.amount} before=${p.outstandingBefore ?? '?'} after=${p.outstandingAfter ?? '?'}`);
               }
          }
     }
}

// ---------------------------------------------------------------------------
// Plan validation
// ---------------------------------------------------------------------------

function requestedOperations(): string[] {
     const names = ['create-mpt', 'create-vault', 'create-broker', 'deposit-cover', 'create-loan', 'pay-loan', 'pay-only', 'pay-installments', 'pay-amount', 'delete-loan', 'status', 'full-test', 'new-borrower', 'mint', 'delete-broker', 'delete-vault', 'vault-deposit', 'vault-withdraw', 'vault-clawback', 'impair', 'unimpair', 'default', 'cover-withdraw', 'cover-clawback', 'copy-wallets-from'];
     return names.filter(n => args[n] !== undefined && args[n] !== false);
}

function requested(name: string): boolean {
     return Object.prototype.hasOwnProperty.call(args, name) && args[name] !== false;
}

function validatePlan(ops: string[]): void {
     if (has('help') || has('status') || has('reset-state') || has('dry-run')) return;

     const paymentOps = ['pay-loan', 'pay-only', 'pay-installments', 'pay-amount', 'delete-loan'].filter(x => ops.includes(x));
     if (paymentOps.length > 1) {
          throw new Error(`Choose one loan action per run: ${paymentOps.join(', ')}.`);
     }

     const vaultOps = ['vault-deposit', 'vault-withdraw', 'vault-clawback'].filter(x => ops.includes(x));
     if (vaultOps.length > 1) {
          throw new Error(`Choose one vault action per run: ${vaultOps.join(', ')}.`);
     }

     const incompatibleWithFull = ['create-mpt', 'create-vault', 'create-broker', 'deposit-cover', 'create-loan', 'pay-only', 'pay-installments', 'pay-amount', 'delete-loan', 'mint', 'delete-broker', 'delete-vault', 'vault-deposit', 'vault-withdraw', 'vault-clawback'];
     if (ops.includes('full-test') && incompatibleWithFull.some(x => ops.includes(x))) {
          throw new Error('--full-test may be combined with --pay-loan, but not with other individual operations.');
     }

     for (const key of ['vault-deposit', 'vault-withdraw', 'vault-clawback']) {
          if (ops.includes(key)) {
               const amount = Number(value(key));
               if (!Number.isSafeInteger(amount) || amount <= 0) {
                    throw new Error(`--${key} requires a positive integer MPT base-unit amount.`);
               }
          }
     }

     for (const key of ['cover-withdraw', 'cover-clawback']) {
          if (ops.includes(key)) {
               const amount = Number(value(key));
               if (!Number.isSafeInteger(amount) || amount <= 0) {
                    throw new Error(`--${key} requires a positive integer MPT base-unit amount.`);
               }
          }
     }

     if (ops.includes('pay-installments') && !value('pay-installments')) {
          throw new Error('--pay-installments requires a count, e.g. --pay-installments 2 or --pay-installments all.');
     }

     if (ops.includes('pay-amount')) {
          const amount = Number(value('pay-amount'));
          if (!Number.isSafeInteger(amount) || amount <= 0) {
               throw new Error('--pay-amount requires a positive integer MPT base-unit amount.');
          }
     }

     if (ops.includes('new-borrower') && !value('new-borrower')) {
          throw new Error('--new-borrower requires a key, e.g. --new-borrower borrower2.');
     }

     if (ops.includes('mint')) {
          const amount = Number(value('mint'));
          if (!Number.isSafeInteger(amount) || amount <= 0) {
               throw new Error('--mint requires a positive integer MPT base-unit amount (e.g. --mint 10000000).');
          }
     }

     if (value('vault-kind')) {
          const k = value('vault-kind')!.toLowerCase();
          if (k !== 'open' && k !== 'closed') {
               throw new Error('--vault-kind must be "open" or "closed".');
          }
     }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

let activeClient: Client | undefined;

async function main(): Promise<void> {
     if (has('help')) return help();

     const env = resolveEnv();

     if (has('reset-state')) {
          const emptyState: VaultSetup = { loans: [], testState: {} };
          saveState(env.stateFile, emptyState);

          const emptyWallets: WalletFile = {
               vaultOwner: { address: '', seed: '' },
               depositor: { address: '', seed: '' },
               borrower: { address: '', seed: '' },
               borrowers: {},
          };
          saveWalletFile(env.walletFile, emptyWallets);

          console.log(`Reset local ${env.stateFile} and ${env.walletFile} (${env.name}) to empty state. Files kept; no ledger entries were changed.`);
          return;
     }

     // Copy wallets from another profile if requested
     if (value('copy-wallets-from')) {
          copyWalletsFrom(env, value('copy-wallets-from'));
          // If this is the only operation, exit early
          const ops = requestedOperations();
          if (ops.length === 0 || (ops.length === 1 && ops[0] === 'copy-wallets-from')) {
               console.log('Wallet copy complete.');
               return;
          }
     }

     const ops = requestedOperations();
     validatePlan(ops);
     const explicitOps = ops.filter(x => x !== 'save-wallets');
     const fullTest = ops.includes('full-test') || explicitOps.length === 0;
     const client = new Client(env.ws);
     activeClient = client;
     await client.connect();
     console.log(`Connected to XRPL ${env.name} (${env.ws}).`);
     console.log(`Files: ${env.walletFile} , ${env.stateFile}`);
     console.log(`Operations: ${fullTest ? 'full-test (create infrastructure + loan)' : explicitOps.join(', ') || 'none'}`);

     try {
          const state = loadState(env.stateFile);
          const { assetType: savedAssetType, iouCurrency: savedIouCurrency, iouIssuer: savedIouIssuer } = getAssetContext(state);
          const vaultKind: 'open' | 'closed' = value('vault-kind', 'closed')!.toLowerCase() === 'open' ? 'open' : 'closed';
          if (has('dry-run')) {
               console.log('DRY RUN — no transactions will be submitted.');
               console.log(`Environment: ${env.name}`);
               console.log(`Requested: ${fullTest ? 'full-test' : explicitOps.join(', ') || 'no operation'}`);
               console.log(`Saved state: ${JSON.stringify(state, null, 2)}`);
               return;
          }

          const needsWallets = fullTest || explicitOps.some(x => ['create-mpt', 'create-vault', 'create-broker', 'deposit-cover', 'create-loan', 'pay-loan', 'pay-only', 'pay-installments', 'pay-amount', 'delete-loan', 'mint', 'delete-broker', 'delete-vault', 'vault-deposit', 'vault-withdraw', 'vault-clawback', 'impair', 'unimpair', 'default', 'cover-withdraw', 'cover-clawback'].includes(x)) || !!value('new-borrower');
          let wallets: RuntimeWallets | undefined;
          if (needsWallets) {
               wallets = await setupWallets(client, fullTest || has('create-mpt'), env.walletFile);
               if (state.vaultOwnerAddress && state.vaultOwnerAddress !== wallets.vaultOwner.address) {
                    throw new Error(`Wallet/state mismatch: ${env.stateFile} belongs to vault owner ${state.vaultOwnerAddress}, ` + `but ${env.walletFile} loaded ${wallets.vaultOwner.address}. Use the matching wallet set.`);
               }
          }

          if (requested('impair') || requested('unimpair') || requested('default')) {
               const loan = getLoan(state, value('loan-id'));
               const action = requested('impair') ? 'impair' : requested('unimpair') ? 'unimpair' : 'default';
               await manageLoan(client, wallets!.vaultOwner, loan.loanID, action);
               await refreshLoanRecord(client, state, loan, await currentLedgerIndex(client));
               state.testState[`loan${action.charAt(0).toUpperCase() + action.slice(1)}ed`] = true;
               saveState(env.stateFile, state);
          }

          if (requested('cover-withdraw')) {
               if (!state.loanBrokerID) {
                    throw new Error('--cover-withdraw requires an existing Loan Broker.');
               }
               // const savedAssetType = ((state as any).assetType ?? value('asset-type', 'mpt')) as AssetType;
               // const savedIouCurrency = (state as any).iouCurrency as string | undefined;
               // const savedIouIssuer = (state as any).iouIssuer as string | undefined;
               const amount = String(value('cover-withdraw')!);
               const dest = value('cover-withdraw-dest');
               await withdrawFirstLossCapital(client, wallets!.vaultOwner, state.loanBrokerID, amount, savedAssetType, state.assetMPTIssuanceId, savedIouCurrency, savedIouIssuer, dest);
               state.testState.coverWithdrawn = true;
               saveState(env.stateFile, state);
          }

          if (requested('cover-clawback')) {
               if (!state.loanBrokerID) {
                    throw new Error('--cover-clawback requires an existing Loan Broker.');
               }
               // const savedAssetType = ((state as any).assetType ?? value('asset-type', 'mpt')) as AssetType;
               if (savedAssetType === 'xrp') {
                    throw new Error('Cover clawback is not supported for XRP vaults.');
               }
               const amount = String(value('cover-clawback')!);
               const savedIouCurrency = (state as any).iouCurrency as string | undefined;
               const savedIouIssuer = (state as any).iouIssuer as string | undefined;
               await clawbackFirstLossCapital(client, wallets!.vaultOwner, state.loanBrokerID, amount, savedAssetType, state.assetMPTIssuanceId, savedIouCurrency, savedIouIssuer);
               state.testState.coverClawedBack = true;
               saveState(env.stateFile, state);
          }

          // ---- --mint ----------------------------------------------------------
          if (requested('mint')) {
               if (!state.assetMPTIssuanceId) {
                    throw new Error('--mint requires an assetMPTIssuanceId in the state file.');
               }
               const key = value('borrower', 'default')!;
               const target = wallets!.borrowers[key];
               if (!target) {
                    throw new Error(`Borrower "${key}" not found in the wallet file. Use --borrower <key> or --new-borrower <key>.`);
               }
               const amount = String(value('mint')!);
               await mintAsset(client, wallets!.vaultOwner, target.address, state.assetMPTIssuanceId, amount);
               saveState(env.stateFile, state);
          }

          if (requested('delete-broker')) {
               if (!state.loanBrokerID) throw new Error('No loanBrokerID in state file.');
               await deleteLoanBroker(client, wallets!.vaultOwner, state.loanBrokerID);
               delete state.loanBrokerID;
               saveState(env.stateFile, state);
          }

          if (requested('delete-vault')) {
               const vaultId = value('vault-id') ?? state.vaultID;
               if (!vaultId) {
                    throw new Error('No vaultID specified and none recorded in the state file. Use --vault-id <id> or create a vault first.');
               }
               await deleteVault(client, wallets!.vaultOwner, vaultId);
               if (vaultId === state.vaultID) {
                    delete state.vaultID;
                    delete state.shareMPTIssuanceId;
                    delete state.vaultPseudoAccount;
                    // Clear vault-related test flags
                    delete state.testState.vaultCreated;
                    delete state.testState.vaultRoundTrip;
               }
               saveState(env.stateFile, state);
               console.log(`✅ Deleted vault ${vaultId}`);
          }

          // ---- Independent Vault ops ---------------------------------------------
          // const savedAssetType = ((state as any).assetType ?? value('asset-type', 'mpt')) as AssetType;
          // const savedIouCurrency = (state as any).iouCurrency as string | undefined;
          // const savedIouIssuer = (state as any).iouIssuer as string | undefined;

          if (requested('vault-deposit')) {
               if (!state.vaultID) {
                    throw new Error('--vault-deposit requires a vaultID in the state file.');
               }
               if (savedAssetType === 'mpt' && !state.assetMPTIssuanceId) {
                    throw new Error('--vault-deposit for an MPT vault requires assetMPTIssuanceId.');
               }
               const amount = String(value('vault-deposit')!);
               await depositToVault(client, wallets!.depositor, state.vaultID, amount, savedAssetType, state.assetMPTIssuanceId, savedIouCurrency, savedIouIssuer);
               console.log(`✅ VaultDeposit ${amount} (${savedAssetType}) from depositor`);
               saveState(env.stateFile, state);
          }

          if (requested('vault-withdraw')) {
               if (!state.vaultID) {
                    throw new Error('--vault-withdraw requires a vaultID in the state file.');
               }
               if (savedAssetType === 'mpt' && !state.assetMPTIssuanceId) {
                    throw new Error('--vault-withdraw for an MPT vault requires assetMPTIssuanceId.');
               }
               const amount = String(value('vault-withdraw')!);
               await withdrawFromVault(client, wallets!.depositor, state.vaultID, amount, savedAssetType, state.assetMPTIssuanceId, savedIouCurrency, savedIouIssuer);
               console.log(`✅ VaultWithdraw ${amount} (${savedAssetType}) to depositor`);
               saveState(env.stateFile, state);
          }

          if (requested('vault-clawback')) {
               if (!state.vaultID) {
                    throw new Error('--vault-clawback requires a vaultID in the state file.');
               }
               const savedAssetType = ((state as any).assetType ?? value('asset-type', 'mpt')) as AssetType;
               if (savedAssetType === 'xrp') {
                    throw new Error('VaultClawback is not supported for XRP vaults. Clawback only works for MPT and IOU assets.');
               }
               const amount = String(value('vault-clawback')!);
               const holder = value('vault-clawback-holder', wallets!.depositor.classicAddress)!;
               // await clawbackToVault(client, wallets!.vaultOwner, holder, state.vaultID, amount, savedAssetType, state.assetMPTIssuanceId, savedIouCurrency, savedIouIssuer);
               console.log(`✅ VaultClawback ${amount} (${savedAssetType}) from ${holder}`);
               saveState(env.stateFile, state);
          }

          if (value('new-borrower')) {
               const key = value('new-borrower')!;
               const added = await addBorrower(client, wallets!, key, env.walletFile);
               if (state.assetMPTIssuanceId) {
                    await authorizeMPT(client, added, state.assetMPTIssuanceId, `Asset (${key})`);
                    await mintAsset(client, wallets!.vaultOwner, added.address, state.assetMPTIssuanceId, DEFAULTS.assetMintBorrower);
                    if (state.shareMPTIssuanceId) {
                         await authorizeMPT(client, added, state.shareMPTIssuanceId, `Share (${key})`);
                    }
               }
               state.testState.newBorrowerAdded = true;
               saveState(env.stateFile, state);
          }

          const isMPTAssetType = ((state as any).assetType ?? value('asset-type', 'mpt')) as AssetType;
          if ((fullTest || has('create-mpt')) && isMPTAssetType === 'mpt') {
               if (state.assetMPTIssuanceId) {
                    throw new Error(`Asset MPT already recorded (${state.assetMPTIssuanceId}). ` + `Use existing state or --reset-state only if you intentionally abandon those references.`);
               }
               state.assetMPTIssuanceId = await createAssetMPT(client, wallets!.vaultOwner);
               saveState(env.stateFile, state);

               // Parallel authorization for all borrowers + depositor
               const authorizeTasks: Promise<void>[] = [];
               for (const [key, borrower] of Object.entries(wallets!.borrowers)) {
                    authorizeTasks.push(authorizeMPT(client, borrower, state.assetMPTIssuanceId!, `Asset (${key})`));
               }
               authorizeTasks.push(authorizeMPT(client, wallets!.depositor, state.assetMPTIssuanceId!, 'Asset (depositor)'));
               await Promise.all(authorizeTasks);

               state.testState.mptCreated = true;
               state.testState.participantsAuthorized = true;
               saveState(env.stateFile, state);
               console.log(`Asset MPT: ${state.assetMPTIssuanceId}`);
          }

          const assetType = value('asset-type', 'mpt')!.toLowerCase() as AssetType;
          if (!['mpt', 'xrp', 'iou'].includes(assetType)) {
               throw new Error('--asset-type must be mpt, xrp, or iou.');
          }

          if (fullTest || has('create-vault')) {
               if (state.vaultID) {
                    throw new Error(`Vault already recorded (${state.vaultID}). ` + `Delete it on-ledger with --delete-vault, or clear it locally with --reset-state, ` + `or manually remove "vaultID" from ${env.stateFile} if you intend to abandon it.`);
               }

               // MPT vaults still require a prior issuance
               if (assetType === 'mpt' && !state.assetMPTIssuanceId) {
                    throw new Error('MPT vault requires --create-mpt first (or an existing assetMPTIssuanceId).');
               }

               const created = await createVault(
                    client,
                    wallets!.vaultOwner,
                    vaultKind,
                    assetType,
                    state.assetMPTIssuanceId, // only used when assetType === 'mpt'
                    value('iou-currency'),
                    value('iou-issuer'),
                    value('scale') ? Number(value('scale')) : undefined
               );

               Object.assign(state, created);
               // Persist the asset type so later deposit/withdraw/clawback can format amounts correctly
               (state as any).assetType = assetType;
               if (assetType === 'iou') {
                    (state as any).iouCurrency = value('iou-currency');
                    (state as any).iouIssuer = value('iou-issuer');

                    const iouCurrency = value('iou-currency')!;
                    const encodedCurrency = encodeCurrency(iouCurrency);

                    // Prefer --iou-issuer if supplied, otherwise the generated wallet
                    const issuerAddress = value('iou-issuer') ?? wallets!.iouIssuer?.address;
                    if (!issuerAddress) throw new Error('No IOU issuer available. Generate wallets first or pass --iou-issuer.');

                    (state as any).iouCurrency = iouCurrency;
                    (state as any).iouIssuer = issuerAddress;

                    // Trust line (vault owner → issuer)
                    await client.submitAndWait(
                         {
                              TransactionType: 'TrustSet',
                              Account: wallets!.vaultOwner.address,
                              LimitAmount: {
                                   currency: encodedCurrency,
                                   issuer: issuerAddress,
                                   value: '1000000',
                              },
                         },
                         { wallet: wallets!.vaultOwner, autofill: true }
                    );

                    // Only send the Payment if we control the issuer wallet
                    if (wallets!.iouIssuer && wallets!.iouIssuer.address === issuerAddress) {
                         await client.submitAndWait(
                              {
                                   TransactionType: 'Payment',
                                   Account: issuerAddress,
                                   Destination: wallets!.vaultOwner.address,
                                   Amount: {
                                        currency: encodedCurrency,
                                        issuer: issuerAddress,
                                        value: '100000',
                                   },
                              },
                              { wallet: wallets!.iouIssuer, autofill: true }
                         );
                         console.log(`✅ Issued 100000 ${iouCurrency} to vault owner`);
                    } else {
                         console.log(`⚠️  External issuer ${issuerAddress} — skipping automatic funding. Fund the vault owner manually.`);
                    }

                    // Fund depositor
                    await client.submitAndWait(
                         {
                              TransactionType: 'TrustSet',
                              Account: wallets!.depositor.address,
                              LimitAmount: {
                                   currency: encodedCurrency,
                                   issuer: issuerAddress,
                                   value: '1000000',
                              },
                         },
                         { wallet: wallets!.depositor, autofill: true }
                    );

                    if (wallets!.iouIssuer && wallets!.iouIssuer.address === issuerAddress) {
                         await client.submitAndWait(
                              {
                                   TransactionType: 'Payment',
                                   Account: issuerAddress,
                                   Destination: wallets!.depositor.address,
                                   Amount: {
                                        currency: encodedCurrency,
                                        issuer: issuerAddress,
                                        value: '10000',
                                   },
                              },
                              { wallet: wallets!.iouIssuer, autofill: true }
                         );
                         console.log(`✅ Issued 10000 ${iouCurrency} to depositor`);
                    }

                    // Optional: fund default borrower as well (needed later for LoanPay)
                    const defaultBorrower = wallets!.borrowers.default;
                    if (defaultBorrower && wallets!.iouIssuer && wallets!.iouIssuer.address === issuerAddress) {
                         await client.submitAndWait(
                              {
                                   TransactionType: 'TrustSet',
                                   Account: defaultBorrower.address,
                                   LimitAmount: {
                                        currency: encodedCurrency,
                                        issuer: issuerAddress,
                                        value: '1000000',
                                   },
                              },
                              { wallet: defaultBorrower, autofill: true }
                         );
                         await client.submitAndWait(
                              {
                                   TransactionType: 'Payment',
                                   Account: issuerAddress,
                                   Destination: defaultBorrower.address,
                                   Amount: {
                                        currency: encodedCurrency,
                                        issuer: issuerAddress,
                                        value: '10000',
                                   },
                              },
                              { wallet: wallets!.iouIssuer, autofill: true }
                         );
                         console.log(`✅ Issued 10000 ${iouCurrency} to default borrower`);
                    }
               }

               state.testState.vaultCreated = true;
               saveState(env.stateFile, state);
               console.log(`Vault created: ${state.vaultID} (asset=${assetType})`);

               // ---- MPT-only funding / authorization ----
               if (assetType === 'mpt' && state.assetMPTIssuanceId) {
                    await mintAsset(client, wallets!.vaultOwner, wallets!.depositor.address, state.assetMPTIssuanceId, DEFAULTS.assetMintDepositor);
                    for (const borrower of Object.values(wallets!.borrowers)) {
                         await mintAsset(client, wallets!.vaultOwner, borrower.address, state.assetMPTIssuanceId, DEFAULTS.assetMintBorrower);
                    }

                    const shareAuthTasks: Promise<void>[] = [];
                    for (const borrower of Object.values(wallets!.borrowers)) {
                         shareAuthTasks.push(authorizeMPT(client, borrower, state.shareMPTIssuanceId!, 'Share'));
                    }
                    shareAuthTasks.push(authorizeMPT(client, wallets!.depositor, state.shareMPTIssuanceId!, 'Share'));
                    await Promise.all(shareAuthTasks);

                    state.testState.participantsFunded = true;
                    saveState(env.stateFile, state);
               }
          }

          if (fullTest && state.vaultID) {
               const roundTripAssetType = ((state as any).assetType ?? 'mpt') as AssetType;
               if (roundTripAssetType === 'mpt' && state.assetMPTIssuanceId) {
                    await depositToVault(client, wallets!.depositor, state.vaultID, DEFAULTS.vaultDeposit, 'mpt', state.assetMPTIssuanceId);
                    await withdrawFromVault(client, wallets!.depositor, state.vaultID, DEFAULTS.vaultWithdraw, 'mpt', state.assetMPTIssuanceId);
                    // await clawbackToVault(client, wallets!.vaultOwner, wallets!.depositor.classicAddress, state.vaultID, DEFAULTS.vaultClawback, 'mpt', state.assetMPTIssuanceId);
               } else if (roundTripAssetType === 'xrp') {
                    await depositToVault(client, wallets!.depositor, state.vaultID, '5000000', 'xrp'); // 5 XRP in drops
                    await withdrawFromVault(client, wallets!.depositor, state.vaultID, '1000000', 'xrp');
                    // clawback skipped — not supported for XRP
               } else if (roundTripAssetType === 'iou') {
                    const iouCur = (state as any).iouCurrency as string;
                    const iouIss = (state as any).iouIssuer as string;
                    await depositToVault(client, wallets!.depositor, state.vaultID, '1000000', 'iou', undefined, iouCur, iouIss);
                    await withdrawFromVault(client, wallets!.depositor, state.vaultID, '100', 'iou', undefined, iouCur, iouIss);
                    // await clawbackToVault(client, wallets!.vaultOwner, wallets!.depositor.classicAddress, state.vaultID, '5', 'iou', undefined, iouCur, iouIss);
               }
               state.testState.vaultRoundTrip = true;
               saveState(env.stateFile, state);
          }

          if ((fullTest || has('create-broker')) && vaultKind === 'closed') {
               if (!state.vaultID) {
                    throw new Error('--create-broker requires an existing Vault. Run --create-vault first.');
               }
               if (state.loanBrokerID) {
                    throw new Error(`Loan Broker already recorded (${state.loanBrokerID}). ` + `Delete it on-ledger with --delete-broker, or remove "loanBrokerID" from ${env.stateFile}.`);
               }
               state.loanBrokerID = await createLoanBroker(client, wallets!.vaultOwner, state.vaultID);
               state.testState.brokerCreated = true;
               saveState(env.stateFile, state);
               console.log(`Loan Broker created: ${state.loanBrokerID}`);
          }

          const { assetType: coverAssetType, iouCurrency: coverCurrency, iouIssuer: coverIssuer } = getAssetContext(state);
          if ((fullTest || has('deposit-cover')) && vaultKind === 'closed') {
               if (!state.loanBrokerID) {
                    throw new Error('--deposit-cover requires an existing Loan Broker.');
               }
               if (coverAssetType === 'mpt' && !state.assetMPTIssuanceId) {
                    throw new Error('MPT cover deposit requires assetMPTIssuanceId.');
               }
               await depositFirstLossCapital(client, wallets!.vaultOwner, state.loanBrokerID, value('cover-amount', DEFAULTS.coverDeposit)!, coverAssetType, state.assetMPTIssuanceId, coverCurrency, coverIssuer);
               state.testState.coverDeposited = true;
               saveState(env.stateFile, state);
          }

          if ((fullTest || has('create-loan')) && vaultKind === 'closed') {
               if (!state.loanBrokerID) {
                    throw new Error('--create-loan requires a saved Loan Broker.');
               }
               const borrowerKey = borrowerKeyFromArgs(wallets!);
               const borrower = wallets!.borrowers[borrowerKey];
               if (state.subscriptionDate !== undefined) {
                    await waitForSubscriptionClose(client, state.subscriptionDate);
               } else {
                    console.log('Vault is open-ended; skipping subscription-close wait.');
               }
               const loanID = await createLoan(client, wallets!.vaultOwner, borrower, state.loanBrokerID);
               const record: LoanRecord = {
                    loanID,
                    borrowerAddress: borrower.address,
                    borrowerKey,
                    principalRequested: value('principal', DEFAULTS.principalRequested),
                    createdAt: new Date().toISOString(),
                    status: 'open',
               };
               state.loans.push(record);
               state.loanID = loanID;
               state.testState.loanCreated = true;
               saveState(env.stateFile, state);
               console.log(`Saved loan ${loanID} for borrower "${borrowerKey}".`);
               const info = await getLoanInfo(client, loanID);
               if (info) console.log('Loan initial:', loanSummary(info));
               console.log('Loan created. It will remain open unless --pay-loan was also supplied.');
          }

          const paymentRequested = ['pay-loan', 'pay-only', 'pay-installments', 'pay-amount', 'delete-loan'].some(requested);
          if (paymentRequested) {
               const payAssetType = ((state as any).assetType ?? 'mpt') as AssetType;
               if (payAssetType === 'mpt' && !state.assetMPTIssuanceId) {
                    throw new Error('MPT payment requires assetMPTIssuanceId in the state file.');
               }
               const payCurrency = (state as any).iouCurrency as string | undefined;
               const payIssuer = (state as any).iouIssuer as string | undefined;

               const loan = getLoan(state, value('loan-id'));
               const borrower = getBorrowerForLoan(wallets!, loan);
               const info = await getLoanInfo(client, loan.loanID);
               const ledgerBefore = await currentLedgerIndex(client);

               if (!info) {
                    loan.status = 'deleted';
                    saveState(env.stateFile, state);
                    throw new Error(`Loan ${loan.loanID} not found on ledger. Local status updated to deleted.`);
               }

               if (info.Account && info.Account !== borrower.address) {
                    throw new Error(`Borrower mismatch: saved wallet ${borrower.address}, ledger loan Account ${info.Account}.`);
               }

               console.log('Selected loan:', loan.loanID, loanSummary(info));

               if (requested('pay-loan') || requested('pay-only')) {
                    const amount = outstanding(info);
                    await payLoanFull(client, borrower, loan.loanID, payAssetType, state.assetMPTIssuanceId, payCurrency, payIssuer);
                    recordPayment(loan, {
                         amount: String(amount),
                         kind: 'full',
                         ledgerIndexBefore: ledgerBefore,
                         ledgerIndexAfter: await currentLedgerIndex(client),
                         outstandingBefore: info?.TotalValueOutstanding?.toString(),
                    });
               } else if (requested('pay-installments')) {
                    const raw = value('pay-installments')!;
                    const count = raw.toLowerCase() === 'all' ? 'all' : numberArg('pay-installments', 0);
                    const periodic = Number(info.PeriodicPayment ?? 0);
                    await payInstallments(client, borrower, loan.loanID, count, payAssetType, state.assetMPTIssuanceId, payCurrency, payIssuer);
                    if (periodic > 0) {
                         recordPayment(loan, {
                              amount: String(periodic),
                              kind: 'installment',
                              ledgerIndexBefore: ledgerBefore,
                              ledgerIndexAfter: await currentLedgerIndex(client),
                              outstandingBefore: info?.TotalValueOutstanding?.toString(),
                         });
                    }
               } else if (requested('pay-amount')) {
                    const scale = payAssetType === 'mpt' && state.assetMPTIssuanceId ? await getAssetScale(client, state.assetMPTIssuanceId) : 6;
                    const userAmount = Number(value('pay-amount'));
                    const isFinalPayment = paymentRemaining(info) === 1;
                    const serviceFeeDecimal = Number(info.LoanServiceFee ?? 0);
                    const totalOutstandingDecimal = outstanding(info);
                    const minDueDecimal = Number(info.PeriodicPayment ?? 0) + serviceFeeDecimal;
                    const minDueBaseUnits = toBaseUnits(minDueDecimal, scale, true);

                    await waitUntilPaymentDue(client, info);

                    let payBaseUnits: number;
                    if (isFinalPayment) {
                         const finalDecimal = totalOutstandingDecimal + serviceFeeDecimal;
                         payBaseUnits = toBaseUnits(finalDecimal, scale, true);
                         console.log(`Final payment detected (remaining=1): paying ${payBaseUnits}`);
                    } else {
                         payBaseUnits = userAmount;
                         if (payBaseUnits < minDueBaseUnits) {
                              throw new Error(`Payment amount ${payBaseUnits} is below the minimum due ${minDueBaseUnits}. ` + `Use --pay-installments 1 to pay the exact amount.`);
                         }
                    }

                    const isFullPayoff = payBaseUnits >= toBaseUnits(totalOutstandingDecimal + serviceFeeDecimal, scale, true);
                    await submitLoanPayment(client, borrower, loan.loanID, payBaseUnits, false, isFullPayoff, payAssetType, state.assetMPTIssuanceId, payCurrency, payIssuer);

                    const after = await waitForLoanChange(client, loan.loanID, info);
                    recordPayment(loan, {
                         amount: String(payBaseUnits),
                         kind: isFinalPayment || isFullPayoff ? 'full' : 'partial',
                         ledgerIndexBefore: ledgerBefore,
                         ledgerIndexAfter: await currentLedgerIndex(client),
                         outstandingBefore: info?.TotalValueOutstanding?.toString(),
                         outstandingAfter: after?.TotalValueOutstanding?.toString(),
                    });
                    if (!after) loan.status = 'deleted';
                    else if (isSettled(after)) loan.status = 'settled';
                    console.log('After custom payment:', after ? loanSummary(after) : 'loan entry removed');
               } else if (requested('delete-loan')) {
                    if (!isSettled(info)) {
                         throw new Error(`Refusing to delete an unsettled loan: ${loanSummary(info)}`);
                    }
                    await deleteLoan(client, borrower, loan.loanID);
               }

               const finalInfo = await getLoanInfo(client, loan.loanID);
               if (!finalInfo) loan.status = 'deleted';
               else if (isSettled(finalInfo)) loan.status = 'settled';
               else loan.status = 'open';
               await refreshLoanRecord(client, state, loan, await currentLedgerIndex(client));
               saveState(env.stateFile, state);
          }

          if (has('status')) await showStatus(client, state);
          if (state.vaultID && (fullTest || has('create-vault') || has('create-broker') || has('deposit-cover') || has('create-loan'))) {
               console.log('\nFinal Vault state:');
               await printVaultInfo(client, state.vaultID);
          }

          if (fullTest && vaultKind === 'open') {
               console.log('\nℹ️  Open-ended vault created. Skipping broker/cover/loan steps:');
               console.log('    XRPL forbids LoanBrokerSet against a non-closed vault (tecNO_PERMISSION).');
               console.log('    Use the closed-ended profile for the lending pipeline.');
          }

          await refreshAllLoans(client, state);
          saveState(env.stateFile, state);
          console.log('\nDone.');
     } finally {
          if (client.isConnected()) await client.disconnect();
     }
}

// ---------------------------------------------------------------------------
// CLI help
// ---------------------------------------------------------------------------

function help(): void {
     console.log(`
XRPL Devnet / Testnet Loan/Vault test harness
=================================================================

ENVIRONMENT
  --dev                            Use XRPL Devnet  (wss://s.devnet.rippletest.net:51233)
                                   Default if neither --dev nor --test is given.
  --test                           Use XRPL Testnet (wss://s.altnet.rippletest.net:51233)
                                   Each env uses separate files:
                                        devnet  -> wallets.devnet.json  / vault-setup.devnet.json
                                        testnet -> wallets.testnet.json / vault-setup.testnet.json

  --profile <name>                 Isolate state in a separate file pair, e.g.:
                                   --profile open
                                        -> wallets.devnet.open.json
                                        -> vault-setup.devnet.open.json
                                   Use this to run a closed vault and an open vault
                                   side by side in the same environment.

  --copy-wallets-from <profile|default>
                                   Copy wallets from another profile into the current one.
                                   Examples:
                                        --profile open --copy-wallets-from default
                                        --profile open --copy-wallets-from closed

CREATION
  --full-test                      Run complete setup and create one loan.
  --create-mpt                     Create asset MPT and authorize participants.
  --create-vault                   Create Vault using saved asset MPT.
  --create-broker                  Create Loan Broker using saved Vault.
  --deposit-cover                  Deposit first-loss capital into saved broker.
  --create-loan                    Create a loan using saved broker.
  --new-borrower <key>             Create/fund another borrower wallet and save it.
  --borrower <key>                 Select borrower (default: default).
  --asset-type mpt|xrp|iou         Default: mpt
  --iou-currency USD               Required when asset-type=iou
  --iou-issuer r...                Required when asset-type=iou
  --scale 6                        Optional, IOU only

MINTING
  --mint <baseUnits>               Mint DEMO to the selected borrower (use --borrower <key>).
                                   Amount is in MPT base units (integer).

VAULT OPERATIONS (independent)
  --vault-deposit <baseUnits>      Deposit DEMO into the vault (depositor wallet).
  --vault-withdraw <baseUnits>     Withdraw DEMO from the vault (depositor wallet).
  --vault-clawback <baseUnits>     Claw back DEMO from a holder; defaults to depositor.
                                   Override with --vault-clawback-holder <address>.
  --vault-kind <open|closed>       Create an open-ended (deposit/withdraw anytime) or
                                   closed-ended (phased) vault. Default: closed.
                                   Open-ended ignores SubscriptionDate/RedemptionDate.

LOAN PAYMENT
  --pay-loan                       Fully repay selected loan and delete if settled.
  --pay-only                       Alias for --pay-loan; performs no creation.
  --pay-installments <n|all>       Attempt n periodic payments, or all remaining.
  --pay-amount <baseUnits>         Submit one ordinary partial LoanPay in MPT base units.
  --loan-id <hex>                  Select a saved loan ID (default: newest).
  --delete-loan                    Delete selected loan only if ledger confirms settled.

LOAN ACTIONS
  --impair                         Impair selected loan (after a missed payment).
  --unimpair                       Unimpair selected loan (after an impairment).
  --default                        Default selected loan (after grace period expires).
  --cover-withdraw <baseUnits>     Withdraw first-loss capital (Loan Broker owner).
  --cover-clawback <baseUnits>     Claw back first-loss capital (asset issuer).

INSPECTION / CONTROLS
  --status                         Show saved IDs and validated ledger state.
  --save-wallets                   Reuse wallet file (do not generate replacement wallets).
  --skip-wait                      Do not wait for Vault subscription close or payment due;
                                   fail if still open/not due.
  --dry-run                        Print selected operations without submitting transactions.
  --reset-state                    Reset local state file only (does not alter ledger).
  --help                           Show this help.

EXAMPLES
-----------------------------------------------------------------
Environment
  npx tsx loan-vault-v2.ts --dev --status
  npx tsx loan-vault-v2.ts --test --status
  npx tsx loan-vault-v2.ts --status              # no flag = devnet
  npx tsx loan-vault-v2.ts --dev --test --status # error: choose one env

Creation
  # --full-test: end-to-end bootstrap + one loan
  npx tsx loan-vault-v2.ts --dev --full-test
  npx tsx loan-vault-v2.ts --test --full-test
  npx tsx loan-vault-v2.ts --dev --profile open --full-test --vault-kind open --save-wallets
  npx tsx loan-vault-v2.ts --dev --full-test --principal 500 --interest-rate 750 --payment-total 6 --payment-interval 120 --grace-period 60 --origination-fee 5 --service-fee 2
  npx tsx loan-vault-v2.ts --dev --full-test --asset-type iou --iou-currency APEX --iou-issuer rEtAxczoqScBp1ktTdugvfhhFScDufbPT2 --save-wallets --principal 500 --interest-rate 750 --payment-total 6 --payment-interval 120 --grace-period 60 --origination-fee 5 --service-fee 2

  # Create MPT
  npx tsx loan-vault-v2.ts --dev --create-mpt --save-wallets

  # Create Vault
  npx tsx loan-vault-v2.ts --dev --create-vault --save-wallets
  npx tsx loan-vault-v2.ts --dev --create-vault --vault-kind open --save-wallets

  # Open-ended XRP vault
  npx tsx loan-vault-v2.ts --dev --profile open --create-vault --vault-kind open --asset-type xrp --save-wallets

  # Open-ended MPT vault (existing flow)
  npx tsx loan-vault-v2.ts --dev --profile open --create-mpt --create-vault --vault-kind open --asset-type mpt --save-wallets

  # Open-ended IOU vault
  npx tsx loan-vault-v2.ts --dev --profile open --create-vault --vault-kind open --asset-type iou --iou-currency APEX --iou-issuer rEtAxczoqScBp1ktTdugvfhhFScDufbPT2 --save-wallets

  # Create Broker
  npx tsx loan-vault-v2.ts --dev --create-broker --save-wallets

  # Deposit Cover
  npx tsx loan-vault-v2.ts --dev --deposit-cover --save-wallets
  npx tsx loan-vault-v2.ts --dev --deposit-cover --cover-amount 50000 --save-wallets

  # Create Loan
  npx tsx loan-vault-v2.ts --dev --create-loan --save-wallets
  npx tsx loan-vault-v2.ts --dev --create-loan --save-wallets --principal 500 --interest-rate 750 --payment-total 6 --payment-interval 120 --grace-period 60 --origination-fee 5 --service-fee 2
  npx tsx loan-vault-v2.ts --dev --create-loan --borrower borrower2 --principal 500 --interest-rate 750 --payment-total 6 --payment-interval 120 --grace-period 60 --origination-fee 5 --service-fee 2 --save-wallets

  # New Borrower
  npx tsx loan-vault-v2.ts --dev --new-borrower borrower2 --save-wallets
  npx tsx loan-vault-v2.ts --dev --profile open --new-borrower borrower2 --save-wallets

Loan actions
  # Impair loan (after a payment is missed)
  npx tsx loan-vault-v2.ts --dev --impair --loan-id <id> --save-wallets

  # Unimpair loan
  npx tsx loan-vault-v2.ts --dev --unimpair --loan-id <id> --save-wallets

  # Default loan (after grace period expires)
  npx tsx loan-vault-v2.ts --dev --default --loan-id <id> --save-wallets

  # Withdraw cover (owner)
  npx tsx loan-vault-v2.ts --dev --cover-withdraw 5000 --save-wallets

  # Claw back cover (issuer; vault owner in this script)
  npx tsx loan-vault-v2.ts --dev --cover-clawback 1000 --save-wallets

Minting
  npx tsx loan-vault-v2.ts --dev --mint 100000000 --save-wallets
  npx tsx loan-vault-v2.ts --dev --mint 100000000 --save-wallets --profile open
  npx tsx loan-vault-v2.ts --dev --mint 100000000 --borrower borrower2 --save-wallets

Loan payment
  # Full payoff
  npx tsx loan-vault-v2.ts --dev --pay-only --save-wallets
  npx tsx loan-vault-v2.ts --dev --pay-only --loan-id <id> --save-wallets

  # Installments
  npx tsx loan-vault-v2.ts --dev --pay-installments 1 --loan-id <id> --save-wallets
  npx tsx loan-vault-v2.ts --dev --pay-installments all --loan-id <id> --save-wallets

  # Custom amount (must be at least the minimum)
  npx tsx loan-vault-v2.ts --dev --pay-amount 100000 --loan-id <id> --save-wallets

Deletion
  npx tsx loan-vault-v2.ts --dev --delete-loan --loan-id <id> --save-wallets
  npx tsx loan-vault-v2.ts --dev --delete-broker --save-wallets
  npx tsx loan-vault-v2.ts --dev --delete-vault --vault-id <id> --save-wallets
  npx tsx loan-vault-v2.ts --dev --profile open --delete-vault --vault-id <id> --save-wallets

Vault operations
  npx tsx loan-vault-v2.ts --dev --vault-deposit 5000 --save-wallets
  npx tsx loan-vault-v2.ts --dev --vault-withdraw 50 --save-wallets
  npx tsx loan-vault-v2.ts --dev --vault-clawback 1 --save-wallets

  ##### Deposits
  # MPT (default / existing flow)
  npx tsx loan-vault-v2.ts --dev --profile open --vault-deposit 5000 --asset-type mpt --save-wallets

  # XRP vault (amount is in drops)
  npx tsx loan-vault-v2.ts --dev --profile open --vault-deposit 5000000 --asset-type xrp --save-wallets

  # IOU vault
  npx tsx loan-vault-v2.ts --dev --profile open --vault-deposit 100 --asset-type iou --save-wallets

  ##### Withdrawals
  # MPT
  npx tsx loan-vault-v2.ts --dev --profile open --vault-withdraw 50 --asset-type mpt --save-wallets

  # XRP (drops)
  npx tsx loan-vault-v2.ts --dev --profile open --vault-withdraw 1000000 --asset-type xrp --save-wallets

  # IOU
  npx tsx loan-vault-v2.ts --dev --profile open --vault-withdraw 10 --asset-type iou --save-wallets

  ##### Clawbacks
  # MPT (defaults to depositor as holder)
  npx tsx loan-vault-v2.ts --dev --profile open --vault-clawback 1 --save-wallets

  # Explicit holder
  npx tsx loan-vault-v2.ts --dev --profile open --vault-clawback 1 --vault-clawback-holder rHolderAddress... --asset-type mpt --save-wallets

  # XRP
  npx tsx loan-vault-v2.ts --dev --profile open --vault-clawback 100000 --asset-type xrp --save-wallets

  # IOU
  npx tsx loan-vault-v2.ts --dev --profile open --vault-clawback 5 --asset-type iou --save-wallets

  # Open profile
  npx tsx loan-vault-v2.ts --dev --profile open --vault-deposit 5000 --save-wallets
  npx tsx loan-vault-v2.ts --dev --profile open --vault-withdraw 1000 --save-wallets
  npx tsx loan-vault-v2.ts --dev --profile open --vault-clawback 100 --save-wallets

Inspection
  npx tsx loan-vault-v2.ts --dev --status --save-wallets
  npx tsx loan-vault-v2.ts --dev --profile open --status --save-wallets
  npx tsx loan-vault-v2.ts --dev --full-test --dry-run
  npx tsx loan-vault-v2.ts --dev --profile open --reset-state
  npx tsx loan-vault-v2.ts --help

Profiles
  # Copy default (closed) wallets into the open profile
  npx tsx loan-vault-v2.ts --dev --profile open --copy-wallets-from default

  # Or from a named profile
  npx tsx loan-vault-v2.ts --dev --profile open --copy-wallets-from closed

NOTES
  Amounts are MPT base units (integers). The ledger uses AssetScale to convert
  between base units and decimal representations. A periodic payment of
  "8.355610375293148956" at AssetScale 6 becomes 8355611 base units (ceiling).
`);
}

main().catch(async error => {
     console.error('\nScript failed:', error?.message ?? error);
     if (error?.data) console.error('Error data:', JSON.stringify(error.data, null, 2));
     try {
          if (activeClient?.isConnected()) await activeClient.disconnect();
     } catch (disconnectError) {
          console.warn('Disconnect warning:', disconnectError);
     }
     process.exitCode = 1;
});

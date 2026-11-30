// Run on XRPL Devnet:  npx tsx loan-vault.ts
//
// Flags (all optional):
//   --save-wallets   Reuse the wallets in wallets.json instead of generating fresh wallets.
//   --pay-loan       After creating the loan, pay it off in full and delete it.
//   --pay-only       Do NOT create anything. Load wallets.json + vault-setup.json,
//                    pay off the loan referenced there, then delete it.
//
// npx tsx loan-vault.ts	                         Creates wallets and lending setup; leaves loan open
// npx tsx loan-vault.ts --full-test --pay-loan   Complete setup and repay loan
// npx tsx loan-vault.ts --save-wallets	          Reuses saved wallets
// npx tsx loan-vault.ts --pay-loan	          Creates setup and attempts immediate full repayment
// npx tsx loan-vault.ts --pay-only	          Loads existing setup and attempts full repayment

// Create individual components
// npx tsx loan-vault.ts --create-mpt
// npx tsx loan-vault.ts --create-vault --save-wallets
// npx tsx loan-vault.ts --create-broker --save-wallets
// npx tsx loan-vault.ts --deposit-cover --save-wallets
// npx tsx loan-vault.ts --create-loan --save-wallets

// Payment testing
// # Full repayment
// npx tsx loan-vault.ts --pay-only --save-wallets

// # Pay two installments
// npx tsx loan-vault.ts --pay-installments 2 --save-wallets

// # Pay all currently eligible installments
// npx tsx loan-vault.ts --pay-installments all --save-wallets

// # Pay a specific MPT base-unit amount
// npx tsx loan-vault.ts --pay-amount 500 --save-wallets

// Multiple borrowers and loans
// # Create another borrower
// npx tsx loan-vault.ts --new-borrower borrower2 --save-wallets

// # Create a loan for borrower2
// npx tsx loan-vault.ts --create-loan --borrower borrower2 --save-wallets

// # Pay a particular loan
// npx tsx loan-vault.ts --pay-only --loan-id YOUR_LOAN_ID --save-wallets

//
// Artifacts:
//   wallets.json      { vaultOwner, depositor, borrower } seeds + addresses
//   vault-setup.json  { vaultID, assetMPTIssuanceId, shareMPTIssuanceId,
//                       vaultOwnerAddress, vaultPseudoAccount,
//                       subscriptionDate, redemptionDate,
//                       loanBrokerID?, loanID? }
// ---------------------------------------------------------------------------

import { Client, Wallet, convertStringToHex, encodeMPTokenMetadata, MPTokenIssuanceCreateFlags, VaultWithdrawalPolicy, validate, signLoanSetByCounterparty, decode } from 'xrpl';
import * as xrpl from 'xrpl';
import fs from 'fs';

// const DEVNET_WS = 'wss://s.devnet.rippletest.net:51233';
const DEVNET_WS = 'wss://s.altnet.rippletest.net:51233/';
const MANAGEMENT_FEE_RATE = 1000; // protocol rate units; verify against the active Devnet amendment
const WALLET_FILE = 'wallets.json';
const VAULT_FILE = 'vault-setup.json';

// ---------------------------------------------------------------------------
// CLI flags — robust parsing supporting "-", "--", "---", and "=true"/"=false".
// ---------------------------------------------------------------------------
function parseArgs(argv = process.argv.slice(2)): Record<string, string | boolean> {
     const args: Record<string, string | boolean> = {};
     for (const raw of argv) {
          if (!raw.startsWith('-')) continue;
          const clean = raw.replace(/^-+/, '');
          const eqIndex = clean.indexOf('=');
          if (eqIndex === -1) {
               args[clean] = true;
          } else {
               const key = clean.slice(0, eqIndex);
               const val = clean.slice(eqIndex + 1);
               args[key] = val.toLowerCase() === 'false' ? false : val.toLowerCase() === 'true' ? true : val;
          }
     }
     return args;
}

const args = parseArgs();
const USE_SAVED_WALLETS = args['save-wallets'] === true || args['save-wallets'] === 'true';
const PAY_LOAN = args['pay-loan'] === true || args['pay-loan'] === 'true';
const PAY_ONLY = args['pay-only'] === true || args['pay-only'] === 'true';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface WalletSet {
     vaultOwner: { address: string; seed: string };
     depositor: { address: string; seed: string };
     borrower: { address: string; seed: string };
}

interface VaultSetup {
     vaultID: string;
     assetMPTIssuanceId: string;
     shareMPTIssuanceId: string;
     vaultOwnerAddress: string;
     vaultPseudoAccount: string;
     subscriptionDate: number;
     redemptionDate: number;
     loanBrokerID?: string;
     loanID?: string;
}

function transactionResult(result: any): string | undefined {
     return result?.result?.meta?.TransactionResult;
}

function assertSuccess(result: any, label: string): void {
     const code = transactionResult(result);
     if (code !== 'tesSUCCESS') {
          throw new Error(`${label} failed: ${code ?? 'missing TransactionResult'}\n${JSON.stringify(result?.result?.meta ?? result, null, 2)}`);
     }
}

function sleep(ms: number): Promise<void> {
     return new Promise(resolve => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Wallet setup
// ---------------------------------------------------------------------------
async function setupWallets(client: Client): Promise<{
     vaultOwner: Wallet;
     depositor: Wallet;
     borrower: Wallet;
}> {
     let set: WalletSet | undefined;

     // In pay-only mode we MUST load existing wallets — never generate.
     const mustLoad = PAY_ONLY || USE_SAVED_WALLETS;

     if (mustLoad) {
          if (!fs.existsSync(WALLET_FILE)) {
               throw new Error(`${WALLET_FILE} not found. Run once without --pay-only to create and fund wallets.`);
          }
          set = JSON.parse(fs.readFileSync(WALLET_FILE, 'utf8')) as WalletSet;
          for (const role of ['vaultOwner', 'depositor', 'borrower'] as const) {
               if (!set[role]?.seed || !set[role]?.address) throw new Error(`${WALLET_FILE} is missing ${role}.seed or ${role}.address`);
          }
          console.log(`📂 Loaded wallets from ${WALLET_FILE}`);
     }

     const vaultOwner = set ? Wallet.fromSeed(set.vaultOwner.seed) : Wallet.generate();
     const depositor = set ? Wallet.fromSeed(set.depositor.seed) : Wallet.generate();
     const borrower = set ? Wallet.fromSeed(set.borrower.seed) : Wallet.generate();

     if (!set) {
          await client.fundWallet(vaultOwner);
          await client.fundWallet(depositor);
          await client.fundWallet(borrower);
     }

     const persisted: WalletSet = {
          vaultOwner: { address: vaultOwner.address, seed: vaultOwner.seed! },
          depositor: { address: depositor.address, seed: depositor.seed! },
          borrower: { address: borrower.address, seed: borrower.seed! },
     };
     fs.writeFileSync(WALLET_FILE, JSON.stringify(persisted, null, 2));

     console.log(`Vault Owner : ${vaultOwner.address}  Seed: ${vaultOwner.seed}`);
     console.log(`Depositor   : ${depositor.address}  Seed: ${depositor.seed}`);
     console.log(`Borrower    : ${borrower.address}  Seed: ${borrower.seed}`);

     return { vaultOwner, depositor, borrower };
}

// ---------------------------------------------------------------------------
// MPT helpers
// ---------------------------------------------------------------------------
async function createAssetMPT(client: Client, issuer: Wallet): Promise<string> {
     const tx = {
          TransactionType: 'MPTokenIssuanceCreate',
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

     const result = await client.submitAndWait(tx, { wallet: issuer, autofill: true });
     if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
          throw new Error(`MPT create failed: ${result.result.meta?.TransactionResult}`);
     }
     return (result.result.meta as any).mpt_issuance_id!;
}

async function authorizeMPT(client: Client, holder: Wallet, mptIssuanceId: string, label: string): Promise<void> {
     const tx = {
          TransactionType: 'MPTokenAuthorize',
          Account: holder.address,
          MPTokenIssuanceID: mptIssuanceId,
     };
     const result = await client.submitAndWait(tx, { wallet: holder, autofill: true });
     if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
          throw new Error(`MPT authorize (${label}) failed for ${holder.address}: ${result.result.meta?.TransactionResult}`);
     }
     console.log(`✅ ${label} MPT authorized for ${holder.address}`);
}

async function mintAsset(client: Client, issuer: Wallet, recipient: string, mptIssuanceId: string, amount: string): Promise<void> {
     if (recipient === issuer.address) {
          console.log(`⚠️  Skipping mint to issuer ${recipient} (issuer already holds tokens)`);
          return;
     }
     const tx = {
          TransactionType: 'Payment',
          Account: issuer.address,
          Destination: recipient,
          Amount: { mpt_issuance_id: mptIssuanceId, value: amount },
     };
     const result = await client.submitAndWait(tx, { wallet: issuer, autofill: true });
     if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
          throw new Error(`Mint failed: ${result.result.meta?.TransactionResult}`);
     }
     console.log(`✅ Minted ${amount} to ${recipient}`);
}

// ---------------------------------------------------------------------------
// Vault helpers
// ---------------------------------------------------------------------------
async function createVault(client: Client, owner: Wallet, assetMPTIssuanceId: string): Promise<VaultSetup> {
     const nowRipple = Math.floor(Date.now() / 1000) - 946684800;
     const subscriptionDate = nowRipple + 120;
     const redemptionDate = subscriptionDate + 86400 * 400;

     const tx: any = {
          TransactionType: 'VaultCreate',
          Account: owner.address,
          Asset: { mpt_issuance_id: assetMPTIssuanceId },
          Flags: 0,
          VaultKind: 1,
          SubscriptionDate: subscriptionDate,
          RedemptionDate: redemptionDate,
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

     validate(tx);

     const result = await client.submitAndWait(tx, { wallet: owner, autofill: true });
     if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
          console.error('VaultCreate meta:', JSON.stringify(result.result.meta, null, 2));
          throw new Error(`VaultCreate failed: ${result.result.meta?.TransactionResult}`);
     }

     const affectedNodes = (result.result.meta as any).AffectedNodes || [];
     const vaultNode = affectedNodes.find((n: any) => n.CreatedNode?.LedgerEntryType === 'Vault')?.CreatedNode;
     if (!vaultNode) throw new Error('Vault node not found');

     const newFields = vaultNode.NewFields || {};
     return {
          vaultID: vaultNode.LedgerIndex,
          assetMPTIssuanceId,
          shareMPTIssuanceId: newFields.ShareMPTID,
          vaultOwnerAddress: owner.address,
          vaultPseudoAccount: newFields.Account,
          subscriptionDate,
          redemptionDate,
     };
}

async function depositToVault(client: Client, depositor: Wallet, vaultID: string, assetMPTIssuanceId: string, amount: string): Promise<void> {
     const tx = {
          TransactionType: 'VaultDeposit',
          Account: depositor.address,
          VaultID: vaultID,
          Amount: { mpt_issuance_id: assetMPTIssuanceId, value: amount },
     };
     const result = await client.submitAndWait(tx, { wallet: depositor, autofill: true });
     if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
          throw new Error(`Deposit failed for ${depositor.address}: ${result.result.meta?.TransactionResult}`);
     }
     console.log(`✅ Deposit ${amount} by ${depositor.address}`);
}

async function withdrawFromVault(client: Client, depositor: Wallet, vaultID: string, assetMPTIssuanceId: string, amount: string): Promise<void> {
     const tx = {
          TransactionType: 'VaultWithdraw',
          Account: depositor.address,
          VaultID: vaultID,
          Amount: { mpt_issuance_id: assetMPTIssuanceId, value: amount },
     };
     const result = await client.submitAndWait(tx, { wallet: depositor, autofill: true });
     if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
          throw new Error(`Withdraw failed for ${depositor.address}: ${result.result.meta?.TransactionResult}`);
     }
     console.log(`✅ Withdraw ${amount} by ${depositor.address}`);
}

async function clawbackToVault(client: Client, vaultOwner: Wallet, holder: string, vaultID: string, assetMPTIssuanceId: string, clawbackAmount: string): Promise<void> {
     const amount: xrpl.ClawbackAmount = {
          value: clawbackAmount,
          mpt_issuance_id: assetMPTIssuanceId,
     };

     const tx: xrpl.VaultClawback = {
          TransactionType: 'VaultClawback',
          Account: vaultOwner.address,
          VaultID: vaultID,
          Amount: amount,
          Holder: holder,
     };

     const result = await client.submitAndWait(tx, { wallet: vaultOwner, autofill: true });
     if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
          throw new Error(`VaultClawback failed: ${result.result.meta?.TransactionResult}`);
     }
     console.log(`✅ Clawback ${clawbackAmount} from ${holder}`);
}

async function getVaultInfo(client: Client, vaultID: string): Promise<any> {
     const info = await client.request({
          command: 'vault_info',
          vault_id: vaultID,
          ledger_index: 'validated',
     });
     return info.result;
}

async function printVaultInfo(client: Client, vaultID: string): Promise<void> {
     try {
          const info = await getVaultInfo(client, vaultID);
          console.log('📊 Vault Info:', JSON.stringify(info.vault, null, 2));

          const account = info.vault?.Account;
          if (!account) {
               console.warn('No Account found for vault');
               return;
          }
          const response = await client.request({
               command: 'account_objects',
               account,
               ledger_index: 'validated',
          });
          console.log('📊 Vault pseudo-account objects:', JSON.stringify(response.result.account_objects, null, 2));
     } catch (err) {
          console.warn('Could not fetch vault info:', err);
     }
}

// ---------------------------------------------------------------------------
// Loan broker helpers
// ---------------------------------------------------------------------------
async function createLoanBroker(client: Client, vaultOwner: Wallet, vaultID: string): Promise<string> {
     const tx = {
          TransactionType: 'LoanBrokerSet',
          Account: vaultOwner.address,
          VaultID: vaultID,
          ManagementFeeRate: MANAGEMENT_FEE_RATE,
          CoverRateMinimum: 1000,
          CoverRateLiquidation: 500,
          DebtMaximum: '1000000',
     };
     const result = await client.submitAndWait(tx, { wallet: vaultOwner, autofill: true });
     if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
          throw new Error(`LoanBrokerSet failed: ${result.result.meta?.TransactionResult}`);
     }
     const affectedNodes = (result.result.meta as any).AffectedNodes || [];
     const brokerNode = affectedNodes.find((n: any) => n.CreatedNode?.LedgerEntryType === 'LoanBroker')?.CreatedNode;
     if (!brokerNode) throw new Error('LoanBroker node not found');
     return brokerNode.LedgerIndex;
}

async function depositFirstLossCapital(client: Client, vaultOwner: Wallet, loanBrokerID: string, assetMPTIssuanceId: string, amount: string): Promise<void> {
     const tx = {
          TransactionType: 'LoanBrokerCoverDeposit',
          Account: vaultOwner.address,
          LoanBrokerID: loanBrokerID,
          Amount: { mpt_issuance_id: assetMPTIssuanceId, value: amount },
     };
     const result = await client.submitAndWait(tx, { wallet: vaultOwner, autofill: true });
     if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
          throw new Error(`LoanBrokerCoverDeposit failed: ${result.result.meta?.TransactionResult}`);
     }
     console.log(`✅ Deposited ${amount} First-Loss Capital`);
}

// ---------------------------------------------------------------------------
// Loan helpers
// ---------------------------------------------------------------------------
async function createLoan(client: Client, vaultOwner: Wallet, borrower: Wallet, loanBrokerID: string): Promise<string | null> {
     try {
          const tx = await client.autofill({
               TransactionType: 'LoanSet',
               Account: borrower.address,
               Counterparty: vaultOwner.address,
               LoanBrokerID: loanBrokerID,
               PrincipalRequested: '100',
               InterestRate: 500,
               PaymentTotal: 12,
               PaymentInterval: 2592000,
               GracePeriod: 604800,
               LoanOriginationFee: '10',
               LoanServiceFee: '1',
               Data: convertStringToHex(JSON.stringify({ purpose: 'Test loan', terms: 'Standard' })),
          });

          const borrowerSigned = borrower.sign(tx);
          const borrowerTx = decode(borrowerSigned.tx_blob);
          const fullySigned = signLoanSetByCounterparty(vaultOwner, borrowerTx);

          const result = await client.submitAndWait(fullySigned.tx);
          if (result.result.meta?.TransactionResult === 'tesSUCCESS') {
               const loanNode = (result.result.meta as any).AffectedNodes.find((node: any) => node.CreatedNode?.LedgerEntryType === 'Loan');
               if (loanNode) {
                    const loanID = loanNode.CreatedNode.LedgerIndex;
                    console.log('✅ Loan created:', loanID);
                    console.log('Loan details:', JSON.stringify(loanNode.CreatedNode.NewFields, null, 2));
                    return loanID;
               }
               throw new Error('Loan node not found in meta');
          }
          console.error('Loan creation result:', result.result.meta?.TransactionResult);
          console.error('Full meta:', JSON.stringify(result.result.meta, null, 2));
          return null;
     } catch (error: any) {
          console.error('Loan creation error:', error?.message ?? error);
          if (error.data) console.error('Error data:', JSON.stringify(error.data, null, 2));
          return null;
     }
}

async function getLoanInfo(client: Client, loanID: string): Promise<any> {
     const result = await client.request({
          command: 'ledger_entry',
          index: loanID,
          ledger_index: 'validated',
     });
     return (result.result as any).node;
}

function summarizeLoan(node: any): string {
     if (!node) return '(not found)';

     return `remaining=${getPaymentRemaining(node)} ` + `outstanding=${getOutstandingValue(node)} ` + `principal=${Number(node.PrincipalOutstanding ?? 0)} ` + `periodic=${node.PeriodicPayment ?? 'N/A'}`;
}

function getPaymentRemaining(info: any): number {
     // XRPL may omit fields whose value is zero.
     return Number(info?.PaymentRemaining ?? 0);
}

function getOutstandingValue(info: any): number {
     const value = Number(info?.TotalValueOutstanding ?? 0);

     if (!Number.isFinite(value) || value < 0) {
          throw new Error(`Invalid TotalValueOutstanding: ${info?.TotalValueOutstanding}`);
     }

     return value;
}

function isLoanFullyPaid(info: any): boolean {
     return !!info && getPaymentRemaining(info) === 0 && getOutstandingValue(info) === 0;
}

/**
 * Pay the complete currently outstanding amount in one LoanPay transaction.
 *
 * LoanPay's tfLoanPayFull flag is deliberately used here rather than adding a
 * unit to PeriodicPayment. That old approach could overpay each installment,
 * and rapidly submitting ordinary installments does not make them due sooner.
 * MPT values are integer base units; TotalValueOutstanding is therefore sent
 * unchanged as the MPT amount.
 */
const TF_LOAN_PAY_FULL = 0x00010000;

async function payLoanFull(client: Client, borrower: Wallet, loanID: string, assetMPTIssuanceId: string, outstandingValue: number): Promise<void> {
     if (!Number.isSafeInteger(outstandingValue) || outstandingValue <= 0) {
          throw new Error(`Invalid full-pay amount from TotalValueOutstanding: ${outstandingValue}`);
     }

     const objs = await client.request({
          command: 'account_objects',
          account: borrower.address,
          ledger_index: 'validated',
     });
     const holding = objs.result.account_objects.find((o: any) => o.LedgerEntryType === 'MPToken' && o.MPTokenIssuanceID === assetMPTIssuanceId);
     const balance = Number(holding?.MPTAmount ?? 0);

     console.log(`   Borrower MPT balance: ${balance}`);
     console.log(`   Full outstanding amount: ${outstandingValue}`);
     if (!Number.isSafeInteger(balance) || balance < outstandingValue) {
          throw new Error(`Insufficient borrower MPT balance. Required: ${outstandingValue}, available: ${balance}`);
     }

     const tx: any = {
          TransactionType: 'LoanPay',
          Account: borrower.address,
          LoanID: loanID,
          Amount: { mpt_issuance_id: assetMPTIssuanceId, value: String(outstandingValue) },
          Flags: TF_LOAN_PAY_FULL,
     };
     validate(tx);
     const prepared = await client.autofill(tx);
     const signed = borrower.sign(prepared);
     const response = await client.submitAndWait(signed.tx_blob);
     assertSuccess(response, 'LoanPay (full)');
     console.log(`   ✅ Full LoanPay validated: ${outstandingValue}`);
     console.log(`   Transaction hash: ${response.result.hash ?? signed.hash}`);
}

async function waitForLoanState(client: Client, loanID: string, previousOutstanding: number, attempts = 20): Promise<any | null> {
     for (let attempt = 0; attempt < attempts; attempt++) {
          await sleep(1000);
          const current = await getLoanInfo(client, loanID);
          if (!current) return null;
          const outstanding = getOutstandingValue(current);
          if (outstanding < previousOutstanding || isLoanFullyPaid(current)) return current;
     }
     return await getLoanInfo(client, loanID);
}

async function payOffLoan(client: Client, borrower: Wallet, loanID: string, assetMPTIssuanceId: string): Promise<void> {
     console.log('\n💸 Paying off loan in full...');
     const before = await getLoanInfo(client, loanID);
     if (!before) throw new Error(`Loan ${loanID} was not found on the validated ledger.`);

     console.log(`   Before: ${summarizeLoan(before)}`);
     if (!isLoanFullyPaid(before)) {
          const outstanding = getOutstandingValue(before);
          await payLoanFull(client, borrower, loanID, assetMPTIssuanceId, outstanding);

          const after = await waitForLoanState(client, loanID, outstanding);
          if (after && !isLoanFullyPaid(after)) {
               throw new Error(`LoanPay was validated, but the loan is not fully settled. ` + `Current state: ${summarizeLoan(after)}. No LoanDelete was attempted.`);
          }
          if (!after) {
               console.log('   Loan ledger entry was removed after full repayment.');
          } else {
               console.log(`   After: ${summarizeLoan(after)}`);
          }
     } else {
          console.log('   Loan is already fully paid.');
     }

     // A loan can be auto-removed by the protocol. Delete only if it still
     // exists and the validated ledger confirms zero remaining obligation.
     const finalInfo = await getLoanInfo(client, loanID);
     if (finalInfo) {
          if (!isLoanFullyPaid(finalInfo)) {
               throw new Error(`Final payoff verification failed: ${summarizeLoan(finalInfo)}`);
          }
          console.log('\n🔒 Deleting fully paid loan...');
          await deleteLoan(client, borrower, loanID);
     } else {
          console.log('   Loan entry no longer exists; no LoanDelete is required.');
     }
     console.log('\n✅ Payoff completed successfully.');
}

async function deleteLoan(client: Client, borrower: Wallet, loanID: string): Promise<void> {
     const tx = {
          TransactionType: 'LoanDelete',
          Account: borrower.address,
          LoanID: loanID,
     };
     const result = await client.submitAndWait(tx, { wallet: borrower, autofill: true });
     if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
          throw new Error(`LoanDelete failed: ${result.result.meta?.TransactionResult}`);
     }
     console.log(`✅ Loan deleted: ${loanID}`);
}

// ---------------------------------------------------------------------------
// Pay-only path: no creation, just settle an existing loan.
// ---------------------------------------------------------------------------
async function runPayOnly(client: Client) {
     if (!fs.existsSync(VAULT_FILE)) {
          throw new Error(`${VAULT_FILE} not found — nothing to pay off.`);
     }
     const setup = JSON.parse(fs.readFileSync(VAULT_FILE, 'utf8')) as VaultSetup;

     if (!setup.loanID) {
          throw new Error(`${VAULT_FILE} has no loanID. Create a loan first.`);
     }
     if (!setup.assetMPTIssuanceId) {
          throw new Error(`${VAULT_FILE} has no assetMPTIssuanceId.`);
     }

     console.log(`📂 Loaded ${VAULT_FILE}`);
     console.log(`   vaultID  = ${setup.vaultID}`);
     console.log(`   loanID   = ${setup.loanID}`);
     console.log(`   brokerID = ${setup.loanBrokerID ?? '(not set)'}`);

     const { borrower } = await setupWallets(client);
     const before = await getLoanInfo(client, setup.loanID);
     if (!before) {
          throw new Error(`Loan ${setup.loanID} not found on ledger (already deleted?). Remove loanID from ${VAULT_FILE}.`);
     }
     if (before.Account && before.Account !== borrower.address) {
          throw new Error(`Loaded borrower ${borrower.address} does not own loan ${setup.loanID} (ledger Account: ${before.Account}).`);
     }
     console.log(`📊 Loan before: ${summarizeLoan(before)}`);

     if (isLoanFullyPaid(before)) {
          console.log('ℹ️  Loan is already fully paid; deleting it.');
          await deleteLoan(client, borrower, setup.loanID);
     } else {
          await payOffLoan(client, borrower, setup.loanID, setup.assetMPTIssuanceId);
     }

     // Mark it settled in the setup file so subsequent runs don't try again.
     setup.loanID = undefined;
     fs.writeFileSync(VAULT_FILE, JSON.stringify(setup, null, 2));
     console.log(`🧹 Cleared loanID in ${VAULT_FILE}.`);

     console.log('\n📊 Final vault state:');
     await printVaultInfo(client, setup.vaultID);
}

// ---------------------------------------------------------------------------
// Main flow
// ---------------------------------------------------------------------------
let activeClient: Client | undefined;

async function main() {
     const client = new Client(DEVNET_WS);
     activeClient = client;
     await client.connect();
     console.log('✅ Connected to XRPL Devnet');
     console.log(`   Mode: payOnly=${PAY_ONLY}, saveWallets=${USE_SAVED_WALLETS}, payLoan=${PAY_LOAN}`);
     console.log(`   argv: ${JSON.stringify(process.argv.slice(2))}`);

     if (PAY_ONLY) {
          if (PAY_LOAN) {
               console.log('ℹ️  --pay-only implies paying off; --pay-loan is ignored.');
          }
          await runPayOnly(client);
          await client.disconnect();
          console.log('\n🏁 Done');
          return;
     }

     const { vaultOwner, depositor, borrower } = await setupWallets(client);

     // 1. Asset MPT (issuer = vault owner)
     const assetMPTIssuanceId = await createAssetMPT(client, vaultOwner);
     console.log(`✅ Asset MPT created: ${assetMPTIssuanceId}`);

     // 2. Authorize participants for asset MPT
     await authorizeMPT(client, depositor, assetMPTIssuanceId, 'Asset');
     await authorizeMPT(client, borrower, assetMPTIssuanceId, 'Asset');

     // 3. Vault
     const setup = await createVault(client, vaultOwner, assetMPTIssuanceId);
     console.log(`✅ Vault created: ${setup.vaultID}`);
     console.log(`   Pseudo-account: ${setup.vaultPseudoAccount}`);
     console.log(`   Share MPT     : ${setup.shareMPTIssuanceId}`);
     console.log(`   Subscription  : ${setup.subscriptionDate}`);
     console.log(`   Redemption    : ${setup.redemptionDate}`);
     fs.writeFileSync(VAULT_FILE, JSON.stringify(setup, null, 2));

     // 4. Mint asset tokens
     await mintAsset(client, vaultOwner, depositor.address, assetMPTIssuanceId, '200000');
     await mintAsset(client, vaultOwner, borrower.address, assetMPTIssuanceId, '100000');

     // 5. Authorize share MPT for depositor
     await authorizeMPT(client, depositor, setup.shareMPTIssuanceId, 'Share');

     // 6. Deposit / Withdraw / Clawback round-trip
     await depositToVault(client, depositor, setup.vaultID, assetMPTIssuanceId, '5000');
     await withdrawFromVault(client, depositor, setup.vaultID, assetMPTIssuanceId, '50');
     await clawbackToVault(client, vaultOwner, depositor.classicAddress, setup.vaultID, assetMPTIssuanceId, '1');

     await printVaultInfo(client, setup.vaultID);

     // 7. Loan broker
     const loanBrokerID = await createLoanBroker(client, vaultOwner, setup.vaultID);
     setup.loanBrokerID = loanBrokerID;
     fs.writeFileSync(VAULT_FILE, JSON.stringify(setup, null, 2));
     console.log(`✅ Loan Broker created: ${loanBrokerID}`);

     // 8. First-loss capital
     console.log('\n💰 Depositing First-Loss Capital...');
     await depositFirstLossCapital(client, vaultOwner, loanBrokerID, assetMPTIssuanceId, '20000');

     // 9. Wait for subscription window to close (ledger-time based)
     console.log('\n⏳ Waiting for subscription window to close...');
     while (true) {
          const ledger = await client.request({ command: 'ledger', ledger_index: 'validated' });
          const closeTime = (ledger.result.ledger as any).close_time as number;
          if (closeTime >= setup.subscriptionDate) break;
          const waitSec = setup.subscriptionDate - closeTime + 5;
          console.log(`   Ledger time ${closeTime} < ${setup.subscriptionDate}; waiting ${waitSec}s...`);
          await new Promise(r => setTimeout(r, waitSec * 1000));
     }
     console.log('   ✅ Subscription window closed.');

     // 10. Create loan
     console.log('\n💰 Creating loan...');
     const loanID = await createLoan(client, vaultOwner, borrower, loanBrokerID);
     if (!loanID) throw new Error('Loan was not created');
     setup.loanID = loanID;
     fs.writeFileSync(VAULT_FILE, JSON.stringify(setup, null, 2));

     let loanInfo: any = null;
     for (let attempt = 0; attempt < 10 && !loanInfo; attempt++) {
          loanInfo = await getLoanInfo(client, loanID);
          if (!loanInfo) await sleep(1000);
     }
     if (!loanInfo) throw new Error(`Loan ${loanID} was created but could not be read from the validated ledger.`);
     console.log(`📊 Loan initial: ${summarizeLoan(loanInfo)}`);

     // 11. Optionally pay off now; otherwise leave open for the Angular app.
     if (PAY_LOAN) {
          await payOffLoan(client, borrower, loanID, assetMPTIssuanceId);
          setup.loanID = undefined;
          fs.writeFileSync(VAULT_FILE, JSON.stringify(setup, null, 2));
     } else {
          console.log('\nℹ️  Loan left OPEN for your Angular app.');
          console.log(`   loanID     = ${loanID}`);
          console.log(`   loanBroker = ${loanBrokerID}`);
          console.log(`   vault      = ${setup.vaultID}`);
          console.log(`   borrower   = ${borrower.address}`);
          console.log(`   PeriodicPayment = ${loanInfo.PeriodicPayment}`);
          console.log(`   PaymentRemaining = ${loanInfo.PaymentRemaining}`);
          console.log(`   TotalValueOutstanding = ${loanInfo.TotalValueOutstanding}`);
     }

     console.log('\n📊 Final vault state:');
     await printVaultInfo(client, setup.vaultID);

     await client.disconnect();
     console.log('\n🏁 Done');
}

main().catch(async err => {
     console.error('\n❌ Script failed:', err?.message ?? err);
     if (err?.data) console.error('Error data:', JSON.stringify(err.data, null, 2));
     try {
          if (activeClient?.isConnected()) await activeClient.disconnect();
     } catch (disconnectError) {
          console.warn('Could not disconnect cleanly:', disconnectError);
     }
     process.exitCode = 1;
});

// // combined-lending-demo.ts
// //
// // Run on XRPL Devnet:  npx tsx combined-lending-demo.ts
// //
// // Flags (all optional):
// //   --save-wallets   Reuse seeds from wallets.json instead of generating fresh wallets.
// //   --pay-loan       After creating the loan, pay it off in full and delete it.
// //   --pay-only       Do NOT create anything. Load wallets.json + vault-setup.json,
// //                    pay off the loan referenced there, then delete it.
// //
// // Without --pay-loan or --pay-only, the loan is left OPEN so your Angular app
// // can pay it off interactively.
// //
// // Artifacts:
// //   wallets.json      { vaultOwner, depositor, borrower } seeds + addresses
// //   vault-setup.json  { vaultID, assetMPTIssuanceId, shareMPTIssuanceId,
// //                       vaultOwnerAddress, vaultPseudoAccount,
// //                       subscriptionDate, redemptionDate,
// //                       loanBrokerID?, loanID? }
// // ---------------------------------------------------------------------------

// import { Client, Wallet, convertStringToHex, encodeMPTokenMetadata, MPTokenIssuanceCreateFlags, VaultWithdrawalPolicy, validate, signLoanSetByCounterparty, decode } from 'xrpl';
// import * as xrpl from 'xrpl';
// import fs from 'fs';

// const DEVNET_WS = 'wss://s.devnet.rippletest.net:51233';
// const MANAGEMENT_FEE_RATE = 1000; // 10%
// const WALLET_FILE = 'wallets.json';
// const VAULT_FILE = 'vault-setup.json';

// // ---------------------------------------------------------------------------
// // CLI flags — robust parsing supporting "-", "--", "---", and "=true"/"=false".
// // ---------------------------------------------------------------------------
// function parseArgs(argv = process.argv.slice(2)): Record<string, string | boolean> {
//      const args: Record<string, string | boolean> = {};
//      for (const raw of argv) {
//           if (!raw.startsWith('-')) continue;
//           const clean = raw.replace(/^-+/, '');
//           const eqIndex = clean.indexOf('=');
//           if (eqIndex === -1) {
//                args[clean] = true;
//           } else {
//                const key = clean.slice(0, eqIndex);
//                const val = clean.slice(eqIndex + 1);
//                args[key] = val.toLowerCase() === 'false' ? false : val.toLowerCase() === 'true' ? true : val;
//           }
//      }
//      return args;
// }

// const args = parseArgs();
// const USE_SAVED_WALLETS = args['save-wallets'] === true || args['save-wallets'] === 'true';
// const PAY_LOAN = args['pay-loan'] === true || args['pay-loan'] === 'true';
// const PAY_ONLY = args['pay-only'] === true || args['pay-only'] === 'true';

// // ---------------------------------------------------------------------------
// // Types
// // ---------------------------------------------------------------------------
// interface WalletSet {
//      vaultOwner: { address: string; seed: string };
//      depositor: { address: string; seed: string };
//      borrower: { address: string; seed: string };
// }

// interface VaultSetup {
//      vaultID: string;
//      assetMPTIssuanceId: string;
//      shareMPTIssuanceId: string;
//      vaultOwnerAddress: string;
//      vaultPseudoAccount: string;
//      subscriptionDate: number;
//      redemptionDate: number;
//      loanBrokerID?: string;
//      loanID?: string;
// }

// // ---------------------------------------------------------------------------
// // Wallet setup
// // ---------------------------------------------------------------------------
// async function setupWallets(client: Client): Promise<{
//      vaultOwner: Wallet;
//      depositor: Wallet;
//      borrower: Wallet;
// }> {
//      let set: WalletSet | undefined;

//      // In pay-only mode we MUST load existing wallets — never generate.
//      const mustLoad = PAY_ONLY || USE_SAVED_WALLETS;

//      if (mustLoad) {
//           if (!fs.existsSync(WALLET_FILE)) {
//                throw new Error(`${WALLET_FILE} not found. Run once without --pay-only to create and fund wallets.`);
//           }
//           set = JSON.parse(fs.readFileSync(WALLET_FILE, 'utf8')) as WalletSet;
//           console.log(`📂 Loaded wallets from ${WALLET_FILE}`);
//      }

//      const vaultOwner = set ? Wallet.fromSeed(set.vaultOwner.seed) : Wallet.generate();
//      const depositor = set ? Wallet.fromSeed(set.depositor.seed) : Wallet.generate();
//      const borrower = set ? Wallet.fromSeed(set.borrower.seed) : Wallet.generate();

//      if (!set) {
//           await client.fundWallet(vaultOwner);
//           await client.fundWallet(depositor);
//           await client.fundWallet(borrower);
//      }

//      const persisted: WalletSet = {
//           vaultOwner: { address: vaultOwner.address, seed: vaultOwner.seed! },
//           depositor: { address: depositor.address, seed: depositor.seed! },
//           borrower: { address: borrower.address, seed: borrower.seed! },
//      };
//      fs.writeFileSync(WALLET_FILE, JSON.stringify(persisted, null, 2));

//      console.log(`Vault Owner : ${vaultOwner.address}  Seed: ${vaultOwner.seed}`);
//      console.log(`Depositor   : ${depositor.address}  Seed: ${depositor.seed}`);
//      console.log(`Borrower    : ${borrower.address}  Seed: ${borrower.seed}`);

//      return { vaultOwner, depositor, borrower };
// }

// // ---------------------------------------------------------------------------
// // MPT helpers
// // ---------------------------------------------------------------------------
// async function createAssetMPT(client: Client, issuer: Wallet): Promise<string> {
//      const tx = {
//           TransactionType: 'MPTokenIssuanceCreate',
//           Account: issuer.address,
//           AssetScale: 6,
//           Flags: MPTokenIssuanceCreateFlags.tfMPTCanTransfer | MPTokenIssuanceCreateFlags.tfMPTCanClawback | MPTokenIssuanceCreateFlags.tfMPTCanTrade | MPTokenIssuanceCreateFlags.tfMPTCanEscrow | MPTokenIssuanceCreateFlags.tfMPTCanLock,
//           MPTokenMetadata: encodeMPTokenMetadata({
//                ticker: 'DEMO',
//                name: 'Demo Asset',
//                desc: 'Test asset for lending / vault demo',
//                icon: 'https://example.com/demo.png',
//                asset_class: 'defi',
//                issuer_name: 'Test Issuer',
//           }),
//      };

//      const result = await client.submitAndWait(tx, { wallet: issuer, autofill: true });
//      if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
//           throw new Error(`MPT create failed: ${result.result.meta?.TransactionResult}`);
//      }
//      return (result.result.meta as any).mpt_issuance_id!;
// }

// async function authorizeMPT(client: Client, holder: Wallet, mptIssuanceId: string, label: string): Promise<void> {
//      const tx = {
//           TransactionType: 'MPTokenAuthorize',
//           Account: holder.address,
//           MPTokenIssuanceID: mptIssuanceId,
//      };
//      const result = await client.submitAndWait(tx, { wallet: holder, autofill: true });
//      if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
//           throw new Error(`MPT authorize (${label}) failed for ${holder.address}: ${result.result.meta?.TransactionResult}`);
//      }
//      console.log(`✅ ${label} MPT authorized for ${holder.address}`);
// }

// async function mintAsset(client: Client, issuer: Wallet, recipient: string, mptIssuanceId: string, amount: string): Promise<void> {
//      if (recipient === issuer.address) {
//           console.log(`⚠️  Skipping mint to issuer ${recipient} (issuer already holds tokens)`);
//           return;
//      }
//      const tx = {
//           TransactionType: 'Payment',
//           Account: issuer.address,
//           Destination: recipient,
//           Amount: { mpt_issuance_id: mptIssuanceId, value: amount },
//      };
//      const result = await client.submitAndWait(tx, { wallet: issuer, autofill: true });
//      if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
//           throw new Error(`Mint failed: ${result.result.meta?.TransactionResult}`);
//      }
//      console.log(`✅ Minted ${amount} to ${recipient}`);
// }

// // ---------------------------------------------------------------------------
// // Vault helpers
// // ---------------------------------------------------------------------------
// async function createVault(client: Client, owner: Wallet, assetMPTIssuanceId: string): Promise<VaultSetup> {
//      const nowRipple = Math.floor(Date.now() / 1000) - 946684800;
//      const subscriptionDate = nowRipple + 120;
//      const redemptionDate = subscriptionDate + 86400 * 400;

//      const tx: any = {
//           TransactionType: 'VaultCreate',
//           Account: owner.address,
//           Asset: { mpt_issuance_id: assetMPTIssuanceId },
//           Flags: 0,
//           VaultKind: 1,
//           SubscriptionDate: subscriptionDate,
//           RedemptionDate: redemptionDate,
//           Data: convertStringToHex(JSON.stringify({ n: 'Combined Demo Vault', w: 'example.com' })),
//           MPTokenMetadata: encodeMPTokenMetadata({
//                ticker: 'VLT',
//                name: 'Vault Shares',
//                desc: 'Pro-rata ownership shares',
//                icon: 'https://example.com/vault-icon.png',
//                issuer_name: owner.address,
//                asset_class: 'defi',
//           }),
//           AssetsMaximum: '0',
//           WithdrawalPolicy: VaultWithdrawalPolicy.vaultStrategyFirstComeFirstServe,
//      };

//      validate(tx);

//      const result = await client.submitAndWait(tx, { wallet: owner, autofill: true });
//      if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
//           console.error('VaultCreate meta:', JSON.stringify(result.result.meta, null, 2));
//           throw new Error(`VaultCreate failed: ${result.result.meta?.TransactionResult}`);
//      }

//      const affectedNodes = (result.result.meta as any).AffectedNodes || [];
//      const vaultNode = affectedNodes.find((n: any) => n.CreatedNode?.LedgerEntryType === 'Vault')?.CreatedNode;
//      if (!vaultNode) throw new Error('Vault node not found');

//      const newFields = vaultNode.NewFields || {};
//      return {
//           vaultID: vaultNode.LedgerIndex,
//           assetMPTIssuanceId,
//           shareMPTIssuanceId: newFields.ShareMPTID,
//           vaultOwnerAddress: owner.address,
//           vaultPseudoAccount: newFields.Account,
//           subscriptionDate,
//           redemptionDate,
//      };
// }

// async function depositToVault(client: Client, depositor: Wallet, vaultID: string, assetMPTIssuanceId: string, amount: string): Promise<void> {
//      const tx = {
//           TransactionType: 'VaultDeposit',
//           Account: depositor.address,
//           VaultID: vaultID,
//           Amount: { mpt_issuance_id: assetMPTIssuanceId, value: amount },
//      };
//      const result = await client.submitAndWait(tx, { wallet: depositor, autofill: true });
//      if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
//           throw new Error(`Deposit failed for ${depositor.address}: ${result.result.meta?.TransactionResult}`);
//      }
//      console.log(`✅ Deposit ${amount} by ${depositor.address}`);
// }

// async function withdrawFromVault(client: Client, depositor: Wallet, vaultID: string, assetMPTIssuanceId: string, amount: string): Promise<void> {
//      const tx = {
//           TransactionType: 'VaultWithdraw',
//           Account: depositor.address,
//           VaultID: vaultID,
//           Amount: { mpt_issuance_id: assetMPTIssuanceId, value: amount },
//      };
//      const result = await client.submitAndWait(tx, { wallet: depositor, autofill: true });
//      if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
//           throw new Error(`Withdraw failed for ${depositor.address}: ${result.result.meta?.TransactionResult}`);
//      }
//      console.log(`✅ Withdraw ${amount} by ${depositor.address}`);
// }

// async function clawbackToVault(client: Client, vaultOwner: Wallet, holder: string, vaultID: string, assetMPTIssuanceId: string, clawbackAmount: string): Promise<void> {
//      const amount: xrpl.ClawbackAmount = {
//           value: clawbackAmount,
//           mpt_issuance_id: assetMPTIssuanceId,
//      };

//      const tx: xrpl.VaultClawback = {
//           TransactionType: 'VaultClawback',
//           Account: vaultOwner.address,
//           VaultID: vaultID,
//           Amount: amount,
//           Holder: holder,
//      };

//      const result = await client.submitAndWait(tx, { wallet: vaultOwner, autofill: true });
//      if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
//           throw new Error(`VaultClawback failed: ${result.result.meta?.TransactionResult}`);
//      }
//      console.log(`✅ Clawback ${clawbackAmount} from ${holder}`);
// }

// async function getVaultInfo(client: Client, vaultID: string): Promise<any> {
//      const info = await client.request({
//           command: 'vault_info',
//           vault_id: vaultID,
//           ledger_index: 'validated',
//      });
//      return info.result;
// }

// async function printVaultInfo(client: Client, vaultID: string): Promise<void> {
//      try {
//           const info = await getVaultInfo(client, vaultID);
//           console.log('📊 Vault Info:', JSON.stringify(info.vault, null, 2));

//           const account = info.vault?.Account;
//           if (!account) {
//                console.warn('No Account found for vault');
//                return;
//           }
//           const response = await client.request({
//                command: 'account_objects',
//                account,
//                ledger_index: 'validated',
//           });
//           console.log('📊 Vault pseudo-account objects:', JSON.stringify(response.result.account_objects, null, 2));
//      } catch (err) {
//           console.warn('Could not fetch vault info:', err);
//      }
// }

// // ---------------------------------------------------------------------------
// // Loan broker helpers
// // ---------------------------------------------------------------------------
// async function createLoanBroker(client: Client, vaultOwner: Wallet, vaultID: string): Promise<string> {
//      const tx = {
//           TransactionType: 'LoanBrokerSet',
//           Account: vaultOwner.address,
//           VaultID: vaultID,
//           ManagementFeeRate: MANAGEMENT_FEE_RATE,
//           CoverRateMinimum: 1000,
//           CoverRateLiquidation: 500,
//           DebtMaximum: '1000000',
//      };
//      const result = await client.submitAndWait(tx, { wallet: vaultOwner, autofill: true });
//      if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
//           throw new Error(`LoanBrokerSet failed: ${result.result.meta?.TransactionResult}`);
//      }
//      const affectedNodes = (result.result.meta as any).AffectedNodes || [];
//      const brokerNode = affectedNodes.find((n: any) => n.CreatedNode?.LedgerEntryType === 'LoanBroker')?.CreatedNode;
//      if (!brokerNode) throw new Error('LoanBroker node not found');
//      return brokerNode.LedgerIndex;
// }

// async function depositFirstLossCapital(client: Client, vaultOwner: Wallet, loanBrokerID: string, assetMPTIssuanceId: string, amount: string): Promise<void> {
//      const tx = {
//           TransactionType: 'LoanBrokerCoverDeposit',
//           Account: vaultOwner.address,
//           LoanBrokerID: loanBrokerID,
//           Amount: { mpt_issuance_id: assetMPTIssuanceId, value: amount },
//      };
//      const result = await client.submitAndWait(tx, { wallet: vaultOwner, autofill: true });
//      if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
//           throw new Error(`LoanBrokerCoverDeposit failed: ${result.result.meta?.TransactionResult}`);
//      }
//      console.log(`✅ Deposited ${amount} First-Loss Capital`);
// }

// // ---------------------------------------------------------------------------
// // Loan helpers
// // ---------------------------------------------------------------------------
// async function createLoan(client: Client, vaultOwner: Wallet, borrower: Wallet, loanBrokerID: string): Promise<string | null> {
//      try {
//           const tx = await client.autofill({
//                TransactionType: 'LoanSet',
//                Account: borrower.address,
//                Counterparty: vaultOwner.address,
//                LoanBrokerID: loanBrokerID,
//                PrincipalRequested: '100',
//                InterestRate: 500,
//                PaymentTotal: 12,
//                PaymentInterval: 2592000,
//                GracePeriod: 604800,
//                LoanOriginationFee: '10',
//                LoanServiceFee: '1',
//                Data: convertStringToHex(JSON.stringify({ purpose: 'Test loan', terms: 'Standard' })),
//           });

//           const borrowerSigned = borrower.sign(tx);
//           const borrowerTx = decode(borrowerSigned.tx_blob);
//           const fullySigned = signLoanSetByCounterparty(vaultOwner, borrowerTx);

//           const result = await client.submitAndWait(fullySigned.tx);
//           if (result.result.meta?.TransactionResult === 'tesSUCCESS') {
//                const loanNode = (result.result.meta as any).AffectedNodes.find((node: any) => node.CreatedNode?.LedgerEntryType === 'Loan');
//                if (loanNode) {
//                     const loanID = loanNode.CreatedNode.LedgerIndex;
//                     console.log('✅ Loan created:', loanID);
//                     console.log('Loan details:', JSON.stringify(loanNode.CreatedNode.NewFields, null, 2));
//                     return loanID;
//                }
//                throw new Error('Loan node not found in meta');
//           }
//           console.error('Loan creation result:', result.result.meta?.TransactionResult);
//           console.error('Full meta:', JSON.stringify(result.result.meta, null, 2));
//           return null;
//      } catch (error: any) {
//           console.error('Loan creation error:', error.message);
//           if (error.data) console.error('Error data:', JSON.stringify(error.data, null, 2));
//           return null;
//      }
// }

// async function getLoanInfo(client: Client, loanID: string): Promise<any> {
//      const result = await client.request({
//           command: 'ledger_entry',
//           index: loanID,
//           ledger_index: 'validated',
//      });
//      return (result.result as any).node;
// }

// function summarizeLoan(node: any): string {
//      if (!node) return '(not found)';

//      return `remaining=${getPaymentRemaining(node)} ` + `outstanding=${getOutstandingValue(node)} ` + `principal=${Number(node.PrincipalOutstanding ?? 0)} ` + `periodic=${node.PeriodicPayment ?? 'N/A'}`;
// }

// function getPaymentRemaining(info: any): number {
//      // XRPL may omit fields whose value is zero.
//      return Number(info?.PaymentRemaining ?? 0);
// }

// function getOutstandingValue(info: any): number {
//      const value = Number(info?.TotalValueOutstanding ?? 0);

//      if (!Number.isFinite(value) || value < 0) {
//           throw new Error(`Invalid TotalValueOutstanding: ${info?.TotalValueOutstanding}`);
//      }

//      return value;
// }

// function isLoanFullyPaid(info: any): boolean {
//      return !!info && getPaymentRemaining(info) === 0 && getOutstandingValue(info) === 0;
// }

// async function payLoan(client: Client, borrower: Wallet, loanID: string, assetMPTIssuanceId: string, amount: string): Promise<void> {
//      const paymentAmount = Number(amount);

//      if (!Number.isSafeInteger(paymentAmount) || paymentAmount <= 0) {
//           throw new Error(`Invalid LoanPay amount: ${amount}`);
//      }

//      const objs = await client.request({
//           command: 'account_objects',
//           account: borrower.address,
//           ledger_index: 'validated',
//      });

//      const mptHolding = objs.result.account_objects.find((o: any) => o.LedgerEntryType === 'MPToken' && o.MPTokenIssuanceID === assetMPTIssuanceId);

//      const balance = Number(mptHolding?.MPTAmount ?? 0);

//      console.log(`   Borrower MPT balance: ${balance}`);
//      console.log(`   LoanPay amount: ${paymentAmount}`);

//      if (balance < paymentAmount) {
//           throw new Error(`Insufficient MPT balance. Required: ${paymentAmount}, available: ${balance}`);
//      }

//      const tx = {
//           TransactionType: 'LoanPay',
//           Account: borrower.address,
//           LoanID: loanID,
//           Amount: {
//                mpt_issuance_id: assetMPTIssuanceId,
//                value: paymentAmount.toString(),
//           },
//           Fee: '50',
//      };

//      const prepared = await client.autofill(tx);
//      prepared.LastLedgerSequence = (await client.getLedgerIndex()) + 200;

//      console.log('   Submitted Amount:', JSON.stringify(prepared.Amount));

//      const signed = borrower.sign(prepared);
//      const result = await client.submitAndWait(signed.tx_blob);

//      const txResult = result.result.meta?.TransactionResult;

//      if (txResult !== 'tesSUCCESS') {
//           throw new Error(`LoanPay failed: ${txResult}`);
//      }

//      console.log(`   ✅ LoanPay transaction validated: ${paymentAmount}`);
// }

// async function payOffLoan(client: Client, borrower: Wallet, loanID: string, assetMPTIssuanceId: string): Promise<void> {
//      console.log('\n💸 Paying off loan...');

//      const MAX_PAYMENTS = 64;
//      let successfulPayments = 0;
//      let fullyPaid = false;

//      for (let i = 0; i < MAX_PAYMENTS; i++) {
//           const before = await getLoanInfo(client, loanID);

//           if (!before) {
//                throw new Error(`Loan ${loanID} disappeared before payoff was confirmed.`);
//           }

//           if (isLoanFullyPaid(before)) {
//                fullyPaid = true;
//                console.log(`\n✅ Loan already fully paid after ${successfulPayments} payments.`);
//                break;
//           }

//           const remaining = getPaymentRemaining(before);
//           const outstanding = getOutstandingValue(before);
//           const periodicPayment = Number(before.PeriodicPayment);

//           if (!Number.isInteger(remaining) || remaining < 0) {
//                throw new Error(`Invalid PaymentRemaining: ${before.PaymentRemaining}`);
//           }

//           if (!Number.isFinite(outstanding) || outstanding <= 0) {
//                throw new Error(`Invalid TotalValueOutstanding: ${before.TotalValueOutstanding}`);
//           }

//           if (!Number.isFinite(periodicPayment) || periodicPayment <= 0) {
//                throw new Error(`Invalid PeriodicPayment: ${before.PeriodicPayment}`);
//           }

//           console.log(`\n   Payment ${i + 1}`);
//           console.log(`   Before: ${summarizeLoan(before)}`);

//           const amountToPay = remaining <= 1 ? Math.ceil(outstanding) + 1 : Math.ceil(periodicPayment) + 1;

//           console.log(`   Payment amount: ${amountToPay}`);

//           await payLoan(client, borrower, loanID, assetMPTIssuanceId, amountToPay.toString());

//           successfulPayments++;

//           // Wait for the validated ledger to reflect the payment.
//           let after: any = null;
//           let stateChanged = false;

//           for (let attempt = 0; attempt < 20; attempt++) {
//                await new Promise(resolve => setTimeout(resolve, 1000));

//                after = await getLoanInfo(client, loanID);

//                // The loan may be removed automatically when fully repaid.
//                if (!after) {
//                     if (remaining === 1) {
//                          fullyPaid = true;
//                          stateChanged = true;
//                          console.log('   ✅ Loan entry removed after final payment.');
//                          break;
//                     }

//                     throw new Error(`Loan disappeared unexpectedly after payment ${successfulPayments}.`);
//                }

//                const remainingAfter = getPaymentRemaining(after);
//                const outstandingAfter = getOutstandingValue(after);

//                if (remainingAfter < remaining || outstandingAfter < outstanding) {
//                     stateChanged = true;
//                     break;
//                }

//                if (isLoanFullyPaid(after)) {
//                     fullyPaid = true;
//                     stateChanged = true;
//                     break;
//                }
//           }

//           if (!stateChanged) {
//                throw new Error(`Payment ${successfulPayments} was validated, but loan state did not change. ` + `Current state: ${summarizeLoan(after)}`);
//           }

//           if (after) {
//                console.log(`   After:  ${summarizeLoan(after)}`);

//                if (isLoanFullyPaid(after)) {
//                     fullyPaid = true;
//                }
//           }

//           if (fullyPaid) {
//                console.log('\n✅ All loan payments completed.');
//                break;
//           }
//      }

//      if (!fullyPaid) {
//           const finalInfo = await getLoanInfo(client, loanID);

//           if (!isLoanFullyPaid(finalInfo)) {
//                throw new Error(`Loan did not fully settle after ${successfulPayments} payments. ` + `Remaining state: ${finalInfo ? summarizeLoan(finalInfo) : 'loan entry missing'}`);
//           }

//           fullyPaid = true;
//      }

//      console.log('\n📊 Final loan state:');

//      const finalInfo = await getLoanInfo(client, loanID);

//      if (finalInfo) {
//           if (!isLoanFullyPaid(finalInfo)) {
//                throw new Error(`Final loan verification failed: ${summarizeLoan(finalInfo)}`);
//           }

//           console.log(`   ${summarizeLoan(finalInfo)}`);

//           console.log('\n🔒 Deleting fully paid loan...');
//           await deleteLoan(client, borrower, loanID);
//      } else {
//           console.log('   Loan entry no longer exists on the validated ledger.');
//           console.log('   No LoanDelete transaction is necessary.');
//      }

//      console.log(`\n✅ Payoff completed successfully. Payments made: ${successfulPayments}`);
// }

// async function deleteLoan(client: Client, borrower: Wallet, loanID: string): Promise<void> {
//      const tx = {
//           TransactionType: 'LoanDelete',
//           Account: borrower.address,
//           LoanID: loanID,
//      };
//      const result = await client.submitAndWait(tx, { wallet: borrower, autofill: true });
//      if (result.result.meta?.TransactionResult !== 'tesSUCCESS') {
//           throw new Error(`LoanDelete failed: ${result.result.meta?.TransactionResult}`);
//      }
//      console.log(`✅ Loan deleted: ${loanID}`);
// }

// // ---------------------------------------------------------------------------
// // Pay-only path: no creation, just settle an existing loan.
// // ---------------------------------------------------------------------------
// async function runPayOnly(client: Client) {
//      if (!fs.existsSync(VAULT_FILE)) {
//           throw new Error(`${VAULT_FILE} not found — nothing to pay off.`);
//      }
//      const setup = JSON.parse(fs.readFileSync(VAULT_FILE, 'utf8')) as VaultSetup;

//      if (!setup.loanID) {
//           throw new Error(`${VAULT_FILE} has no loanID. Create a loan first.`);
//      }
//      if (!setup.assetMPTIssuanceId) {
//           throw new Error(`${VAULT_FILE} has no assetMPTIssuanceId.`);
//      }

//      console.log(`📂 Loaded ${VAULT_FILE}`);
//      console.log(`   vaultID  = ${setup.vaultID}`);
//      console.log(`   loanID   = ${setup.loanID}`);
//      console.log(`   brokerID = ${setup.loanBrokerID ?? '(not set)'}`);

//      const { borrower } = await setupWallets(client);

//      const before = await getLoanInfo(client, setup.loanID);
//      if (!before) {
//           throw new Error(`Loan ${setup.loanID} not found on ledger (already deleted?). Remove loanID from ${VAULT_FILE}.`);
//      }
//      console.log(`📊 Loan before: ${summarizeLoan(before)}`);

//      if (isLoanFullyPaid(before)) {
//           console.log('ℹ️  Loan is already fully paid; deleting it.');
//           await deleteLoan(client, borrower, setup.loanID);
//      } else {
//           await payOffLoan(client, borrower, setup.loanID, setup.assetMPTIssuanceId);
//      }

//      // Mark it settled in the setup file so subsequent runs don't try again.
//      setup.loanID = undefined;
//      fs.writeFileSync(VAULT_FILE, JSON.stringify(setup, null, 2));
//      console.log(`🧹 Cleared loanID in ${VAULT_FILE}.`);

//      console.log('\n📊 Final vault state:');
//      await printVaultInfo(client, setup.vaultID);
// }

// // ---------------------------------------------------------------------------
// // Main flow
// // ---------------------------------------------------------------------------
// async function main() {
//      const client = new Client(DEVNET_WS);
//      await client.connect();
//      console.log('✅ Connected to XRPL Devnet');
//      console.log(`   Mode: payOnly=${PAY_ONLY}, saveWallets=${USE_SAVED_WALLETS}, payLoan=${PAY_LOAN}`);
//      console.log(`   argv: ${JSON.stringify(process.argv.slice(2))}`);

//      if (PAY_ONLY) {
//           if (PAY_LOAN) {
//                console.log('ℹ️  --pay-only implies paying off; --pay-loan is ignored.');
//           }
//           await runPayOnly(client);
//           await client.disconnect();
//           console.log('\n🏁 Done');
//           return;
//      }

//      const { vaultOwner, depositor, borrower } = await setupWallets(client);

//      // 1. Asset MPT (issuer = vault owner)
//      const assetMPTIssuanceId = await createAssetMPT(client, vaultOwner);
//      console.log(`✅ Asset MPT created: ${assetMPTIssuanceId}`);

//      // 2. Authorize participants for asset MPT
//      await authorizeMPT(client, depositor, assetMPTIssuanceId, 'Asset');
//      await authorizeMPT(client, borrower, assetMPTIssuanceId, 'Asset');

//      // 3. Vault
//      const setup = await createVault(client, vaultOwner, assetMPTIssuanceId);
//      console.log(`✅ Vault created: ${setup.vaultID}`);
//      console.log(`   Pseudo-account: ${setup.vaultPseudoAccount}`);
//      console.log(`   Share MPT     : ${setup.shareMPTIssuanceId}`);
//      console.log(`   Subscription  : ${setup.subscriptionDate}`);
//      console.log(`   Redemption    : ${setup.redemptionDate}`);

//      // 4. Mint asset tokens
//      await mintAsset(client, vaultOwner, depositor.address, assetMPTIssuanceId, '200000');
//      await mintAsset(client, vaultOwner, borrower.address, assetMPTIssuanceId, '100000');

//      // 5. Authorize share MPT for depositor
//      await authorizeMPT(client, depositor, setup.shareMPTIssuanceId, 'Share');

//      // 6. Deposit / Withdraw / Clawback round-trip
//      await depositToVault(client, depositor, setup.vaultID, assetMPTIssuanceId, '5000');
//      await withdrawFromVault(client, depositor, setup.vaultID, assetMPTIssuanceId, '50');
//      await clawbackToVault(client, vaultOwner, depositor.classicAddress, setup.vaultID, assetMPTIssuanceId, '1');

//      await printVaultInfo(client, setup.vaultID);

//      // 7. Loan broker
//      const loanBrokerID = await createLoanBroker(client, vaultOwner, setup.vaultID);
//      setup.loanBrokerID = loanBrokerID;
//      fs.writeFileSync(VAULT_FILE, JSON.stringify(setup, null, 2));
//      console.log(`✅ Loan Broker created: ${loanBrokerID}`);

//      // 8. First-loss capital
//      console.log('\n💰 Depositing First-Loss Capital...');
//      await depositFirstLossCapital(client, vaultOwner, loanBrokerID, assetMPTIssuanceId, '20000');

//      // 9. Wait for subscription window to close (ledger-time based)
//      console.log('\n⏳ Waiting for subscription window to close...');
//      while (true) {
//           const ledger = await client.request({ command: 'ledger', ledger_index: 'validated' });
//           const closeTime = (ledger.result.ledger as any).close_time as number;
//           if (closeTime >= setup.subscriptionDate) break;
//           const waitSec = setup.subscriptionDate - closeTime + 5;
//           console.log(`   Ledger time ${closeTime} < ${setup.subscriptionDate}; waiting ${waitSec}s...`);
//           await new Promise(r => setTimeout(r, waitSec * 1000));
//      }
//      console.log('   ✅ Subscription window closed.');

//      // 10. Create loan
//      console.log('\n💰 Creating loan...');
//      const loanID = await createLoan(client, vaultOwner, borrower, loanBrokerID);
//      if (!loanID) throw new Error('Loan was not created');
//      setup.loanID = loanID;
//      fs.writeFileSync(VAULT_FILE, JSON.stringify(setup, null, 2));

//      const loanInfo = await getLoanInfo(client, loanID);
//      console.log(`📊 Loan initial: ${summarizeLoan(loanInfo)}`);

//      // 11. Optionally pay off now; otherwise leave open for the Angular app.
//      if (PAY_LOAN) {
//           await payOffLoan(client, borrower, loanID, assetMPTIssuanceId);
//           setup.loanID = undefined;
//           fs.writeFileSync(VAULT_FILE, JSON.stringify(setup, null, 2));
//      } else {
//           console.log('\nℹ️  Loan left OPEN for your Angular app.');
//           console.log(`   loanID     = ${loanID}`);
//           console.log(`   loanBroker = ${loanBrokerID}`);
//           console.log(`   vault      = ${setup.vaultID}`);
//           console.log(`   borrower   = ${borrower.address}`);
//           console.log(`   PeriodicPayment = ${loanInfo.PeriodicPayment}`);
//           console.log(`   PaymentRemaining = ${loanInfo.PaymentRemaining}`);
//           console.log(`   TotalValueOutstanding = ${loanInfo.TotalValueOutstanding}`);
//      }

//      console.log('\n📊 Final vault state:');
//      await printVaultInfo(client, setup.vaultID);

//      await client.disconnect();
//      console.log('\n🏁 Done');
// }

// main().catch(err => {
//      console.error(err);
//      process.exit(1);
// });

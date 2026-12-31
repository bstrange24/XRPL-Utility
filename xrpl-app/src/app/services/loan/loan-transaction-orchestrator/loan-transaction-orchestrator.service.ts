import { inject, Injectable } from '@angular/core';
import { AppConstants } from '../../../core/app.constants';
import { LoanConfig } from '../../../components/loan/constants/loan.types';
import { LoanTxTypes } from '../../../components/loan/constants/loan.constants';
import { LoanTransactionBuilderService } from '../loan-transaction-builder/loan-transaction-builder.service';
import { LoanStoreService } from '../loan-store/loan-store.service';
import { subtractLedgerDecimal } from '../loan-amount-math/loan-amount-math';
import { SufficentAccountBalanceService } from '../../utils/sufficent-account-balance/sufficent-account-balance.service';
import { XrplTxOptionsStore } from '../../../components/shared/stores/xrpl-tx-options.store';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { TransactionOptionalFieldsService } from '../../transaction-optional-fields/transaction-optional-fields.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { ToastService } from '../../utils/toast/toast.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import * as xrpl from 'xrpl';

type LoanTxMeta = {
     buildTx: (args: { orchestrator: LoanTransactionOrchestratorService; env: any; wallet: any; loan: any; amount?: string; vault: any; loanBroker: any }) => xrpl.Transaction | Promise<xrpl.Transaction>;
     simulationToastMessage: (args: { orchestrator: LoanTransactionOrchestratorService; loan: any; amount?: string }) => string;
     successMessage: (args: { orchestrator: LoanTransactionOrchestratorService; loan: any; amount?: string }) => string;
};

const LOAN_META: Record<LoanTxTypes, LoanTxMeta> = {
     createLoan: {
          buildTx: ({ orchestrator, env, wallet, loan }) => orchestrator.loanTransactionBuilderService.buildLoanSetTx(env.wallet || wallet, env, loan),
          simulationToastMessage: ({ orchestrator, loan }) => `Simulated creating Loan with Broker ID ${loan.loanBrokerId || 'N/A'}`,
          successMessage: ({ orchestrator, loan }) => {
               const brokerId = loan.loanBrokerId || '';
               const shortId = brokerId.length > 16 ? `${brokerId.slice(0, 8)}...${brokerId.slice(-8)}` : brokerId;
               return `Successfully created Loan for Broker ${shortId}`;
          },
     },
     payLoan: {
          buildTx: ({ orchestrator, env, wallet, loan, vault, loanBroker, amount }) => {
               const loanAsset = loan.assetType || { currency: 'XRP' };
               return orchestrator.loanTransactionBuilderService.buildLoanPayTx(env.wallet || wallet, env, loan, vault, loanBroker, amount, loanAsset);
          },
          simulationToastMessage: ({ orchestrator, loan, amount }) => `Simulated paying ${amount || '0'} on Loan ${loan.selectedLoanId || 'N/A'}`,
          successMessage: ({ orchestrator, loan, amount }) => {
               const loanId = loan.selectedLoanId || '';
               const shortId = loanId.length > 16 ? `${loanId.slice(0, 8)}...${loanId.slice(-8)}` : loanId;
               return `Loan payment validated for ${shortId}. The ledger may apply less than the submitted maximum; inspect transaction metadata for the actual amount.`;
          },
     },
     deleteLoan: {
          buildTx: ({ orchestrator, env, wallet, loan }) => orchestrator.loanTransactionBuilderService.buildLoanDeleteTx(env.wallet || wallet, env, loan),
          simulationToastMessage: ({ orchestrator, loan }) => `Simulated closing Loan ${loan.selectedLoanId || 'N/A'}`,
          successMessage: ({ orchestrator, loan }) => {
               const loanId = loan.selectedLoanId || '';
               const shortId = loanId.length > 16 ? `${loanId.slice(0, 8)}...${loanId.slice(-8)}` : loanId;
               return `Successfully closed Loan ${shortId}`;
          },
     },
     defaultLoan: {
          buildTx: ({ orchestrator, env, wallet, loan }) => orchestrator.loanTransactionBuilderService.buildLoanManageTx(env.wallet || wallet, env, { ...loan, tfLoanDefault: true }),
          simulationToastMessage: ({ loan }) => `Simulated defaulting Loan ${loan.selectedLoanId || 'N/A'}`,
          successMessage: ({ loan }) => `Successfully defaulted Loan ${loan.selectedLoanId || 'N/A'}`,
     },
     impairLoan: {
          buildTx: ({ orchestrator, env, wallet, loan }) => orchestrator.loanTransactionBuilderService.buildLoanManageTx(env.wallet || wallet, env, { ...loan, tfLoanImpair: true }),
          simulationToastMessage: ({ loan }) => `Simulated impairing Loan ${loan.selectedLoanId || 'N/A'}`,
          successMessage: ({ loan }) => `Successfully impaired Loan ${loan.selectedLoanId || 'N/A'}`,
     },
     unimpairLoan: {
          buildTx: ({ orchestrator, env, wallet, loan }) => orchestrator.loanTransactionBuilderService.buildLoanManageTx(env.wallet || wallet, env, { ...loan, tfLoanUnimpair: true }),
          simulationToastMessage: ({ loan }) => `Simulated un-impairing Loan ${loan.selectedLoanId || 'N/A'}`,
          successMessage: ({ loan }) => `Successfully un-impaired Loan ${loan.selectedLoanId || 'N/A'}`,
     },
};

@Injectable({
     providedIn: 'root',
})
export class LoanTransactionOrchestratorService {
     private readonly txEnvironmentService = inject(TxEnvironmentService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly xrplTransactionOrchestratorService = inject(XrplTransactionOrchestratorService);
     public readonly utilsService = inject(UtilsService);
     public readonly toastService = inject(ToastService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly transactionOptionalFieldsService = inject(TransactionOptionalFieldsService);
     public readonly sufficentAccountBalanceService = inject(SufficentAccountBalanceService);
     public readonly loanTransactionBuilderService = inject(LoanTransactionBuilderService);
     private readonly loanStore = inject(LoanStoreService);

     private async handleIndependentCosign(client: xrpl.Client, wallet: xrpl.Wallet, env: any, loan: any, txOptions: any): Promise<{ success: boolean; hash?: string; error?: string; mode?: 'simulate' | 'submit' }> {
          const signedBlob = String(loan.loanSignedBlob ?? '').replace(/\s+/g, '');
          if (!signedBlob) {
               const tx = await this.loanTransactionBuilderService.buildLoanSetTx(wallet, env, loan, true);
               const prepared = await client.autofill(tx as any);
               const baseFee = BigInt(env.fee || '12');
               if (BigInt(String(prepared.Fee ?? 0)) < baseFee * 5n) prepared.Fee = (baseFee * 5n).toString();
               const firstSigned = wallet.sign(prepared);
               this.loanStore.setField('loanSigningRequestBlob', firstSigned.tx_blob);
               this.loanStore.setField('loanSignedBlob', '');
               return { success: false, error: 'Broker-signed request prepared. Copy it to the borrower for independent signing, then paste the cosigned blob.' };
          }

          const original = String(loan.loanSigningRequestBlob ?? '').replace(/\s+/g, '');
          if (!original) throw new Error('Prepare a broker-signed request before importing a borrower signature.');

          if (!/^[0-9a-fA-F]+$/.test(signedBlob) || signedBlob.length % 2 !== 0) {
               throw new Error('Cosigned blob must be hexadecimal.');
          }
          if (!/^[0-9a-fA-F]+$/.test(original) || original.length % 2 !== 0) {
               throw new Error('Broker-signed request blob must be hexadecimal.');
          }

          const first = xrpl.decode(original) as any;
          const expected = (await this.loanTransactionBuilderService.buildLoanSetTx(wallet, env, loan, true)) as any;
          for (const [key, value] of Object.entries(expected)) {
               if (key === 'Fee' || key === 'LastLedgerSequence' || key === 'Sequence') continue;
               if (JSON.stringify(first[key]) !== JSON.stringify(value)) {
                    throw new Error(`Loan form changed since broker signing: ${key}. Prepare a new request.`);
               }
          }

          const final = xrpl.decode(signedBlob) as any;
          if (first.TransactionType !== 'LoanSet' || final.TransactionType !== 'LoanSet') {
               throw new Error('Expected LoanSet transaction.');
          }
          if (final.Account !== wallet.address || final.Counterparty !== loan.counterparty) {
               throw new Error('Signer or borrower mismatch.');
          }
          if (!final.CounterpartySignature) {
               throw new Error('Missing CounterpartySignature.');
          }

          for (const [key, value] of Object.entries(first)) {
               if (key === 'hash' || key === 'CounterpartySignature') continue;
               if (JSON.stringify(final[key]) !== JSON.stringify(value)) {
                    throw new Error(`Signed loan terms changed: ${key}.`);
               }
          }

          // The XRPL server verifies the role-specific counterparty signature cryptographically.
          const result = await this.xrplTransactionOrchestratorService.executeTx({
               client,
               wallet,
               env,
               mode: txOptions?.isSimulateEnabled ? 'simulate' : 'submit',
               skipSigning: true,
               skipBalanceCheck: true,
               preSignedTxBlob: signedBlob, // <- normalized, no whitespace
               ui: { suppressIndividualFeedback: false },
               buildTx: () => final as any,
          });

          if (!result.success) return { success: false, error: result.error };
          return { success: true, hash: result.hash, mode: result.mode };
     }

     private async getLedgerNode(client: xrpl.Client, index: string): Promise<any> {
          if (!/^[A-Fa-f0-9]{64}$/.test(index || '')) throw new Error('Invalid ledger object ID.');
          const response = await client.request({ command: 'ledger_entry', index, ledger_index: 'validated' } as any);
          const node = (response as any).result?.node;
          if (!node) throw new Error('Ledger entry not found.');
          return node;
     }

     private async preflightLoan(client: xrpl.Client, type: LoanTxTypes, loanState: any, wallet: xrpl.Wallet): Promise<void> {
          if (type === 'createLoan') {
               const broker = await this.getLedgerNode(client, loanState.loanBrokerId);
               if (broker.LedgerEntryType !== 'LoanBroker' || !broker.VaultID) throw new Error('Loan Broker not found.');
               if (broker.Owner !== wallet.address) throw new Error('Loan creation must be initiated by the Loan Broker owner in this signing workflow.');
               const vault = await this.getLedgerNode(client, broker.VaultID);
               if (vault.LedgerEntryType !== 'Vault' || Number(vault.VaultKind ?? 0) !== 1) throw new Error('Loan creation requires a closed-ended vault.');
               const now = Math.floor(Date.now() / 1000) - 946684800;
               const subscription = Number(vault.SubscriptionDate);
               const redemption = Number(vault.RedemptionDate);
               if (!Number.isFinite(subscription) || !Number.isFinite(redemption) || now < subscription || now >= redemption) throw new Error('Loans can only originate during the vault investment phase.');
               const interval = Number(loanState.paymentInterval),
                    count = Number(loanState.paymentTotal);
               // if (!Number.isSafeInteger(interval) || !Number.isSafeInteger(count) || interval <= 0 || count <= 0 || now + interval * count > redemption - 60) throw new Error('Final scheduled loan payment must precede vault redemption by at least 60 seconds.');
               return;
          }
          const loan = await this.getLedgerNode(client, loanState.selectedLoanId);
          if (loan.LedgerEntryType !== 'Loan') throw new Error('Selected ledger entry is not a Loan.');
          const loanFlags = Number(loan.Flags ?? 0);
          const isDefaulted = (loanFlags & 0x00010000) !== 0;
          const isImpaired = (loanFlags & 0x00020000) !== 0;
          const overpaymentAllowed = (loanFlags & 0x00040000) !== 0;
          const remaining = Number(loan.PaymentRemaining ?? 0);
          if (type === 'payLoan') {
               if (loan.Borrower !== wallet.address) throw new Error('Only the borrower may pay this loan.');
               if (isDefaulted || remaining <= 0) throw new Error('Loan is defaulted or fully paid.');
               if ([loanState.tfLoanOverpayment, loanState.tfLoanFullPayment, loanState.tfLoanLatePayment].filter(Boolean).length > 1) throw new Error('Select only one repayment mode.');
               if (loanState.tfLoanOverpayment && !overpaymentAllowed) throw new Error('This loan does not permit overpayments.');
               if (loanState.tfLoanFullPayment && remaining <= 1) throw new Error('Use a regular payment when one payment remains.');
               const due = Number(loan.NextPaymentDueDate ?? 0);
               const now = Math.floor(Date.now() / 1000) - 946684800;
               const late = due > 0 && now > due;
               if (late && !loanState.tfLoanLatePayment) throw new Error('Payment is overdue. Select Late Payment.');
               if (!late && loanState.tfLoanLatePayment) throw new Error('Late Payment cannot be used before the payment is overdue.');
               return;
          }
          const broker = await this.getLedgerNode(client, loan.LoanBrokerID);
          if (type === 'deleteLoan') {
               if (loan.Borrower !== wallet.address && broker.Owner !== wallet.address) throw new Error('Only borrower or broker owner may delete this loan.');
               if (Number(loan.PrincipalOutstanding ?? 0) !== 0 || Number(loan.TotalValueOutstanding ?? 0) !== 0 || Number(loan.PaymentRemaining ?? 0) > 0) throw new Error('Loan still has outstanding obligations.');
               return;
          }
          if (broker.Owner !== wallet.address) throw new Error('Only the Loan Broker owner may manage this loan.');
          if (isDefaulted || remaining <= 0) throw new Error('Defaulted or fully paid loans cannot be managed.');
          if (loanState.tfLoanImpair && isImpaired) throw new Error('Loan is already impaired.');
          if (loanState.tfLoanUnimpair && !isImpaired) throw new Error('Loan is not impaired.');
          const flags = [loanState.tfLoanDefault, loanState.tfLoanImpair, loanState.tfLoanUnimpair].filter(Boolean);
          if (flags.length !== 1) throw new Error('Select exactly one management action.');
          const due = Number(loan.NextPaymentDueDate ?? 0),
               grace = Number(loan.GracePeriod ?? 0);
          const now = Math.floor(Date.now() / 1000) - 946684800;
          if ((loanState.tfLoanDefault || loanState.tfLoanImpair) && (!due || now <= due + grace)) throw new Error('Loan is not past its due date and grace period.');
     }

     async executeLoanTx(type: LoanTxTypes, config: LoanConfig, amount?: string): Promise<{ success: boolean; hash?: string; error?: string; validationError?: boolean; tx?: xrpl.Transaction; finalResult?: any }> {
          const { loan, account, vault, loanBroker, txOptions, preFetchedEnv, wallet } = config;
          let env: any;
          let client: xrpl.Client;
          let txHash: string | undefined;

          try {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();

               env =
                    preFetchedEnv ??
                    (await this.txEnvironmentService.prepareTxEnvironment({
                         includeAccountInfo: true,
                         includeAccountObject: true,
                         includeFee: true,
                         includeLedgerInfo: true,
                         includeServerInfo: true,
                         includeDestinationAccountInfo: type === 'payLoan',
                    }));

               client = env.client;
               if (!env.accountInfo || !env.fee || !env.ledgerInfo?.lastIndex) throw new Error('Required network data missing');

               await this.preflightLoan(client, type, loan, env.wallet || wallet);

               const meta = LOAN_META[type];

               // For createLoan with counterparty, handle cosigning specially
               if (type === 'createLoan') {
                    if (!loan.counterparty) throw new Error('Borrower account is required.');
                    const cosignResult = await this.handleIndependentCosign(client, env.wallet || wallet, env, loan, txOptions);
                    if (!cosignResult.success) return { success: false, error: cosignResult.error, validationError: true };
                    if (cosignResult.mode === 'simulate') return this.handleSimulationSuccess(type, loan, amount, cosignResult.hash);

                    // The pasted blob may contain line breaks or spaces. Submission already used the
                    // whitespace-free blob, so decode that same value here. Decoding the raw pasted text
                    // throws "Invalid hex string" after the loan has already been submitted.
                    const normalized = String(loan.loanSignedBlob ?? '').replace(/\s+/g, '');
                    let lastLedgerSequence = Number(env.ledgerInfo?.lastIndex ?? 0) + AppConstants.LAST_LEDGER_ADD_TIME;
                    try {
                         const decodedLastLedger = Number((xrpl.decode(normalized) as any).LastLedgerSequence);
                         if (Number.isFinite(decodedLastLedger) && decodedLastLedger > 0) lastLedgerSequence = decodedLastLedger;
                    } catch (error) {
                         console.warn('Unable to read LastLedgerSequence from the cosigned loan blob; using the prepared ledger window instead.', error);
                    }

                    const finalResult = await this.xrplTransactionService.waitForFinalOutcome(client, cosignResult.hash!, lastLedgerSequence);
                    this.txUiService.setTxResultSignal(finalResult);
                    const ok = this.utilsService.isTxSuccessful({ result: finalResult });
                    this.xrplTransactionService.processTxFinalResult(finalResult, LOAN_META[type].successMessage({ orchestrator: this, loan, amount }), { success: ok, hash: cosignResult.hash });
                    if (ok) {
                         this.loanStore.setField('loanSigningRequestBlob', '');
                         this.loanStore.setField('loanSignedBlob', '');
                    }
                    return { success: ok, hash: cosignResult.hash, finalResult, error: ok ? undefined : this.utilsService.getTransactionResultMessage({ result: finalResult }) };
               }

               // Resolve the loan's underlying asset from validated ledger entries.
               let loanDebtBefore: string | null = null;
               let currentLoan = loan,
                    currentVault = vault,
                    currentBroker = loanBroker;
               if (type === 'payLoan') {
                    const loanEntry = await this.getLedgerNode(client, loan.selectedLoanId);
                    loanDebtBefore = String(loanEntry.TotalValueOutstanding ?? '0');
                    const brokerEntry = await this.getLedgerNode(client, loanEntry.LoanBrokerID);
                    const vaultEntry = await this.getLedgerNode(client, brokerEntry.VaultID);
                    if (vaultEntry.LedgerEntryType !== 'Vault' || !vaultEntry.Asset) throw new Error('Loan vault asset could not be verified.');
                    let verifiedScale = loan.assetScale;
                    if (vaultEntry.Asset?.mpt_issuance_id) {
                         const issuance = await client.request({ command: 'ledger_entry', mpt_issuance: vaultEntry.Asset.mpt_issuance_id, ledger_index: 'validated' } as any);
                         const scale = Number((issuance as any).result?.node?.AssetScale ?? 0);
                         if (!Number.isInteger(scale) || scale < 0 || scale > 19) throw new Error('Invalid MPT AssetScale.');
                         verifiedScale = scale;
                    }
                    currentLoan = { ...loan, assetScale: verifiedScale, loanBrokerId: loanEntry.LoanBrokerID, existingLoans: [{ ...loanEntry, id: loan.selectedLoanId }] };
                    currentBroker = { ...loanBroker, selectedBrokerId: loanEntry.LoanBrokerID, existingBrokers: [{ ...brokerEntry, id: loanEntry.LoanBrokerID }] };
                    currentVault = { ...vault, existingVaults: [{ ...vaultEntry, index: brokerEntry.VaultID }] };
               }
               const tx = await meta.buildTx({ orchestrator: this, env, wallet, loan: currentLoan, vault: currentVault, loanBroker: currentBroker, amount });

               // Optional fields
               await this.transactionOptionalFieldsService.setTxOptionalFields(client, tx, wallet, config.extra, type, txOptions);

               let isInsufficientBalance;
               if (type === 'payLoan') {
                    isInsufficientBalance = await this.sufficentAccountBalanceService.checkXrpBalance(env, tx, amount || '0');
               } else {
                    isInsufficientBalance = await this.sufficentAccountBalanceService.checkXrpBalance(env, tx, '0');
               }
               if (!isInsufficientBalance.success) return { success: false, error: isInsufficientBalance.error };

               // Fail closed if the ledger's dry run rejects the exact transaction intent.
               // A successful simulation is advisory; validated execution remains authoritative.
               if (!txOptions?.isSimulateEnabled) {
                    const unsigned = { ...(tx as any) };
                    delete unsigned.TxnSignature;
                    delete unsigned.Signers;
                    delete unsigned.SigningPubKey;
                    const simulated = await client.request({ command: 'simulate', tx_json: unsigned, binary: false } as any);
                    const code = (simulated as any).result?.engine_result;
                    if (code !== 'tesSUCCESS') throw new Error(`Loan transaction simulation rejected: ${code ?? 'unknown result'}.`);
               }

               // Submit / simulate using the orchestrator
               const submitOrSimResult = await this.xrplTransactionOrchestratorService.executeTx({
                    client,
                    wallet: env.wallet || wallet,
                    env,

                    mode: txOptions?.isSimulateEnabled ? 'simulate' : 'submit',
                    skipBalanceCheck: true,

                    ui: {
                         suppressIndividualFeedback: false,
                    },

                    signing: {
                         useMultiSign: txOptions?.useMultiSign,
                         multiSignAddress: account?.multiSignAddress,
                         multiSignSeeds: account?.multiSignSeeds,
                         isRegularKeyAddress: txOptions?.isRegularKeyAddress,
                         regularKeySeed: account?.regularKeySeed,
                         regularKeyAddress: account?.regularKeyAddress,
                    },

                    buildTx: () => tx as any,
               });

               if (!submitOrSimResult.success) return { success: false, error: submitOrSimResult.error };

               txHash = submitOrSimResult.hash;

               // Simulated toast
               if (submitOrSimResult.mode === 'simulate') {
                    return this.handleSimulationSuccess(type, loan, amount, txHash);
               }

               // Final validated outcome
               const finalResult = await this.xrplTransactionService.waitForFinalOutcome(client, txHash!, (tx as any).LastLedgerSequence);
               this.txUiService.setTxResultSignal(finalResult);

               const finalSuccess = this.utilsService.isTxSuccessful({ result: finalResult });
               const message = finalSuccess ? meta.successMessage({ orchestrator: this, loan, amount }) : `Loan transaction ${type} was not successful.`;
               this.xrplTransactionService.processTxFinalResult(finalResult, message, { success: finalSuccess, hash: txHash });
               if (!finalSuccess) return { success: false, hash: txHash, error: this.utilsService.getTransactionResultMessage({ result: finalResult }), finalResult };
               if (type === 'payLoan' && loanDebtBefore !== null) {
                    try {
                         const updated = await this.getLedgerNode(client, loan.selectedLoanId);
                         const reduction = subtractLedgerDecimal(loanDebtBefore, String(updated.TotalValueOutstanding ?? '0'));
                         this.loanStore.setField('lastLoanPaymentSummary', `Validated loan debt reduction: ${reduction} ledger asset units. This is not necessarily the amount transferred.`);
                    } catch {
                         this.loanStore.setField('lastLoanPaymentSummary', 'Payment validated. Loan may have been closed; inspect transaction metadata for actual transferred assets.');
                    }
               }
               return { success: true, hash: txHash, finalResult };
          } catch (err: any) {
               console.error(`[${type}] executeLoanTx failed:`, err);
               this.xrplTransactionService.processTxError(err);
               return { success: false, error: err.message || 'Unexpected error', validationError: false };
          } finally {
               this.txUiService.resetCurrentStepToIdle();
          }
     }

     handleSimulationSuccess(type: LoanTxTypes, loan: any, amount?: string, hash?: string): { success: boolean; hash?: string } {
          const msg = LOAN_META[type].simulationToastMessage({ orchestrator: this, loan, amount });

          this.txUiService.resetCurrentStepToIdle();
          this.toastService.success(msg, AppConstants.TOAST.SUCCESS, false, hash, this.txUiService.explorerUrl() + 'tx/');

          return { success: true, hash };
     }
}

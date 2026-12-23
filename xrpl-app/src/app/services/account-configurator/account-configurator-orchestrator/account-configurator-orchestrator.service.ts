import { inject, Injectable } from '@angular/core';
import * as xrpl from 'xrpl';
import { PerformanceBaseComponent } from '../../../components/shared/performance-base/performance-base.component';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { ValidationService } from '../../utils/validation/transaction-validation-rule.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { TransactionOptionalFieldsService } from '../../transaction-optional-fields/transaction-optional-fields.service';
import { SufficentAccountBalanceService } from '../../utils/sufficent-account-balance/sufficent-account-balance.service';
import { ToastService } from '../../utils/toast/toast.service';
import { Wallet } from '../../wallets/manager/wallet-manager.service';
import { AccountConfiguratorTransactionBuilderService } from '../account-configurator-transaction-builder/account-configurator-transaction-builder.service';
import { AccountConfiguratorStoreService } from '../account-configurator-store/account-configurator-store.service';
import { XrplDateService } from '../../../core/xrpl-date.service';
import { AccountConfig, AccountConfigAction } from '../../../components/account-configurator/constants/account-configurator.types';
import { ACCOUNT_CONFIG_TX_TYPES, ACCOUNT_CONFIG_VALIDATION_RULES } from '../../../components/account-configurator/constants/account-configurator.constants';
import { AppConstants } from '../../../core/app.constants';
import { DelegatePermissionService } from '../../delegate/delegate-permission/delegate-permission.service';

type AccountConfigTxMeta = {
     validationRule: string;
     buildValidationInputs: (args: { wallet: Wallet; env: any; config: any }) => any;
     buildTx: (args: { orchestrator: AccountConfiguratorOrchestratorService; wallet: xrpl.Wallet; env: any; config: any; extra?: any }) => xrpl.Transaction;
     simulationToastMessage: (args: { config: any }) => string;
     successMessage: (args: { config: any }) => string;
};

const ACCOUNT_CONFIG_META: Record<AccountConfigAction, AccountConfigTxMeta> = {
     modifyAccountSetFlags: {
          validationRule: ACCOUNT_CONFIG_VALIDATION_RULES[ACCOUNT_CONFIG_TX_TYPES.MODIFY_ACCOUNT_SET_FLAGS],
          buildValidationInputs: ({ wallet, env, config }) => ({
               wallet,
               network: { accountInfo: env.accountInfo, accountObjects: env.accountObjects, fee: env.fee, currentLedger: env.ledgerInfo.lastIndex },
               regularKey: { isRegularKey: config.isRegularKeyAddress, address: config.regularKeyAddress, seed: config.regularKeySeed },
               modifyAccountFlags: { setFlags: config.setFlags || [], clearFlags: config.clearFlags || [] },
          }),
          buildTx: ({ orchestrator, wallet, env, config }) => orchestrator.accountConfiguratorTransactionBuilderService.buildModifyAccountSetTransaction(wallet, env, config),
          simulationToastMessage: () => `Simulated Updating Account Meta Data`,
          successMessage: () => `Operation completed`,
     },

     modifyAccountFlags: {
          validationRule: ACCOUNT_CONFIG_VALIDATION_RULES[ACCOUNT_CONFIG_TX_TYPES.MODIFY_ACCOUNT_FLAGS],
          buildValidationInputs: ({ wallet, env, config }) => ({
               wallet,
               network: { accountInfo: env.accountInfo, accountObjects: env.accountObjects, fee: env.fee, currentLedger: env.ledgerInfo.lastIndex },
               regularKey: { isRegularKey: config.isRegularKeyAddress, address: config.regularKeyAddress, seed: config.regularKeySeed },
               modifyAccountFlags: { setFlags: config.setFlags || [], clearFlags: config.clearFlags || [] },
          }),
          buildTx: ({ orchestrator, wallet, env, config }) => orchestrator.accountConfiguratorTransactionBuilderService.buildModifyAccountSetTransaction(wallet, env, config),
          simulationToastMessage: () => `Simulated Updating Account Meta Data`,
          successMessage: () => `Operation completed`,
     },

     modifyDepositAuth: {
          validationRule: ACCOUNT_CONFIG_VALIDATION_RULES[ACCOUNT_CONFIG_TX_TYPES.MODIFY_DEPOSIT_AUTH],
          buildValidationInputs: ({ wallet, env, config }) => ({
               wallet,
               network: { accountInfo: env.accountInfo, accountObjects: env.accountObjects, fee: env.fee, currentLedger: env.ledgerInfo.lastIndex },
               regularKey: { isRegularKey: config.isRegularKeyAddress, address: config.regularKeyAddress, seed: config.regularKeySeed },
               modifyDepositAuth: {
                    depsositAuthEntries: config.depsositAuthEntries,
                    authorizeFlag: config.authorizeFlag,
                    authorizeCredentials: config.authorizeCredentials || [],
                    unauthorizeCredentials: config.unauthorizeCredentials || [],
                    includeCredentialOptions: config.includeCredentialOptions === true,
               },
          }),
          buildTx: ({ orchestrator, wallet, env, config }) => orchestrator.accountConfiguratorTransactionBuilderService.buildModifyDepositAuthTransaction(wallet, env, config),
          simulationToastMessage: ({ config }) => {
               const credentialCount = config.authorizeFlag === 'Y'
                    ? config.authorizeCredentials?.length ?? 0
                    : config.unauthorizeCredentials?.length ?? 0;
               if (credentialCount > 0) {
                    const action = config.authorizeFlag === 'Y' ? 'Authorized' : 'Unauthorized';
                    return `Successfully Simulated ${action} ${credentialCount} Credential${credentialCount === 1 ? '' : 's'} for Deposit Authorization`;
               }
               return config.authorizeFlag === 'Y' ? `Successfully Simulated Setting Deposit Auth` : `Successfully Simulated Removing Deposit Auth`;
          },
          successMessage: ({ config }) => {
               const credentialCount = config.authorizeFlag === 'Y'
                    ? config.authorizeCredentials?.length ?? 0
                    : config.unauthorizeCredentials?.length ?? 0;
               if (credentialCount > 0) {
                    const action = config.authorizeFlag === 'Y' ? 'Authorized' : 'Unauthorized';
                    return `Successfully ${action} ${credentialCount} Credential${credentialCount === 1 ? '' : 's'} for Deposit Authorization`;
               }
               return config.authorizeFlag === 'Y' ? `Successfully Set Deposit Authorization(s)` : `Successfully Removed Deposit Authorization(s)`;
          },
     },

     modifyMultiSigners: {
          validationRule: ACCOUNT_CONFIG_VALIDATION_RULES[ACCOUNT_CONFIG_TX_TYPES.MODIFY_MULTI_SIGNERS],
          buildValidationInputs: ({ wallet, env, config }) => ({
               wallet,
               network: { accountInfo: env.accountInfo, accountObjects: env.accountObjects, fee: env.fee, currentLedger: env.ledgerInfo.lastIndex },
               regularKey: { isRegularKey: config.isRegularKeyAddress, address: config.regularKeyAddress, seed: config.regularKeySeed },
               modifyMultiSigners: { formattedSignerEntries: config.formattedSignerEntries, signerQuorum: config.signerQuorum },
          }),
          buildTx: ({ orchestrator, wallet, env, config }) => orchestrator.accountConfiguratorTransactionBuilderService.buildModifyMultiSignTransaction(wallet, env, config),
          simulationToastMessage: ({ config }) => (config.enableMultiSignFlag === 'Y' ? `Successfully Simulated Setting Multi Sign` : `Successfully Simulated Removing Multi Sign`),
          successMessage: ({ config }) => (config.enableMultiSignFlag === 'Y' ? `Successfully Set Multi Sign` : `Successfully Removed Multi Sign`),
     },

     modifyRegularKey: {
          validationRule: ACCOUNT_CONFIG_VALIDATION_RULES[ACCOUNT_CONFIG_TX_TYPES.MODIFY_REGULAR_KEY],
          buildValidationInputs: ({ wallet, env, config }) => ({
               wallet,
               network: { accountInfo: env.accountInfo, accountObjects: env.accountObjects, fee: env.fee, currentLedger: env.ledgerInfo.lastIndex },
               regularKey: { isRegularKey: config.isRegularKeyAddress, address: config.regularKeyAddress, seed: config.regularKeySeed },
               modifyRegularKey: { regularKeyAddress: config.regularKeyAddress, regularKeySeed: config.regularKeySeed },
          }),
          buildTx: ({ orchestrator, wallet, env, config }) => orchestrator.accountConfiguratorTransactionBuilderService.buildModifySetRegularKeyTransaction(wallet, env, config),
          simulationToastMessage: ({ config }) => (config.enableRegularKeyFlag === 'Y' ? `Successfully Simulated Setting Regular Key ${config.regularKeyAddress}` : `Successfully Simulated Removing Regular Key ${config.regularKeyAddress ?? ''}`),
          successMessage: ({ config }) => (config.enableRegularKeyFlag === 'Y' ? `Successfully Set Regular Key ${config.regularKeyAddress ?? ''}` : `Successfully Remove Regular Key ${config.regularKeyAddress ?? ''}`),
     },

     modifyMetaData: {
          validationRule: ACCOUNT_CONFIG_VALIDATION_RULES[ACCOUNT_CONFIG_TX_TYPES.MODIFY_META_DATA],
          buildValidationInputs: ({ wallet, env, config }) => ({
               wallet,
               network: { accountInfo: env.accountInfo, accountObjects: env.accountObjects, fee: env.fee, currentLedger: env.ledgerInfo.lastIndex },
               regularKey: { isRegularKey: config.isRegularKeyAddress, address: config.regularKeyAddress, seed: config.regularKeySeed },
               modifyMetaData: { nfTokenMinterAddress: config.nfTokenMinterAddress },
          }),
          buildTx: ({ orchestrator, wallet, env, config }) => orchestrator.accountConfiguratorTransactionBuilderService.buildModifyAccountSetTransaction(wallet, env, config),
          simulationToastMessage: ({ config }) => {
               const address = config.nfTokenMinterAddress ?? '';
               return config.enableNftMinter === 'Y' ? `Simulated Setting NFT Minter ${address}` : `Simulated Removing NFT Minter ${address}`;
          },
          successMessage: ({ config }) => (config.enableNftMinter === 'Y' ? `Successfully Set NFT Minter ${config.nfTokenMinterAddress ?? ''}` : `Successfully Remove NFT Minter`),
     },

     updateMetaData: {
          validationRule: ACCOUNT_CONFIG_VALIDATION_RULES[ACCOUNT_CONFIG_TX_TYPES.UPDATE_META_DATA],
          buildValidationInputs: ({ wallet, env, config }) => ({
               wallet,
               network: { accountInfo: env.accountInfo, accountObjects: env.accountObjects, fee: env.fee, currentLedger: env.ledgerInfo.lastIndex },
               regularKey: { isRegularKey: config.isRegularKeyAddress, address: config.regularKeyAddress, seed: config.regularKeySeed },
               updateMetaData: { tickSize: config.tickSize, transferRate: config.transferRate, userEmail: config.userEmail, domain: config.domain },
          }),
          buildTx: ({ orchestrator, wallet, env, config }) => orchestrator.accountConfiguratorTransactionBuilderService.buildModifyMetaDataTransaction(wallet, env, config),
          simulationToastMessage: () => `Simulated Updating Account Meta Data`,
          successMessage: () => `Successfully Updated Account Meta Data`,
     },
};

function buildSigningOpts(account: any, txOptions: any) {
     return {
          useMultiSign: txOptions?.useMultiSign,
          multiSignAddress: account?.multiSignAddress,
          multiSignSeeds: account?.multiSignSeeds,
          isRegularKeyAddress: txOptions?.isRegularKeyAddress,
          regularKeySeed: account?.regularKeySeed,
          regularKeyAddress: account?.regularKeyAddress,
     };
}

@Injectable({ providedIn: 'root' })
export class AccountConfiguratorOrchestratorService extends PerformanceBaseComponent {
     private readonly txEnvironmentService = inject(TxEnvironmentService);
     private readonly validator = inject(ValidationService);
     private readonly txUiService = inject(TransactionUiService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly xrplTransactionOrchestratorService = inject(XrplTransactionOrchestratorService);
     public readonly accountConfiguratorTransactionBuilderService = inject(AccountConfiguratorTransactionBuilderService);
     public readonly accountConfiguratorStoreService = inject(AccountConfiguratorStoreService);
     public readonly transactionOptionalFieldsService = inject(TransactionOptionalFieldsService);
     public readonly sufficentAccountBalanceService = inject(SufficentAccountBalanceService);
     private readonly delegatePermissionService = inject(DelegatePermissionService);
     public readonly toastService = inject(ToastService);
     public readonly xrplDateService = inject(XrplDateService);

     async executeModifyAccountTx(type: AccountConfigAction, config: AccountConfig): Promise<{ success: boolean; hash?: string; error?: string; validationError?: boolean }> {
          const { account, txOptions, preFetchedEnv, wallet } = config;
          let env: any;
          let client: xrpl.Client;
          let txHash: string | undefined;

          try {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();

               // Use pre-fetched env if provided, otherwise fetch
               env =
                    preFetchedEnv ??
                    (await this.txEnvironmentService.prepareTxEnvironment({
                         includeAccountInfo: true,
                         includeAccountObject: true,
                         includeFee: true,
                         includeLedgerInfo: true,
                         includeServerInfo: true,
                    }));

               client = env.client;
               if (!env.accountInfo || !env.fee || !env.ledgerInfo?.lastIndex) throw new Error('Required network data missing');

               // Validation
               const meta = ACCOUNT_CONFIG_META[type];

               const validationInputs = meta.buildValidationInputs({ wallet, env, config: account });
               const errors = await this.validator.validate(meta.validationRule, { inputs: validationInputs, client, accountInfo: env.accountInfo });
               if (errors.length > 0) return { success: false, error: errors.join('\n• '), validationError: true };

               // Build transaction
               const tx = meta.buildTx({ orchestrator: this, wallet: env.wallet || wallet, env, config });

               // Optional fields
               await this.transactionOptionalFieldsService.setTxOptionalFields(client, tx, wallet, config.account, type, txOptions);

               // Delegated submission: confirm the delegator granted this wallet the needed permissions
               if ((tx as any).Delegate) {
                    const delegationError = await this.validateDelegation(client, tx as xrpl.AccountSet);
                    if (delegationError) return { success: false, error: delegationError, validationError: true };
               }

               // Balance check (the delegator pays the fee on delegated transactions, so it is skipped there)
               if (!(tx as any).Delegate) {
                    const isInsufficientBalance = await this.sufficentAccountBalanceService.checkXrpBalance(env, tx, '0');
                    if (!isInsufficientBalance.success) return { success: false, error: isInsufficientBalance.error };
               }

               //  Submit / simulate
               const submitOrSimResult = await this.xrplTransactionOrchestratorService.executeTx({
                    client,
                    wallet: env.wallet || wallet,
                    env,

                    mode: txOptions?.isSimulateEnabled ? 'simulate' : 'submit',
                    skipBalanceCheck: true,
                    ui: { suppressIndividualFeedback: false },
                    signing: buildSigningOpts(account, txOptions),
                    buildTx: () => tx as any,
               });

               if (!submitOrSimResult.success) return { success: false, error: submitOrSimResult.error };

               txHash = submitOrSimResult.hash;

               // Simulated toast
               if (submitOrSimResult.mode === 'simulate') {
                    return this.handleSimulationSuccess(type, config, txHash);
               }

               // Final validated outcome (preserved)
               const finalResult = await this.xrplTransactionService.waitForFinalOutcome(client, txHash!, (tx as any).LastLedgerSequence);
               this.txUiService.setTxResultSignal(finalResult);

               const message = meta.successMessage({ config: account });
               this.xrplTransactionService.processTxFinalResult(finalResult, message, { success: true, hash: txHash });

               return { success: true, hash: txHash };
          } catch (err: any) {
               console.error(`[${type}] executeModifyAccountTx failed:`, err);
               this.xrplTransactionService.processTxError(err);
               return { success: false, error: err.message || 'Unexpected error', validationError: false };
          } finally {
               this.txUiService.resetCurrentStepToIdle();
          }
     }

     private async validateDelegation(client: xrpl.Client, tx: xrpl.AccountSet): Promise<string | null> {
          const required: string[] = [];
          if (tx.TickSize !== undefined) required.push('AccountTickSizeSet');
          if (tx.TransferRate !== undefined) required.push('AccountTransferRateSet');
          if (tx.Domain !== undefined) required.push('AccountDomainSet');
          if (tx.MessageKey !== undefined) required.push('AccountMessageKeySet');
          if (required.length === 0) return 'Nothing to submit. Enter a Transfer Rate, Tick Size or Domain.';

          return this.delegatePermissionService.validate(client, tx.Account, tx.Delegate as string, required);
     }

     // Parallel Account set path
     async executeAccountSetFlagsTx(type: AccountConfigAction, config: AccountConfig): Promise<{ success: boolean; modifyCount?: number; validationError?: boolean; results?: Array<{ flagName: string; hash?: string; success: boolean; error?: string }>; error?: string }> {
          const { wallet, preFetchedEnv, operations = [], txOptions } = config;
          let env: any;
          let client: xrpl.Client;
          const results: Array<{ flagName: string; hash?: string; success: boolean; error?: string }> = [];

          try {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();

               // Use pre-fetched env if provided, otherwise fetch
               env =
                    preFetchedEnv ??
                    (await this.txEnvironmentService.prepareTxEnvironment({
                         includeAccountInfo: true,
                         includeAccountObject: true,
                         includeFee: true,
                         includeLedgerInfo: true,
                         includeServerInfo: true,
                    }));

               client = env.client;
               if (!env.accountInfo || !env.fee || !env.ledgerInfo?.lastIndex) throw new Error('Required network data missing');

               const baseSequence = env.accountInfo.result.account_data.Sequence;

               // Validation
               const meta = ACCOUNT_CONFIG_META[type];

               const validationInputs = meta.buildValidationInputs({ wallet, env, config });
               const errors = await this.validator.validate(meta.validationRule, { inputs: validationInputs, client, accountInfo: env.accountInfo });
               if (errors.length > 0) return { success: false, error: errors.join('\n• '), validationError: true };

               const ops = operations as Array<{ operation: 'SetFlag' | 'ClearFlag'; flagValue: string; flagName: string }>;

               // Parallel submission
               const submissionResults = await this.runWithConcurrencyLimit(ops, 3, async (op, index) => {
                    try {
                         config.flagValue = op.flagValue;
                         config.operation = op.operation;

                         const tx = meta.buildTx({ orchestrator: this, wallet: env.wallet || wallet, env, config });
                         tx.Sequence = baseSequence + index;
                         tx.LastLedgerSequence = env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME;

                         await this.transactionOptionalFieldsService.setTxOptionalFields(client, tx, wallet, config.account, type, txOptions);

                         const submitOrSimResult = await this.xrplTransactionOrchestratorService.executeTx({
                              client,
                              wallet: env.wallet || wallet,
                              env,
                              mode: txOptions?.isSimulateEnabled ? 'simulate' : 'submit',
                              skipBalanceCheck: true,
                              ui: { suppressIndividualFeedback: true },
                              signing: buildSigningOpts(config.account, txOptions),
                              buildTx: () => tx as any,
                         });

                         if (!submitOrSimResult?.success) {
                              const simResult = submitOrSimResult as any;
                              return { flagName: op.flagName, success: false, error: simResult?.error, hash: simResult?.hash };
                         }

                         return { flagName: op.flagName, success: true, hash: submitOrSimResult.hash, tx };
                    } catch (err: any) {
                         return { flagName: op.flagName, success: false, error: err?.message || 'Submission failed' };
                    }
               });

               // Ordered confirmation
               for (const result of submissionResults) {
                    if (!result.success || !result.hash) {
                         results.push(result);
                         continue;
                    }

                    if (txOptions?.isSimulateEnabled) return this.handleSimulationSuccess(type, config, '');

                    try {
                         const finalResult = await this.xrplTransactionService.waitForFinalOutcome(client, result.hash, result.tx.LastLedgerSequence);
                         this.txUiService.addTxResultSignal(finalResult);
                         results.push({ flagName: result.flagName, success: true, hash: result.hash });
                    } catch (err: any) {
                         results.push({ flagName: result.flagName, success: false, hash: result.hash, error: err?.message || 'Confirmation failed' });
                    }
               }

               // Toast summary
               const succeeded = results.filter(r => r.success);
               const failed = results.filter(r => !r.success);

               // if (succeeded.length > 0) {
               //      this.toastService.successMultipleHashes(
               //           `${succeeded.length} flag update(s) succeeded`,
               //           AppConstants.TOAST.SUCCESS,
               //           succeeded.map(r => ({ hash: r.hash!, label: r.flagName })),
               //           `${this.txUiService.explorerUrl()}tx/`
               //      );
               // }

               // if (failed.length > 0) {
               //      this.toastService.errorMultipleHashes?.(
               //           `${failed.length} flag update(s) failed`,
               //           AppConstants.TOAST.ERROR,
               //           failed.map(r => ({ hash: r.hash, label: r.flagName, error: r.error })),
               //           `${this.txUiService.explorerUrl()}tx/`
               //      );
               // }

               return { success: succeeded.length > 0 || operations.length === 0, modifyCount: succeeded.length, results };
          } catch (err: any) {
               console.error(`[${type}] executeAccountSetFlagsTx failed:`, err);
               this.xrplTransactionService.processTxError(err);
               return { success: false, error: err.message || 'Unexpected error', validationError: false };
          } finally {
               this.txUiService.resetCurrentStepToIdle();
          }
     }

     // Parallel deposit auth path
     async executeDepositAuthTx(type: AccountConfigAction, config: AccountConfig): Promise<{ success: boolean; modifyCount?: number; validationError?: boolean; results?: Array<{ address: string; hash?: string; success: boolean; error?: string }>; error?: string }> {
          const { wallet, preFetchedEnv, account, txOptions } = config;
          let env: any;
          let client: xrpl.Client;
          const results: Array<{ address: string; hash?: string; success: boolean; error?: string }> = [];

          try {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();

               // Use pre-fetched env if provided, otherwise fetch
               env =
                    preFetchedEnv ??
                    (await this.txEnvironmentService.prepareTxEnvironment({
                         includeAccountInfo: true,
                         includeAccountObject: true,
                         includeFee: true,
                         includeLedgerInfo: true,
                         includeServerInfo: true,
                    }));

               client = env.client;
               if (!env.accountInfo || !env.fee || !env.ledgerInfo?.lastIndex) throw new Error('Required network data missing');

               const baseSequence = env.accountInfo.result.account_data.Sequence;

               // Validation
               const meta = ACCOUNT_CONFIG_META[type];

               const validationInputs = meta.buildValidationInputs({ wallet, env, config });
               const errors = await this.validator.validate(meta.validationRule, { inputs: validationInputs, client, accountInfo: env.accountInfo });
               if (errors.length > 0) return { success: false, error: errors.join('\n• '), validationError: true };

               // Parallel submission
               const credentialMode = (config.authorizeFlag === 'Y' && config.authorizeCredentials?.length)
                    || (config.authorizeFlag === 'N' && config.unauthorizeCredentials?.length);
               if (credentialMode) {
                    this.txUiService.clearTxResultsHash();
               }
               if (config.authorizeFlag === 'Y' && config.authorizeCredentials?.length) {
                    const sets = (config.authorizeCredentialSets?.length
                         ? config.authorizeCredentialSets
                         : [config.authorizeCredentials]) as xrpl.AuthorizeCredential[][];
                    const existingSetKeys = new Set((config.authorizeCredentialGroups || []).map(group =>
                         group
                                .map(credential => `${credential.Credential.Issuer}|${credential.Credential.CredentialType}`.toUpperCase())
                                .sort()
                                .join(',')
                    ));
                    const newSets = sets.filter(set => {
                         const setKey = set
                                .map(credential => `${credential.Credential.Issuer}|${credential.Credential.CredentialType}`.toUpperCase())
                                .sort()
                                .join(',');
                         return !existingSetKeys.has(setKey);
                    });

                    const credentialResults: Array<{ address: string; hash?: string; success: boolean; error?: string }> = [];
                    for (const [index, credentialSet] of newSets.entries()) {
                         const operationConfig = {
                              ...config,
                                authorizeFlag: 'Y',
                                authorizeCredentials: credentialSet,
                                unauthorizeCredentials: [],
                              includeCredentialOptions: true,
                         };
                         try {
                              const tx = meta.buildTx({
                                   orchestrator: this,
                                   wallet: env.wallet || wallet,
                                   env,
                                   config: operationConfig,
                              });
                              tx.Sequence = baseSequence + index;
                              tx.LastLedgerSequence = env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME;
                              await this.transactionOptionalFieldsService.setTxOptionalFields(client, tx, wallet, config.account, type, txOptions);

                              const submitOrSimResult = await this.xrplTransactionOrchestratorService.executeTx({
                                   client,
                                   wallet: env.wallet || wallet,
                                   env,
                                   mode: txOptions?.isSimulateEnabled ? 'simulate' : 'submit',
                                   skipBalanceCheck: true,
                                   ui: { suppressIndividualFeedback: true },
                                   signing: buildSigningOpts(config.account, txOptions),
                                   buildTx: () => tx as any,
                              });
                              if (!submitOrSimResult?.success) {
                                   credentialResults.push({
                                        address: '',
                                        success: false,
                                        hash: (submitOrSimResult as any)?.hash,
                                        error: submitOrSimResult?.error,
                                   });
                                   continue;
                              }
                              const credentialHash = (submitOrSimResult as any).hash as string | undefined;
                              if (txOptions?.isSimulateEnabled) {
                                   this.handleSimulationSuccess(type, operationConfig, credentialHash);
                                   credentialResults.push({ address: '', success: true, hash: credentialHash });
                                   continue;
                              }
                              if (!credentialHash) throw new Error('Transaction hash missing');
                              const finalResult = await this.xrplTransactionService.waitForFinalOutcome(client, credentialHash, tx.LastLedgerSequence as number);
                              this.txUiService.addTxResultSignal(finalResult);
                              credentialResults.push({ address: '', success: true, hash: credentialHash });
                         } catch (err: any) {
                              credentialResults.push({ address: '', success: false, error: err?.message || 'Submission failed' });
                         }
                    }
                    const succeeded = credentialResults.filter(result => result.success);
                    return {
                         success: succeeded.length === credentialResults.length && credentialResults.length > 0,
                         modifyCount: succeeded.length,
                         results: credentialResults,
                    };
               }
               if (config.authorizeFlag === 'N' && config.unauthorizeCredentialSets?.length) {
                    const operations: Array<{ kind: 'unauthorize' | 'authorize'; credentials: xrpl.AuthorizeCredential[] }> =
                         config.unauthorizeCredentialSets.map(credentials => ({ kind: 'unauthorize', credentials }));
                    if (config.reauthorizeCredentials?.length) {
                         operations.push({ kind: 'authorize', credentials: config.reauthorizeCredentials });
                    }

                    const credentialResults: Array<{ address: string; hash?: string; success: boolean; error?: string }> = [];
                    for (const [index, operation] of operations.entries()) {
                         try {
                              const operationConfig = {
                                   ...config,
                                   authorizeFlag: operation.kind === 'authorize' ? 'Y' : 'N',
                                   authorizeCredentials: operation.kind === 'authorize' ? operation.credentials : [],
                                   unauthorizeCredentials: operation.kind === 'unauthorize' ? operation.credentials : [],
                                   includeCredentialOptions: true,
                              };
                              const tx = meta.buildTx({
                                   orchestrator: this,
                                   wallet: env.wallet || wallet,
                                   env,
                                   config: operationConfig,
                              });
                              tx.Sequence = baseSequence + index;
                              tx.LastLedgerSequence = env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME;
                              await this.transactionOptionalFieldsService.setTxOptionalFields(client, tx, wallet, config.account, type, txOptions);

                              const submitOrSimResult = await this.xrplTransactionOrchestratorService.executeTx({
                                   client,
                                   wallet: env.wallet || wallet,
                                   env,
                                   mode: txOptions?.isSimulateEnabled ? 'simulate' : 'submit',
                                   skipBalanceCheck: true,
                                   ui: { suppressIndividualFeedback: true },
                                   signing: buildSigningOpts(config.account, txOptions),
                                   buildTx: () => tx as any,
                              });
                              if (!submitOrSimResult?.success) {
                                   credentialResults.push({ address: '', success: false, hash: (submitOrSimResult as any)?.hash, error: submitOrSimResult?.error });
                                   continue;
                              }
                              const credentialHash = (submitOrSimResult as any).hash as string | undefined;
                              if (txOptions?.isSimulateEnabled) {
                                   this.handleSimulationSuccess(type, operationConfig, credentialHash);
                                   credentialResults.push({ address: '', success: true, hash: credentialHash });
                                   continue;
                              }
                              if (!credentialHash) throw new Error('Transaction hash missing');
                              const finalResult = await this.xrplTransactionService.waitForFinalOutcome(client, credentialHash, tx.LastLedgerSequence as number);
                              this.txUiService.addTxResultSignal(finalResult);
                              credentialResults.push({ address: '', success: true, hash: credentialHash });
                         } catch (err: any) {
                              credentialResults.push({ address: '', success: false, error: err?.message || 'Submission failed' });
                         }
                    }
                    const succeeded = credentialResults.filter(result => result.success);
                    return {
                         success: succeeded.length === credentialResults.length && credentialResults.length > 0,
                         modifyCount: succeeded.length,
                         results: credentialResults,
                    };
               }
               const depositAuthEntries = account.depositAuthAddresses?.filter((entry: { account?: string }) => entry.account)
                    || [];
               const submissionEntries = credentialMode
                    ? [{ account: '' }]
                    : depositAuthEntries;

               const submissionResults = await this.runWithConcurrencyLimit<{ account: string }>(submissionEntries, 3, async (entry, index) => {
                    const address = entry.account;

                    try {
                         const tx = meta.buildTx({
                              orchestrator: this,
                              wallet: env.wallet || wallet,
                              env,
                              config: { ...config, destinationAddress: address },
                         });

                         tx.Sequence = baseSequence + index;
                         tx.LastLedgerSequence = env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME;

                         await this.transactionOptionalFieldsService.setTxOptionalFields(client, tx, wallet, config.account, type, txOptions);

                         const submitOrSimResult = await this.xrplTransactionOrchestratorService.executeTx({
                              client,
                              wallet: env.wallet || wallet,
                              env,
                              mode: txOptions?.isSimulateEnabled ? 'simulate' : 'submit',
                              skipBalanceCheck: true,
                              ui: { suppressIndividualFeedback: true },
                              signing: buildSigningOpts(config.account, txOptions),
                              buildTx: () => tx as any,
                         });

                         if (!submitOrSimResult?.success) {
                              const hash = (submitOrSimResult as any)?.hash as string | undefined;
                              const error = submitOrSimResult?.error;
                              return { address, success: false, error, hash };
                         }

                         return { address, success: true, hash: submitOrSimResult.hash, tx };
                    } catch (err: any) {
                         return { address, success: false, error: err?.message || 'Submission failed' };
                    }
               });

               // Ordered confirmation
               for (const result of submissionResults) {
                    if (!result.success || !result.hash) {
                         results.push(result);
                         continue;
                    }

                    if (txOptions?.isSimulateEnabled) return this.handleSimulationSuccess(type, config, '');

                    try {
                         const finalResult = await this.xrplTransactionService.waitForFinalOutcome(client, result.hash, result.tx.LastLedgerSequence);
                         this.txUiService.addTxResultSignal(finalResult);
                         if (credentialMode) {
                               const credentialCount = config.authorizeFlag === 'Y'
                                    ? config.authorizeCredentials?.length ?? 0
                                    : config.unauthorizeCredentials?.length ?? 0;
                               const action = config.authorizeFlag === 'Y' ? 'authorized' : 'unauthorized';
                               const message = credentialCount > 0
                                    ? `Successfully ${action} ${credentialCount} credential${credentialCount === 1 ? '' : 's'} for Deposit Authorization on ${wallet.classicAddress}.`
                                    : meta.successMessage({ config });
                               this.xrplTransactionService.processTxFinalResult(finalResult, message, { success: true, hash: result.hash });
                         }
                         results.push({ address: result.address, success: true, hash: result.hash });
                    } catch (err: any) {
                         results.push({ address: result.address, success: false, hash: result.hash, error: err?.message || 'Confirmation failed' });
                    }
               }

               // Toast summary
               const succeeded = results.filter(r => r.success);
               const failed = results.filter(r => !r.success);

               // if (succeeded.length > 0) {
               //      this.toastService.successMultipleHashesWithDepositAuth(
               //           `${succeeded.length} deposit authorization(s) succeeded`,
               //           succeeded.map(r => ({ depostiAuthAddress: r.address, hash: r.hash! })),
               //           `${this.txUiService.explorerUrl()}tx/`,
               //           AppConstants.TOAST.SUCCESS
               //      );
               // }

               // if (failed.length > 0) {
               //      this.toastService.buildMultiErrorMessage(
               //           failed.map(f => ({ address: f.address, hash: f.hash, error: f.error || 'Unknown error' })),
               //           'deposit auth update',
               //           `${this.txUiService.explorerUrl()}tx/`,
               //           AppConstants.TOAST.ERROR
               //      );
               // }

               return {
                    success: succeeded.length > 0 || submissionEntries.length === 0,
                    modifyCount: succeeded.length,
                    results,
               };
          } catch (err: any) {
               console.error(`[${type}] executeDepositAuthTx failed:`, err);
               this.xrplTransactionService.processTxError(err);
               return { success: false, error: err.message || 'Unexpected error', validationError: false };
          } finally {
               this.txUiService.resetCurrentStepToIdle();
          }
     }

     async runWithConcurrencyLimit<T>(items: T[], limit: number, handler: (item: T, index: number) => Promise<any>): Promise<any[]> {
          const results: any[] = new Array(items.length);
          let index = 0;

          const workers = new Array(Math.min(limit, items.length)).fill(0).map(async () => {
               while (index < items.length) {
                    const currentIndex = index++;
                    try {
                         results[currentIndex] = await handler(items[currentIndex], currentIndex);
                    } catch (err) {
                         results[currentIndex] = { success: false, error: err };
                    }
               }
          });

          await Promise.all(workers);
          return results;
     }

     handleSimulationSuccess(type: AccountConfigAction, config: any, hash?: string) {
          const msg = ACCOUNT_CONFIG_META[type].simulationToastMessage({ config: config.account ?? config });

          this.txUiService.resetCurrentStepToIdle();
          this.toastService.success(msg, AppConstants.TOAST.SUCCESS, false, hash, this.txUiService.explorerUrl() + 'tx/');

          return { success: true, hash };
     }
}

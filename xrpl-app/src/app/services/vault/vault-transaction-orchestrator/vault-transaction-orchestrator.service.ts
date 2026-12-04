import { inject, Injectable } from '@angular/core';
import * as xrpl from 'xrpl';
import { VaultConfig, VaultTxType } from '../../../components/vault/constants/vault.types';
import { XrplTxOptionsStore } from '../../../components/shared/stores/xrpl-tx-options.store';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { TransactionOptionalFieldsService } from '../../transaction-optional-fields/transaction-optional-fields.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { SufficentAccountBalanceService } from '../../utils/sufficent-account-balance/sufficent-account-balance.service';
import { ToastService } from '../../utils/toast/toast.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { AppConstants } from '../../../core/app.constants';
import { VaultTransactionBuilderService } from '../vault-transaction-builder/vault-transaction-builder.service';
import { VaultUtilService } from '../vault-util/vault-util.service';

type VaultTxMeta = {
     buildTx: (args: { orchestrator: VaultTransactionOrchestratorService; client: xrpl.Client; env: any; wallet: any; currency: any; trustline: any; vault: any; mpt: any }) => xrpl.Transaction | Promise<xrpl.Transaction>;
     simulationToastMessage: (args: { orchestrator: VaultTransactionOrchestratorService; currency: any; vault: any }) => string;
     successMessage: (args: { orchestrator: VaultTransactionOrchestratorService; currency: any; vault: any }) => string;
};

const VAULT_META: Record<VaultTxType, VaultTxMeta> = {
     createVault: {
          buildTx: ({ orchestrator, env, wallet, currency, vault, mpt }) => orchestrator.vaultTransactionBuilderService.buildCreateVaultTx(env.wallet || wallet, env, currency, vault, mpt),
          simulationToastMessage: ({ orchestrator, currency, vault }) => `Simulated Creating Vault with ${vault.amount} ${orchestrator.utilsService.encodeIfNeeded(currency.currencyCode) || 'XRP'}`,
          successMessage: () => `Successfully Created Vault`,
     },

     modifyVault: {
          buildTx: ({ orchestrator, env, wallet, currency, vault, mpt }) => orchestrator.vaultTransactionBuilderService.buildModifyVaultTx(env.wallet || wallet, env, currency, vault, mpt),
          simulationToastMessage: () => `Simulated Modifying Vault`,
          successMessage: () => `Successfully Modified Vault`,
     },
     depositVault: {
          buildTx: ({ orchestrator, client, env, wallet, vault }) => orchestrator.vaultTransactionBuilderService.buildVaultDepositTx(env.wallet || wallet, client, env, vault),
          simulationToastMessage: ({ orchestrator, currency, vault }) => `Simulated Depositing ${vault.vaultAmount} ${orchestrator.utilsService.encodeIfNeeded(currency.currencyCode) || 'XRP'} into Vault`,
          successMessage: () => `Successfully Deposited Asset in Vault`,
     },
     withdrawlVault: {
          buildTx: ({ orchestrator, client, env, wallet, vault }) => orchestrator.vaultTransactionBuilderService.buildVaultWithdrawTx(env.wallet || wallet, client, env, vault),
          simulationToastMessage: ({ orchestrator, currency, vault }) => `Simulated Withdrawing ${vault.vaultAmount} ${orchestrator.utilsService.encodeIfNeeded(currency.currencyCode) || 'XRP'} from Vault`,
          successMessage: () => `Successfully withdrew from the Vault`,
     },
     clawbackVault: {
          buildTx: ({ orchestrator, client, env, wallet, currency, vault, mpt }) => orchestrator.vaultTransactionBuilderService.buildClawbackVaultTx(env.wallet || wallet, client, env, currency, vault, mpt),
          simulationToastMessage: ({ orchestrator, currency, vault }) => `Simulated Clawback ${vault.clawbackAmount} ${orchestrator.utilsService.encodeIfNeeded(currency.currencyCode) || 'XRP'} from Vault`,
          successMessage: () => `Successfully Clawback to the Vault`,
     },
     deleteVault: {
          buildTx: ({ orchestrator, env, wallet, vault }) => orchestrator.vaultTransactionBuilderService.buildDeleteVaultTx(env.wallet || wallet, env, vault),
          simulationToastMessage: () => `Simulated Deleting Vault`,
          successMessage: () => `Successfully Deleted the Vault`,
     },
};

@Injectable({
     providedIn: 'root',
})
export class VaultTransactionOrchestratorService {
     private readonly txEnvironmentService = inject(TxEnvironmentService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly xrplTransactionOrchestratorService = inject(XrplTransactionOrchestratorService);
     public readonly utilsService = inject(UtilsService);
     public readonly toastService = inject(ToastService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly transactionOptionalFieldsService = inject(TransactionOptionalFieldsService);
     public readonly sufficentAccountBalanceService = inject(SufficentAccountBalanceService);
     public readonly vaultTransactionBuilderService = inject(VaultTransactionBuilderService);
     public readonly vaultUtilService = inject(VaultUtilService);

     async executeVaultTx(type: VaultTxType, config: VaultConfig): Promise<{ success: boolean; hash?: string; error?: string; validationError?: boolean; tx?: xrpl.Transaction; finalResult?: any }> {
          const { vault, mpt, account, txOptions, trustline, currency, preFetchedEnv, wallet } = config;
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
                         includeDestinationAccountInfo: true,
                         includeTrustlines: true,
                    }));

               client = env.client;
               if (!env.accountInfo || !env.fee || !env.ledgerInfo?.lastIndex) throw new Error('Required network data missing');

               if (type === 'depositVault' || type === 'withdrawlVault') {
                    const selectedVault = await this.vaultTransactionBuilderService.findSelectedVault(client, vault);
                    const action = type === 'depositVault' ? 'deposit' : 'withdraw';
                    const dateError = this.vaultUtilService.validateClosedEndedVaultAction(selectedVault, action);
                    if (dateError) {
                         return { success: false, error: dateError, validationError: true };
                    }
               }

               // Build transaction
               const meta = VAULT_META[type];
               const tx = await meta.buildTx({ orchestrator: this, client, env, wallet, currency, trustline, vault, mpt });

               // Optional fields
               await this.transactionOptionalFieldsService.setTxOptionalFields(client, tx, wallet, vault, type, txOptions);

               // Balance checks (token vs xrp)
               let isInsufficientBalance;
               if (currency?.currency !== 'XRP' && currency?.currency !== 'MPT') {
                    isInsufficientBalance = await this.sufficentAccountBalanceService.checkTokenBalance(env, tx);
               } else if (type === 'createVault') {
                    isInsufficientBalance = await this.sufficentAccountBalanceService.checkXrpBalance(env, tx, vault?.amount ?? '0');
               } else {
                    // The remaining vault operations do not send an additional XRP amount.
                    isInsufficientBalance = await this.sufficentAccountBalanceService.checkXrpBalance(env, tx, '0');
               }
               if (!isInsufficientBalance.success) return { success: false, error: isInsufficientBalance.error };

               //  Submit / simulate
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
                    return this.handleSimulationSuccess(type, currency, vault, txHash);
               }

               // Final validated outcome (preserved)
               const finalResult = await this.xrplTransactionService.waitForFinalOutcome(client, txHash!, (tx as any).LastLedgerSequence);
               this.txUiService.setTxResultSignal(finalResult);

               const message = meta.successMessage({ orchestrator: this, currency, vault });
               this.xrplTransactionService.processTxFinalResult(finalResult, message, { success: true, hash: txHash });

               return { success: true, hash: txHash };
          } catch (err: any) {
               console.error(`[${type}] executeVaultTx failed:`, err);
               this.xrplTransactionService.processTxError(err);
               return { success: false, error: err.message || 'Unexpected error', validationError: false };
          } finally {
               this.txUiService.resetCurrentStepToIdle();
          }
     }

     handleSimulationSuccess(type: VaultTxType, currency: any, vault: any, hash?: string) {
          const msg = VAULT_META[type].simulationToastMessage({ orchestrator: this, currency, vault });

          this.txUiService.resetCurrentStepToIdle();
          this.toastService.success(msg, AppConstants.TOAST.SUCCESS, false, hash, this.txUiService.explorerUrl() + 'tx/');

          return { success: true, hash };
     }
}

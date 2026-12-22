import { inject, Injectable } from '@angular/core';
import { NftCreateTxConfig, NftCreateTxType } from '../../../components/nft-create/constants/nft-create.types';
import { Wallet } from '../../wallets/manager/wallet-manager.service';
import * as xrpl from 'xrpl';
import { NFT_CREATE_TX_TYPES, NFT_CREATE_VALIDATION_RULES } from '../../../components/nft-create/constants/nft-create.constants';
import { PerformanceBaseComponent } from '../../../components/shared/performance-base/performance-base.component';
import { AppConstants } from '../../../core/app.constants';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { ChecksTransactionBuilderService } from '../../checks/checks-transaction-builder/checks-transaction-builder.service';
import { SufficentAccountBalanceService } from '../../utils/sufficent-account-balance/sufficent-account-balance.service';
import { ToastService } from '../../utils/toast/toast.service';
import { TransactionOptionalFieldsService } from '../../transaction-optional-fields/transaction-optional-fields.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { ValidationService } from '../../utils/validation/transaction-validation-rule.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { NftTransactionBuilderService } from '../nft-transaction-builder/nft-transaction-builder.service';
import { NftUtilService } from '../nft-util/nft-util.service';
import { createBatchTransaction } from '../../../components/batch-transactions/batch-transactions.utils';

type NftCreateMeta = {
     validationRule: string;
     buildValidationInputs: (args: { wallet: Wallet; env: any; nft: any; account: any; txOptions: any; currency: any }) => any;
     buildTx: (args: { orchestrator: NftTransactionOrchestrator; env: any; wallet: any; nft: any; currency: any }) => xrpl.Transaction;
     simulationToastMessage: (args: { orchestrator: NftTransactionOrchestrator; nft: any }) => string;
     successMessage: (args: { orchestrator: NftTransactionOrchestrator; nft: any }) => string;
};

const NFT_META: Record<NftCreateTxType, NftCreateMeta> = {
     createNft: {
          validationRule: NFT_CREATE_VALIDATION_RULES[NFT_CREATE_TX_TYPES.CREATE],
          buildValidationInputs: ({ wallet, env, nft, account, txOptions, currency }) => ({
               wallet,
               network: {
                    accountInfo: env.accountInfo,
                    accountObjects: env.accountObjects,
                    fee: env.fee,
                    currentLedger: env.ledgerInfo.lastIndex,
               },
               regularKey: {
                    isRegularKey: txOptions.isRegularKeyAddress,
                    address: account.regularKeyAddress,
                    seed: account.regularKeySeed,
               },
               env,
               createNft: { amount: nft.amount, taxon: nft.taxon, nftFlags: nft.nftFlags, URI: nft.initialURI, transferfee: nft.transferFee, issuer: nft.issuer, expiration: nft.expiration, decodedNftFlags: nft.decodedNftFlags, currency: currency?.currency, enableSellOnNftCreation: nft.enableSellOnNftCreation },
          }),
          buildTx: ({ orchestrator, env, wallet, nft, currency }) => orchestrator.nftTransactionBuilderService.buildCreateNftTx(env.wallet || wallet, env, nft, currency),
          simulationToastMessage: ({ orchestrator, nft }) => `Simulated NFT creation succesfully.`,
          successMessage: ({ orchestrator, nft }) => {
               return `Successfully Sent NFT of ${nft.amount}`;
          },
     },

     burnNft: {
          validationRule: NFT_CREATE_VALIDATION_RULES[NFT_CREATE_TX_TYPES.BURN],
          buildValidationInputs: ({ wallet, env, nft, account, txOptions }) => ({
               wallet,
               network: {
                    accountInfo: env.accountInfo,
                    accountObjects: env.accountObjects,
                    fee: env.fee,
                    currentLedger: env.ledgerInfo.lastIndex,
               },
               regularKey: {
                    isRegularKey: txOptions.isRegularKeyAddress,
                    address: account.regularKeyAddress,
                    seed: account.regularKeySeed,
               },
               env,
               burnNft: { nftId: nft.nftId },
          }),
          buildTx: ({ orchestrator, env, wallet, nft }) => orchestrator.nftTransactionBuilderService.buildBurnNftTx(env.wallet || wallet, env, nft),
          simulationToastMessage: ({ orchestrator, nft }) => `Simulated Burning NFT of ${nft.amount}`,
          successMessage: ({ orchestrator, nft }) => {
               return `Successfully Burned NFT of ${nft.amount}`;
          },
     },

     updateNFTMetadata: {
          validationRule: NFT_CREATE_VALIDATION_RULES[NFT_CREATE_TX_TYPES.UPDATE_METADATA],
          buildValidationInputs: ({ wallet, env, nft, account, txOptions }) => ({
               wallet,
               network: {
                    accountInfo: env.accountInfo,
                    accountObjects: env.accountObjects,
                    fee: env.fee,
                    currentLedger: env.ledgerInfo.lastIndex,
               },
               regularKey: {
                    isRegularKey: txOptions.isRegularKeyAddress,
                    address: account.regularKeyAddress,
                    seed: account.regularKeySeed,
               },
               env,
               updateNFTMetadata: { nftId: nft.nftId, nftOwnerAddress: nft.nftOwnerAddress, URI: nft.initialURI },
          }),
          buildTx: ({ orchestrator, env, wallet, nft }) => orchestrator.nftTransactionBuilderService.buildUpdateNftMetaDataTx(env.wallet || wallet, env, nft),
          simulationToastMessage: ({ nft }) => `Simulated Updating NFT Metadata for ${nft.nftId}`,
          successMessage: ({ nft }) => `Successfully Updated NFT Metadata for ${nft.nftId}`,
     },
};

@Injectable({ providedIn: 'root' })
export class NftTransactionOrchestrator extends PerformanceBaseComponent {
     private readonly txEnvironmentService = inject(TxEnvironmentService);
     private readonly validator = inject(ValidationService);
     private readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly utilsService = inject(UtilsService);
     private readonly txUiService = inject(TransactionUiService);
     private readonly toastService = inject(ToastService);
     public readonly checksTransactionBuilderService = inject(ChecksTransactionBuilderService);
     private readonly transactionOptionalFieldsService = inject(TransactionOptionalFieldsService);
     public readonly sufficentAccountBalanceService = inject(SufficentAccountBalanceService);
     public readonly xrplTransactionOrchestratorService = inject(XrplTransactionOrchestratorService);
     public readonly nftTransactionBuilderService = inject(NftTransactionBuilderService);
     public readonly nftUtilService = inject(NftUtilService);

     async executeCreateNftTx(type: NftCreateTxType, config: NftCreateTxConfig): Promise<{ success: boolean; hash?: string; error?: string; validationError?: boolean; tx?: xrpl.Transaction; finalResult?: any }> {
          const { nft, currency, account, txOptions, preFetchedEnv, wallet } = config;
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
                         includeTrustlines: true,
                         includeFee: true,
                         includeLedgerInfo: true,
                         includeServerInfo: true,
                    }));

               client = env.client;
               if (!env.accountInfo || !env.fee || !env.ledgerInfo?.lastIndex) throw new Error('Required network data missing');

               // Validation
               const meta = NFT_META[type];

               const validationInputs = meta.buildValidationInputs({ wallet, env, nft, account, txOptions, currency });
               const errors = await this.validator.validate(meta.validationRule, { inputs: validationInputs, client, accountInfo: env.accountInfo });
               if (errors.length > 0) return { success: false, error: errors.join('\n• '), validationError: true };

               // Build transaction
               const nftCount = type === 'createNft'
                    ? Math.min(8, Math.max(1, Number.parseInt(nft.nftCountField || '1', 10) || 1))
                    : 1;
               const accountSequence = Number(env.accountInfo?.result?.account_data?.Sequence ?? 0);
               let tx: xrpl.Transaction | null = null;

               if (type === 'createNft' && nftCount > 1) {
                    const innerTransactions: xrpl.Transaction[] = [];
                    if (nft.enableSellOnNftCreation) {
                         const ticketSequences = this.getAvailableTicketSequences(txOptions, env);
                         if (ticketSequences.length < nftCount) {
                              return {
                                   success: false,
                                   error: `This mint batch needs ${nftCount} available Tickets. Create or select ${nftCount} Tickets before minting NFTs with sell offers.`,
                              };
                         }

                         for (let index = 0; index < nftCount; index++) {
                              const ticketSequence = Number(ticketSequences[index]);
                              const innerMint = meta.buildTx({ orchestrator: this, env, wallet, nft, currency });
                              delete (innerMint as any).Account;
                              delete (innerMint as any).Fee;
                              delete (innerMint as any).Sequence;
                              delete (innerMint as any).LastLedgerSequence;
                              delete (innerMint as any).SigningPubKey;
                              delete (innerMint as any).TxnSignature;
                              delete (innerMint as any).Signers;
                              delete (innerMint as any).BatchSigners;
                              (innerMint as any).Sequence = 0;
                              (innerMint as any).TicketSequence = ticketSequence;
                              innerTransactions.push(innerMint);
                         }
                    } else {
                         for (let index = 0; index < nftCount; index++) {
                              const innerTx = meta.buildTx({ orchestrator: this, env, wallet, nft, currency });
                              await this.transactionOptionalFieldsService.setTxOptionalFields(client, innerTx, wallet, config.nft, type, txOptions);
                              delete (innerTx as any).Account;
                              delete (innerTx as any).Fee;
                              delete (innerTx as any).Sequence;
                              delete (innerTx as any).Amount;
                              delete (innerTx as any).TicketSequence;
                              delete (innerTx as any).LastLedgerSequence;
                              delete (innerTx as any).SigningPubKey;
                              delete (innerTx as any).TxnSignature;
                              delete (innerTx as any).Signers;
                              delete (innerTx as any).BatchSigners;
                              (innerTx as any).Sequence = accountSequence + index + 1;
                              innerTransactions.push(innerTx);
                         }
                    }

                    tx = createBatchTransaction(
                         wallet.classicAddress,
                         nft.batchMode || 'allOrNothing',
                         JSON.stringify(innerTransactions),
                    );
                    console.info('[NFT Batch] Prepared mint/sell Batch', {
                         nftCount,
                         sellOffersEnabled: nft.enableSellOnNftCreation,
                         batchMode: nft.batchMode,
                         ticketSequences: innerTransactions
                              .filter((inner: any) => inner.TransactionType === 'NFTokenMint')
                              .map((inner: any) => inner.TicketSequence),
                         innerTransactions,
                    });
               } else if (type === 'burnNft') {
                    const nftIds = this.nftUtilService.parseAndValidateNFTokenIDs(nft.nftId);
                    if (nftIds.length > 1 && nft.burnWithBatch) {
                         const innerTransactions: xrpl.Transaction[] = [];
                         for (let index = 0; index < nftIds.length; index++) {
                              const nftId = nftIds[index];
                              const burnNft = { ...nft, nftId: nftId };
                              const innerTx = meta.buildTx({ orchestrator: this, env, wallet: wallet, nft: burnNft, currency: currency });
                              const burnNftState = { ...config.nft, nftId: nftId };
                              await this.transactionOptionalFieldsService.setTxOptionalFields(client, innerTx, wallet, burnNftState, type, txOptions);
                              delete (innerTx as any).Account;
                              delete (innerTx as any).Fee;
                              delete (innerTx as any).Sequence;
                              delete (innerTx as any).TicketSequence;
                              delete (innerTx as any).LastLedgerSequence;
                              delete (innerTx as any).SigningPubKey;
                              delete (innerTx as any).TxnSignature;
                              delete (innerTx as any).Signers;
                              delete (innerTx as any).BatchSigners;
                              (innerTx as any).Sequence = accountSequence + index + 1;
                              innerTransactions.push(innerTx);
                         }
                         tx = createBatchTransaction(wallet.classicAddress, 'allOrNothing', JSON.stringify(innerTransactions));
                    } else if (nftIds.length === 1) {
                         tx = meta.buildTx({ orchestrator: this, env, wallet, nft, currency });
                         await this.transactionOptionalFieldsService.setTxOptionalFields(client, tx, wallet, config.nft, type, txOptions);
                    }
               } else {
                    tx = meta.buildTx({ orchestrator: this, env, wallet, nft, currency });
                    await this.transactionOptionalFieldsService.setTxOptionalFields(client, tx, wallet, config.nft, type, txOptions);
               }

               if (tx && (tx as any).TransactionType === 'Batch' && txOptions?.isSimulateEnabled) {
                    return {
                         success: false,
                         error: 'XRPL Batch transactions cannot be simulated. Disable Simulate to submit the Batch.',
                         validationError: true,
                    };
               }

               // Balance checks (token vs xrp)
               let isInsufficientBalance;
               const sequentialBurnIds = type === 'burnNft' && !nft.burnWithBatch
                    ? this.nftUtilService.parseAndValidateNFTokenIDs(nft.nftId)
                    : [];

               if (sequentialBurnIds.length > 1) {
                    isInsufficientBalance = { success: true, error: '' };
               } else if (currency?.currency === 'XRP') {
                    if (type === 'createNft' && nft.amount) {
                         isInsufficientBalance = await this.sufficentAccountBalanceService.checkXrpBalance(env, tx, nft.amount);
                    } else {
                         isInsufficientBalance = await this.sufficentAccountBalanceService.checkXrpBalance(env, tx, '0');
                    }
               } else {
                    isInsufficientBalance = nft.enableSellOnNftCreation
                         ? await this.sufficentAccountBalanceService.checkIouTrustlineExists(env, tx, currency?.currencyCode || currency?.currency, currency?.currencyIssuer || currency?.issuer)
                         : { success: true, error: '' };
               }
               if (!isInsufficientBalance.success) return { success: false, error: isInsufficientBalance.error };

               if ((tx as any)?.TransactionType === 'Batch') {
                    console.info('[NFT Batch] Submitting outer Batch', tx);
               }

               if (sequentialBurnIds.length > 1) {
                    let lastHash: string | undefined;
                    for (const nftId of sequentialBurnIds) {
                         const sequentialNft = { ...nft, nftId };
                         const sequentialTx = meta.buildTx({ orchestrator: this, env, wallet, nft: sequentialNft, currency });
                         await this.transactionOptionalFieldsService.setTxOptionalFields(client, sequentialTx, wallet, { ...config.nft, nftId }, type, txOptions);

                         const sequentialResult = await this.xrplTransactionOrchestratorService.executeTx({
                              client,
                              wallet: env.wallet || wallet,
                              env,
                              mode: txOptions?.isSimulateEnabled ? 'simulate' : 'submit',
                              skipBalanceCheck: true,
                              ui: { suppressIndividualFeedback: false },
                              signing: {
                                   useMultiSign: txOptions?.useMultiSign,
                                   multiSignAddress: account?.multiSignAddress,
                                   multiSignSeeds: account?.multiSignSeeds,
                                   isRegularKeyAddress: txOptions?.isRegularKeyAddress,
                                   regularKeySeed: account?.regularKeySeed,
                                   regularKeyAddress: account?.regularKeyAddress,
                              },
                              buildTx: () => sequentialTx,
                         });

                         if (!sequentialResult.success) {
                              return { success: false, error: `NFT ${nftId} could not be burned: ${sequentialResult.error}` };
                         }
                         lastHash = sequentialResult.hash;

                         if (sequentialResult.mode === 'simulate') continue;

                         const finalResult = await this.xrplTransactionService.waitForFinalOutcome(client, sequentialResult.hash!, (sequentialTx as any).LastLedgerSequence);
                         this.txUiService.setTxResultSignal(finalResult);
                         this.xrplTransactionService.processTxFinalResult(
                              finalResult,
                              `Successfully Burned NFT ${nftId}`,
                              { success: true, hash: sequentialResult.hash },
                         );
                    }

                    if (txOptions?.isSimulateEnabled) {
                         return this.handleSimulationSuccess(type, nft, lastHash);
                    }
                    return { success: true, hash: lastHash };
               }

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
                    return this.handleSimulationSuccess(type, nft, txHash);
               }

               // Final validated outcome (preserved)
               const finalResult = await this.xrplTransactionService.waitForFinalOutcome(client, txHash!, (tx as any).LastLedgerSequence);
               if ((tx as any)?.TransactionType === 'Batch') {
                    console.info('[NFT Batch] Final outer result', finalResult);
               }
               this.txUiService.setTxResultSignal(finalResult);

               const message = meta.successMessage({ orchestrator: this, nft });
               this.xrplTransactionService.processTxFinalResult(finalResult, message, { success: true, hash: txHash });

               return { success: true, hash: txHash };
          } catch (err: any) {
               console.error(`[${type}] executeCreateNftTx failed:`, err);
               this.xrplTransactionService.processTxError(err);
               return { success: false, error: err.message || 'Unexpected error', validationError: false };
          } finally {
               this.txUiService.resetCurrentStepToIdle();
          }
     }

     private getAvailableTicketSequences(txOptions: any, env: any): number[] {
          const selected = [
               ...(txOptions?.selectedTickets ?? []),
               ...(txOptions?.selectedTicketSequences ?? []),
               ...(txOptions?.allTicketsForWallet ?? []),
          ].map(value => Number(value)).filter(value => Number.isInteger(value) && value > 0);

          const accountTickets = (env?.accountObjects?.result?.account_objects ?? [])
               .filter((object: any) => object?.LedgerEntryType === 'Ticket')
               .map((object: any) => Number(object.TicketSequence))
               .filter((value: number) => Number.isInteger(value) && value > 0);

          return [...new Set([...selected, ...accountTickets])].sort((a, b) => a - b);
     }

     handleSimulationSuccess(type: NftCreateTxType, nft: any, hash?: string) {
          const msg = NFT_META[type].simulationToastMessage({ orchestrator: this, nft });

          this.txUiService.resetCurrentStepToIdle();
          this.toastService.success(msg, AppConstants.TOAST.SUCCESS, false, hash, this.txUiService.explorerUrl() + 'tx/');

          return { success: true, hash };
     }
}

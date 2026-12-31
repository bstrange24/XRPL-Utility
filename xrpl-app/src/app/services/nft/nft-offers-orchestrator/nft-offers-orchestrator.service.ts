import { inject, Injectable } from '@angular/core';
import * as xrpl from 'xrpl';
import { NftOfferTxConfig, NftOfferTxType } from '../../../components/nft-offers/constants/nft-offers.types';
import { ChecksTransactionBuilderService } from '../../checks/checks-transaction-builder/checks-transaction-builder.service';
import { SufficentAccountBalanceService } from '../../utils/sufficent-account-balance/sufficent-account-balance.service';
import { ToastService } from '../../utils/toast/toast.service';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { TransactionOptionalFieldsService } from '../../transaction-optional-fields/transaction-optional-fields.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { ValidationService } from '../../utils/validation/transaction-validation-rule.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { NftTransactionBuilderService } from '../nft-transaction-builder/nft-transaction-builder.service';
import { NFT_OFFERS_TX_TYPES, NFT_OFFERS_VALIDATION_RULES } from '../../../components/nft-offers/constants/nft-offers.constants';
import { AppConstants } from '../../../core/app.constants';
import { Wallet } from '../../wallets/manager/wallet-manager.service';
import { createBatchTransaction } from '../../../components/batch-transactions/batch-transactions.utils';

type NftOfferMeta = {
     validationRule: string;
     buildValidationInputs: (args: { wallet: Wallet; env: any; nft: any; account: any; txOptions: any; currency: any }) => any;
     buildTx: (args: { orchestrator: NftOffersOrchestratorService; env: any; wallet: any; nft: any; currency: any }) => xrpl.Transaction;
     simulationToastMessage: (args: { orchestrator: NftOffersOrchestratorService; nft: any }) => string;
     successMessage: (args: { orchestrator: NftOffersOrchestratorService; nft: any }) => string;
};

const NFT_META: Record<NftOfferTxType, NftOfferMeta> = {
     buyNft: {
          validationRule: NFT_OFFERS_VALIDATION_RULES[NFT_OFFERS_TX_TYPES.BUY_NFT],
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
               buyNft: { nftId: nft.nftId, nftOfferId: nft.nftOfferId },
          }),
          buildTx: ({ orchestrator, env, wallet, nft }) => orchestrator.nftTransactionBuilderService.buildBuyNftDataTx(env.wallet || wallet, env, nft),
          simulationToastMessage: ({ nft }) => `Simulated Buying NFT of ${nft.nftId}`,
          successMessage: ({ nft }) => {
               return `Successfully Bought NFT of ${nft.nftId}`;
          },
     },

     sellNft: {
          validationRule: NFT_OFFERS_VALIDATION_RULES[NFT_OFFERS_TX_TYPES.SELL_NFT],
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
               sellNft: { nftId: nft.nftId, currency },
          }),
          buildTx: ({ orchestrator, env, wallet, nft, currency }) => orchestrator.nftTransactionBuilderService.buildSellNftDataTx(env.wallet || wallet, env, nft, currency),
          simulationToastMessage: ({ nft }) => `Simulated Selling NFT of ${nft.nftId}`,
          successMessage: ({ nft }) => {
               return `Successfully Sold NFT of ${nft.nftId}`;
          },
     },

     cancelNftOffer: {
          validationRule: NFT_OFFERS_VALIDATION_RULES[NFT_OFFERS_TX_TYPES.CANCEL_NFT_OFFER],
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
               cancelNftOffer: { nftOfferId: nft.nftOfferId },
          }),
          buildTx: ({ orchestrator, env, wallet, nft }) => orchestrator.nftTransactionBuilderService.buildCancelNftOfferDataTx(env.wallet || wallet, env, nft),
          simulationToastMessage: ({ nft }) => `Simulated Canceling NFT Offer for ${nft.nftOfferId}`,
          successMessage: ({ nft }) => `Successfully Canceled NFT Offer for ${nft.nftOfferId}`,
     },
};

@Injectable({
     providedIn: 'root',
})
export class NftOffersOrchestratorService {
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

     async executeNftOfferTx(type: NftOfferTxType, config: NftOfferTxConfig): Promise<{ success: boolean; hash?: string; error?: string; validationError?: boolean; tx?: xrpl.Transaction; finalResult?: any }> {
          const { nft, account, currency, txOptions, preFetchedEnv, wallet } = config;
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
                         includeNftSellOffers: type === 'buyNft',
                         includeNftBuyOffers: type === 'sellNft',
                    }));

               client = env.client;
               if (!env.accountInfo || !env.fee || !env.ledgerInfo?.lastIndex) throw new Error('Required network data missing');

               // Validation
               const meta = NFT_META[type];

               const validationInputs = meta.buildValidationInputs({ wallet, env, nft, account, txOptions, currency });
               const errors = await this.validator.validate(meta.validationRule, { inputs: validationInputs, client, accountInfo: env.accountInfo });
               if (errors.length > 0) return { success: false, error: errors.join('\n• '), validationError: true };

               // Build transaction
               let tx: xrpl.Transaction | null = null;
               const offerIds = type === 'cancelNftOffer'
                    ? (nft.nftOfferId || '').split(',').map((id: string) => id.trim()).filter((id: string) => /^[0-9A-Fa-f]{64}$/.test(id))
                    : [];
               const sellNftIds = type === 'sellNft'
                    ? (nft.nftId || '').split(',').map((id: string) => id.trim()).filter((id: string) => /^[0-9A-Fa-f]{64}$/.test(id))
                    : [];
               const accountSequence = Number(env.accountInfo?.result?.account_data?.Sequence ?? 0);

               if (type === 'sellNft' && sellNftIds.length > 1 && nft.sellWithBatch) {
                    if (sellNftIds.length > 8) {
                         return { success: false, error: 'A Batch can contain no more than 8 NFT sell offers.' };
                    }
                    const innerTransactions: xrpl.Transaction[] = [];
                    for (let index = 0; index < sellNftIds.length; index++) {
                         const sellTx = meta.buildTx({
                              orchestrator: this,
                              env,
                              wallet,
                              nft: { ...nft, nftId: sellNftIds[index] },
                              currency,
                         });
                         await this.transactionOptionalFieldsService.setTxOptionalFields(client, sellTx, wallet, { ...config.nft, nftId: sellNftIds[index] }, type, txOptions);
                         delete (sellTx as any).Account;
                         delete (sellTx as any).Fee;
                         delete (sellTx as any).Sequence;
                         delete (sellTx as any).TicketSequence;
                         delete (sellTx as any).LastLedgerSequence;
                         delete (sellTx as any).SigningPubKey;
                         delete (sellTx as any).TxnSignature;
                         delete (sellTx as any).Signers;
                         delete (sellTx as any).BatchSigners;
                         (sellTx as any).Sequence = accountSequence + index + 1;
                         innerTransactions.push(sellTx);
                    }
                    tx = createBatchTransaction(wallet.classicAddress, 'allOrNothing', JSON.stringify(innerTransactions));
               } else if (type === 'cancelNftOffer' && offerIds.length > 1 && nft.cancelOfferWithBatch) {
                    if (offerIds.length > 8) {
                         return { success: false, error: 'A Batch can contain no more than 8 NFT offer cancellations.' };
                    }
                    const innerTransactions: xrpl.Transaction[] = [];
                    for (let index = 0; index < offerIds.length; index++) {
                         const cancelTx = meta.buildTx({
                              orchestrator: this,
                              env,
                              wallet,
                              nft: { ...nft, nftOfferId: offerIds[index] },
                              currency,
                         });
                         await this.transactionOptionalFieldsService.setTxOptionalFields(client, cancelTx, wallet, { ...config.nft, nftOfferId: offerIds[index] }, type, txOptions);
                         delete (cancelTx as any).Account;
                         delete (cancelTx as any).Fee;
                         delete (cancelTx as any).Sequence;
                         delete (cancelTx as any).TicketSequence;
                         delete (cancelTx as any).LastLedgerSequence;
                         delete (cancelTx as any).SigningPubKey;
                         delete (cancelTx as any).TxnSignature;
                         delete (cancelTx as any).Signers;
                         delete (cancelTx as any).BatchSigners;
                         (cancelTx as any).Sequence = accountSequence + index + 1;
                         innerTransactions.push(cancelTx);
                    }
                    tx = createBatchTransaction(wallet.classicAddress, 'allOrNothing', JSON.stringify(innerTransactions));
               } else if (
                    (type === 'sellNft' && sellNftIds.length === 1) ||
                    (type === 'cancelNftOffer' && offerIds.length === 1) ||
                    (type !== 'sellNft' && type !== 'cancelNftOffer')
               ) {
                    tx = meta.buildTx({ orchestrator: this, env, wallet, nft, currency });
                    await this.transactionOptionalFieldsService.setTxOptionalFields(client, tx, wallet, config.nft, type, txOptions);
               }

               // Balance checks (token vs xrp)
               let isInsufficientBalance;
               if (!tx) {
                    isInsufficientBalance = { success: true, error: '' };
               } else if (type === 'sellNft' && tx?.Amount && typeof tx.Amount === 'object') {
                    isInsufficientBalance = await this.sufficentAccountBalanceService.checkIouTrustlineExists(env, tx, currency?.currencyCode || currency?.currency, currency?.currencyIssuer || currency?.issuer);
               } else {
                    isInsufficientBalance = await this.sufficentAccountBalanceService.checkXrpBalance(env, tx, '0');
               }
               if (!isInsufficientBalance.success) return { success: false, error: isInsufficientBalance.error };

               if (type === 'sellNft' && sellNftIds.length > 1 && !nft.sellWithBatch) {
                    let lastHash: string | undefined;
                    for (const nftId of sellNftIds) {
                         const sequentialTx = meta.buildTx({
                              orchestrator: this,
                              env,
                              wallet,
                              nft: { ...nft, nftId },
                              currency,
                         });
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
                              return { success: false, error: `NFT ${nftId} could not receive a sell offer: ${sequentialResult.error}` };
                         }
                         lastHash = sequentialResult.hash;
                         if (sequentialResult.mode === 'simulate') continue;

                         const finalResult = await this.xrplTransactionService.waitForFinalOutcome(client, sequentialResult.hash!, (sequentialTx as any).LastLedgerSequence);
                         this.txUiService.setTxResultSignal(finalResult);
                         this.xrplTransactionService.processTxFinalResult(
                              finalResult,
                              `Successfully Created NFT Sell Offer for ${nftId}`,
                              { success: true, hash: sequentialResult.hash },
                         );
                         const ledgerResult = finalResult?.meta?.TransactionResult;
               if (typeof ledgerResult === 'string' && ledgerResult !== 'tesSUCCESS') {
                                                            return { success: false, hash: sequentialResult.hash, error: `NFT ${nftId} could not receive a sell offer: ${ledgerResult}` };
                         }
                    }

                    if (txOptions?.isSimulateEnabled) {
                         return this.handleSimulationSuccess(type, nft, lastHash);
                    }
                    return { success: true, hash: lastHash };
               }

               if (type === 'cancelNftOffer' && offerIds.length > 1 && !nft.cancelOfferWithBatch) {
                    let lastHash: string | undefined;
                    for (const nftOfferId of offerIds) {
                         const sequentialTx = meta.buildTx({
                              orchestrator: this,
                              env,
                              wallet,
                              nft: { ...nft, nftOfferId },
                              currency,
                         });
                         await this.transactionOptionalFieldsService.setTxOptionalFields(client, sequentialTx, wallet, { ...config.nft, nftOfferId }, type, txOptions);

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
                              return { success: false, error: `NFT offer ${nftOfferId} could not be canceled: ${sequentialResult.error}` };
                         }
                         lastHash = sequentialResult.hash;

                         if (sequentialResult.mode === 'simulate') continue;

                         const finalResult = await this.xrplTransactionService.waitForFinalOutcome(client, sequentialResult.hash!, (sequentialTx as any).LastLedgerSequence);
                         this.txUiService.setTxResultSignal(finalResult);
                         this.xrplTransactionService.processTxFinalResult(
                              finalResult,
                              `Successfully Canceled NFT Offer ${nftOfferId}`,
                              { success: true, hash: sequentialResult.hash },
                         );
                         const ledgerResult = finalResult?.meta?.TransactionResult;
               if (typeof ledgerResult === 'string' && ledgerResult !== 'tesSUCCESS') {
                                                            return { success: false, hash: sequentialResult.hash, error: `NFT offer ${nftOfferId} could not be canceled: ${ledgerResult}` };
                         }
                    }

                    if (txOptions?.isSimulateEnabled) {
                         return this.handleSimulationSuccess(type, nft, lastHash);
                    }
                    return { success: true, hash: lastHash };
               }

               if (tx && (tx as any).TransactionType === 'Batch' && txOptions?.isSimulateEnabled) {
                    return { success: false, error: 'XRPL Batch transactions cannot be simulated. Disable Simulate to submit the Batch.', validationError: true };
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
               this.txUiService.setTxResultSignal(finalResult);

               const message = meta.successMessage({ orchestrator: this, nft });
               this.xrplTransactionService.processTxFinalResult(finalResult, message, { success: true, hash: txHash });

               // A validated transaction can still fail (tecNO_PERMISSION, tecNO_ENTRY, tecINSUFFICIENT_FUNDS, ...).
               const ledgerResult = finalResult?.meta?.TransactionResult;
               if (typeof ledgerResult === 'string' && ledgerResult !== 'tesSUCCESS') {
                                        return { success: false, hash: txHash, error: `Transaction failed: ${ledgerResult}`, finalResult: finalResult };
               }

               return { success: true, hash: txHash };
          } catch (err: any) {
               console.error(`[${type}] executeNftOfferTx failed:`, err);
               this.xrplTransactionService.processTxError(err);
               return { success: false, error: err.message || 'Unexpected error', validationError: false };
          } finally {
               this.txUiService.resetCurrentStepToIdle();
          }
     }

     handleSimulationSuccess(type: NftOfferTxType, nft: any, hash?: string) {
          const msg = NFT_META[type].simulationToastMessage({ orchestrator: this, nft });

          this.txUiService.resetCurrentStepToIdle();
          this.toastService.success(msg, AppConstants.TOAST.SUCCESS, false, hash, this.txUiService.explorerUrl() + 'tx/');

          return { success: true, hash };
     }
}

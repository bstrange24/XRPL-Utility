import { inject, Injectable } from '@angular/core';
import * as xrpl from 'xrpl';
import { sign as signWithKeypair } from 'ripple-keypairs';

import { SponsorshipExecutionResult } from '../../../components/account-sponsorship/constants/sponsorship.types';
import { XrplTxOptionsStore } from '../../../components/shared/stores/xrpl-tx-options.store';
import { AccountConfiguratorStoreService } from '../../account-configurator/account-configurator-store/account-configurator-store.service';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { Wallet, WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { SponsorshipTransactionBuilderService } from '../sponsorship-transaction-builder/sponsorship-transaction-builder.service';

@Injectable({ providedIn: 'root' })
export class SponsorshipTransactionOrchestratorService {
     private readonly txEnvironmentService = inject(TxEnvironmentService);
     private readonly txUiService = inject(TransactionUiService);
     private readonly utilsService = inject(UtilsService);
     private readonly accountConfiguratorStoreService = inject(AccountConfiguratorStoreService);
     private readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     private readonly xrplTransactionService = inject(XrplTransactionService);
     private readonly xrplTransactionOrchestratorService = inject(XrplTransactionOrchestratorService);
     private readonly sponsorshipTransactionBuilderService = inject(SponsorshipTransactionBuilderService);
     private readonly walletManagerService = inject(WalletManagerService);

     signAsSponsor(input: string, wallet: Wallet, referenceFee = ''): { tx: xrpl.Transaction; txBlob: string; hash: string } {
          const transaction = this.validateSponsorTransactionInput(input, wallet, referenceFee);
          const signed = xrpl.signAsSponsor(xrpl.Wallet.fromSeed(wallet.seed), transaction);
          return { tx: signed.tx, txBlob: signed.tx_blob, hash: signed.hash };
     }

     validateSponsorTransactionInput(input: string, wallet: Wallet, referenceFee = ''): xrpl.Transaction {
          const parsed = this.sponsorshipTransactionBuilderService.parseSponsorSignInput(input);
          let transaction: Record<string, unknown>;

          if (typeof parsed === 'string') {
               if (!/^[0-9a-fA-F]+$/.test(parsed.trim())) throw new Error('The transaction blob must contain hexadecimal characters only.');
               try {
                    transaction = xrpl.decode(parsed.trim()) as unknown as Record<string, unknown>;
               } catch {
                    throw new Error('The transaction blob is not a valid XRPL transaction.');
               }
          } else {
               transaction = parsed as unknown as Record<string, unknown>;
          }

          if (typeof transaction['TransactionType'] !== 'string' || !transaction['TransactionType'].trim()) {
               throw new Error('The transaction must include TransactionType.');
          }
          if (typeof transaction['Account'] !== 'string' || !xrpl.isValidAddress(transaction['Account'])) {
               throw new Error('The transaction must include a valid submitting Account.');
          }
          if (typeof transaction['Sponsor'] !== 'string' || !xrpl.isValidAddress(transaction['Sponsor'])) {
               throw new Error('The transaction must include a valid Sponsor account.');
          }
          if (transaction['Sponsor'] !== wallet.classicAddress) {
               throw new Error('The selected wallet is not the sponsor named in the transaction.');
          }
          if (!('SponsorFlags' in transaction)) {
               throw new Error('The transaction must include SponsorFlags.');
          }
          if (typeof transaction['Fee'] !== 'string' || !/^\d+$/.test(transaction['Fee']) || BigInt(transaction['Fee']) <= 0n) {
               throw new Error('The transaction must include a valid positive Fee. Do not change the Fee after the submitting account signs.');
          }
          if (referenceFee && transaction['Fee'] !== referenceFee) {
               throw new Error('The transaction Fee changed. Return to the submitting account and preserve the original Fee.');
          }

          const hasSubmittingSignature = typeof transaction['TxnSignature'] === 'string' && transaction['TxnSignature'].trim().length > 0 ||
               Array.isArray(transaction['Signers']) && transaction['Signers'].length > 0;
          if (!hasSubmittingSignature) {
               throw new Error('The transaction must already be signed by its submitting account.');
          }

          const signers = Array.isArray(transaction['Signers']) ? transaction['Signers'] as Array<Record<string, unknown>> : [];
          const sponsorAlreadySigned = signers.some(item => {
               const signer = item['Signer'] as Record<string, unknown> | undefined;
               return typeof signer?.['Account'] === 'string' && signer['Account'] === wallet.classicAddress;
          });
          if (sponsorAlreadySigned) {
               throw new Error('This transaction has already been signed by the selected sponsor wallet.');
          }

          return transaction as unknown as xrpl.Transaction;
     }

     async executeTransaction(tx: xrpl.SponsorshipSet | xrpl.SponsorshipTransfer, sponsorAddress = ''): Promise<SponsorshipExecutionResult> {
          const wallet = this.walletManagerService.getSelectedWallet();
          if (!wallet) return { success: false, error: 'Select a wallet before submitting.' };

          try {
               const env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
                    includeTickets: true,
               });
               if (!env.fee) throw new Error('Unable to retrieve the current transaction fee.');

               const txOptions = this.xrplTxOptionsStore.getAll();
               const accountOptions = this.accountConfiguratorStoreService.getAll();
               await this.validateReserveSponsorshipExists(tx, env);
               const preparedTx = await env.client.autofill(tx);
               this.validateSponsorSignatureRequirement(tx, preparedTx);
               const sponsorWalletData = sponsorAddress ? this.walletManagerService.wallets().find(item => (item.classicAddress || item.address) === sponsorAddress) : undefined;
               let preSignedTxBlob: string | undefined;
               let preSignedTxHash: string | undefined;
               const hasSponsorField = 'Sponsor' in preparedTx && typeof preparedTx.Sponsor === 'string';

               if (sponsorAddress && hasSponsorField && !txOptions.isSimulateEnabled) {
                    const regularKey = await this.utilsService.getRegularKeyWallet(txOptions.useMultiSign || false, accountOptions.regularKeyAddress || '', txOptions.isRegularKeyAddress || false, accountOptions.regularKeySeed || '');
                    const primarySignature = await this.xrplTransactionService.signTransaction(env.client, env.wallet, preparedTx, regularKey.useRegularKeyWalletSignTx, regularKey.regularKeyWalletSignTx, env.fee, txOptions.useMultiSign || false, accountOptions.multiSignAddress || '', accountOptions.multiSignSeeds || '');
                    if (!primarySignature) throw new Error('The submitting account could not sign the transaction.');
                    if (!sponsorWalletData) {
                         preSignedTxBlob = primarySignature.tx_blob;
                         preSignedTxHash = primarySignature.hash;
                    } else {
                         const sponsorWallet = xrpl.Wallet.fromSeed(sponsorWalletData.seed);
                         if (sponsorWallet.classicAddress !== preparedTx.Sponsor) throw new Error('Selected sponsor wallet does not match the new sponsor address.');
                         preSignedTxBlob = xrpl.signAsSponsor(sponsorWallet, primarySignature.tx_blob).tx_blob;
                         preSignedTxHash = primarySignature.hash;
                    }
               }

               if (preSignedTxBlob && !sponsorWalletData) {
                    return {
                         success: true,
                         hash: preSignedTxHash,
                         partialSignedTxBlob: preSignedTxBlob,
                         partialSignedTxHash: preSignedTxHash,
                         needsSponsorSignature: true,
                         wallet: env.wallet,
                         client: env.client,
                         relatedAccount: tx.TransactionType === 'SponsorshipSet' ? tx.Sponsee || tx.CounterpartySponsor : tx.Sponsor,
                    };
               }

               const result = await this.xrplTransactionOrchestratorService.executeTx({
                    client: env.client,
                    wallet: env.wallet,
                    env,
                    mode: txOptions.isSimulateEnabled ? 'simulate' : 'submit',
                    skipBalanceCheck: true,
                    skipSigning: !!preSignedTxBlob,
                    preSignedTxBlob,
                    signing: {
                         useMultiSign: txOptions.useMultiSign,
                         multiSignAddress: accountOptions.multiSignAddress,
                         multiSignSeeds: accountOptions.multiSignSeeds,
                         isRegularKeyAddress: txOptions.isRegularKeyAddress,
                         regularKeySeed: accountOptions.regularKeySeed,
                         regularKeyAddress: accountOptions.regularKeyAddress,
                    },
                    buildTx: () => preparedTx,
               });

               if (!result.success) return { success: false, error: result.error };
               if (result.mode === 'simulate') return { success: true, hash: result.hash, simulated: true };
               if (!result.hash) throw new Error('Transaction was submitted without a transaction hash.');
               if (typeof preparedTx.LastLedgerSequence !== 'number') throw new Error('Transaction autofill did not provide a LastLedgerSequence.');

               const finalResult = await this.xrplTransactionService.waitForFinalOutcome(env.client, result.hash, preparedTx.LastLedgerSequence);
               this.txUiService.setTxResultSignal(finalResult);
               this.xrplTransactionService.processTxFinalResult(finalResult, `${tx.TransactionType} completed.`, { success: true, hash: result.hash });
               return {
                    success: true,
                    hash: result.hash,
                    client: env.client,
                    wallet: env.wallet,
                    relatedAccount: tx.TransactionType === 'SponsorshipSet' ? tx.Sponsee || tx.CounterpartySponsor : tx.Sponsor,
               };
          } catch (error) {
               console.error(`${tx.TransactionType} execution failed:`, error);
               return { success: false, error: error instanceof Error ? error.message : `${tx.TransactionType} execution failed.` };
          } finally {
               this.txUiService.resetCurrentStepToIdle();
          }
     }

     async prepareSponsorshipTransferBlob(tx: xrpl.SponsorshipTransfer): Promise<{ txBlob: string; hash: string; txJson: xrpl.Transaction }> {
          const wallet = this.walletManagerService.getSelectedWallet();
          if (!wallet) throw new Error('Select a wallet before preparing the transaction.');

          const env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
               includeAccountInfo: true,
               includeAccountObject: true,
               includeFee: true,
               includeLedgerInfo: true,
               includeServerInfo: true,
               includeTickets: true,
          });
          if (!env.fee) throw new Error('Unable to retrieve the current transaction fee.');

          const txOptions = this.xrplTxOptionsStore.getAll();
          const accountOptions = this.accountConfiguratorStoreService.getAll();
          const preparedTx = await env.client.autofill(tx);
          this.validateSponsorSignatureRequirement(tx, preparedTx);

          const regularKey = await this.utilsService.getRegularKeyWallet(
               txOptions.useMultiSign || false,
               accountOptions.regularKeyAddress || '',
               txOptions.isRegularKeyAddress || false,
               accountOptions.regularKeySeed || ''
          );
          let signed: { tx_blob: string; hash: string } | null;
          if (txOptions.useMultiSign) {
               signed = await this.xrplTransactionService.signTransaction(
                    env.client,
                    env.wallet,
                    preparedTx,
                    false,
                    null,
                    env.fee,
                    true,
                    accountOptions.multiSignAddress || '',
                    accountOptions.multiSignSeeds || ''
               );
          } else {
               const signingWallet = regularKey.useRegularKeyWalletSignTx && regularKey.regularKeyWalletSignTx
                    ? regularKey.regularKeyWalletSignTx
                    : env.wallet;
               const signingTx = { ...preparedTx } as xrpl.Transaction;
               const signingData = xrpl.encodeForSigning(signingTx);
               signingTx.TxnSignature = signWithKeypair(signingData, signingWallet.privateKey);
               const txBlob = xrpl.encode(signingTx);
               signed = { tx_blob: txBlob, hash: xrpl.hashes.hashSignedTx(txBlob) };
          }
          if (!signed) throw new Error('The submitting account could not sign the transaction.');

          let txJson: xrpl.Transaction;
          try {
               txJson = xrpl.decode(signed.tx_blob) as xrpl.Transaction;
          } catch {
               txJson = preparedTx;
          }
          return { txBlob: signed.tx_blob, hash: signed.hash, txJson };
     }

     private validateSponsorSignatureRequirement(tx: xrpl.SponsorshipSet | xrpl.SponsorshipTransfer, preparedTx: xrpl.Transaction): void {
          if (tx.TransactionType !== 'SponsorshipTransfer') return;
          if (tx.Flags === xrpl.SponsorshipTransferFlags.tfSponsorshipEnd) return;
          if (typeof tx.ObjectID !== 'string' || !tx.ObjectID.trim()) return;

          if (!('Sponsor' in preparedTx) || typeof preparedTx.Sponsor !== 'string' || !preparedTx.Sponsor.trim()) {
               throw new Error('Object-level reserve sponsorship requires Sponsor and SponsorFlags for sponsor co-signing.');
          }
          if (!('SponsorFlags' in preparedTx) || preparedTx.SponsorFlags !== xrpl.SponsorFlags.spfSponsorReserve) {
               throw new Error('Object-level reserve sponsorship must include SponsorFlags for reserve sponsorship.');
          }
     }

     private async validateReserveSponsorshipExists(tx: xrpl.SponsorshipSet | xrpl.SponsorshipTransfer, env: any): Promise<void> {
          if (tx.TransactionType !== 'SponsorshipTransfer') return;
          if (tx.Flags !== xrpl.SponsorshipTransferFlags.tfSponsorshipEnd) return;

          if (typeof tx.ObjectID === 'string' && tx.ObjectID.trim()) {
               try {
                    const response = await env.client.request({ command: 'ledger_entry', index: tx.ObjectID });
                    const node = (response as any).result?.node ?? (response as any).node ?? (response as any).result ?? null;
                    if (!node || typeof node.Sponsor !== 'string') {
                         throw new Error('No reserve sponsorship exists for this object ID.');
                    }
                    const permittedAccounts = [node.Sponsor, node.Owner, node.Account].filter((address): address is string => typeof address === 'string');
                    if (!permittedAccounts.includes(tx.Account)) {
                         throw new Error('The selected account is neither the sponsor nor the owner of this reserve sponsorship.');
                    }
               } catch (error) {
                    if (error instanceof Error && (error.message.startsWith('No reserve sponsorship') || error.message.startsWith('The selected account'))) throw error;
                    throw new Error('Unable to verify reserve sponsorship for this object ID.');
               }
               return;
          }

          const accountData = env.accountInfo?.result?.account_data ?? {};
          if (typeof tx.Sponsee === 'string' && tx.Sponsee.trim()) {
               const sponsoringAccountCount = Number(accountData.SponsoringAccountCount ?? 0);
               if (sponsoringAccountCount < 1) {
                    throw new Error('No reserve sponsorship exists from the selected sponsor to this sponsee.');
               }
               try {
                    const sponseeResponse = await env.client.request({ command: 'account_info', account: tx.Sponsee });
                    const sponseeData = (sponseeResponse as any).result?.account_data ?? {};
                    if (sponseeData.Sponsor !== tx.Account) {
                         throw new Error('No reserve sponsorship exists from the selected sponsor to this sponsee.');
                    }
               } catch (error) {
                    if (error instanceof Error && error.message.includes('No reserve sponsorship')) throw error;
                    throw new Error('Unable to verify reserve sponsorship for this sponsee account.');
               }
               return;
          }

          if (typeof accountData.Sponsor !== 'string' || !accountData.Sponsor.trim()) {
               throw new Error('No reserve sponsorship exists for the selected account.');
          }
     }
}

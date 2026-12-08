import { inject, Injectable } from '@angular/core';
import * as xrpl from 'xrpl';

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

     signAsSponsor(input: string, wallet: Wallet): { tx: xrpl.Transaction; txBlob: string; hash: string } {
          const transaction = this.sponsorshipTransactionBuilderService.parseSponsorSignInput(input);
          const signed = xrpl.signAsSponsor(xrpl.Wallet.fromSeed(wallet.seed), transaction);
          return { tx: signed.tx, txBlob: signed.tx_blob, hash: signed.hash };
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
               const sponsorWalletData = sponsorAddress ? this.walletManagerService.wallets().find(item => (item.classicAddress || item.address) === sponsorAddress) : undefined;
               let preSignedTxBlob: string | undefined;
               const hasSponsorField = 'Sponsor' in preparedTx && typeof preparedTx.Sponsor === 'string';

               if (sponsorAddress && hasSponsorField && !sponsorWalletData && !('ObjectID' in preparedTx && preparedTx.ObjectID)) {
                    throw new Error('Account reserve sponsorship requires a locally available sponsor wallet to co-sign.');
               }

               if (sponsorAddress && hasSponsorField && sponsorWalletData && !txOptions.isSimulateEnabled) {
                    const regularKey = await this.utilsService.getRegularKeyWallet(txOptions.useMultiSign || false, accountOptions.regularKeyAddress || '', txOptions.isRegularKeyAddress || false, accountOptions.regularKeySeed || '');
                    const primarySignature = await this.xrplTransactionService.signTransaction(env.client, env.wallet, preparedTx, regularKey.useRegularKeyWalletSignTx, regularKey.regularKeyWalletSignTx, env.fee, txOptions.useMultiSign || false, accountOptions.multiSignAddress || '', accountOptions.multiSignSeeds || '');
                    if (!primarySignature) throw new Error('The submitting account could not sign the transaction.');
                    const sponsorWallet = xrpl.Wallet.fromSeed(sponsorWalletData.seed);
                    if (sponsorWallet.classicAddress !== preparedTx.Sponsor) throw new Error('Selected sponsor wallet does not match the new sponsor address.');
                    preSignedTxBlob = xrpl.signAsSponsor(sponsorWallet, primarySignature.tx_blob).tx_blob;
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

import { inject, Injectable } from '@angular/core';
import * as xrpl from 'xrpl';
import { UtilsService } from '../utils/util-service/utils.service';
import { PerformanceBaseComponent } from '../../components/shared/performance-base/performance-base.component';
import { XrplTxOptionsStore } from '../../components/shared/stores/xrpl-tx-options.store';
import { Wallet } from '../wallets/manager/wallet-manager.service';
import { percentToTransferRate } from 'xrpl';
import { PermissionedDomainStoreService } from '../permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { CredentialStore } from '../credentials/credential-store/credential-store.service';
import { TransactionUiService } from '../transaction-ui/transaction-ui.service';

@Injectable({
     providedIn: 'root',
})
export class TransactionOptionalFieldsService extends PerformanceBaseComponent {
     public readonly utilsService = inject(UtilsService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     public readonly credentialStore = inject(CredentialStore);
     public readonly txUiService = inject(TransactionUiService);

     async setTxOptionalFields(client: xrpl.Client, tx: any, wallet: Wallet, config: any, txType: string, txOptions: any) {
          const vaultTxTypes = new Set(['createVault', 'modifyVault', 'depositVault', 'withdrawlVault', 'clawbackVault', 'deleteVault']);
          const loanBrokerTxTypes = new Set(['createBroker', 'modifyBroker', 'deleteBroker', 'coverDeposit', 'coverWithdraw', 'coverClawback']);
          const isVaultTx = vaultTxTypes.has(txType);
          const isLoanBrokerTx = loanBrokerTxTypes.has(txType);
          const applyVaultOptions = !isVaultTx || this.txUiService.wantsOptions();
          const invoiceIdField = this.xrplTxOptionsStore.invoiceId();
          if (invoiceIdField && !isVaultTx && !isLoanBrokerTx && applyVaultOptions) {
               this.utilsService.setInvoiceIdField(tx, invoiceIdField);
          }

          const sourceTagField = this.xrplTxOptionsStore.sourceTag();
          if (sourceTagField) {
               this.utilsService.setSourceTagField(tx, sourceTagField);
          }

          const destinationTagField = this.xrplTxOptionsStore.destinationTag();
          if (destinationTagField && !isLoanBrokerTx && (!isVaultTx || txType === 'withdrawlVault') && applyVaultOptions) {
               this.utilsService.setDestinationTag(tx, destinationTagField);
          }

          if (txType === 'updateMetaData') {
               if (config.tickSize) {
                    this.utilsService.setTickSize(tx, Number.parseInt(config.tickSize));
               }

               if (config.transferRate && config.transferRate == 0) {
                    this.utilsService.setTransferRate(tx, 0);
               } else if (config.transferRate) {
                    const transferRate = percentToTransferRate(config.transferRate + '%');
                    this.utilsService.setTransferRate(tx, transferRate);
               }

               // Delegated submissions must not use the signer's key or clear fields the delegator did not ask to change
               const isDelegated = !!tx.Delegate;

               if (config.isMessageKey && wallet.publicKey && !isDelegated) {
                    this.utilsService.setMessageKey(tx, wallet.publicKey);
               }

               const domainInput = config.domain?.trim();
               if (domainInput) {
                    let domainHex: string;

                    if (/^[0-9A-Fa-f]+$/.test(domainInput)) {
                         // Already hex
                         domainHex = domainInput.toUpperCase();
                    } else {
                         // Convert string → hex
                         domainHex = xrpl.convertStringToHex(domainInput);
                    }

                    this.utilsService.setDomain(tx, domainHex);
               } else if (!isDelegated) {
                    // Empty input will clear domain
                    tx.Domain = '';
               }
          }

          if (txType === 'sendXrp') {
               const invoiceIdInput = this.xrplTxOptionsStore.invoiceId();
               if (invoiceIdInput && invoiceIdInput !== '') {
                    tx.InvoiceID = invoiceIdInput;
               }
          }

          const credentialIdTransactionTypes = new Set(['sendXrp', 'deleteAccount', 'finishEscrow', 'claimPaymentChannel', 'withdrawlVault', 'coverWithdraw', 'confidentialMpt']);

          if (this.txUiService.wantsOptions() && credentialIdTransactionTypes.has(txType)) {
               const credentialIds = this.credentialStore.credentialIDs();

               if (credentialIds.length > 0) {
                    const validatedIds = await this.validateTransactionCredentials(client, tx.Account, credentialIds);
                    tx.CredentialIDs = validatedIds;
               }
          }

          // if (this.txUiService.wantsOptions() && credentialIdTransactionTypes.has(txType)) {
          //      const credentialIds = this.credentialStore.credentialIDs();
          //      if (credentialIds.length > 0) {
          //           tx.CredentialIDs = [...credentialIds];
          //      }
          // }

          if (txType === 'sendXrp' || txType === 'issueCurrency') {
               const domainId = this.permissionedDomainStoreService.domainId();
               if (domainId) {
                    tx.DomainID = domainId;
               }
          }

          const isTicket = this.xrplTxOptionsStore.isTicket();
          if (isTicket) {
               const ticket = this.xrplTxOptionsStore.selectedSingleTicket() || this.xrplTxOptionsStore.selectedTickets()[0];
               if (ticket) {
                    const exists = await this.xrplService.checkTicketExists(client, wallet.classicAddress, Number(ticket));
                    if (!exists) throw new Error(`Ticket ${ticket} not found`);
                    this.utilsService.setTicketSequence(tx, ticket, true);
               }
          }

          if (this.xrplTxOptionsStore.isMemoEnabled()) {
               const memos = this.xrplTxOptionsStore.memos();
               if (memos && memos.length > 0) {
                    // Check if it's the new format (objects with Memo property)
                    if (memos.length > 0 && typeof memos[0] === 'object' && memos[0].Memo && memos[0].Memo.MemoData !== '') {
                         this.utilsService.setEnhancedMemoField(tx, memos);
                    } else if (memos.length > 0 && memos[0].Memo && memos[0].Memo.MemoData !== '') {
                         // Legacy format (array of strings)
                         this.utilsService.setMemoField1(tx, memos);
                    }
               }
          }
     }

     private async validateTransactionCredentials(client: xrpl.Client, account: string, credentialIds: string[]): Promise<string[]> {
          const normalized = credentialIds.map(id => id.trim().toUpperCase());

          if (normalized.length < 1 || normalized.length > 8 || new Set(normalized).size !== normalized.length || normalized.some(id => !/^[A-F0-9]{64}$/.test(id))) {
               throw new Error('CredentialIDs must contain 1 to 8 unique, ' + '64-character hexadecimal IDs.');
          }

          const ledger = await client.request({
               command: 'ledger',
               ledger_index: 'validated',
          });

          const ledgerIndex = ledger.result.ledger_index;

          for (const id of normalized) {
               let credential: any;

               try {
                    const response = await client.request({
                         command: 'ledger_entry',
                         index: id,
                         ledger_index: ledgerIndex,
                    });

                    credential = response.result.node;
               } catch {
                    throw new Error(`Credential ${id} was not found on the validated ledger.`);
               }

               if (credential?.LedgerEntryType !== 'Credential') {
                    throw new Error(`${id} does not identify a Credential ledger entry.`);
               }

               if (credential.Subject !== account) {
                    throw new Error(`Credential ${id} does not belong to ` + `transaction sender ${account}.`);
               }

               const ACCEPTED_FLAG = 0x00010000;

               if (((Number(credential.Flags) || 0) & ACCEPTED_FLAG) === 0) {
                    throw new Error(`Credential ${id} has not been accepted.`);
               }

               if (credential.Expiration !== undefined) {
                    const expiration = Number(credential.Expiration) + 946684800;

                    if (expiration <= Date.now() / 1000) {
                         throw new Error(`Credential ${id} has expired.`);
                    }
               }
          }

          return normalized;
     }
}

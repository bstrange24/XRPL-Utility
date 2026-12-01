import { computed, inject, Injectable } from '@angular/core';
import * as xrpl from 'xrpl';
import { XrplService } from '../../xrpl-services/xrpl.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { SignTransationStoreService } from '../sign-transaction-store/sign-transation-store.service';

type TxBuilder = (ctx: { wallet: xrpl.Wallet; accountInfo: any; currentLedger: number; fee: any; selectedTransaction?: string }) => any;

interface SignTransactionOptions {
     client: xrpl.Client;
     wallet: xrpl.Wallet;
     accountInfo: xrpl.AccountInfoResponse;
     fee: any;
     currentLedger: any;
     selectedTransaction?: string;
     isTicketEnabled?: boolean;
     isMemoEnable?: boolean;
     ticketSequence?: string;
}

@Injectable({
     providedIn: 'root',
})
export class SignTransactionUtilService {
     public readonly signTransationStoreService = inject(SignTransationStoreService);
     public readonly xrplService = inject(XrplService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly utilsService = inject(UtilsService);

     constructor() {}

     get isAnyButtonLoading(): boolean {
          return Object.values(this.signTransationStoreService.buttonLoading()).includes(true);
     }

     // Transaction Type Dropdown Items
     transactionTypeItems = computed(() => {
          const current = this.signTransationStoreService.selectedTransaction();

          return [
               // Basic
               { id: 'sendXrp', display: 'Send XRP', group: 'Basic' },

               // Batch
               { id: 'batch', display: 'Batch', group: 'Batch' },

               // Trustline
               { id: 'setTrustline', display: 'Set Trustline', group: 'Trustline' },
               { id: 'removeTrustline', display: 'Remove Trustline', group: 'Trustline' },
               { id: 'issueCurrency', display: 'Issue Currency', group: 'Trustline' },
               { id: 'clawback', display: 'Clawback Currency', group: 'Trustline' },

               // Account Flags
               { id: 'accountFlagSet', display: 'Account Flag Set', group: 'Account Flags' },
               { id: 'accountFlagClear', display: 'Account Flag Clear', group: 'Account Flags' },

               // Escrow
               { id: 'createTimeEscrow', display: 'Create Time Escrow', group: 'Escrow' },
               { id: 'finishTimeEscrow', display: 'Finish Time Escrow', group: 'Escrow' },
               { id: 'createConditionEscrow', display: 'Create Condition Escrow', group: 'Escrow' },
               { id: 'finishConditionEscrow', display: 'Finish Condition Escrow', group: 'Escrow' },
               { id: 'cancelEscrow', display: 'Cancel Escrow', group: 'Escrow' },

               // Token Escrow
               { id: 'createTimeEscrowToken', display: 'Create Token Time Escrow', group: 'Token Escrow' },
               { id: 'finishTimeEscrowToken', display: 'Finish Token Time Escrow', group: 'Token Escrow' },
               { id: 'createConditionEscrowToken', display: 'Create Token Condition Escrow', group: 'Token Escrow' },
               { id: 'finishConditionEscrowToken', display: 'Finish Token Condition Escrow', group: 'Token Escrow' },

               // Check
               { id: 'createCheck', display: 'Check Create', group: 'Check' },
               { id: 'cashCheck', display: 'Check Cash', group: 'Check' },
               { id: 'cancelCheck', display: 'Check Cancel', group: 'Check' },

               // Token Check
               { id: 'createCheckToken', display: 'Check Token Create', group: 'Token Check' },
               { id: 'cashCheckToken', display: 'Check Token Cash', group: 'Token Check' },

               // Payment Channel
               { id: 'createPaymentChannel', display: 'Create Payment Channel', group: 'Payment Channel' },
               { id: 'fundPaymentChannel', display: 'Fund Payment Channel', group: 'Payment Channel' },
               { id: 'claimPaymentChannel', display: 'Claim Payment Channel', group: 'Payment Channel' },
               { id: 'closePaymentChannel', display: 'Close Payment Channel', group: 'Payment Channel' },

               // NFTs
               { id: 'createNft', display: 'Mint NFT', group: 'NFT' },
               { id: 'burnNft', display: 'Burn NFT', group: 'NFT' },
               { id: 'updateNFTMetadata', display: 'Update NFT Metadata', group: 'NFT' },
               { id: 'buyNft', display: 'Accept NFT Sell Offer', group: 'NFT' },
               { id: 'sellNft', display: 'Create NFT Sell Offer', group: 'NFT' },
               { id: 'buyNftOffer', display: 'Create NFT Buy Offer', group: 'NFT' },
               { id: 'sellNftOffer', display: 'Create NFT Sell Offer', group: 'NFT' },
               { id: 'cancelNftOffer', display: 'Cancel NFT Offer', group: 'NFT' },

               // Credentials
               { id: 'createCredential', display: 'Create Credential', group: 'Credentials' },
               { id: 'acceptCredential', display: 'Accept Credential', group: 'Credentials' },
               { id: 'deleteCredential', display: 'Delete Credential', group: 'Credentials' },

               // Delegate Permission
               { id: 'delegateCreate', display: 'Set Delegate Permissions', group: 'Delegate Permission' },
               { id: 'delegateClear', display: 'Clear Delegate Permissions', group: 'Delegate Permission' },

               // DID
               { id: 'setDid', display: 'Set DID', group: 'DID' },
               { id: 'deleteDid', display: 'Delete DID', group: 'DID' },

               // Permissioned Domain
               { id: 'setPermissionedDomain', display: 'Set Permissioned Domain', group: 'Permissioned Domain' },
               { id: 'deletePermissionedDomain', display: 'Delete Permissioned Domain', group: 'Permissioned Domain' },

               // Tickets
               { id: 'createTicket', display: 'Create Tickets', group: 'Tickets' },
               { id: 'deleteTicket', display: 'Delete Ticket', group: 'Tickets' },

               // Sponsorship
               { id: 'sponsorshipSet', display: 'Sponsorship Set', group: 'Sponsorship' },
               { id: 'sponsorshipTransfer', display: 'Sponsorship Transfer', group: 'Sponsorship' },
               { id: 'sponsorshipDelete', display: 'Delete Sponsorship', group: 'Sponsorship' },

               // MPT
               { id: 'createMPT', display: 'MPT Create', group: 'MPT' },
               { id: 'authorizeMPT', display: 'Authorize MPT', group: 'MPT' },
               { id: 'unauthorizeMPT', display: 'Unauthorize MPT', group: 'MPT' },
               { id: 'sendMPT', display: 'Send MPT', group: 'MPT' },
               { id: 'lockMPT', display: 'Lock MPT', group: 'MPT' },
               { id: 'unlockMPT', display: 'Unlock MPT', group: 'MPT' },
               { id: 'destroyMPT', display: 'Destroy MPT', group: 'MPT' },
          ].map(item => ({
               id: item.id,
               display: item.display,
               group: item.group,
               // secondary: item.group,
               secondary: undefined,
               isCurrentAccount: false,
               isCurrentCode: false,
               isCurrentToken: item.id === current,
               showSecondaryInInput: true,
          }));
     });

     supportsTransactionTemplate(transactionId: string): boolean {
          return Object.prototype.hasOwnProperty.call(this.builders, transactionId);
     }

     supportsBatchTransactionTemplate(transactionId: string): boolean {
          return transactionId !== 'deleteTicket' && this.supportsTransactionTemplate(transactionId);
     }

     readonly getTransactionJsonButtonLabel = computed(() => {
          const step = this.txUiService.currentStep();
          if (step === 'idle' || !this.signTransationStoreService.buttonLoading().getJson) return 'Get Transaction JSON';
          if (step === 'waiting_validation') return 'Get Transaction JSON';
          return this.txUiService.stepMessage();
     });

     readonly signTransactionButtonLabel = computed(() => {
          const step = this.txUiService.currentStep();
          if (step === 'idle' || !this.signTransationStoreService.buttonLoading().signed) return 'Signed Transaction';
          if (step === 'waiting_validation') return 'Signed Transaction';
          return this.txUiService.stepMessage();
     });

     readonly submitTransactionButtonLabel = computed(() => {
          const step = this.txUiService.currentStep();
          if (step === 'idle' || !this.signTransationStoreService.buttonLoading().submit) return 'Submit Transaction';
          if (step === 'waiting_validation') return 'Submit Transaction';
          return this.txUiService.stepMessage();
     });

     readonly signMultiSignButtonLabel = computed(() => {
          const step = this.txUiService.currentStep();
          if (step === 'idle' || !this.signTransationStoreService.buttonLoading().multiSign) return 'Sign for Multi-Sign';
          if (step === 'waiting_validation') return 'Sign for Multi-Sign';
          return this.txUiService.stepMessage();
     });

     readonly signWithRegularKeyButtonLabel = computed(() => {
          const step = this.txUiService.currentStep();
          if (step === 'idle' || !this.signTransationStoreService.buttonLoading().regularKeySign) return 'Sign with Regular Key';
          if (step === 'waiting_validation') return 'Sign with Regular Key';
          return this.txUiService.stepMessage();
     });

     // In SignTransactionUtilService
     onTxJsonChange(value: string) {
          this.signTransationStoreService.setField('txJson', value);

          if (!value.trim()) {
               this.signTransationStoreService.setField('jsonEditorError', '');
               return;
          }

          try {
               JSON.parse(value);
               this.signTransationStoreService.setField('jsonEditorError', '');
          } catch (error: any) {
               console.error(`Error onTxJsonChange JSON: ${error.message}`);
               this.signTransationStoreService.setField('jsonEditorError', error.message || 'Invalid JSON');
          }
     }

     getBlobLength(): number {
          return this.signTransationStoreService.outputField()?.length || 0;
     }

     // Get formatted blob size (KB/MB)
     getBlobSize(): string {
          const length = this.getBlobLength();
          if (length === 0) return '0 B';

          const bytes = length; // Assuming UTF-16 characters, adjust if needed
          if (bytes < 1024) return `${bytes} Bytes`;
          if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
          return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
     }

     // Download signed blob as .txt or .bin file
     downloadSignedBlob() {
          const blobContent = this.signTransationStoreService.outputField();
          if (!blobContent) return;

          // Detect if it looks like a hex blob (only 0-9a-fA-F)
          const isHexBlob = /^[0-9a-fA-F]+$/.test(blobContent.trim());
          const fileExtension = isHexBlob ? 'hex' : 'txt';

          const blob = new Blob([blobContent], { type: 'text/plain' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `signed-transaction-${Date.now()}.${fileExtension}`;
          a.click();
          URL.revokeObjectURL(url);
     }

     setTxJson(json: string) {
          this.signTransationStoreService.setField('txJson', json);
     }

     setSigned(blob: string) {
          this.signTransationStoreService.setField('outputField', blob);
     }

     async buildTransactionText(options: SignTransactionOptions): Promise<string> {
          const { client, wallet, accountInfo, currentLedger, fee, selectedTransaction } = options;

          if (!selectedTransaction || !this.builders[selectedTransaction]) {
               throw new Error(`Unsupported transaction type: ${selectedTransaction}`);
          }

          const tx = this.builders[selectedTransaction]({
               wallet,
               accountInfo,
               currentLedger,
               fee,
               selectedTransaction,
          });

          await this.applyTicket(tx, client, wallet, options.isTicketEnabled, options.ticketSequence);

          return JSON.stringify(tx, null, 2);
     }

     private readonly builders: Record<string, TxBuilder> = {
          sendXrp: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'Payment',
               Account: wallet.classicAddress,
               Destination: 'rKCvwruCxFM3sdqRAWKFiWR5WctQP182jr',
               Amount: xrpl.xrpToDrops('0.000001'),
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          setTrustline: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'TrustSet',
               Account: wallet.classicAddress,
               LimitAmount: { currency: 'CTZ', issuer: 'rBRQ1Dt3wg9b4D1vsqL2DP4VgLgXaK2vHV', value: '10000000000' },
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          removeTrustline: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'TrustSet',
               Account: wallet.classicAddress,
               LimitAmount: { currency: 'CTZ', issuer: 'rBRQ1Dt3wg9b4D1vsqL2DP4VgLgXaK2vHV', value: '0' },
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          issueCurrency: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'Payment',
               Account: wallet.classicAddress,
               Destination: 'rHp1RqKdRSG5cJY5ikZadRA91yE35wTJFf',
               Amount: {
                    currency: 'USD',
                    issuer: 'rBRQ1Dt3wg9b4D1vsqL2DP4VgLgXaK2vHV',
                    value: '10',
               },
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          clawback: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'Clawback',
               Account: wallet.classicAddress,
               Amount: {
                    currency: 'CTZ',
                    issuer: 'rLBknJdCzFGV15Vyyewd3U8jQmDR3abRJ4',
                    value: '1',
               },
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          accountFlagSet: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'AccountSet',
               Account: wallet.classicAddress,
               SetFlag: '0',
               Fee: fee,
               Flags: 0,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          accountFlagClear: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'AccountSet',
               Account: wallet.classicAddress,
               ClearFlag: '0',
               Fee: fee,
               Flags: 0,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          createTimeEscrow: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'EscrowCreate',
               Account: wallet.classicAddress,
               Destination: 'rB59o63jhXxHU9RHDMUq2bypc8pW4m5f6s',
               Amount: '0',
               Fee: fee,
               FinishAfter: 815102293,
               CancelAfter: 815102343,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          finishTimeEscrow: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'EscrowFinish',
               Account: wallet.classicAddress,
               Owner: 'rB59o63jhXxHU9RHDMUq2bypc8pW4m5f6s',
               Fee: fee,
               OfferSequence: '0',
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          createTimeEscrowToken: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'EscrowCreate',
               Account: wallet.classicAddress,
               Destination: 'rB59o63jhXxHU9RHDMUq2bypc8pW4m5f6s',
               Amount: {
                    currency: 'CTZ',
                    issuer: 'rLBknJdCzFGV15Vyyewd3U8jQmDR3abRJ4',
                    value: '100',
               },
               Fee: fee,
               FinishAfter: 815102293,
               CancelAfter: 815102343,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          finishTimeEscrowToken: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'EscrowFinish',
               Account: wallet.classicAddress,
               Owner: 'rB59o63jhXxHU9RHDMUq2bypc8pW4m5f6s',
               Fee: fee,
               OfferSequence: '0',
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          cancelEscrow: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'EscrowCancel',
               Account: wallet.classicAddress,
               Owner: 'rB59o63jhXxHU9RHDMUq2bypc8pW4m5f6s',
               Fee: fee,
               OfferSequence: '0',
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          createConditionEscrow: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'EscrowCreate',
               Account: wallet.classicAddress,
               Destination: 'rB59o63jhXxHU9RHDMUq2bypc8pW4m5f6s',
               Amount: '0',
               Fee: '10',
               Condition: 'A0258020B5C9EDAD034B32EE218F7F31ABC1CD42778D0919D5EBC5AF65F460650764E73F810120',
               CancelAfter: '815102343',
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          finishConditionEscrow: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'EscrowFinish',
               Account: wallet.classicAddress,
               Owner: 'rB59o63jhXxHU9RHDMUq2bypc8pW4m5f6s',
               Fee: '40',
               Condition: 'A0258020B5C9EDAD034B32EE218F7F31ABC1CD42778D0919D5EBC5AF65F460650764E73F810120',
               Fulfillment: 'A0228020A21657FA950220324BC9060B548BFCBE63ADF26AA5716BDB5AC00116CA7CA097',
               OfferSequence: '0',
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          createConditionEscrowToken: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'EscrowCreate',
               Account: wallet.classicAddress,
               Destination: 'rB59o63jhXxHU9RHDMUq2bypc8pW4m5f6s',
               Amount: {
                    currency: 'CTZ',
                    issuer: 'rLBknJdCzFGV15Vyyewd3U8jQmDR3abRJ4',
                    value: '100',
               },
               Fee: fee,
               Condition: 'A0258020B5C9EDAD034B32EE218F7F31ABC1CD42778D0919D5EBC5AF65F460650764E73F810120',
               CancelAfter: '815102343',
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          finishConditionEscrowToken: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'EscrowFinish',
               Account: wallet.classicAddress,
               Owner: 'rB59o63jhXxHU9RHDMUq2bypc8pW4m5f6s',
               Fee: '40',
               Condition: 'A0258020B5C9EDAD034B32EE218F7F31ABC1CD42778D0919D5EBC5AF65F460650764E73F810120',
               Fulfillment: 'A0228020A21657FA950220324BC9060B548BFCBE63ADF26AA5716BDB5AC00116CA7CA097',
               OfferSequence: '0',
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          createCheck: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'CheckCreate',
               Account: wallet.classicAddress,
               Destination: 'rB59o63jhXxHU9RHDMUq2bypc8pW4m5f6s',
               SendMax: '0',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          createCheckToken: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'CheckCreate',
               Account: wallet.classicAddress,
               Destination: 'rB59o63jhXxHU9RHDMUq2bypc8pW4m5f6s',
               SendMax: {
                    currency: 'CTZ',
                    issuer: 'rLBknJdCzFGV15Vyyewd3U8jQmDR3abRJ4',
                    value: '1',
               },
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          cashCheck: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'CheckCash',
               Account: wallet.classicAddress,
               CheckID: 'CheckID',
               Amount: '0',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          cashCheckToken: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'CheckCash',
               Account: wallet.classicAddress,
               CheckID: 'CheckID',
               Amount: {
                    currency: 'CTZ',
                    issuer: 'rLBknJdCzFGV15Vyyewd3U8jQmDR3abRJ4',
                    value: '50',
               },
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          cancelCheck: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'CheckCancel',
               Account: wallet.classicAddress,
               CheckID: '0',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          createPaymentChannel: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'PaymentChannelCreate',
               Account: wallet.classicAddress,
               Destination: 'r...',
               Amount: '1000000',
               SettleDelay: 86400,
               PublicKey: wallet.publicKey,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          fundPaymentChannel: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'PaymentChannelFund',
               Account: wallet.classicAddress,
               Channel: 'CHANNEL_ID',
               Amount: '1000000',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          claimPaymentChannel: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'PaymentChannelClaim',
               Account: wallet.classicAddress,
               Channel: 'CHANNEL_ID',
               Balance: '1000000',
               Signature: 'SIGNATURE',
               PublicKey: wallet.publicKey,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          closePaymentChannel: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'PaymentChannelClaim',
               Account: wallet.classicAddress,
               Channel: 'CHANNEL_ID',
               Flags: xrpl.PaymentChannelClaimFlags.tfClose,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          createNft: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'NFTokenMint',
               Account: wallet.classicAddress,
               NFTokenTaxon: 0,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          burnNft: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'NFTokenBurn',
               Account: wallet.classicAddress,
               NFTokenID: 'NF_TOKEN_ID',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          updateNFTMetadata: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'NFTokenModify',
               Account: wallet.classicAddress,
               NFTokenID: 'NF_TOKEN_ID',
               URI: '68747470733A2F2F6578616D706C652E636F6D2F6D657461646174612E6A736F6E',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          buyNft: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'NFTokenAcceptOffer',
               Account: wallet.classicAddress,
               NFTokenSellOffer: 'NFT_OFFER_ID',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          sellNft: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'NFTokenCreateOffer',
               Account: wallet.classicAddress,
               NFTokenID: 'NF_TOKEN_ID',
               Amount: '1000000',
               Flags: xrpl.NFTokenCreateOfferFlags.tfSellNFToken,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          buyNftOffer: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'NFTokenCreateOffer',
               Account: wallet.classicAddress,
               NFTokenID: 'NF_TOKEN_ID',
               Amount: '1000000',
               Flags: 0,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          sellNftOffer: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'NFTokenCreateOffer',
               Account: wallet.classicAddress,
               NFTokenID: 'NF_TOKEN_ID',
               Amount: '1000000',
               Flags: xrpl.NFTokenCreateOfferFlags.tfSellNFToken,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          cancelNftOffer: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'NFTokenCancelOffer',
               Account: wallet.classicAddress,
               NFTokenOffers: ['NFT_OFFER_ID'],
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          createCredential: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'CredentialCreate',
               Account: wallet.classicAddress,
               Subject: 'r...',
               CredentialType: '4558414D504C45',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          acceptCredential: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'CredentialAccept',
               Account: wallet.classicAddress,
               Issuer: 'r...',
               CredentialType: '4558414D504C45',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          deleteCredential: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'CredentialDelete',
               Account: wallet.classicAddress,
               Subject: 'r...',
               CredentialType: '4558414D504C45',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          delegateCreate: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'DelegateSet',
               Account: wallet.classicAddress,
               Authorize: 'r...',
               Permissions: [{ Permission: { PermissionValue: 'Payment' } }],
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          delegateClear: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'DelegateSet',
               Account: wallet.classicAddress,
               Authorize: 'r...',
               Permissions: [],
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          setDid: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'DIDSet',
               Account: wallet.classicAddress,
               DIDDocument: '7B7D',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          deleteDid: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'DIDDelete',
               Account: wallet.classicAddress,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          setPermissionedDomain: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'PermissionedDomainSet',
               Account: wallet.classicAddress,
               AcceptedCredentials: [{ Credential: { Issuer: 'r...', CredentialType: '4558414D504C45' } }],
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          deletePermissionedDomain: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'PermissionedDomainDelete',
               Account: wallet.classicAddress,
               DomainID: 'DOMAIN_ID',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          createTicket: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'TicketCreate',
               Account: wallet.classicAddress,
               TicketCount: 2,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          deleteTicket: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'AccountSet',
               Account: wallet.classicAddress,
               TicketSequence: 1,
               Sequence: 0,
               Fee: fee,
               LastLedgerSequence: currentLedger,
          }),

          createMPT: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'MPTokenIssuanceCreate',
               Account: wallet.classicAddress,
               MaximumAmount: '100',
               Fee: fee,
               Flags: '0',
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          authorizeMPT: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'MPTokenAuthorize',
               Account: wallet.classicAddress,
               MPTokenIssuanceID: '0',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          unauthorizeMPT: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'MPTokenAuthorize',
               Account: wallet.classicAddress,
               MPTokenIssuanceID: '0',
               Flags: xrpl.MPTokenAuthorizeFlags.tfMPTUnauthorize,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          sendMPT: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'Payment',
               Account: wallet.classicAddress,
               Amount: {
                    mpt_issuance_id: '',
                    value: '0',
               },
               Destination: '',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          lockMPT: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'MPTokenIssuanceSet',
               Account: wallet.classicAddress,
               MPTokenIssuanceID: '0',
               Flags: xrpl.MPTokenIssuanceSetFlags.tfMPTLock,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          unlockMPT: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'MPTokenIssuanceSet',
               Account: wallet.classicAddress,
               MPTokenIssuanceID: '0',
               Flags: xrpl.MPTokenIssuanceSetFlags.tfMPTUnlock,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          destroyMPT: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'MPTokenIssuanceDestroy',
               Account: wallet.classicAddress,
               MPTokenIssuanceID: '0',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          sponsorshipSet: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'SponsorshipSet',
               Account: wallet.classicAddress,
               Sponsee: 'r...',
               FeeAmountDelta: '1000000',
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          sponsorshipTransfer: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'SponsorshipTransfer',
               Account: wallet.classicAddress,
               Flags: xrpl.SponsorshipTransferFlags.tfSponsorshipEnd,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),

          sponsorshipDelete: ({ wallet, accountInfo, currentLedger, fee }) => ({
               TransactionType: 'SponsorshipSet',
               Account: wallet.classicAddress,
               Sponsee: 'r...',
               Flags: xrpl.SponsorshipSetFlags.tfDeleteObject,
               Fee: fee,
               LastLedgerSequence: currentLedger,
               Sequence: accountInfo.result.account_data.Sequence,
          }),
     };

     private async applyTicket(tx: any, client: xrpl.Client, wallet: xrpl.Wallet, isTicketEnabled?: boolean, ticketSequence?: string): Promise<void> {
          if (!isTicketEnabled || !ticketSequence) return;

          const exists = await this.xrplService.checkTicketExists(client, wallet.classicAddress, Number(ticketSequence));
          if (!exists) throw new Error(`Ticket ${ticketSequence} not found`);
          this.utilsService.setTicketSequence(tx, ticketSequence, true);
     }

     // private applyMemo(tx: any): void {
     //      if (this.txUiService.isMemoEnabled()) {
     //           const memo = this.txUiService.memoField();
     //           if (this.txUiService.isMemoEnabled() && memo) this.utilsService.setMemoField(tx, memo);
     //      } else {
     //           return;
     //      }
     // }
}

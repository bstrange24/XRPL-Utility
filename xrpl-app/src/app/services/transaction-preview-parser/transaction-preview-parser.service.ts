import { inject, Injectable } from '@angular/core';
import { WalletManagerService } from '../wallets/manager/wallet-manager.service';

export interface KeyDetail {
     label: string;
     value?: string | number;
     icon?: string;
     highlight?: boolean;
     type?: 'text' | 'credential-list' | 'memo-list' | 'signer-list';
     credentials?: Array<{
          type: string;
          issuer: string;
     }>;
     memos?: Array<{
          data: string;
          type?: string;
          format?: string;
     }>;
     signers?: Array<{
          account: string;
          signingPubKey: string;
          signature?: string;
     }>;
}

export interface ParsedTransactionPreview {
     transactionType: string;
     summary: {
          title: string;
          description: string;
          warning?: string;
          estimatedFee?: string;
     };
     keyDetails: KeyDetail[];
     requiredFields?: Array<{
          label: string;
          value: string | number;
          isValid: boolean;
          message?: string;
     }>;
     warnings?: string[];
     estimatedImpact: {
          networkFee: string;
          xrpTransferredOrCommitted?: string;
          totalXrpOutflow?: string;
          sequence: number;
          lastLedger?: number;
          ticketSequence?: number;
     };
     rawData?: any;
}

@Injectable({ providedIn: 'root' })
export class TransactionPreviewParserService {
     private readonly walletManagerService = inject(WalletManagerService);

     getDisplayAddress(address: any): string {
          const resolvedAddress = typeof address === 'string' ? address : typeof address?.issuer === 'string' ? address.issuer : typeof address?.address === 'string' ? address.address : '';
          if (!resolvedAddress) return '';

          const normalizedAddress = resolvedAddress.toLowerCase();
          const selectedWallet = this.walletManagerService.getSelectedWallet();
          const wallets = this.walletManagerService.wallets();
          const matchingWallet = wallets.find(wallet => (wallet.classicAddress || wallet.address)?.toLowerCase() === normalizedAddress) ?? (selectedWallet && (selectedWallet.classicAddress || selectedWallet.address)?.toLowerCase() === normalizedAddress ? selectedWallet : null);

          return matchingWallet?.name?.trim() || shortenAddress(resolvedAddress);
     }

     parse(tx: any, accountInfo?: any): ParsedTransactionPreview {
          const transactionType = tx.TransactionType;
          const formatter = this.getPreviewFormatter(transactionType);

          const summary = formatter.getSummary(tx, accountInfo);
          let keyDetails = formatter.getKeyDetails(tx, accountInfo);
          const requiredFields = formatter.getRequiredFields(tx);
          const warnings = formatter.getWarnings(tx, accountInfo);

          // Add memos and signers
          keyDetails = this.addMemosToKeyDetails(keyDetails, tx);
          keyDetails = this.addSignersToKeyDetails(keyDetails, tx);
          keyDetails = this.addCredentialIdsToKeyDetails(keyDetails, tx);
          keyDetails = keyDetails.map(detail => (detail.label.toLowerCase() === 'fee' && tx.Fee != null ? { ...detail, value: formatDrops(tx.Fee) } : detail));

          // Separate the network fee from native XRP transferred or committed.
          const fee = Number.parseInt(tx.Fee || '12');
          const nativeAmount = getNativeXrpAmount(transactionType, tx);

          return {
               transactionType: transactionType || 'Unknown',
               summary: {
                    title: summary.title || 'Transaction',
                    description: summary.description || 'Review transaction details',
                    estimatedFee: formatDrops(tx.Fee ?? fee),
               },
               keyDetails: keyDetails || [],
               requiredFields: requiredFields || [],
               warnings: warnings || [],
               estimatedImpact: {
                    networkFee: formatXRPAmount(fee),
                    xrpTransferredOrCommitted: nativeAmount > 0 ? formatXRPAmount(nativeAmount) : undefined,
                    totalXrpOutflow: nativeAmount > 0 ? formatXRPAmount(fee + nativeAmount) : undefined,
                    sequence: tx.Sequence || 0,
                    lastLedger: tx.LastLedgerSequence,
                    ticketSequence: tx.TicketSequence || 0,
               },
               rawData: tx,
          };
     }

     private getPreviewFormatter(transactionType: string): TransactionPreviewFormatter {
          const displayAddress = (address: any) => this.getDisplayAddress(address);
          const formatters: Record<string, TransactionPreviewFormatter> = {
               Payment: new PaymentPreviewFormatter(displayAddress),
               OfferCreate: new OfferCreatePreviewFormatter(displayAddress),
               OfferCancel: new OfferCancelPreviewFormatter(displayAddress),
               AccountSet: new AccountSetPreviewFormatter(displayAddress),
               TrustSet: new TrustSetPreviewFormatter(displayAddress),
               EscrowCreate: new EscrowCreatePreviewFormatter(displayAddress),
               EscrowFinish: new EscrowFinishPreviewFormatter(displayAddress),
               EscrowCancel: new EscrowCancelPreviewFormatter(displayAddress),
               PaymentChannelCreate: new PaymentChannelCreatePreviewFormatter(displayAddress),
               PaymentChannelClaim: new PaymentChannelClaimPreviewFormatter(displayAddress),
               PaymentChannelFund: new PaymentChannelFundPreviewFormatter(displayAddress),
               SignerListSet: new SignerListSetPreviewFormatter(displayAddress),
               NFTokenMint: new NFTokenMintPreviewFormatter(displayAddress),
               NFTokenBurn: new NFTokenBurnPreviewFormatter(displayAddress),
               NFTokenCreateOffer: new NFTokenCreateOfferPreviewFormatter(displayAddress),
               NFTokenAcceptOffer: new NFTokenAcceptOfferPreviewFormatter(displayAddress),
               NFTokenCancelOffer: new NFTokenCancelOfferPreviewFormatter(displayAddress),
               PermissionedDomainCreate: new PermissionedDomainCreatePreviewFormatter(displayAddress),
               PermissionedDomainSet: new PermissionedDomainSetPreviewFormatter(displayAddress),
               PermissionedDomainDelete: new PermissionedDomainDeletePreviewFormatter(displayAddress),
               DIDSet: new DidSetPreviewFormatter(displayAddress),
               DIDDelete: new DidDeletePreviewFormatter(displayAddress),
          };

          return formatters[transactionType] || new KnownTransactionPreviewFormatter(transactionType, displayAddress);
     }

     private addMemosToKeyDetails(keyDetails: KeyDetail[], tx: any): KeyDetail[] {
          if (tx.Memos && tx.Memos.length > 0 && !keyDetails.some(detail => detail.type === 'memo-list')) {
               return [
                    ...keyDetails,
                    {
                         label: 'Memos',
                         type: 'memo-list',
                         icon: '📝',
                         memos: tx.Memos.map((m: any) => ({
                              data: m.Memo?.MemoData ? Buffer.from(m.Memo.MemoData, 'hex').toString('utf8') : '',
                              type: m.Memo?.MemoType ? Buffer.from(m.Memo.MemoType, 'hex').toString('utf8') : undefined,
                              format: m.Memo?.MemoFormat ? Buffer.from(m.Memo.MemoFormat, 'hex').toString('utf8') : undefined,
                         })),
                    },
               ];
          }
          return keyDetails;
     }

     private addSignersToKeyDetails(keyDetails: KeyDetail[], tx: any): KeyDetail[] {
          if (tx.Signers && tx.Signers.length > 0 && !keyDetails.some(detail => detail.type === 'signer-list')) {
               return [
                    ...keyDetails,
                    {
                         label: 'Signers',
                         type: 'signer-list',
                         icon: '✍️',
                         signers: tx.Signers.map((s: any) => ({
                              account: s.Signer?.Account ? this.getDisplayAddress(s.Signer.Account) : 'Unknown',
                              signingPubKey: s.Signer?.SigningPubKey ? shortenAddress(s.Signer.SigningPubKey) : 'Unknown',
                              signature: s.Signer?.TxnSignature ? shortenAddress(s.Signer.TxnSignature) : undefined,
                         })),
                    },
               ];
          }
          return keyDetails;
     }

     private addCredentialIdsToKeyDetails(keyDetails: KeyDetail[], tx: any): KeyDetail[] {
          const supportedTypes = new Set(['Payment', 'AccountDelete', 'PaymentChannelClaim']);

          if (!supportedTypes.has(tx.TransactionType)) {
               return keyDetails;
          }

          const credentialIds = tx.CredentialIDs;

          if (!Array.isArray(credentialIds) || credentialIds.length === 0) {
               return keyDetails;
          }

          return [
               ...keyDetails.filter(detail => detail.label !== 'Credential IDs'),
               {
                    label: 'Credential IDs',
                    value: credentialIds.join('\n'),
               },
          ];
     }
}

// Base interface
interface TransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any): ParsedTransactionPreview['summary'];
     // getKeyDetails(tx: any, accountInfo?: any): Array<{ label: string; value: string | number; icon: string; highlight?: boolean }>;
     getKeyDetails(tx: any, meta: any): KeyDetail[];
     getRequiredFields(tx: any): Array<{ label: string; value: string | number; isValid: boolean; message?: string }>;
     getWarnings(tx: any, accountInfo?: any): string[];
}

type DisplayAddressResolver = (address: any) => string;

abstract class BaseTransactionPreviewFormatter implements TransactionPreviewFormatter {
     constructor(protected readonly resolveDisplayAddress: DisplayAddressResolver = address => (typeof address === 'string' ? address : '')) {}

     protected getDisplayAddress(address: any): string {
          return this.resolveDisplayAddress(address);
     }

     abstract getSummary(tx: any, accountInfo?: any): ParsedTransactionPreview['summary'];
     abstract getKeyDetails(tx: any, accountInfo?: any): KeyDetail[];
     abstract getRequiredFields(tx: any): Array<{ label: string; value: string | number; isValid: boolean; message?: string }>;
     abstract getWarnings(tx: any, accountInfo?: any): string[];
}

// 1. Payment Preview Formatter
class PaymentPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          const amount = formatCurrencyAmountPreview(tx.Amount ?? tx.DeliverMax);
          const isSelfPayment = tx.Account === tx.Destination;

          return {
               title: 'Payment Transaction',
               description: isSelfPayment ? `You're sending ${amount} to yourself` : `You're sending ${amount} to ${this.getDisplayAddress(tx.Destination)}`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          return [
               { label: 'Amount', value: formatCurrencyAmountPreview(tx.Amount ?? tx.DeliverMax), icon: '💰', highlight: true },
               { label: 'Sender', value: this.getDisplayAddress(tx.Account), icon: '📤' },
               { label: 'Receiver', value: this.getDisplayAddress(tx.Destination), icon: '📥' },
               { label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' },
               ...(tx.DestinationTag
                    ? [
                           {
                                label: 'Destination Tag',
                                value: tx.DestinationTag,
                                icon: '🏷️',
                           },
                      ]
                    : []),
               ...(tx.Sequence
                    ? [
                           {
                                label: 'Account Sequence',
                                value: tx.Sequence,
                                icon: '🔢',
                           },
                      ]
                    : []),
               ...(tx.TicketSequence
                    ? [
                           {
                                label: 'Ticket Sequence',
                                value: tx.TicketSequence,
                                icon: '🎟️',
                           },
                      ]
                    : []),
          ];
     }

     getRequiredFields(tx: any) {
          return [
               {
                    label: 'Destination',
                    value: tx.Destination,
                    isValid: !!tx.Destination && tx.Destination.length === 34,
                    message: tx.Destination ? (tx.Destination.length === 34 ? undefined : 'Invalid XRP address format') : 'Destination address is required',
               },
               {
                    label: 'Amount',
                    value: tx.Amount ?? tx.DeliverMax,
                    isValid: !!(tx.Amount ?? tx.DeliverMax),
                    message: (tx.Amount ?? tx.DeliverMax) ? undefined : 'Amount is required',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          const warnings = [];
          const paymentAmount = tx.Amount ?? tx.DeliverMax;
          const amount = typeof paymentAmount === 'string' ? Number(paymentAmount) : 0;
          const fee = Number.parseInt(tx.Fee || '12');
          const totalCost = amount + fee;

          // Check balance
          if (accountInfo?.Balance) {
               const balance = Number.parseInt(accountInfo.Balance);
               if (totalCost > balance) {
                    warnings.push(`Insufficient XRP balance. Required: ${formatXRPAmount(totalCost)}, Available: ${formatXRPAmount(balance)}`);
               } else if (totalCost > balance * 0.9) {
                    warnings.push(`This transaction will use ${((totalCost / balance) * 100).toFixed(1)}% of your XRP balance`);
               }
          }

          // Check for high fee
          if (fee > 5000) {
               warnings.push(`High transaction fee: ${formatDrops(fee)} (${(fee / 12).toFixed(1)}x normal fee)`);
          }

          // Check for missing destination tag
          if (tx.DestinationTag === undefined && tx.Destination) {
               warnings.push(`No destination tag specified. Some exchanges require a destination tag.`);
          }

          return warnings;
     }
}

// 2. OfferCreate Preview Formatter
class OfferCreatePreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          const takerGets = formatCurrencyAmountPreview(tx.TakerGets);
          const takerPays = formatCurrencyAmountPreview(tx.TakerPays);
          const isSell = hasFlag(tx.Flags, 524288, 'tfSell');

          return {
               title: isSell ? 'Sell Order' : 'Buy Order',
               description: `${isSell ? 'Selling' : 'Buying'} ${takerGets} for ${takerPays}`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          const takerGets = formatCurrencyAmountPreview(tx.TakerGets);
          const takerPays = formatCurrencyAmountPreview(tx.TakerPays);
          const rate = this.calculateRate(tx);
          const isPassive = hasFlag(tx.Flags, 65536, 'tfPassive');
          const isImmediateOrCancel = hasFlag(tx.Flags, 131072, 'tfImmediateOrCancel');
          const isFillOrKill = hasFlag(tx.Flags, 262144, 'tfFillOrKill');
          const isHybrid = hasFlag(tx.Flags, 1048576, 'tfHybrid');
          const orderType = isFillOrKill ? 'Fill or Kill' : isImmediateOrCancel ? 'Immediate or Cancel' : isPassive ? 'Passive' : isHybrid ? 'Hybrid' : 'Standard';

          return [
               { label: 'You Get', value: takerGets, icon: '💰', highlight: true },
               { label: 'You Pay', value: takerPays, icon: '💳', highlight: true },
               { label: 'Exchange Rate', value: rate, icon: '📊' },
               { label: 'Order Type', value: orderType, icon: '🏷️' },
               { label: 'Expiration', value: tx.Expiration ? formatDatePreview(tx.Expiration) : 'Never', icon: '⏰' },
               { label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' },
          ];
     }

     getRequiredFields(tx: any) {
          return [
               {
                    label: 'Taker Gets',
                    value: tx.TakerGets,
                    isValid: !!tx.TakerGets,
                    message: tx.TakerGets ? undefined : 'Required: What you receive',
               },
               {
                    label: 'Taker Pays',
                    value: tx.TakerPays,
                    isValid: !!tx.TakerPays,
                    message: tx.TakerPays ? undefined : 'Required: What you pay',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          const warnings = [];
          const fee = Number.parseInt(tx.Fee || '12');

          // Check if selling XRP and balance is sufficient
          if (typeof tx.TakerPays === 'string' && tx.TakerPays !== '0') {
               const amount = Number.parseInt(tx.TakerPays);
               if (accountInfo?.Balance) {
                    const balance = Number.parseInt(accountInfo.Balance);
                    const totalCost = amount + fee;
                    if (totalCost > balance) {
                         warnings.push(`Insufficient XRP balance. Required: ${formatXRPAmount(totalCost)}`);
                    }
               }
          }

          // Check for high fee
          if (fee > 5000) {
               warnings.push(`High transaction fee: ${formatDrops(fee)}`);
          }

          return warnings;
     }

     private calculateRate(tx: any): string {
          try {
               let gets = 0,
                    pays = 0;

               gets = getAmountInDisplayUnits(tx.TakerGets);
               pays = getAmountInDisplayUnits(tx.TakerPays);

               if (gets === 0) return 'N/A';
               const rate = pays / gets;
               return rate.toFixed(6);
          } catch {
               return 'N/A';
          }
     }
}

// 3. OfferCancel Preview Formatter
class OfferCancelPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          return {
               title: 'Cancel Order',
               description: `Cancel order #${tx.OfferSequence}`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          return [
               { label: 'Order ID', value: tx.OfferSequence, icon: '🔢', highlight: true },
               { label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' },
               { label: 'Sequence', value: tx.Sequence, icon: '🔢' },
          ];
     }

     getRequiredFields(tx: any) {
          return [
               {
                    label: 'Offer Sequence',
                    value: tx.OfferSequence,
                    isValid: !!tx.OfferSequence,
                    message: tx.OfferSequence ? undefined : 'Order ID is required',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          return [];
     }
}

// 4. AccountSet Preview Formatter
class AccountSetPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          const changes = this.getChanges(tx);
          return {
               title: 'Update Account Settings',
               description: `You're updating: ${changes.join(', ')}`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          const details = [];

          if (tx.Domain) {
               details.push({ label: 'Domain', value: decodeHexPreview(tx.Domain), icon: '🌐' });
          }
          if (tx.EmailHash) {
               details.push({ label: 'Email Hash', value: tx.EmailHash.substring(0, 20) + '...', icon: '📧' });
          }
          if (tx.TransferRate !== undefined) {
               const rate = tx.TransferRate === 0 ? '0%' : `${((tx.TransferRate - 100000000000) / 10000000).toFixed(2)}%`;
               details.push({ label: 'Transfer Rate', value: rate, icon: '💱' });
          }
          if (tx.TickSize !== undefined) {
               details.push({ label: 'Tick Size', value: tx.TickSize, icon: '📏' });
          }

          details.push({ label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' }, { label: 'Sequence', value: tx.Sequence, icon: '🔢' });

          return details;
     }

     getRequiredFields(tx: any) {
          return [];
     }

     getWarnings(tx: any, accountInfo?: any) {
          const warnings = [];

          // Warn about disabling master key
          if (tx.SetFlag === 4 || tx.ClearFlag === 4) {
               warnings.push(`Disabling master key prevents recovery if you lose your regular key`);
          }

          // Warn about Default Ripple
          if (tx.SetFlag === 8) {
               warnings.push(`Enabling Default Ripple allows balances to ripple through this account`);
          }

          return warnings;
     }

     private getChanges(tx: any): string[] {
          const changes = [];
          if (tx.Domain) changes.push('Domain');
          if (tx.EmailHash) changes.push('Email Hash');
          if (tx.TransferRate !== undefined) changes.push('Transfer Rate');
          if (tx.TickSize !== undefined) changes.push('Tick Size');
          if (tx.SetFlag) changes.push(`Set flag ${tx.SetFlag}`);
          if (tx.ClearFlag) changes.push(`Clear flag ${tx.ClearFlag}`);
          return changes;
     }
}

// 5. TrustSet Preview Formatter
class TrustSetPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          const limit = tx.LimitAmount;
          const isRemove = limit.value === '0';

          return {
               title: isRemove ? 'Remove Trust Line' : 'Add Trust Line',
               description: isRemove ? `Remove trust line for ${hexCurrencyToTicker(limit.currency)}` : `Trust line ${hexCurrencyToTicker(limit.currency)} issued by ${this.getDisplayAddress(limit.issuer)} up to ${limit.value}`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          const limit = tx.LimitAmount;
          return [
               { label: 'Currency', value: limit.currency, icon: '💱', highlight: true },
               { label: 'Issuer', value: this.getDisplayAddress(limit.issuer), icon: '🏦' },
               { label: 'Limit', value: limit.value === '0' ? 'Removing' : limit.value, icon: '📊' },
               { label: 'Quality In', value: tx.QualityIn || 'None', icon: '📈' },
               { label: 'Quality Out', value: tx.QualityOut || 'None', icon: '📉' },
               ...getTrustSetFlagDetails(tx.Flags),
               { label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' },
          ];
     }

     getRequiredFields(tx: any) {
          const limit = tx.LimitAmount;
          return [
               {
                    label: 'Currency',
                    value: limit?.currency,
                    isValid: !!limit?.currency,
                    message: limit?.currency ? undefined : 'Currency is required',
               },
               {
                    label: 'Issuer',
                    value: limit?.issuer,
                    isValid: !!limit?.issuer && limit.issuer.length === 34,
                    message: limit?.issuer ? (limit.issuer.length === 34 ? undefined : 'Invalid issuer address') : 'Issuer address is required',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          const warnings = [];
          const limit = tx.LimitAmount;

          if (limit?.currency && limit.currency.length > 3) {
               warnings.push(`Custom currency code: ${limit.currency}`);
          }

          return warnings;
     }
}

// 6. NFTokenMint Preview Formatter
class NFTokenMintPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          const properties = getNftFlagLabels(tx.Flags).map(label => (label === 'Only XRP' ? 'XRP-only' : label.toLowerCase()));

          return {
               title: 'Mint NFT',
               description: `Create a new NFT${properties.length ? ` (${properties.join(', ')})` : ''}`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          const details = [
               { label: 'Taxon', value: tx.NFTokenTaxon, icon: '🔢', highlight: true },
               { label: 'Transfer Fee', value: tx.TransferFee ? `${tx.TransferFee / 1000}%` : '0%', icon: '💸' },
               { label: 'URI', value: tx.URI ? truncatePreviewValue(decodeHexPreview(tx.URI), 50) : 'None', icon: '🔗' },
          ];
          const flagDetails = getNftFlagLabels(tx.Flags);
          if (flagDetails.length) details.push({ label: 'NFT Flags', value: flagDetails.join(', '), icon: '🚩' });

          if (tx.Issuer && tx.Issuer !== tx.Account) {
               details.push({ label: 'Issuer', value: this.getDisplayAddress(tx.Issuer), icon: '👤' });
          }

          details.push({ label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' });

          return details;
     }

     getRequiredFields(tx: any) {
          const required = [
               {
                    label: 'Taxon',
                    value: tx.NFTokenTaxon,
                    isValid: tx.NFTokenTaxon !== undefined,
                    message: tx.NFTokenTaxon === undefined ? 'Taxon is required' : undefined,
               },
          ];

          if (tx.TransferFee && tx.TransferFee > 0) {
               if (tx.TransferFee > 50000) {
                    required.push({
                         label: 'Transfer Fee',
                         value: tx.TransferFee,
                         isValid: false,
                         message: 'Transfer fee cannot exceed 50% (50000)',
                    });
               }
          }

          return required;
     }

     getWarnings(tx: any, accountInfo?: any) {
          const warnings = [];

          if (tx.TransferFee && tx.TransferFee > 10000) {
               warnings.push(`High transfer fee: ${tx.TransferFee / 1000}% (max is 50%)`);
          }

          if (!tx.URI) {
               warnings.push(`No URI provided. NFT will not have associated metadata.`);
          }

          return warnings;
     }
}

// 7. NFTokenCreateOffer Preview Formatter
class NFTokenCreateOfferPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          const isSellOffer = tx.Flags === 1;
          const amount = formatCurrencyAmountPreview(tx.Amount);

          return {
               title: isSellOffer ? 'Create Sell Offer' : 'Create Buy Offer',
               description: isSellOffer ? `Offer to sell NFT for ${amount}` : `Offer to buy NFT for ${amount}`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          const details = [
               { label: 'NFT ID', value: shortenAddress(tx.NFTokenID), icon: '🖼️', highlight: true },
               { label: 'Amount', value: formatCurrencyAmountPreview(tx.Amount), icon: '💰', highlight: true },
          ];

          if (tx.Destination) {
               details.push({
                    label: 'Destination',
                    value: this.getDisplayAddress(tx.Destination),
                    icon: '🎯',
                    highlight: false,
               });
          }

          if (tx.Expiration) {
               details.push({
                    label: 'Expires',
                    value: formatDatePreview(tx.Expiration),
                    icon: '⏰',
                    highlight: false,
               });
          }

          details.push({
               label: 'Fee',
               value: formatXRPAmount(tx.Fee || '12'),
               icon: '⛽',
               highlight: false,
          });

          return details;
     }

     getRequiredFields(tx: any) {
          return [
               {
                    label: 'NFT ID',
                    value: tx.NFTokenID,
                    isValid: !!tx.NFTokenID,
                    message: tx.NFTokenID ? undefined : 'NFT ID is required',
               },
               {
                    label: 'Amount',
                    value: tx.Amount,
                    isValid: !!tx.Amount,
                    message: tx.Amount ? undefined : 'Amount is required',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          const warnings = [];

          if (tx.Flags === 1 && tx.Owner !== tx.Account) {
               warnings.push(`You're selling an NFT you don't own. Make sure you have authorization.`);
          }

          return warnings;
     }
}

// 8. PermissionedDomainCreate Preview Formatter
class PermissionedDomainCreatePreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          const credentialCount = tx.InitialAcceptedCredentials?.length || 0;
          return {
               title: 'Create Permissioned Domain',
               description: `Create a new domain with ${credentialCount} initial credential${credentialCount === 1 ? '' : 's'}`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, meta: any): KeyDetail[] {
          const details: KeyDetail[] = [
               { label: 'Domain ID', value: shortenAddress(tx.DomainID), icon: '🆔' },
               { label: 'Owner', value: this.getDisplayAddress(tx.Account), icon: '👤' },
          ];

          if (tx.InitialAcceptedCredentials && tx.InitialAcceptedCredentials.length > 0) {
               details.push({
                    label: 'Initial Credentials',
                    type: 'credential-list',
                    credentials: tx.InitialAcceptedCredentials.map((cred: any) => ({
                         type: Buffer.from(cred.Credential.CredentialType, 'hex').toString('utf8') || 'N/A',
                         issuer: this.getDisplayAddress(cred.Credential.Issuer),
                    })),
                    icon: '🔐',
               });
          }

          details.push({ label: 'Account Sequence', value: tx.Sequence, icon: '🔢' }, { label: 'Fee', value: formatXRPAmount(tx.Fee), icon: '⛽' });

          return details;
     }

     getRequiredFields(tx: any) {
          return [];
     }

     getWarnings(tx: any, accountInfo?: any) {
          const warnings = [];

          if (!tx.InitialAcceptedCredentials || tx.InitialAcceptedCredentials.length === 0) {
               warnings.push(`Domain created with no credentials. No one can access it until credentials are added.`);
          }

          return warnings;
     }
}

// 9. PermissionedDomainSet Preview Formatter
class PermissionedDomainSetPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          const additions = tx.AcceptedCredentials?.length || tx.AcceptedCredentialsToAdd?.length || 0;
          const removals = tx.AcceptedCredentialsToRemove?.length || 0;

          let description = '';
          if (additions && removals) {
               description = `Add ${additions} and remove ${removals} credentials`;
          } else if (additions) {
               description = `Add ${additions} credential${additions === 1 ? '' : 's'}`;
          } else if (removals) {
               description = `Remove ${removals} credential${removals === 1 ? '' : 's'}`;
          }

          return {
               title: 'Set Permissioned Domain',
               description: description,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, meta: any): KeyDetail[] {
          const details: KeyDetail[] = [];

          const credentialsToAdd = tx.AcceptedCredentials || tx.AcceptedCredentialsToAdd;
          if (credentialsToAdd?.length > 0) {
               details.push({
                    label: tx.AcceptedCredentialsToAdd ? 'Credentials to Add' : 'Accepted Credentials',
                    type: 'credential-list',
                    credentials: credentialsToAdd.map((cred: any) => ({
                         type: Buffer.from(cred.Credential.CredentialType, 'hex').toString('utf8') || 'N/A',
                         issuer: this.getDisplayAddress(cred.Credential.Issuer),
                    })),
                    icon: '➕',
               });
          }

          if (tx.AcceptedCredentialsToRemove?.length > 0) {
               details.push({
                    label: 'Credentials',
                    type: 'credential-list',
                    credentials: tx.AcceptedCredentialsToRemove.map((cred: any) => ({
                         type: Buffer.from(cred.Credential.CredentialType, 'hex').toString('utf8') || 'N/A',
                         issuer: this.getDisplayAddress(cred.Credential.Issuer),
                    })),
                    icon: '➖',
               });
          }

          if (tx.Sequence != null && tx.Sequence !== 0) {
               details.push({
                    label: 'Account Sequence',
                    value: tx.Sequence,
                    icon: '🔢',
               });
          }

          details.push({
               label: 'Fee',
               value: formatXRPAmount(tx.Fee),
               icon: '⛽',
          });

          return details;
     }

     getRequiredFields(tx: any) {
          return [];
     }

     getWarnings(tx: any, accountInfo?: any) {
          return [];
     }
}

// 10. PermissionedDomainDelete Preview Formatter
class PermissionedDomainDeletePreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          return {
               title: 'Delete Permissioned Domain',
               description: 'Permanently delete this permissioned domain',
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, meta: any): KeyDetail[] {
          // Extract credentials that were removed
          const removedCredentials: string[] = [];
          if (meta?.AffectedNodes) {
               meta.AffectedNodes.forEach((node: any) => {
                    if (node.DeletedNode?.FinalFields?.AcceptedCredentials) {
                         node.DeletedNode.FinalFields.AcceptedCredentials.forEach((cred: any) => {
                              removedCredentials.push(`${cred.Credential.CredentialType} (${cred.Credential.Issuer})`);
                         });
                    }
               });
          }

          const details: KeyDetail[] = [
               { label: 'Domain ID', value: tx.DomainID?.slice(0, 20) + '...', icon: '🆔' },
               { label: 'Fee', value: `${(Number.parseInt(tx.Fee) / 1000000).toFixed(6)} XRP`, icon: '⛽' },
          ];

          if (removedCredentials.length > 0) {
               details.push({
                    label: 'Removed Credentials',
                    value: removedCredentials.join(', '),
                    icon: '🗑️',
               });
          }

          return details;
     }

     getRequiredFields(tx: any) {
          return [];
     }

     getWarnings(tx: any, accountInfo?: any) {
          return [];
     }
}

// 11. DidSetPreviewFormatter Preview Formatter
class DidSetPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          return {
               title: 'Set DID',
               description: 'Successfully set the DID for this account',
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          return [
               { label: 'DID DIDDocument', value: tx.DIDDocument ? prettyJson(Buffer.from(tx.DIDDocument, 'hex').toString('utf8')) : 'N/A', icon: '🆔', highlight: true },
               { label: 'DID Data', value: tx.Data ? prettyJson(Buffer.from(tx.Data, 'hex').toString('utf8')) : 'N/A', icon: '🆔', highlight: true },
               { label: 'DID URI', value: tx.URI ? prettyJson(Buffer.from(tx.URI, 'hex').toString('utf8')) : 'N/A', icon: '🆔', highlight: true },
               { label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' },
          ];
     }

     getRequiredFields(tx: any) {
          return [];
     }

     getWarnings(tx: any, accountInfo?: any) {
          return [];
     }
}

// 12. DidDeletePreviewFormatter Preview Formatter
class DidDeletePreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          return {
               title: 'Delete DID',
               description: 'Successfully deleted this DID',
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any): KeyDetail[] {
          const details: KeyDetail[] = [
               {
                    label: 'Fee',
                    value: formatXRPAmount(tx.Fee || '12'),
                    icon: '⛽',
               },
          ];

          return details;
     }

     getRequiredFields(tx: any) {
          return [];
     }

     getWarnings(tx: any, accountInfo?: any) {
          return [];
     }
}

// Generic Preview Formatter
// Example fix for any formatter that might return undefined
class KnownTransactionPreviewFormatter extends BaseTransactionPreviewFormatter {
     constructor(
          private readonly txType: string,
          resolveDisplayAddress: DisplayAddressResolver
     ) {
          super(resolveDisplayAddress);
     }

     getSummary(tx: any, accountInfo?: any) {
          const description = this.getTransactionDescription(tx);
          return {
               title: humanizeTransactionType(this.txType),
               description,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          const excludeFields = new Set(['Account', 'LastLedgerSequence', 'Memos', 'Sequence', 'Signers', 'SigningPubKey', 'TicketSequence', 'TransactionType', 'TxnSignature', 'hash']);
          const details = Object.entries(tx)
               .filter(([key, value]) => {
                    if (excludeFields.has(key) || value === undefined || value === null || value === '') return false;
                    if (key === 'Flags' && (value === 0 || value === '0' || value === '0x0')) return false;
                    if (Array.isArray(value)) return value.length > 0;
                    return typeof value !== 'object' || Object.keys(value).length > 0;
               })
               .map(([key, value]) => ({
                    label: key,
                    value: this.formatFieldValue(key, value),
                    icon: this.getIconForField(key),
                    highlight: false,
               }));

          // Always return at least some details
          if (details.length === 0) {
               return [
                    {
                         label: 'Transaction Type',
                         value: this.txType,
                         icon: '📄',
                         highlight: false,
                    },
               ];
          }

          return details;
     }

     getRequiredFields(tx: any) {
          return []; // Return empty array, not undefined
     }

     getWarnings(tx: any, accountInfo?: any) {
          const warnings = [];
          const fee = Number.parseInt(tx.Fee || '12');
          if (fee > 5000) {
               warnings.push(`High transaction fee: ${formatDrops(fee)}`);
          }
          return warnings;
     }

     private getTransactionDescription(tx: any): string {
          switch (this.txType) {
               case 'AccountDelete':
                    return tx.Destination ? `Delete this account and send its remaining XRP to ${this.getDisplayAddress(tx.Destination)}` : 'Delete this account';
               case 'CheckCreate':
                    return `Create a check for ${formatCurrencyAmountPreview(tx.SendMax)} payable to ${this.getDisplayAddress(tx.Destination)}`;
               case 'CheckCash':
                    return `Cash check ${this.getDisplayAddress(tx.CheckID)}${tx.Amount ? ` for ${formatCurrencyAmountPreview(tx.Amount)}` : ''}`;
               case 'CheckCancel':
                    return `Cancel check ${this.getDisplayAddress(tx.CheckID)}`;
               case 'CredentialCreate':
                    return `Create a credential for ${this.getDisplayAddress(tx.Subject)}${tx.CredentialType ? ` (${decodeHexPreview(tx.CredentialType)})` : ''}`;
               case 'CredentialAccept':
                    return `Accept ${decodeHexPreview(tx.CredentialType || 'credential')} credential from ${this.getDisplayAddress(tx.Issuer)}`;
               case 'CredentialDelete':
                    return `Delete ${decodeHexPreview(tx.CredentialType || 'credential')} credential${tx.Subject ? ` for ${this.getDisplayAddress(tx.Subject)}` : ''}`;
               case 'DepositPreauth':
                    return tx.Authorize ? `Authorize deposits from ${this.getDisplayAddress(tx.Authorize)}` : `Remove deposit authorization for ${this.getDisplayAddress(tx.Unauthorize)}`;
               case 'SetRegularKey':
                    return tx.RegularKey ? `Set regular key to ${this.getDisplayAddress(tx.RegularKey)}` : 'Remove the regular key';
               case 'TicketCreate':
                    return `Create ${tx.TicketCount || 0} transaction ticket${tx.TicketCount === 1 ? '' : 's'}`;
               case 'AMMCreate':
                    return `Create an automated market maker with ${formatCurrencyAmountPreview(tx.Amount)} and ${formatCurrencyAmountPreview(tx.Amount2)}`;
               case 'AMMDeposit':
                    return 'Deposit liquidity into the automated market maker';
               case 'AMMWithdraw':
                    return 'Withdraw liquidity from the automated market maker';
               case 'AMMVote':
                    return `Vote on AMM trading fee${tx.TradingFee !== undefined ? ` (${tx.TradingFee})` : ''}`;
               case 'AMMBid':
                    return `Bid for the AMM auction slot${tx.BidMin ? ` with minimum ${formatCurrencyAmountPreview(tx.BidMin)}` : ''}`;
               case 'AMMDelete':
                    return 'Delete the automated market maker';
               case 'AMMClawback':
                    return `Claw back ${formatCurrencyAmountPreview(tx.Amount)} from the AMM`;
               case 'Clawback':
                    const holderAddress = tx.Amount?.issuer || tx.Holder;
                    return `Claw back ${formatCurrencyAmountPreview(tx.Amount)} from ${this.getDisplayAddress({ issuer: holderAddress })}`;
               case 'LoanSet':
                    return `Create or update a loan${tx.Counterparty ? ` with ${this.getDisplayAddress(tx.Counterparty)}` : ''}`;
               case 'LoanManage':
                    return `Manage loan ${this.getDisplayAddress(tx.LoanID)}`;
               case 'LoanPay':
                    return `Make a payment on loan ${this.getDisplayAddress(tx.LoanID)}`;
               case 'LoanDelete':
                    return `Delete loan ${this.getDisplayAddress(tx.LoanID)}`;
               case 'LoanBrokerSet':
                    return 'Create or update a loan broker';
               case 'LoanBrokerDelete':
                    return 'Delete the loan broker';
               case 'LoanBrokerCoverDeposit':
                    return `Deposit ${formatCurrencyAmountPreview(tx.Amount)} into loan broker cover`;
               case 'LoanBrokerCoverWithdraw':
                    return `Withdraw ${formatCurrencyAmountPreview(tx.Amount)} from loan broker cover`;
               case 'LoanBrokerCoverClawback':
                    return `Claw back ${formatCurrencyAmountPreview(tx.Amount)} from loan broker cover`;
               case 'VaultCreate':
                    return 'Create a tokenized vault';
               case 'VaultSet':
                    return 'Update vault settings';
               case 'VaultDeposit':
                    return `Deposit ${formatCurrencyAmountPreview(tx.Amount)} into the vault`;
               case 'VaultWithdraw':
                    return `Withdraw ${formatCurrencyAmountPreview(tx.Amount)} from the vault`;
               case 'VaultClawback':
                    return `Claw back ${formatCurrencyAmountPreview(tx.Amount)} from the vault`;
               case 'VaultDelete':
                    return 'Delete the vault';
               case 'MPTokenIssuanceCreate':
                    return 'Create an MPT issuance';
               case 'MPTokenAuthorize':
                    return tx.MPTokenIssuanceID ? `Authorize MPT issuance ${this.getDisplayAddress(tx.MPTokenIssuanceID)}` : 'Authorize an MPT issuance';
               case 'MPTokenIssuanceSet':
                    return 'Update MPT issuance settings';
               case 'MPTokenIssuanceDestroy':
                    return 'Destroy an MPT issuance';
               case 'NFTokenModify':
                    return `Update NFT ${this.getDisplayAddress(tx.NFTokenID)}${tx.URI ? ` URI to ${truncatePreviewValue(decodeHexPreview(tx.URI), 50)}` : ''}`;
               default:
                    return `Prepare to submit ${humanizeTransactionType(this.txType).toLowerCase()}`;
          }
     }

     private formatFieldValue(field: string, value: any): string {
          if (value === undefined || value === null) return '—';
          if (['Date', 'Expiration', 'CancelAfter', 'FinishAfter'].includes(field) && typeof value === 'number') {
               return formatDatePreview(value);
          }
          if (Array.isArray(value)) {
               return `${value.length} ${value.length === 1 ? 'item' : 'items'}`;
          }
          if (typeof value === 'object' && value.currency && value.issuer && value.value !== undefined) {
               return formatCurrencyAmountPreview(value);
          }
          if (typeof value === 'string' && value.length > 30) {
               return value.slice(0, 27) + '...';
          }
          if (typeof value === 'object') {
               return JSON.stringify(value).slice(0, 50);
          }
          return String(value);
     }

     private getIconForField(field: string): string {
          const icons: Record<string, string> = {
               Amount: '💰',
               Destination: '🎯',
               Sequence: '🔢',
               Flags: '🚩',
               LastLedgerSequence: '📒',
               NFTokenID: '🖼️',
               DomainID: '🆔',
          };
          return icons[field] || '📄';
     }
}

// Also add Escrow formatters (simplified versions for preview)
class EscrowCreatePreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          return {
               title: 'Create Escrow',
               description: `Lock ${formatCurrencyAmountPreview(tx.Amount)} in escrow`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          const details = [
               { label: 'Amount', value: formatCurrencyAmountPreview(tx.Amount), icon: '💰', highlight: true },
               { label: 'Destination', value: this.getDisplayAddress(tx.Destination), icon: '🎯' },
          ];

          if (tx.CancelAfter) {
               details.push({ label: 'Cancel After', value: formatDatePreview(tx.CancelAfter), icon: '❌' });
          }
          if (tx.FinishAfter) {
               details.push({ label: 'Release After', value: formatDatePreview(tx.FinishAfter), icon: '✅' });
          }
          if (tx.Condition) {
               details.push({ label: 'Condition', value: shortenAddress(tx.Condition), icon: '🔒' });
          }

          details.push({ label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' });

          return details;
     }

     getRequiredFields(tx: any) {
          const amount = typeof tx.Amount === 'string' ? Number(tx.Amount) : Number(tx.Amount?.value);
          const amountIsValid = Number.isFinite(amount) && amount > 0;
          return [
               {
                    label: 'Amount',
                    value: tx.Amount,
                    isValid: amountIsValid,
                    message: !tx.Amount ? 'Amount is required' : amountIsValid ? undefined : 'Amount must be greater than 0',
               },
               {
                    label: 'Destination',
                    value: tx.Destination,
                    isValid: !!tx.Destination,
                    message: tx.Destination ? undefined : 'Destination is required',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          const warnings = [];
          const amount = typeof tx.Amount === 'string' ? Number(tx.Amount) : 0;

          if (accountInfo?.Balance) {
               const balance = Number.parseInt(accountInfo.Balance);
               if (amount + 100 > balance) {
                    warnings.push(`Insufficient balance for escrow + reserve`);
               }
          }

          if (!tx.FinishAfter && (!tx.Condition || !tx.CancelAfter)) {
               warnings.push(`Escrow requires a release time (Finish After) or a condition with a cancel time.`);
          }

          return warnings;
     }
}

class EscrowFinishPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          return {
               title: 'Finish Escrow',
               description: `Release funds from escrow`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          return [
               { label: 'Owner', value: this.getDisplayAddress(tx.Owner), icon: '👤' },
               { label: 'Offer Sequence', value: tx.OfferSequence, icon: '🔢', highlight: true },
               { label: 'Condition', value: tx.Condition ? shortenAddress(tx.Condition) : 'None', icon: '🔓' },
               { label: 'Fulfillment', value: tx.Fulfillment ? shortenAddress(tx.Fulfillment) : 'None', icon: '✅' },
               { label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' },
          ];
     }

     getRequiredFields(tx: any) {
          return [
               {
                    label: 'Owner',
                    value: tx.Owner,
                    isValid: !!tx.Owner,
                    message: tx.Owner ? undefined : 'Owner address is required',
               },
               {
                    label: 'Offer Sequence',
                    value: tx.OfferSequence,
                    isValid: !!tx.OfferSequence,
                    message: tx.OfferSequence ? undefined : 'Offer sequence is required',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          const warnings = [];

          if (tx.Condition && !tx.Fulfillment) {
               warnings.push(`Condition requires fulfillment to release escrow`);
          }

          return warnings;
     }
}

class EscrowCancelPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          return {
               title: 'Cancel Escrow',
               description: `Cancel escrow and return funds to owner`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          return [
               { label: 'Owner', value: this.getDisplayAddress(tx.Owner), icon: '👤' },
               { label: 'Offer Sequence', value: tx.OfferSequence, icon: '🔢', highlight: true },
               { label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' },
          ];
     }

     getRequiredFields(tx: any) {
          return [
               {
                    label: 'Owner',
                    value: tx.Owner,
                    isValid: !!tx.Owner,
                    message: tx.Owner ? undefined : 'Owner address is required',
               },
               {
                    label: 'Offer Sequence',
                    value: tx.OfferSequence,
                    isValid: !!tx.OfferSequence,
                    message: tx.OfferSequence ? undefined : 'Offer sequence is required',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          return [];
     }
}

// Similar simplified versions for other payment channel formatters...
class PaymentChannelCreatePreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          return {
               title: 'Create Payment Channel',
               description: `Create channel to ${this.getDisplayAddress(tx.Destination)} with ${formatXRPAmount(tx.Amount)}`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          return [
               { label: 'Amount', value: formatXRPAmount(tx.Amount), icon: '💰', highlight: true },
               { label: 'Destination', value: this.getDisplayAddress(tx.Destination), icon: '🎯' },
               { label: 'Settle Delay', value: `${tx.SettleDelay} seconds`, icon: '⏱️' },
               { label: 'Cancel After', value: tx.CancelAfter ? formatDatePreview(tx.CancelAfter) : 'Never', icon: '❌' },
               { label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' },
          ];
     }

     getRequiredFields(tx: any) {
          return [
               {
                    label: 'Amount',
                    value: tx.Amount,
                    isValid: !!tx.Amount,
                    message: tx.Amount ? undefined : 'Amount is required',
               },
               {
                    label: 'Destination',
                    value: tx.Destination,
                    isValid: !!tx.Destination,
                    message: tx.Destination ? undefined : 'Destination is required',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          return [];
     }
}

class PaymentChannelClaimPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          const isClose = hasFlag(tx.Flags, 131072, 'tfClose');
          return {
               title: isClose ? 'Close Payment Channel' : 'Claim from Payment Channel',
               description: isClose ? 'Close the payment channel' : 'Claim funds from payment channel',
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          const details = [{ label: 'Channel ID', value: shortenAddress(tx.Channel), icon: '📡', highlight: true }];

          if (tx.Balance) {
               details.push({
                    label: 'Balance',
                    value: formatXRPAmount(tx.Balance),
                    icon: '💰',
                    highlight: false,
               });
          }
          if (tx.Amount) {
               details.push({
                    label: 'Amount',
                    value: formatXRPAmount(tx.Amount),
                    icon: '💵',
                    highlight: false,
               });
          }

          details.push({
               label: 'Fee',
               value: formatXRPAmount(tx.Fee || '12'),
               icon: '⛽',
               highlight: false,
          });

          return details;
     }

     getRequiredFields(tx: any) {
          return [
               {
                    label: 'Channel ID',
                    value: tx.Channel,
                    isValid: !!tx.Channel,
                    message: tx.Channel ? undefined : 'Channel ID is required',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          return [];
     }
}

class PaymentChannelFundPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          return {
               title: 'Fund Payment Channel',
               description: `Add ${formatXRPAmount(tx.Amount)} to payment channel`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          return [
               { label: 'Channel ID', value: shortenAddress(tx.Channel), icon: '📡', highlight: true },
               { label: 'Amount to Add', value: formatXRPAmount(tx.Amount), icon: '💰', highlight: true },
               { label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' },
          ];
     }

     getRequiredFields(tx: any) {
          return [
               {
                    label: 'Channel ID',
                    value: tx.Channel,
                    isValid: !!tx.Channel,
                    message: tx.Channel ? undefined : 'Channel ID is required',
               },
               {
                    label: 'Amount',
                    value: tx.Amount,
                    isValid: !!tx.Amount,
                    message: tx.Amount ? undefined : 'Amount is required',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          return [];
     }
}

class SignerListSetPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          const signerCount = tx.SignerEntries?.length || 0;
          const isRemoval = signerCount === 0;

          return {
               title: isRemoval ? 'Remove Signer List' : 'Set Up Multi-Signing',
               description: isRemoval ? 'Remove multi-signing configuration' : `Configure ${signerCount} signer${signerCount === 1 ? '' : 's'} with quorum ${tx.SignerQuorum}`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          const details = [{ label: 'Quorum', value: tx.SignerQuorum, icon: '📊', highlight: true }];

          if (tx.SignerEntries && tx.SignerEntries.length > 0) {
               details.push({
                    label: 'Signers',
                    value: tx.SignerEntries.map((s: any) => {
                         const weight = s.SignerEntry.WalletLocator?.Weight || s.SignerEntry.SignerWeight;
                         const address = this.getDisplayAddress(s.SignerEntry.Account);
                         return `${address} (weight: ${weight})`;
                    }).join('\n'),
                    icon: '✍️',
                    highlight: false,
               });
          }

          details.push({
               label: 'Fee',
               value: formatXRPAmount(tx.Fee || '12'),
               icon: '⛽',
               highlight: false,
          });

          return details;
     }

     getRequiredFields(tx: any) {
          const required = [];

          if (tx.SignerEntries && tx.SignerEntries.length > 0) {
               required.push({
                    label: 'Quorum',
                    value: tx.SignerQuorum,
                    isValid:
                         tx.SignerQuorum > 0 &&
                         tx.SignerQuorum <=
                              tx.SignerEntries.reduce((sum: number, s: any) => {
                                   return sum + (s.SignerEntry.WalletLocator?.Weight || s.SignerEntry.SignerWeight || 0);
                              }, 0),
                    message: tx.SignerQuorum ? (tx.SignerQuorum > tx.SignerEntries.reduce((sum: any, s: { SignerEntry: { WalletLocator: { Weight: any }; SignerWeight: any } }) => sum + (s.SignerEntry.WalletLocator?.Weight || s.SignerEntry.SignerWeight || 0), 0) ? 'Quorum cannot exceed total signer weights' : undefined) : 'Quorum is required',
                    highlight: false,
               });
          }

          return required;
     }

     getWarnings(tx: any, accountInfo?: any) {
          const warnings = [];

          if (tx.SignerEntries && tx.SignerEntries.length > 0) {
               const totalWeight = tx.SignerEntries.reduce((sum: number, s: any) => {
                    return sum + (s.SignerEntry.WalletLocator?.Weight || s.SignerEntry.SignerWeight || 0);
               }, 0);

               if (tx.SignerQuorum === totalWeight) {
                    warnings.push(`All signers must sign for this quorum (${tx.SignerQuorum}/${totalWeight})`);
               } else if (tx.SignerQuorum < totalWeight / 2) {
                    warnings.push(`Low quorum (${tx.SignerQuorum}/${totalWeight}) - fewer signatures required for control`);
               }
          }

          return warnings;
     }
}

class NFTokenBurnPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          return {
               title: 'Burn NFT',
               description: `Permanently destroy NFT ${shortenAddress(tx.NFTokenID)}`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          const details: KeyDetail[] = [
               { label: 'NFT ID', value: shortenAddress(tx.NFTokenID), icon: '🖼️', highlight: true },
               { label: tx.Owner ? 'Owner' : 'Submitted By', value: this.getDisplayAddress(tx.Owner || tx.Account), icon: '👤' },
               { label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' },
          ];
          return details;
     }

     getRequiredFields(tx: any) {
          return [
               {
                    label: 'NFT ID',
                    value: tx.NFTokenID,
                    isValid: !!tx.NFTokenID,
                    message: tx.NFTokenID ? undefined : 'NFT ID is required',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          return ['This action is permanent and cannot be undone. The NFT will be destroyed forever.'];
     }
}

class NFTokenAcceptOfferPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          const hasSellOffer = !!tx.SellOffer;
          const hasBuyOffer = !!tx.BuyOffer;

          let description = '';
          if (hasSellOffer && hasBuyOffer) {
               description = 'Accept both buy and sell offers';
          } else if (hasSellOffer) {
               description = 'Accept sell offer';
          } else {
               description = 'Accept buy offer';
          }

          return {
               title: 'Accept NFT Offer',
               description: description,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          const details = [];

          if (tx.SellOffer) {
               details.push({ label: 'Sell Offer ID', value: shortenAddress(tx.SellOffer), icon: '💰' });
          }
          if (tx.BuyOffer) {
               details.push({ label: 'Buy Offer ID', value: shortenAddress(tx.BuyOffer), icon: '💵' });
          }
          if (tx.NFTokenID) {
               details.push({ label: 'NFT ID', value: shortenAddress(tx.NFTokenID), icon: '🖼️' });
          }

          details.push({ label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' });

          return details;
     }

     getRequiredFields(tx: any) {
          return [
               {
                    label: 'Offer ID',
                    value: tx.SellOffer || tx.BuyOffer,
                    isValid: !!(tx.SellOffer || tx.BuyOffer),
                    message: tx.SellOffer || tx.BuyOffer ? undefined : 'At least one offer ID is required',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          return [];
     }
}

class NFTokenCancelOfferPreviewFormatter extends BaseTransactionPreviewFormatter {
     getSummary(tx: any, accountInfo?: any) {
          const offerCount = tx.NFTokenOffers?.length || 0;
          return {
               title: 'Cancel NFT Offers',
               description: `Cancel ${offerCount} NFT offer${offerCount === 1 ? '' : 's'}`,
               estimatedFee: formatXRPAmount(tx.Fee || '12'),
          };
     }

     getKeyDetails(tx: any, accountInfo?: any) {
          const details = [];

          if (tx.NFTokenOffers && tx.NFTokenOffers.length > 0) {
               details.push({
                    label: 'Offers to Cancel',
                    value: tx.NFTokenOffers.map((offer: string) => shortenAddress(offer)).join(', '),
                    icon: '🗑️',
               });
          }

          details.push({ label: 'Fee', value: formatXRPAmount(tx.Fee || '12'), icon: '⛽' });

          return details;
     }

     getRequiredFields(tx: any) {
          return [
               {
                    label: 'NFT Offer IDs',
                    value: tx.NFTokenOffers?.length,
                    isValid: tx.NFTokenOffers && tx.NFTokenOffers.length > 0,
                    message: tx.NFTokenOffers?.length ? undefined : 'At least one offer ID is required',
               },
          ];
     }

     getWarnings(tx: any, accountInfo?: any) {
          return [];
     }
}

// Helper functions
function formatXRPAmount(drops: string | number): string {
     const amount = typeof drops === 'string' ? Number(drops) : drops;
     if (!Number.isFinite(amount)) return '0 XRP';
     const formatted = new Intl.NumberFormat(undefined, { maximumFractionDigits: 6 }).format(amount / 1000000);
     return `${formatted} XRP`;
}

function formatDrops(drops: string | number): string {
     const amount = typeof drops === 'string' ? Number(drops) : drops;
     if (!Number.isFinite(amount)) return '0 drops';
     return `${new Intl.NumberFormat().format(amount)} drops`;
}

function formatCurrencyAmountPreview(amount: any): string {
     if (!amount) return '0 XRP';

     if (typeof amount === 'string') {
          return formatXRPAmount(amount);
     }

     if (amount.currency && amount.issuer) {
          const numericValue = Number(amount.value);
          const currencyCode = decodeCurrency(amount.currency);
          if (!Number.isFinite(numericValue)) return `${amount.value} ${currencyCode}`;
          const value = new Intl.NumberFormat(undefined, {
               maximumFractionDigits: 15,
          }).format(numericValue);
          return `${value} ${currencyCode}`;
     }

     if (amount.mpt_issuance_id) {
          const numericValue = Number(amount.value);
          if (!Number.isFinite(numericValue)) return `${amount.value} MPT`;
          const value = new Intl.NumberFormat(undefined, {
               maximumFractionDigits: 15,
          }).format(numericValue);
          return `${value} MPT`;
     }

     return String(amount);
}

/**
 * Decodes an XRPL currency code.
 * - 3-char ASCII codes (ISO 4217 style) are returned as-is (e.g. "USD").
 * - 40-char hex strings are decoded to ASCII and trailing NUL bytes trimmed
 *   (e.g. "42494C4C59424F42000000000000000000000000" -> "BILLYBOB").
 * - Special case: the 40-char all-zero string represents XRP.
 */
function decodeCurrency(currency: string): string {
     if (!currency) return currency;

     // XRP is represented as all-zero 40-char hex in some contexts
     if (currency.length === 40 && /^0+$/.test(currency)) {
          return 'XRP';
     }

     // Long-form currency: exactly 40 hex characters
     if (currency.length === 40 && /^[0-9A-Fa-f]{40}$/.test(currency)) {
          // Convert hex -> bytes -> ASCII, drop trailing NULs
          let hex = currency;
          // Trim pairs of trailing "00"
          while (hex.length >= 2 && hex.slice(-2) === '00') {
               hex = hex.slice(0, -2);
          }
          let decoded = '';
          for (let i = 0; i < hex.length; i += 2) {
               decoded += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
          }
          // If decoding produced non-printable garbage, fall back to raw
          if (/^[\x20-\x7E]+$/.test(decoded)) {
               return decoded;
          }
          return currency;
     }

     // 3-char (or shorter) ISO code — return as-is
     return currency;
}

function getAmountInDisplayUnits(amount: any): number {
     if (typeof amount === 'string') {
          const drops = Number(amount);
          return Number.isFinite(drops) ? drops / 1000000 : 0;
     }
     if (amount && typeof amount.value === 'string') {
          const value = Number(amount.value);
          return Number.isFinite(value) ? value : 0;
     }
     return 0;
}

function getNativeXrpAmount(transactionType: string, tx: any): number {
     const nativeAmount = transactionType === 'Payment' ? (tx.Amount ?? tx.DeliverMax) : ['EscrowCreate', 'PaymentChannelCreate', 'PaymentChannelFund'].includes(transactionType) ? tx.Amount : undefined;
     if (typeof nativeAmount !== 'string') return 0;
     const drops = Number(nativeAmount);
     return Number.isFinite(drops) ? drops : 0;
}

function hasFlag(flags: any, bit: number, objectFlag: string): boolean {
     if (typeof flags === 'number') return (flags & bit) === bit;
     if (typeof flags === 'string') {
          const numericFlags = Number(flags);
          return Number.isFinite(numericFlags) && (numericFlags & bit) === bit;
     }
     return !!flags?.[objectFlag];
}

function getNftFlagLabels(flags: any): string[] {
     const definitions: [number, string, string][] = [
          [1, 'tfBurnable', 'Burnable'],
          [2, 'tfOnlyXRP', 'Only XRP'],
          [4, 'tfTrustLine', 'Trust Line'],
          [8, 'tfTransferable', 'Transferable'],
          [16, 'tfMutable', 'Mutable'],
     ];
     return definitions.filter(([bit, objectFlag]) => hasFlag(flags, bit, objectFlag)).map(([, , label]) => label);
}

function getTrustSetFlagDetails(flags: any): KeyDetail[] {
     const definitions: [number, string, string][] = [
          [65536, 'tfSetfAuth', 'Authorize issuer'],
          [131072, 'tfSetNoRipple', 'Set no-ripple'],
          [262144, 'tfClearNoRipple', 'Clear no-ripple'],
          [1048576, 'tfSetFreeze', 'Freeze trust line'],
          [2097152, 'tfClearFreeze', 'Clear freeze'],
          [4194304, 'tfSetDeepFreeze', 'Deep-freeze trust line'],
          [8388608, 'tfClearDeepFreeze', 'Clear deep freeze'],
     ];
     const activeFlags = definitions.filter(([bit, objectFlag]) => hasFlag(flags, bit, objectFlag)).map(([, , label]) => label);
     return activeFlags.length ? [{ label: 'Trust Line Flags', value: activeFlags.join(', '), icon: '🚩' }] : [];
}

function humanizeTransactionType(transactionType: string): string {
     if (!transactionType) return 'XRPL Transaction';
     const knownLabels: Record<string, string> = {
          AMMCreate: 'Create AMM',
          AMMDeposit: 'AMM Deposit',
          AMMWithdraw: 'AMM Withdraw',
          AMMVote: 'AMM Vote',
          AMMBid: 'AMM Auction Bid',
          AMMDelete: 'Delete AMM',
          AMMClawback: 'AMM Clawback',
          NFTokenModify: 'Modify NFT',
          MPTokenIssuanceCreate: 'Create MPT Issuance',
          MPTokenIssuanceSet: 'Update MPT Issuance',
          MPTokenIssuanceDestroy: 'Destroy MPT Issuance',
     };
     return knownLabels[transactionType] || transactionType.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z])([A-Z][a-z])/g, '$1 $2');
}

function shortenAddress(address: string): string {
     if (!address || address.length < 10) return address || 'Unknown';
     return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function decodeHexPreview(value: string): string {
     if (!/^(?:[0-9a-f]{2})+$/i.test(value)) return value;
     return Buffer.from(value, 'hex').toString('utf8');
}

function truncatePreviewValue(value: string, maxLength: number): string {
     return value.length > maxLength ? `${value.slice(0, maxLength)}...` : value;
}

function formatDatePreview(timestamp: number): string {
     if (!timestamp) return 'Not set';
     const rippleEpoch = Date.UTC(2000, 0, 1);
     return new Date(rippleEpoch + timestamp * 1000).toLocaleString();
}

function hexCurrencyToTicker(hexCode: any): string | null {
     if (!hexCode || typeof hexCode !== 'string') return null;

     // Must be exactly 40 hex characters
     if (!/^[A-Fa-f0-9]{40}$/.test(hexCode)) return null;

     // Standard 3-character codes are stored as ASCII hex followed by zeros
     // e.g. "USD" -> "5553440000000000..."
     // Non-standard codes like "APEX" -> "4150455800000000..."

     // Strip trailing zero bytes (each "00" is one null byte)
     const trimmed = hexCode.replace(/(00)+$/g, '');

     if (trimmed.length === 0) return null;

     // Hex must be even-length to decode as bytes
     if (trimmed.length % 2 !== 0) return null;

     // Convert hex pairs to characters
     let result = '';
     for (let i = 0; i < trimmed.length; i += 2) {
          const byte = parseInt(trimmed.substr(i, 2), 16);
          // Only accept printable ASCII
          if (byte < 0x20 || byte > 0x7e) return null;
          result += String.fromCharCode(byte);
     }

     return result;
}

function prettyJson(value: string | undefined): string {
     if (!value || value === 'N/A') return 'N/A';

     try {
          // Safely parse the JSON string that came from the ledger
          const parsed = JSON.parse(value);
          // Pretty-print with 2-space indentation
          return JSON.stringify(parsed, null, 2);
     } catch {
          // Fallback: if it's not valid JSON (should never happen), show raw
          return value;
     }
}

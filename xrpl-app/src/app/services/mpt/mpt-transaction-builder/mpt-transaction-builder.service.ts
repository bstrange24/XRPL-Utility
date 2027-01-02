import { inject, Injectable } from '@angular/core';
import { TrustlineUtilService } from '../../trustlines/trustline-utils/trustline-util.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import * as xrpl from 'xrpl';
import { PrepareTxEnvironmentResult } from '../../transaction-environment/tx-environment.service';
import { AppConstants } from '../../../core/app.constants';
import { MptUtilService } from '../mpt-util/mpt-util.service';
import { XrplWrapperService } from '../../xrpl-wrapper/xrpl-wrapper.service';

@Injectable({
     providedIn: 'root',
})
export class MptTransactionBuilderService {
     public readonly utilsService = inject(UtilsService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly mptUtilService = inject(MptUtilService);
     public readonly xrplWrapper = inject(XrplWrapperService);

     buildCreateMptTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, mpt: any, account?: any, txOptions?: any): xrpl.MPTokenIssuanceCreate {
          const tx: xrpl.MPTokenIssuanceCreate & { DomainID?: string } = {
               TransactionType: 'MPTokenIssuanceCreate',
               Account: wallet.classicAddress,
               MaximumAmount: mpt.tokenCount.toString(),
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          if (mpt.assetScale !== undefined && mpt.assetScale !== null && mpt.assetScale !== '') {
               const assetScale = mpt.assetScale;
               if (assetScale < 0 || assetScale > 15) {
                    throw new Error('Asset Scale must be between 0 and 15.');
               }
               tx.AssetScale = assetScale;
          }

          const createFlags = this.mptUtilService.flags();
          if (createFlags.canHoldConfidentialBalance && Number(mpt.transferFee ?? 0) !== 0) {
               throw new Error('MPTokenIssuanceCreate: TransferFee cannot be provided together with tfMPTCanHoldConfidentialBalance');
          }

          if (this.mptUtilService.flags().canTransfer) {
               if (!mpt.transferFee && this.mptUtilService.flags().canTransfer) {
                    throw new Error('Transfer Fee is required when CanTransfer is enabled');
               }
               if (mpt.transferFee) {
                    // TransferFee is in 1/1000th of a percent (basis points / 10), so for 1%, input 1000
                    const transferFee = mpt.transferFee;
                    if (Number.isNaN(transferFee) || transferFee < 0 || transferFee > 50000) {
                         throw new Error('Transfer Fee must be a number between 0 and 50,000 (for 0% to 50%).');
                    }
                    tx.TransferFee = transferFee;
               }
          }

          if (mpt.metaData) {
               tx.MPTokenMetadata = this.xrplWrapper.convertStringToHex(mpt.metaData);
          }

          if (this.mptUtilService.flags) {
               const flagsValue = this.mptUtilService.getFlagsValue(this.mptUtilService.flags());
               console.log('Creating MPT with Flags:', flagsValue.toString(16));
               tx.Flags = flagsValue;
          }

          if (mpt.domainId?.trim()) {
               tx.DomainID = mpt.domainId.trim();
          }

          return tx;
     }

     buildMptAuthorizeTransaction(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, mpt: any, account?: any, txOptions?: any): xrpl.MPTokenAuthorize {
          const tx: xrpl.MPTokenAuthorize = {
               TransactionType: 'MPTokenAuthorize',
               Account: wallet.classicAddress,
               MPTokenIssuanceID: mpt.mptIssuanceId,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          const isIssuer = env.accountObjects?.result.account_objects.some(obj => obj.LedgerEntryType === 'MPTokenIssuance' && 'mpt_issuance_id' in obj && obj.mpt_issuance_id === mpt.mptIssuanceId);
          if (isIssuer && mpt.destination) tx.Holder = mpt.destination;

          if (mpt.authAction === 'unauthorize') tx.Flags = xrpl.MPTokenAuthorizeFlags.tfMPTUnauthorize;

          return tx;
     }

     buildMptLockTransaction(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, mpt: any, account?: any, txOptions?: any): xrpl.MPTokenIssuanceSet {
          const tx: xrpl.MPTokenIssuanceSet = {
               TransactionType: 'MPTokenIssuanceSet',
               Account: mpt.delegatorAddress || wallet.classicAddress,
               MPTokenIssuanceID: mpt.mptIssuanceId,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
               Fee: env.fee,
          };
          if (mpt.delegatorAddress) tx.Delegate = wallet.classicAddress;

          if (mpt.destination) tx.Holder = mpt.destination;
          tx.Flags = mpt.lockAction === 'unlock' ? xrpl.MPTokenIssuanceSetFlags.tfMPTUnlock : xrpl.MPTokenIssuanceSetFlags.tfMPTLock;

          return tx;
     }

     buildMptUpdateTransaction(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, mpt: any, account?: any, txOptions?: any): xrpl.MPTokenIssuanceSet {
          const tx: xrpl.MPTokenIssuanceSet & { MPTokenMetadata?: string; TransferFee?: number; ImmutableFlags?: number; DomainID?: string } = {
               TransactionType: 'MPTokenIssuanceSet',
               Account: mpt.delegatorAddress || wallet.classicAddress,
               MPTokenIssuanceID: mpt.mptIssuanceId,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
               Fee: env.fee,
          };

          if (mpt.updateMetadataEnabled) {
               tx.MPTokenMetadata = mpt.metaData?.trim() ? this.xrplWrapper.convertStringToHex(mpt.metaData.trim()) : '';
          }

          if (mpt.updateTransferFeeEnabled) {
               const transferFee = Number(mpt.transferFee ?? 0);
               if (!Number.isInteger(transferFee) || transferFee < 0 || transferFee > 50000) {
                    throw new Error('Transfer Fee must be a number between 0 and 50,000.');
               }
               tx.TransferFee = transferFee;
          }

          if (mpt.updateCapabilityFlags) tx.Flags = mpt.updateCapabilityFlags;
          if (mpt.immutableFlags) tx.ImmutableFlags = mpt.immutableFlags;
          if (mpt.issuerEncryptionKey?.trim()) tx.IssuerEncryptionKey = mpt.issuerEncryptionKey.trim();
          if (mpt.auditorEncryptionKey?.trim()) tx.AuditorEncryptionKey = mpt.auditorEncryptionKey.trim();
          if (mpt.domainId?.trim()) tx.DomainID = mpt.domainId.trim();

          return tx;
     }

     buildMptSendTransaction(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, mpt: any, account?: any, txOptions?: any): xrpl.Payment {
          const assetScale = mpt.assetScale ?? mpt.assetScaleCache?.get(mpt.mptIssuanceId) ?? 0;

          const baseUnitsAmount = this.mptUtilService.convertToBaseUnits(mpt.amount.toString(), assetScale);
          const tx: xrpl.Payment = {
               TransactionType: 'Payment',
               Account: mpt.delegatorAddress || wallet.classicAddress,
               Amount: {
                    mpt_issuance_id: mpt.mptIssuanceId,
                    value: baseUnitsAmount,
               },
               Destination: mpt.destination,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
               Fee: env.fee,
          };
          if (mpt.delegatorAddress) tx.Delegate = wallet.classicAddress;

          return tx;
     }

     buildMptClawbackTransaction(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, mpt: any, account?: any, txOptions?: any): xrpl.Clawback {
          // Convert amount to base units
          const assetScale = mpt.assetScale ?? mpt.assetScaleCache?.get(mpt.mptIssuanceId) ?? 0;

          const baseUnitsAmount = this.mptUtilService.convertToBaseUnits(mpt.amount.toString(), assetScale);
          const amount: xrpl.ClawbackAmount = {
               value: baseUnitsAmount,
               mpt_issuance_id: mpt.mptIssuanceId,
          };

          const tx: xrpl.Clawback = {
               TransactionType: 'Clawback',
               Account: wallet.classicAddress,
               Amount: amount,
               Holder: mpt.destination,
               Fee: env.fee,
               Flags: 0,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          return tx;
     }

     buildMptDestroyTransaction(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, mpt: any, account?: any, txOptions?: any): xrpl.MPTokenIssuanceDestroy {
          const tx: xrpl.MPTokenIssuanceDestroy = {
               TransactionType: 'MPTokenIssuanceDestroy',
               Account: wallet.classicAddress,
               MPTokenIssuanceID: mpt.mptIssuanceId,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          return tx;
     }
}

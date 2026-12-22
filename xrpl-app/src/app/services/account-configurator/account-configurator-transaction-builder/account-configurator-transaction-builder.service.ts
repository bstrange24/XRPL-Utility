import { inject, Injectable } from '@angular/core';
import * as xrpl from 'xrpl';
import { PrepareTxEnvironmentResult } from '../../transaction-environment/tx-environment.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { AppConstants } from '../../../core/app.constants';
import { percentToTransferRate } from 'xrpl';

@Injectable({
     providedIn: 'root',
})
export class AccountConfiguratorTransactionBuilderService {
     public readonly utilsService = inject(UtilsService);

     buildModifyAccountSetTransaction(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, config: any): xrpl.AccountSet {
          const tx: xrpl.AccountSet = {
               TransactionType: 'AccountSet',
               Account: wallet.classicAddress,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          if (config.enableNftMinter) {
               if (config.enableNftMinter === 'Y') {
                    tx.NFTokenMinter = config.account.nfTokenMinterAddress;
                    tx.SetFlag = xrpl.AccountSetAsfFlags.asfAuthorizedNFTokenMinter;
               } else {
                    tx.ClearFlag = xrpl.AccountSetAsfFlags.asfAuthorizedNFTokenMinter;
               }
          }
          if (config.operation) {
               if (config.operation === 'SetFlag') {
                    tx.SetFlag = Number(config.flagValue);
               } else {
                    tx.ClearFlag = Number(config.flagValue);
               }
          }

          return tx;
     }

     buildModifyMetaDataTransaction(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, config: any): xrpl.AccountSet {
          // When a delegator is set, the selected wallet signs on behalf of that account
          const delegator: string | undefined = config.account.delegatorAddress?.trim() || undefined;
          const tx: xrpl.AccountSet = {
               TransactionType: 'AccountSet',
               Account: delegator ?? wallet.classicAddress,
               ...(delegator ? { Delegate: wallet.classicAddress } : {}),
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          if (config.account.tickSize) {
               const tickSize = percentToTransferRate(config.account.tickSize + '%');
               tx.TickSize = tickSize;
          }

          const transferRate = config.account.transferRate;
          const hasTransferRate = transferRate !== undefined && transferRate !== null && String(transferRate).trim() !== '';
          if (hasTransferRate && Number(transferRate) === 0) {
               tx.TransferRate = 0;
          } else if (hasTransferRate) {
               tx.TransferRate = Number(config.account.tickSize);
          }

          return tx;
     }

     buildModifyMultiSignTransaction(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, config: any): xrpl.SignerListSet {
          const tx: xrpl.SignerListSet = {
               TransactionType: 'SignerListSet',
               Account: wallet.classicAddress,
               SignerQuorum: 0,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };
          if (config.account.enableMultiSignFlag === 'Y') {
               tx.SignerEntries = config.account.formattedSignerEntries;
               tx.SignerQuorum = Number(config.account.signerQuorum);
          }
          return tx;
     }

     buildModifySetRegularKeyTransaction(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, config: any): xrpl.SetRegularKey {
          const tx: xrpl.SetRegularKey = {
               TransactionType: 'SetRegularKey',
               Account: wallet.classicAddress,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };
          console.error('config.enableRegularKeyFlag: ', config.enableRegularKeyFlag);
          if (config.enableRegularKeyFlag === 'Y') {
               tx.RegularKey = config.account.regularKeyAddress;
          }
          return tx;
     }

     buildModifyDepositAuthTransaction(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, config: any): xrpl.DepositPreauth {
          if (!config.includeCredentialOptions) {
               const tx: xrpl.DepositPreauth = {
                    TransactionType: 'DepositPreauth',
                    Account: wallet.classicAddress,
                    [config.authorizeFlag === 'Y' ? 'Authorize' : 'Unauthorize']: config.destinationAddress,
                    Fee: env.fee,
                    LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
               };
               return tx;
          }

          const authorizeCredentials = config.authorizeCredentials as xrpl.AuthorizeCredential[] | undefined;
          const unauthorizeCredentials = config.unauthorizeCredentials as xrpl.AuthorizeCredential[] | undefined;

          if (config.authorizeFlag === 'Y' && authorizeCredentials?.length) {
               return {
                    TransactionType: 'DepositPreauth',
                    Account: wallet.classicAddress,
                    AuthorizeCredentials: authorizeCredentials,
                    Fee: env.fee,
                    LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
               };
          }

          if (config.authorizeFlag === 'N' && unauthorizeCredentials?.length) {
               return {
                    TransactionType: 'DepositPreauth',
                    Account: wallet.classicAddress,
                    UnauthorizeCredentials: unauthorizeCredentials,
                    Fee: env.fee,
                    LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
               };
          }

          const tx: xrpl.DepositPreauth = {
               TransactionType: 'DepositPreauth',
               Account: wallet.classicAddress,
               [config.authorizeFlag === 'Y' ? 'Authorize' : 'Unauthorize']: config.destinationAddress,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };
          return tx;
     }
}

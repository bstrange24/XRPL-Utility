import { inject, Injectable } from '@angular/core';
import * as xrpl from 'xrpl';
import { UtilsService } from '../../utils/util-service/utils.service';
import { LoanBrokerSet } from 'xrpl';
import { LoanBrokerDisplayItem } from '../../../components/loan-broker/constants/loan-broker.types';
import { AppConstants } from '../../../core/app.constants';
import { PrepareTxEnvironmentResult } from '../../transaction-environment/tx-environment.service';
import { XrplCacheService } from '../../xrpl-cache/xrpl-cache.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { LoanBrokerStoreService } from '../loan-broker-store/loan-broker-store.service';
import { MptUtilService } from '../../mpt/mpt-util/mpt-util.service';

@Injectable({
     providedIn: 'root',
})
export class LoanBrokerTransactionBuilderService {
     public readonly utilsService = inject(UtilsService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly xrplCacheService = inject(XrplCacheService);
     public readonly loanBrokerStoreService = inject(LoanBrokerStoreService);
     private readonly mptUtilService = inject(MptUtilService);
     private readonly xrplCache = inject(XrplCacheService);

     /**
      * Build LoanBrokerSet transaction (Create or Modify)
      */
     async buildLoanBrokerSetTx(client: xrpl.Client, wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, brokerState: any, isModify: boolean = false): Promise<xrpl.Transaction> {
          const selectedBroker = isModify ? this.findSelectedBroker(brokerState) : null;
          if (isModify && (!selectedBroker || !brokerState.selectedBrokerId)) {
               throw new Error('Select a Loan Broker to modify');
          }

          const tx: LoanBrokerSet = {
               TransactionType: 'LoanBrokerSet',
               Account: wallet.address,
               VaultID: selectedBroker?.VaultID || brokerState.vaultId || '',
               Fee: env.fee,
               // Flags: 0,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          // IMPORTANT: For modify operations, include the LoanBrokerID
          if (isModify && brokerState.selectedBrokerId) {
               tx.LoanBrokerID = brokerState.selectedBrokerId;
          }

          // Optional fields
          if (brokerState.data && (!isModify || brokerState.data !== selectedBroker?.Data)) {
               tx.Data = xrpl.convertStringToHex(brokerState.data);
               if (tx.Data.length > 512) throw new Error('Broker metadata exceeds 256 bytes.');
          }

          if (!isModify && brokerState.managementFeeRate !== null && brokerState.managementFeeRate !== undefined && (!isModify || brokerState.managementFeeRate !== selectedBroker?.ManagementFeeRate)) {
               tx.ManagementFeeRate = brokerState.managementFeeRate;
          }

          if (brokerState.debtMaximum !== '' && brokerState.debtMaximum !== null && brokerState.debtMaximum !== undefined && (!isModify || String(brokerState.debtMaximum) !== String(selectedBroker?.DebtMaximum ?? ''))) {
               const debtMaximum = String(brokerState.debtMaximum).trim();
               const asset = await this.getBrokerAsset(client, tx.VaultID);
               if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(debtMaximum)) throw new Error('DebtMaximum must be a nonnegative decimal string.');
               if (asset?.currency === 'XRP' && !/^\d+$/.test(debtMaximum)) throw new Error('XRP debt maximum must be an integer in ledger units.');
               tx.DebtMaximum = debtMaximum;
          }

          if (!isModify && brokerState.coverRateMinimum !== null && brokerState.coverRateMinimum !== undefined && (!isModify || brokerState.coverRateMinimum !== selectedBroker?.CoverRateMinimum)) {
               tx.CoverRateMinimum = brokerState.coverRateMinimum;
          }

          if (!isModify && brokerState.coverRateLiquidation !== null && brokerState.coverRateLiquidation !== undefined && (!isModify || brokerState.coverRateLiquidation !== selectedBroker?.CoverRateLiquidation)) {
               tx.CoverRateLiquidation = brokerState.coverRateLiquidation;
          }

          if (!isModify) {
               await this.assertClosedVault(client, tx.VaultID, wallet.address);
               this.assertIntegerRange(tx.ManagementFeeRate, 0, 10000, 'ManagementFeeRate');
               this.assertIntegerRange(tx.CoverRateMinimum, 0, 100000, 'CoverRateMinimum');
               this.assertIntegerRange(tx.CoverRateLiquidation, 0, 100000, 'CoverRateLiquidation');
          } else {
               if (tx.DebtMaximum !== undefined && tx.DebtMaximum !== '0' && Number(tx.DebtMaximum) < Number(selectedBroker?.DebtTotal ?? 0)) throw new Error('DebtMaximum cannot be below DebtTotal.');
               if (tx.Data === undefined && tx.DebtMaximum === undefined) throw new Error('No mutable Loan Broker field changed.');
          }
          return tx as xrpl.Transaction;
     }

     /**
      * Build LoanBrokerDelete transaction
      */
     async buildLoanBrokerDeleteTx(wallet: xrpl.Wallet, client: xrpl.Client, env: PrepareTxEnvironmentResult, brokerState: any): Promise<xrpl.Transaction> {
          const broker = this.findSelectedBroker(brokerState);
          if (!broker) throw new Error('Select a Loan Broker to delete.');
          this.assertOwner(broker, wallet.address);
          if (Number((broker as any).OwnerCount ?? 0) !== 0 || Number((broker as any).DebtTotal ?? 0) !== 0 || Number((broker as any).CoverAvailable ?? 0) !== 0) {
               throw new Error('Loan Broker has outstanding loans, debt or cover. Clear obligations before deletion.');
          }
          return { TransactionType: 'LoanBrokerDelete', Account: wallet.address, LoanBrokerID: brokerState.selectedBrokerId, Fee: env.fee, LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME } as xrpl.Transaction;
     }

     /**
      * Build LoanBrokerCoverDeposit transaction
      */
     async buildLoanBrokerCoverDepositTx(wallet: xrpl.Wallet, client: xrpl.Client, env: PrepareTxEnvironmentResult, brokerState: any): Promise<xrpl.Transaction> {
          const selectedBroker = this.findSelectedBroker(brokerState);
          if (!selectedBroker) {
               throw new Error('Selected Loan Broker not found');
          }

          this.assertOwner(selectedBroker, wallet.address);
          const amount = brokerState.depositAmount;
          this.validateAmount(amount);

          // Get the asset from the vault
          const asset = await this.getBrokerAsset(client, selectedBroker.VaultID);
          const assetScale = await this.getMptAssetScale(client, asset);
          const amountValue = this.buildAmount(asset, amount, assetScale);

          return {
               TransactionType: 'LoanBrokerCoverDeposit',
               Account: wallet.address,
               LoanBrokerID: brokerState.selectedBrokerId || '',
               Amount: amountValue,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          } as xrpl.Transaction;
     }

     /**
      * Build LoanBrokerCoverWithdraw transaction
      */
     async buildLoanBrokerCoverWithdrawTx(wallet: xrpl.Wallet, client: xrpl.Client, env: PrepareTxEnvironmentResult, brokerState: any, destinationAddress?: string, destinationTag?: number): Promise<xrpl.Transaction> {
          const selectedBroker = this.findSelectedBroker(brokerState);
          if (!selectedBroker) {
               throw new Error('Selected Loan Broker not found');
          }

          this.assertOwner(selectedBroker, wallet.address);
          const amount = brokerState.withdrawAmount;
          this.validateAmount(amount);

          // Get the asset type from the vault
          const asset = await this.getBrokerAsset(client, selectedBroker.VaultID);
          const assetScale = await this.getMptAssetScale(client, asset);

          this.assertCoverAfterWithdraw(selectedBroker, amount);
          const amountValue = this.buildAmount(asset, amount, assetScale);

          const tx: any = {
               TransactionType: 'LoanBrokerCoverWithdraw',
               Account: wallet.address,
               LoanBrokerID: brokerState.selectedBrokerId || '',
               Amount: amountValue,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          // Optional destination
          if (destinationAddress) {
               if (!xrpl.isValidClassicAddress(destinationAddress)) throw new Error('Invalid destination address.');
               tx.Destination = destinationAddress;
          }

          // Optional destination tag
          if (destinationTag !== null && destinationTag !== undefined) {
               if (!Number.isInteger(Number(destinationTag)) || Number(destinationTag) < 0 || Number(destinationTag) > 4294967295) throw new Error('DestinationTag must be a UInt32.');
               tx.DestinationTag = Number(destinationTag);
          }

          return Promise.resolve(tx);
     }

     /**
      * Build LoanBrokerCoverClawback transaction
      */
     async buildLoanBrokerCoverClawbackTx(wallet: xrpl.Wallet, client: xrpl.Client, env: PrepareTxEnvironmentResult, brokerState: any): Promise<xrpl.Transaction> {
          const selectedBroker = this.findSelectedBroker(brokerState);
          const amount = brokerState.clawbackAmount;
          if (!selectedBroker) {
               throw new Error('Select a Loan Broker so the clawback asset can be determined');
          }
          const asset = await this.getBrokerAsset(client, selectedBroker.VaultID);
          if (asset?.currency === 'XRP') {
               throw new Error('XRP cover cannot be clawed back');
          }
          const issuer = await this.resolveAssetIssuer(client, asset);
          if (issuer !== wallet.address) throw new Error('Only the underlying asset issuer may claw back cover.');
          const assetScale = await this.getMptAssetScale(client, asset);
          if (!brokerState.clawbackAllExcess) {
               this.validateAmount(amount);
               this.assertCoverAfterWithdraw(selectedBroker, amount);
          }

          const tx: any = {
               TransactionType: 'LoanBrokerCoverClawback',
               Account: wallet.address,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          tx.LoanBrokerID = brokerState.selectedBrokerId;

          // Amount is optional - include if provided
          if (!brokerState.clawbackAllExcess) {
               const amountValue = this.buildAmount(asset, amount, assetScale);
               tx.Amount = amountValue;
          }

          return Promise.resolve(tx);
     }

     /**
      * Helper: Find selected broker from store
      */
     private findSelectedBroker(brokerState: any): LoanBrokerDisplayItem | null {
          const selectedId = brokerState.selectedBrokerId;
          if (!selectedId) return null;

          // 1. Check existing brokers
          const brokers = brokerState.existingBrokers || [];
          let broker = brokers.find((b: any) => {
               const id = b.id || b.index || b.LoanBrokerID;
               return String(id) === String(selectedId);
          });

          // 2. If not found, check manually fetched broker
          if (!broker) {
               const manual = brokerState.manuallyFetchedBroker;
               const manualId = manual?.id || manual?.index || manual?.LoanBrokerID;
               if (manual && String(manualId) === String(selectedId)) {
                    broker = manual;
               }
          }

          return broker || null;
     }
     // private findSelectedBroker(brokerState: any): LoanBrokerDisplayItem | null {
     //      const selectedId = brokerState.selectedBrokerId;
     //      if (!selectedId) return null;

     //      const brokers = brokerState.existingBrokers || [];
     //      return (
     //           brokers.find((b: any) => {
     //                const id = b.id || b.index;
     //                return id === selectedId;
     //           }) || null
     //      );
     // }

     /**
      * Helper: Get broker asset from vault
      */
     private async getBrokerAsset(client: xrpl.Client, vaultId: string): Promise<any> {
          const result = await this.xrplCache.getVaultInfo(client, vaultId);
          const node = (result as any)?.result?.vault ?? (result as any)?.vault ?? (result as any)?.result?.node;
          if (!node || node.LedgerEntryType !== 'Vault' || !node.Asset) {
               throw new Error(`Unable to determine the asset for Loan Broker vault ${vaultId}`);
          }
          return node.Asset;
     }
     // private getBrokerAsset(broker: LoanBrokerDisplayItem): any {
     //      // This would need to fetch the vault's asset
     //      // For now, return a default XRP asset
     //      return { currency: 'XRP' };
     // }

     private assertOwner(broker: any, account: string): void {
          if (!broker?.Owner || broker.Owner !== account) throw new Error('Loan Broker owner does not match the signing account. Refresh broker ledger data.');
     }
     private assertIntegerRange(value: any, min: number, max: number, name: string): void {
          if (value !== undefined && value !== null && (!Number.isInteger(Number(value)) || Number(value) < min || Number(value) > max)) throw new Error(`${name} must be an integer from ${min} to ${max}.`);
     }
     private assertCoverAfterWithdraw(broker: any, amount: string): void {
          const available = Number(broker?.CoverAvailable);
          const debt = Number(broker?.DebtTotal);
          const rate = Number(broker?.CoverRateMinimum);
          const request = Number(amount);
          // if (![available, debt, rate, request].every(Number.isFinite)) throw new Error('Cover ledger values unavailable. Refresh broker before proceeding.');
          const required = (debt * rate) / 100000;
          if (request > available || available - request < required) throw new Error('Amount would reduce first-loss capital below the required cover.');
     }
     private async assertClosedVault(client: xrpl.Client, vaultId: string, owner: string): Promise<void> {
          const response = await this.xrplCache.getVaultInfo(client, vaultId);
          const vault = (response as any)?.result?.vault ?? (response as any)?.vault ?? response;
          if (vault?.Owner !== owner) throw new Error('Only the associated vault owner can create its Loan Broker.');
          if (Number(vault?.VaultKind ?? 0) !== 1) throw new Error('A newly created Loan Broker requires a closed-ended vault.');
     }
     private async resolveAssetIssuer(client: xrpl.Client, asset: any): Promise<string> {
          if (asset?.issuer) return asset.issuer;
          if (asset?.mpt_issuance_id) {
               const result = await client.request({ command: 'ledger_entry', mpt_issuance: asset.mpt_issuance_id, ledger_index: 'validated' } as any);
               const node = (result as any)?.result?.node;
               if (!node?.Issuer) throw new Error('Unable to verify MPT asset issuer.');
               return node.Issuer;
          }
          throw new Error('Cannot determine underlying asset issuer.');
     }

     /**
      * Helper: Validate amount
      */
     private validateAmount(amount: string): void {
          if (!amount || !/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(String(amount)) || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
               throw new Error('Invalid amount');
          }
     }

     /**
      * Helper: Build amount object based on asset type
      */
     private async getMptAssetScale(client: xrpl.Client, asset: any): Promise<number | null> {
          if (!asset?.mpt_issuance_id) return null;
          return this.mptUtilService.getMptAssetScale(client, asset.mpt_issuance_id);
     }

     private buildAmount(asset: any, amount: string, assetScale?: number | null): any {
          if (asset?.currency === 'XRP') {
               return xrpl.xrpToDrops(amount);
          } else if (asset?.mpt_issuance_id) {
               const scale = typeof assetScale === 'number' && Number.isInteger(assetScale) ? assetScale : 0;
               return {
                    mpt_issuance_id: asset.mpt_issuance_id,
                    value: this.mptUtilService.convertToBaseUnits(amount, scale),
               };
          } else if (asset?.currency && asset?.issuer) {
               return {
                    currency: asset.currency,
                    issuer: asset.issuer,
                    value: amount,
               };
          } else {
               throw new Error('Unable to determine the Loan Broker vault asset type');
          }
     }
}

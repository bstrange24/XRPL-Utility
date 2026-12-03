import { inject, Injectable } from '@angular/core';
import { TrustlineUtilService } from '../../trustlines/trustline-utils/trustline-util.service';
import { AppConstants } from '../../../core/app.constants';
import { PrepareTxEnvironmentResult } from '../../transaction-environment/tx-environment.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import * as xrpl from 'xrpl';
import { XrplCacheService } from '../../xrpl-cache/xrpl-cache.service';
import { MptUtilService } from '../../mpt/mpt-util/mpt-util.service';

@Injectable({
     providedIn: 'root',
})
export class VaultTransactionBuilderService {
     public readonly utilsService = inject(UtilsService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly xrplCacheService = inject(XrplCacheService);
     public readonly mptUtilService = inject(MptUtilService);

     buildCreateVaultTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, escrow: any, currency: any, vault: any, mpt: any) {
          // Build flags
          let flags = 0;
          if (vault.tfVaultPrivate) {
               flags |= xrpl.VaultCreateFlags.tfVaultPrivate;
          }
          if (vault.tfVaultShareNonTransferable) {
               flags |= xrpl.VaultCreateFlags.tfVaultShareNonTransferable;
          }

          // Build the asset specification
          const asset = this.buildAssetSpecification(currency, mpt);

          const assetAmount = this.buildAssetAmount(asset, escrow.amount || '0', mpt?.assetScale);

          const tx: xrpl.VaultCreate = {
               TransactionType: 'VaultCreate',
               Account: wallet.address,
               Asset: asset,
               Flags: flags,
               AssetsMaximum: assetAmount,
               WithdrawalPolicy: vault.vaultStrategyFirstComeFirstServe ? xrpl.VaultWithdrawalPolicy.vaultStrategyFirstComeFirstServe : 0,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          if (vault.vaultMetaData) {
               tx.Data = xrpl.convertStringToHex(vault.vaultMetaData);
          }

          tx.MPTokenMetadata = xrpl.encodeMPTokenMetadata({
               ticker: 'VLT',
               name: 'Vault Shares',
               desc: 'Pro-rata ownership shares',
               icon: 'https://example.com/vault-icon.png',
               issuer_name: wallet.address,
               asset_class: 'defi',
          });

          if (vault.assetScale !== undefined && vault.assetScale !== null) {
               tx.Scale = vault.assetScale;
          }

          if (vault.domainId) {
               tx.DomainID = vault.domainId;
          }

          // Closed-ended vaults are required to attach a Loan Broker (LendingProtocolV1_1)
          if (vault.vaultKind === 'closed') {
               const rippleEpochOffset = 946684800;
               const subscription = Math.floor(new Date(vault.subscriptionDate).getTime() / 1000) - rippleEpochOffset;
               const redemption = Math.floor(new Date(vault.redemptionDate).getTime() / 1000) - rippleEpochOffset;
               if (!Number.isFinite(subscription) || !Number.isFinite(redemption)) {
                    throw new Error('Closed-ended vaults require a Subscription Date and a Redemption Date.');
               }
               const nowRipple = Math.floor(Date.now() / 1000) - rippleEpochOffset;
               if (subscription <= nowRipple) {
                    throw new Error('Subscription Date must be in the future.');
               }
               if (redemption - subscription < 180) {
                    throw new Error('Redemption Date must be at least 3 minutes after the Subscription Date.');
               }
               tx.VaultKind = xrpl.VaultKind.vaultKindClosed;
               tx.SubscriptionDate = subscription;
               tx.RedemptionDate = redemption;
          }

          return tx;
     }

     buildModifyVaultTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, escrow: any, currency: any, vault: any, mpt: any) {
          const asset = this.buildAssetSpecification(currency, mpt);
          const assetAmount = this.buildAssetAmount(asset, escrow.amount || '0', mpt?.assetScale);

          const tx: xrpl.VaultSet = {
               TransactionType: 'VaultSet',
               Account: wallet.address,
               VaultID: vault.selectedVaultId,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          if (vault.vaultMetaData) {
               tx.Data = xrpl.convertStringToHex(vault.vaultMetaData);
          }

          if (vault.domainId) {
               tx.DomainID = vault.domainId;
          }

          if (assetAmount !== '0' && assetAmount !== undefined && assetAmount !== null) {
               tx.AssetsMaximum = assetAmount as any;
          }

          return tx;
     }

     async buildVaultDepositTx(wallet: xrpl.Wallet, client: xrpl.Client, env: any, vaultState: any): Promise<xrpl.VaultDeposit> {
          const selectedVault = await this.findSelectedVault(client, vaultState);
          const asset = selectedVault.Asset || selectedVault.SendMax;
          const amount = vaultState.vaultAmount;

          this.validateAmount(amount);

          // Build the amount
          const ledgerVault = selectedVault.result?.vault ?? selectedVault;
          const assetScale = await this.resolveMptAssetScale(client, asset, ledgerVault, vaultState, vaultState.mpt);
          const amountValue = this.buildAmount(selectedVault.result ? selectedVault.result.vault.Asset : asset, amount, assetScale);

          const tx: xrpl.VaultDeposit = {
               TransactionType: 'VaultDeposit',
               Account: wallet.classicAddress,
               VaultID: selectedVault.result ? selectedVault.result.vault.index : selectedVault.index,
               Amount: amountValue,
          };

          return tx;
     }

     async buildVaultWithdrawTx(wallet: xrpl.Wallet, client: xrpl.Client, env: any, vaultState: any): Promise<xrpl.VaultWithdraw> {
          const selectedVault = await this.findSelectedVault(client, vaultState);
          const asset = selectedVault.Asset || selectedVault.SendMax;
          const amount = vaultState.vaultAmount;

          this.validateAmount(amount);

          // Build the amount
          const ledgerVault = selectedVault.result?.vault ?? selectedVault;
          const assetScale = await this.resolveMptAssetScale(client, asset, ledgerVault, vaultState, vaultState.mpt);
          const amountValue = this.buildAmount(selectedVault.result ? selectedVault.result.vault.Asset : asset, amount, assetScale);

          const tx: xrpl.VaultWithdraw = {
               TransactionType: 'VaultWithdraw',
               Account: wallet.classicAddress,
               VaultID: selectedVault.result ? selectedVault.result.vault.index : selectedVault.index,
               Amount: amountValue,
          };

          // Destination is optional and defaults to the sender
          if (vaultState.destination) {
               tx.Destination = vaultState.destination;
          }

          return tx;
     }

     async buildClawbackVaultTx(wallet: xrpl.Wallet, client: xrpl.Client, env: PrepareTxEnvironmentResult, escrow: any, currency: any, vaultState: any, mpt: any) {
          // Get the vault to determine asset type
          const selectedVault = await this.findSelectedVault(client, vaultState);
          const ledgerVault = selectedVault.result?.vault ?? selectedVault;
          const asset = ledgerVault.Asset || ledgerVault.SendMax;

          if (asset?.currency === 'XRP') {
               throw new Error('Clawback is not available for XRP vaults because XRP has no issuer.');
          }

          const shareMptId = ledgerVault.ShareMPTID || ledgerVault.shareMPTID || '';
          const assetsTotal = this.parseLedgerAmount(ledgerVault.AssetsTotal);
          const assetsAvailable = this.parseLedgerAmount(ledgerVault.AssetsAvailable);

          let amount: any;
          if (shareMptId && assetsTotal === 0 && assetsAvailable === 0) {
               const shareBalance = await this.getHolderShareBalance(client, shareMptId, vaultState.holder);
               if (shareBalance <= 0) {
                    throw new Error('The selected holder has no vault shares to claw back.');
               }
               amount = {
                    mpt_issuance_id: shareMptId,
                    value: '0',
               };
          } else {
               if (shareMptId) {
                    const holderShareBalance = await this.getHolderShareBalance(client, shareMptId, vaultState.holder);
                    if (holderShareBalance <= 0) {
                         throw new Error('The selected holder has no vault shares to claw back.');
                    }
               }
               const assetScale = await this.resolveMptAssetScale(client, asset, ledgerVault, vaultState, mpt);
               amount = this.buildClawbackAmount(asset, vaultState.clawbackAmount, assetScale);
          }

          // Build transaction
          const tx: xrpl.VaultClawback = {
               TransactionType: 'VaultClawback',
               Account: wallet.address,
               VaultID: vaultState.selectedVaultId,
               Amount: amount,
               Holder: vaultState.holder,
          };

          return tx;
     }

     buildDeleteVaultTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, vault: any) {
          const tx: xrpl.VaultDelete = {
               TransactionType: 'VaultDelete',
               Account: wallet.address,
               VaultID: vault.selectedVaultId,
          };
          return tx;
     }

     private buildAssetSpecification(currency: any, mpt: any): any {
          const currencyCode = currency.currency || 'XRP';

          if (currencyCode === 'XRP') {
               // For XRP, use the XRP type
               return { currency: 'XRP' };
          } else if (currencyCode === 'MPT') {
               // For MPT, use MPTCurrency
               return {
                    mpt_issuance_id: mpt.mptIssuanceId || '',
               };
          } else {
               // For IOU, use IssuedCurrency
               return {
                    currency: this.utilsService.normalizeCurrencyCode(currencyCode),
                    issuer: currency.issuer || '',
               };
          }
     }

     async findSelectedVault(client: xrpl.Client, vaultState: any): Promise<any> {
          let vault = vaultState.existingVaults?.find((v: any) => (v.index || v.id) === vaultState.selectedVaultId);

          if (vault) {
               return vault;
          }

          if (!client) {
               throw new Error('Cannot fetch vault details - client not available');
          }

          try {
               vault = await this.xrplCacheService.getVaultInfo(client, vaultState.selectedVaultId);
               if (!vault) {
                    throw new Error('Selected vault not found');
               }
               return vault;
          } catch (error: any) {
               throw new Error(`Selected vault not found: ${error.message}`);
          }
     }

     private parseLedgerAmount(amount: any): number {
          if (amount === undefined || amount === null || amount === '') return 0;
          if (typeof amount === 'object' && amount.value !== undefined) {
               amount = amount.value;
          }
          const parsed = Number(amount);
          return Number.isFinite(parsed) ? parsed : 0;
     }

     private async getHolderShareBalance(client: xrpl.Client, shareMptId: string, holder: string): Promise<number> {
          if (!holder) return 0;
          try {
               const response = await this.xrplCacheService.getMptTokens(client, holder, shareMptId, true);
               const objects = (response as any)?.result?.account_objects ?? [];
               const share = objects.find((obj: any) => obj.LedgerEntryType === 'MPToken' && (obj.MPTokenIssuanceID || obj.mpt_issuance_id) === shareMptId);
               return this.parseLedgerAmount((share as any)?.MPTAmount || (share as any)?.balance || (share as any)?.Amount);
          } catch {
               return 0;
          }
     }

     private async resolveMptAssetScale(client: xrpl.Client, asset: any, ledgerVault: any, vaultState: any, mpt: any): Promise<number | null> {
          if (!asset?.mpt_issuance_id) return null;

          const candidates = [ledgerVault?.Scale, vaultState?.assetScale, mpt?.assetScale, mpt?.existingMpts?.find((entry: any) => entry.mpt_issuance_id === asset.mpt_issuance_id)?.AssetScale, mpt?.assetScaleCache?.get?.(asset.mpt_issuance_id)];

          let assetScale: number | null = null;
          for (const candidate of candidates) {
               const parsed = typeof candidate === 'number' ? candidate : Number(candidate);
               if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 15) {
                    assetScale = parsed;
                    break;
               }
          }

          if (assetScale === null) {
               assetScale = await this.mptUtilService.getMptAssetScale(client, asset.mpt_issuance_id);
          }

          ledgerVault.Scale = assetScale;
          vaultState.assetScale = assetScale;
          if (mpt) mpt.assetScale = assetScale;

          return assetScale;
     }

     private validateAmount(amount: string): void {
          if (!amount || parseFloat(amount) <= 0) {
               throw new Error('Invalid amount');
          }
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
               throw new Error('Unknown asset type for vault transaction');
          }
     }

     private buildAssetAmount(asset: any, amount: string, assetScale?: number | null): any {
          if (!amount || amount === '0') {
               return '0';
          }

          if (asset?.currency === 'XRP') {
               return xrpl.xrpToDrops(amount);
          }

          if (asset?.mpt_issuance_id) {
               const scale = typeof assetScale === 'number' && Number.isInteger(assetScale) ? assetScale : 0;
               return this.mptUtilService.convertToBaseUnits(amount, scale);
          }

          return amount.toString().trim().replace(/,/g, '');
     }

     private buildClawbackAmount(asset: any, amount: string, assetScale?: any): any {
          if (asset?.currency === 'XRP' || !asset) {
               return xrpl.xrpToDrops(amount);
          }
          if (!amount || amount === '0') {
               if (asset?.mpt_issuance_id) {
                    return { mpt_issuance_id: asset.mpt_issuance_id, value: '0' };
               }
               if (asset?.currency && asset.currency !== 'XRP') {
                    return { currency: asset.currency, issuer: asset.issuer, value: '0' };
               }
               return '0';
          }
          if (asset?.mpt_issuance_id) {
               const parsedScale = typeof assetScale === 'number' ? assetScale : Number(assetScale);
               const scale = Number.isInteger(parsedScale) && parsedScale >= 0 && parsedScale <= 15 ? parsedScale : 0;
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
               return {
                    currency: 'XRP',
                    value: xrpl.xrpToDrops(amount),
               };
          }
     }
}

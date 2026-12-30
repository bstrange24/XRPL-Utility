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

     buildCreateVaultTx(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, currency: any, vault: any, mpt: any) {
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

          const assetAmount = this.buildAssetAmount(asset, vault.amount || '0', mpt?.assetScale);

          const tx: xrpl.VaultCreate = {
               TransactionType: 'VaultCreate',
               Account: wallet.address,
               Asset: asset,
               Flags: flags,
               AssetsMaximum: assetAmount,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          if (vault.vaultStrategyFirstComeFirstServe) {
               tx.WithdrawalPolicy = xrpl.VaultWithdrawalPolicy.vaultStrategyFirstComeFirstServe;
          }

          if (vault.vaultMetaData) {
               tx.Data = this.encodeVaultMetadata(vault.vaultMetaData);
          }

          if (!('mpt_issuance_id' in asset) && asset.currency !== 'XRP' && vault.assetScale !== undefined && vault.assetScale !== null) {
               tx.Scale = vault.assetScale;
          }

          if (vault.mpTokenMetadata) {
               const hex = xrpl.convertStringToHex(vault.mpTokenMetadata);
               if (hex.length > 2048) throw new Error('Share metadata exceeds 1024 bytes');
               tx.MPTokenMetadata = hex;
          }

          if (vault.domainId) {
               if (!vault.tfVaultPrivate) {
                    throw new Error('A Domain ID can only be used with a private vault.');
               }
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
               if (redemption - subscription >= 946708560) throw new Error('Closed-ended vault interval must be less than 30 years.');
               if (redemption <= nowRipple) throw new Error('Redemption Date must be in the future.');
               if (redemption - subscription < 180) {
                    throw new Error('Redemption Date must be at least 3 minutes after the Subscription Date.');
               }
               tx.VaultKind = xrpl.VaultKind.vaultKindClosed;
               tx.SubscriptionDate = subscription;
               tx.RedemptionDate = redemption;
          }

          return tx;
     }

     async buildModifyVaultTx(wallet: xrpl.Wallet, client: xrpl.Client, env: PrepareTxEnvironmentResult, vault: any, mpt: any) {
          const tx: xrpl.VaultSet = {
               TransactionType: 'VaultSet',
               Account: wallet.address,
               VaultID: vault.selectedVaultId,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          if (vault.vaultMetaData) {
               tx.Data = this.encodeVaultMetadata(vault.vaultMetaData);
          }

          let selectedVault: any = null;
          if (vault.domainId || (vault.assetsMaximum !== undefined && vault.assetsMaximum !== null && String(vault.assetsMaximum).trim() !== '')) {
               selectedVault = await this.findSelectedVault(client, vault);
          }

          if (vault.assetsMaximum !== undefined && vault.assetsMaximum !== null && String(vault.assetsMaximum).trim() !== '') {
               const ledgerVault = selectedVault.result?.vault ?? selectedVault;
               const asset = ledgerVault.Asset || ledgerVault.SendMax;
               const assetScale = await this.resolveMptAssetScale(client, asset, ledgerVault, vault, mpt);
               tx.AssetsMaximum = this.buildAssetAmount(asset, String(vault.assetsMaximum).trim(), assetScale);
          }

          if (vault.domainId) {
               const ledgerVault = selectedVault.result?.vault ?? selectedVault;
               const flags = Number(ledgerVault.Flags ?? ledgerVault.flags ?? 0);
               if (!Number.isFinite(flags) || (flags & xrpl.VaultCreateFlags.tfVaultPrivate) === 0) {
                    throw new Error('A Domain ID can only be set on a private vault.');
               }
               tx.DomainID = vault.domainId;
          }

          if (!tx.Data && tx.AssetsMaximum === undefined && !tx.DomainID) throw new Error('Specify at least one vault change.');
          return tx;
     }

     async buildVaultDepositTx(wallet: xrpl.Wallet, client: xrpl.Client, env: any, vaultState: any): Promise<xrpl.VaultDeposit> {
          const selectedVault = await this.findSelectedVault(client, vaultState);
          const ledgerVault = selectedVault.result?.vault ?? selectedVault;
          const asset = ledgerVault.Asset || ledgerVault.SendMax;
          const amount = vaultState.vaultAmount;

          this.validateAmount(amount);

          // Build the amount
          const assetScale = await this.resolveMptAssetScale(client, asset, ledgerVault, vaultState, vaultState.mpt);
          const amountValue = this.buildAmount(asset, amount, assetScale);

          const tx: xrpl.VaultDeposit = {
               TransactionType: 'VaultDeposit',
               Account: wallet.classicAddress || wallet.address,
               VaultID: vaultState.selectedVaultId,
               Amount: amountValue,
          };

          return tx;
     }

     async buildVaultWithdrawTx(wallet: xrpl.Wallet, client: xrpl.Client, env: any, vaultState: any): Promise<xrpl.VaultWithdraw> {
          const selectedVault = await this.findSelectedVault(client, vaultState);
          const ledgerVault = selectedVault.result?.vault ?? selectedVault;
          const asset = ledgerVault.Asset || ledgerVault.SendMax;
          const amount = vaultState.vaultAmount;

          this.validateAmount(amount);

          // Build the amount
          const assetScale = await this.resolveMptAssetScale(client, asset, ledgerVault, vaultState, vaultState.mpt);
          const amountValue = this.buildAmount(asset, amount, assetScale);

          const tx: xrpl.VaultWithdraw = {
               TransactionType: 'VaultWithdraw',
               Account: wallet.classicAddress || wallet.address,
               VaultID: vaultState.selectedVaultId,
               Amount: amountValue,
          };

          if (vaultState.withdrawMode === 'shares') {
               const shareId = ledgerVault.ShareMPTID;
               if (!shareId) throw new Error('Vault share issuance ID is missing.');
               if (!/^[1-9]\d*$/.test(String(vaultState.vaultAmount))) throw new Error('Share withdrawal amount must be a positive integer number of shares.');
               tx.Amount = { mpt_issuance_id: shareId, value: String(vaultState.vaultAmount) };
          }
          if (vaultState.credentialIds?.length) {
               if (!vaultState.credentialIds.every((id: string) => /^[A-Fa-f0-9]{64}$/.test(id))) throw new Error('Credential IDs must be 64 hexadecimal characters.');
               (tx as any).CredentialIDs = vaultState.credentialIds;
          }
          if (vaultState.destinationTag !== undefined && vaultState.destinationTag !== '') {
               const tag = Number(vaultState.destinationTag);
               if (!Number.isInteger(tag) || tag < 0 || tag > 4294967295) throw new Error('Destination tag must be a UInt32.');
               (tx as any).DestinationTag = tag;
          }
          // Destination is optional and defaults to the sender
          if (vaultState.destination) {
               tx.Destination = vaultState.destination;
          }

          return tx;
     }

     async buildClawbackVaultTx(wallet: xrpl.Wallet, client: xrpl.Client, env: PrepareTxEnvironmentResult, currency: any, vaultState: any, mpt: any) {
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

          const mode = vaultState.clawbackMode || 'assets';
          if (!vaultState.holder || vaultState.holder === wallet.address) throw new Error('Choose a different holder account.');
          let amount: any;
          if (mode === 'shares') {
               if (ledgerVault.Owner !== wallet.address) throw new Error('Only the vault owner can claw back stranded shares.');
               if (!shareMptId || assetsTotal !== 0 || assetsAvailable !== 0) throw new Error('Share burn requires zero vault assets and an existing share issuance.');
               const balance = await this.getHolderShareBalance(client, shareMptId, vaultState.holder);
               if (balance <= 0) throw new Error('Holder has no vault shares.');
               amount = { mpt_issuance_id: shareMptId, value: '0' };
          } else if (mode === 'assets') {
               const issuer = asset?.issuer;
               // For MPT assets, the issuance issuer must be resolved from the issuance ledger object.
               if (!issuer) throw new Error('Asset issuer could not be verified. Resolve MPT issuance issuer before clawback.');
               if (issuer !== wallet.address) throw new Error('Only the vault asset issuer can claw back assets.');
               const scale = await this.resolveMptAssetScale(client, asset, ledgerVault, vaultState, mpt);
               amount = this.buildClawbackAmount(asset, vaultState.clawbackAmount, scale);
          } else throw new Error('Invalid clawback mode.');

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

     async buildDeleteVaultTx(wallet: xrpl.Wallet, client: xrpl.Client, env: PrepareTxEnvironmentResult, vault: any): Promise<xrpl.VaultDelete> {
          const response = await this.findSelectedVault(client, vault);
          const ledgerVault = response.result?.vault ?? response;
          // if (ledgerVault.Owner !== wallet.address) throw new Error('Only the vault owner can delete the vault.');
          if (this.parseLedgerAmount(ledgerVault.AssetsTotal) !== 0 || this.parseLedgerAmount(ledgerVault.AssetsAvailable) !== 0) throw new Error('Withdraw all assets before deletion.');

          // The ledger is authoritative for outstanding shares and other obligations.
          // A VaultDelete may still fail with tecHAS_OBLIGATIONS.
          const tx: xrpl.VaultDelete = {
               TransactionType: 'VaultDelete',
               Account: wallet.address,
               VaultID: vault.selectedVaultId,
          };

          if (vault.deletionMemo) (tx as any).MemoData = this.encodeVaultMetadata(vault.deletionMemo);

          return tx;
     }

     private encodeVaultMetadata(text: string): string {
          const hex = xrpl.convertStringToHex(text);
          if (!hex || hex.length > 512) throw new Error('Vault metadata must contain 1 to 256 bytes.');
          return hex;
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
          let vault = vaultState.existingVaults?.find((v: any) => String(v.index || v.id) === String(vaultState.selectedVaultId));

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

          const candidates = [mpt?.assetScaleCache?.get?.(asset.mpt_issuance_id), mpt?.existingMpts?.find((entry: any) => entry.mpt_issuance_id === asset.mpt_issuance_id || entry.MPTokenIssuanceID === asset.mpt_issuance_id)?.AssetScale, mpt?.mptIssuanceId === asset.mpt_issuance_id ? mpt?.assetScale : null];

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
          if (!amount || !/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(String(amount)) || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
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

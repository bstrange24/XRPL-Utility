// vault-delete.component.ts
import { ChangeDetectionStrategy, Component, computed, effect, inject, output, signal } from '@angular/core';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { AppConstants } from '../../../../core/app.constants';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { VaultViewModelService } from '../../../../services/vault/vault-view-model/vault-view-model.service';
import { VaultUtilService } from '../../../../services/vault/vault-util/vault-util.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';
import { XrplCacheService } from '../../../../services/xrpl-cache/xrpl-cache.service';

@Component({
     selector: 'app-vault-delete',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, LucideAngularModule, MatSlideToggleModule, SelectSearchDropdownComponent, NgIcon],
     templateUrl: './vault-delete.component.html',
     styleUrl: './vault-delete.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VaultDeleteComponent {
     public readonly vaultStoreService = inject(VaultStoreService);
     public readonly vaultUtilService = inject(VaultUtilService);
     public readonly viewModel = inject(VaultViewModelService);
     private readonly walletManager = inject(WalletManagerService);
     private readonly utilsService = inject(UtilsService);
     private readonly txEnvironmentService = inject(TxEnvironmentService);
     private readonly xrplCacheService = inject(XrplCacheService);

     readonly vaultDeletionObligations = signal<string[]>([]);
     readonly vaultDeletionCheckLoading = signal(false);
     readonly vaultDeletionCheckError = signal('');
     readonly vaultDeletionCheckedVaultId = signal<string | null>(null);
     private vaultDeletionCheckRequestVersion = 0;

     // Helper Items for Vault
     readonly vaultSelectorHelperItems = AppConstants.VAULT_SELECTOR_HELPER_ITEMS;
     readonly vaultSequenceHelperItems = AppConstants.VAULT_SEQUENCE_HELPER_ITEMS;
     readonly vaultOwnerHelperItems = AppConstants.VAULT_OWNER_HELPER_ITEMS;
     readonly vaultAmountHelperItems = AppConstants.VAULT_AMOUNT_HELPER_ITEMS;
     readonly vaultWithdrawalPolicyHelperItems = AppConstants.VAULT_WITHDRAWAL_POLICY_HELPER_ITEMS;
     readonly vaultFlagsHelperItems = AppConstants.VAULT_FLAGS_HELPER_ITEMS;
     readonly vaultShareMPTIDHelperItems = AppConstants.VAULT_SHARED_MPT_ID_HELPER_ITEMS;
     readonly vaultDataHelperItems = AppConstants.VAULT_DATA_HELPER_ITEMS;

     // UI Signals
     showVaultSelectorHelper = signal(false);
     showVaultSequenceHelper = signal(false);
     showVaultOwnerHelper = signal(false);
     showVaultAmountHelper = signal(false);
     showVaultWithdrawalPolicyHelper = signal(false);
     showVaultFlagsHelper = signal(false);
     showVaultShareMPTIDHelper = signal(false);
     showVaultDataHelper = signal(false);
     canDeleteVaultChange = output<boolean>();

     constructor() {
          effect(() => {
               this.canDeleteVaultChange.emit(this.canDeleteVault());
          });

          effect(() => {
               const activeTab = this.viewModel.activeTab();
               const vaultId = this.vaultStoreService.selectedVaultId();
               if (activeTab !== 'deleteVault') return;
               if (!vaultId) {
                    this.vaultDeletionCheckedVaultId.set(null);
                    this.vaultDeletionObligations.set([]);
                    this.vaultDeletionCheckError.set('');
                    this.vaultDeletionCheckLoading.set(false);
                    return;
               }
               if (this.vaultDeletionCheckedVaultId() !== vaultId) {
                    void this.checkVaultDeletionObligations(vaultId);
               }
          });
     }

     public get activeTab() {
          return this.viewModel.activeTab();
     }

     canDeleteVault = computed(() => {
          const hasSelection = !!this.vaultStoreService.selectedVaultId();
          const selectedVaultId = this.vaultStoreService.selectedVaultId();
          const checkIsComplete = this.vaultDeletionCheckedVaultId() === selectedVaultId;
          return hasSelection
               && checkIsComplete
               && !this.vaultDeletionCheckLoading()
               && this.vaultDeletionObligations().length === 0
               && !this.vaultDeletionCheckError();
     });

     public vaultItems() {
          const address = this.walletManager.getSelectedWallet()?.address || '';
          return this.vaultUtilService.vaultItems(this.vaultStoreService.existingVaults(), address);
     }

     public selectedVaultItem() {
          return this.vaultUtilService.selectedVaultItem(this.vaultItems(), this.vaultStoreService.selectedVaultId());
     }

     public getSelectedVault() {
          const selectedId = this.vaultStoreService.selectedVaultId();
          const vaults = this.vaultStoreService.existingVaults();

          if (!selectedId) return null;

          return vaults.find((v: any) => {
               // Use the vault ID (index) for matching
               return v.index === selectedId || v.id === selectedId;
          });
     }

     public selectedVaultAmount(): string {
          const vault = this.getSelectedVault();
          console.log('Selected vault for amount:', vault);

          if (!vault) return 'N/A';

          const asset = vault.Asset || vault.SendMax;
          const assetsMaximum = vault.AssetsMaximum;

          console.log('Asset:', asset);
          console.log('AssetsMaximum:', assetsMaximum);

          return this.vaultUtilService.formatVaultAmount(asset, assetsMaximum);
     }

     public selectedVaultAmountFull(): string {
          const vault = this.getSelectedVault();
          if (!vault) return 'N/A';

          const asset = vault.Asset || vault.SendMax;
          const assetsMaximum = vault.AssetsMaximum;

          const details = this.vaultUtilService.formatVaultAmountDetailed(asset, assetsMaximum);
          return details.fullDisplay;
     }

     public getAssetType(): string {
          const vault = this.getSelectedVault();
          return this.vaultUtilService.getAssetType(vault);
          // if (!vault) return 'Unknown';
          // const asset = vault.Asset || vault.SendMax;
          // if (!asset) return 'Unknown';
          // if (asset?.currency === 'XRP') return 'XRP';
          // if (asset?.mpt_issuance_id) return 'MPT';
          // if (asset?.currency && asset?.issuer) return 'IOU';
          // if (typeof asset === 'string') return 'XRP';
          // return 'Unknown';
     }

     public getAssetDetails(): { currency: string; issuer: string; mptId: string } {
          const vault = this.getSelectedVault();
          return this.vaultUtilService.getAssetDetails(vault);
          // if (!vault) return { currency: '', issuer: '', mptId: '' };
          // const asset = vault.Asset || vault.SendMax;
          // if (!asset) return { currency: '', issuer: '', mptId: '' };
          // if (asset?.currency === 'XRP') {
          //      return { currency: 'XRP', issuer: '', mptId: '' };
          // }
          // if (asset?.mpt_issuance_id) {
          //      return { currency: 'MPT', issuer: '', mptId: asset.mpt_issuance_id };
          // }
          // if (asset?.currency && asset?.issuer) {
          //      return { currency: this.utilsService.normalizeCurrencyCode(asset.currency), issuer: asset.issuer, mptId: '' };
          // }
          // return { currency: '', issuer: '', mptId: '' };
     }

     public selectedVaultOwner(): string {
          const vault = this.getSelectedVault();
          return this.vaultUtilService.getDisplayAddress(vault?.owner || vault?.Account || '');
     }

     public selectedVaultData(): string {
          const vault = this.getSelectedVault();
          if (!vault?.Data) return 'N/A';

          try {
               const decoded = this.vaultUtilService.decodeVaultData(vault.Data);
               return decoded || vault.Data;
          } catch {
               return vault.Data;
          }
     }

     public selectedVaultShareMPTID(): string {
          const vault = this.getSelectedVault();
          return vault?.ShareMPTID || 'N/A';
     }

     public selectedVaultWithdrawalPolicy(): number {
          const vault = this.getSelectedVault();
          return vault?.withdrawalPolicy ?? -1;
     }

     public selectedVaultFlags(): number {
          const vault = this.getSelectedVault();
          console.log('vault?.flags: ', vault?.flags);
          return vault?.flags ?? 0;
     }

     public getWithdrawalPolicyLabel(policy: number): string {
          switch (policy) {
               case 0:
                    return 'Standard (0)';
               case 1:
                    return 'First Come First Serve (1)';
               default:
                    return `Unknown (${policy})`;
          }
     }

     public getFlag(flag: number): string {
          switch (flag) {
               case 65536:
                    return 'Private Vault (65536)';
               case 131072:
                    return 'Share NonTransferable (131072)';
               case 0:
                    return 'Default (0)';
               default:
                    return `Unknown (${flag})`;
          }
     }

     public onVaultSelected(item: SelectItem | null) {
          if (!item?.id) {
               this.vaultStoreService.setField('selectedVaultId', null);
               this.vaultStoreService.setField('selectedVaultSequence', null);
               this.vaultDeletionCheckedVaultId.set(null);
               this.vaultDeletionObligations.set([]);
               this.vaultDeletionCheckError.set('');
               this.vaultDeletionCheckLoading.set(false);
               return;
          }

          // Find the vault by matching the ID
          const vault = this.vaultStoreService.existingVaults().find((v: any) => {
               const vaultId = v.index || v.id;
               return vaultId?.toString() === item.id;
          });

          if (vault) {
               // Store the vault ID (index) - this is the primary identifier
               const vaultId = vault.index || vault.id;
               console.log('Selected vault:', vault);
               console.log('Storing vault ID:', vaultId);

               this.vaultStoreService.setField('selectedVaultId', vaultId);
               this.vaultStoreService.setField('selectedVaultSequence', vault.VaultSequence || vault.Sequence);
               this.vaultDeletionCheckedVaultId.set(null);
               void this.checkVaultDeletionObligations(vaultId);
          }
     }

     private async checkVaultDeletionObligations(vaultId: string): Promise<void> {
          const requestVersion = ++this.vaultDeletionCheckRequestVersion;
          this.vaultDeletionCheckedVaultId.set(vaultId);
          this.vaultDeletionObligations.set([]);
          this.vaultDeletionCheckError.set('');
          this.vaultDeletionCheckLoading.set(true);

          try {
               const env = await this.txEnvironmentService.getValidatedEnvironment(true);
               if (!env?.client) throw new Error('Unable to connect to the XRP Ledger.');

               const vaultResult = await this.xrplCacheService.getVaultInfo(env.client, vaultId, true);
               const ledgerVault = vaultResult?.result?.vault ?? vaultResult?.vault ?? vaultResult?.result?.node ?? null;
               if (!ledgerVault) throw new Error('Unable to load the selected vault.');

               const obligations: string[] = [];
               const assetsAvailable = String(ledgerVault.AssetsAvailable ?? '0');
               const assetsTotal = String(ledgerVault.AssetsTotal ?? '0');
               if (this.isNonZeroAssetValue(assetsAvailable)) {
                    obligations.push(`Assets Available: ${assetsAvailable}`);
               }
               if (this.isNonZeroAssetValue(assetsTotal)) {
                    obligations.push(`Assets Total: ${assetsTotal}`);
               }

               const shareMptId = ledgerVault.ShareMPTID ?? ledgerVault.ShareMPTokenIssuanceID ?? ledgerVault.shareMPTID;
               if (shareMptId) {
                    let outstandingAmount = String(vaultResult?.result?.vault?.shares?.OutstandingAmount ?? '0');
                    if (outstandingAmount === '0') {
                         try {
                              const issuanceResult = await env.client.request({
                                   command: 'ledger_entry',
                                   mpt_issuance: String(shareMptId),
                                   ledger_index: 'validated',
                              } as any);
                              const issuance = (issuanceResult.result as any)?.node;
                              outstandingAmount = String(issuance?.OutstandingAmount ?? issuance?.OutstandingAmount?.value ?? '0');
                         } catch {}
                    }
                    if (this.isNonZeroAssetValue(outstandingAmount)) {
                         obligations.push(`Outstanding vault shares: ${outstandingAmount}`);
                    }
               }

               const pseudoAccount = ledgerVault.Account;
               const ownerAccount = ledgerVault.Owner;
               const matchingBrokers: any[] = [];

               if (ownerAccount) {
                    const ownerObjects = await this.xrplCacheService.getAccountObjects(env.client, String(ownerAccount), true);
                    for (const object of (ownerObjects.result?.account_objects ?? [])) {
                         if (object.LedgerEntryType === 'LoanBroker' && String(object.VaultID ?? '') === String(vaultId)) {
                              matchingBrokers.push(object);
                         }
                    }
               }

               if (pseudoAccount) {
                    const pseudoObjects = await this.xrplCacheService.getAccountObjects(env.client, String(pseudoAccount), true);
                    const pseudoObjectsList = pseudoObjects.result?.account_objects ?? [];
                    for (const object of pseudoObjectsList) {
                         if (object.LedgerEntryType === 'LoanBroker' && String(object.VaultID ?? '') === String(vaultId)) {
                              if (!matchingBrokers.some(broker => broker.index === object.index)) {
                                   matchingBrokers.push(object);
                              }
                         }
                    }
               }

               if (matchingBrokers.length > 0) {
                    for (const broker of matchingBrokers) {
                         obligations.push(`Loan Broker attached to vault: ${broker.index || broker.LoanBrokerID || 'unknown broker ID'}`);
                    }

                    for (const broker of matchingBrokers) {
                         const brokerId = broker.index || broker.LoanBrokerID;
                         if (!brokerId) continue;
                         const brokerObjects = await env.client.request({
                              command: 'account_objects',
                              account: broker.Account || pseudoAccount,
                              ledger_index: 'validated',
                         } as any);
                         const loans = (((brokerObjects as any).result?.account_objects ?? []) as any[]).filter((object: any) =>
                              object.LedgerEntryType === 'Loan' && String(object.LoanBrokerID ?? '') === String(brokerId));
                         if (loans.length > 0) {
                              obligations.push(`Loan Broker ${brokerId} has ${loans.length} active loan${loans.length === 1 ? '' : 's'}`);
                         }
                    }
               }

               if (requestVersion !== this.vaultDeletionCheckRequestVersion || this.vaultStoreService.selectedVaultId() !== vaultId) return;
               this.vaultDeletionObligations.set(obligations);
          } catch (error) {
               if (requestVersion !== this.vaultDeletionCheckRequestVersion || this.vaultStoreService.selectedVaultId() !== vaultId) return;
               this.vaultDeletionCheckError.set(error instanceof Error ? error.message : 'Unable to check vault deletion obligations.');
          } finally {
               if (requestVersion === this.vaultDeletionCheckRequestVersion && this.vaultStoreService.selectedVaultId() === vaultId) {
                    this.vaultDeletionCheckLoading.set(false);
               }
          }
     }

     private isNonZeroAssetValue(value: string): boolean {
          const normalized = value.trim();
          if (!normalized) return false;
          return !/^[-+]?0(?:\.0+)?$/.test(normalized);
     }

     // Toggle Methods
     toggleVaultSelectorHelper() {
          this.showVaultSelectorHelper.set(!this.showVaultSelectorHelper());
     }

     toggleVaultSequenceHelper() {
          this.showVaultSequenceHelper.set(!this.showVaultSequenceHelper());
     }

     toggleVaultOwnerHelper() {
          this.showVaultOwnerHelper.set(!this.showVaultOwnerHelper());
     }

     toggleVaultAmountHelper() {
          this.showVaultAmountHelper.set(!this.showVaultAmountHelper());
     }

     toggleVaultWithdrawalPolicyHelper() {
          this.showVaultWithdrawalPolicyHelper.set(!this.showVaultWithdrawalPolicyHelper());
     }

     toggleVaultFlagsHelper() {
          this.showVaultFlagsHelper.set(!this.showVaultFlagsHelper());
     }

     toggleVaultShareMPTIDHelper() {
          this.showVaultShareMPTIDHelper.set(!this.showVaultShareMPTIDHelper());
     }

     toggleVaultDataHelper() {
          this.showVaultDataHelper.set(!this.showVaultDataHelper());
     }

     resetValidationState() {
          // The Vault store reset clears delete-tab selection state.
     }
}

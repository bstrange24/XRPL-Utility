import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { MptValidatorService } from '../../../../services/shared/validators/mpt/mpt-validator/mpt-validator.service';
import { TagValidatorService } from '../../../../services/shared/validators/tag-validator/tag-validator.service';
import { TransactionDropdownService } from '../../../../services/transaction-dropdown/transaction-dropdown.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import * as xrpl from 'xrpl';
import { AppConstants } from '../../../../core/app.constants';
import { UriValidatorService } from '../../../../services/shared/validators/uri-validator/uri-validator.service';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { JsonEditorComponent } from '../../../shared/json-editor/json-editor.component';
import { VaultViewModelService } from '../../../../services/vault/vault-view-model/vault-view-model.service';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { DomainIdValidatorService } from '../../../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { VaultUtilService } from '../../../../services/vault/vault-util/vault-util.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { TransactionOptionsSectionComponent } from '../../../shared/transaction-options-section/transaction-options-section.component';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';

@Component({
     selector: 'app-vault-set',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent, InputIconsComponent, TransactionOptionsSectionComponent],
     templateUrl: './vault-set.component.html',
     styleUrl: './vault-set.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VaultSetComponent {
     @ViewChild('jsonEditor') jsonEditor!: JsonEditorComponent;

     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly mptStoreService = inject(MptStoreService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly transactionDropdownService = inject(TransactionDropdownService);
     public readonly mptUtilService = inject(MptUtilService);
     public readonly utilsService = inject(UtilsService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly tagValidatorService = inject(TagValidatorService);
     public readonly amountValidatorService = inject(AmountValidatorService);
     public readonly mptValidatorService = inject(MptValidatorService);
     public readonly copyUtilService = inject(CopyUtilService);
     public readonly uriValidatorService = inject(UriValidatorService);
     public readonly vaultStoreService = inject(VaultStoreService);
     public readonly mptValidator = inject(MptValidatorService);
     public readonly vaultViewModelService = inject(VaultViewModelService);
     public readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     public readonly domainIdValidatorService = inject(DomainIdValidatorService);
     public readonly vaultUtilService = inject(VaultUtilService);
     public readonly walletsUtilService = inject(WalletsUtilService);
     public readonly walletManagerService = inject(WalletManagerService);
     permissionedDomainItems = input<SelectItem[]>([]);
     selectedPermissionedDomainItem = computed(() => {
          const domainId = this.vaultStoreService.domainId();
          return this.permissionedDomainItems().find(item => item.id === domainId) ?? null;
     });

     // Helper Items
     readonly vaultSelectorHelperItems = AppConstants.VAULT_SELECTOR_HELPER_ITEMS;
     readonly vaultSequenceHelperItems = AppConstants.VAULT_SEQUENCE_HELPER_ITEMS;
     readonly vaultOwnerHelperItems = AppConstants.VAULT_OWNER_HELPER_ITEMS;
     readonly vaultAmountHelperItems = AppConstants.VAULT_AMOUNT_HELPER_ITEMS;
     readonly vaultWithdrawalPolicyHelperItems = AppConstants.VAULT_WITHDRAWAL_POLICY_HELPER_ITEMS;
     readonly vaultFlagsHelperItems = AppConstants.VAULT_FLAGS_HELPER_ITEMS;
     readonly vaultShareMPTIDHelperItems = AppConstants.VAULT_SHARED_MPT_ID_HELPER_ITEMS;
     readonly vaultDataHelperItems = AppConstants.VAULT_DATA_HELPER_ITEMS;
     readonly uriHelperItems = AppConstants.URI_HELPER_ITEMS;
     readonly assetsMaximumHelperItems = AppConstants.ASSETS_MAXIMUM_HELPER_ITEMS;
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     readonly domainIdHelperItems = AppConstants.DOMAIN_ID_HELPER_ITEMS;

     private readonly optionsHasError = signal(false);
     private readonly optionsErrorMsg = signal('');
     private readonly optionsErrors = signal<string[]>([]);

     // UI Signals
     showVaultSelectorHelper = signal(false);
     showVaultSequenceHelper = signal(false);
     showVaultOwnerHelper = signal(false);
     showVaultAmountHelper = signal(false);
     showVaultWithdrawalPolicyHelper = signal(false);
     showVaultFlagsHelper = signal(false);
     showVaultShareMPTIDHelper = signal(false);
     showVaultDataHelper = signal(false);
     showUriHelper = signal(false);
     showOptionalFieldsHelper = signal(false);
     showAssetsMaximumHelper = signal(false);
     showDomainIdHelper = signal(false);
     isFocused = signal(false);
     isFocusedAssetScale = signal(false);
     private isVaultSelectorTouched = signal(false);
     private isFormDirty = signal(false);
     private vaultSearchQuery = signal('');
     private vaultSearchInteracted = signal(false);
     private isVaultSearchValid = signal(true);
     private permissionedDomainSearchQuery = signal('');
     private permissionedDomainInteracted = signal(false);
     private isPermissionedDomainSearchValid = signal(true);
     private originalVaultMetadata = signal('');
     private originalDomainId = signal('');

     handleVaultSearchQueryChange(query: string) {
          const trimmed = query?.trim() ?? '';
          this.vaultSearchQuery.set(trimmed);
          this.vaultSearchInteracted.set(trimmed.length > 0);
     }

     onVaultSearchValidationChange(isValid: boolean) {
          this.isVaultSearchValid.set(isValid);
     }

     handlePermissionedDomainSearchQueryChange(query: string) {
          const trimmed = query?.trim() ?? '';
          this.permissionedDomainSearchQuery.set(trimmed);
          this.permissionedDomainInteracted.set(trimmed.length > 0);
     }

     onPermissionedDomainSearchValidationChange(isValid: boolean) {
          this.isPermissionedDomainSearchValid.set(isValid);
     }

     // Outputs
     canModifyVaultChange = output<boolean>();
     validationErrorsChange = output<string[]>();
     performAction = output<void>();
     clearFields = output<void>();

     constructor() {
          // Emit overall validation status whenever relevant signals change
          effect(() => {
               this.canModifyVaultChange.emit(this.canModifyVault());
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });
     }

     public get activeTab() {
          return this.vaultViewModelService.activeTab();
     }

     // Vault Selection
     public vaultItems() {
          const address = this.walletManagerService.getSelectedWallet()?.address || '';
          return this.vaultUtilService.vaultItems(this.vaultStoreService.existingVaults(), address, 'modify');
     }

     public selectedVaultItem() {
          return this.vaultUtilService.selectedVaultItem(this.vaultItems(), this.vaultStoreService.selectedVaultId());
     }

     public getSelectedVault() {
          const selectedId = this.vaultStoreService.selectedVaultId();
          const vaults = this.vaultStoreService.existingVaults();

          if (!selectedId) return null;

          return vaults.find((v: any) => {
               const vaultId = v.index || v.id;
               return vaultId === selectedId;
          });
     }

     public onVaultSelected(item: SelectItem | null) {
          this.isVaultSelectorTouched.set(true);
          this.isFormDirty.set(true);

          if (!item?.id) {
               this.vaultSearchQuery.set('');
               this.vaultSearchInteracted.set(false);
               this.vaultStoreService.setField('selectedVaultId', null);
               this.vaultStoreService.setField('selectedVaultSequence', null);
               this.vaultStoreService.setField('vaultMetaData', '');
               this.vaultStoreService.setField('assetsMaximum', '');
               this.vaultStoreService.setField('domainId', '');
               this.permissionedDomainStoreService.setField('domainId', '');
               this.originalVaultMetadata.set('');
               this.originalDomainId.set('');
               this.isFormDirty.set(false);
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
               this.vaultStoreService.setField('selectedVaultId', vaultId);
               this.vaultStoreService.setField('selectedVaultSequence', vault.VaultSequence || vault.Sequence);

               let metadata = '';
               if (vault.data) {
                    try {
                         const decoded = this.vaultUtilService.decodeVaultData(vault.data);
                         metadata = decoded;
                    } catch {
                         metadata = vault.data;
                    }
               } else if (vault.Data) {
                    try {
                         metadata = this.vaultUtilService.decodeVaultData(vault.Data);
                    } catch {
                         metadata = vault.Data;
                    }
               }
               this.vaultStoreService.setField('vaultMetaData', metadata);
               this.originalVaultMetadata.set(metadata);
               this.vaultStoreService.setField('assetsMaximum', '');

               const domainId = vault.DomainID || vault.domainId || '';
               this.vaultStoreService.setField('domainId', domainId);
               this.permissionedDomainStoreService.setField('domainId', domainId);
               this.originalDomainId.set(domainId);

               // Store the current assets maximum for reference
               if (vault.AssetsMaximum) {
                    this.vaultStoreService.setField('currentAssetsMaximum', vault.AssetsMaximum);
               }
               this.isFormDirty.set(false);
          }
     }

     onFieldChange(field: string) {
          this.isFormDirty.set(true);
     }

     // Getters for selected vault details
     public selectedVaultOwner(): string {
          const vault = this.getSelectedVault();
          return this.walletsUtilService.getDisplayAddress(vault?.owner || vault?.Account || '');
     }

     public selectedVaultAmount(): string {
          const vault = this.getSelectedVault();
          if (!vault) return 'N/A';
          const asset = vault.Asset || vault.SendMax;
          return this.vaultUtilService.formatVaultAmount(asset, vault.AssetsMaximum);
     }

     public getAssetType(): string {
          const vault = this.getSelectedVault();
          if (!vault) return 'Unknown';
          const asset = vault.Asset || vault.SendMax;
          if (!asset) return 'Unknown';

          if (asset?.currency === 'XRP') return 'XRP';
          if (asset?.mpt_issuance_id) return 'MPT';
          if (asset?.currency && asset?.issuer) return 'IOU';
          if (typeof asset === 'string') return 'XRP';
          return 'Unknown';
     }

     public getCurrentAssetsTotal(): string {
          const vault = this.getSelectedVault();
          if (!vault) return '0';
          const total = vault.AssetsTotal || '0';
          const asset = vault.Asset || vault.SendMax;
          // XRP vault totals are stored in drops while the user enters XRP
          if ((asset === 'XRP' || asset?.currency === 'XRP') && /^\d+$/.test(total)) {
               return String(xrpl.dropsToXrp(total));
          }
          return total;
     }

     // Form field accessors
     get vaultMetaData() {
          return this.vaultStoreService.vaultMetaData();
     }

     set vaultMetaData(value: string) {
          this.vaultStoreService.setField('vaultMetaData', value);
          this.isFormDirty.set(true);
     }

     vaultMetadataByteLength = computed(() => {
          const metadata = this.vaultStoreService.vaultMetaData() ?? '';
          if (!metadata) return 0;

          try {
               return new TextEncoder().encode(metadata).length;
          } catch {
               return metadata.length;
          }
     });

     vaultMetadataError = computed(() => {
          const metadata = this.vaultStoreService.vaultMetaData()?.trim() ?? '';
          if (!metadata) return '';

          const length = this.vaultMetadataByteLength();
          if (length > 256) {
               return `Vault metadata exceeds the 256 byte limit (currently ${length} bytes).`;
          }

          return '';
     });

     get assetsMaximum() {
          return this.vaultStoreService.assetsMaximum();
     }

     set assetsMaximum(value: string) {
          this.vaultStoreService.setField('assetsMaximum', value);
          this.isFormDirty.set(true);
     }

     get domainId() {
          return this.vaultStoreService.domainId();
     }

     set domainId(value: string) {
          this.vaultStoreService.setField('domainId', value);
     }

     onPermissionedDomainSelected(item: SelectItem | null): void {
          this.domainId = item?.id ?? '';
     }

     // Validation
     canModifyVault = computed(() => {
          const hasVaultSelected = !!this.vaultStoreService.selectedVaultId();
          if (!hasVaultSelected) return false;

          const hasMetaDataChange = (this.vaultStoreService.vaultMetaData() ?? '') !== this.originalVaultMetadata();
          const hasAssetsMaximumChange = !!this.vaultStoreService.assetsMaximum()?.trim();
          const hasDomainIdChange = (this.vaultStoreService.domainId() ?? '') !== this.originalDomainId();
          if (!hasMetaDataChange && !hasAssetsMaximumChange && !hasDomainIdChange) return false;

          if (this.isFormDirty() || hasMetaDataChange || hasAssetsMaximumChange || hasDomainIdChange) {
               const hasMetaData = !!this.vaultStoreService.vaultMetaData()?.trim();
               const hasAssetsMaximum = hasAssetsMaximumChange;
               const hasDomainId = !!this.vaultStoreService.domainId()?.trim();

               if (hasMetaDataChange && !hasMetaData) {
                    return false;
               }
               if (hasDomainIdChange && !hasDomainId) {
                    return false;
               }

               // Validate assets maximum if provided
               if (hasAssetsMaximum) {
                    const amount = this.vaultStoreService.assetsMaximum();
                    if (this.amountValidatorService.isVaultAmountInvalid('assetsMaximum')) {
                         return false;
                    }
                    // Check if the new maximum is valid (not less than current total unless 0)
                    const currentTotal = this.getCurrentAssetsTotal();
                    const newMax = parseFloat(amount);
                    const currentTotalNum = parseFloat(currentTotal);
                    if (!isNaN(newMax) && !isNaN(currentTotalNum) && newMax < currentTotalNum && newMax !== 0) {
                         return false;
                    }
               }

               // Validate domain ID if provided
               if (hasDomainIdChange && hasDomainId) {
                    if (this.domainIdValidatorService.hasInvalidDomainId()) {
                         return false;
                    }
               }

               // Validate metadata if provided
               if (hasMetaData) {
                    if (this.vaultMetadataError()) {
                         return false;
                    }
               }
          }

          return true;
     });

     validationErrorMessages = computed(() => {
          const errors: string[] = [];

          if (this.vaultMetadataError()) {
               errors.push(this.vaultMetadataError());
          }

          if (this.vaultSearchInteracted() && this.vaultSearchQuery() && !this.isVaultSearchValid()) {
               errors.push('No matching vault found.');
          }
          if (this.permissionedDomainInteracted() && this.permissionedDomainSearchQuery() && !this.isPermissionedDomainSearchValid()) {
               errors.push('No matching Permissioned Domain found.');
          }

          if (this.isVaultSelectorTouched() && !this.vaultStoreService.selectedVaultId()) {
               errors.push('Please select a vault to modify.');
          }

          const hasMetaDataChange = (this.vaultStoreService.vaultMetaData() ?? '') !== this.originalVaultMetadata();
          const hasAssetsMaximumChange = !!this.vaultStoreService.assetsMaximum()?.trim();
          const hasDomainIdChange = (this.vaultStoreService.domainId() ?? '') !== this.originalDomainId();

          if (hasMetaDataChange || hasAssetsMaximumChange || hasDomainIdChange) {
               const hasMetaData = !!this.vaultStoreService.vaultMetaData()?.trim();
               const hasAssetsMaximum = hasAssetsMaximumChange;
               const hasDomainId = !!this.vaultStoreService.domainId()?.trim();

               if (hasMetaDataChange && !hasMetaData) {
                    errors.push('Vault metadata cannot be cleared; enter a replacement value or restore the original value.');
               }
               if (hasDomainIdChange && !hasDomainId) {
                    errors.push('Domain ID cannot be cleared; select a replacement domain or restore the original value.');
               }

               if (hasAssetsMaximum) {
                    const amount = this.vaultStoreService.assetsMaximum();
                    if (this.amountValidatorService.isVaultAmountInvalid('assetsMaximum')) {
                         errors.push('Invalid amount format for maximum assets.');
                    }
                    const currentTotal = this.getCurrentAssetsTotal();
                    const newMax = parseFloat(amount);
                    const currentTotalNum = parseFloat(currentTotal);
                    if (!isNaN(newMax) && !isNaN(currentTotalNum) && newMax < currentTotalNum && newMax !== 0) {
                         errors.push('Maximum asset amount cannot be less than current total unless set to 0.');
                    }
               }

               if (hasDomainIdChange && hasDomainId && this.domainIdValidatorService.hasInvalidDomainId()) {
                    errors.push('Invalid Domain ID format. Must be a valid hex string.');
               }
          } else if (this.isFormDirty()) {
               errors.push('At least one field must be modified.');
          }

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     // Toggle helper methods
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

     toggleUriHelper() {
          this.showUriHelper.update(v => !v);
     }

     toggleOptionalFieldsHelper() {
          this.showOptionalFieldsHelper.set(!this.showOptionalFieldsHelper());
     }

     toggleAssetsMaximumHelper() {
          this.showAssetsMaximumHelper.set(!this.showAssetsMaximumHelper());
     }

     toggleDomainIdHelper() {
          this.showDomainIdHelper.set(!this.showDomainIdHelper());
     }

     resetValidationState() {
          this.isVaultSelectorTouched.set(false);
          this.isFormDirty.set(false);
     }

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
          this.optionsHasError.set(validation.hasError);
          this.optionsErrorMsg.set(validation.message || '');
          this.optionsErrors.set(validation.errors || []);
     }

     clearField(field: 'vaultMetaData' | 'assetsMaximum' | 'domainId') {
          this.vaultStoreService.setField(field, '');
     }
}

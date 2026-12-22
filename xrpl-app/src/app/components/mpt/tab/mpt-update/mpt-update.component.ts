import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, ViewChild } from '@angular/core';
import { JsonEditorComponent } from '../../../shared/json-editor/json-editor.component';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptTransactionViewModelService } from '../../../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { MptValidatorService } from '../../../../services/shared/validators/mpt/mpt-validator/mpt-validator.service';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { AppConstants } from '../../../../core/app.constants';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { MptConfidentialKeyStoreService } from '../../../../services/mpt/mpt-confidential-key-store/mpt-confidential-key-store.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { DomainIdValidatorService } from '../../../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';
import * as xrpl from 'xrpl';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TransactionOptionsSectionComponent } from '../../../shared/transaction-options-section/transaction-options-section.component';

@Component({
     selector: 'app-mpt-update',
     imports: [CommonModule, FormsModule, FocusBorderDirective, LucideAngularModule, JsonEditorComponent, NgIcon, InputIconsComponent, SelectSearchDropdownComponent, FieldHelperComponent, TransactionOptionsSectionComponent],
     templateUrl: './mpt-update.component.html',
     styleUrl: './mpt-update.component.css',
})
export class MptUpdateComponent {
     @ViewChild('jsonEditor') jsonEditor!: JsonEditorComponent;

     private readonly themeService = inject(ThemeService);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });

     public readonly txUiService = inject(TransactionUiService);
     public readonly mptStoreService = inject(MptStoreService);
     public readonly viewModel = inject(MptTransactionViewModelService);
     public readonly mptUtil = inject(MptUtilService);
     public readonly mptValidator = inject(MptValidatorService);
     public readonly amountValidatorService = inject(AmountValidatorService);
     public readonly utilsService = inject(UtilsService);
     public readonly confidentialKeyStore = inject(MptConfidentialKeyStoreService);
     public readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     public readonly domainIdValidatorService = inject(DomainIdValidatorService);
     private readonly copyUtil = inject(CopyUtilService);
     readonly generatedIssuerPrivateKey = signal('');
     readonly generatedAuditorPrivateKey = signal('');
     readonly issuerPrivateKeyInput = signal('');
     readonly auditorPrivateKeyInput = signal('');
     readonly keyImportError = signal('');
     readonly issuerEncryptionKeyError = computed(() => {
          const key = this.issuerEncryptionKey.trim();
          return key && !/^0[23][A-Fa-f0-9]{64}$/.test(key) ? 'IssuerEncryptionKey must be a valid 33-byte compressed public key (66 hex characters).' : '';
     });
     readonly auditorEncryptionKeyError = computed(() => {
          const key = this.auditorEncryptionKey.trim();
          return key && !/^0[23][A-Fa-f0-9]{64}$/.test(key) ? 'AuditorEncryptionKey must be a valid 33-byte compressed public key (66 hex characters).' : '';
     });
     readonly issuerPrivateKeyError = computed(() => {
          const key = this.issuerPrivateKeyInput().trim();
          return key && !/^[A-Fa-f0-9]{64}$/.test(key) ? 'Issuer private key must be 32 bytes (64 hex characters).' : '';
     });
     readonly auditorPrivateKeyError = computed(() => {
          const key = this.auditorPrivateKeyInput().trim();
          return key && !/^[A-Fa-f0-9]{64}$/.test(key) ? 'Auditor private key must be 32 bytes (64 hex characters).' : '';
     });

     // Pass these from parent if needed
     readonly metadataByteLength = input.required<number>();
     readonly metadataIsValid = input.required<boolean>();
     readonly permissionedDomainItems = input<SelectItem[]>([]);
     selectedPermissionedDomainItem = computed(() => {
          const domainId = this.permissionedDomainStoreService.domainId();
          return this.permissionedDomainItems().find(item => item.id === domainId) ?? null;
     });

     // Outputs
     canCreateMptChange = output<boolean>();
     validationErrorsChange = output<string[]>();

     // Preset values for quick selection
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     readonly assetScalePresets = AppConstants.ASSET_SCALE_PRESETS;
     readonly tokenCountPresets = AppConstants.MPT_TOKEN_COUNT_PRESETS;
     readonly transferFeePresets = AppConstants.TRANSFER_RATE_PRESETS;
     readonly transferFeeHelperItems = AppConstants.TRANSFER_FEE_HELPER_ITEMS;
     readonly assetScaleHelperItems = AppConstants.ASSET_SCALE_HELPER_ITEMS;
     readonly mptMetadataHelperItems = AppConstants.MPT_META_DATA_HELPER;
     readonly mptMaxTokenHelperItems = AppConstants.MPT_MAX_TOKEN_HELPER;
     readonly domainIdHelperItems = AppConstants.DOMAIN_ID_HELPER_ITEMS;
     hoveredCapability: number | null = null;

     private readonly optionsHasError = signal(false);
     private readonly optionsErrorMsg = signal('');
     private readonly optionsErrors = signal<string[]>([]);

     showAssetScaleHelper = signal(false);
     showTransferFeeHelper = signal(false);
     showMptMetadataHelper = signal(false);
     showMaxTokensHelper = signal(false);
     showDomainIdHelper = signal(false);
     showOptionalFieldsHelper = signal(false);
     isFocused = signal(false);
     isFocusedTokenCount = signal(false);
     isFocusedAssetScale = signal(false);
     isFocusedTransferFee = signal(false);
     readonly mptSearchQuery = signal('');
     readonly domainSearchQuery = signal('');

     readonly capabilityOptions = [
          { value: 0x00000004, key: 'canLock', label: 'Set MPTCanLock', hex: '0x00000004', description: 'Enable locking balances individually and globally.' },
          { value: 0x00000008, key: 'requireAuth', label: 'Set MPTRequireAuth', hex: '0x00000008', description: 'Require issuer authorization for holders.' },
          { value: 0x00000010, key: 'canEscrow', label: 'Set MPTCanEscrow', hex: '0x00000010', description: 'Allow holders to place balances in escrow.' },
          { value: 0x00000020, key: 'canTrade', label: 'Set MPTCanTrade', hex: '0x00000020', description: 'Allow holders to trade balances on the DEX.' },
          { value: 0x00000040, key: 'canTransfer', label: 'Set MPTCanTransfer', hex: '0x00000040', description: 'Allow tokens to be transferred to other accounts.' },
          { value: 0x00000080, key: 'canClawback', label: 'Set MPTCanClawback', hex: '0x00000080', description: 'Allow the issuer to claw back tokens.' },
          { value: 0x00000100, key: 'canHoldConfidentialBalance', label: 'Set MPTCanHoldConfidentialBalance', hex: '0x00000100', description: 'Enable confidential balances (ConfidentialTransfer).' },
     ];

     readonly immutableOptions = [
          { value: 0x00000002, key: 'canLock', label: 'MPTCanLock immutable', hex: '0x00000002', description: 'Make the lock capability permanently immutable.' },
          { value: 0x00000004, key: 'requireAuth', label: 'MPTRequireAuth immutable', hex: '0x00000004', description: 'Make the authorization requirement immutable.' },
          { value: 0x00000008, key: 'canEscrow', label: 'MPTCanEscrow immutable', hex: '0x00000008', description: 'Make the escrow capability immutable.' },
          { value: 0x00000010, key: 'canTrade', label: 'MPTCanTrade immutable', hex: '0x00000010', description: 'Make the trading capability immutable.' },
          { value: 0x00000020, key: 'canTransfer', label: 'MPTCanTransfer immutable', hex: '0x00000020', description: 'Make the transfer capability immutable.' },
          { value: 0x00000040, key: 'canClawback', label: 'MPTCanClawback immutable', hex: '0x00000040', description: 'Make the clawback capability immutable.' },
          { value: 0x00000080, key: 'canHoldConfidentialBalance', label: 'MPTCanHoldConfidentialBalance immutable', hex: '0x00000080', description: 'Make the confidential-balance capability immutable.' },
          { value: 0x00010000, key: 'metadata', label: 'MPTokenMetadata immutable', hex: '0x00010000', description: 'Prevent metadata from ever changing again.' },
          { value: 0x00020000, key: 'transferFee', label: 'TransferFee immutable', hex: '0x00020000', description: 'Prevent the transfer fee from ever changing again.' },
     ];

     constructor() {
          effect(() => {
               this.canCreateMptChange.emit(this.canUpdateMpt());
               this.validationErrorsChange.emit(this.updateValidationErrors());
          });
     }

     public canUpdateMpt(): boolean {
          if (!this.mptStoreService.mptIssuanceId()) return false;

          if (this.permissionedDomainStoreService.domainId() && this.domainIdValidatorService.hasInvalidDomainId()) {
               return false;
          }

          const hasUpdate = this.updateMetadataEnabled || this.updateTransferFeeEnabled || !!this.issuerEncryptionKey.trim() || !!this.auditorEncryptionKey.trim() || this.mptStoreService.updateCapabilityFlags() !== 0 || this.mptStoreService.immutableFlags() !== 0;
          if (!hasUpdate) return false;

          if (this.updateMetadataEnabled) {
               if (!this.mptValidator.isMetadataValid()) return false;
               if (this.viewModel.metadataByteLength() > 1024) return false;
          }

          if (this.updateTransferFeeEnabled && this.mptValidator.isTransferFeeInvalid()) {
               return false;
          }
          if (this.updateTransferFeeEnabled && Number(this.mptStoreService.transferFee() ?? 0) !== 0 && this.willEnableConfidentialBalance()) {
               return false;
          }
          if (this.updateValidationErrors().length > 0) return false;

          return true;
     }

     public updateValidationErrors(): string[] {
          const errors: string[] = [];

          const mptQuery = this.mptSearchQuery().trim();
          if (mptQuery) {
               const matches = this.viewModel.updateMptItems().some(item => item.id === mptQuery || item.display.toLowerCase().includes(mptQuery.toLowerCase()) || (item.secondary?.toLowerCase().includes(mptQuery.toLowerCase()) ?? false));
               if (!matches) errors.push('Selected MPT not found among MPTs issued by this wallet.');
          }

          const domainQuery = this.domainSearchQuery().trim();
          if (domainQuery) {
               const matches = this.permissionedDomainItems().some(item => item.id === domainQuery || item.display.toLowerCase().includes(domainQuery.toLowerCase()) || (item.secondary?.toLowerCase().includes(domainQuery.toLowerCase()) ?? false));
               if (!matches) errors.push('Selected Permissioned Domain was not found for this wallet.');
          }

          if (this.permissionedDomainStoreService.domainId() && this.domainIdValidatorService.hasInvalidDomainId()) {
               errors.push('Domain ID must be a valid hex string with an even number of characters.');
          }

          if (this.updateMetadataEnabled) {
               const metadataError = this.mptValidator.getMetadataErrorMessage();
               if (metadataError) errors.push(`Metadata: ${metadataError}`);
               if (this.viewModel.metadataByteLength() > 1024) {
                    errors.push(`Metadata exceeds 1024 byte limit (current: ${this.viewModel.metadataByteLength()} bytes)`);
               }
          }

          if (this.updateTransferFeeEnabled) {
               const feeError = this.mptValidator.getTransferFeeErrorMessage();
               if (feeError) errors.push(feeError);
               if (Number(this.mptStoreService.transferFee() ?? 0) !== 0 && this.willEnableConfidentialBalance()) {
                    errors.push('TransferFee must be 0 when MPT confidential balances are enabled.');
               }
          }

          if (this.willEnableConfidentialBalance() && !this.updateTransferFeeEnabled) {
               const issuance = this.selectedIssuance();
               const effectiveTransferFee = Number(issuance?.TransferFee ?? 0);
               if (effectiveTransferFee !== 0) errors.push('Set TransferFee to 0 in this transaction before enabling confidential balances.');
          }

          const hasUpdate = this.updateMetadataEnabled || this.updateTransferFeeEnabled || !!this.issuerEncryptionKey.trim() || !!this.auditorEncryptionKey.trim() || this.mptStoreService.updateCapabilityFlags() !== 0 || this.mptStoreService.immutableFlags() !== 0;
          if (this.mptStoreService.mptIssuanceId() && !hasUpdate) {
               errors.push('Enable at least one field, capability, or immutable option.');
          }

          const issuerKey = this.issuerEncryptionKey.trim();
          const auditorKey = this.auditorEncryptionKey.trim();
          if (this.keyImportError()) errors.push(this.keyImportError());
          const issuance = this.selectedIssuance();
          const enablesConfidential = (this.mptStoreService.updateCapabilityFlags() & 0x00000100) !== 0;
          const isConfidential = !!issuance && (Number(issuance.Flags) & 0x00000080) !== 0;

          if (issuerKey && !/^0[23][A-Fa-f0-9]{64}$/.test(issuerKey)) {
               errors.push('IssuerEncryptionKey must be a 33-byte compressed public key (66 hex characters).');
          }
          if (this.issuerPrivateKeyError()) errors.push(this.issuerPrivateKeyError());
          if (auditorKey && !/^0[23][A-Fa-f0-9]{64}$/.test(auditorKey)) {
               errors.push('AuditorEncryptionKey must be a 33-byte compressed public key (66 hex characters).');
          }
          if (this.auditorPrivateKeyError()) errors.push(this.auditorPrivateKeyError());
          if (auditorKey && !issuerKey) {
               errors.push('AuditorEncryptionKey must be registered with IssuerEncryptionKey in the same transaction.');
          }
          if (enablesConfidential && !issuerKey && !issuance?.IssuerEncryptionKey) {
               errors.push('Register IssuerEncryptionKey in the same transaction when enabling confidential balances.');
          }
          if ((issuerKey || auditorKey) && !isConfidential && !enablesConfidential) {
               errors.push('Enable confidential balances in this transaction before registering encryption keys.');
          }
          if ((issuerKey || auditorKey || enablesConfidential) && Number(issuance?.ConfidentialOutstandingAmount ?? 0) > 0) {
               errors.push('Encryption keys and confidential-balance enablement can only be set before confidential balances exist.');
          }
          if (issuerKey && issuance?.IssuerEncryptionKey) {
               errors.push('IssuerEncryptionKey is already registered and cannot be changed.');
          }
          if (auditorKey && issuance?.AuditorEncryptionKey) {
               errors.push('AuditorEncryptionKey is already registered and cannot be changed.');
          }
          if (enablesConfidential && (Number(issuance?.Flags) & 0x00000080) === 0 && (Number(issuance?.ImmutableFlags) & 0x00000080) !== 0) {
               errors.push('Confidential-balance capability was made immutable for this issuance.');
          }

          return errors;
     }

     private selectedIssuance() {
          const issuanceId = this.mptStoreService.mptIssuanceId();
          return this.mptStoreService.existingMpts().find(item => (item.mpt_issuance_id || item.id) === issuanceId);
     }

     private willEnableConfidentialBalance(): boolean {
          if ((this.mptStoreService.updateCapabilityFlags() & 0x00000100) !== 0) return true;

          const issuance = this.mptStoreService.existingMpts().find(item => (item.mpt_issuance_id || item.id) === this.mptStoreService.mptIssuanceId());
          return !!issuance && (Number(issuance.Flags) & 0x00000080) !== 0;
     }

     // Getters / Setters for cleaner template
     get assetScale() {
          return this.mptStoreService.assetScale();
     }

     set assetScale(value: number) {
          this.mptStoreService.setField('assetScale', value);
     }

     get tokenCount() {
          return this.mptStoreService.tokenCount();
     }

     set tokenCount(value: number) {
          this.mptStoreService.setField('tokenCount', value);
     }

     get transferFee() {
          return this.mptStoreService.transferFee();
     }

     set transferFee(value: number) {
          this.mptStoreService.setField('transferFee', value);
     }

     get metaData() {
          return this.mptStoreService.metaData();
     }

     set metaData(value: string) {
          this.mptStoreService.setField('metaData', value);
     }

     formatJson() {
          if (this.jsonEditor) {
               this.jsonEditor.format();
          }
     }

     onMetadataChanged(newMetadata: string) {
          this.mptStoreService.setField('metaData', newMetadata.trim());
     }

     setPresetTokenCount(count: number) {
          this.mptStoreService.setField('tokenCount', count);
     }

     setPresetAssetScale(scale: number) {
          this.mptStoreService.setField('assetScale', scale);
     }

     setPresetTransferFee(fee: number) {
          this.mptStoreService.setField('transferFee', fee);
     }

     clearField(field: 'tokenCount' | 'assetScale' | 'transferFee') {
          this.mptStoreService.setField(field, null as any);
     }

     get updateMetadataEnabled() {
          return this.mptStoreService.updateMetadataEnabled();
     }
     set updateMetadataEnabled(value: boolean) {
          this.mptStoreService.setField('updateMetadataEnabled', value);
     }
     get updateTransferFeeEnabled() {
          return this.mptStoreService.updateTransferFeeEnabled();
     }
     set updateTransferFeeEnabled(value: boolean) {
          this.mptStoreService.setField('updateTransferFeeEnabled', value);
     }

     get issuerEncryptionKey() {
          return this.mptStoreService.issuerEncryptionKey();
     }
     set issuerEncryptionKey(value: string) {
          this.mptStoreService.setField('issuerEncryptionKey', value);
          const address = this.mptUtil.walletManagerService.getSelectedWallet()?.classicAddress || '';
          const issuanceId = this.mptStoreService.mptIssuanceId();
          const keypair = this.confidentialKeyStore.get('issuer', address, issuanceId);
          if (keypair && keypair.publicKey !== value.trim()) {
               this.confidentialKeyStore.clear('issuer', address, issuanceId);
               this.generatedIssuerPrivateKey.set('');
          }
     }
     get auditorEncryptionKey() {
          return this.mptStoreService.auditorEncryptionKey();
     }
     set auditorEncryptionKey(value: string) {
          this.mptStoreService.setField('auditorEncryptionKey', value);
          const address = this.mptUtil.walletManagerService.getSelectedWallet()?.classicAddress || '';
          const issuanceId = this.mptStoreService.mptIssuanceId();
          const keypair = this.confidentialKeyStore.get('auditor', address, issuanceId);
          if (keypair && keypair.publicKey !== value.trim()) {
               this.confidentialKeyStore.clear('auditor', address, issuanceId);
               this.generatedAuditorPrivateKey.set('');
          }
     }

     generateEncryptionKey(role: 'issuer' | 'auditor') {
          const address = this.mptUtil.walletManagerService.getSelectedWallet()?.classicAddress || '';
          const issuanceId = this.mptStoreService.mptIssuanceId();
          if (!address || !issuanceId) {
               this.keyImportError.set('Select a wallet and MPT issuance before generating a confidential keypair.');
               return;
          }

          try {
               const keypair = this.confidentialKeyStore.generate(role, address, issuanceId);
               if (role === 'issuer') {
                    this.issuerEncryptionKey = keypair.publicKey;
                    this.generatedIssuerPrivateKey.set(keypair.privateKey);
               } else {
                    this.auditorEncryptionKey = keypair.publicKey;
                    this.generatedAuditorPrivateKey.set(keypair.privateKey);
               }
               this.keyImportError.set('');
          } catch (error) {
               this.keyImportError.set(error instanceof Error ? error.message : 'Unable to generate confidential keypair.');
          }
     }

     async importEncryptionKeypair(role: 'issuer' | 'auditor') {
          const address = this.mptUtil.walletManagerService.getSelectedWallet()?.classicAddress || '';
          const issuanceId = this.mptStoreService.mptIssuanceId();
          const publicKey = role === 'issuer' ? this.issuerEncryptionKey.trim() : this.auditorEncryptionKey.trim();
          const privateKey = (role === 'issuer' ? this.issuerPrivateKeyInput() : this.auditorPrivateKeyInput()).trim();
          if (!address || !issuanceId) return;

          try {
               await this.confidentialKeyStore.import(role, address, issuanceId, { publicKey, privateKey });
               if (role === 'issuer') this.generatedIssuerPrivateKey.set(privateKey.toUpperCase());
               else this.generatedAuditorPrivateKey.set(privateKey.toUpperCase());
               this.keyImportError.set('');
          } catch (error) {
               this.keyImportError.set(error instanceof Error ? error.message : 'Unable to import confidential keypair.');
          }
     }

     copyGeneratedPrivateKey(role: 'issuer' | 'auditor') {
          const privateKey = role === 'issuer' ? this.generatedIssuerPrivateKey() : this.generatedAuditorPrivateKey();
          if (privateKey) this.copyUtil.copyAndToast(privateKey, `${role} confidential private key`);
     }

     onMptSelection(item: SelectItem | null) {
          this.mptSearchQuery.set('');
          this.mptStoreService.setField('mptIssuanceId', item?.id || '');
          this.mptStoreService.setField('updateCapabilityFlags', 0);
          this.mptStoreService.setField('immutableFlags', 0);
          this.mptStoreService.setField('updateMetadataEnabled', false);
          this.mptStoreService.setField('updateTransferFeeEnabled', false);
          this.loadExistingTransferFee(item?.id || '');
          this.mptStoreService.setField('issuerEncryptionKey', '');
          this.mptStoreService.setField('auditorEncryptionKey', '');
          this.loadExistingMetadata(item?.id || '');
          this.generatedIssuerPrivateKey.set('');
          this.generatedAuditorPrivateKey.set('');
          this.issuerPrivateKeyInput.set('');
          this.auditorPrivateKeyInput.set('');
          this.keyImportError.set('');
     }

     private loadExistingTransferFee(issuanceId: string): void {
          if (!issuanceId) {
               this.mptStoreService.setField('transferFee', 0);
               return;
          }

          const issuance = this.mptStoreService.existingMpts().find((item: any) => (item.mpt_issuance_id || item.MPTokenIssuanceID || item.id) === issuanceId);
          const transferFee = Number(issuance?.TransferFee ?? 0);
          this.mptStoreService.setField('transferFee', Number.isFinite(transferFee) && transferFee >= 0 ? transferFee : 0);
     }

     private loadExistingMetadata(issuanceId: string): void {
          if (!issuanceId) {
               this.mptStoreService.setField('metaData', '');
               return;
          }

          const issuance = this.mptStoreService.existingMpts().find((item: any) => (item.mpt_issuance_id || item.MPTokenIssuanceID || item.id) === issuanceId);
          const rawMetadata = issuance?.MPTokenMetadata;
          if (!rawMetadata || rawMetadata === 'N/A') {
               this.mptStoreService.setField('metaData', '');
               return;
          }

          if (typeof rawMetadata === 'object') {
               this.mptStoreService.setField('metaData', JSON.stringify(rawMetadata, null, 2));
               return;
          }
          if (typeof rawMetadata !== 'string') {
               this.mptStoreService.setField('metaData', '');
               return;
          }

          const trimmed = rawMetadata.trim();
          if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
               try {
                    this.mptStoreService.setField('metaData', JSON.stringify(JSON.parse(trimmed), null, 2));
               } catch {
                    this.mptStoreService.setField('metaData', trimmed);
               }
               return;
          }

          if (/^[0-9A-Fa-f]+$/.test(trimmed) && trimmed.length % 2 === 0) {
               try {
                    const decoded = xrpl.decodeMPTokenMetadata(trimmed);
                    this.mptStoreService.setField('metaData', JSON.stringify(decoded, null, 2));
                    return;
               } catch {
                    try {
                         const decodedText = xrpl.convertHexToString(trimmed);
                         try {
                              this.mptStoreService.setField('metaData', JSON.stringify(JSON.parse(decodedText), null, 2));
                         } catch {
                              this.mptStoreService.setField('metaData', decodedText);
                         }
                         return;
                    } catch {
                         this.mptStoreService.setField('metaData', '');
                         return;
                    }
               }
          }

          this.mptStoreService.setField('metaData', trimmed);
     }

     onPermissionedDomainSelected(item: SelectItem | null): void {
          this.domainSearchQuery.set('');
          this.permissionedDomainStoreService.setField('domainId', item?.id ?? '');
     }

     onMptSearchQueryChange(query: string): void {
          this.mptSearchQuery.set(query);
     }

     onDomainSearchQueryChange(query: string): void {
          this.domainSearchQuery.set(query);
     }

     toggleCapability(value: number) {
          if (this.isExistingCapability(value)) return;
          const current = this.mptStoreService.updateCapabilityFlags();
          this.mptStoreService.setField('updateCapabilityFlags', current ^ value);
     }

     toggleImmutable(value: number) {
          if (this.isExistingImmutable(value)) return;
          const current = this.mptStoreService.immutableFlags();
          this.mptStoreService.setField('immutableFlags', current ^ value);
     }

     hasCapability(value: number) {
          return this.isExistingCapability(value) || (this.mptStoreService.updateCapabilityFlags() & value) !== 0;
     }

     isExistingCapability(value: number): boolean {
          const issuance = this.selectedIssuance();
          const ledgerCapabilityBit = value >> 1;
          return !!issuance && (Number(issuance.Flags ?? 0) & ledgerCapabilityBit) !== 0;
     }

     get capabilityFlagsValue(): number {
          return this.mptStoreService.updateCapabilityFlags();
     }

     get capabilityFlagsHex(): string {
          return `0x${this.capabilityFlagsValue.toString(16).toUpperCase().padStart(8, '0')}`;
     }

     hasImmutable(value: number) {
          return this.isExistingImmutable(value) || (this.mptStoreService.immutableFlags() & value) !== 0;
     }

     isExistingImmutable(value: number): boolean {
          const issuance = this.selectedIssuance();
          return !!issuance && (Number(issuance.ImmutableFlags ?? 0) & value) !== 0;
     }

     get immutableFlagsValue(): number {
          return this.mptStoreService.immutableFlags();
     }

     get immutableFlagsHex(): string {
          return `0x${this.immutableFlagsValue.toString(16).toUpperCase().padStart(8, '0')}`;
     }

     setCapabilityHover(value: number, event: MouseEvent): void {
          if (!this.hasCapability(value)) return;
          const element = event.currentTarget as HTMLElement;
          element.style.setProperty('border-color', '#86efac', 'important');
          element.style.setProperty('background-color', 'rgba(34, 197, 94, 0.12)', 'important');
     }

     clearCapabilityHover(event: MouseEvent): void {
          const element = event.currentTarget as HTMLElement;
          element.style.removeProperty('border-color');
          element.style.removeProperty('background-color');
     }

     toggleAssetScaleHelper() {
          this.showAssetScaleHelper.set(!this.showAssetScaleHelper());
     }

     toggleTransferFeeHelper() {
          this.showTransferFeeHelper.set(!this.showTransferFeeHelper());
     }

     toggleMptMetadataHelper() {
          this.showMptMetadataHelper.update(v => !v);
     }

     toggleMaxTokensHelper() {
          this.showMaxTokensHelper.update(v => !v);
     }

     toggleDomainIdHelper() {
          this.showDomainIdHelper.set(!this.showDomainIdHelper());
     }

     toggleOptionalFieldsHelper() {
          this.showOptionalFieldsHelper.set(!this.showOptionalFieldsHelper());
     }

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
          this.optionsHasError.set(validation.hasError);
          this.optionsErrorMsg.set(validation.message || '');
          this.optionsErrors.set(validation.errors || []);
     }
}

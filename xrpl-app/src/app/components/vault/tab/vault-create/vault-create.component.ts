import { CommonModule } from '@angular/common';
import { XrplExpirationInputComponent } from '../../../shared/xrpl-expiration-input/xrpl-expiration-input.component';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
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
import { AppConstants } from '../../../../core/app.constants';
import { UriValidatorService } from '../../../../services/shared/validators/uri-validator/uri-validator.service';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { VaultViewModelService } from '../../../../services/vault/vault-view-model/vault-view-model.service';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { DomainIdValidatorService } from '../../../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import * as xrpl from 'xrpl';
import { MptTransactionViewModelService } from '../../../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { TransactionOptionsSectionComponent } from '../../../shared/transaction-options-section/transaction-options-section.component';

@Component({
     selector: 'app-vault-create',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent, InputIconsComponent, XrplExpirationInputComponent, TransactionOptionsSectionComponent],
     templateUrl: './vault-create.component.html',
     styleUrl: './vault-create.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VaultCreateComponent {
     private readonly themeService = inject(ThemeService);
     readonly isDarkTheme = toSignal(this.themeService.darkMode$, { initialValue: this.themeService.isDark });
     readonly hoveredVaultKind = signal<'open' | 'closed' | null>(null);
     readonly hoveredVaultFlag = signal<string | null>(null);

     setVaultKindHover(kind: 'open' | 'closed' | null): void {
          this.hoveredVaultKind.set(kind);
     }

     setVaultFlagHover(key: string | null): void {
          this.hoveredVaultFlag.set(key);
     }

     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly mptStoreService = inject(MptStoreService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly transactionDropdownService = inject(TransactionDropdownService);
     public readonly mptUtilService = inject(MptUtilService);
     public readonly utilsService = inject(UtilsService);
     public readonly mptViewModel = inject(MptTransactionViewModelService);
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

     constructor() {
          // Emit overall validation status whenever relevant signals change
          effect(() => {
               this.canCreateVaultChange.emit(this.canCreateVault());
                this.validationErrorsChange.emit(this.validationErrorMessages());
          });

          effect(() => {
               const wantsOptions = this.txUiService.wantsOptions();
               if (!wantsOptions) {
                    // this.xrplTxOptionsStore.setIsExpirationEnabled(false);
               }
          });
     }

     readonly vaultFlagsConfig = [
          { key: 'tfVaultPrivate' as const, title: 'Vault Private', label: 'VaultPrivate', hex: '0x00010000', desc: 'The vault will only be private.' },
          { key: 'tfVaultShareNonTransferable' as const, title: 'Share Non Transferable', label: 'VaultShareNonTransferable', hex: '0x00020000', desc: 'Individual share of the vault cannot be transferred.' },
          { key: 'vaultStrategyFirstComeFirstServe' as const, title: 'First Come First Serve', label: 'vaultStrategyFirstComeFirstServe', hex: '0x0001', desc: 'Requests are processed on a first-come-first-serve basis.' },
     ] as const;

     readonly assetScalePresets = AppConstants.ASSET_SCALE_PRESETS;

     // Helper Items
     readonly escrowCurrencyCodeHelperItems = AppConstants.ESCROW_CURRENCY_CODE_HELPER_ITEMS;
     readonly escrowAmountHelperItems = AppConstants.ESCROW_AMOUNT_HELPER_ITEMS;
     readonly escrowIssuerHelperItems = AppConstants.ESCROW_ISSUER_HELPER_ITEMS;
     readonly escrowMptHelperItems = AppConstants.ESCROW_MPT_HELPER_ITEMS;
     readonly escrowDestinationHelperItems = AppConstants.ESCROW_DESTINATION_HELPER_ITEMS;
     readonly escrowDestTagHelperItems = AppConstants.ESCROW_DEST_TAG_HELPER_ITEMS;
     readonly escrowConditionHelperItems = AppConstants.ESCROW_CONDITION_HELPER_ITEMS;
     readonly escrowFulfillmentHelperItems = AppConstants.ESCROW_FULFILLMENT_HELPER_ITEMS;
     readonly assetScaleHelperItems = [
          'Scale 0: whole token precision',
          'Scale 6: 0.000001 token precision',
          'Scale 18: maximum supported precision',
          'This scale controls the issued-currency vault share precision.',
     ];
     readonly uriHelperItems = AppConstants.URI_HELPER_ITEMS;
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     readonly mptMetadataHelperItems = AppConstants.MPT_META_DATA_HELPER;

     private readonly optionsHasError = signal(false);
     private readonly optionsErrorMsg = signal('');
     private readonly optionsErrors = signal<string[]>([]);

     // Inputs from parent
     wantsOptions = input<boolean>(true);
     canSubmit = input<boolean>(false);
     showValidationErrors = input<boolean>(false);
     tab = input<string>();
     selectedDestinationAddress = input<string>();
     currentAddress = input<string>('');
     lastIntendedDestination = input<string>('');
     permissionedDomainItems = input<SelectItem[]>([]);
     selectedPermissionedDomainItem = computed(() => {
          const domainId = this.vaultStoreService.domainId();
          return this.permissionedDomainItems().find(item => item.id === domainId) ?? null;
     });

     // Outputs to parent
     performAction = output<void>();
     clearFields = output<void>();
     searchQueryChange = output<string>();
     destinationChange = output<any>();
     optionsToggled = output<boolean>();
     toggleOptions = output<boolean>();
     // readonly selectedMPT = output<SelectItem | null>();
     canCreateVaultChange = output<boolean>();
     validationErrorsChange = output<string[]>();
     canFinishEscrowChange = output<boolean>();
     canCancelEscrowChange = output<boolean>();

     // Signals
     showUriHelper = signal(false);
     showOptionalFieldsHelper = signal(false);
     showAssetScaleHelper = signal(false);
     showMptMetadataHelper = signal(false);
     isDestinationValid = signal(false);
     showEscrowCurrencyCodeHelper = signal(false);
     showEscrowAmountHelper = signal(false);
     showEscrowIssuerHelper = signal(false);
     showEscrowMptHelper = signal(false);
     showEscrowDestinationHelper = signal(false);
     showEscrowDestTagHelper = signal(false);
     showEscrowConditionHelper = signal(false);
     showEscrowFulfillmentHelper = signal(false);
     isFocused = signal(false);
     private currencySearchQuery = signal('');
     private issuerSearchQuery = signal('');
     private mptSearchQuery = signal('');
     private permissionedDomainSearchQuery = signal('');
     private currencyInteracted = signal(false);
     private issuerInteracted = signal(false);
     private mptInteracted = signal(false);
     private permissionedDomainInteracted = signal(false);
     private isCurrencySearchValid = signal(true);
     private isIssuerSearchValid = signal(true);
     private isMptSearchValid = signal(true);
     private isPermissionedDomainSearchValid = signal(true);

     handleCurrencySearchQueryChange(query: string) {
          const trimmed = query?.trim() ?? '';
          this.currencySearchQuery.set(trimmed);
          this.currencyInteracted.set(trimmed.length > 0);
     }
     handleIssuerSearchQueryChange(query: string) {
          const trimmed = query?.trim() ?? '';
          this.issuerSearchQuery.set(trimmed);
          this.issuerInteracted.set(trimmed.length > 0);
     }
     handleMptSearchQueryChange(query: string) {
          const trimmed = query?.trim() ?? '';
          this.mptSearchQuery.set(trimmed);
          this.mptInteracted.set(trimmed.length > 0);
     }
     handlePermissionedDomainSearchQueryChange(query: string) {
          const trimmed = query?.trim() ?? '';
          this.permissionedDomainSearchQuery.set(trimmed);
          this.permissionedDomainInteracted.set(trimmed.length > 0);
     }
     onCurrencySearchValidationChange(isValid: boolean) { this.isCurrencySearchValid.set(isValid); }
     onIssuerSearchValidationChange(isValid: boolean) { this.isIssuerSearchValid.set(isValid); }
     onMptSearchValidationChange(isValid: boolean) { this.isMptSearchValid.set(isValid); }
     onPermissionedDomainSearchValidationChange(isValid: boolean) { this.isPermissionedDomainSearchValid.set(isValid); }
     isFocusedAssetScale = signal(false);

     isXRP = computed(() => this.currencyStoreService.currency() === 'XRP');
     isMPT = computed(() => this.currencyStoreService.currency() === 'MPT');
     isIOU = computed(() => {
          const currency = this.currencyStoreService.currency();
          return currency !== 'XRP' && currency !== 'MPT';
     });

     // Show Asset Scale only for IOU
     showAssetScale = computed(() => this.isIOU());

     // Show Token Metadata only for MPT
     showTokenMetadata = computed(() => this.isMPT());

     // Show Issuer only for IOU
     showIssuer = computed(() => this.isIOU());

     // Show MPT selection only for MPT
     showMptSelection = computed(() => this.isMPT());

     // Show MPT fields only when MPT is selected
     showMptFields = computed(() => this.isMPT());

     // Get metadata from selected MPT
     selectedMptMetadata = computed(() => {
          const issuanceId = this.mptStoreService.mptIssuanceId();
          if (!issuanceId) return null;

          const mpts = this.mptStoreService.existingMpts() || [];
          const selectedMpt = mpts.find((m: any) => (m.mpt_issuance_id || m.MPTokenIssuanceID || m.id) === issuanceId);
          if (!selectedMpt?.MPTokenMetadata) return null;

          const metadata = selectedMpt.MPTokenMetadata;
          if (typeof metadata === 'object') return metadata;
          if (typeof metadata !== 'string') return null;

          const trimmed = metadata.trim();
          if (!trimmed || trimmed === 'N/A') return null;

          if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
               try {
                    return JSON.parse(trimmed);
               } catch {
                    return trimmed;
               }
          }

          if (/^[0-9A-Fa-f]+$/.test(trimmed) && trimmed.length % 2 === 0) {
               try {
                    return xrpl.decodeMPTokenMetadata(trimmed);
               } catch {
                    try {
                         const decoded = xrpl.convertHexToString(trimmed);
                         try {
                              return JSON.parse(decoded);
                         } catch {
                              return decoded;
                         }
                    } catch {
                         return null;
                    }
               }
          }

          return trimmed;
     });

     selectedMptMetadataLength = computed(() => {
          const metadata = this.selectedMptMetadata();
          if (!metadata) return 0;
          return JSON.stringify(metadata).length;
     });

     public async onCurrencySelected(item: SelectItem | null) {
          if (!item) {
               this.currencySearchQuery.set('');
               this.currencyInteracted.set(false);
          }
          const currency = item?.id ?? 'XRP';
          this.trustlineCurrencyService.selectCurrency(currency);
          if (currency === 'MPT') {
               await this.vaultViewModelService.refreshMpts();
          } else {
               await this.trustlineUtilService.loadTrustlines(false);
               await this.trustlineCurrencyService.refreshCurrentBalance();
          }
     }

     public async onIssuerSelected(item: SelectItem | null) {
          if (!item) {
               this.issuerSearchQuery.set('');
               this.issuerInteracted.set(false);
          }
          const address = item?.id || '';
          this.trustlineCurrencyService.selectIssuer(address);
          if (this.currencyStoreService.currency() && address) {
               await this.trustlineUtilService.loadTrustlines(false);
               await this.trustlineCurrencyService.refreshCurrentBalance();
          }
     }

     public currencyItems() {
          return this.trustlineCurrencyService.currencyItems();
     }

     public selectedCurrencyItem() {
          const code = this.currencyStoreService.currency();
          if (!code) return null;
          return this.currencyItems().find(item => item.id === code) || null;
     }

     public issuerItems() {
          return this.trustlineCurrencyService.issuerItems();
     }

     public selectedIssuerItem() {
          const addr = this.currencyStoreService.issuer();
          if (!addr) return null;
          return this.issuerItems().find(item => item.id === addr) || null;
     }

     public mptItems() {
          const mpts = this.mptStoreService.existingMpts?.() || [];
          return this.mptUtilService.computeMptItems(mpts);
     }

     public selectedMptItem() {
          const issuanceId = this.mptStoreService.mptIssuanceId();
          return this.mptUtilService.computeSelectedMptItem(this.mptItems(), issuanceId);
     }

     public destinationItems() {
          return this.vaultViewModelService.destinationItems();
     }

     public selectedDestinationItem() {
          return this.vaultViewModelService.selectedDestinationItem();
     }

     public destinationSearchQuery() {
          return this.vaultViewModelService.destinationSearchQuery();
     }

     public handleSearchQueryChange(query: string) {
          this.vaultViewModelService.destinationSearchQuery.set(query);
     }

     public handleDestinationChange(item: SelectItem | null) {
          const addr = item?.id || '';
          this.vaultViewModelService.selectedDestinationAddress.set(addr);
          this.vaultStoreService.setField('destination', addr);
     }

     public selectedMPT(item: any) {
          if (!item) {
               this.mptSearchQuery.set('');
               this.mptInteracted.set(false);
          }
          if (!item) {
               this.mptStoreService.setField('mptIssuanceId', '');
               return;
          }

          this.mptStoreService.setField('mptIssuanceId', item.id || '');
          const mpt = this.mptStoreService.existingMpts().find((entry: any) => entry.mpt_issuance_id === item.id || entry.id === item.id);
          if (mpt && Number.isInteger(Number(mpt.AssetScale))) {
               this.mptStoreService.setField('assetScale', Number(mpt.AssetScale));
          }
     }

     get amount() {
          return this.vaultStoreService.amount();
     }

     set amount(value: string) {
          this.vaultStoreService.setField('amount', value);
     }

     get vaultMetaData() {
          return this.vaultStoreService.vaultMetaData();
     }

     set vaultMetaData(value: string) {
          this.vaultStoreService.setField('vaultMetaData', value);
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

     get assetScale() {
          return this.vaultStoreService.assetScale();
     }

     set assetScale(value: number) {
          this.vaultStoreService.setField('assetScale', value);
     }

     isVaultAssetScaleInvalid = computed(() => {
          const scale = this.vaultStoreService.assetScale();
          if (scale === null || scale === undefined || scale === '') return false;
          const value = Number(scale);
          return !Number.isInteger(value) || value < 0 || value > 18;
     });

     get domainid() {
          return this.permissionedDomainStoreService.domainId();
     }

     set domainid(value: string) {
          this.permissionedDomainStoreService.setField('domainId', value);
          this.vaultStoreService.setField('domainId', value);
     }

     onPermissionedDomainSelected(item: SelectItem | null): void {
          if (!item) {
               this.permissionedDomainSearchQuery.set('');
               this.permissionedDomainInteracted.set(false);
          }
          this.domainid = item?.id ?? '';
     }

     get metaData() {
          return this.mptStoreService.metaData();
     }

     set metaData(value: string) {
          this.mptStoreService.setField('metaData', value);
     }

     onMetadataChanged(newMetadata: string) {
          this.mptStoreService.setField('metaData', newMetadata.trim());
     }

     public onFocus(event: Event) {
          (event.target as HTMLInputElement).select?.();
     }

     onOptionsToggled(enabled: boolean) {
          this.txUiService.toggleOptions(enabled);
          this.optionsToggled.emit(enabled);
     }

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
          this.optionsHasError.set(validation.hasError);
          this.optionsErrorMsg.set(validation.message || '');
          this.optionsErrors.set(validation.errors || []);
     }

     selectFlag(key: 'tfVaultPrivate' | 'tfVaultShareNonTransferable' | 'vaultStrategyFirstComeFirstServe'): void {
          if (key === 'vaultStrategyFirstComeFirstServe') {
               this.vaultStoreService.setField('vaultStrategyFirstComeFirstServe', !this.vaultStoreService.vaultStrategyFirstComeFirstServe());
          } else {
               this.vaultStoreService.setField(key, !this.vaultStoreService[key]());
          }
     }

     onMptSelection(item: SelectItem | null) {
          if (!item?.id) {
               this.mptStoreService.setField('mptIssuanceId', '');
               return;
          }
          // this.selectedMPT.emit(item);
     }

     canCreateVault = computed(() => {
          const amountStr = this.vaultStoreService.amount()?.trim() ?? '';
          if (this.isMaximumAmountInvalid() || this.isVaultAssetScaleInvalid() || this.domainIdValidatorService.hasInvalidDomainId() || this.vaultMetadataError()) return false;
          if (this.vaultStoreService.domainId() && !this.vaultStoreService.tfVaultPrivate()) return false;

          const currency = this.currencyStoreService.currency() || 'XRP';
          if (currency === 'MPT' && !this.mptStoreService.mptIssuanceId()) return false;
          if (currency !== 'XRP' && currency !== 'MPT' && !this.currencyStoreService.issuer()) return false;
          if (this.vaultStoreService.vaultKind() === 'closed' && (this.subscriptionDateError() || this.redemptionDateError())) return false;

          const wantsOptions = this.txUiService.wantsOptions();
          const optionsError = this.optionsHasError();

          if (wantsOptions && optionsError) return false;

          return true;
     });

     isMaximumAmountInvalid = computed(() => {
          const amount = this.vaultStoreService.amount()?.trim() ?? '';
          if (!amount || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(amount)) return true;

          const value = Number(amount);
          return !Number.isFinite(value) || value < 0 || value > AppConstants.MAX_TOKEN_COUNT;
     });

     private parseLocalMs(value: string): number {
          const ms = value ? new Date(value).getTime() : NaN;
          return ms;
     }

     // Re-evaluates every second so a date that slips into the past is flagged live
     private readonly nowTick = signal(Date.now());
     private readonly nowTimer = setInterval(() => this.nowTick.set(Date.now()), 1000);
     private readonly destroyRef = inject(DestroyRef);
     private readonly clearNowTimer = this.destroyRef.onDestroy(() => clearInterval(this.nowTimer));

     subscriptionDateError = computed(() => {
          if (this.vaultStoreService.vaultKind() !== 'closed') return '';
          const ms = this.parseLocalMs(this.vaultStoreService.subscriptionDate());
          if (isNaN(ms)) return 'Subscription Date is required for closed-ended vaults.';
          if (ms <= this.nowTick()) return 'Subscription Date must be a future date/time.';
          return '';
     });

     redemptionDateError = computed(() => {
          if (this.vaultStoreService.vaultKind() !== 'closed') return '';
          const redemption = this.parseLocalMs(this.vaultStoreService.redemptionDate());
          if (isNaN(redemption)) return 'Redemption Date is required for closed-ended vaults.';
          if (redemption <= this.nowTick()) return 'Redemption Date must be a future date/time.';
          const subscription = this.parseLocalMs(this.vaultStoreService.subscriptionDate());
          if (!isNaN(subscription) && redemption < subscription + 3 * 60 * 1000) return 'Redemption Date must be at least 3 minutes after the Subscription Date.';
          return '';
     });

     validationErrorMessages = computed(() => {
          const errors: string[] = [];
          const currencyQuery = this.currencySearchQuery().toLowerCase();
          if (this.currencyInteracted() && currencyQuery) {
               const currencyMatch = this.currencyItems().some((item: SelectItem) =>
                    item.display?.toLowerCase().includes(currencyQuery) ||
                    item.id?.toLowerCase().includes(currencyQuery)
               );
               if (!currencyMatch || !this.isCurrencySearchValid()) errors.push('No matching currency found.');
          }
          if (this.issuerInteracted() && this.issuerSearchQuery()) {
               if (!xrpl.isValidAddress(this.issuerSearchQuery()) || !this.isIssuerSearchValid()) errors.push('No matching issuer found.');
          }
          const mptQuery = this.mptSearchQuery().toLowerCase();
          if (this.mptInteracted() && mptQuery) {
               const mptMatch = this.mptItems().some((item: SelectItem) =>
                    item.display?.toLowerCase().includes(mptQuery) ||
                    item.id?.toLowerCase().includes(mptQuery)
               );
               if (!mptMatch || !this.isMptSearchValid()) errors.push('No matching MPT found.');
          }
          const domainQuery = this.permissionedDomainSearchQuery().toLowerCase();
          if (this.permissionedDomainInteracted() && domainQuery) {
               const domainMatch = this.permissionedDomainItems().some((item: SelectItem) =>
                    item.display?.toLowerCase().includes(domainQuery) ||
                    item.id?.toLowerCase().includes(domainQuery)
               );
               if (!domainMatch || !this.isPermissionedDomainSearchValid()) errors.push('No matching Permissioned Domain found.');
          }
          // Required-field messages are shown even before submit so a disabled Create button is explained.

          if (this.subscriptionDateError()) errors.push(this.subscriptionDateError());
          if (this.redemptionDateError()) errors.push(this.redemptionDateError());
          const amountStr = this.vaultStoreService.amount()?.trim() ?? '';

          if (!amountStr) errors.push('Maximum asset amount is required.');
          else if (this.isMaximumAmountInvalid()) errors.push(`Maximum asset amount must be between 0 and ${AppConstants.MAX_TOKEN_COUNT}.`);
          if (this.isVaultAssetScaleInvalid()) errors.push('Asset Scale must be a whole number between 0 and 18.');
          if (this.domainIdValidatorService.hasInvalidDomainId()) errors.push('Domain ID must contain an even number of hexadecimal characters.');
          if (this.vaultStoreService.domainId() && !this.vaultStoreService.tfVaultPrivate()) errors.push('Domain ID requires the Vault Private flag.');
          if (this.vaultMetadataError()) errors.push(this.vaultMetadataError());

          const currency = this.currencyStoreService.currency() || 'XRP';
          if (currency === 'MPT' && !this.mptStoreService.mptIssuanceId()) errors.push('Select an MPT issuance.');
          if (currency !== 'XRP' && currency !== 'MPT' && !this.currencyStoreService.issuer()) errors.push('Select an issuer for the issued currency.');

          if (this.txUiService.wantsOptions() && this.optionsHasError()) {
               errors.push(...this.optionsErrors());
          }

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     hasAnyOptionEnabled = computed(() => this.xrplTxOptionsStore.isMemoEnabled() || this.xrplTxOptionsStore.useMultiSign() || this.xrplTxOptionsStore.isRegularKeyAddress() || this.xrplTxOptionsStore.isTicket() || this.xrplTxOptionsStore.isSimulateEnabled());

     onDestinationValidationChange(isValid: boolean) {
          this.isDestinationValid.set(isValid);
     }

     setSubscriptionDate = (value: string) => this.vaultStoreService.setField('subscriptionDate', value);
     setRedemptionDate = (value: string) => this.vaultStoreService.setField('redemptionDate', value);

     onVaultKindChange(kind: 'open' | 'closed') {
          this.vaultStoreService.setField('vaultKind', kind);
          if (kind === 'closed') {
               // Local time formatted for datetime-local inputs
               const format = (minutesAhead: number) => {
                    const d = new Date(Date.now() + minutesAhead * 60000);
                    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
                    return d.toISOString().slice(0, 16);
               };
               if (!this.vaultStoreService.subscriptionDate()) this.vaultStoreService.setField('subscriptionDate', format(5));
               if (!this.vaultStoreService.redemptionDate()) this.vaultStoreService.setField('redemptionDate', format(15));
          }
     }

     toggleCurrencyCodeHelper() {
          this.showEscrowCurrencyCodeHelper.set(!this.showEscrowCurrencyCodeHelper());
     }

     toggleAmountHelper() {
          this.showEscrowAmountHelper.set(!this.showEscrowAmountHelper());
     }

     toggleIssuerHelper() {
          this.showEscrowIssuerHelper.set(!this.showEscrowIssuerHelper());
     }

     toggleMptHelper() {
          this.showEscrowMptHelper.set(!this.showEscrowMptHelper());
     }

     toggleDestinationHelper() {
          this.showEscrowDestinationHelper.set(!this.showEscrowDestinationHelper());
     }

     toggleDestinationTagHelper() {
          this.showEscrowDestTagHelper.set(!this.showEscrowDestTagHelper());
     }

     toggleConditionHelper() {
          this.showEscrowConditionHelper.set(!this.showEscrowConditionHelper());
     }

     toggleFulfillmentHelper() {
          this.showEscrowFulfillmentHelper.set(!this.showEscrowFulfillmentHelper());
     }

     toggleUriHelper() {
          this.showUriHelper.update(v => !v);
     }

     toggleOptionalFieldsHelper() {
          this.showOptionalFieldsHelper.update(v => !v);
     }

     toggleAssetScaleHelper() {
          this.showAssetScaleHelper.set(!this.showAssetScaleHelper());
     }

     setPresetAssetScale(scale: number) {
          this.vaultStoreService.setField('assetScale', scale);
     }

     resetValidationState() {
          // Validation visibility is controlled by the parent Vault component.
     }

     toggleMptMetadataHelper() {
          this.showMptMetadataHelper.update(v => !v);
     }

     clearField(field: 'assetScale') {
          this.vaultStoreService.setField(field, null as any);
     }
}

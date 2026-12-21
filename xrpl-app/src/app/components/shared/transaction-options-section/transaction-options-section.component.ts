import { ChangeDetectionStrategy, Component, computed, effect, inject, Input, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TransactionUiService } from '../../../services/transaction-ui/transaction-ui.service';
import { UtilsService } from '../../../services/utils/util-service/utils.service';
import { CredentialStore } from '../../../services/credentials/credential-store/credential-store.service';
import { XrplTxOptionsStore } from '../stores/xrpl-tx-options.store';
import { PermissionedDomainStoreService } from '../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { AccountConfiguratorStoreService } from '../../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { CredentialUtilService } from '../../../services/credentials/credential-util/credential-util.service';
import { XrplExpirationInputComponent } from '../xrpl-expiration-input/xrpl-expiration-input.component';
import { PaymentChannelStoreService } from '../../../services/payment-channel/payment-channel-store/payment-channel-store.service';
import { ChecksStoreService } from '../../../services/checks/checks-store/checks-store.service';
import { FocusBorderDirective } from '../../../services/shared/focus-border/focus-border.directive';
import { NgIcon } from '@ng-icons/core';
import { ToastService } from '../../../services/utils/toast/toast.service';
import { AppConstants } from '../../../core/app.constants';
import { LucideAngularModule } from 'lucide-angular';
import { TagValidatorService } from '../../../services/shared/validators/tag-validator/tag-validator.service';
import { InvoiceIdValidatorService } from '../../../services/shared/validators/invoice-id-validator/invoice-id-validator.service';
import { UriValidatorService } from '../../../services/shared/validators/uri-validator/uri-validator.service';
import { DomainIdValidatorService } from '../../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { CredentialValidatorService } from '../../../services/shared/validators/credential-validator/credential-validator.service';
import { PaymentChannelValidatorService } from '../../../services/shared/validators/payment-channel-validator/payment-channel-validator.service';
import { CheckValidatorService } from '../../../services/shared/validators/check-validator/check-validator.service';
import { FieldHelperComponent } from '../field-helper/field-helper.component';
import { InputIconsComponent } from '../input-icons/input-icons.component';
import { SelectItem, SelectSearchDropdownComponent } from '../ui-components/select-search-dropdown/select-search-dropdown.component';
import { OverlayModule } from '@angular/cdk/overlay';
import { ThemeService } from '../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { VaultStoreService } from '../../../services/vault/vault-store/vault-store.service';

@Component({
     selector: 'app-transaction-options-section',
     standalone: true,
     imports: [CommonModule, FormsModule, NgIcon, FocusBorderDirective, LucideAngularModule, XrplExpirationInputComponent, FieldHelperComponent, InputIconsComponent, SelectSearchDropdownComponent, OverlayModule],
     templateUrl: './transaction-options-section.component.html',
     styleUrl: './transaction-options-section.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionOptionsSectionComponent {
     private readonly themeService = inject(ThemeService);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });
     public readonly txUiService = inject(TransactionUiService);
     public readonly utilsService = inject(UtilsService);
     public readonly credentialStore = inject(CredentialStore);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly credentialUtilService = inject(CredentialUtilService);
     public readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     public readonly accountConfiguratorStoreService = inject(AccountConfiguratorStoreService);
     public readonly paymentChannelStoreService = inject(PaymentChannelStoreService);
     public readonly checksStoreService = inject(ChecksStoreService);
     public readonly toastService = inject(ToastService);
     public readonly tagValidatorService = inject(TagValidatorService);
     public readonly invoiceIdValidatorService = inject(InvoiceIdValidatorService);
     public readonly uriValidatorService = inject(UriValidatorService);
     public readonly domainIdValidatorService = inject(DomainIdValidatorService);
     public readonly credentialValidatorService = inject(CredentialValidatorService);
     public readonly paymentChannelValidatorService = inject(PaymentChannelValidatorService);
     public readonly checkValidatorService = inject(CheckValidatorService);
     public readonly vaultStoreService = inject(VaultStoreService);
     permissionedDomainItems = input<SelectItem[]>([]);

     // === Helper Items ===
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;
     readonly credentialOptionsHelperItems = AppConstants.CREDENTIAL_OPTIONS_HELPER_ITEMS;
     readonly paymentChannelHelperItems = AppConstants.PAYMENT_CHANNEL_HELPER_ITEMS;
     readonly paymentOptionsHelperItems = AppConstants.PAYMENT_OPTIONS_HELPER_ITEMS;
     readonly deleteOptionsHelperItems = AppConstants.DELETE_OPTIONS_HELPER_ITEMS;
     readonly issueCurrencyHelperItems = AppConstants.ISSUE_CURRENCY_HELPER_ITEMS;
     readonly domainIdHelperItems = AppConstants.DOMAIN_ID_HELPER_ITEMS;
     readonly showDomainIdHelper = signal(false);
     readonly vaultMetaDataHelperItems = AppConstants.URI_HELPER_ITEMS;
     readonly showVaultMetaDataHelper = signal(false);

     activeTab = input.required<'sendXrp' | 'createCredential' | 'createPaymentChannel' | 'fundPaymentChannel' | 'acceptCredential' | 'deleteCredential' | 'verifyCredential' | 'cashCheck' | 'cancelCheck' | 'createCheck' | 'deleteAccount' | 'set' | 'delete' | 'accept' | 'verify' | 'setPermissionedDomain' | 'deletePermissionedDomain' | 'issueCurrency' | 'createMpt' | 'createVault' | 'createEscrow'>();
     @Input() wantsOptions: boolean = this.txUiService.wantsOptions();
     optionsValidationChange = output<{
          hasError: boolean;
          message: string;
          errors: string[];
     }>();

     isDestinationTagFocused = signal(false);
     isSourceTagFocused = signal(false);
     isInvoiceIdFocused = signal(false);
     newCredentialId = signal('');
     selectedPermissionedDomainItem = computed(() => {
          const domainId = this.permissionedDomainStoreService.domainId();
          return this.permissionedDomainItems().find(item => item.id === domainId) ?? null;
     });

     // UI State
     showOptionalFieldsHelper = signal(false);
     showCredentialOptionsHelper = signal(false);
     showPaymentChannelHelper = signal(false);
     showPaymentOptionsHelper = signal(false);
     showIssueCurrencyHelper = signal(false);
     showDeleteOptionsHelper = signal(false);

     constructor() {
          effect(() => {
               this.optionsValidationChange.emit({
                    hasError: this.hasOptionsValidationError(),
                    message: this.optionsErrorMessage(),
                    errors: this.optionsErrorMessages(),
               });
          });
     }

     isEnteredCredentialIdInvalid = (): boolean => {
          const id = this.newCredentialId().trim();

          // Empty field should not show invalid state
          if (!id) return false;

          return !/^[A-Fa-f0-9]{64}$/.test(id);
     };

     canAddCredentialId = computed(() => {
          const id = this.newCredentialId().trim();

          if (!id) return false;

          return !this.isEnteredCredentialIdInvalid();
     });

     addCredentialId() {
          const newId = this.newCredentialId().trim();

          if (!newId || newId.length === 0 || newId.length > 256) {
               return;
          }

          if (this.credentialStore.credentialIDs().includes(newId)) {
               this.toastService.warn('Credential ID has already been added.', AppConstants.TOAST.WARN);
               return;
          }

          const currentIds = this.credentialStore.credentialIDs();
          this.credentialStore.setField('credentialIDs', [...currentIds, newId]);
          this.newCredentialId.set('');
     }

     updateCredentialId(index: number, event: Event) {
          const input = event.target as HTMLInputElement;
          let newValue = input.value.trim();

          if (newValue.length > 256) {
               newValue = newValue.slice(0, 256);
               input.value = newValue;
          }

          if (newValue === '') {
               this.credentialValidatorService.removeCredentialId(index);
               return;
          }

          const currentIds = this.credentialStore.credentialIDs();
          if (currentIds.some((id, i) => i !== index && id === newValue)) {
               return;
          }

          const updatedIds = [...currentIds];
          updatedIds[index] = newValue;
          this.credentialStore.setField('credentialIDs', updatedIds);
     }

     onFocus(event: FocusEvent): void {
          const input = event.target as HTMLInputElement;
          if (input) input.select();
     }

     setCheckExpirationDate = (value: string): void => {
          this.checksStoreService.setField('checkExpirationDate', value);
          this.checksStoreService.setField('enableExpirationDate', true);
     };

     optionsErrorMessages = computed(() => {
          const errors: string[] = [];
          const currentTab = this.activeTab();

          // Create Credential Tab
          if (currentTab === 'createCredential') {
               if (this.uriValidatorService.hasInvalidUri()) {
                    const uri = this.credentialStore.uri()?.trim() ?? '';
                    if (uri.length > 256) {
                         errors.push(`URI exceeds 256 character limit (currently ${uri.length} characters)`);
                    } else if (uri.startsWith('http://') || uri.startsWith('https://')) {
                         errors.push('Please enter a valid URL (e.g., https://example.com/credential)');
                    } else {
                         errors.push('Please enter a valid URI format');
                    }
               }

               if (this.credentialValidatorService.hasInvalidCredentialExpiration()) {
                    // Use the more descriptive error message
                    errors.push(this.credentialValidatorService.getCredentialExpirationErrorMessage());
               }

               if (this.paymentChannelValidatorService.hasInvalidPaymentChannelExpiration()) {
                    // Use the more descriptive error message
                    errors.push(this.paymentChannelValidatorService.getPaymentChannelExpirationErrorMessage());
               }
          }

          // Create Check Tab
          if (currentTab === 'createCheck') {
               if (this.xrplTxOptionsStore.destinationTag() && this.xrplTxOptionsStore.destinationTag()!.trim().length > 0) {
                    if (!this.tagValidatorService.isDestinationTagValid()) {
                         errors.push('Destination Tag must be a positive number between 1 and 4294967295');
                    }
               }

               if (this.xrplTxOptionsStore.sourceTag() && this.xrplTxOptionsStore.sourceTag()!.trim().length > 0) {
                    if (!this.tagValidatorService.isSourceTagValid()) {
                         errors.push('Source Tag must be a positive number between 1 and 4294967295');
                    }
               }

               if (this.checkValidatorService.hasInvalidCheckExpiration()) {
                    errors.push(this.checkValidatorService.getCheckExpirationErrorMessage());
               }

               // Domain ID validation (if applicable for checks)
               if (this.permissionedDomainStoreService.domainId() && this.permissionedDomainStoreService.domainId().trim().length > 0) {
                    if (this.domainIdValidatorService.hasInvalidDomainId()) {
                         const domain = this.permissionedDomainStoreService.domainId()?.trim() ?? '';
                         if (/^[A-F0-9]+$/i.test(domain)) {
                              errors.push(`Domain ID hex exceeds 512 character limit (256 bytes). Got ${domain.length} chars`);
                         } else {
                              errors.push('Domain ID must be a valid domain name (example.com) or hex string (max 512 chars)');
                         }
                    }
               }
          }

          // Send XRP Tab
          if (currentTab === 'sendXrp') {
               if (this.domainIdValidatorService.hasInvalidDomainId()) {
                    const domain = this.permissionedDomainStoreService.domainId()?.trim() ?? '';
                    if (/^[A-F0-9]+$/i.test(domain)) {
                         errors.push(`Domain ID hex exceeds 512 character limit (256 bytes). Got ${domain.length} chars`);
                    } else {
                         errors.push('Domain ID must be a valid domain name (example.com) or hex string (max 512 chars)');
                    }
               }

               if (this.credentialValidatorService.hasInvalidCredentialIDs()) {
                    errors.push('Credential IDs must be valid 64-character hexadecimal values');
               }

               if (!this.tagValidatorService.isDestinationTagValid()) {
                    errors.push('Destination Tag must be a positive number');
               }
               if (!this.tagValidatorService.isSourceTagValid()) {
                    errors.push('Source Tag must be a positive number');
               }
               if (this.isEnteredCredentialIdInvalid()) {
                    errors.push('New Credential ID must be a valid 64-character hexadecimal Credential ID');
               }
          }

          // Create MPT Tab
          if (currentTab === 'createMpt' && this.permissionedDomainStoreService.domainId()) {
               if (this.domainIdValidatorService.hasInvalidDomainId()) {
                    errors.push('Must be a valid Permissioned Domain ID (hex string)');
               }
          }

          if (currentTab === 'deleteAccount') {
               if (!this.tagValidatorService.isDestinationTagValid()) {
                    errors.push('Destination Tag must be a positive number');
               }
               if (!this.tagValidatorService.isSourceTagValid()) {
                    errors.push('Source Tag must be a positive number');
               }
          }

          if (currentTab === 'createVault') {
               if (this.domainIdValidatorService.hasInvalidDomainId()) {
                    errors.push('Domain ID must contain an even number of hexadecimal characters.');
               }
               if (this.vaultMetadataError()) {
                    errors.push(this.vaultMetadataError());
               }
          }

          // Invoice ID (Multiple tabs)
          if ((currentTab === 'sendXrp' || currentTab === 'createCheck' || currentTab === 'createPaymentChannel') && this.xrplTxOptionsStore.invoiceId() && this.xrplTxOptionsStore.invoiceId().trim().length > 0) {
               if (this.invoiceIdValidatorService.hasInvalidInvoiceId()) {
                    errors.push(`Invoice ID must be exactly 64 hex characters (32 bytes). Got ${this.invoiceIdValidatorService.invoiceIdHexLength()} characters.`);
               }
          }

          return errors;
     });

     optionsErrorMessage = computed(() => {
          return this.optionsErrorMessages().join(', ');
     });

     hasOptionsValidationError = computed(() => {
          return this.optionsErrorMessages().length > 0;
     });

     get sourceTag() {
          return this.xrplTxOptionsStore.sourceTag()!;
     }

     set sourceTag(value: string) {
          this.xrplTxOptionsStore.setField('sourceTag', value);
     }

     get destinationTag() {
          return this.xrplTxOptionsStore.destinationTag()!;
     }

     set destinationTag(value: string) {
          this.xrplTxOptionsStore.setField('destinationTag', value);
     }

     get uri() {
          return this.credentialStore.uri();
     }

     set uri(value: string) {
          this.credentialStore.setField('uri', value);
     }

     get invoiceId() {
          return this.xrplTxOptionsStore.invoiceId();
     }

     set invoiceId(value: string) {
          this.xrplTxOptionsStore.setField('invoiceId', value);
     }

     get domainid() {
          return this.permissionedDomainStoreService.domainId();
     }

     set domainid(value: string) {
          this.permissionedDomainStoreService.setField('domainId', value);
     }

     onPermissionedDomainSelected(item: SelectItem | null): void {
          this.domainid = item?.id ?? '';
          this.vaultStoreService.setField('domainId', item?.id ?? '');
     }

     get vaultMetaData(): string {
          return this.vaultStoreService.vaultMetaData() ?? '';
     }

     set vaultMetaData(value: string) {
          this.vaultStoreService.setField('vaultMetaData', value);
     }

     vaultMetadataByteLength = computed(() => new TextEncoder().encode(this.vaultMetaData).length);

     vaultMetadataError = computed(() => {
          const metadata = this.vaultMetaData.trim();
          if (!metadata) return '';
          return this.vaultMetadataByteLength() > 256 ? 'Vault metadata exceeds 256 bytes.' : '';
     });

     // Toggle Methods
     toggleOptionalFieldsHelper() {
          this.showOptionalFieldsHelper.set(!this.showOptionalFieldsHelper());
     }

     toggleCredentialOptionsHelper() {
          this.showCredentialOptionsHelper.set(!this.showCredentialOptionsHelper());
     }

     togglePaymentChannelHelper() {
          this.showPaymentChannelHelper.set(!this.showPaymentChannelHelper());
     }

     togglePaymentOptionsHelper() {
          this.showPaymentOptionsHelper.set(!this.showPaymentOptionsHelper());
     }

     toggleIssueCurrencyHelper() {
          this.showIssueCurrencyHelper.set(!this.showIssueCurrencyHelper());
     }

     toggleDomainIdHelper() {
          this.showDomainIdHelper.set(!this.showDomainIdHelper());
     }

     toggleVaultMetaDataHelper() {
          this.showVaultMetaDataHelper.update(value => !value);
     }

     toggleDeleteOptionsHelper() {
          this.showDeleteOptionsHelper.set(!this.showDeleteOptionsHelper());
     }
}

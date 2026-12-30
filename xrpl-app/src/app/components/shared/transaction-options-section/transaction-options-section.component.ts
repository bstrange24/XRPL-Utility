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
import * as xrpl from 'xrpl';
import { XrplService } from '../../../services/xrpl-services/xrpl.service';
import { WalletManagerService } from '../../../services/wallets/manager/wallet-manager.service';
import { FieldHelpComponent } from '../field-help/field-help.component';
import { LoanBrokerStoreService } from '../../../services/loan-broker/loan-broker-store/loan-broker-store.service';

@Component({
     selector: 'app-transaction-options-section',
     standalone: true,
     imports: [CommonModule, FormsModule, NgIcon, FocusBorderDirective, LucideAngularModule, XrplExpirationInputComponent, FieldHelperComponent, FieldHelpComponent, InputIconsComponent, SelectSearchDropdownComponent, OverlayModule],
     templateUrl: './transaction-options-section.component.html',
     styleUrl: './transaction-options-section.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionOptionsSectionComponent {
     private readonly themeService = inject(ThemeService);
     private readonly xrplService = inject(XrplService);
     private readonly walletManagerService = inject(WalletManagerService);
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
     public readonly loanBrokerStoreService = inject(LoanBrokerStoreService);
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

     activeTab = input.required<
          | 'sendXrp'
          | 'createCredential'
          | 'createPaymentChannel'
          | 'fundPaymentChannel'
          | 'acceptCredential'
          | 'deleteCredential'
          | 'verifyCredential'
          | 'cashCheck'
          | 'cancelCheck'
          | 'createCheck'
          | 'deleteAccount'
          | 'modifyDepositAuth'
          | 'finishEscrow'
          | 'claimPaymentChannel'
          | 'withdrawlVault'
          | 'coverWithdraw'
          | 'confidentialMpt'
          | 'set'
          | 'delete'
          | 'accept'
          | 'verify'
          | 'setPermissionedDomain'
          | 'deletePermissionedDomain'
          | 'issueCurrency'
          | 'createMpt'
          | 'modifyBroker'
          | 'createBroker'
          | 'createVault'
          | 'createEscrow'
          | 'updateMpt'
          | 'sendCurrency'
     >();
     @Input() wantsOptions: boolean = this.txUiService.wantsOptions();
     optionsValidationChange = output<{
          hasError: boolean;
          message: string;
          errors: string[];
     }>();
     credentialAction = output<'CY' | 'CN'>();
     credentialActionCanSubmit = input<boolean>(false);
     readonly depositAuthCredentialMode = signal<'authorize' | 'unauthorize'>('authorize');
     readonly showDepositAuthCredentialsHelper = signal(false);
     readonly depositAuthCredentialsHelperItems = ['Authorize mode adds 1 to 8 accepted, unexpired credential objects owned by the transaction sender.', 'Unauthorize mode removes currently authorized credentials from the selected account.', 'Each credential is identified by its issuer and credential type.'];

     setDepositAuthCredentialMode(mode: 'authorize' | 'unauthorize') {
          this.depositAuthCredentialMode.set(mode);
          if (mode === 'unauthorize') {
               this.accountConfiguratorStoreService.setField('unauthorizeCredentials', []);
          }
     }

     toggleDepositAuthUnauthorizeCredential(credential: xrpl.AuthorizeCredential, selected: boolean) {
          const key = `${credential.Credential.Issuer}|${credential.Credential.CredentialType}`.toUpperCase();
          const current = this.accountConfiguratorStoreService.unauthorizeCredentials() as xrpl.AuthorizeCredential[];
          const next = selected ? [...current, { Credential: { ...credential.Credential } }] : current.filter(item => `${item.Credential.Issuer}|${item.Credential.CredentialType}`.toUpperCase() !== key);
          this.accountConfiguratorStoreService.setField('unauthorizeCredentials', next);
     }

     isDepositAuthUnauthorizeCredentialSelected(credential: xrpl.AuthorizeCredential): boolean {
          const key = `${credential.Credential.Issuer}|${credential.Credential.CredentialType}`.toUpperCase();
          return (this.accountConfiguratorStoreService.unauthorizeCredentials() as xrpl.AuthorizeCredential[]).some(item => `${item.Credential.Issuer}|${item.Credential.CredentialType}`.toUpperCase() === key);
     }

     getSortedDepositAuthCredentials(): xrpl.AuthorizeCredential[] {
          const credentials = this.accountConfiguratorStoreService.authorizeCredentials() as xrpl.AuthorizeCredential[];
          return [...credentials].sort((left, right) => {
               const leftSubjects = this.getDepositAuthCredentialSubjects(left);
               const rightSubjects = this.getDepositAuthCredentialSubjects(right);
               const leftSubject = this.getDisplayAddress(leftSubjects[0] || '').toLowerCase();
               const rightSubject = this.getDisplayAddress(rightSubjects[0] || '').toLowerCase();
               if (leftSubject !== rightSubject) return leftSubject.localeCompare(rightSubject);

               const leftIssuer = this.getDisplayAddress(left.Credential.Issuer).toLowerCase();
               const rightIssuer = this.getDisplayAddress(right.Credential.Issuer).toLowerCase();
               if (leftIssuer !== rightIssuer) return leftIssuer.localeCompare(rightIssuer);

               return (left.Credential.CredentialType || '').localeCompare(right.Credential.CredentialType || '');
          });
     }

     getGroupedDepositAuthCredentials(): Array<{ subject: string; label: string; credentials: xrpl.AuthorizeCredential[] }> {
          const groups = new Map<string, xrpl.AuthorizeCredential[]>();
          for (const credential of this.accountConfiguratorStoreService.authorizeCredentials() as xrpl.AuthorizeCredential[]) {
               const subjects = this.getDepositAuthCredentialSubjects(credential);
               for (const subject of subjects.length > 0 ? subjects : ['']) {
                    const key = subject.toUpperCase();
                    const group = groups.get(key) ?? [];
                    group.push(credential);
                    groups.set(key, group);
               }
          }

          return [...groups.entries()]
               .map(([key, credentials]) => {
                    const subject = credentials[0] ? (this.getDepositAuthCredentialSubjects(credentials[0]).find(value => value.toUpperCase() === key) ?? '') : '';
                    const label = this.getDisplayAddress(subject);
                    const sortedCredentials = [...credentials].sort((left, right) => {
                         const leftIssuer = this.getDisplayAddress(left.Credential.Issuer).toLowerCase();
                         const rightIssuer = this.getDisplayAddress(right.Credential.Issuer).toLowerCase();
                         if (leftIssuer !== rightIssuer) return leftIssuer.localeCompare(rightIssuer);
                         return (left.Credential.CredentialType || '').localeCompare(right.Credential.CredentialType || '');
                    });
                    return { subject, label: label || 'Unknown Subject', credentials: sortedCredentials };
               })
               .sort((left, right) => left.label.toLowerCase().localeCompare(right.label.toLowerCase()));
     }

     getDepositAuthCredentialSubjects(credential: xrpl.AuthorizeCredential): string[] {
          const issuer = credential?.Credential?.Issuer?.trim() ?? '';
          const credentialType = credential?.Credential?.CredentialType?.trim().toUpperCase() ?? '';
          if (!issuer || !credentialType) return [];

          const directSubjects = (credential as any).Subjects as string[] | undefined;
          if (directSubjects?.length) return [...new Set(directSubjects)];

          const loadedSubjects = this.depositAuthCredentialSubjects()[`${issuer}|${credentialType}`];
          if (loadedSubjects?.length) return [...new Set(loadedSubjects)];

          const credentials = [...((this.credentialStore.existingCredentials?.() ?? []) as any[]), ...((this.credentialStore.subjectCredentials?.() ?? []) as any[])];
          const subjects = credentials
               .filter(item => String(item?.Issuer ?? '').toUpperCase() === issuer.toUpperCase() && String(item?.CredentialType ?? '').toUpperCase() === credentialType)
               .map(item => String(item?.Subject ?? '').trim())
               .filter(subject => !!subject);

          return [...new Set(subjects)];
     }

     async loadDepositAuthCredentialSubjects(credentials: xrpl.AuthorizeCredential[]): Promise<void> {
          const issuerKeys = [...new Set(credentials.map(credential => credential?.Credential?.Issuer?.trim()).filter(issuer => !!issuer))];
          if (issuerKeys.length === 0) return;

          try {
               const client = await this.xrplService.getClient();
               for (const issuer of issuerKeys) {
                    const pairKeys = credentials.filter(credential => credential?.Credential?.Issuer?.trim() === issuer).map(credential => `${issuer}|${credential.Credential.CredentialType?.trim().toUpperCase()}`);
                    const unresolvedKeys = pairKeys.filter(key => !this.loadedDepositAuthCredentialSubjectKeys.has(key));
                    if (unresolvedKeys.length === 0) continue;

                    const response = await this.xrplService.getAccountObjects(client, issuer as string, 'validated', 'credential');
                    const objects = (response.result.account_objects as any[]).filter(obj => obj.LedgerEntryType === 'Credential');

                    for (const pairKey of unresolvedKeys) {
                         const [, credentialType] = pairKey.split('|');
                         const subjects = [
                              ...new Set(
                                   objects
                                        .filter(obj => String(obj.Issuer ?? '').toUpperCase() === String(issuer).toUpperCase() && String(obj.CredentialType ?? '').toUpperCase() === credentialType)
                                        .map(obj => String(obj.Subject ?? '').trim())
                                        .filter(subject => !!subject)
                              ),
                         ];
                         this.depositAuthCredentialSubjects.update(values => ({ ...values, [pairKey]: subjects }));
                         this.loadedDepositAuthCredentialSubjectKeys.add(pairKey);
                    }
               }
          } catch {
               // Ledger lookup failures leave the subject list empty rather than blocking Deposit Authorization.
          }
     }

     getDisplayAddress(address: string | null | undefined): string {
          if (!address) return '';
          const normalizedAddress = address.toLowerCase();
          const wallet = this.walletManagerService.wallets().find(item => (item.classicAddress || item.address)?.toLowerCase() === normalizedAddress);
          return wallet?.name?.trim() || address;
     }

     getReadableCredentialType(credentialType: string): string {
          const hex = credentialType?.trim() ?? '';
          if (!hex || !/^[A-Fa-f0-9]+$/.test(hex) || hex.length % 2 !== 0) return '';

          let readable = '';
          for (let index = 0; index < hex.length; index += 2) {
               const charCode = parseInt(hex.slice(index, index + 2), 16);
               if (charCode < 32 || charCode > 126) return '';
               readable += String.fromCharCode(charCode);
          }
          return readable;
     }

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
     readonly authorizeCredentialAcceptance = signal<Record<string, 'accepted' | 'notAccepted' | 'expired' | 'notFound' | 'checking'>>({});
     readonly credentialAcceptanceStatus = signal<Record<string, 'accepted' | 'notAccepted' | 'expired' | 'notFound' | 'checking'>>({});
     readonly depositAuthCredentialSubjects = signal<Record<string, string[]>>({});
     private readonly loadedDepositAuthCredentialSubjectKeys = new Set<string>();

     isCredentialIdTab(tab: string): boolean {
          return ['finishEscrow', 'claimPaymentChannel', 'withdrawlVault', 'coverWithdraw', 'confidentialMpt'].includes(tab);
     }

     constructor() {
          effect(() => {
               this.optionsValidationChange.emit({
                    hasError: this.hasOptionsValidationError(),
                    message: this.optionsErrorMessage(),
                    errors: this.optionsErrorMessages(),
               });
          });

          effect(() => {
               const credentials = this.accountConfiguratorStoreService.authorizeCredentials() as xrpl.AuthorizeCredential[];
               void this.loadDepositAuthCredentialSubjects(credentials);
          });

          effect(() => {
               const id = this.newCredentialId();
               if (/^[A-Fa-f0-9]{64}$/.test(id.trim())) {
                    void this.validateCredentialIdAcceptance(id.trim());
               }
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

          if (this.isEnteredCredentialIdInvalid()) return false;
          if (this.activeTab() === 'sendXrp' || this.activeTab() === 'finishEscrow' || this.activeTab() === 'claimPaymentChannel' || this.activeTab() === 'withdrawlVault' || this.activeTab() === 'coverWithdraw' || this.activeTab() === 'confidentialMpt' || this.activeTab() === 'deleteAccount') {
               return this.getCredentialAcceptanceStatus(id) === 'accepted';
          }
          return true;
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
          void this.validateCredentialIdAcceptance(newId);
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
          void this.validateCredentialIdAcceptance(newValue);
     }

     addDepositAuthCredential(kind: string) {
          const field = kind === 'authorize' ? 'authorizeCredentialDrafts' : 'unauthorizeCredentials';
          const credentials = this.accountConfiguratorStoreService[field]() as xrpl.AuthorizeCredential[];
          if (credentials.length >= 8) return;
          this.accountConfiguratorStoreService.setField(field, [...credentials, kind === 'authorize' ? { Credential: { Issuer: '', CredentialType: '' }, Subject: '' } : { Credential: { Issuer: '', CredentialType: '' } }] as any);
     }

     removeDepositAuthCredential(kind: string, index: number) {
          const field = kind === 'authorize' ? 'authorizeCredentialDrafts' : 'unauthorizeCredentials';
          const credentials = this.accountConfiguratorStoreService[field]() as xrpl.AuthorizeCredential[];
          this.accountConfiguratorStoreService.setField(
               field,
               credentials.filter((_, i) => i !== index)
          );
     }

     updateDepositAuthCredential(kind: string, index: number, part: 'Issuer' | 'CredentialType' | 'Subject', value: string) {
          const field = kind === 'authorize' ? 'authorizeCredentialDrafts' : 'unauthorizeCredentials';
          const credentials = (this.accountConfiguratorStoreService[field]() as any[]).map((credential, i) => {
               if (i !== index) return credential;
               if (part === 'Subject') return { ...credential, Subject: value.trim() };
               return { ...credential, Credential: { ...credential.Credential, [part]: value.trim() } };
          });
          this.accountConfiguratorStoreService.setField(field, credentials);
          if (kind === 'authorize') {
               void this.validateAuthorizeCredentialAcceptance(credentials[index]);
          }
     }

     isDepositAuthCredentialIssuerInvalid(credential: xrpl.AuthorizeCredential): boolean {
          return !!credential.Credential.Issuer && !xrpl.isValidAddress(credential.Credential.Issuer);
     }

     isDepositAuthCredentialTypeInvalid(credential: xrpl.AuthorizeCredential): boolean {
          const type = credential.Credential.CredentialType?.trim();
          return !!type && !/^[A-Fa-f0-9]{1,64}$/.test(type);
     }

     xrplIsValidAddress(address: string): boolean {
          return !!address && xrpl.isValidAddress(address);
     }

     getCredentialAcceptanceStatus(id: string): 'accepted' | 'notAccepted' | 'expired' | 'notFound' | 'checking' | 'invalid' {
          const trimmed = id?.trim();
          if (!trimmed) return 'invalid';
          if (!/^[A-Fa-f0-9]{64}$/.test(trimmed)) return 'invalid';
          const liveStatus = this.credentialAcceptanceStatus()[trimmed.toUpperCase()];
          if (liveStatus) return liveStatus;

          const existing = (this.credentialStore.existingCredentials?.() ?? []) as any[];
          const subject = (this.credentialStore.subjectCredentials?.() ?? []) as any[];
          const credential = [...existing, ...subject].find(item => String(item?.index ?? '').toUpperCase() === trimmed.toUpperCase());
          if (!credential) return 'checking';
          if (this.isLedgerCredentialExpired(credential)) return 'expired';
          return this.credentialUtilService.isCredentialAccepted(credential) ? 'accepted' : 'notAccepted';
     }

     isLedgerCredentialExpired(credential: any): boolean {
          const expiration = Number(credential?.Expiration);
          if (!Number.isFinite(expiration) || expiration <= 0) return false;
          const rippleEpochSeconds = 946684800;
          return rippleEpochSeconds + expiration <= Date.now() / 1000;
     }

     async validateCredentialIdAcceptance(id: string): Promise<void> {
          const trimmed = id?.trim();
          if (!trimmed) return;
          const key = trimmed.toUpperCase();
          if (!/^[A-Fa-f0-9]{64}$/.test(trimmed)) {
               this.credentialAcceptanceStatus.update(values => ({ ...values, [key]: 'notFound' }));
               return;
          }
          this.credentialAcceptanceStatus.update(values => ({ ...values, [key]: 'checking' }));
          try {
               const client = await this.xrplService.getClient();
               const response = await client.request({
                    command: 'ledger_entry',
                    index: trimmed,
                    ledger_index: 'validated',
               } as any);
               const node = (response as any).result?.node ?? (response as any).node ?? null;
               if (!node || node.LedgerEntryType !== 'Credential') {
                    this.credentialAcceptanceStatus.update(values => ({ ...values, [key]: 'notFound' }));
                    return;
               }
               if (this.isLedgerCredentialExpired(node)) {
                    this.credentialAcceptanceStatus.update(values => ({ ...values, [key]: 'expired' }));
               } else if ((Number(node.Flags ?? 0) & 65536) !== 0) {
                    this.credentialAcceptanceStatus.update(values => ({ ...values, [key]: 'accepted' }));
               } else {
                    this.credentialAcceptanceStatus.update(values => ({ ...values, [key]: 'notAccepted' }));
               }
          } catch {
               this.credentialAcceptanceStatus.update(values => ({ ...values, [key]: 'notFound' }));
          }
     }

     isCredentialIdAcceptedInvalid(id: string): boolean {
          const status = this.getCredentialAcceptanceStatus(id);
          return status === 'notAccepted' || status === 'expired' || status === 'notFound';
     }

     getCredentialAcceptanceError(id: string): string {
          const status = this.getCredentialAcceptanceStatus(id);
          if (status === 'invalid') return 'Credential ID must be a 64-character hexadecimal value.';
          if (status === 'notAccepted') return `Credential ${id} has not been accepted.`;
          if (status === 'expired') return `Credential ${id} has expired.`;
          if (status === 'notFound') return `Credential ${id} was not found on the selected account.`;
          return '';
     }

     getAuthorizeCredentialKey(credential: any): string {
          const issuer = credential?.Credential?.Issuer?.trim() ?? '';
          const credentialType = credential?.Credential?.CredentialType?.trim() ?? '';
          const subject = credential?.Subject?.trim() ?? '';
          return `${issuer}|${credentialType}|${subject}`.toUpperCase();
     }

     async validateAuthorizeCredentialAcceptance(credential: any): Promise<void> {
          const issuer = credential?.Credential?.Issuer?.trim();
          const credentialType = credential?.Credential?.CredentialType?.trim();
          const subject = credential?.Subject?.trim();
          const key = this.getAuthorizeCredentialKey(credential);
          if (!issuer || !credentialType || !subject || !xrpl.isValidAddress(subject) || !xrpl.isValidAddress(issuer) || !/^[A-Fa-f0-9]{1,64}$/.test(credentialType)) {
               this.authorizeCredentialAcceptance.update(values => ({ ...values, [key]: 'checking' }));
               return;
          }

          this.authorizeCredentialAcceptance.update(values => ({ ...values, [key]: 'checking' }));
          try {
               const client = await this.xrplService.getClient();
               const response = await this.xrplService.getAccountObjects(client, subject, 'validated', 'credential');
               const objects = response.result.account_objects as any[];
               const isCredentialId = /^[A-Fa-f0-9]{64}$/.test(credentialType);
               const match = objects.find(obj => {
                    if (obj.LedgerEntryType !== 'Credential') return false;
                    if (isCredentialId) {
                         return String(obj.index ?? '').toUpperCase() === credentialType.toUpperCase();
                    }
                    return String(obj.Issuer ?? '').toUpperCase() === issuer.toUpperCase() && String(obj.Subject ?? '').toUpperCase() === subject.toUpperCase() && String(obj.CredentialType ?? '').toUpperCase() === credentialType.toUpperCase();
               });
               const status = match ? (this.isLedgerCredentialExpired(match) ? 'expired' : (Number(match.Flags ?? 0) & 65536) !== 0 ? 'accepted' : 'notAccepted') : 'notFound';
               this.authorizeCredentialAcceptance.update(values => ({ ...values, [key]: status }));

               if (match) {
                    const drafts = this.accountConfiguratorStoreService.authorizeCredentialDrafts() as any[];
                    const resolved = drafts.map(draft => {
                         if (this.getAuthorizeCredentialKey(draft) !== key) return draft;
                         return {
                              ...draft,
                              ResolvedIssuer: String(match.Issuer ?? issuer),
                              ResolvedCredentialType: String(match.CredentialType ?? credentialType),
                              ResolvedSubject: String(match.Subject ?? subject),
                         };
                    });
                    this.accountConfiguratorStoreService.setField('authorizeCredentialDrafts', resolved);
               }
          } catch {
               this.authorizeCredentialAcceptance.update(values => ({ ...values, [key]: 'notFound' }));
          }
     }

     getAuthorizeCredentialAcceptanceStatus(credential: xrpl.AuthorizeCredential): 'accepted' | 'notAccepted' | 'expired' | 'notFound' | 'checking' {
          const key = this.getAuthorizeCredentialKey(credential as any);
          return this.authorizeCredentialAcceptance()[key] ?? 'checking';
     }

     canSubmitDepositAuthCredentials(kind: string): boolean {
          const field = kind === 'authorize' ? 'authorizeCredentialDrafts' : 'unauthorizeCredentials';
          const credentials = this.accountConfiguratorStoreService[field]() as xrpl.AuthorizeCredential[];
          if (!this.credentialActionCanSubmit() || credentials.length < 1 || credentials.length > 8) return false;

          if (kind === 'authorize') {
               for (const credential of credentials) {
                    if (!(credential as any).Subject || !xrpl.isValidAddress((credential as any).Subject)) return false;
                    if (this.getAuthorizeCredentialAcceptanceStatus(credential) !== 'accepted') return false;
               }
          }

          const seen = new Set<string>();
          for (const credential of credentials) {
               const issuer = credential.Credential.Issuer?.trim();
               const credentialType = credential.Credential.CredentialType?.trim();
               if (!issuer || !xrpl.isValidAddress(issuer)) return false;
               if (!credentialType || !/^[A-Fa-f0-9]{1,64}$/.test(credentialType)) return false;
               const subject = kind === 'authorize' ? (credential as any).Subject?.trim() : '';
               const key = kind === 'authorize' ? `${issuer}|${credentialType.toUpperCase()}|${subject.toUpperCase()}` : `${issuer}|${credentialType.toUpperCase()}`;
               if (seen.has(key)) return false;
               seen.add(key);
          }
          return true;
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

          if (currentTab === 'deleteAccount' || this.isCredentialIdTab(currentTab)) {
               if (this.credentialValidatorService.hasInvalidCredentialIDs()) {
                    errors.push('Credential IDs must be valid 64-character hexadecimal values');
               }
               if (this.credentialStore.credentialIDs().length > 8) {
                    errors.push('A maximum of 8 Credential IDs may be included');
               }
               this.credentialStore.credentialIDs().forEach((id: string) => {
                    const status = this.getCredentialAcceptanceStatus(id);
                    if (status === 'notAccepted') {
                         errors.push(`Credential ${id} has not been accepted.`);
                    } else if (status === 'expired') {
                         errors.push(`Credential ${id} has expired.`);
                    } else if (status === 'notFound') {
                         errors.push(`Credential ${id} was not found on the ledger.`);
                    }
               });
               this.credentialStore.credentialIDs().forEach((id: string) => {
                    const status = this.getCredentialAcceptanceStatus(id);
                    if (status === 'notAccepted') {
                         errors.push(`Credential ${id} has not been accepted.`);
                    } else if (status === 'expired') {
                         errors.push(`Credential ${id} has expired.`);
                    } else if (status === 'notFound') {
                         errors.push(`Credential ${id} was not found on the selected account.`);
                    }
               });
               if (this.credentialStore.credentialIDs().length > 8) {
                    errors.push('A maximum of 8 Credential IDs may be included');
               }
               if (this.isEnteredCredentialIdInvalid()) {
                    errors.push('New Credential ID must be a valid 64-character hexadecimal Credential ID');
               }
          }

          if (currentTab === 'modifyDepositAuth') {
               const credentialGroups = [
                    ['Authorize Credentials', this.accountConfiguratorStoreService.authorizeCredentialDrafts()],
                    ['Unauthorize Credentials', this.accountConfiguratorStoreService.unauthorizeCredentials()],
               ] as const;

               credentialGroups.forEach(([label, credentials]) => {
                    if (credentials.length > 8) {
                         errors.push(`${label} must contain no more than 8 credentials.`);
                    }

                    credentials.forEach((credential: xrpl.AuthorizeCredential, index: number) => {
                         const issuer = credential.Credential.Issuer?.trim();
                         const type = credential.Credential.CredentialType?.trim();
                         if (!issuer) {
                              errors.push(`${label} Credential ${index + 1}: Issuer is required.`);
                         } else if (!xrpl.isValidAddress(issuer)) {
                              errors.push(`${label} Credential ${index + 1}: Issuer must be a valid XRP address.`);
                         }
                         if (!type) {
                              errors.push(`${label} Credential ${index + 1}: Credential ID is required.`);
                         } else if (!/^[A-Fa-f0-9]{1,64}$/.test(type)) {
                              errors.push(`${label} Credential ${index + 1}: Credential ID must be 1 to 64 hexadecimal characters.`);
                         }
                         if (label === 'Authorize Credentials') {
                              const subject = (credential as any).Subject?.trim();
                              if (!subject) {
                                   errors.push(`${label} Credential ${index + 1}: Credential Subject is required.`);
                              } else if (!xrpl.isValidAddress(subject)) {
                                   errors.push(`${label} Credential ${index + 1}: Credential Subject must be a valid XRP address.`);
                              }
                         }
                         if (label === 'Authorize Credentials') {
                              const status = this.getAuthorizeCredentialAcceptanceStatus(credential);
                              if (status === 'notAccepted') {
                                   errors.push(`${label} Credential ${index + 1} has not been accepted.`);
                              } else if (status === 'expired') {
                                   errors.push(`${label} Credential ${index + 1} has expired.`);
                              } else if (status === 'notFound') {
                                   errors.push(`${label} Credential ${index + 1} was not found for the entered Credential Subject.`);
                              }
                         }
                    });

                    const seen = new Set<string>();
                    credentials.forEach((credential: xrpl.AuthorizeCredential) => {
                         const subject = (credential as any).Subject?.trim() ?? '';
                         const key = `${credential.Credential.Issuer}|${credential.Credential.CredentialType}|${subject}`.toUpperCase();
                         if (seen.has(key)) {
                              errors.push(`${label} cannot contain duplicate credentials.`);
                         }
                         seen.add(key);
                    });
               });
          }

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

          if (currentTab === 'deleteAccount' || currentTab === 'withdrawlVault') {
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

          if ((currentTab === 'createBroker' || currentTab === 'modifyBroker') && this.loanBrokerDataError()) {
               errors.push(this.loanBrokerDataError());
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

     get loanBrokerData(): string {
          return this.loanBrokerStoreService.data() ?? '';
     }

     set loanBrokerData(value: string) {
          this.loanBrokerStoreService.setField('data', value);
     }

     loanBrokerDataByteLength = computed(() => new TextEncoder().encode(this.loanBrokerData).length);

     loanBrokerDataError = computed(() => (this.loanBrokerDataByteLength() > 256 ? 'Loan Broker data exceeds 256 bytes.' : ''));

     // Toggle Methods
     toggleOptionalFieldsHelper() {
          this.showOptionalFieldsHelper.set(!this.showOptionalFieldsHelper());
     }

     toggleCredentialOptionsHelper() {
          this.showCredentialOptionsHelper.set(!this.showCredentialOptionsHelper());
     }

     toggleDepositAuthCredentialsHelper() {
          this.showDepositAuthCredentialsHelper.update(value => !value);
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

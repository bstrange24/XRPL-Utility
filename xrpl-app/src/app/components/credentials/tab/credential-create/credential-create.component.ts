import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CredentialStore } from '../../../../services/credentials/credential-store/credential-store.service';
import { CredentialUtilService } from '../../../../services/credentials/credential-util/credential-util.service';
import { SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { CredentialValidatorService } from '../../../../services/shared/validators/credential-validator/credential-validator.service';
import { AppConstants } from '../../../../core/app.constants';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import * as xrpl from 'xrpl';

@Component({
     selector: 'app-credential-create',
     standalone: true,
     imports: [CommonModule, FormsModule, SelectSearchDropdownComponent, FieldHelperComponent, MatSlideToggleModule, NgIcon, LucideAngularModule, FocusBorderDirective, InputIconsComponent],
     templateUrl: './credential-create.component.html',
     styleUrl: './credential-create.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CredentialCreateComponent {
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly credentialStore = inject(CredentialStore);
     public readonly credentialUtilService = inject(CredentialUtilService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly credentialValidatorService = inject(CredentialValidatorService);

     readonly subjectHelperItems = AppConstants.SUBJECT_HELPER_ITEMS;
     readonly credentialTypeHelperItems = AppConstants.CREDENTIAL_TYPE_HELPER_ITEMS;
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;

     // Inputs from parent
     view = input.required<any>();
     destinationItems = input.required<any[]>();
     selectedDestinationItem = input.required<any>();
     destinationSearchQuery = input.required<string>();
     wantsOptions = input.required<boolean>();
     canSubmit = input<boolean>(false);
     tab = input.required<string>();
     selectedDestinationAddress = input<string>();
     currentAddress = input<string>('');
     lastIntendedDestination = input<string>('');
     resetValidation = input<number>(0);

     // Track destination validation status from dropdown
     isDestinationValid = signal(false);

     // Outputs to parent
     performAction = output<void>();
     clearFields = output<void>();
     searchQueryChange = output<string>();
     destinationChange = output<any>();
     optionsToggled = output<boolean>();
     toggleOptions = output<boolean>();
     canCreateCredentialChange = output<boolean>();
     validationChange = output<string[]>();

     // UI State
     private readonly isSubjectValid = signal(false);
     private readonly optionsHasError = signal(false);
     private readonly optionsErrorMsg = signal('');
     private readonly optionsErrors = signal<string[]>([]);
     readonly showSubjectHelper = signal(false);
     readonly showCredentialTypeHelper = signal(false);
     readonly showOptionalFieldsHelper = signal(false);
     readonly hasUserInteracted = signal(false);
     readonly subjectInteracted = signal(false);
     readonly credentialTypeInteracted = signal(false);

     constructor() {
          effect(() => {
               this.resetValidation();
               this.hasUserInteracted.set(false);
               this.subjectInteracted.set(false);
               this.credentialTypeInteracted.set(false);
               this.isSubjectValid.set(false);
          });

          // Emit overall validation status whenever relevant signals change
          effect(() => {
               this.canCreateCredentialChange.emit(this.canCreateCredential());
          });

          effect(() => {
               this.validationChange.emit(this.validationErrorMessages());
          });
     }

     // Forward events to parent
     handleSearchQueryChange(query: string) {
          const trimmedQuery = query?.trim() ?? '';
          if (trimmedQuery) {
               this.hasUserInteracted.set(true);
               this.subjectInteracted.set(true);
          } else {
               // Clearing a previously invalid value removes that field's error.
               // It should not convert an empty field into a required-field error.
               this.subjectInteracted.set(false);
          }
          this.searchQueryChange.emit(query);
     }

     handleDestinationChange(item: any) {
          this.hasUserInteracted.set(true);
          this.subjectInteracted.set(true);
          this.destinationChange.emit(item);
     }

     onSubjectValidationChange(isValid: boolean) {
          this.isSubjectValid.set(isValid);
     }

     onCredentialTypeInput(event: Event) {
          const input = event.target as HTMLInputElement;
          const value = input.value?.trim() ?? '';
          if (value) {
               this.hasUserInteracted.set(true);
               this.credentialTypeInteracted.set(true);
          } else {
               // Clearing the field removes its stale invalid-value summary.
               this.credentialTypeInteracted.set(false);
          }
          this.credentialValidatorService.onCredentialTypeInput(event);
     }

     clearCredentialType() {
          this.credentialUtilService.setCredentialType('');
          this.credentialTypeInteracted.set(false);
     }

     onOptionsToggled(enabled: boolean) {
          this.txUiService.toggleOptions(enabled);
          this.optionsToggled.emit(enabled);
     }

     toggleSubjectHelper() {
          this.showSubjectHelper.set(!this.showSubjectHelper());
     }

     toggleCredentialTypeHelper() {
          this.showCredentialTypeHelper.set(!this.showCredentialTypeHelper());
     }

     toggleOptionalFieldsHelper() {
          this.showOptionalFieldsHelper.set(!this.showOptionalFieldsHelper());
     }

     isCredentialTypeLengthValid() {
          return this.credentialValidatorService.isCredentialTypeLengthValid();
     }

     // The shared destination handling clears a destination that equals the active wallet.
     // An issuer may issue a credential to itself, so keep that subject from the credential store.
     subjectAddress = computed(() => {
          const chosen = (this.selectedDestinationAddress()?.trim() || this.destinationSearchQuery()?.trim() || '').trim();
          if (chosen) return chosen;
          const stored = this.credentialStore.subject()?.trim() ?? '';
          return stored && stored === this.currentAddress() ? stored : '';
     });

     subjectAddressValid = computed(() => {
          const address = this.subjectAddress();
          return !!address && xrpl.isValidAddress(address);
     });

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
          if (validation.hasError) this.hasUserInteracted.set(true);
          this.optionsHasError.set(validation.hasError);
          this.optionsErrorMsg.set(validation.message || '');
          this.optionsErrors.set(validation.errors || []);
     }

     canCreateCredential = computed(() => {
          const subjectValid = this.subjectAddressValid();
          const type = this.credentialStore.credentialType()?.trim() ?? '';

          // Require both fields to be non-empty + valid
          if (!subjectValid) return false;
          if (!type) return false; // ← empty Credential Type disables button

          // Only block on actual validation errors (not empty)
          if (this.credentialValidatorService.isCredentialTypeInvalid()) return false;

          if (this.txUiService.wantsOptions() && this.optionsHasError()) return false;
          if (this.txUiService.wantsOptions() && new TextEncoder().encode(this.credentialStore.uri?.()?.trim() ?? '').length > 256) return false;

          return true;
     });

     shouldShowCredentialTypeError = computed(() => {
          const type = this.credentialStore.credentialType()?.trim() ?? '';
          return type.length > 0 && this.credentialValidatorService.isCredentialTypeInvalid();
     });

     isCredentialTypeValidForStyling = computed(() => {
          const type = this.credentialStore.credentialType()?.trim() ?? '';
          return type.length === 0 || this.credentialValidatorService.isCredentialTypeValid();
     });

     validationErrorMessages = computed(() => {
          const errors: string[] = [];
          if (!this.hasUserInteracted()) return errors;

          const subjectAddress = this.subjectAddress();
          if (this.subjectInteracted()) {
               if (!subjectAddress) {
                    errors.push('Subject address is required.');
               } else if (!this.subjectAddressValid()) {
                    errors.push('Subject address is not a valid XRPL address.');
               }
          }

          // Credential type validation error
          const credentialType = this.credentialStore.credentialType()?.trim() ?? '';
          if (this.credentialTypeInteracted()) {
               if (!credentialType) {
                    errors.push('Credential type is required.');
               } else if (this.credentialValidatorService.isCredentialTypeInvalid() || this.shouldShowCredentialTypeError()) {
                    errors.push(this.credentialValidatorService.credentialTypeErrorMessage());
               }
          }

          // Options errors (URI, expiration, etc.)
          if (this.txUiService.wantsOptions() && this.optionsHasError()) {
               errors.push(...this.optionsErrors());
          }

          // The ledger limits the URI to 256 bytes, which can be fewer than 256 characters.
          const uri = this.txUiService.wantsOptions() ? (this.credentialStore.uri?.()?.trim() ?? '') : '';
          const uriBytes = uri ? new TextEncoder().encode(uri).length : 0;
          if (uriBytes > 256 && !errors.some(error => error.startsWith('URI exceeds'))) {
               errors.push(`URI is ${uriBytes} bytes. The credential URI is limited to 256 bytes.`);
          }

          return errors;
     });

     // Check if there are any validation errors
     hasValidationErrors = computed(() => {
          if (!this.subjectAddressValid()) return true;
          if (this.credentialValidatorService.isCredentialTypeInvalid()) return true;
          if (this.txUiService.wantsOptions() && this.optionsHasError()) return true;
          return false;
     });

     hasAnyOptionEnabled = computed(() => this.xrplTxOptionsStore.isMemoEnabled() || this.xrplTxOptionsStore.useMultiSign() || this.xrplTxOptionsStore.isRegularKeyAddress() || this.xrplTxOptionsStore.isTicket() || this.xrplTxOptionsStore.isSimulateEnabled());
}

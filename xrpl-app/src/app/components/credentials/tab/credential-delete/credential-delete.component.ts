import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CredentialStore } from '../../../../services/credentials/credential-store/credential-store.service';
import { CredentialUtilService } from '../../../../services/credentials/credential-util/credential-util.service';
import { SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { CredentialViewModelService } from '../../../../services/credentials/credential-view-model/credential-view-model.service';
import { NgIcon } from '@ng-icons/core';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { LucideAngularModule } from 'lucide-angular';
import { AppConstants } from '../../../../core/app.constants';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { ErrorMessageComponent } from '../../../shared/ui-components/error-message/error-message.component';

@Component({
     selector: 'app-credential-delete',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, SelectSearchDropdownComponent, NgIcon, LucideAngularModule, ErrorMessageComponent],
     templateUrl: './credential-delete.component.html',
     styleUrl: './credential-delete.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CredentialDeleteComponent {
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly credentialStore = inject(CredentialStore);
     public readonly credentialUtilService = inject(CredentialUtilService);
     public readonly credentialViewModel = inject(CredentialViewModelService);

     // Helper Items
     readonly credentialDeleteSelectorHelperItems = AppConstants.CREDENTIAL_DELETE_SELECTOR_HELPER_ITEMS;
     readonly credentialIssuerHelperItems = AppConstants.CREDENTIAL_ISSUER_DELETE_HELPER_ITEMS;
     readonly credentialSubjectHelperItems = AppConstants.CREDENTIAL_SUBJECT_DELETE_HELPER_ITEMS;
     readonly credentialIdHelperItems = AppConstants.CREDENTIAL_ID_DELETE_HELPER_ITEMS;

     view = input.required<any>(); // contains selectedCredentialItem, etc.
     creds = input.required<any>(); // ← added: creds.dropdown
     canSubmit = input<boolean>(false);
     resetValidation = input<number>(0);

     // Outputs to parent
     performAction = output<void>();
     clearFields = output<void>();
     searchQueryChange = output<string>();
     destinationChange = output<any>();
     selectCredential = output<{ item: any; source: 'dropdown' | 'list' }>(); // ← we'll emit this
     validationChange = output<string[]>();

     // UI Signals
     showCredentialDeleteSelectorHelper = signal(false);
     showCredentialIssuerHelper = signal(false);
     showCredentialSubjectHelper = signal(false);
     showCredentialIdHelper = signal(false);
     hasUserInteracted = signal(false);
     validationErrorMessages = computed(() => (this.hasUserInteracted() && !this.credentialStore.credentialID() ? ['Credential selection is required.'] : []));

     constructor() {
          effect(() => {
               this.resetValidation();
               this.hasUserInteracted.set(false);
          });
          effect(() => {
               this.validationChange.emit(this.validationErrorMessages());
          });
     }

     // Forward events to parent if needed
     handleSearchQueryChange(query: string) {
          const trimmedQuery = query?.trim() ?? '';
          if (trimmedQuery) {
               this.hasUserInteracted.set(true);
          } else {
               this.hasUserInteracted.set(false);
          }
          this.searchQueryChange.emit(query);
     }

     onCredentialSelected(item: any) {
          if (!item) {
               // Clearing or starting a new dropdown search removes the stale selection error.
               this.hasUserInteracted.set(false);
          }
          this.selectCredential.emit({ item, source: 'dropdown' });
     }

     handleDestinationChange(item: any) {
          this.destinationChange.emit(item);
     }

     // Toggle Methods
     toggleCredentialSelectorHelper() {
          this.showCredentialDeleteSelectorHelper.set(!this.showCredentialDeleteSelectorHelper());
     }

     toggleCredentialIssuerHelper() {
          this.showCredentialIssuerHelper.set(!this.showCredentialIssuerHelper());
     }

     toggleCredentialSubjectHelper() {
          this.showCredentialSubjectHelper.set(!this.showCredentialSubjectHelper());
     }

     toggleCredentialIdHelper() {
          this.showCredentialIdHelper.set(!this.showCredentialIdHelper());
     }
}

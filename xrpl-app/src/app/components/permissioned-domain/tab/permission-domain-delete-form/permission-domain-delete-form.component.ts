import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { PermissionedDomainViewModelService } from '../../../../services/permissioned-domain/permissioned-domain-view-model/permissioned-domain-view-model.service';
import { SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { LucideAngularModule } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { AppConstants } from '../../../../core/app.constants';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { WarningMessageComponent } from '../../../shared/ui-components/warning-message/warning-message.component';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';

@Component({
     selector: 'app-permission-domain-delete-form',
     standalone: true,
     imports: [CommonModule, NgIcon, FormsModule, FieldHelperComponent, SelectSearchDropdownComponent, LucideAngularModule, WarningMessageComponent],
     templateUrl: './permission-domain-delete-form.component.html',
     styleUrl: './permission-domain-delete-form.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PermissionDomainDeleteFormComponent {
     permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     permissionedDomainViewModelService = inject(PermissionedDomainViewModelService);
     txUiService = inject(TransactionUiService);

     readonly pDomainDeleteSelectorHelperItems = AppConstants.PDOMAIN_DELETE_SELECTOR_HELPER_ITEMS;
     readonly pDomainIdHelperItems = AppConstants.PDOMAIN_ID_HELPER_ITEMS;
     readonly safeWarningMessage = computed(() => this.txUiService.warningMessage?.replaceAll('<', '&lt;').replaceAll('>', '&gt;') ?? '');

     // Inputs
     view = input.required<any>();
     canSubmit = input<boolean>(false);

     // Outputs
     performAction = output<void>();
     clearFields = output<void>();
     onDomainSelected = output<any>(); // pass the selected item up
     searchQueryChange = output<string>(); // pass the selected item up
     validationChange = output<string[]>();

     // UI Signals
     showPDomainDeleteSelectorHelper = signal(false);
     showPDomainIdHelper = signal(false);
     hasUserInteracted = signal(false);
     domainSearchQuery = signal('');
     isDomainValid = signal(true);

     constructor() {
          effect(() => {
               this.validationChange.emit(this.validationErrorMessages());
          });
          effect(() => {
               if (!this.permissionedDomainStoreService.selectedDomainId()) {
                    if (!this.domainSearchQuery()) {
                         this.hasUserInteracted.set(false);
                    }
               }
          });
     }

     handleSearchQueryChange(query: string) {
          const trimmedQuery = query?.trim() ?? '';
          this.domainSearchQuery.set(trimmedQuery);
          if (trimmedQuery) {
               this.hasUserInteracted.set(true);
          } else {
               this.hasUserInteracted.set(false);
          }
          this.searchQueryChange.emit(query);
     }

     handleDomainSelected(item: any) {
          if (!item) {
               this.domainSearchQuery.set('');
               this.hasUserInteracted.set(false);
          } else {
               this.hasUserInteracted.set(true);
          }
          this.onDomainSelected.emit(item);
     }

     onDomainValidationChange(isValid: boolean) {
          this.isDomainValid.set(isValid);
     }

     validationErrorMessages = computed(() => {
          if (!this.hasUserInteracted()) return [];
          if (!this.domainSearchQuery()) return [];
          if (!this.isDomainValid()) {
               return ['No matching Permissioned Domain found.'];
          }
          return [];
     });

     // Toggle Methods
     togglePDomainSelectorHelper() {
          this.showPDomainDeleteSelectorHelper.set(!this.showPDomainDeleteSelectorHelper());
     }

     togglePDomainIdHelper() {
          this.showPDomainIdHelper.set(!this.showPDomainIdHelper());
     }
}

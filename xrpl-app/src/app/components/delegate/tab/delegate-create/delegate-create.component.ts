import { CommonModule } from '@angular/common';
import { Component, computed, effect, input, output, signal } from '@angular/core';

import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { DelegateAction, DelegatePermissionCategory, DelegatePermissionSection } from '../../constants/delegate.types';
import { LucideAngularModule } from 'lucide-angular';
import { categoryForKey } from '../../constants/delegate-permission-categories';
import { NgIcon } from '@ng-icons/core';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';

const SECTION_ORDER: { key: DelegatePermissionCategory; label: string; description: string }[] = [
     { key: 'trustline', label: 'Trustline', description: 'Choose which trust line actions the delegate may perform for this account.' },
     { key: 'accountSettings', label: 'Account Settings', description: 'Choose which account settings the delegate may update.' },
     { key: 'payment', label: 'Payment', description: 'Choose which payment-related permissions to grant to the delegate.' },
     { key: 'mpts', label: 'MPTs', description: 'Choose which multipurpose token controls the delegate may manage.' },
     { key: 'confidentialMpt', label: 'Confidential MPT', description: 'Choose which confidential multipurpose token actions the delegate may perform.' },
     { key: 'other', label: 'Other', description: 'Choose additional permissions that are not included in another section.' },
];

@Component({
     selector: 'app-delegate-create',
     standalone: true,
     imports: [CommonModule, FocusBorderDirective, SelectSearchDropdownComponent, LucideAngularModule, NgIcon, FieldHelperComponent],
     templateUrl: './delegate-create.component.html',
     styleUrl: './delegate-create.component.css',
})
export class DelegateCreateComponent {
     destinationItems = input.required<SelectItem[]>();
     selectedDestinationItem = input<SelectItem | null>(null);
     destinationSearchQuery = input<string>('');
     actions = input.required<DelegateAction[]>();
     selectedActions = input.required<Set<number>>();
     destinationChange = output<string>();
     searchQueryChange = output<string>();
     actionToggle = output<number>();
     validationChange = output<string[]>();

     private readonly isDestinationValid = signal(true);
     private readonly destinationInteracted = signal(false);
     readonly showDelegateAccountHelper = signal(false);
     readonly showDelegatePermissionsHelper = signal(false);
     readonly delegateAccountHelperItems = ['Choose the XRPL account that will act as the delegate.', 'The selected delegate can perform only the permissions you grant in this flow.'];
     readonly delegatePermissionsHelperItems = ['Select up to 10 permission values for the delegate.', 'Permissions not selected remain unavailable to that delegate for this account.'];

     toggleDelegateAccountHelper(): void {
          this.showDelegateAccountHelper.update(value => !value);
     }

     toggleDelegatePermissionsHelper(): void {
          this.showDelegatePermissionsHelper.update(value => !value);
     }

     constructor() {
          effect(() => {
               this.validationChange.emit(this.validationErrorMessages());
          });
     }

     handleSearchQueryChange(query: string) {
          const trimmedQuery = query?.trim() ?? '';
          if (trimmedQuery) {
               this.destinationInteracted.set(true);
          } else {
               this.destinationInteracted.set(false);
          }
          this.searchQueryChange.emit(query);
     }

     handleDestinationChange(destination: string) {
          if (destination) {
               this.destinationInteracted.set(true);
          } else {
               this.destinationInteracted.set(false);
          }
          this.destinationChange.emit(destination);
     }

     onDestinationValidationChange(isValid: boolean) {
          this.isDestinationValid.set(isValid);
     }

     validationErrorMessages = computed(() => {
          if (!this.destinationInteracted()) return [];

          const address = this.destinationSearchQuery()?.trim() || this.selectedDestinationItem()?.id?.trim() || '';
          if (!address) return [];
          if (!this.isDestinationValid()) {
               return ['Delegate account address is invalid. Please enter a valid XRP address.'];
          }
          return [];
     });

     permissionSections = computed<DelegatePermissionSection[]>(() => {
          const grouped = new Map<DelegatePermissionCategory, DelegateAction[]>();
          for (const action of this.actions()) {
               const category = categoryForKey(action.key);
               if (!category) {
                    console.warn(`[DelegateCreate] No category mapped for key "${action.key}"`);
                    continue;
               }
               const list = grouped.get(category);
               if (list) {
                    list.push(action);
               } else {
                    grouped.set(category, [action]);
               }
          }
          const sections = SECTION_ORDER.map(({ key, label, description }) => ({ key, label, description, actions: grouped.get(key) ?? [] })).filter(s => s.actions.length > 0);
          return sections;
     });
}

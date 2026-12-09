import { CommonModule } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';

import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { DelegateAction, DelegatePermissionCategory, DelegatePermissionSection } from '../../constants/delegate.types';
import { LucideAngularModule } from 'lucide-angular';
import { categoryForKey } from '../../constants/delegate-permission-categories';
import { ValidationErrorsComponent } from '../../../shared/validation-errors/validation-errors.component';

const SECTION_ORDER: { key: DelegatePermissionCategory; label: string }[] = [
     { key: 'trustline', label: 'Trustline' },
     { key: 'accountSettings', label: 'Account Settings' },
     { key: 'payment', label: 'Payment' },
     { key: 'mpts', label: 'MPTs' },
     { key: 'confidentialMpt', label: 'Confidential MPT' },
     { key: 'other', label: 'Other' },
];

@Component({
     selector: 'app-delegate-create',
     standalone: true,
     imports: [CommonModule, FocusBorderDirective, SelectSearchDropdownComponent, LucideAngularModule, ValidationErrorsComponent],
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

     private readonly isDestinationValid = signal(true);
     private readonly destinationInteracted = signal(false);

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
          const sections = SECTION_ORDER.map(({ key, label }) => ({ key, label, actions: grouped.get(key) ?? [] })).filter(s => s.actions.length > 0);
          console.log(
               '[DelegateCreate] sections →',
               sections.map(s => ({ key: s.key, count: s.actions.length, keys: s.actions.map(a => a.key) }))
          );
          return sections;
     });
}

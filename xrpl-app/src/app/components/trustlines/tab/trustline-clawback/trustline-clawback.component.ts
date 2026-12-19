import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, computed, effect, inject, input, Input, output, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TrustlineViewModelService } from '../../../../services/trustlines/trustline-view-model/trustline-view-model.service';
import { SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { AppConstants } from '../../../../core/app.constants';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { NgIcon } from '@ng-icons/core';
import * as xrpl from 'xrpl';

@Component({
     selector: 'app-trustline-clawback',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, SelectSearchDropdownComponent, NgIcon],
     templateUrl: './trustline-clawback.component.html',
     styleUrl: './trustline-clawback.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrustlineClawbackComponent {
     public readonly viewModel = inject(TrustlineViewModelService);

     readonly clawbackDestinationHelperItems = AppConstants.CLAWBACK_DESTINATION_HELPER_ITEMS;

     @Input() activeTab!: 'issueCurrency' | 'clawbackTokens';

     @Input() destinationTag: string = '';
     @Output() destinationTagChange = new EventEmitter<string>();

     view = input.required<any>();
     destinationItems = input.required<any[]>();
     selectedDestinationItem = input.required<any>();
     destinationSearchQuery = input.required<string>();
     canSubmit = input<boolean>(false);

     performAction = output<void>();
     clearFields = output<void>();
     searchQueryChange = output<string>();
     destinationChange = output<any>();
     validationErrorsChange = output<string[]>();

     // UI State
     showClawbackDestinationHelper = signal(false);
     isDestinationValid = signal(true);
     destinationInteracted = signal(false);
     destinationSearchValue = signal('');

     constructor() {
          effect(() => {
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });
     }

     handleSearchQueryChange(query: string) {
          const trimmedQuery = query?.trim() ?? '';
          this.destinationSearchValue.set(trimmedQuery);
          this.destinationInteracted.set(trimmedQuery.length > 0);
          this.searchQueryChange.emit(query);
     }

     handleDestinationChange(item: any) {
          if (!item) {
               this.destinationSearchValue.set('');
               this.destinationInteracted.set(false);
          } else {
               this.destinationSearchValue.set(item.id || '');
               this.destinationInteracted.set(true);
          }
          this.destinationChange.emit(item);
     }

     onDestinationValidationChange(isValid: boolean) {
          this.isDestinationValid.set(isValid);
     }

     validationErrorMessages = computed(() => {
          const address = this.destinationSearchValue() || this.destinationSearchQuery()?.trim() || '';
          if (this.destinationInteracted() && address && !xrpl.isValidAddress(address)) {
               return ['Destination address is invalid.'];
          }
          return [];
     });

     // Toggle Method
     toggleDestinationHelper() {
          this.showClawbackDestinationHelper.set(!this.showClawbackDestinationHelper());
     }
}

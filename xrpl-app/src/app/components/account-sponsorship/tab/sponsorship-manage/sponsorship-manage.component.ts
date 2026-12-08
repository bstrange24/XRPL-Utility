import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, signal, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import { SponsorshipStoreService } from '../../../../services/sponsorship/sponsorship-store/sponsorship-store.service';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { SIGNATURE_REQUIREMENT, SPONSORSHIP_FIELD_HELPERS, SignatureRequirement } from '../../constants/sponsorship.constants';
import { SponsorshipFormState } from '../../constants/sponsorship.types';
import { LucideAngularModule } from 'lucide-angular';

@Component({
     selector: 'app-sponsorship-manage',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent],
     templateUrl: './sponsorship-manage.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SponsorshipManageComponent {
     readonly store = inject(SponsorshipStoreService);
     readonly destinationItems = input.required<SelectItem[]>();
     readonly sponseeSearchQuery = signal('');
     readonly fieldHelpers = SPONSORSHIP_FIELD_HELPERS;
     readonly showCounterpartyHelper = signal(false);
     readonly showFeeBudgetHelper = signal(false);
     readonly showMaxFeeHelper = signal(false);
     readonly showReserveAllowanceHelper = signal(false);
     readonly showFeeSignatureHelper = signal(false);
     readonly showReserveSignatureHelper = signal(false);
     readonly signatureRequirementItems: SelectItem[] = [
          { id: SIGNATURE_REQUIREMENT.UNCHANGED, display: 'Leave unchanged' },
          { id: SIGNATURE_REQUIREMENT.REQUIRED, display: 'Require sponsor co-signature' },
          { id: SIGNATURE_REQUIREMENT.NOT_REQUIRED, display: 'Do not require sponsor co-signature' },
     ];

     setField<K extends keyof SponsorshipFormState>(field: K, value: SponsorshipFormState[K]): void {
          this.store.setFormField(field, value);
     }

     setNumericField(field: 'feeBudgetDeltaXrp' | 'maxFeeXrp' | 'ownerCountDelta', value: number | string | null): void {
          this.setField(field, value === null ? '' : String(value));
     }

     selectedSponseeItem(): SelectItem | null {
          const address = this.store.counterpartyAddress().trim();
          if (!address) return null;
          return this.destinationItems().find(item => item.id === address) ?? { id: address, display: address };
     }

     onSponseeSearchQueryChange(query: string): void {
          this.sponseeSearchQuery.set(query);
          if (query) this.setField('counterpartyAddress', query);
     }

     onSponseeSelected(item: SelectItem | null): void {
          this.setField('counterpartyAddress', item?.id ?? '');
     }

     selectedSignatureRequirementItem(value: SignatureRequirement): SelectItem | null {
          return this.signatureRequirementItems.find(item => item.id === value) ?? null;
     }

     updateSignatureRequirement(field: 'feeSignatureRequirement' | 'reserveSignatureRequirement', item: SelectItem | null): void {
          const value = item?.id;
          if (value === SIGNATURE_REQUIREMENT.REQUIRED || value === SIGNATURE_REQUIREMENT.NOT_REQUIRED) {
               this.setField(field, value);
               return;
          }
          this.setField(field, SIGNATURE_REQUIREMENT.UNCHANGED);
     }

     toggleHelper(helper: WritableSignal<boolean>): void {
          helper.update(value => !value);
     }
}

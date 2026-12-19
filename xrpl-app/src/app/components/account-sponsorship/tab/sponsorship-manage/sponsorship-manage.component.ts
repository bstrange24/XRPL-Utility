import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import { SponsorshipStoreService } from '../../../../services/sponsorship/sponsorship-store/sponsorship-store.service';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { SIGNATURE_REQUIREMENT, SPONSORSHIP_FIELD_HELPERS, SignatureRequirement } from '../../constants/sponsorship.constants';
import { SponsorshipFormState } from '../../constants/sponsorship.types';
import { LucideAngularModule } from 'lucide-angular';
import * as xrpl from 'xrpl';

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
     readonly validationChange = output<string[]>();
     private readonly hasInteracted = signal(false);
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
          this.hasInteracted.set(true);
          this.setField(field, value === null ? '' : String(value));
     }

     selectedSponseeItem(): SelectItem | null {
          const address = this.store.counterpartyAddress().trim();
          if (!address) return null;
          return this.destinationItems().find(item => item.id === address) ?? { id: address, display: address };
     }

     onSponseeSearchQueryChange(query: string): void {
          this.hasInteracted.set(true);
          this.sponseeSearchQuery.set(query);
          if (query) this.setField('counterpartyAddress', query);
     }

     onSponseeSelected(item: SelectItem | null): void {
          this.hasInteracted.set(true);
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

     feeBudgetDeltaError(): string {
          const value = this.store.feeBudgetDeltaXrp().trim();
          if (!value) return '';
          if (!/^-?(?:0|[1-9]\d*)(?:\.\d{1,6})?$/.test(value) || /^[-]?0+(?:\.0+)?$/.test(value)) {
               return 'Enter a non-zero XRP amount with no more than six decimal places.';
          }
          return '';
     }

     maxFeeError(): string {
          const value = this.store.maxFeeXrp().trim();
          if (!value) return '';
          if (!/^(?:0|[1-9]\d*)(?:\.\d{1,6})?$/.test(value)) {
               return 'Enter zero or a positive XRP amount with no more than six decimal places.';
          }
          return '';
     }

     ownerCountDeltaError(): string {
          const value = this.store.ownerCountDelta().trim();
          if (!value) return '';
          const number = Number(value);
          if (!/^-?\d+$/.test(value) || number === 0 || !Number.isSafeInteger(number)) {
               return 'Enter a non-zero whole number.';
          }
          return '';
     }

     toggleHelper(helper: WritableSignal<boolean>): void {
          helper.update(value => !value);
     }

     constructor() {
          effect(() => {
               if (!this.hasInteracted()) {
                    this.validationChange.emit([]);
                    return;
               }
               const errors: string[] = [];
               if (this.sponseeSearchQuery().trim() && !xrpl.isValidAddress(this.sponseeSearchQuery().trim())) {
                    errors.push('Sponsee account must be a valid XRPL address.');
               }
               if (this.feeBudgetDeltaError()) errors.push(this.feeBudgetDeltaError());
               if (this.maxFeeError()) errors.push(this.maxFeeError());
               if (this.ownerCountDeltaError()) errors.push(this.ownerCountDeltaError());
               this.validationChange.emit(errors);
          });
     }
}

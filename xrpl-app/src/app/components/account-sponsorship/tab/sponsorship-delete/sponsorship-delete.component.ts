import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import { SponsorshipStoreService } from '../../../../services/sponsorship/sponsorship-store/sponsorship-store.service';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { SPONSORSHIP_FIELD_HELPERS, SPONSORSHIP_ROLE } from '../../constants/sponsorship.constants';
import { SponsorshipFormState } from '../../constants/sponsorship.types';
import { LucideAngularModule } from 'lucide-angular';
import * as xrpl from 'xrpl';

@Component({
     selector: 'app-sponsorship-delete',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent],
     templateUrl: './sponsorship-delete.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SponsorshipDeleteComponent {
     readonly store = inject(SponsorshipStoreService);
     readonly validationChange = output<string[]>();
     private readonly hasInteracted = signal(false);
     readonly destinationItems = input.required<SelectItem[]>();
     readonly sponseeSearchQuery = signal('');
     readonly fieldHelpers = SPONSORSHIP_FIELD_HELPERS;
     readonly showAccountRoleHelper = signal(false);
     readonly showCounterpartyHelper = signal(false);
     readonly showDeleteRelationshipHelper = signal(false);
     readonly sponsorshipRoleItems: SelectItem[] = [
          { id: SPONSORSHIP_ROLE.SPONSOR, display: 'I am the sponsor' },
          { id: SPONSORSHIP_ROLE.SPONSEE, display: 'I am the sponsee' },
     ];

     setField<K extends keyof SponsorshipFormState>(field: K, value: SponsorshipFormState[K]): void {
          this.store.setFormField(field, value);
     }

     selectedSponsorshipRoleItem(): SelectItem | null {
          return this.sponsorshipRoleItems.find(item => item.id === this.store.sponsorshipRole()) ?? null;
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

     updateSponsorshipRole(item: SelectItem | null): void {
          const role = item?.id;
          this.sponseeSearchQuery.set('');
          this.setField('sponsorshipRole', role === SPONSORSHIP_ROLE.SPONSEE ? SPONSORSHIP_ROLE.SPONSEE : SPONSORSHIP_ROLE.SPONSOR);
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
               const address = this.store.counterpartyAddress().trim();
               this.validationChange.emit(address && xrpl.isValidAddress(address) ? [] : ['Counterparty account must be a valid XRPL address.']);
          });
     }
}

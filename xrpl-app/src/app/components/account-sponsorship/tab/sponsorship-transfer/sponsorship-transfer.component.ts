import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import { SponsorshipStoreService } from '../../../../services/sponsorship/sponsorship-store/sponsorship-store.service';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { SPONSORSHIP_FIELD_HELPERS, SPONSORSHIP_TRANSFER_ACTION } from '../../constants/sponsorship.constants';
import { SponsorshipFormState } from '../../constants/sponsorship.types';
import { LucideAngularModule } from 'lucide-angular';

@Component({
     selector: 'app-sponsorship-transfer',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent],
     templateUrl: './sponsorship-transfer.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SponsorshipTransferComponent {
     readonly store = inject(SponsorshipStoreService);
     readonly walletManagerService = inject(WalletManagerService);
     readonly destinationItems = input.required<SelectItem[]>();
     readonly transferSponseeSearchQuery = signal('');
     readonly fieldHelpers = SPONSORSHIP_FIELD_HELPERS;
     readonly showTransferActionHelper = signal(false);
     readonly showObjectIdHelper = signal(false);
     readonly showSponseeHelper = signal(false);
     readonly showNewSponsorHelper = signal(false);
     readonly transferActionItems: SelectItem[] = [
          { id: SPONSORSHIP_TRANSFER_ACTION.END, display: 'End sponsorship' },
          { id: SPONSORSHIP_TRANSFER_ACTION.CREATE, display: 'Sponsor an unsponsored account or object' },
          { id: SPONSORSHIP_TRANSFER_ACTION.REASSIGN, display: 'Reassign to a new sponsor' },
     ];

     readonly sponsorWalletItems = computed<SelectItem[]>(() => {
          const currentAddress = this.walletManagerService.selectedWallet()?.classicAddress;
          return this.walletManagerService
               .wallets()
               .map(wallet => ({
                    id: wallet.classicAddress,
                    display: wallet.name || 'Wallet',
                    secondary: wallet.classicAddress,
                    isCurrentAccount: wallet.classicAddress === currentAddress,
               }));
     });

     readonly selectedSponsorWalletItem = computed(() => {
          const address = this.store.newSponsorAddress();
          return this.sponsorWalletItems().find(item => item.id === address) ?? null;
     });

     setField<K extends keyof SponsorshipFormState>(field: K, value: SponsorshipFormState[K]): void {
          this.store.setFormField(field, value);
     }

     selectedTransferActionItem(): SelectItem | null {
          return this.transferActionItems.find(item => item.id === this.store.transferAction()) ?? null;
     }

     selectedTransferSponseeItem(): SelectItem | null {
          const address = this.store.transferSponsee().trim();
          if (!address) return null;
          return this.destinationItems().find(item => item.id === address) ?? { id: address, display: address };
     }

     onTransferSponseeSearchQueryChange(query: string): void {
          this.transferSponseeSearchQuery.set(query);
          if (query) this.setField('transferSponsee', query);
     }

     onTransferSponseeSelected(item: SelectItem | null): void {
          this.setField('transferSponsee', item?.id ?? '');
     }

     updateTransferAction(item: SelectItem | null): void {
          const action = item?.id;
          this.transferSponseeSearchQuery.set('');
          if (action === SPONSORSHIP_TRANSFER_ACTION.CREATE || action === SPONSORSHIP_TRANSFER_ACTION.REASSIGN) {
               this.setField('transferAction', action);
               return;
          }
          this.setField('transferAction', SPONSORSHIP_TRANSFER_ACTION.END);
     }

     updateSponsorWallet(item: SelectItem | null): void {
          this.setField('newSponsorAddress', item?.id ?? '');
     }

     toggleHelper(helper: WritableSignal<boolean>): void {
          helper.update(value => !value);
     }
}

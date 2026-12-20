import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, WritableSignal } from '@angular/core';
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
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { TransactionDropdownService } from '../../../../services/transaction-dropdown/transaction-dropdown.service';
import * as xrpl from 'xrpl';

@Component({
     selector: 'app-sponsorship-transfer',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent, InputIconsComponent],
     templateUrl: './sponsorship-transfer.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SponsorshipTransferComponent {
     readonly store = inject(SponsorshipStoreService);
     readonly validationChange = output<string[]>();
     private readonly hasInteracted = signal(false);
     readonly walletManagerService = inject(WalletManagerService);
     private readonly transactionDropdownService = inject(TransactionDropdownService);
     readonly destinationItems = input.required<SelectItem[]>();
     readonly transferSponseeSearchQuery = signal('');
     readonly newSponsorSearchQuery = signal('');
     readonly fieldHelpers = SPONSORSHIP_FIELD_HELPERS;
     readonly showTransferActionHelper = signal(false);
     readonly showObjectIdHelper = signal(false);
     readonly showSponseeHelper = signal(false);
     readonly showNewSponsorHelper = signal(false);
     readonly transferActionItems: SelectItem[] = [
          { id: SPONSORSHIP_TRANSFER_ACTION.END, display: 'End reserve sponsorship' },
          { id: SPONSORSHIP_TRANSFER_ACTION.CREATE, display: 'Start reserve sponsorship for account or object' },
          { id: SPONSORSHIP_TRANSFER_ACTION.REASSIGN, display: 'Reassign reserve sponsorship' },
     ];

     readonly sponsorWalletItems = computed<SelectItem[]>(() => {
          const currentAddress = this.walletManagerService.selectedWallet()?.classicAddress;
           const walletItems = this.walletManagerService.wallets().map(wallet => ({
                id: wallet.classicAddress,
                display: wallet.name || 'Wallet',
                secondary: wallet.classicAddress,
                isCurrentAccount: wallet.classicAddress === currentAddress,
           }));
           const customItems = this.transactionDropdownService.customDestinations().map(destination => ({
                id: destination.address,
                display: destination.name || 'Custom Wallet',
                secondary: destination.address,
                isCurrentAccount: destination.address === currentAddress,
           }));
           const itemsByAddress = new Map<string, SelectItem>();
           walletItems.forEach(item => itemsByAddress.set(item.id, item));
           customItems.forEach(item => {
                if (!itemsByAddress.has(item.id)) itemsByAddress.set(item.id, item);
           });
           return Array.from(itemsByAddress.values());
     });

     readonly selectedSponsorWalletItem = computed(() => {
          const address = this.store.newSponsorAddress();
          return this.sponsorWalletItems().find(item => item.id === address) ?? null;
     });

     readonly isNewSponsorCurrentWallet = computed(() => {
          const sponsor = this.store.newSponsorAddress().trim();
          const current = this.walletManagerService.selectedWallet()?.classicAddress?.trim() ?? '';
          return !!sponsor && !!current && sponsor === current;
     });

     readonly objectIdItems = computed<SelectItem[]>(() =>
          this.store.accountObjects()
               .filter((object: any) => typeof object.index === 'string' && object.index.trim() && object.LedgerEntryType !== 'Sponsorship')
               .map((object: any) => {
                    const type = typeof object.LedgerEntryType === 'string' ? object.LedgerEntryType : 'Ledger Object';
                    const id = object.index as string;
                    const shortenedId = id.length > 16 ? `${id.slice(0, 8)} ... ${id.slice(-8)}` : id;
                    return {
                         id,
                         display: `${type} (ID: ${shortenedId})`,
                         isCurrentAccount: false,
                         isCurrentCode: false,
                         isCurrentToken: id.toLowerCase() === this.store.objectId().trim().toLowerCase(),
                    };
               })
     );

     readonly selectedObjectIdItem = computed(() => {
          const id = this.store.objectId().trim();
          if (!id) return null;
          return this.objectIdItems().find(item => item.id.toLowerCase() === id.toLowerCase()) ?? null;
     });

     updateObjectIdFromInput(value: string): void {
          this.hasInteracted.set(true);
          this.setField('objectId', value.trim());
     }

     isObjectIdValid(): boolean {
          const value = this.store.objectId().trim();
          if (!value) return true;
          return /^[0-9A-Fa-f]{64}$/.test(value);
     }

     isObjectIdInvalid(): boolean {
          const value = this.store.objectId().trim();
          if (!value) return false;
          return !this.isObjectIdValid();
     }

     updateObjectIdFromDropdown(item: SelectItem | null): void {
          this.hasInteracted.set(true);
          this.setField('objectId', item?.id ?? '');
     }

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
          this.hasInteracted.set(true);
          this.transferSponseeSearchQuery.set(query);
          if (query) {
               this.setField('transferSponsee', query);
               if (xrpl.isValidAddress(query.trim())) {
                    this.transactionDropdownService.addCustomDestinationIfNew(query);
               }
          }
     }

     onTransferSponseeSelected(item: SelectItem | null): void {
          this.hasInteracted.set(true);
          this.setField('transferSponsee', item?.id ?? '');
     }

     updateTransferAction(item: SelectItem | null): void {
          const action = item?.id;
          this.transferSponseeSearchQuery.set('');
          this.setField('objectId', '');
          if (action === SPONSORSHIP_TRANSFER_ACTION.CREATE || action === SPONSORSHIP_TRANSFER_ACTION.REASSIGN) {
               this.setField('transferAction', action);
               return;
          }
          this.setField('transferAction', SPONSORSHIP_TRANSFER_ACTION.END);
     }

     updateSponsorWallet(item: SelectItem | null): void {
          this.hasInteracted.set(true);
          this.setField('newSponsorAddress', item?.id ?? '');
          this.newSponsorSearchQuery.set('');
     }

     onNewSponsorSearchQueryChange(query: string): void {
          this.hasInteracted.set(true);
          this.newSponsorSearchQuery.set(query);
          if (query) {
               this.setField('newSponsorAddress', query);
               if (xrpl.isValidAddress(query.trim())) {
                    this.transactionDropdownService.addCustomDestinationIfNew(query);
               }
          }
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
               if (this.isObjectIdInvalid()) errors.push('Object ID must be a 64-character hexadecimal ledger index.');
               if (this.store.transferAction() === 'end') {
                    const sponsee = this.store.transferSponsee().trim();
                    if (sponsee && !xrpl.isValidAddress(sponsee)) errors.push('Sponsee account must be a valid XRPL address.');
               } else {
                    const sponsor = this.store.newSponsorAddress().trim();
                    if (sponsor && !xrpl.isValidAddress(sponsor)) errors.push('New sponsor account must be a valid XRPL address.');
                    if (this.isNewSponsorCurrentWallet()) errors.push('The new sponsor account must differ from the selected wallet.');
               }
               this.validationChange.emit(errors);
          });
     }
}

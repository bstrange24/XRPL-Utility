import { ChangeDetectionStrategy, Component, computed, effect, inject, Input, output, signal } from '@angular/core';
import { SelectSearchDropdownComponent, SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { NgIcon } from '@ng-icons/core';
import { EscrowStoreService } from '../../../../services/escrow/escrow-store/escrow-store.service';
import { EscrowTransactionViewModelService } from '../../../../services/escrow/escrow-transaction-view-model/escrow-transaction-view-model.service';
import { EscrowUtilService } from '../../../../services/escrow/escrow-util/escrow-util.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { LucideAngularModule } from 'lucide-angular';
import { AppConstants } from '../../../../core/app.constants';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { WarningMessageComponent } from '../../../shared/ui-components/warning-message/warning-message.component';
import { EscrowLookupComponent } from '../../ui-components/escrow-lookup/escrow-lookup.component';

@Component({
     selector: 'app-escrows-cancel',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, LucideAngularModule, MatSlideToggleModule, SelectSearchDropdownComponent, NgIcon, WarningMessageComponent, EscrowLookupComponent],
     templateUrl: './escrows-cancel.component.html',
     styleUrl: './escrows-cancel.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EscrowsCancelComponent {
     public readonly escrowStoreService = inject(EscrowStoreService);
     public readonly escrowUtilService = inject(EscrowUtilService);
     public readonly viewModel = inject(EscrowTransactionViewModelService);
     private readonly walletManager = inject(WalletManagerService);
     readonly validationErrorsChange = output<string[]>();

     constructor() {
          effect(() => {
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });
     }

     readonly escrowSelectorHelperItems = AppConstants.ESCROW_SELECTOR_HELPER_ITEMS;
     readonly escrowSequenceHelperItems = AppConstants.ESCROW_SEQUENCE_HELPER_ITEMS;
     readonly escrowAmountHelperItems = AppConstants.ESCROW_AMOUNT_FINISH_HELPER_ITEMS;
     readonly escrowCreatorHelperItems = AppConstants.ESCROW_CREATOR_HELPER_ITEMS;
     readonly escrowDestinationHelperItems = AppConstants.ESCROW_DESTINATION_FINISH_HELPER_ITEMS;

     // UI Signals
     showEscrowSelectorHelper = signal(false);
     showEscrowSequenceHelper = signal(false);
     showEscrowAmountHelper = signal(false);
     showEscrowCreatorHelper = signal(false);
     showEscrowDestinationHelper = signal(false);
     private readonly escrowSearchQuery = signal('');
     private readonly escrowInteracted = signal(false);
     private readonly isEscrowValid = signal(true);
     readonly lookupValidationErrors = signal<string[]>([]);

     handleEscrowSearchQueryChange(query: string) {
          const trimmedQuery = query?.trim() ?? '';
          this.escrowSearchQuery.set(trimmedQuery);
          this.escrowInteracted.set(trimmedQuery.length > 0);
     }

     onEscrowValidationChange(isValid: boolean) {
          this.isEscrowValid.set(isValid);
     }

     validationErrorMessages = computed(() => {
          const errors: string[] = [];
          errors.push(...this.lookupValidationErrors());
          if (this.escrowInteracted() && this.escrowSearchQuery() && !this.isEscrowValid()) {
               errors.push('No matching escrow found.');
          }
          if (this.viewModel.selectedFullEscrow() && this.viewModel.readinessError()) {
               errors.push(this.viewModel.readinessError());
          }
          return errors;
     });

     @Input() isConditional = false;

     public get activeTab() {
          return this.viewModel.activeTab();
     }

     canCancelEscrow = computed(() => {
          return !!this.escrowStoreService.escrowSequenceNumber();
     });

     // Uses allEscrowsRaw filtered to Sender === currentWallet (cancel = creator)
     public escrowItems() {
          const address = this.walletManager.getSelectedWallet()?.address || '';
          return this.escrowUtilService.escrowItems(
               this.escrowStoreService.allEscrowsRaw(),
               address,
               true // true = cancelEscrow (filter by Sender)
          );
     }

     public selectedEscrowItem() {
          return this.viewModel.selectedEscrowItem();
     }

     public selectedEscrowIsExpired(): boolean {
          return this.viewModel.selectedEscrowIsExpired();
     }

     public onEscrowSelected(item: SelectItem | null) {
          if (!item?.id) {
               this.escrowSearchQuery.set('');
               this.escrowInteracted.set(false);
               this.escrowStoreService.setField('escrowSequenceNumber', '');
               this.escrowStoreService.setField('escrowOwner', '');
               return;
          }
          // Look up the Sender from allEscrowsRaw so escrowOwner is always correct
          const escrow = this.escrowStoreService.allEscrowsRaw().find((e: any) => `${e.Sender}:${e.EscrowSequence}` === item.id);
          if (escrow) {
               this.escrowStoreService.setField('escrowSequenceNumber', String(escrow.EscrowSequence));
               this.escrowStoreService.setField('escrowOwner', escrow.Sender);
          }
     }

     // Toggle Methods
     toggleEscrowSelectorHelper() {
          this.showEscrowSelectorHelper.set(!this.showEscrowSelectorHelper());
     }

     toggleEscrowSequenceHelper() {
          this.showEscrowSequenceHelper.set(!this.showEscrowSequenceHelper());
     }

     toggleEscrowAmountHelper() {
          this.showEscrowAmountHelper.set(!this.showEscrowAmountHelper());
     }

     toggleEscrowCreatorHelper() {
          this.showEscrowCreatorHelper.set(!this.showEscrowCreatorHelper());
     }

     toggleEscrowDestinationHelper() {
          this.showEscrowDestinationHelper.set(!this.showEscrowDestinationHelper());
     }
}

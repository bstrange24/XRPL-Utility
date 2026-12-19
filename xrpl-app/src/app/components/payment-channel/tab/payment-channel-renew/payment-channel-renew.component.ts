import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { PaymentChannelStoreService } from '../../../../services/payment-channel/payment-channel-store/payment-channel-store.service';
import { PaymentChannelViewModelService } from '../../../../services/payment-channel/payment-channel-transaction-view-model/payment-channel-view-model.service';
import { PaymentChannelUtilService } from '../../../../services/payment-channel/payment-channel-util/payment-channel-util.service';
import { SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { AppConstants } from '../../../../core/app.constants';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { ErrorMessageComponent } from '../../../shared/ui-components/error-message/error-message.component';

@Component({
     selector: 'app-payment-channel-renew',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, NgIcon, LucideAngularModule, SelectSearchDropdownComponent, ErrorMessageComponent],
     templateUrl: './payment-channel-renew.component.html',
     styleUrl: './payment-channel-renew.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentChannelRenewComponent {
     public readonly viewModel = inject(PaymentChannelViewModelService);
     resetTrigger = input<number>(0);
     public readonly paymentChannelUtilService = inject(PaymentChannelUtilService);
     public readonly paymentChannelStoreService = inject(PaymentChannelStoreService);
     validationErrorsChange = output<string[]>();

     // === Helper Items ===
     readonly renewPaymentChannelDetailsHelperItems = AppConstants.RENEW_PAYMENT_CHANNEL_DETAILS_HELPER_ITEMS;
     readonly channelSelectorHelperItems = AppConstants.CHANNEL_SELECTOR_HELPER_ITEMS;
     readonly channelIdHelperItems = AppConstants.PAYMENT_CHANNEL_ID_HELPER_ITEMS;

     // UI State
     showClosePaymentChannelDetailsHelper = signal(false);
     showChannelSelectorHelper = signal(false);
     showChannelIdHelper = signal(false);
     private readonly channelSearchQuery = signal('');
     private readonly channelInteracted = signal(false);
     private readonly isChannelValid = signal(true);

     constructor() {
          effect(() => {
               this.resetTrigger();
               this.channelSearchQuery.set('');
               this.channelInteracted.set(false);
               this.isChannelValid.set(true);
          });

          effect(() => {
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });
     }

     handleChannelSearchQueryChange(query: string) {
          const trimmedQuery = query?.trim() ?? '';
          this.channelSearchQuery.set(trimmedQuery);
          if (trimmedQuery) this.channelInteracted.set(true);
          else this.channelInteracted.set(false);
     }

     handleChannelSelected(item: any) {
          if (!item) {
               this.channelSearchQuery.set('');
               this.channelInteracted.set(false);
          }
          this.paymentChannelUtilService.selectChannel(item?.id ?? '', this.viewModel.activeTab());
     }

     onChannelValidationChange(isValid: boolean) {
          this.isChannelValid.set(isValid);
     }

     validationErrorMessages = computed(() => {
          if (this.channelInteracted() && this.channelSearchQuery() && !this.isChannelValid()) {
               return ['No matching payment channel found.'];
          }
          return [];
     });

     // Toggle Methods
     toggleClosePaymentChannelDetailsHelper() {
          this.showClosePaymentChannelDetailsHelper.set(!this.showClosePaymentChannelDetailsHelper());
     }

     toggleChannelSelectorHelper() {
          this.showChannelSelectorHelper.set(!this.showChannelSelectorHelper());
     }

     toggleChannelIdHelper() {
          this.showChannelIdHelper.set(!this.showChannelIdHelper());
     }
}

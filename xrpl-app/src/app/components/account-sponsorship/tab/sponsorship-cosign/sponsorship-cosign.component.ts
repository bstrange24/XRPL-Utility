import { ChangeDetectionStrategy, Component, inject, signal, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import { AppConstants } from '../../../../core/app.constants';
import { SponsorshipStoreService } from '../../../../services/sponsorship/sponsorship-store/sponsorship-store.service';
import { ToastService } from '../../../../services/utils/toast/toast.service';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { SPONSORSHIP_FIELD_HELPERS } from '../../constants/sponsorship.constants';
import { LucideAngularModule } from 'lucide-angular';

@Component({
     selector: 'app-sponsorship-cosign',
     standalone: true,
     imports: [FormsModule, FieldHelperComponent, LucideAngularModule, NgIcon],
     templateUrl: './sponsorship-cosign.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SponsorshipCosignComponent {
     readonly store = inject(SponsorshipStoreService);
     readonly fieldHelpers = SPONSORSHIP_FIELD_HELPERS;
     readonly showTransactionHelper = signal(false);
     readonly showSignedBlobHelper = signal(false);
     private readonly toastService = inject(ToastService);

     updateInput(value: string): void {
          this.store.setField('signedTransactionInput', value);
          this.store.clearSignedTransaction();
     }

     toggleHelper(helper: WritableSignal<boolean>): void {
          helper.update(value => !value);
     }

     async copyText(value: string): Promise<void> {
          try {
               await navigator.clipboard.writeText(value);
               this.toastService.success('Copied to clipboard.', AppConstants.TOAST.SUCCESS);
          } catch (error) {
               console.error('Unable to copy sponsorship data:', error);
               this.toastService.error('Could not access the clipboard. Select and copy the value manually.', AppConstants.TOAST.ERROR);
          }
     }
}

import { ChangeDetectionStrategy, Component, inject, signal, WritableSignal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

import { SponsorshipStoreService } from '../../../../services/sponsorship/sponsorship-store/sponsorship-store.service';
import { SponsorshipTransactionViewModelService } from '../../../../services/sponsorship/sponsorship-transaction-view-model/sponsorship-transaction-view-model.service';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { SPONSORSHIP_FIELD_HELPERS } from '../../constants/sponsorship.constants';
import { LucideAngularModule } from 'lucide-angular';

@Component({
     selector: 'app-sponsorship-ledger',
     standalone: true,
     imports: [FieldHelperComponent, LucideAngularModule, NgIcon],
     templateUrl: './sponsorship-ledger.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SponsorshipLedgerComponent {
     readonly store = inject(SponsorshipStoreService);
     readonly viewModel = inject(SponsorshipTransactionViewModelService);
     readonly fieldHelpers = SPONSORSHIP_FIELD_HELPERS;
     readonly showLedgerHelper = signal(false);

     toggleHelper(helper: WritableSignal<boolean>): void {
          helper.update(value => !value);
     }
}

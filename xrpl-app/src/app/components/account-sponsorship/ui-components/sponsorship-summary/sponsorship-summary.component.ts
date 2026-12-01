import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { SponsorshipTransactionViewModelService } from '../../../../services/sponsorship/sponsorship-transaction-view-model/sponsorship-transaction-view-model.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { SummaryContainerComponent } from '../../../shared/ui-components/summary/summary-container/summary-container.component';
import { SummaryItemComponent } from '../../../shared/ui-components/summary/summary-item/summary-item.component';

@Component({
     selector: 'app-sponsorship-summary',
     standalone: true,
     imports: [SummaryContainerComponent, SummaryItemComponent],
     templateUrl: './sponsorship-summary.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SponsorshipSummaryComponent {
     readonly viewModel = inject(SponsorshipTransactionViewModelService);
     readonly copyUtilService = inject(CopyUtilService);
     readonly info = this.viewModel.accountSummary;

     readonly itemCount = computed(() => {
          const info = this.info();
          return info ? info.sponsorshipEntries + info.sponsoredEntries : 0;
     });

     readonly summaryText = computed(() => {
          const info = this.info();
          if (!info) return '';
          return ` tracks <strong>${info.sponsorshipEntries}</strong> sponsorship relationship${info.sponsorshipEntries === 1 ? '' : 's'} and <strong>${info.sponsoredEntries}</strong> sponsored object${info.sponsoredEntries === 1 ? '' : 's'}.</br></br>See the Sponsorship Ledger tab for details.`;
     });
}

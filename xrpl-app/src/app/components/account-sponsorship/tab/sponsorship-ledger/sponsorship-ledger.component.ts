import { ChangeDetectionStrategy, Component, computed, inject, signal, WritableSignal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

import { SponsorshipStoreService } from '../../../../services/sponsorship/sponsorship-store/sponsorship-store.service';
import { SponsorshipTransactionViewModelService } from '../../../../services/sponsorship/sponsorship-transaction-view-model/sponsorship-transaction-view-model.service';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { SPONSORSHIP_FIELD_HELPERS } from '../../constants/sponsorship.constants';
import { LucideAngularModule } from 'lucide-angular';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import * as xrpl from 'xrpl';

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
     readonly ledgerFilter = signal<'all' | 'relationships' | 'sponsored'>('all');
     private readonly copyUtilService = inject(CopyUtilService);

     readonly filteredLedgerObjects = computed(() => {
          const objects = this.store.ledgerObjects();
          if (this.ledgerFilter() === 'relationships') return objects.filter(entry => entry.LedgerEntryType === 'Sponsorship');
          if (this.ledgerFilter() === 'sponsored') return objects.filter(entry => entry.LedgerEntryType !== 'Sponsorship');
          return objects;
     });
     readonly relationshipCount = computed(() => this.store.ledgerObjects().filter(entry => entry.LedgerEntryType === 'Sponsorship').length);
     readonly sponsoredCount = computed(() => this.store.ledgerObjects().filter(entry => entry.LedgerEntryType !== 'Sponsorship').length);

     setLedgerFilter(filter: 'all' | 'relationships' | 'sponsored'): void {
          this.ledgerFilter.set(filter);
     }

     getObjectId(entry: xrpl.AccountObject): string {
          if ('ObjectID' in entry && typeof entry.ObjectID === 'string') return entry.ObjectID;
          if (typeof entry.index === 'string') return entry.index;
          return '';
     }

     copyObjectId(entry: xrpl.AccountObject): void {
          const objectId = this.getObjectId(entry);
          if (objectId) this.copyUtilService.copyAndToast(objectId, 'Ledger object ID');
     }

     downloadObjectId(entry: xrpl.AccountObject): void {
          const objectId = this.getObjectId(entry);
          if (!objectId) return;
          const blob = new Blob([objectId], { type: 'text/plain' });
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = `sponsorship-object-${objectId}.txt`;
          anchor.click();
          URL.revokeObjectURL(url);
     }

     toggleHelper(helper: WritableSignal<boolean>): void {
          helper.update(value => !value);
     }
}

import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { DidStoreService } from '../../../../services/did/did-store/did-store.service';
import { NgIcon } from '@ng-icons/core';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';

@Component({
     selector: 'app-did-delete',
     standalone: true,
     imports: [NgIcon],
     templateUrl: './did-delete.component.html',
     styleUrl: './did-delete.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DidDeleteComponent {
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly didStoreService = inject(DidStoreService);
     public readonly copyUtilService = inject(CopyUtilService);

     view = input.required<any>();
     canSubmit = input<boolean>(false);

     performAction = output<void>();
     clearFields = output<void>();

     hasNoExistingDid = computed(() => this.didStoreService.existingDid().length <= 0);
     existingDid = computed(() => this.didStoreService.existingDid()[0] ?? null);

     prettyJson(value: string | undefined): string {
          if (!value || value === 'N/A') return 'N/A';
          try {
               return JSON.stringify(JSON.parse(value), null, 2);
          } catch {
               return value;
          }
     }

     copyField(field: 'URI' | 'Data' | 'DIDDocument') {
          const value = this.existingDid()?.[field];
          if (!value || value === 'N/A') return;

          const label = field === 'DIDDocument' ? 'DID Document' : `DID ${field}`;
          this.copyUtilService.copyAndToast(value, label);
     }
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { LucideAngularModule } from 'lucide-angular';
import { CommonModule } from '@angular/common';
import { MPT_FLAGS_CONFIG } from '../../constants/mpt.constants';

@Component({
     selector: 'app-mpt-flags',
     imports: [CommonModule, LucideAngularModule],
     templateUrl: './mpt-flags.component.html',
     styleUrl: './mpt-flags.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MptFlagsComponent {
     readonly mptUtilService = inject(MptUtilService);
     public readonly mptFlags = MPT_FLAGS_CONFIG;

     toggleFlag(flag: string) {
          const validFlag = flag as 'canLock' | 'isRequireAuth' | 'canEscrow' | 'canTrade' | 'canTransfer' | 'canClawback' | 'canHoldConfidentialBalance';
          this.mptUtilService.toggleFlag(validFlag);
     }
}

import { ChangeDetectionStrategy, Component, inject, Input } from '@angular/core';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { OverlayModule } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { TooltipLinkComponent } from '../../../shared/tooltip-link/tooltip-link.component';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { CancelCheckItem } from '../../constants/checks.types';
import { NgIcon } from '@ng-icons/core';
import { SummaryKeyValueComponent } from '../../../shared/ui-components/summary/summary-key-value/summary-key-value.component';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';

@Component({
     selector: 'app-check-cancel-item',
     imports: [CommonModule, FormsModule, LucideAngularModule, OverlayModule, TooltipLinkComponent, NgIcon, SummaryKeyValueComponent],
     templateUrl: './check-cancel-item.component.html',
     styleUrl: './check-cancel-item.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckCancelItemComponent {
     readonly txUiService = inject(TransactionUiService);
     readonly utilsService = inject(UtilsService);
     readonly copyUtilService = inject(CopyUtilService);
     private readonly walletManagerService = inject(WalletManagerService);
     @Input({ required: true }) check!: CancelCheckItem;

     constructor() {}
     getDisplayAddress(address: string | null | undefined): string {
          if (!address) return '';
          const normalizedAddress = address.toLowerCase();
          const wallet = this.walletManagerService.wallets().find(item => (item.classicAddress || item.address)?.toLowerCase() === normalizedAddress);
          return wallet?.name?.trim() || address;
     }
}

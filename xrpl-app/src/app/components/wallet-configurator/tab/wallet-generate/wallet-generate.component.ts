import { OverlayModule } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { WalletsStoreService } from '../../../../services/wallets/wallets-store/wallets-store.service';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';
import { WalletsViewModelService } from '../../../../services/wallets/wallets-view-model/wallets-view-model.service';
import { WalletConfiguratorComponent } from '../../wallet-configurator.component';
import { NgIcon } from '@ng-icons/core';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';

@Component({
     selector: 'app-wallet-generate',
     standalone: true,
     imports: [CommonModule, FormsModule, LucideAngularModule, OverlayModule, NgIcon, FieldHelperComponent],
     templateUrl: './wallet-generate.component.html',
     styleUrl: './wallet-generate.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WalletGenerateComponent {
     public readonly walletConfiguratorComponent = inject(WalletConfiguratorComponent);
     public readonly walletsStoreService = inject(WalletsStoreService);
     public readonly walletsUtilService = inject(WalletsUtilService);
     public readonly walletsViewModelService = inject(WalletsViewModelService);
     private readonly themeService = inject(ThemeService);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });
     readonly showEncryptionHelper = signal(false);
     readonly encryptionHelperItems = ['ED25519 is a modern, fast signing algorithm suitable for newly generated family-seed wallets.', 'Wallets generated from mnemonic phrases or secret numbers always use SECP256K1.'];

     toggleEncryptionHelper(): void {
          this.showEncryptionHelper.update(value => !value);
     }
}

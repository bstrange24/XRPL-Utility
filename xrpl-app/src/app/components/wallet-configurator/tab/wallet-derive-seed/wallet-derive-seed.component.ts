import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { WalletsStoreService } from '../../../../services/wallets/wallets-store/wallets-store.service';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';
import { WalletsViewModelService } from '../../../../services/wallets/wallets-view-model/wallets-view-model.service';
import { OverlayModule } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { WalletConfiguratorComponent } from '../../wallet-configurator.component';
import * as xrpl from 'xrpl';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { NgIcon } from '@ng-icons/core';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';

@Component({
     selector: 'app-wallet-derive-seed',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, LucideAngularModule, OverlayModule, InputIconsComponent, NgIcon, FieldHelperComponent],
     templateUrl: './wallet-derive-seed.component.html',
     styleUrl: './wallet-derive-seed.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WalletDeriveSeedComponent {
     public readonly walletConfiguratorComponent = inject(WalletConfiguratorComponent);
     public readonly walletsStoreService = inject(WalletsStoreService);
     public readonly walletsUtilService = inject(WalletsUtilService);
     public readonly walletsViewModelService = inject(WalletsViewModelService);
     private readonly themeService = inject(ThemeService);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });
     readonly showSeedHelper = signal(false);
     readonly seedHelperItems = ['Enter a valid XRPL family seed beginning with <code>s</code>.', 'Seeds are sensitive recovery material. Never share one publicly or store it in an insecure location.'];
     readonly showEncryptionHelper = signal(false);
     readonly encryptionHelperItems = ['Choose the signing algorithm that matches the family seed you are importing.', 'A valid seed is required before a wallet can be derived.'];

     toggleSeedHelper(): void {
          this.showSeedHelper.update(value => !value);
     }

     toggleEncryptionHelper(): void {
          this.showEncryptionHelper.update(value => !value);
     }

     onSeedChange(value: string): void {
          const trimmed = value.trim();

          this.walletsStoreService.setField('seed', trimmed);

          const isValid = this.validateSeed(trimmed);

          this.walletsStoreService.setField('seedValid', isValid);
     }

     clearSeed(): void {
          this.walletsStoreService.setField('seed', '');
          this.walletsStoreService.setField('seedValid', false);
     }

     private validateSeed(seed: string): boolean {
          if (!seed) return false;

          try {
               xrpl.Wallet.fromSeed(seed);
               return true;
          } catch {
               return false;
          }
     }

     isSeedValid = computed(() => {
          const seed = this.walletsStoreService.seed()?.trim();

          if (!seed) return false;

          return this.walletsStoreService.seedValid();
     });

     isSeedInvalid = computed(() => {
          const seed = this.walletsStoreService.seed()?.trim();

          if (!seed) return false;

          return !this.walletsStoreService.seedValid();
     });

     hasValidationErrors = computed(() => {
          return this.isSeedInvalid();
     });

     validationErrorMessage = computed(() => {
          const errors: string[] = [];

          if (this.isSeedInvalid()) {
               errors.push('Invalid XRPL family seed. Seed must start with "s" and be properly encoded.');
          }

          return errors.join(', ');
     });
}

import { ChangeDetectionStrategy, Component, input, signal, Signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { ACCOUNT_ACTIONS } from '../../constants/account-configurator.constants';
import { LucideAngularModule } from 'lucide-angular';
import { expandCollapse } from '../../../../services/utils/animations/animations.service';
import { CommonModule } from '@angular/common';
import { inject } from '@angular/core';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
     selector: 'app-account-configurator-requirements-info',
     standalone: true,
     imports: [CommonModule, NgIcon, LucideAngularModule],
     templateUrl: './account-configurator-requirements-info.component.html',
     styleUrl: './account-configurator-requirements-info.component.css',
     animations: [expandCollapse],
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountConfiguratorRequirementsInfoComponent {
     private readonly themeService = inject(ThemeService);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });
     activeTab = input.required<Signal<ACCOUNT_ACTIONS>>();

     // Collapsible state
     isExpanded = signal(false);
}

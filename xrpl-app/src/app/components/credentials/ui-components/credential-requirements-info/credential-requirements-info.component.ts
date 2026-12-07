import { ChangeDetectionStrategy, Component, input, Signal, signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { CredentialActionTypes } from '../../constants/credential.types';
import { LucideAngularModule } from 'lucide-angular';
import { expandCollapse } from '../../../../services/utils/animations/animations.service';
import { CommonModule } from '@angular/common';
import { inject } from '@angular/core';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
     selector: 'app-credential-requirements-info',
     standalone: true,
     imports: [CommonModule, NgIcon, LucideAngularModule],
     templateUrl: './credential-requirements-info.component.html',
     styleUrl: './credential-requirements-info.component.css',
     animations: [expandCollapse],
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CredentialRequirementsInfoComponent {
     private readonly themeService = inject(ThemeService);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });
     activeTab = input.required<Signal<CredentialActionTypes>>();

     // Collapsible state
     isExpanded = signal(false);
}

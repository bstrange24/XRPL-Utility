import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { expandCollapse } from '../../../../services/utils/animations/animations.service';
import { inject } from '@angular/core';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
     selector: 'app-delegate-requirement-info',
     standalone: true,
     imports: [CommonModule, NgIcon, LucideAngularModule],
     templateUrl: './delegate-requirement-info.component.html',
     styleUrl: './delegate-requirement-info.component.css',
     animations: [expandCollapse],
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DelegateRequirementInfoComponent {
     private readonly themeService = inject(ThemeService);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });
     readonly isExpanded = signal(false);
}

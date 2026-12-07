import { ChangeDetectionStrategy, Component, input, signal, Signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { expandCollapse } from '../../../../services/utils/animations/animations.service';
import { CommonModule } from '@angular/common';
import { inject } from '@angular/core';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { LoanBrokerActionTypes } from '../../constants/loan-broker.types';

@Component({
     selector: 'app-loan-broker-requirements-info',
     standalone: true,
     imports: [NgIcon, LucideAngularModule],
     templateUrl: './loan-broker-requirements-info.component.html',
     styleUrl: './loan-broker-requirements-info.component.css',
     animations: [expandCollapse],
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoanBrokerRequirementsInfoComponent {
     private readonly themeService = inject(ThemeService);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });
     activeTab = input.required<Signal<LoanBrokerActionTypes>>();

     // Collapsible state
     isExpanded = signal(false);
}

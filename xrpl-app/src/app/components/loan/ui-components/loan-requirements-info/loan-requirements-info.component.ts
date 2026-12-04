import { ChangeDetectionStrategy, Component, input, signal, Signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';

import { expandCollapse } from '../../../../services/utils/animations/animations.service';
import { LoanActionTypes } from '../../constants/loan.types';

@Component({
     selector: 'app-loan-requirements-info',
     standalone: true,
     imports: [NgIcon, LucideAngularModule],
     templateUrl: './loan-requirements-info.component.html',
     styleUrl: './loan-requirements-info.component.css',
     animations: [expandCollapse],
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoanRequirementsInfoComponent {
     activeTab = input.required<Signal<LoanActionTypes>>();
     isExpanded = signal(false);
}

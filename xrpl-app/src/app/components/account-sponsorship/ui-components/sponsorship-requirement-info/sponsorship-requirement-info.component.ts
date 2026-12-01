import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';

import { expandCollapse } from '../../../../services/utils/animations/animations.service';

@Component({
     selector: 'app-sponsorship-requirement-info',
     standalone: true,
     imports: [NgIcon, LucideAngularModule],
     templateUrl: './sponsorship-requirement-info.component.html',
     styleUrl: './sponsorship-requirement-info.component.css',
     animations: [expandCollapse],
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SponsorshipRequirementInfoComponent {
     readonly isExpanded = signal(false);
}

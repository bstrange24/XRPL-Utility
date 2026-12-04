import { ChangeDetectionStrategy, Component, input, signal, Signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';

import { expandCollapse } from '../../../../services/utils/animations/animations.service';
import { VaultActionTypes } from '../../constants/vault.types';

@Component({
     selector: 'app-vault-requirements-info',
     standalone: true,
     imports: [NgIcon, LucideAngularModule],
     templateUrl: './vault-requirements-info.component.html',
     styleUrl: './vault-requirements-info.component.css',
     animations: [expandCollapse],
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VaultRequirementsInfoComponent {
     activeTab = input.required<Signal<VaultActionTypes>>();
     isExpanded = signal(false);
}

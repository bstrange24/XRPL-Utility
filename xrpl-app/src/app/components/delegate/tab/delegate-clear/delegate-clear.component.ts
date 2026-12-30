import { CommonModule } from '@angular/common';
import { Component, input, output, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

import { DelegateAction, XRPLDelegate } from '../../constants/delegate.types';
import { NgIcon } from '@ng-icons/core';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';

@Component({
     selector: 'app-delegate-clear',
     standalone: true,
     imports: [CommonModule, LucideAngularModule, NgIcon, FieldHelperComponent],
     templateUrl: './delegate-clear.component.html',
     styleUrl: './delegate-clear.component.css',
})
export class DelegateClearComponent {
     delegations = input.required<XRPLDelegate[]>();
     selectedDestination = input('');
     actions = input<DelegateAction[]>([]);
     selectedActions = input<Set<number>>(new Set<number>());
     destinationChange = output<string>();
     actionToggle = output<number>();
     readonly showClearDelegationHelper = signal(false);
     readonly clearDelegationHelperItems = ['Select the delegate account, then choose individual granted permissions to remove.', 'Leave no permissions selected to remove the delegation entirely and release its owner reserve.'];

     toggleClearDelegationHelper(): void {
          this.showClearDelegationHelper.update(value => !value);
     }

     isDelegationSelected(delegation: XRPLDelegate): boolean {
          return !!this.selectedDestination() && this.selectedDestination() === delegation.Authorize;
     }

     toggleDelegation(delegation: XRPLDelegate): void {
          this.destinationChange.emit(this.isDelegationSelected(delegation) ? '' : delegation.Authorize || '');
     }

     actionIdFor(permissionValue: string): number | null {
          return this.actions().find(action => action.key === permissionValue)?.id ?? null;
     }

     isPermissionSelected(permissionValue: string): boolean {
          const id = this.actionIdFor(permissionValue);
          return id !== null && this.selectedActions().has(id);
     }
}

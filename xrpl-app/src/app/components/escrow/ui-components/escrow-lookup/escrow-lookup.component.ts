import { ChangeDetectionStrategy, Component, effect, inject, output, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { FormsModule } from '@angular/forms';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { AppConstants } from '../../../../core/app.constants';
import * as xrpl from 'xrpl';
import { EscrowStoreService } from '../../../../services/escrow/escrow-store/escrow-store.service';
import { XrplService } from '../../../../services/xrpl-services/xrpl.service';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { FieldHelpComponent } from '../../../shared/field-help/field-help.component';

@Component({
     selector: 'app-escrow-lookup',
     standalone: true,
     imports: [FormsModule, InputIconsComponent, FieldHelperComponent, FieldHelpComponent, FocusBorderDirective, LucideAngularModule, NgIcon],
     templateUrl: './escrow-lookup.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EscrowLookupComponent {
     private readonly xrplService = inject(XrplService);
     readonly store = inject(EscrowStoreService);
     readonly loading = signal(false);
     readonly error = signal('');
     readonly ownerTouched = signal(false);
     readonly sequenceTouched = signal(false);
     readonly validationErrorsChange = output<string[]>();
     readonly showLookupHelper = signal(false);
     readonly lookupHelperItems = [
          ...AppConstants.ESCROW_OWNER_HELPER_ITEMS,
          ...AppConstants.ESCROW_SEQUENCE_HELPER_ITEMS,
     ];

     constructor() {
          effect(() => {
               this.validationErrorsChange.emit(this.lookupValidationErrors());
          });
          effect(() => {
               if (!this.store.lookupOwner().trim()) {
                    this.ownerTouched.set(false);
               }
               if (!this.store.lookupSequence().trim()) {
                    this.sequenceTouched.set(false);
               }
               if (!this.store.lookupOwner().trim() && !this.store.lookupSequence().trim()) {
                    this.error.set('');
               }
          });
     }

     isOwnerValid(): boolean {
          const owner = this.store.lookupOwner().trim();
          return !!owner && xrpl.isValidClassicAddress(owner);
     }

     isOwnerInvalid(): boolean {
          const owner = this.store.lookupOwner().trim();
          return !owner || !xrpl.isValidClassicAddress(owner);
     }

     isSequenceValid(): boolean {
          const sequenceText = this.store.lookupSequence().trim();
          if (!/^\d+$/.test(sequenceText)) return false;
          const sequence = Number(sequenceText);
          return Number.isInteger(sequence) && sequence >= 1 && sequence <= 0xffffffff;
     }

     isSequenceInvalid(): boolean {
          return !this.isSequenceValid();
     }

     onOwnerChange(owner: string): void {
          this.store.setField('lookupOwner', owner);
          this.ownerTouched.set(!!owner.trim());
          this.error.set('');
     }

     onSequenceChange(sequence: string): void {
          this.store.setField('lookupSequence', sequence);
          this.sequenceTouched.set(!!sequence.trim());
          this.error.set('');
     }

     clearOwner(): void {
          this.ownerTouched.set(false);
          this.store.setField('lookupOwner', '');
          this.error.set('');
     }

     clearSequence(): void {
          this.sequenceTouched.set(false);
          this.store.setField('lookupSequence', '');
          this.error.set('');
     }

     toggleLookupHelper(): void {
          this.showLookupHelper.set(!this.showLookupHelper());
     }

     lookupValidationErrors(): string[] {
          const errors: string[] = [];
          if (this.ownerTouched() && this.isOwnerInvalid()) {
               errors.push('Enter a valid XRP escrow owner address starting with r.');
          }
          if (this.sequenceTouched() && this.isSequenceInvalid()) {
               errors.push('Enter a creation sequence or ticket number from 1 to 4294967295.');
          }
          if (this.error()) {
               errors.push(this.error());
          }
          return errors;
     }

     async lookup(): Promise<void> {
          this.ownerTouched.set(true);
          this.sequenceTouched.set(true);
          const owner = this.store.lookupOwner().trim();
          const sequenceText = this.store.lookupSequence().trim();
          const sequence = Number(sequenceText);
          if (!this.isOwnerValid() || !this.isSequenceValid()) {
               this.error.set('');
               return;
          }
          this.loading.set(true);
          this.error.set('');
          try {
               const client = await this.xrplService.getClient();
               const response = await client.request({ command: 'ledger_entry', escrow: { owner, seq: sequence }, ledger_index: 'validated' });
               const node = response.result.node;
               if (!node || node.LedgerEntryType !== 'Escrow') throw new Error('Ledger entry is not an escrow.');
               const escrow = { ...node, Sender: node.Account, EscrowSequence: sequence, manual: true };
               this.store.setField('allEscrowsRaw', [...this.store.allEscrowsRaw().filter(e => e.Sender !== owner || e.EscrowSequence !== sequence), escrow]);
               this.store.setField('escrowOwner', owner);
               this.store.setField('escrowSequenceNumber', String(sequence));
               this.store.setField('condition', node.Condition ?? '');
               this.store.setField('fulfillment', '');
          } catch (error) {
               this.error.set(`Could not load escrow: ${error instanceof Error ? error.message : String(error)}`);
          } finally {
               this.loading.set(false);
          }
     }
}

import { OverlayModule } from '@angular/cdk/overlay';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { EscrowBaseComponent } from '../escrow-base/escrow-base.component';
import { WarningMessageComponent } from '../../shared/ui-components/warning-message/warning-message.component';
import { ExecutionTimeDisplayComponent } from '../../shared/ui-components/execution-time/execution-time.component';
import { TransactionPreviewComponent } from '../../shared/transaction-preview/transaction-preview.component';
import * as cc from 'five-bells-condition';
import { TransactionOptionsComponent } from '../../shared/transaction-options/transaction-options.component';
import { EscrowsCancelComponent } from '../tab/escrows-cancel/escrows-cancel.component';
import { EscrowsCreateComponent } from '../tab/escrows-create/escrows-create.component';
import { EscrowsFinishComponent } from '../tab/escrows-finish/escrows-finish.component';
import { ButtonTooltipComponent } from '../../shared/button-tooltip/button-tooltip.component';
import { ValidationErrorsComponent } from '../../shared/validation-errors/validation-errors.component';
import { NgIcon } from '@ng-icons/core';
import { TransactionOptionsSectionComponent } from '../../shared/transaction-options-section/transaction-options-section.component';
import { FieldHelperComponent } from '../../shared/field-helper/field-helper.component';

@Component({
     selector: 'app-conditional-escrow',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, NgIcon, ButtonTooltipComponent, OverlayModule, TransactionPreviewComponent, ExecutionTimeDisplayComponent, WarningMessageComponent, TransactionOptionsComponent, TransactionOptionsSectionComponent, FieldHelperComponent, EscrowsCreateComponent, EscrowsCancelComponent, EscrowsFinishComponent, ValidationErrorsComponent],
     templateUrl: './conditional-escrow.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConditionalEscrowComponent extends EscrowBaseComponent {
     override readonly isConditional = true;
     readonly validationErrors = signal<string[]>([]);
     readonly validationTitle = signal('Escrow validation issues:');
     readonly displayedEscrowValidationErrors = computed(() => [...new Set([...this.validationErrors(), ...this.submissionErrors()])]);
     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }): void {
          if (this.escrowTransactionViewModelService.activeTab() === 'createEscrow') {
               this.escrowCreateComponent?.onOptionsValidationChange(validation);
               return;
          }
          this.onCredentialOptionsValidationChange(validation);
          const baseErrors = this.validationErrors().filter(error => !error.includes('Credential ID'));
          this.validationErrors.set([...baseErrors, ...(validation.errors || [])]);
     }

     handleValidationErrors(errors: string[], title: string): void {
          this.validationErrors.set(errors);
          this.validationTitle.set(title);
     }

     // Signals + setters for two-way binding with Condition / Fulfillment fields
     readonly conditionSignal = signal<string>('');
     readonly fulfillmentSignal = signal<string>('');

     setCondition(value: string): void {
          this.conditionSignal.set(value);
          this.escrowStoreService.setField('condition', value);
     }

     setFulfillment(value: string): void {
          this.fulfillmentSignal.set(value);
          this.escrowStoreService.setField('fulfillment', value);
     }

     // Keep your existing "Generate Condition" button logic (if you had a method)
     getCondition() {
          const { condition, fulfillment } = this.generateCondition();
          this.escrowStoreService.setField('condition', condition);
          this.escrowStoreService.setField('fulfillment', fulfillment);
     }

     generateCondition(): { condition: string; fulfillment: string } {
          console.log('Generating a cryptographic condition and fulfillment for XRPL escrow');

          // Use Web Crypto API to generate 32 random bytes
          const preimage = new Uint8Array(32);
          globalThis.crypto.getRandomValues(preimage); // Browser-compatible random bytes

          // Create a PREIMAGE-SHA-256 condition
          const fulfillment = new cc.PreimageSha256();
          fulfillment.setPreimage(Buffer.from(preimage)); // Convert Uint8Array to Buffer

          // Get the condition (hash of the preimage) in hexadecimal
          const condition = fulfillment.getConditionBinary().toString('hex').toUpperCase();

          // Get the fulfillment (preimage) in hexadecimal, to be kept secret
          const fulfillment_hex = fulfillment.serializeBinary().toString('hex').toUpperCase();

          console.log('Condition:', condition);
          console.log('Fulfillment (keep secret until ready to finish escrow):', fulfillment_hex);

          return { condition, fulfillment: fulfillment_hex };
     }

     protected override clearInputFields(): void {
          this.conditionSignal.set('');
          this.fulfillmentSignal.set('');
          this.clearEscrowFields();
     }
}

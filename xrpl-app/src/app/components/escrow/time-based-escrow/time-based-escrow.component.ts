import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { EscrowBaseComponent } from '../escrow-base/escrow-base.component';
import { OverlayModule } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { LucideAngularModule } from 'lucide-angular';
import { TransactionOptionsComponent } from '../../shared/transaction-options/transaction-options.component';
import { ExecutionTimeDisplayComponent } from '../../shared/ui-components/execution-time/execution-time.component';
import { TabMenuWithInfoComponent } from '../../shared/ui-components/tab-with-menu/tab-with-info.component';
import { WarningMessageComponent } from '../../shared/ui-components/warning-message/warning-message.component';
import { TransactionPreviewComponent } from '../../shared/transaction-preview/transaction-preview.component';
import { EscrowsCreateComponent } from '../tab/escrows-create/escrows-create.component';
import { EscrowsCancelComponent } from '../tab/escrows-cancel/escrows-cancel.component';
import { EscrowsFinishComponent } from '../tab/escrows-finish/escrows-finish.component';
import { ButtonTooltipComponent } from '../../shared/button-tooltip/button-tooltip.component';
import { ValidationErrorsComponent } from '../../shared/validation-errors/validation-errors.component';
import { TransactionOptionsSectionComponent } from '../../shared/transaction-options-section/transaction-options-section.component';

@Component({
     selector: 'app-time-based-escrow',
     standalone: true,
     imports: [CommonModule, FormsModule, ButtonTooltipComponent, LucideAngularModule, OverlayModule, TransactionPreviewComponent, ExecutionTimeDisplayComponent, TabMenuWithInfoComponent, WarningMessageComponent, MatSlideToggleModule, TransactionOptionsComponent, TransactionOptionsSectionComponent, EscrowsCreateComponent, EscrowsCancelComponent, EscrowsFinishComponent, ValidationErrorsComponent],
     templateUrl: './time-based-escrow.component.html',
     styleUrl: './time-based-escrow.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimeBasedEscrowComponent extends EscrowBaseComponent {
     override readonly isConditional = false;
     readonly validationErrors = signal<string[]>([]);
     readonly validationTitle = signal('Escrow validation issues:');
     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }): void {
           this.onCredentialOptionsValidationChange(validation);
          const baseErrors = this.validationErrors().filter(error => !error.includes('Credential ID'));
          this.validationErrors.set([...baseErrors, ...(validation.errors || [])]);
     }

     handleValidationErrors(errors: string[], title: string): void {
          this.validationErrors.set(errors);
          this.validationTitle.set(title);
     }

     protected override clearInputFields(): void {
          this.clearEscrowFields();
     }
}

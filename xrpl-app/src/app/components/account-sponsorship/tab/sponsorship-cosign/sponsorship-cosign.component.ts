import { ChangeDetectionStrategy, Component, effect, inject, output, signal, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import { SponsorshipStoreService } from '../../../../services/sponsorship/sponsorship-store/sponsorship-store.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { SPONSORSHIP_FIELD_HELPERS } from '../../constants/sponsorship.constants';
import { LucideAngularModule } from 'lucide-angular';
import { RouterLink } from '@angular/router';
import { SignTransationStoreService } from '../../../../services/sign-transactions/sign-transaction-store/sign-transation-store.service';
import { SignTransactionValidatorService } from '../../../../services/shared/validators/sign-transaction-validator/sign-transaction-validator.service';
import { SponsorshipTransactionOrchestratorService } from '../../../../services/sponsorship/sponsorship-transaction-orchestrator/sponsorship-transaction-orchestrator.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';

@Component({
     selector: 'app-sponsorship-cosign',
     standalone: true,
     imports: [FormsModule, FieldHelperComponent, LucideAngularModule, NgIcon, RouterLink],
     templateUrl: './sponsorship-cosign.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SponsorshipCosignComponent {
     readonly store = inject(SponsorshipStoreService);
     readonly validationChange = output<string[]>();
     readonly fieldHelpers = SPONSORSHIP_FIELD_HELPERS;
     readonly showTransactionHelper = signal(false);
     readonly showSignedBlobHelper = signal(false);
     readonly showSignedTxJson = signal(false);
     private readonly copyUtilService = inject(CopyUtilService);
     private readonly signTransactionStore = inject(SignTransationStoreService);
     private readonly signTransactionValidator = inject(SignTransactionValidatorService);
     private readonly sponsorshipOrchestrator = inject(SponsorshipTransactionOrchestratorService);
     private readonly walletManagerService = inject(WalletManagerService);

     updateInput(value: string): void {
          this.store.setField('signedTransactionInput', value);
          this.store.clearSignedTransaction();
          if (!value.trim()) {
               this.store.setField('cosignValidationError', '');
               return;
          }
          const wallet = this.walletManagerService.getSelectedWallet();
          if (!wallet) {
               this.store.setField('cosignValidationError', 'Select the sponsor wallet first.');
               return;
          }
          try {
               this.sponsorshipOrchestrator.validateSponsorTransactionInput(value, wallet, this.store.cosignReferenceFee());
               this.store.setField('cosignValidationError', '');
          } catch (error) {
               this.store.setField('cosignValidationError', error instanceof Error ? error.message : 'The transaction is invalid.');
          }
     }

     toggleHelper(helper: WritableSignal<boolean>): void {
          helper.update(value => !value);
     }

     toggleSignedTxJson(): void {
          this.showSignedTxJson.update(value => !value);
     }

     async copyText(value: string): Promise<void> {
          if (!value) return;
          this.copyUtilService.copySignedTx(value);
     }

     downloadText(value: string, kind: 'input' | 'blob'): void {
          if (!value) return;
          const trimmed = value.trim();
          const isJson = trimmed.startsWith('{') || trimmed.startsWith('[');
          const blob = new Blob([value], { type: isJson ? 'application/json' : 'text/plain' });
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = `sponsorship-${kind}-${Date.now()}.${isJson ? 'json' : 'txt'}`;
          anchor.click();
          URL.revokeObjectURL(url);
     }

     clearInput(): void {
          this.store.clearCosignTransaction();
     }

     clearSignedBlob(): void {
          this.store.clearSignedTransaction();
     }

     goToSignTransactions(): void {
          const blob = this.store.signedTransactionBlob().trim();
          if (!this.signTransactionValidator.isValidBlob(blob)) return;

          this.signTransactionStore.setPendingSignedBlob(blob);
     }

     constructor() {
          effect(() => {
               const error = this.store.cosignValidationError();
               this.validationChange.emit(error ? [error] : []);
          });
     }
}

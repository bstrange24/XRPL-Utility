import { ChangeDetectionStrategy, Component, computed, effect, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { AppConstants } from '../../../../core/app.constants';
import { LoanStoreService } from '../../../../services/loan/loan-store/loan-store.service';
import { LoanUtilService } from '../../../../services/loan/loan-util/loan-util.service';
import { LoanViewModelService } from '../../../../services/loan/loan-view-model/loan-view-model.service';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';

@Component({
     selector: 'app-loan-impair',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent],
     templateUrl: './loan-impair.component.html',
     styleUrl: './loan-impair.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoanImpairComponent {
     public readonly loanStoreService = inject(LoanStoreService);
     public readonly loanUtilService = inject(LoanUtilService);
     public readonly loanViewModelService = inject(LoanViewModelService);
     public readonly walletsUtilService = inject(WalletsUtilService);

     readonly loanSelectorHelperItems = AppConstants.LOAN_SELECTOR_HELPER_ITEMS || [];

     isLoanSelectorTouched = signal(false);
     loanSearchQuery = signal('');
     loanSearchInteracted = signal(false);
     isLoanSearchValid = signal(true);
     handleLoanSearchQueryChange(query: string) {
          const trimmed = query?.trim() ?? '';
          this.loanSearchQuery.set(trimmed);
          this.loanSearchInteracted.set(trimmed.length > 0);
     }
     onLoanSearchValidationChange(isValid: boolean) {
          this.isLoanSearchValid.set(isValid);
     }
     private isFormDirty = signal(false);
     readonly confirmationChecked = signal(false);

     readonly canImpairLoanChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();

     showLoanSelectorHelper = signal(false);

     constructor() {
          effect(() => {
               this.canImpairLoanChange.emit(this.canImpairLoan());
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });

          effect(() => {
               const selectedId = this.loanStoreService.selectedLoanId();
               this.confirmationChecked.set(false);
          });
     }

     public loanItems() {
          const address = this.loanViewModelService.currentWalletData()?.address || '';
          const loans = this.loanStoreService.existingLoans();
          return this.loanUtilService.loanItems(loans);
     }

     public selectedLoanItem() {
          return this.loanUtilService.selectedLoanItem(this.loanItems(), this.loanStoreService.selectedLoanId());
     }

     public getSelectedLoan() {
          const selectedId = this.loanStoreService.selectedLoanId();
          if (!selectedId) return null;
          const loans = this.loanStoreService.existingLoans();
          return this.loanUtilService.getLoanById(loans, selectedId);
     }

     public onLoanSelected(item: SelectItem | null) {
          this.isLoanSelectorTouched.set(true);
          if (!item) {
               this.loanSearchQuery.set('');
               this.loanSearchInteracted.set(false);
          }
          this.isFormDirty.set(true);

          if (!item?.id) {
               this.loanStoreService.setField('selectedLoanId', null);
               return;
          }

          const loans = this.loanStoreService.existingLoans();
          const loan = this.loanUtilService.getLoanById(loans, item.id);

          if (loan) {
               this.loanStoreService.setField('selectedLoanId', item.id);
               this.confirmationChecked.set(false);
          }
     }

     public selectedLoanBrokerId(): string {
          const loan = this.getSelectedLoan();
          return loan?.LoanBrokerID || '';
     }

     public selectedLoanPrincipalOutstanding(): string {
          const loan = this.getSelectedLoan();
          return loan?.PrincipalOutstanding || '0';
     }

     public selectedLoanOwner(): string {
          const loan = this.getSelectedLoan();
          return this.walletsUtilService.getDisplayAddress(loan?.Borrower || loan?.Account || '');
     }

     public selectedLoanCounterparty(): string {
          const loan = this.getSelectedLoan();
          return loan?.Counterparty || '';
     }

     public selectedLoanStatus(): string {
          const loan = this.getSelectedLoan();
          if (!loan) return 'unknown';
          if (loan.status) return loan.status;
          if (loan.isDefaulted) return 'defaulted';
          if (loan.isImpaired) return 'impaired';
          return 'active';
     }

     public isLoanAlreadyImpaired(): boolean {
          return this.selectedLoanStatus() === 'impaired';
     }

     public isLoanAlreadyDefaulted(): boolean {
          return this.selectedLoanStatus() === 'defaulted';
     }

     public isLoanAlreadyClosed(): boolean {
          return this.selectedLoanStatus() === 'closed';
     }

     canImpairLoan = computed(() => {
          const hasLoanSelected = !!this.loanStoreService.selectedLoanId();
          if (!hasLoanSelected) return false;

          if (this.isLoanAlreadyImpaired()) return false;
          if (this.isLoanAlreadyDefaulted()) return false;
          if (this.isLoanAlreadyClosed()) return false;

          if (!this.confirmationChecked()) return false;

          return true;
     });

     validationErrorMessages = computed(() => {
          const errors: string[] = [];

          if (this.loanSearchInteracted() && this.loanSearchQuery() && !this.isLoanSearchValid()) {
               errors.push('No matching loan found.');
          }

          if (this.isLoanSelectorTouched() && !this.loanStoreService.selectedLoanId()) {
               errors.push('Please select a loan to impair.');
          }

          if (this.loanStoreService.selectedLoanId()) {
               if (this.isLoanAlreadyImpaired()) {
                    errors.push('This loan has already been impaired.');
               }
               if (this.isLoanAlreadyDefaulted()) {
                    errors.push('This loan has already been defaulted.');
               }
               if (this.isLoanAlreadyClosed()) {
                    errors.push('This loan has already been closed.');
               }
               if (!this.isLoanAlreadyImpaired() && !this.isLoanAlreadyDefaulted() && !this.isLoanAlreadyClosed() && !this.confirmationChecked()) {
                    errors.push('Please confirm you want to impair this loan.');
               }
          }

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     toggleLoanSelectorHelper() {
          this.showLoanSelectorHelper.set(!this.showLoanSelectorHelper());
     }

     resetValidationState() {
          this.isLoanSelectorTouched.set(false);
          this.isFormDirty.set(false);
          this.confirmationChecked.set(false);
     }
}

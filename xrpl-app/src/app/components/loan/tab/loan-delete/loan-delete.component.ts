import * as xrpl from 'xrpl';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { AppConstants } from '../../../../core/app.constants';
import { LoanUtilService } from '../../../../services/loan/loan-util/loan-util.service';
import { LoanViewModelService } from '../../../../services/loan/loan-view-model/loan-view-model.service';
import { LoanStoreService } from '../../../../services/loan/loan-store/loan-store.service';
import { LoanBrokerStoreService } from '../../../../services/loan-broker/loan-broker-store/loan-broker-store.service';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';

@Component({
     selector: 'app-loan-delete',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent],
     templateUrl: './loan-delete.component.html',
     styleUrl: './loan-delete.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoanDeleteComponent {
     public readonly loanStoreService = inject(LoanStoreService);
     public readonly loanUtilService = inject(LoanUtilService);
     public readonly loanViewModelService = inject(LoanViewModelService);
     public readonly loanBrokerStoreService = inject(LoanBrokerStoreService);
     public readonly vaultStoreService = inject(VaultStoreService);
     private readonly mptUtilService = inject(MptUtilService);
     public readonly walletsUtilService = inject(WalletsUtilService);

     // Helper Items
     readonly loanSelectorHelperItems = AppConstants.LOAN_SELECTOR_HELPER_ITEMS || [];

     // === TOUCHED/DIRTY STATE TRACKING ===
     private isBrokerIdTouched = signal(false);
     private isLoanSelectorTouched = signal(false);
     private isFormDirty = signal(false);

     // Confirmation state
     readonly confirmationChecked = signal(false);
     private loanSearchQuery = signal('');
     private loanSearchInteracted = signal(false);
     private isLoanSearchValid = signal(true);

     handleLoanSearchQueryChange(query: string) {
          const trimmed = query?.trim() ?? '';
          this.loanSearchQuery.set(trimmed);
          this.loanSearchInteracted.set(trimmed.length > 0);
     }
     onLoanSearchValidationChange(isValid: boolean) {
          this.isLoanSearchValid.set(isValid);
     }

     // Outputs
     readonly canDeleteLoanChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();
     readonly loanBrokerIdSelected = output<string>();

     // UI Signals
     showLoanSelectorHelper = signal(false);

     constructor() {
          effect(() => {
               this.canDeleteLoanChange.emit(this.canDeleteLoan());
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });

          // Reset confirmation when loan selection changes
          effect(() => {
               // Track the selected loan ID
               const selectedId = this.loanStoreService.selectedLoanId();
               // Reset confirmation when loan changes
               this.confirmationChecked.set(false);
          });
     }

     // Loan Selection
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

     get loanBrokerId() {
          return this.loanStoreService.loanBrokerId();
     }

     set loanBrokerId(value: string) {
          this.isBrokerIdTouched.set(true);
          this.isFormDirty.set(true);
          this.loanStoreService.setField('loanBrokerId', value);
     }

     public onLoanSelected(item: SelectItem | null) {
          this.isLoanSelectorTouched.set(true);
          this.isFormDirty.set(true);
          if (!item) {
               this.loanSearchQuery.set('');
               this.loanSearchInteracted.set(false);
          }

          if (!item?.id) {
               this.loanStoreService.setField('selectedLoanId', null);
               this.loanStoreService.setField('loanBrokerId', '');
               this.loanBrokerIdSelected.emit('');
               return;
          }

          const loans = this.loanStoreService.existingLoans();
          const loan = this.loanUtilService.getLoanById(loans, item.id);

          if (loan) {
               this.loanStoreService.setField('selectedLoanId', item.id);
               this.loanStoreService.setField('loanBrokerId', loan.LoanBrokerID || '');
               this.loanStoreService.setField('assetScale', null);
               this.loanBrokerIdSelected.emit(loan.LoanBrokerID || '');
               // Reset confirmation when loan changes
               this.confirmationChecked.set(false);
          }
     }

     // Selected loan getters
     public selectedLoanBrokerId(): string {
          const loan = this.getSelectedLoan();
          return loan?.LoanBrokerID || '';
     }

     public selectedLoanPrincipalOutstanding(): string {
          const loan = this.getSelectedLoan();
          if (!loan) return '0';
          return this.formatMptBalance(loan.PrincipalOutstanding);
     }

     public selectedLoanOwner(): string {
          const loan = this.getSelectedLoan();
          return this.walletsUtilService.getDisplayAddress(loan?.Borrower || loan?.Account || '');
     }

     public selectedLoanCounterparty(): string {
          const loan = this.getSelectedLoan();
          return loan?.Counterparty || '';
     }

     public selectedLoanRemainingBalance(): string {
          const loan = this.getSelectedLoan();
          if (!loan) return '0';
          return this.formatMptBalance(loan.TotalValueOutstanding ?? loan.PrincipalOutstanding);
     }

     public selectedLoanMinimumPayment(): string {
          const loan = this.getSelectedLoan();
          if (!loan) return '';
          if (this.isAssetMPT()) {
               const scale = loan.assetScale ?? this.loanStoreService.assetScale();
               if (scale === null) return '';
               const remaining = Number(loan.TotalValueOutstanding ?? loan.PrincipalOutstanding ?? 0);
               const periodic = Number(loan.PeriodicPayment ?? 0);
               const fee = Number(loan.LoanServiceFee ?? 0);
               if (!Number.isFinite(remaining) || !Number.isFinite(periodic) || !Number.isFinite(fee)) return '';
               const minimum = periodic > 0 && periodic + fee <= remaining ? periodic + fee : remaining;
               if (minimum <= 0) return '';
               return `${this.mptUtilService.formatMptAmount(minimum, scale)} MPT`;
          }
          if (!this.isAssetXRP()) {
               const periodic = Number(loan.PeriodicPayment ?? 0);
               const fee = Number(loan.LoanServiceFee ?? 0);
               return Number.isFinite(periodic) && Number.isFinite(fee) ? `${periodic + fee}` : '';
          }
          // PeriodicPayment and LoanServiceFee are stored in drops for XRP. Fractional drops round up.
          const periodicDrops = this.ceilLedgerUnitsToWhole(String(loan.PeriodicPayment ?? '0'));
          const feeDrops = this.ceilLedgerUnitsToWhole(String(loan.LoanServiceFee ?? '0'));
          if (periodicDrops === null || feeDrops === null) return '';
          try {
               return `${xrpl.dropsToXrp((periodicDrops + feeDrops).toString()).toString()} XRP`;
          } catch {
               return '';
          }
     }

     private ceilLedgerUnitsToWhole(raw: string): bigint | null {
          const match = String(raw)
               .trim()
               .match(/^(\d+)(?:\.(\d*))?$/);
          if (!match) return null;
          let whole = BigInt(match[1]);
          if (/[^0]/.test(match[2] ?? '')) whole += 1n;
          return whole;
     }

     private isAssetXRP(): boolean {
          const loan = this.getSelectedLoan();
          const broker = this.loanBrokerStoreService.existingBrokers().find(item => [item.id, item.index, item.LoanBrokerID].some(id => id && String(id) === String(loan?.LoanBrokerID)));
          const vault = broker?.VaultID ? this.vaultStoreService.existingVaults().find(item => [item.index, item.id].some(id => id && String(id) === String(broker.VaultID))) : null;
          const asset = vault?.Asset || vault?.SendMax;
          return asset === 'XRP' || asset?.currency === 'XRP';
     }

     private isAssetMPT(): boolean {
          const loan = this.getSelectedLoan();
          const broker = this.loanBrokerStoreService.existingBrokers().find(item => [item.id, item.index, item.LoanBrokerID].some(id => id && String(id) === String(loan?.LoanBrokerID)));
          const vault = broker?.VaultID ? this.vaultStoreService.existingVaults().find(item => [item.index, item.id].some(id => id && String(id) === String(broker.VaultID))) : null;
          return !!(vault?.Asset || vault?.SendMax)?.mpt_issuance_id;
     }

     private formatMptBalance(raw: string | number | undefined): string {
          if (raw === undefined || raw === null || raw === '') return '0';
          if (!this.isAssetMPT()) return String(raw);
          const scale = this.getSelectedLoan()?.assetScale ?? this.loanStoreService.assetScale();
          if (scale === null) return String(raw);
          const text = String(raw);
          if (text.includes('.')) return text;
          return this.mptUtilService.formatMptAmount(text, scale);
     }

     public selectedLoanStatus(): string {
          const loan = this.getSelectedLoan();
          if (!loan) return 'unknown';
          if (loan.status) return loan.status;
          if (loan.isDefaulted) return 'defaulted';
          if (loan.isImpaired) return 'impaired';
          return 'active';
     }

     public selectedBrokerItem() {
          const selectedId = this.loanStoreService.loanBrokerId();
          if (!selectedId) return null;
          const items = this.brokerItems();
          return items.find((item: { id: string }) => item.id === selectedId) || null;
     }

     public brokerItems() {
          const brokers = this.loanBrokerStoreService.existingBrokers() || [];
          return brokers.map(broker => {
               const brokerId = broker.id || broker.index || '';
               const vaultId = broker.VaultID || '';
               const shortVaultId = vaultId.length > 16 ? `${vaultId.slice(0, 8)}...${vaultId.slice(-8)}` : vaultId;
               const owner = broker.Owner || broker.Account || '';
               const shortOwner = owner.length > 12 ? `${owner.slice(0, 6)}...${owner.slice(-6)}` : owner;

               return {
                    id: brokerId,
                    label: `Broker ${brokerId.slice(0, 8)}...`,
                    secondaryLabel: `Vault: ${shortVaultId} | Owner: ${shortOwner}`,
                    display: `${brokerId.slice(0, 8)}... (Vault: ${shortVaultId})`,
                    vaultId: vaultId,
               };
          });
     }

     public onBrokerSelected(item: SelectItem | null) {
          this.isBrokerIdTouched.set(true);
          this.isFormDirty.set(true);

          if (!item?.id) {
               this.loanStoreService.setField('loanBrokerId', '');
               return;
          }

          this.loanStoreService.setField('loanBrokerId', item.id);
     }

     public parseFloat(value: any): number {
          return parseFloat(value);
     }

     // Check if loan can be deleted (not already closed)
     public isLoanAlreadyClosed(): boolean {
          return this.selectedLoanStatus() === 'closed';
     }

     // Computed validation
     canDeleteLoan = computed(() => {
          const hasLoanSelected = !!this.loanStoreService.selectedLoanId();
          if (!hasLoanSelected) return false;

          const loan = this.getSelectedLoan();
          if (loan && Number(loan.PaymentRemaining ?? 0) > 0) return false;

          // A paid-off loan remains in the ledger until LoanDelete removes it.
          if (this.isLoanAlreadyClosed()) return true;

          // Confirmation must be checked
          if (!this.confirmationChecked()) return false;

          return true;
     });

     validationErrorMessages = computed(() => {
          const errors: string[] = [];

          if (this.loanSearchInteracted() && this.loanSearchQuery() && !this.isLoanSearchValid()) {
               errors.push('No matching loan found.');
          }

          // Loan selection
          if (!this.loanStoreService.selectedLoanId()) {
               errors.push('Please select a loan to close.');
          }

          const loan = this.getSelectedLoan();
          if (loan && Number(loan.PaymentRemaining ?? 0) > 0) {
               errors.push(`Loan has ${loan.PaymentRemaining} outstanding payment${Number(loan.PaymentRemaining) === 1 ? '' : 's'} and cannot be deleted.`);
          }

          // Confirmation
          // if (this.loanStoreService.selectedLoanId() && !this.isLoanAlreadyClosed() && !this.confirmationChecked()) {
          //      errors.push('Please confirm that you understand this action is permanent.');
          // }

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     // Toggle helper methods
     toggleLoanSelectorHelper() {
          this.showLoanSelectorHelper.set(!this.showLoanSelectorHelper());
     }

     // Reset validation state
     resetValidationState() {
          this.isLoanSelectorTouched.set(false);
          this.isFormDirty.set(false);
          this.confirmationChecked.set(false);
     }
}

import { ChangeDetectionStrategy, Component, computed, effect, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { AppConstants } from '../../../../core/app.constants';
import { LoanStoreService } from '../../../../services/loan/loan-store/loan-store.service';
import { LoanUtilService } from '../../../../services/loan/loan-util/loan-util.service';
import { LoanViewModelService } from '../../../../services/loan/loan-view-model/loan-view-model.service';
import { LOAN_PAY_FLAGS_CONFIG } from '../../constants/loan.constants';
import { LoanBrokerStoreService } from '../../../../services/loan-broker/loan-broker-store/loan-broker-store.service';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import * as xrpl from 'xrpl';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';

@Component({
     selector: 'app-loan-pay',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent, InputIconsComponent],
     templateUrl: './loan-pay.component.html',
     styleUrl: './loan-pay.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoanPayComponent {
     get lastLoanPaymentSummary(): string {
          return this.loanStoreService.lastLoanPaymentSummary();
     }
     public readonly loanStoreService = inject(LoanStoreService);
     public readonly loanUtilService = inject(LoanUtilService);
     public readonly loanViewModelService = inject(LoanViewModelService);
     public readonly amountValidatorService = inject(AmountValidatorService);
     public readonly utilsService = inject(UtilsService);
     public readonly loanBrokerStoreService = inject(LoanBrokerStoreService);
     public readonly vaultStoreService = inject(VaultStoreService);
     private readonly mptUtilService = inject(MptUtilService);
     public readonly walletsUtilService = inject(WalletsUtilService);

     readonly loanPayFlagsConfig = LOAN_PAY_FLAGS_CONFIG;

     // Helper Items
     readonly loanSelectorHelperItems = AppConstants.LOAN_SELECTOR_HELPER_ITEMS || [];
     readonly paymentAmountHelperItems = AppConstants.LOAN_PAYMENT_AMOUNT_HELPER_ITEMS || [];

     // === TOUCHED/DIRTY STATE TRACKING ===
     private isLoanSelectorTouched = signal(false);
     private isAmountTouched = signal(false);
     private isFlagTouched = signal(false);
     private isFormDirty = signal(false);
     private lateInterestIssuedSnapshot: { key: string; value: string } | null = null;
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
     readonly canPayLoanChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();
     readonly loanBrokerIdSelected = output<string>();

     // UI Signals
     showLoanSelectorHelper = signal(false);
     showPaymentAmountHelper = signal(false);

     constructor() {
          effect(() => {
               this.canPayLoanChange.emit(this.canPayLoan());
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });

          effect(() => {
               const loanId = this.loanStoreService.selectedLoanId();
               const brokerId = this.loanStoreService.loanBrokerId();
               if (loanId && brokerId) {
                    this.loanBrokerIdSelected.emit(brokerId);
               }
          });
     }

     // Form field accessors
     get paymentAmount() {
          return this.loanStoreService.paymentAmount();
     }

     set paymentAmount(value: string) {
          this.isAmountTouched.set(true);
          this.isFormDirty.set(true);
          this.loanStoreService.setField('paymentAmount', value);
     }

     // Loan Selection
     public loanItems() {
          const address = this.loanViewModelService.currentWalletData()?.address || '';
          const loans = this.loanStoreService.existingLoans();
          return this.loanUtilService.loanItems(loans.filter(loan => loan.status !== 'closed'));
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
          this.isFormDirty.set(true);
          if (!item) {
               this.loanSearchQuery.set('');
               this.loanSearchInteracted.set(false);
          }

          if (!item?.id) {
               this.loanStoreService.setField('selectedLoanId', null);
               this.loanStoreService.setField('loanBrokerId', '');
               this.loanStoreService.setField('paymentAmount', '');
               this.loanStoreService.setField('assetScale', null);
               this.lateInterestIssuedSnapshot = null;
               this.loanBrokerIdSelected.emit('');
               return;
          }

          const loans = this.loanStoreService.existingLoans();
          const loan = this.loanUtilService.getLoanById(loans, item.id);

          if (loan) {
               this.loanStoreService.setField('selectedLoanId', item.id);
               this.loanStoreService.setField('loanBrokerId', loan?.LoanBrokerID || '');
               this.loanStoreService.setField('assetScale', null);
               this.lateInterestIssuedSnapshot = null;
               // Reset payment amount when loan changes
               this.loanStoreService.setField('paymentAmount', '');
               // Reset flags
               this.resetFlags();
               this.loanBrokerIdSelected.emit(loan?.LoanBrokerID || '');
          }
     }

     isAssetMPT = computed(() => {
          const selectedLoan = this.getSelectedLoan();
          if (!selectedLoan) return false;

          // Get the loan broker to check the asset type
          const brokers = this.loanBrokerStoreService.existingBrokers();
          const broker = brokers.find(b => [b.id, b.index, b.LoanBrokerID].some(id => id && String(id) === selectedLoan.LoanBrokerID));
          if (!broker) return false;

          const vaults = this.vaultStoreService.existingVaults();
          const vault = vaults.find(v => (v.index || v.id) === broker.VaultID);
          if (!vault) return false;

          const asset = vault.Asset || vault.SendMax;
          return asset?.mpt_issuance_id ? true : false;
     });

     isAssetXRP = computed(() => this.isSelectedLoanXrp());

     isAssetIOU = computed(() => {
          const selectedLoan = this.getSelectedLoan();
          if (!selectedLoan) return false;
          const broker = this.loanBrokerStoreService.existingBrokers().find(b => [b.id, b.index, b.LoanBrokerID].some(id => id && String(id) === selectedLoan.LoanBrokerID));
          const vault = this.vaultStoreService.existingVaults().find(v => (v.index || v.id) === broker?.VaultID);
          const asset = vault?.Asset || vault?.SendMax;
          return !!asset && !!asset.currency && asset.currency !== 'XRP' && !!asset.issuer && !asset.mpt_issuance_id;
     });

     // Selected loan getters
     public selectedLoanBrokerId(): string {
          const loan = this.getSelectedLoan();
          return loan?.LoanBrokerID || '';
     }

     public selectedLoanPrincipalOutstanding(): string {
          const loan = this.getSelectedLoan();
          if (!loan) return '';
          const raw = String(loan.PrincipalOutstanding ?? '').trim() || String(loan.TotalValueOutstanding ?? '').trim();
          if (!raw) return '';
          if (this.selectedLoanStatus() === 'closed') return '0 XRP';
          if (this.isAssetMPT()) {
               const scale = loan.assetScale ?? this.loanStoreService.assetScale();
               if (scale === null) return String(raw);
               return String(raw).includes('.') ? String(raw) : this.mptUtilService.formatMptAmount(raw, scale);
          }
          return this.isSelectedLoanXrp() && /^\d+$/.test(String(raw)) ? `${this.formatXrpDrops(raw)} XRP` : String(raw);
     }

     private isSelectedLoanXrp(): boolean {
          const loan = this.getSelectedLoan();
          const broker = this.loanBrokerStoreService.existingBrokers().find(b => [b.id, b.index, b.LoanBrokerID].some(id => id && String(id) === loan?.LoanBrokerID));
          const vault = this.vaultStoreService.existingVaults().find(v => (v.index || v.id) === broker?.VaultID);
          const asset = vault?.Asset || vault?.SendMax;
          return !!asset && (asset === 'XRP' || asset.currency === 'XRP');
     }

     public selectedLoanOwner(): string {
          const loan = this.getSelectedLoan();
          return this.walletsUtilService.getDisplayAddress(loan?.Borrower || loan?.Account || '');
     }

     public selectedLoanCounterparty(): string {
          const loan = this.getSelectedLoan();
          return loan?.Counterparty || '';
     }

     public selectedLoanInterestRate(): number {
          const loan = this.getSelectedLoan();
          return loan?.InterestRate ?? 0;
     }

     public selectedLoanMinimumPayment(): string {
          const loan = this.getSelectedLoan();
          if (!loan) return '';
          if (this.selectedLoanStatus() === 'closed') return '';

          if (this.isAssetMPT()) {
               const scale = loan.assetScale ?? this.loanStoreService.assetScale();
               if (scale === null) return '';
               const remaining = this.ceilLedgerUnitsToWhole(String(loan.TotalValueOutstanding ?? loan.PrincipalOutstanding ?? '0'));
               const periodic = this.ceilLedgerUnitsToWhole(String(loan.PeriodicPayment ?? '0'));
               const fee = this.ceilLedgerUnitsToWhole(String(loan.LoanServiceFee ?? '0')) ?? 0n;
               if (remaining === null || periodic === null) return '';
               const minimum = periodic > 0n && periodic + fee <= remaining ? periodic + fee : remaining;
               return minimum > 0n ? `${this.formatMptLoanAmount(minimum.toString(), scale)} MPT` : '';
          }

          const periodic = String(loan.PeriodicPayment ?? '0');
          const serviceFee = String(loan.LoanServiceFee ?? '0');
          if (this.isAssetXRP()) {
               if (this.loanStoreService.tfLoanLatePayment()) {
                    const minimumDrops = this.selectedLoanMinimumPaymentDrops();
                    if (minimumDrops !== null) {
                         return `${this.formatXrpDrops(minimumDrops.toString())} XRP`;
                    }
               }
               const remaining = loan.PaymentRemaining;
               if (remaining === 1) {
                    const total = String(loan.TotalValueOutstanding ?? loan.PrincipalOutstanding ?? '0');
                    if (/^\d+$/.test(total) && /^\d+$/.test(serviceFee)) {
                         return `${this.formatXrpDrops((BigInt(total) + BigInt(serviceFee)).toString())} XRP`;
                    }
               }
               const periodicDrops = this.selectedLoanPeriodicPaymentDrops();
               const feeDrops = this.ceilLedgerUnitsToWhole(serviceFee);
               if (periodicDrops === null || feeDrops === null) return '';
               return `${this.formatXrpDrops((periodicDrops + feeDrops).toString())} XRP`;
          }
          if (this.isAssetIOU()) {
               const remaining = String(loan.TotalValueOutstanding ?? loan.PrincipalOutstanding ?? '0');
               const scale = this.selectedLoanLoanScale();
               const base = Number(loan.PaymentRemaining ?? 0) === 1 ? remaining : this.roundIssuedCurrencyUp(periodic, scale);
               let minimum = this.addIssuedCurrencyAmounts(base, serviceFee);
               if (this.loanStoreService.tfLoanLatePayment()) {
                    minimum = this.addIssuedCurrencyAmounts(minimum, String(loan.LatePaymentFee ?? '0'));
                    minimum = this.addIssuedCurrencyAmounts(minimum, this.roundIssuedCurrencyUp(this.selectedLoanLateInterestIssued(), scale));
               }
               return this.roundIssuedCurrencyUp(minimum, scale);
          }
          return `${periodic}`;
     }

     onPaymentAmountInput(event: Event): void {
          if (!this.isAssetIOU()) {
               this.amountValidatorService.onAmountInput(event, 'loan');
               return;
          }

          const input = event.target as HTMLInputElement;
          let value = input.value.replace(/[^\d.]/g, '');
          const parts = value.split('.');
          if (parts.length > 2) value = `${parts[0]}.${parts.slice(1).join('')}`;
          if (value.startsWith('0') && value.length > 1 && !value.startsWith('0.')) {
               value = value.replace(/^0+/, '') || '0';
          }
          if (value !== input.value) {
               const cursorPosition = input.selectionStart;
               input.value = value;
               if (cursorPosition !== null) input.setSelectionRange(Math.min(cursorPosition, value.length), Math.min(cursorPosition, value.length));
          }
          this.loanStoreService.setField('paymentAmount', value === '.' ? '' : value);
     }

     onPaymentAmountBlur(event: FocusEvent): void {
          if (!this.isAssetIOU()) {
               this.amountValidatorService.onAmountBlur(event, 'loan');
               return;
          }

          const input = event.target as HTMLInputElement;
          const normalized = this.roundIssuedCurrencyUp(input.value, this.selectedLoanLoanScale());
          input.value = normalized;
          this.loanStoreService.setField('paymentAmount', normalized);
     }

     private selectedLoanLoanScale(): number {
          const loan = this.getSelectedLoan();
          const loanScale = loan?.LoanScale;
          if (typeof loanScale !== 'number' || !Number.isInteger(loanScale) || loanScale >= 0) return 0;
          return Math.min(15, Math.abs(loanScale));
     }

     private roundIssuedCurrencyUp(raw: string, decimalPlaces: number): string {
          const match = raw.trim().match(/^(\d+)(?:\.(\d*))?$/);
          if (!match) return '';

          const whole = BigInt(match[1]);
          const fraction = match[2] ?? '';
          const places = Math.max(0, Math.min(15, decimalPlaces));
          const kept = fraction.slice(0, places).padEnd(places, '0');
          let roundedFraction = BigInt(kept || '0');
          if (fraction.slice(places).search(/[^0]/) >= 0) {
               roundedFraction += 1n;
               if (roundedFraction >= 10n ** BigInt(places) && places > 0) {
                    roundedFraction = 0n;
                    return (whole + 1n).toString();
               }
          }

          if (places === 0) return whole.toString();
          const trimmedFraction = roundedFraction.toString().padStart(places, '0').replace(/0+$/, '');
          return trimmedFraction ? `${whole}.${trimmedFraction}` : whole.toString();
     }

     private normalizeIssuedCurrencyAmount(raw: string): string {
          const match = raw.trim().match(/^(\d+)(?:\.(\d*))?$/);
          if (!match) return '';

          const wholeDigits = BigInt(match[1]).toString();
          const fraction = match[2] ?? '';
          const digits = `${wholeDigits}${fraction}`;
          const firstSignificant = digits.search(/[1-9]/);
          if (firstSignificant < 0) return '0';

          const keepEnd = firstSignificant + 16;
          let coefficient = digits.slice(firstSignificant, keepEnd);
          if (!coefficient) return '0';

          if (digits.length > keepEnd) {
               let rounded = BigInt(coefficient);
               if (digits[keepEnd] >= '5') rounded += 1n;
               coefficient = rounded.toString();
          }

          const decimalPosition = wholeDigits.length - firstSignificant;
          if (decimalPosition <= 0) {
               const zeros = '0'.repeat(-decimalPosition);
               return `0.${zeros}${coefficient}`.replace(/\.?0+$/, '') || '0';
          }
          if (decimalPosition >= coefficient.length) {
               const zeros = '0'.repeat(decimalPosition - coefficient.length);
               return `${coefficient}${zeros}`;
          }

          const normalized = `${coefficient.slice(0, decimalPosition)}.${coefficient.slice(decimalPosition)}`.replace(/\.?0+$/, '');
          return normalized || '0';
     }

     private issuedCurrencyToScale(raw: string): bigint {
          const normalized = this.normalizeIssuedCurrencyAmount(raw);
          const [whole = '0', fraction = ''] = normalized.split('.');
          return BigInt(whole) * 10n ** 15n + BigInt(fraction.padEnd(15, '0') || '0');
     }

     private formatIssuedCurrencyScale(value: bigint): string {
          const scale = 10n ** 15n;
          const whole = value / scale;
          const fraction = (value % scale).toString().padStart(15, '0').replace(/0+$/, '');
          return fraction ? `${whole}.${fraction}` : whole.toString();
     }

     private addIssuedCurrencyAmounts(left: string, right: string): string {
          return this.formatIssuedCurrencyScale(this.issuedCurrencyToScale(left) + this.issuedCurrencyToScale(right));
     }

     private selectedLoanLateInterestIssued(): string {
          const loan = this.getSelectedLoan();
          if (!loan) return '0';

          const dueRippleSeconds = Number(loan.NextPaymentDueDate ?? 0);
          if (!dueRippleSeconds) return '0';

          const lateInterestRate = Number(loan.LateInterestRate ?? 0);
          if (!Number.isInteger(lateInterestRate) || lateInterestRate < 0) return '0';

          const principalRaw = String(loan.PrincipalOutstanding ?? '0');
          const loanId = String(loan.id ?? loan.index ?? loan.LoanBrokerID ?? '');
          const key = `${loanId}|${dueRippleSeconds}|${principalRaw}|${lateInterestRate}`;
          if (this.lateInterestIssuedSnapshot?.key === key) {
               return this.lateInterestIssuedSnapshot.value;
          }

          const nowRippleSeconds = Math.floor(Date.now() / 1000) - 946684800;
          const secondsOverdue = Math.max(0, nowRippleSeconds - dueRippleSeconds);
          const principal = this.issuedCurrencyToScale(principalRaw);
          const secondsPerYear = 31536000n;
          const rateDenominator = 100000n;
          const numerator = principal * BigInt(lateInterestRate) * BigInt(secondsOverdue);
          const denominator = rateDenominator * secondsPerYear;
          const grossScale = (numerator + denominator - 1n) / denominator;

          const value = this.formatIssuedCurrencyScale(grossScale);
          this.lateInterestIssuedSnapshot = { key, value };
          return value;
     }

     private formatMptLoanAmount(raw: string | number | undefined, scale: number): string {
          if (raw === undefined || raw === null || raw === '') return '0';
          const text = String(raw);
          if (text.includes('.')) {
               return Number(text).toFixed(scale).replace(/0+$/, '').replace(/\.$/, '') || '0';
          }
          const formatted = this.mptUtilService.formatMptAmount(text, scale);
          return formatted;
     }

     public selectedLoanStatus(): string {
          const loan = this.getSelectedLoan();
          if (!loan) return 'unknown';
          if (loan.status) return loan.status;
          if (loan.isDefaulted) return 'defaulted';
          if (loan.isImpaired) return 'impaired';
          return 'active';
     }

     public selectedLoanRemainingBalance(): string {
          const loan = this.getSelectedLoan();
          if (!loan) return '0';
          if (this.isAssetMPT()) {
               const raw = loan.TotalValueOutstanding ?? loan.PrincipalOutstanding;
               const scale = loan.assetScale ?? this.loanStoreService.assetScale();
               if (raw !== undefined && raw !== null && scale !== null) {
                    return String(raw).includes('.') ? String(raw) : this.mptUtilService.formatMptAmount(raw, scale);
               }
          }
          const raw = loan.TotalValueOutstanding ?? loan.PrincipalOutstanding ?? loan.remainingBalance ?? loan.PrincipalRequested ?? '0';
          if (this.isAssetXRP() && /^\d+$/.test(String(raw))) {
               const maximumDrops = this.selectedLoanMaximumPaymentDrops();
               if (maximumDrops !== null) {
                    return `${this.formatXrpDrops(maximumDrops.toString())} XRP`;
               }
          }
          if (this.isAssetIOU()) return this.normalizeIssuedCurrencyAmount(String(raw));
          return String(raw);
     }

     public selectedLoanPaymentTotal(): number {
          return Number(this.getSelectedLoan()?.PaymentTotal ?? 0);
     }

     public selectedLoanPaymentRemaining(): number | null {
          const remaining = this.getSelectedLoan()?.PaymentRemaining;
          return remaining === undefined || remaining === null ? null : Number(remaining);
     }

     public selectedLoanPaymentsMade(): number {
          const total = this.selectedLoanPaymentTotal();
          const remaining = this.selectedLoanPaymentRemaining() ?? 0;
          return total > 0 ? Math.max(0, total - remaining) : 0;
     }

     public formatRippleDate(rippleSeconds: number): string {
          if (!rippleSeconds || !Number.isFinite(Number(rippleSeconds))) return '';
          return new Date((Number(rippleSeconds) + 946684800) * 1000).toLocaleString();
     }

     public selectedLoanNextPaymentDue(): string {
          const rippleSeconds = this.getSelectedLoan()?.NextPaymentDueDate;
          if (!rippleSeconds || !Number.isFinite(Number(rippleSeconds))) return '';
          return new Date((Number(rippleSeconds) + 946684800) * 1000).toLocaleString();
     }

     private formatXrpDrops(raw: string | number): string {
          try {
               return xrpl.dropsToXrp(String(raw).trim()).toString();
          } catch {
               const [whole = '0', fraction = ''] = String(raw).split('.');
               const fractionSix = fraction.padEnd(6, '0').slice(0, 6).replace(/0+$/, '');
               return fractionSix ? `${whole}.${fractionSix}` : whole;
          }
     }

     private roundXrpDecimalToDrops(raw: string): bigint | null {
          const match = raw.trim().match(/^(\d+)(?:\.(\d*))?$/);
          if (!match) return null;
          const whole = BigInt(match[1]);
          const fraction = match[2] ?? '';
          if (fraction.length <= 6) {
               return whole * 1_000_000n + BigInt(fraction.padEnd(6, '0'));
          }
          const kept = fraction.slice(0, 6);
          const remainder = fraction.slice(6);
          let drops = whole * 1_000_000n + BigInt(kept);
          if (/[^0]/.test(remainder)) drops += 1n;
          return drops;
     }

     private selectedLoanPeriodicPaymentDrops(): bigint | null {
          // PeriodicPayment is stored in the asset's ledger units. For XRP that is drops,
          // and the Number field can include fractional drops. Round those up to the next drop.
          // Do not treat a decimal PeriodicPayment as an XRP amount.
          return this.ceilLedgerUnitsToWhole(String(this.getSelectedLoan()?.PeriodicPayment ?? '0'));
     }

     /** Round a ledger Number up to the next whole unit (drop for XRP, base unit for MPT). */
     private ceilLedgerUnitsToWhole(raw: string): bigint | null {
          const match = String(raw)
               .trim()
               .match(/^(\d+)(?:\.(\d*))?$/);
          if (!match) return null;
          let whole = BigInt(match[1]);
          const fraction = match[2] ?? '';
          if (/[^0]/.test(fraction)) whole += 1n;
          return whole;
     }

     private xrpInputToDrops(raw: string): bigint | null {
          return this.roundXrpDecimalToDrops(raw);
     }

     private selectedLoanMinimumPaymentDrops(): bigint | null {
          const loan = this.getSelectedLoan();
          if (!loan) return null;

          const serviceFee = String(loan.LoanServiceFee ?? '0');
          const feeDrops = this.ceilLedgerUnitsToWhole(serviceFee);
          if (feeDrops === null) return null;

          if (this.loanStoreService.tfLoanLatePayment()) {
               if (Number(loan.PaymentRemaining ?? 0) === 1) {
                    const total = String(loan.TotalValueOutstanding ?? loan.PrincipalOutstanding ?? '0');
                    if (/^\d+$/.test(total)) {
                         const lateFee = String(loan.LatePaymentFee ?? '0');
                         const lateFeeDrops = this.ceilLedgerUnitsToWhole(lateFee);
                         if (lateFeeDrops === null) return null;
                         return BigInt(total) + feeDrops + lateFeeDrops + this.selectedLoanLateInterestDrops();
                    }
               }

               const periodicDrops = this.selectedLoanPeriodicPaymentDrops();
               if (periodicDrops === null) return null;

               const lateFee = String(loan.LatePaymentFee ?? '0');
               const lateFeeDrops = this.ceilLedgerUnitsToWhole(lateFee);
               if (lateFeeDrops === null) return null;

               return periodicDrops + feeDrops + lateFeeDrops + this.selectedLoanLateInterestDrops();
          }

          if (Number(loan.PaymentRemaining ?? 0) === 1) {
               const total = String(loan.TotalValueOutstanding ?? loan.PrincipalOutstanding ?? '0');
               if (/^\d+$/.test(total)) return BigInt(total) + feeDrops;
               const totalDrops = this.roundXrpDecimalToDrops(total);
               return totalDrops === null ? null : totalDrops + feeDrops;
          }

          const periodicDrops = this.selectedLoanPeriodicPaymentDrops();
          return periodicDrops === null ? null : periodicDrops + feeDrops;
     }

     private selectedLoanMaximumPaymentDrops(): bigint | null {
          const loan = this.getSelectedLoan();
          if (!loan) return null;
          const total = String(loan.TotalValueOutstanding ?? loan.PrincipalOutstanding ?? '0');
          if (!/^\d+$/.test(total)) {
               const totalDrops = this.roundXrpDecimalToDrops(total);
               if (totalDrops === null) return null;
               return Number(loan.PaymentRemaining ?? 0) === 1 ? totalDrops + this.selectedLoanFinalPaymentChargesDrops() : totalDrops;
          }

          const totalDrops = BigInt(total);
          return Number(loan.PaymentRemaining ?? 0) === 1 ? totalDrops + this.selectedLoanFinalPaymentChargesDrops() : totalDrops;
     }

     private selectedLoanFinalPaymentChargesDrops(): bigint {
          const feeDrops = this.selectedLoanServiceFeeDrops();
          if (!this.loanStoreService.tfLoanLatePayment()) return feeDrops;

          const loan = this.getSelectedLoan();
          const lateFee = String(loan?.LatePaymentFee ?? '0');
          const lateFeeDrops = this.ceilLedgerUnitsToWhole(lateFee) ?? 0n;
          return feeDrops + lateFeeDrops + this.selectedLoanLateInterestDrops();
     }

     private selectedLoanServiceFeeDrops(): bigint {
          const loan = this.getSelectedLoan();
          const serviceFee = String(loan?.LoanServiceFee ?? '0');
          return this.ceilLedgerUnitsToWhole(serviceFee) ?? 0n;
     }

     private selectedLoanLateInterestDrops(): bigint {
          const loan = this.getSelectedLoan();
          if (!loan) return 0n;

          const dueRippleSeconds = Number(loan.NextPaymentDueDate ?? 0);
          if (!dueRippleSeconds) return 0n;

          const nowRippleSeconds = Math.floor(Date.now() / 1000) - 946684800;
          const secondsOverdue = Math.max(0, nowRippleSeconds - dueRippleSeconds);
          if (secondsOverdue <= 0) return 0n;

          const principal = this.selectedLoanPrincipalOutstandingDrops();
          const lateInterestRate = Number(loan.LateInterestRate ?? 0);
          if (principal === null || !Number.isInteger(lateInterestRate) || lateInterestRate < 0) return 0n;

          const secondsPerYear = 31536000n;
          const rateDenominator = 100000n;
          const numerator = principal * BigInt(lateInterestRate) * BigInt(secondsOverdue);
          const denominator = rateDenominator * secondsPerYear;
          if (denominator === 0n) return 0n;

          const grossLateInterest = (numerator + denominator - 1n) / denominator;
          const broker = this.loanBrokerStoreService.existingBrokers().find(b => [b.id, b.index, b.LoanBrokerID].some(id => id && String(id) === loan.LoanBrokerID));
          const managementFeeRate = Number(broker?.ManagementFeeRate ?? 0);
          if (!Number.isInteger(managementFeeRate) || managementFeeRate <= 0) return grossLateInterest;

          const managementFee = (grossLateInterest * BigInt(managementFeeRate)) / rateDenominator;
          return grossLateInterest > managementFee ? grossLateInterest - managementFee : 0n;
     }

     private selectedLoanPrincipalOutstandingDrops(): bigint | null {
          const loan = this.getSelectedLoan();
          if (!loan) return null;
          const principal = String(loan.PrincipalOutstanding ?? loan.TotalValueOutstanding ?? '0');
          if (/^\d+$/.test(principal)) return BigInt(principal);
          return this.roundXrpDecimalToDrops(principal);
     }

     // Flag selection (radio group - only one can be selected)
     selectFlag(key: 'tfLoanOverpayment' | 'tfLoanFullPayment' | 'tfLoanLatePayment'): void {
          this.isFlagTouched.set(true);
          this.isFormDirty.set(true);

          // Selecting the active flag again clears it (a regular on-time payment uses no flag)
          const wasSelected = this.loanStoreService[key]();
          this.resetFlags();
          if (wasSelected) return;

          // Set the selected flag
          this.loanStoreService.setField(key, true);
     }

     private resetFlags(): void {
          this.loanStoreService.setField('tfLoanOverpayment', false);
          this.loanStoreService.setField('tfLoanFullPayment', false);
          this.loanStoreService.setField('tfLoanLatePayment', false);
     }

     // Amount validation
     isAmountValid(): boolean {
          const value = this.paymentAmount;
          if (!value) return false;
          if (this.amountValidatorService.isAmountInvalid()) return false;

          if (this.isAssetMPT()) {
               return !this.mptAmountValidationError();
          }
          if (this.isAssetIOU()) {
               return /^(\d+)(?:\.\d+)?$/.test(value) && this.normalizeIssuedCurrencyAmount(value).length > 0;
          }

          return true;
     }
     // isAmountValid(): boolean {
     //      const value = this.paymentAmount;
     //      if (!value) return false;
     //      return !this.amountValidatorService.isAmountInvalid();
     // }

     isAmountInvalid(): boolean {
          const value = this.paymentAmount;
          if (!value) return false;
          return this.amountValidatorService.isAmountInvalid() || !!this.mptAmountValidationError() || (this.isAssetIOU() && !/^(\d+)(?:\.\d+)?$/.test(value));
     }

     private mptAmountValidationError(): string | null {
          if (!this.isAssetMPT()) return null;

          const assetScale = this.loanStoreService.assetScale();
          if (assetScale === null) return 'MPT asset scale is still loading.';

          try {
               this.mptUtilService.convertToBaseUnits(this.paymentAmount, assetScale);
               return null;
          } catch (error) {
               return error instanceof Error ? error.message : 'Invalid MPT payment amount.';
          }
     }

     isAmountExceedsBalance(): boolean {
          const value = this.paymentAmount;
          if (!value) return false;
          if (this.isAssetXRP()) {
               const amountDrops = this.xrpInputToDrops(value);
               const maximumDrops = this.selectedLoanMaximumPaymentDrops();
               if (amountDrops === null || maximumDrops === null) return false;
               return amountDrops > maximumDrops;
          }
          if (this.isAssetIOU()) {
               if (this.loanStoreService.tfLoanLatePayment()) return false;
               const balance = this.selectedLoanRemainingBalance();
               try {
                    return this.issuedCurrencyToScale(value) > this.issuedCurrencyToScale(balance);
               } catch {
                    return false;
               }
          }

          const amountNum = parseFloat(value);
          if (isNaN(amountNum)) return false;

          const balance = this.selectedLoanRemainingBalance();
          const balanceNum = parseFloat(balance);
          if (isNaN(balanceNum)) return false;

          return amountNum > balanceNum;
     }

     isAmountBelowMinimum(): boolean {
          const value = this.paymentAmount;
          if (!value) return false;
          if (this.isAssetIOU()) {
               if (this.selectedLoanStatus() === 'closed') return false;
               if (this.loanStoreService.tfLoanFullPayment()) return false;
               try {
                    return this.issuedCurrencyToScale(value) < this.issuedCurrencyToScale(this.selectedLoanMinimumPayment());
               } catch {
                    return false;
               }
          }
          if (this.isAssetMPT()) {
               if (this.selectedLoanStatus() === 'closed') return false;
               if (this.loanStoreService.tfLoanFullPayment()) return false;
               const scale = this.getSelectedLoan()?.assetScale ?? this.loanStoreService.assetScale();
               if (scale === null || scale === undefined) return false;
               try {
                    const amountBase = BigInt(this.mptUtilService.convertToBaseUnits(value, scale));
                    const minimumText = this.selectedLoanMinimumPayment().replace(/\s*MPT$/, '').trim();
                    if (!minimumText) return false;
                    const minimumBase = BigInt(this.mptUtilService.convertToBaseUnits(minimumText, scale));
                    return amountBase < minimumBase;
               } catch {
                    return false;
               }
          }
          if (!this.isAssetXRP()) return false;
          if (this.selectedLoanStatus() === 'closed') return false;

          if (this.loanStoreService.tfLoanFullPayment()) return false;

          const amountDrops = this.xrpInputToDrops(value);
          const minimumDrops = this.selectedLoanMinimumPaymentDrops();
          if (amountDrops === null || minimumDrops === null) return false;
          return amountDrops < minimumDrops;
     }

     public parseFloat(value: any): number {
          return parseFloat(value);
     }

     // Check if any flag is selected
     hasFlagSelected(): boolean {
          return this.loanStoreService.tfLoanOverpayment() || this.loanStoreService.tfLoanFullPayment() || this.loanStoreService.tfLoanLatePayment();
     }

     // Computed validation
     canPayLoan = computed(() => {
          const hasLoanSelected = !!this.loanStoreService.selectedLoanId();
          if (!hasLoanSelected) return false;
          if (this.selectedLoanStatus() === 'closed') return false;

          const amount = this.paymentAmount;
          if (!amount || amount.trim().length === 0) return false;
          if (!this.isAmountValid()) return false;

          const amountNum = parseFloat(amount);
          if (isNaN(amountNum) || amountNum <= 0) return false;

          // Check if amount exceeds remaining balance
          if (this.isAmountExceedsBalance()) return false;
          if (this.isAmountBelowMinimum()) return false;
          if (this.paymentTimingError()) return false;
          if (this.borrowerMismatchError()) return false;
          if (this.selectedLoanStatus() === 'defaulted') return false;

          return true;
     });

     /** The ledger rejects a regular payment after the due date, and a late payment before it. */
     paymentTimingError = computed(() => {
          const loan = this.getSelectedLoan();
          if (!loan || this.selectedLoanStatus() === 'closed') return '';
          const due = Number(loan.NextPaymentDueDate ?? 0);
          if (!Number.isFinite(due) || due <= 0) return '';
          const now = Math.floor(Date.now() / 1000) - 946684800;
          const late = now > due;
          if (late && !this.loanStoreService.tfLoanLatePayment()) {
               return 'This payment is overdue. Select Late Payment before submitting.';
          }
          if (!late && this.loanStoreService.tfLoanLatePayment()) {
               return 'Late Payment cannot be used before the payment is overdue.';
          }
          return '';
     });

     borrowerMismatchError = computed(() => {
          const loan = this.getSelectedLoan();
          const wallet = this.loanViewModelService.currentWalletData()?.address || '';
          if (!loan?.Borrower || !wallet) return '';
          if (loan.Borrower !== wallet) {
               return 'Only the borrower can pay this loan. Select the borrower wallet before submitting.';
          }
          return '';
     });

     validationErrorMessages = computed(() => {
          const errors: string[] = [];

          if (this.loanSearchInteracted() && this.loanSearchQuery() && !this.isLoanSearchValid()) {
               errors.push('No matching loan found.');
          }

          // Loan selection
          if (!this.loanStoreService.selectedLoanId()) {
               errors.push('Please select a loan to pay.');
          } else {
               if (this.selectedLoanStatus() === 'closed') errors.push('This loan is closed and cannot be paid.');
               if (this.selectedLoanStatus() === 'defaulted') errors.push('This loan is defaulted and cannot be paid.');
               if (this.paymentTimingError()) errors.push(this.paymentTimingError());
               if (this.borrowerMismatchError()) errors.push(this.borrowerMismatchError());
          }

          // Amount validation
          if (this.loanStoreService.selectedLoanId() && (this.isAmountTouched() || !this.paymentAmount || this.paymentAmount.trim().length === 0)) {
               const amount = this.paymentAmount;
               if (!amount || amount.trim().length === 0) {
                    errors.push('Please enter a payment amount.');
               } else if (this.amountValidatorService.isAmountInvalid()) {
                    errors.push('Invalid amount format.');
               } else if (this.mptAmountValidationError()) {
                    errors.push(this.mptAmountValidationError()!);
               } else {
                    const amountNum = parseFloat(amount);
                    if (isNaN(amountNum) || amountNum <= 0) {
                         errors.push('Amount must be greater than 0.');
                    }
                    if (this.isAmountExceedsBalance()) {
                         errors.push('Amount exceeds remaining balance.');
                    }
                    if (this.isAmountBelowMinimum()) {
                         errors.push(`Amount is below the minimum payment of ${this.selectedLoanMinimumPayment()}.`);
                    }
               }
          }

          // Flag selection is optional: no flag means a regular on-time payment

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     // Toggle helper methods
     toggleLoanSelectorHelper() {
          this.showLoanSelectorHelper.set(!this.showLoanSelectorHelper());
     }

     toggleAmountHelper() {
          this.showPaymentAmountHelper.set(!this.showPaymentAmountHelper());
     }

     // Reset validation state
     resetValidationState() {
          this.isLoanSelectorTouched.set(false);
          this.isAmountTouched.set(false);
          this.isFlagTouched.set(false);
          this.isFormDirty.set(false);
          this.resetFlags();
     }
}

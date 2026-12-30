import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { AppConstants } from '../../../../core/app.constants';
import { LoanBrokerStoreService } from '../../../../services/loan-broker/loan-broker-store/loan-broker-store.service';
import { LoanBrokerUtilService } from '../../../../services/loan-broker/loan-broker-util/loan-broker-util.service';
import { LoanBrokerViewModelService } from '../../../../services/loan-broker/loan-broker-view-model/loan-broker-view-model.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import * as xrpl from 'xrpl';

@Component({
     selector: 'app-lending-broker-cover-clawback',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent, InputIconsComponent],
     templateUrl: './lending-broker-cover-clawback.component.html',
     styleUrl: './lending-broker-cover-clawback.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LendingBrokerCoverClawbackComponent {
     public readonly loanBrokerStoreService = inject(LoanBrokerStoreService);
     public readonly loanBrokerUtilService = inject(LoanBrokerUtilService);
     public readonly loanBrokerViewModelService = inject(LoanBrokerViewModelService);
     public readonly amountValidatorService = inject(AmountValidatorService);
     public readonly utilsService = inject(UtilsService);
     public readonly vaultStoreService = inject(VaultStoreService);
     public readonly walletsUtilService = inject(WalletsUtilService);
     public readonly mptStoreService = inject(MptStoreService);
     public readonly mptUtilService = inject(MptUtilService);

     // Helper Items
     readonly brokerSelectorHelperItems = AppConstants.LOAN_BROKER_SELECTOR_HELPER_ITEMS || [];
     readonly clawbackAmountHelperItems = AppConstants.LOAN_BROKER_CLAWBACK_AMOUNT_HELPER_ITEMS || [];

     // === TOUCHED/DIRTY STATE TRACKING ===
     private isBrokerSelectorTouched = signal(false);
     private isAmountTouched = signal(false);
     private isFormDirty = signal(false);
     private brokerSearchQuery = signal('');
     private brokerSearchInteracted = signal(false);
     private isBrokerSearchValid = signal(true);
     handleBrokerSearchQueryChange(query: string) {
          const t = query?.trim() ?? '';
          this.brokerSearchQuery.set(t);
          this.brokerSearchInteracted.set(t.length > 0);
     }
     onBrokerSearchValidationChange(v: boolean) {
          this.isBrokerSearchValid.set(v);
     }

     // Outputs
     readonly canCoverClawbackChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();

     // UI Signals
     showBrokerSelectorHelper = signal(false);
     showClawbackAmountHelper = signal(false);

     constructor() {
          effect(() => {
               this.canCoverClawbackChange.emit(this.canCoverClawback());
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });
     }

     // Form field accessors
     get clawbackAllExcess(): boolean { return this.loanBrokerStoreService.clawbackAllExcess(); }
     set clawbackAllExcess(value: boolean) { this.loanBrokerStoreService.setField('clawbackAllExcess', value); }

     get clawbackAmount() {
          return this.loanBrokerStoreService.clawbackAmount();
     }

     set clawbackAmount(value: string) {
          this.isAmountTouched.set(true);
          this.isFormDirty.set(true);
          this.loanBrokerStoreService.setField('clawbackAmount', value);
     }

     // Broker Selection
     public brokerItems() {
          const address = this.loanBrokerViewModelService.currentWalletData()?.address || '';
          const brokers = this.loanBrokerStoreService.existingBrokers();
          const activeTab = this.loanBrokerViewModelService.activeTab();
          return this.loanBrokerUtilService.brokerItems(brokers, activeTab, address);
     }

     public selectedBrokerItem() {
          return this.loanBrokerUtilService.selectedBrokerItem(this.brokerItems(), this.loanBrokerStoreService.selectedBrokerId());
     }

     public getSelectedBroker() {
          const selectedId = this.loanBrokerStoreService.selectedBrokerId();
          if (!selectedId) return null;

          const brokers = this.loanBrokerStoreService.existingBrokers();
          return this.loanBrokerUtilService.getBrokerById(brokers, selectedId);
     }

     public onBrokerSelected(item: SelectItem | null) {
          this.isBrokerSelectorTouched.set(true);
          if (!item) {
               this.brokerSearchQuery.set('');
               this.brokerSearchInteracted.set(false);
          }
          this.isFormDirty.set(true);

          if (!item?.id) {
               this.loanBrokerStoreService.setField('selectedBrokerId', null);
               return;
          }

          const brokers = this.loanBrokerStoreService.existingBrokers();
          const broker = this.loanBrokerUtilService.getBrokerById(brokers, item.id);

          if (broker) {
               if (broker.VaultID !== undefined && broker.VaultID !== null) {
                    this.loanBrokerStoreService.setField('vaultId', broker.VaultID);
               }

               this.loanBrokerStoreService.setField('selectedBrokerId', item.id);
               // Reset amount when broker changes
               this.loanBrokerStoreService.setField('clawbackAmount', '');
          }
     }

     // Selected broker getters
     public selectedBrokerVaultId(): string {
          const broker = this.getSelectedBroker();
          return broker?.VaultID || '';
     }

     public selectedBrokerLoanBrokerId(): string {
          const broker = this.getSelectedBroker();
          return broker?.LoanBrokerID || '';
     }

     public selectedBrokerOwner(): string {
          const broker = this.getSelectedBroker();
          const address = broker?.Owner || broker?.Account || '';
          return this.walletsUtilService.getDisplayAddress(address);
     }

     public selectedBrokerCoverBalance(): string | null {
          const broker = this.getSelectedBroker();
          if (!broker) return null;
          return this.formatSelectedBrokerAssetAmount(broker.CoverAvailable?.toString() ?? broker.CoverBalance?.toString() ?? '0');
     }

     public selectedBrokerDebtTotal(): string | null {
          const broker = this.getSelectedBroker();
          if (!broker) return null;
          return this.formatSelectedBrokerAssetAmount(broker.DebtTotal?.toString() || '0');
     }

     // XRP cannot be clawed back; the vault asset is XRP when the cover balance is held in XRP
     public isSelectedBrokerXrp(): boolean {
          const broker = this.getSelectedBroker();
          if (!broker?.VaultID) return false;
          const vault = this.vaultStoreService.existingVaults().find((v: any) => (v.index || v.id) === broker.VaultID);
          const asset: any = vault?.Asset || vault?.SendMax;
          return !!asset && (asset === 'XRP' || (asset.currency === 'XRP' && !asset.issuer));
     }

     private formatSelectedBrokerAssetAmount(value: string): string {
          const broker = this.getSelectedBroker();
          const vault = this.vaultStoreService.existingVaults().find((entry: any) => String(entry.index || entry.id) === broker?.VaultID);
          const asset: any = vault?.Asset || vault?.SendMax;
          if (asset === 'XRP' || (asset?.currency === 'XRP' && !asset?.issuer)) {
               return /^\d+$/.test(value) ? xrpl.dropsToXrp(value).toString() : value;
          }
          if (asset?.mpt_issuance_id) {
               const issuance = this.mptStoreService.existingMpts().find((entry: any) => entry.mpt_issuance_id === asset.mpt_issuance_id);
               return this.mptUtilService.formatMptAmount(value, issuance?.AssetScale ?? this.mptStoreService.assetScaleCache().get(asset.mpt_issuance_id) ?? 0);
          }
          return value;
     }

     public selectedBrokerCoverMinimum(): string | null {
          const broker = this.getSelectedBroker();
          if (!broker) return null;
          const min = broker.CoverRateMinimum;
          if (min === null || min === undefined) return null;
          return `${min / 1000}%`;
     }

     public selectedBrokerMinimumCoverRequired(): string | null {
          const broker = this.getSelectedBroker();
          if (!broker) return null;

          const debtTotal = this.selectedBrokerDebtTotal();
          const coverMin = broker.CoverRateMinimum;
          if (!debtTotal || coverMin === null || coverMin === undefined) return null;

          const debtNum = parseFloat(debtTotal);
          if (isNaN(debtNum)) return null;

          // CoverRateMinimum is in 1/10th basis points (1000 = 10%)
          // So divide by 100000 to get the actual percentage
          const result = (debtNum * coverMin) / 100000;
          return result.toString();
     }

     // Amount validation
     isAmountValid(): boolean {
          const value = this.clawbackAmount;
          if (!value) return true; // Empty is valid (means max allowed)
          return !this.amountValidatorService.isAmountInvalid();
     }

     isAmountInvalid(): boolean {
          const value = this.clawbackAmount;
          if (!value) return false;
          return this.amountValidatorService.isAmountInvalid();
     }

     public parseFloat(value: any): number {
          return parseFloat(value);
     }

     // Check if amount exceeds maximum allowed
     isAmountExceedsMaximum(): boolean {
          const amount = this.clawbackAmount;
          if (!amount) return false;

          const maxAllowed = this.selectedBrokerMaximumClawback();
          if (!maxAllowed) return false;

          const amountNum = parseFloat(amount);
          const maxNum = parseFloat(maxAllowed);

          if (isNaN(amountNum) || isNaN(maxNum)) return false;
          return amountNum > maxNum;
     }

     isAmountExceedsCoverBalance(): boolean {
          const amount = this.clawbackAmount;
          if (!amount) return false;
          const coverBalance = this.selectedBrokerCoverBalance();
          if (!coverBalance) return false;

          const amountNum = parseFloat(amount);
          const coverNum = parseFloat(coverBalance);
          if (isNaN(amountNum) || isNaN(coverNum)) return false;
          return amountNum > coverNum;
     }

     selectedBrokerMaximumClawback(): string | null {
          const coverBalance = Number(this.selectedBrokerCoverBalance() ?? '0');
          const minimumRequired = Number(this.selectedBrokerMinimumCoverRequired() ?? '0');
          if (!Number.isFinite(coverBalance) || !Number.isFinite(minimumRequired)) return null;
          return String(Math.max(0, coverBalance - minimumRequired));
     }

     // Computed validation
     canCoverClawback = computed(() => {
          const hasBrokerSelected = !!this.loanBrokerStoreService.selectedBrokerId();
          const hasAmount = !!this.clawbackAmount && this.clawbackAmount.trim().length > 0;

          if (this.isSelectedBrokerXrp()) return false;
          if (!hasBrokerSelected) return false;

          // If amount is provided, validate it
          if (hasAmount) {
               if (this.isAmountInvalid()) return false;

               const amountNum = parseFloat(this.clawbackAmount);
               if (isNaN(amountNum) || amountNum < 0) return false;

               // Check if amount exceeds maximum allowed
               if (this.isAmountExceedsMaximum()) return false;
               if (this.isAmountExceedsCoverBalance()) return false;
          }

          return true;
     });

     validationErrorMessages = computed(() => {
          const errors: string[] = [];
          if (this.brokerSearchInteracted() && this.brokerSearchQuery() && !this.isBrokerSearchValid()) errors.push('No matching Loan Broker found.');

          if (this.isSelectedBrokerXrp()) {
               errors.push('XRP cannot be clawed back. Clawback only works for issued tokens or MPTs where you are the issuer.');
          }

          const hasBrokerSelected = !!this.loanBrokerStoreService.selectedBrokerId();
          const hasAmount = !!this.clawbackAmount && this.clawbackAmount.trim().length > 0;

          if (this.isFormDirty() || this.isBrokerSelectorTouched() || this.isAmountTouched()) {
               if (!hasBrokerSelected) {
                    errors.push('Select a Loan Broker so the clawback asset can be determined.');
               }
          }

          // Amount validation
          if (this.isAmountTouched() && hasAmount) {
               if (this.isAmountInvalid()) {
                    errors.push('Invalid amount format.');
               } else {
                    const amountNum = parseFloat(this.clawbackAmount);
                    if (isNaN(amountNum) || amountNum < 0) {
                         errors.push('Amount must be greater than or equal to 0.');
                    }
                    if (this.isAmountExceedsMaximum()) {
                         const maxAllowed = this.selectedBrokerMaximumClawback();
                         errors.push(`Amount cannot exceed the maximum clawback of ${maxAllowed}.`);
                    }
                    if (this.isAmountExceedsCoverBalance()) {
                         errors.push(`Amount exceeds the available first-loss capital balance of ${this.selectedBrokerCoverBalance()}.`);
                    }
               }
          }

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     // Toggle helper methods
     toggleBrokerSelectorHelper() {
          this.showBrokerSelectorHelper.set(!this.showBrokerSelectorHelper());
     }

     toggleAmountHelper() {
          this.showClawbackAmountHelper.set(!this.showClawbackAmountHelper());
     }

     // Reset validation state
     resetValidationState() {
          this.isBrokerSelectorTouched.set(false);
          this.isAmountTouched.set(false);
          this.isFormDirty.set(false);
     }
}

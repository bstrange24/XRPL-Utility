import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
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
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { DomainIdValidatorService } from '../../../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';
import { FieldHelpComponent } from '../../../shared/field-help/field-help.component';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';

@Component({
     selector: 'app-lending-broker-modify',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, FieldHelpComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent, InputIconsComponent],
     templateUrl: './lending-broker-modify.component.html',
     styleUrl: './lending-broker-modify.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LendingBrokerModifyComponent {
     public readonly loanBrokerStoreService = inject(LoanBrokerStoreService);
     public readonly loanBrokerUtilService = inject(LoanBrokerUtilService);
     public readonly loanBrokerViewModelService = inject(LoanBrokerViewModelService);
     public readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     public readonly domainIdValidatorService = inject(DomainIdValidatorService);
     public readonly walletsUtilService = inject(WalletsUtilService);
     public readonly vaultStoreService = inject(VaultStoreService);

     // Helper Items
     readonly brokerSelectorHelperItems = AppConstants.LOAN_BROKER_SELECTOR_HELPER_ITEMS || [];
     readonly dataHelperItems = AppConstants.LOAN_BROKER_DATA_HELPER_ITEMS || [];

     // === TOUCHED/DIRTY STATE TRACKING ===
     private isBrokerSelectorTouched = signal(false);
     private isDataTouched = signal(false);
     private isFeeTouched = signal(false);
     private isDebtTouched = signal(false);
     private isCoverRateTouched = signal(false);
     private isFormDirty = signal(false);
     private originalData = signal('');
     private originalManagementFeeRate = signal<number | null>(null);
     private originalDebtMaximum = signal('');
     private originalCoverRateMinimum = signal<number | null>(null);
     private originalCoverRateLiquidation = signal<number | null>(null);
     private brokerSearchQuery = signal('');
     private brokerSearchInteracted = signal(false);
     private isBrokerSearchValid = signal(true);
     handleBrokerSearchQueryChange(query: string) {
          const t = query?.trim() ?? '';
          this.brokerSearchQuery.set(t);
          this.brokerSearchInteracted.set(t.length > 0);
     }
     onBrokerSearchValidationChange(isValid: boolean) {
          this.isBrokerSearchValid.set(isValid);
     }

     // Outputs
     readonly canModifyBrokerChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();

     // UI Signals
     showBrokerSelectorHelper = signal(false);
     showDataHelper = signal(false);
     showDomainIdHelper = signal(false);

     readonly domainIdHelperItems = AppConstants.DOMAIN_ID_HELPER_ITEMS;
     permissionedDomainItems = input<SelectItem[]>([]);
     selectedPermissionedDomainItem = computed(() => {
          const domainId = this.permissionedDomainStoreService.domainId();
          return this.permissionedDomainItems().find(item => item.id === domainId) ?? null;
     });

     constructor() {
          effect(() => {
               this.canModifyBrokerChange.emit(this.canModifyBroker());
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });
     }

     // Form field accessors
     get data() {
          return this.loanBrokerStoreService.data();
     }

     set data(value: string) {
          this.isDataTouched.set(true);
          this.isFormDirty.set(true);
          this.loanBrokerStoreService.setField('data', value);
     }

     get managementFeeRate() {
          return this.loanBrokerStoreService.managementFeeRate();
     }

     set managementFeeRate(value: number | null) {
          this.isFeeTouched.set(true);
          this.isFormDirty.set(true);
          this.loanBrokerStoreService.setField('managementFeeRate', value);
     }

     get debtMaximum() {
          return this.loanBrokerStoreService.debtMaximum();
     }

     set debtMaximum(value: string) {
          this.isDebtTouched.set(true);
          this.isFormDirty.set(true);
          this.loanBrokerStoreService.setField('debtMaximum', value);
     }

     get coverRateMinimum() {
          return this.loanBrokerStoreService.coverRateMinimum();
     }

     set coverRateMinimum(value: number | null) {
          this.isCoverRateTouched.set(true);
          this.isFormDirty.set(true);
          this.loanBrokerStoreService.setField('coverRateMinimum', value);
     }

     get coverRateLiquidation() {
          return this.loanBrokerStoreService.coverRateLiquidation();
     }

     set coverRateLiquidation(value: number | null) {
          this.isCoverRateTouched.set(true);
          this.isFormDirty.set(true);
          this.loanBrokerStoreService.setField('coverRateLiquidation', value);
     }

     get domainId() {
          return this.permissionedDomainStoreService.domainId();
     }

     set domainId(value: string) {
          this.permissionedDomainStoreService.setField('domainId', value);
     }

     // Broker Selection
     public brokerItems() {
          const address = this.loanBrokerViewModelService.currentWalletData()?.address || '';
          const brokers = this.loanBrokerStoreService.existingBrokers();
          const activeTab = this.loanBrokerViewModelService.activeTab();
          return this.loanBrokerUtilService.brokerItems(brokers, activeTab, address);
     }
     // public brokerItems() {
     //      const address = this.loanBrokerViewModelService.currentWalletData()?.address || '';
     //      const brokers = this.loanBrokerStoreService.existingBrokers();
     //      return this.loanBrokerUtilService.brokerItems(brokers);
     // }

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
               this.loanBrokerStoreService.setField('data', '');
               this.loanBrokerStoreService.setField('managementFeeRate', null);
               this.loanBrokerStoreService.setField('debtMaximum', '');
               this.loanBrokerStoreService.setField('coverRateMinimum', null);
               this.loanBrokerStoreService.setField('coverRateLiquidation', null);
               this.originalData.set('');
               this.originalManagementFeeRate.set(null);
               this.originalDebtMaximum.set('');
               this.originalCoverRateMinimum.set(null);
               this.originalCoverRateLiquidation.set(null);
               return;
          }

          const brokers = this.loanBrokerStoreService.existingBrokers();
          const broker = this.loanBrokerUtilService.getBrokerById(brokers, item.id);

          if (broker) {
               this.loanBrokerStoreService.setField('selectedBrokerId', item.id);

               // Pre-populate fields
               if (broker.VaultID !== undefined && broker.VaultID !== null) {
                    this.loanBrokerStoreService.setField('vaultId', broker.VaultID);
               }

               const data = broker.Data ?? '';
               const managementFeeRate = broker.ManagementFeeRate ?? null;
               const debtMaximum = broker.DebtMaximum ?? '';
               const coverRateMinimum = broker.CoverRateMinimum ?? null;
               const coverRateLiquidation = broker.CoverRateLiquidation ?? null;

               this.loanBrokerStoreService.setField('data', data);
               this.loanBrokerStoreService.setField('managementFeeRate', managementFeeRate);
               this.loanBrokerStoreService.setField('debtMaximum', debtMaximum);
               this.loanBrokerStoreService.setField('coverRateMinimum', coverRateMinimum);
               this.loanBrokerStoreService.setField('coverRateLiquidation', coverRateLiquidation);

               this.originalData.set(data);
               this.originalManagementFeeRate.set(managementFeeRate);
               this.originalDebtMaximum.set(debtMaximum);
               this.originalCoverRateMinimum.set(coverRateMinimum);
               this.originalCoverRateLiquidation.set(coverRateLiquidation);
               this.isFormDirty.set(false);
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

     public selectedBrokerManagementFee(): number | null {
          const broker = this.getSelectedBroker();
          return broker?.ManagementFeeRate ?? null;
     }

     public selectedBrokerDebtMaximum(): string {
          const broker = this.getSelectedBroker();
          return broker?.DebtMaximum || '';
     }

     public selectedBrokerCoverRateMinimum(): number | null {
          const broker = this.getSelectedBroker();
          return broker?.CoverRateMinimum ?? null;
     }

     public selectedBrokerCoverRateLiquidation(): number | null {
          const broker = this.getSelectedBroker();
          return broker?.CoverRateLiquidation ?? null;
     }

     // Validation methods
     isDataValid(): boolean {
          const value = this.data;
          if (!value) return true;
          return this.loanBrokerUtilService.validateData(value);
     }

     isDataInvalid(): boolean {
          const value = this.data;
          if (!value) return false;
          return !this.isDataValid();
     }

     getDataByteLength(): number {
          try {
               return new TextEncoder().encode(this.data || '').length;
          } catch {
               return (this.data || '').length;
          }
     }

     isManagementFeeValid(): boolean {
          const value = this.managementFeeRate;
          if (value === null || value === undefined) return true;
          return this.loanBrokerUtilService.validateManagementFeeRate(value);
     }

     isDebtMaximumValid(): boolean {
          const value = this.debtMaximum;
          if (!value) return true;
          if (!this.loanBrokerUtilService.validateDebtMaximum(value)) return false;
          const broker = this.getSelectedBroker();
          const vault = this.vaultStoreService.existingVaults().find(entry => String(entry.index || entry.id) === broker?.VaultID);
          const asset: any = vault?.Asset || vault?.SendMax;
          return !(asset?.currency === 'XRP' || asset?.mpt_issuance_id) || /^\d+$/.test(value.trim());
     }

     isDebtMaximumInvalid(): boolean {
          const value = this.debtMaximum;
          if (!value) return false;
          return !this.isDebtMaximumValid();
     }

     isCoverRateValid(): boolean {
          const min = this.coverRateMinimum;
          const liquid = this.coverRateLiquidation;
          return this.loanBrokerUtilService.validateCoverRate(min) && this.loanBrokerUtilService.validateCoverRate(liquid) && this.loanBrokerUtilService.validateCoverRatePair(min, liquid);
     }

     isCoverRatePairInvalid(): boolean {
          const min = this.coverRateMinimum;
          const liquid = this.coverRateLiquidation;
          if (min === null && liquid === null) return false;
          return !this.isCoverRateValid();
     }

     isDomainIdValid(): boolean {
          const value = this.permissionedDomainStoreService.domainId();
          if (!value) return true;
          return this.domainIdValidatorService.isDomainIdValid();
     }

     isDomainIdInvalid(): boolean {
          const value = this.permissionedDomainStoreService.domainId();
          if (!value) return false;
          return this.domainIdValidatorService.hasInvalidDomainId();
     }

     public selectedBrokerManagementFeeDisplay = computed(() => {
          const fee = this.selectedBrokerManagementFee();
          if (fee === null || fee === undefined) return null;
          return fee / 1000;
     });

     public selectedBrokerCoverRateMinimumDisplay = computed(() => {
          const rate = this.selectedBrokerCoverRateMinimum();
          if (rate === null || rate === undefined) return null;
          return rate / 1000;
     });

     public selectedBrokerCoverRateLiquidationDisplay = computed(() => {
          const rate = this.selectedBrokerCoverRateLiquidation();
          if (rate === null || rate === undefined) return null;
          return rate / 1000;
     });

     // Check if any field has been modified
     hasChanges(): boolean {
          return (
               (this.data ?? '') !== this.originalData() ||
               this.managementFeeRate !== this.originalManagementFeeRate() ||
               (this.debtMaximum ?? '') !== this.originalDebtMaximum() ||
               this.coverRateMinimum !== this.originalCoverRateMinimum() ||
               this.coverRateLiquidation !== this.originalCoverRateLiquidation()
          );
     }

     // Computed validation
     canModifyBroker = computed(() => {
          const hasBrokerSelected = !!this.loanBrokerStoreService.selectedBrokerId();
          if (!hasBrokerSelected) return false;

          // At least one field must be modified
          if (!this.hasChanges()) return false;
          if (this.originalData() && !this.data?.trim()) return false;
          if (this.originalManagementFeeRate() !== null && this.managementFeeRate === null) return false;
          if (this.originalDebtMaximum() && !this.debtMaximum?.trim()) return false;
          if ((this.originalCoverRateMinimum() !== null || this.originalCoverRateLiquidation() !== null) && (this.coverRateMinimum === null || this.coverRateLiquidation === null)) return false;

          // Data validation
          if (this.data && !this.isDataValid()) return false;

          // Management Fee validation
          if (!this.isManagementFeeValid()) return false;

          // Debt Maximum validation
          if (!this.isDebtMaximumValid()) return false;

          // Cover Rate pair validation
          if (!this.isCoverRateValid()) return false;

          return true;
     });

     validationErrorMessages = computed(() => {
          const errors: string[] = [];
          if (this.brokerSearchInteracted() && this.brokerSearchQuery() && !this.isBrokerSearchValid()) errors.push('No matching Loan Broker found.');

          // Broker selection
          if (!this.loanBrokerStoreService.selectedBrokerId()) {
               errors.push('Please select a Loan Broker to modify.');
          } else if (!this.hasChanges()) {
               errors.push('At least one field must be modified.');
          }

          if (this.hasChanges() && this.loanBrokerStoreService.selectedBrokerId()) {
               // At least one modification
               if (!this.hasChanges()) {
                    errors.push('At least one field must be modified.');
               }
               if (this.originalData() && !this.data?.trim()) {
                    errors.push('Loan Broker data cannot be cleared; enter replacement text or restore the original value.');
               }
               if (this.originalManagementFeeRate() !== null && this.managementFeeRate === null) {
                    errors.push('Management Fee Rate cannot be cleared; enter 0 or restore the original value.');
               }
               if (this.originalDebtMaximum() && !this.debtMaximum?.trim()) {
                    errors.push('Debt Maximum cannot be cleared; enter 0 or restore the original value.');
               }
               if ((this.originalCoverRateMinimum() !== null || this.originalCoverRateLiquidation() !== null) && (this.coverRateMinimum === null || this.coverRateLiquidation === null)) {
                    errors.push('Cover rates cannot be cleared; enter 0 for both or restore the original values.');
               }

               // Data validation
               if (this.isDataTouched() && this.data && !this.isDataValid()) {
                    errors.push('Data exceeds 256 bytes limit.');
               }

               // Management Fee
               if (this.isFeeTouched() && !this.isManagementFeeValid()) {
                    errors.push('Management Fee Rate must be between 0 and 10000.');
               }

               // Debt Maximum
               if (this.isDebtTouched() && !this.isDebtMaximumValid()) {
                    errors.push('Debt Maximum must be a non-negative base-unit value (whole units for XRP or MPT).');
               }

               // Cover Rates
               if (this.isCoverRateTouched() && !this.isCoverRateValid()) {
                    errors.push('Cover rates must be whole numbers from 0 to 100000, and Minimum/Liquidation must both be zero or both be non-zero.');
               }
          }

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     // Toggle helper methods
     toggleBrokerSelectorHelper() {
          this.showBrokerSelectorHelper.set(!this.showBrokerSelectorHelper());
     }

     toggleDataHelper() {
          this.showDataHelper.set(!this.showDataHelper());
     }

     toggleDomainIdHelper() {
          this.showDomainIdHelper.set(!this.showDomainIdHelper());
     }

     // Reset validation state
     resetValidationState() {
          this.isBrokerSelectorTouched.set(false);
          this.isDataTouched.set(false);
          this.isFeeTouched.set(false);
          this.isDebtTouched.set(false);
          this.isCoverRateTouched.set(false);
          this.isFormDirty.set(false);
          this.originalData.set('');
          this.originalManagementFeeRate.set(null);
          this.originalDebtMaximum.set('');
          this.originalCoverRateMinimum.set(null);
          this.originalCoverRateLiquidation.set(null);
     }

     onPermissionedDomainSelected(item: SelectItem | null): void {
          this.permissionedDomainStoreService.setField('domainId', item?.id ?? '');
     }
}

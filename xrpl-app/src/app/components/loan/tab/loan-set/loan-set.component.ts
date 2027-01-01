import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, output, signal, ViewChild } from '@angular/core';
import { AppConstants } from '../../../../core/app.constants';
import { LoanUtilService } from '../../../../services/loan/loan-util/loan-util.service';
import { LoanViewModelService } from '../../../../services/loan/loan-view-model/loan-view-model.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { LOAN_FLAGS_CONFIG } from '../../constants/loan.constants';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import * as xrpl from 'xrpl';
import { LucideAngularModule } from 'lucide-angular';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { LoanStoreService } from '../../../../services/loan/loan-store/loan-store.service';
import { LoanBrokerStoreService } from '../../../../services/loan-broker/loan-broker-store/loan-broker-store.service';
import { StorageService } from '../../../../services/shared/local-storage/storage.service';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';
import { XrplCacheService } from '../../../../services/xrpl-cache/xrpl-cache.service';
import { XrplDateService } from '../../../../core/xrpl-date.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { FieldHelpComponent } from '../../../shared/field-help/field-help.component';

@Component({
     selector: 'app-loan-set',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, FieldHelpComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent, InputIconsComponent],
     templateUrl: './loan-set.component.html',
     styleUrl: './loan-set.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoanSetComponent {
     @ViewChild('counterpartyDropdown') counterpartyDropdown?: SelectSearchDropdownComponent;

     public readonly loanStoreService = inject(LoanStoreService);
     public readonly loanUtilService = inject(LoanUtilService);
     public readonly loanViewModelService = inject(LoanViewModelService);
     public readonly utilsService = inject(UtilsService);
     public readonly amountValidatorService = inject(AmountValidatorService);
     public readonly loanBrokerStoreService = inject(LoanBrokerStoreService);
     public readonly storageService = inject(StorageService);
     public readonly vaultStoreService = inject(VaultStoreService);
     private readonly txEnvironmentService = inject(TxEnvironmentService);
     private readonly xrplCacheService = inject(XrplCacheService);
     private readonly xrplDateService = inject(XrplDateService);
     private readonly walletManagerService = inject(WalletManagerService);

     private readonly rippleEpochOffset = 946684800;
     private readonly nowTick = signal(Date.now());
     private readonly nowTimer = setInterval(() => this.nowTick.set(Date.now()), 1000);
     private readonly destroyRef = inject(DestroyRef);
     private readonly clearNowTimer = this.destroyRef.onDestroy(() => clearInterval(this.nowTimer));
     private brokerLookupVersion = 0;
     readonly isSigningCounterparty = signal(false);
     readonly counterpartySigningError = signal('');

     readonly loanFlagsConfig = LOAN_FLAGS_CONFIG;

     // Helper Items
     readonly brokerIdHelperItems = AppConstants.LOAN_BROKER_ID_HELPER_ITEMS || [];
     readonly principalHelperItems = AppConstants.LOAN_PRINCIPAL_HELPER_ITEMS || [];
     readonly counterpartyHelperItems = AppConstants.LOAN_COUNTERPARTY_HELPER_ITEMS || [];
     readonly dataHelperItems = AppConstants.LOAN_DATA_HELPER_ITEMS || [];

     // === TOUCHED/DIRTY STATE TRACKING ===
     private isBrokerIdTouched = signal(false);
     private isPrincipalTouched = signal(false);
     private isCounterpartyTouched = signal(false);
     private isDataTouched = signal(false);
     private isFormDirty = signal(false);
     private isCounterpartyValid = signal(false);
     private brokerSearchQuery = signal('');
     private brokerSearchInteracted = signal(false);
     private isBrokerSearchValid = signal(true);
     private counterpartySearchQuery = signal('');
     private counterpartySearchInteracted = signal(false);
     private lastCounterpartyAddress = '';
     counterpartySeedInput = signal('');
     private counterpartyCleared = false;
     private readonly optionsHasError = signal(false);
     private readonly optionsErrorMsg = signal('');
     private readonly optionsErrors = signal<string[]>([]);

     // Inputs from parent
     readonly wantsOptions = input<boolean>(true);
     canSubmit = input<boolean>(false);
     tab = input<string>();
     selectedDestinationAddress = input<string>();
     readonly currentAddress = input<string>('');
     readonly destinationSearchQuery = input<string>('');
     lastIntendedDestination = input<string>('');

     // Outputs
     readonly canCreateLoanChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();
     readonly searchQueryChange = output<string>();
     destinationChange = output<any>();
     optionsToggled = output<boolean>();
     toggleOptions = output<boolean>();
     readonly counterpartyChange = output<any>();
     readonly clearFields = output<void>();

     // UI Signals
     showBrokerIdHelper = signal(false);
     showPrincipalHelper = signal(false);
     showCounterpartyHelper = signal(false);
     showDataHelper = signal(false);

     permissionedDomainItems = input<SelectItem[]>([]);
     selectedPermissionedDomainItem = computed(() => {
          const domainId = this.vaultStoreService.domainId();
          return this.permissionedDomainItems().find(item => item.id === domainId) ?? null;
     });

     constructor() {
          effect(() => {
               this.canCreateLoanChange.emit(this.canCreateLoan());
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });

          effect(() => {
               const item = this.loanViewModelService.selectedDestinationItem();
               if (!item) return;
               if (this.counterpartyCleared) return;

               let addr = item?.id || '';
               if (!xrpl.isValidAddress(addr)) {
                    const candidateText = `${item?.display || ''} ${item?.secondary || ''} ${item?.id || ''}`;
                    const addressMatch = candidateText.match(/\br[a-zA-Z0-HJ-NP-Z0-9]{20,}\b/);
                    addr = addressMatch?.[0] || '';
               }
               if (!addr || !xrpl.isValidAddress(addr)) return;

               setTimeout(() => {
                    const seed = '';
                    this.loanStoreService.setField('counterparty', addr);
                    this.counterpartySeedInput.set(seed);
                    this.loanStoreService.setField('counterpartySeed', '');
                    this.lastCounterpartyAddress = addr;
                    this.isCounterpartyValid.set(true);
               }, 0);
          });
     }

     // Form field accessors
     get loanBrokerId() {
          return this.loanStoreService.loanBrokerId();
     }

     set loanBrokerId(value: string) {
          this.isBrokerIdTouched.set(true);
          this.isFormDirty.set(true);
          this.loanStoreService.setField('loanBrokerId', value);
          void this.loadSelectedBrokerFromLedger(value);
     }

     manualBrokerEntry = signal(false);

     onManualLoanBrokerIdChange(value: string) {
          this.manualBrokerEntry.set(value.trim().length > 0);
          this.brokerSearchQuery.set(value.trim());
          this.brokerSearchInteracted.set(value.trim().length > 0);
          this.loanBrokerId = value;
     }

     get counterpartySeed() {
          return this.loanStoreService.counterpartySeed();
     }

     set counterpartySeed(value: string) {
          this.counterpartySeedInput.set(value);
          this.loanStoreService.setField('counterpartySeed', '');
          if (!value?.trim()) {
               this.clearCounterpartyPair();
          }
     }

     clearCounterpartyPair() {
          this.counterpartyCleared = true;
          this.counterpartySeedInput.set('');
          this.loanStoreService.setField('counterpartySeed', '');
          this.loanStoreService.setField('counterparty', '');
          this.loanViewModelService.destinationSearchQuery.set('');
          this.loanViewModelService.selectedDestinationAddress.set('');
          this.counterpartySearchQuery.set('');
          this.counterpartySearchInteracted.set(false);
          this.lastCounterpartyAddress = '';
          this.isCounterpartyValid.set(false);

          setTimeout(() => {
               this.counterpartyCleared = true;
               this.counterpartySeedInput.set('');
               this.loanStoreService.setField('counterpartySeed', '');
               this.loanStoreService.setField('counterparty', '');
               this.loanViewModelService.destinationSearchQuery.set('');
               this.loanViewModelService.selectedDestinationAddress.set('');
               this.counterpartySearchQuery.set('');
               this.counterpartySearchInteracted.set(false);
               this.lastCounterpartyAddress = '';
               this.isCounterpartyValid.set(false);
               this.counterpartyDropdown?.clearInput(new Event('click'));
          }, 0);
     }

     // Borrower signing secrets must never be read from wallet storage or copied into loan state.
     private resolveStoredCounterpartySeed(_address: string): string { return ''; }
     private scheduleCounterpartySeedResolution(_address: string): void { /* External cosigning only. */ }

     get principalRequested() {
          return this.loanStoreService.principalRequested();
     }

     set principalRequested(value: string) {
          this.isPrincipalTouched.set(true);
          this.isFormDirty.set(true);
          this.loanStoreService.setField('principalRequested', value);
     }

     get data() {
          return this.loanStoreService.data();
     }

     set data(value: string) {
          this.isDataTouched.set(true);
          this.isFormDirty.set(true);
          this.loanStoreService.setField('data', value);
     }

     get loanOriginationFee() {
          return this.loanStoreService.loanOriginationFee();
     }

     set loanOriginationFee(value: string) {
          this.isFormDirty.set(true);
          this.loanStoreService.setField('loanOriginationFee', value);
     }

     get loanServiceFee() {
          return this.loanStoreService.loanServiceFee();
     }

     set loanServiceFee(value: string) {
          this.isFormDirty.set(true);
          this.loanStoreService.setField('loanServiceFee', value);
     }

     get latePaymentFee() {
          return this.loanStoreService.latePaymentFee();
     }

     set latePaymentFee(value: string) {
          this.isFormDirty.set(true);
          this.loanStoreService.setField('latePaymentFee', value);
     }

     get closePaymentFee() {
          return this.loanStoreService.closePaymentFee();
     }

     set closePaymentFee(value: string) {
          this.isFormDirty.set(true);
          this.loanStoreService.setField('closePaymentFee', value);
     }

     get overpaymentFee() {
          return this.loanStoreService.overpaymentFee();
     }

     set overpaymentFee(value: number | null) {
          this.isFormDirty.set(true);
          this.loanStoreService.setField('overpaymentFee', value);
     }

     get interestRate() {
          return this.loanStoreService.interestRate();
     }

     set interestRate(value: number | null) {
          this.isFormDirty.set(true);
          this.loanStoreService.setField('interestRate', value);
     }

     get lateInterestRate() {
          return this.loanStoreService.lateInterestRate();
     }

     set lateInterestRate(value: number | null) {
          this.isFormDirty.set(true);
          this.loanStoreService.setField('lateInterestRate', value);
     }

     get closeInterestRate() {
          return this.loanStoreService.closeInterestRate();
     }

     set closeInterestRate(value: number | null) {
          this.isFormDirty.set(true);
          this.loanStoreService.setField('closeInterestRate', value);
     }

     get overpaymentInterestRate() {
          return this.loanStoreService.overpaymentInterestRate();
     }

     set overpaymentInterestRate(value: number | null) {
          this.isFormDirty.set(true);
          this.loanStoreService.setField('overpaymentInterestRate', value);
     }

     get paymentTotal() {
          return this.loanStoreService.paymentTotal();
     }

     set paymentTotal(value: number | null) {
          this.isFormDirty.set(true);
          this.loanStoreService.setField('paymentTotal', value);
     }

     get paymentInterval() {
          return this.loanStoreService.paymentInterval();
     }

     set paymentInterval(value: number | null) {
          this.isFormDirty.set(true);
          this.loanStoreService.setField('paymentInterval', value);
     }

     get gracePeriod() {
          return this.loanStoreService.gracePeriod();
     }

     set gracePeriod(value: number | null) {
          this.isFormDirty.set(true);
          this.loanStoreService.setField('gracePeriod', value);
     }

     // Validation methods
     isBrokerIdValid(): boolean {
          const value = this.loanBrokerId;
          if (!value) return false;
          return this.loanUtilService.validateLoanBrokerId(value);
     }

     isBrokerIdInvalid(): boolean {
          const value = this.loanBrokerId;
          if (!value) return false;
          return !this.isBrokerIdValid();
     }

     isCounterPartySeedValid(): boolean {
          const value = this.counterpartySeed;
          if (!value) return false;
          return xrpl.isValidSecret(value);
     }

     isCounterPartySeedInvalid(): boolean {
          const value = this.counterpartySeed;
          if (!value) return false;
          return !xrpl.isValidSecret(value);
     }

     isPrincipalValid(): boolean {
          const value = this.principalRequested;
          if (!value) return false;
          return !this.amountValidatorService.isAmountInvalid();
     }

     isPrincipalInvalid(): boolean {
          const value = this.principalRequested;
          if (!value) return false;
          return this.amountValidatorService.isAmountInvalid();
     }

     isDataValid(): boolean {
          const value = this.data;
          if (!value) return true;
          return this.loanUtilService.validateData(value);
     }

     isDataInvalid(): boolean {
          const value = this.data;
          if (!value) return false;
          return !this.isDataValid();
     }

     isPaymentIntervalInvalid(): boolean {
          const value = this.paymentInterval;
          if (value === null || value === undefined) return false;
          return !this.loanUtilService.validatePaymentInterval(value);
     }

     isGracePeriodInvalid(): boolean {
          const value = this.gracePeriod;
          if (value === null || value === undefined) return false;
          return !this.loanUtilService.validateGracePeriod(value, this.paymentInterval);
     }

     isPaymentTotalInvalid(): boolean {
          const value = this.paymentTotal;
          if (value === null || value === undefined) return false;
          return !Number.isInteger(value) || value < 1;
     }

     areNumericLoanTermsValid(): boolean {
          if (this.isPaymentIntervalInvalid() || this.isGracePeriodInvalid() || this.isPaymentTotalInvalid()) return false;
          if (!this.loanUtilService.validateInterestRate(this.interestRate)) return false;
          if (!this.loanUtilService.validateLateInterestRate(this.lateInterestRate)) return false;
          if (!this.loanUtilService.validateCloseInterestRate(this.closeInterestRate)) return false;
          if (!this.loanUtilService.validateOverpaymentInterestRate(this.overpaymentInterestRate)) return false;
          if (!this.loanUtilService.validateOverpaymentFee(this.overpaymentFee)) return false;
          const overpaymentFee = this.overpaymentFee ?? 0;
          const overpaymentInterestRate = this.overpaymentInterestRate ?? 0;
          if (overpaymentFee + overpaymentInterestRate >= 100000) return false;
          return true;
     }

     get principalRequestedXrp(): string {
          const principal = this.loanStoreService.principalRequested();
          if (!principal) return '0';
          const brokerId = this.loanStoreService.loanBrokerId();
          const broker = this.loanBrokerStoreService.existingBrokers().find((item: any) => [item.id, item.index, item.LoanBrokerID].some(id => id && String(id) === String(brokerId)));
          const vault = broker?.VaultID ? this.vaultStoreService.existingVaults().find((item: any) => [item.index, item.id].some(id => id && String(id) === String(broker.VaultID))) : null;
          const asset = vault?.Asset || vault?.SendMax;

          if (asset?.mpt_issuance_id) {
               const scale = this.loanStoreService.assetScale();
               if (scale !== null) {
                    try {
                         const baseUnits = BigInt(principal);
                         const divisor = 10n ** BigInt(scale);
                         const whole = baseUnits / divisor;
                         const fraction = (baseUnits % divisor).toString().padStart(scale, '0').replace(/0+$/, '');
                         return fraction ? `${whole}.${fraction}` : whole.toString();
                    } catch {}
               }
               return principal;
          }

          if (asset?.currency && asset.currency !== 'XRP') return principal;

          try {
               return xrpl.dropsToXrp(principal).toString();
          } catch {
               return principal.toString();
          }
     }

     set principalRequestedXrp(value: string) {
          const brokerId = this.loanStoreService.loanBrokerId();
          const broker = this.loanBrokerStoreService.existingBrokers().find((item: any) => [item.id, item.index, item.LoanBrokerID].some(id => id && String(id) === String(brokerId)));
          const vault = broker?.VaultID ? this.vaultStoreService.existingVaults().find((item: any) => [item.index, item.id].some(id => id && String(id) === String(broker.VaultID))) : null;
          const asset = vault?.Asset || vault?.SendMax;

          if (asset?.mpt_issuance_id) {
               const scale = this.loanStoreService.assetScale();
               if (scale !== null) {
                    try {
                         const [whole = '0', decimal = ''] = value.trim().split('.');
                         if (decimal.length > scale) throw new Error('Too many decimal places');
                         const baseUnits = (BigInt(whole) * 10n ** BigInt(scale) + BigInt(decimal.padEnd(scale, '0') || '0')).toString();
                         this.loanStoreService.setField('principalRequested', baseUnits);
                         return;
                    } catch {}
               }
               this.loanStoreService.setField('principalRequested', value);
               return;
          }

          if (asset?.currency && asset.currency !== 'XRP') {
               this.loanStoreService.setField('principalRequested', value);
               return;
          }

          try {
               const drops = xrpl.xrpToDrops(value);
               this.loanStoreService.setField('principalRequested', drops);
          } catch {
               this.loanStoreService.setField('principalRequested', value);
          }
     }

     // Counterparty methods
     public destinationItems() {
          return this.loanViewModelService.destinationItems();
     }

     public selectedDestinationItem() {
          const selected = this.loanViewModelService.selectedDestinationItem();

          // If the view model doesn't have a selection but the store does, return a matching item
          if (!selected && this.loanStoreService.counterparty()) {
               const items = this.destinationItems();
               const found = items.find(item => item.id === this.loanStoreService.counterparty());
               if (found) {
                    return found;
               }
          }

          return selected;
     }

     public onSearchQueryChange(query: string) {
          const trimmed = query?.trim() ?? '';
          if (trimmed) this.counterpartyCleared = false;
          this.counterpartySearchQuery.set(trimmed);
          this.counterpartySearchInteracted.set(trimmed.length > 0);
          if (trimmed && xrpl.isValidAddress(trimmed)) {
               this.loanStoreService.setField('counterparty', trimmed);
               this.isCounterpartyValid.set(true);
               if (this.lastCounterpartyAddress !== trimmed) {
                    this.lastCounterpartyAddress = trimmed;
                    this.scheduleCounterpartySeedResolution(trimmed);
               }
          } else if (!trimmed) {
               this.loanStoreService.setField('counterparty', '');
               this.loanStoreService.setField('counterpartySeed', '');
               this.counterpartySeedInput.set('');
               this.counterpartySeedInput.set('');
               this.isCounterpartyValid.set(false);
               this.lastCounterpartyAddress = '';
          } else {
               this.loanStoreService.setField('counterparty', trimmed);
               this.isCounterpartyValid.set(false);
          }
          this.loanViewModelService.destinationSearchQuery.set(query);
          this.searchQueryChange.emit(query);
     }

     public onCounterpartyChange(item: SelectItem | null) {
          this.isCounterpartyTouched.set(true);
          this.isFormDirty.set(true);
          this.counterpartyCleared = false;

          if (!item) {
               this.loanStoreService.setField('counterparty', '');
               this.loanStoreService.setField('counterpartySeed', '');
               this.counterpartySeedInput.set('');
               this.loanViewModelService.selectedDestinationAddress.set('');
               this.loanViewModelService.destinationSearchQuery.set('');
               this.counterpartySearchQuery.set('');
               this.counterpartySearchInteracted.set(false);
               this.lastCounterpartyAddress = '';
               this.isCounterpartyValid.set(false);
               this.counterpartyChange.emit(null);
               return;
          }

          let addr = item?.id || '';
          if (!xrpl.isValidAddress(addr)) {
               const candidateText = `${item?.display || ''} ${item?.secondary || ''} ${item?.id || ''}`;
               const addressMatch = candidateText.match(/\br[a-zA-Z0-HJ-NP-Z0-9]{20,}\b/);
               addr = addressMatch?.[0] || '';
          }

          const seed = this.resolveStoredCounterpartySeed(addr);
          this.loanStoreService.setField('counterparty', addr);
          this.counterpartySeedInput.set(seed);
          this.loanStoreService.setField('counterpartySeed', '');
          this.lastCounterpartyAddress = addr;
          this.loanViewModelService.selectedDestinationAddress.set(addr);
          this.isCounterpartyValid.set(xrpl.isValidAddress(addr));
          this.counterpartyChange.emit(item);
     }

     // }

     public onDestinationValidationChange(isValid: boolean) {
          this.isCounterpartyValid.set(isValid);
     }

     handleBrokerSearchQueryChange(query: string) {
          const trimmed = query?.trim() ?? '';
          this.brokerSearchQuery.set(trimmed);
          this.brokerSearchInteracted.set(trimmed.length > 0);
     }

     onBrokerSearchValidationChange(isValid: boolean) {
          this.isBrokerSearchValid.set(isValid);
     }

     handleCounterpartySearchQueryChange(query: string) {
          this.onSearchQueryChange(query);
     }

     public brokerItems() {
          const brokers = this.loanBrokerStoreService.existingBrokers() || [];
          return brokers.map(broker => {
               const brokerId = broker.id || broker.index || '';
               const vaultId = broker.VaultID || '';
               const shortVaultId = vaultId.length > 16 ? `${vaultId.slice(0, 8)}...${vaultId.slice(-8)}` : vaultId;
               const owner = broker.Owner || broker.Account || '';
               const shortOwner = owner.length > 12 ? `${owner.slice(0, 6)}...${owner.slice(-6)}` : owner;
               const badgeTone: 'blue' = 'blue';
               const vault = this.vaultStoreService.existingVaults().find(v => (v.id || v.index) === vaultId);
               const subscription = vault?.SubscriptionDate ?? vault?.subscriptionDate;
               const redemption = vault?.RedemptionDate ?? vault?.redemptionDate;
               const detailFields: Array<{ label: string; value: string; expired?: boolean }> = [
                    { label: 'Broker ID', value: brokerId },
                    { label: 'Vault ID', value: vaultId },
               ];
               if (subscription !== undefined && subscription !== null) {
                    const subscriptionNumber = Number(subscription);
                    detailFields.push({
                         label: 'Subscription Date',
                         value: `${this.displayRippleTime(subscriptionNumber)} — ${this.countdownTo(subscriptionNumber)}`,
                         expired: this.isRippleDateExpired(subscriptionNumber),
                    });
               }
               if (redemption !== undefined && redemption !== null) {
                    const redemptionNumber = Number(redemption);
                    detailFields.push({
                         label: 'Redemption Date',
                         value: `${this.displayRippleTime(redemptionNumber)} — ${this.countdownTo(redemptionNumber)}`,
                         expired: this.isRippleDateExpired(redemptionNumber),
                    });
               }

               return {
                    id: brokerId,
                    label: `Broker ${brokerId.slice(0, 8)}...`,
                    secondaryLabel: `Vault: ${shortVaultId} | Owner: ${shortOwner}`,
                    display: `${brokerId.slice(0, 8)}... (Vault: ${shortVaultId})`,
                    secondary: `Broker ID: ${brokerId} • Vault: ${vaultId} • Owner: ${owner}`,
                    title: 'Loan Broker',
                    icon: 'layers',
                    badge: 'Loan Broker',
                    badgeTone,
                    vaultId: vaultId,
                    detailFields,
               };
          });
     }

     // Add selected broker item
     public selectedBrokerItem() {
          const selectedId = this.loanStoreService.loanBrokerId();
          if (!selectedId) return null;
          const items = this.brokerItems();
          return items.find(item => item.id === selectedId) || null;
     }

     // Update onBrokerSelected method
     public onBrokerSelected(item: SelectItem | null) {
          this.isBrokerIdTouched.set(true);
          this.isFormDirty.set(true);
          this.manualBrokerEntry.set(false);
          if (!item) {
               this.brokerSearchQuery.set('');
               this.brokerSearchInteracted.set(false);
          }

          if (!item?.id) {
               this.loanStoreService.setField('loanBrokerId', '');
               return;
          }

          this.loanStoreService.setField('loanBrokerId', item.id);
          void this.loadSelectedBrokerFromLedger(item.id);
     }

     private async loadSelectedBrokerFromLedger(brokerId: string): Promise<void> {
          if (!/^[A-Fa-f0-9]{64}$/.test(brokerId)) return;
          const lookupVersion = ++this.brokerLookupVersion;

          try {
               const env = await this.txEnvironmentService.getValidatedEnvironment(false);
               if (!env?.client || lookupVersion !== this.brokerLookupVersion) return;

               const brokerResult = await this.xrplCacheService.getBrokerInfo(env.client, brokerId, true);
               const brokerNode = brokerResult.result?.node;
               if (!brokerNode || brokerNode.LedgerEntryType !== 'LoanBroker') return;
               if (lookupVersion !== this.brokerLookupVersion || this.loanStoreService.loanBrokerId() !== brokerId) return;

               const vaultId = brokerNode.VaultID;
               if (!vaultId) return;
               const vaultResult = await this.xrplCacheService.getVaultInfo(env.client, vaultId, true);
               const vaultNode = vaultResult.result?.vault;
               if (!vaultNode || lookupVersion !== this.brokerLookupVersion || this.loanStoreService.loanBrokerId() !== brokerId) return;

               const normalizedBroker = {
                    ...brokerNode,
                    id: brokerNode.index || brokerNode.id || brokerId,
                    index: brokerNode.index || brokerNode.id || brokerId,
                    LoanBrokerID: brokerNode.LoanBrokerID || brokerId,
               };
               const normalizedVault = {
                    ...vaultNode,
                    id: vaultNode.index || vaultNode.id || vaultId,
                    index: vaultNode.index || vaultNode.id || vaultId,
               };

               const currentBrokers = this.loanBrokerStoreService.existingBrokers();
               this.loanBrokerStoreService.setField('existingBrokers', [...currentBrokers.filter(broker => broker.id !== brokerId && broker.index !== brokerId && broker.LoanBrokerID !== brokerId), normalizedBroker as any]);
               const currentVaults = this.vaultStoreService.existingVaults();
               this.vaultStoreService.setField('existingVaults', [...currentVaults.filter(vault => (vault.index || vault.id) !== vaultId), normalizedVault]);
          } catch (error) {
               console.error('Failed to load selected loan broker vault dates:', error);
          }
     }

     // Flag selection
     selectFlag(key: 'tfLoanOverpayment'): void {
          this.isFormDirty.set(true);
          this.loanStoreService.setField('tfLoanOverpayment', !this.loanStoreService.tfLoanOverpayment());
     }

     // The final payment must be at least 60s before the closed-ended vault's Redemption Date
     termError = computed(() => {
          const redemption = this.loanUtilService.getVaultRedemptionDate();
          const total = this.loanStoreService.paymentTotal();
          const interval = this.loanStoreService.paymentInterval();
          if (!redemption || !total || !interval) return '';
          const nowRipple = Math.floor(this.nowTick() / 1000) - this.rippleEpochOffset;
          const finalPayment = nowRipple + total * interval;
          if (finalPayment <= redemption - 60) return '';
          const maxSeconds = Math.max(0, redemption - 60 - nowRipple);
          return `Loan term is too long: the final payment must be at least 60 seconds before the vault's Redemption Date. Maximum term now: about ${Math.floor(maxSeconds / 60)} minutes.`;
     });

     getSelectedVault(): any | null {
          const brokerId = this.loanStoreService.loanBrokerId();
          if (!brokerId) return null;
          const broker = this.loanBrokerStoreService.existingBrokers().find((item: any) => [item.id, item.index, item.LoanBrokerID].some(id => id && String(id) === String(brokerId)));
          if (!broker?.VaultID) return null;
          return this.vaultStoreService.existingVaults().find((vault: any) => [vault.index, vault.id].some(id => id && String(id) === String(broker.VaultID))) || null;
     }

     isClosedEndedVault(): boolean {
          const vault = this.getSelectedVault();
          return !!vault && (vault.VaultKind === 1 || vault.vaultKind === 1 || vault.vaultKind === 'closed');
     }

     getSubscriptionDate(): number | null {
          const vault = this.getSelectedVault();
          if (!vault) return null;
          const value = vault.SubscriptionDate ?? vault.subscriptionDate;
          return value === undefined || value === null ? null : Number(value);
     }

     getRedemptionDate(): number | null {
          const vault = this.getSelectedVault();
          if (!vault) return null;
          const value = vault.RedemptionDate ?? vault.redemptionDate;
          return value === undefined || value === null ? null : Number(value);
     }

     displayRippleTime(seconds: number | null): string {
          if (seconds === null || !Number.isFinite(seconds)) return '';
          return new Date((seconds + this.rippleEpochOffset) * 1000).toLocaleString();
     }

     countdownTo(seconds: number | null): string {
          this.nowTick();
          if (seconds === null || !Number.isFinite(seconds)) return '';
          const remaining = seconds - (Math.floor(this.nowTick() / 1000) - this.rippleEpochOffset);
          if (remaining <= 0) return 'Date has passed';
          if (remaining < 60) return `${remaining}s remaining`;

          const minutes = Math.floor(remaining / 60);
          const secondsInMinute = remaining % 60;
          if (minutes < 60) return secondsInMinute ? `${minutes}m ${secondsInMinute}s remaining` : `${minutes}m remaining`;

          const hours = Math.floor(minutes / 60);
          const remainingMinutes = minutes % 60;
          if (hours < 24) return remainingMinutes ? `${hours}h ${remainingMinutes}m remaining` : `${hours}h remaining`;

          const days = Math.floor(hours / 24);
          const remainingHours = hours % 24;
          return remainingHours ? `${days}d ${remainingHours}h remaining` : `${days}d remaining`;
     }

     isRippleDateExpired(seconds: number | null): boolean {
          this.nowTick();
          return this.xrplDateService.isRippleDateExpired(seconds, this.nowTick());
     }

     vaultPhaseError = computed(() => {
          this.nowTick();
          if (!this.isClosedEndedVault()) return '';
          const subscription = this.getSubscriptionDate();
          const redemption = this.getRedemptionDate();
          const nowRipple = Math.floor(this.nowTick() / 1000) - this.rippleEpochOffset;

          if (subscription !== null && nowRipple < subscription) {
               return `Loan creation is unavailable during the Subscription phase before ${this.displayRippleTime(subscription)}. Time remaining: ${this.countdownTo(subscription)}.`;
          }
          if (redemption !== null && nowRipple >= redemption) {
               return `Loan creation is closed because the Redemption Date (${this.displayRippleTime(redemption)}) has passed.`;
          }
          return '';
     });

     // Computed validation
     // In the canCreateLoan validation, make counterparty optional
     get loanSigningRequestBlob(): string { return this.loanStoreService.loanSigningRequestBlob(); }
     get loanSignedBlob(): string { return this.loanStoreService.loanSignedBlob(); }
     set loanSignedBlob(value: string) { this.loanStoreService.setField('loanSignedBlob', value.trim()); }
     get hasValidLoanSignedBlob(): boolean {
          const blob = String(this.loanSignedBlob ?? '').replace(/\s+/g, '');
          return /^[0-9a-fA-F]+$/.test(blob) && blob.length % 2 === 0;
     }

     async signLoanCounterparty(): Promise<void> {
          const blob = String(this.loanSigningRequestBlob ?? '').replace(/\s+/g, '');
          const seed = this.counterpartySeedInput().trim();
          this.counterpartySigningError.set('');

          if (!blob) {
               const error = 'Prepare the broker-signed request before signing.';
               this.counterpartySigningError.set(error);
               this.loanSignedBlob = error;
               return;
          }
          if (!seed) {
               const error = 'Borrower seed is required.';
               this.counterpartySigningError.set(error);
               this.loanSignedBlob = error;
               return;
          }

          this.isSigningCounterparty.set(true);
          try {
               const response = await fetch('/api/loan/sign-counterparty', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ blob, seed }),
               });
               const result = await response.json() as { success?: boolean; signed?: string; error?: string };

               if (!response.ok || !result.success || !result.signed) {
                    const error = result.error || `Counterparty signing failed (HTTP ${response.status}).`;
                    this.counterpartySigningError.set(error);
                    this.loanSignedBlob = error;
                    return;
               }

               this.loanSignedBlob = result.signed;
          } catch (error) {
               const message = error instanceof Error ? error.message : String(error);
               this.counterpartySigningError.set(message);
               this.loanSignedBlob = message;
          } finally {
               this.counterpartySeedInput.set('');
               this.isSigningCounterparty.set(false);
          }
     }

     canCreateLoan = computed(() => {
          const brokerId = this.loanBrokerId;
          const principal = this.principalRequested;

          // Required fields
          if (!brokerId || !this.isBrokerIdValid()) return false;
          if (!principal || this.isPrincipalInvalid()) return false;

          // Data validation (optional)
          if (this.data && this.isDataInvalid()) return false;
          if (!this.areNumericLoanTermsValid()) return false;

          // The loan is signed by the broker owner, so the borrower must be set as counterparty and co-sign
          if (!this.loanStoreService.counterparty() || !this.isCounterpartyValid()) return false;

          if (this.vaultPhaseError()) return false;
          if (this.termError()) return false;

          for (const value of [this.loanOriginationFee, this.loanServiceFee, this.latePaymentFee, this.closePaymentFee]) {
               const text = String(value ?? '').trim();
               if (text && !/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(text.replace(/,/g, ''))) return false;
          }

          const signedBlob = String(this.loanStoreService.loanSignedBlob() ?? '').replace(/\s+/g, '');
          if (signedBlob && (!/^[0-9a-fA-F]+$/.test(signedBlob) || signedBlob.length % 2 !== 0)) return false;
          if (signedBlob && !this.loanStoreService.loanSigningRequestBlob()) return false;

          return true;
     });
     // canCreateLoan = computed(() => {
     //      const brokerId = this.loanBrokerId;
     //      const principal = this.principalRequested;

     //      // Required fields
     //      if (!brokerId || !this.isBrokerIdValid()) return false;
     //      if (!principal || this.isPrincipalInvalid()) return false;

     //      // Data validation (optional)
     //      if (this.data && this.isDataInvalid()) return false;

     //      // Counterparty validation (optional)
     //      if (this.loanStoreService.counterparty() && !this.isCounterpartyValid()) return false;

     //      return true;
     // });

     validationErrorMessages = computed(() => {
          const errors: string[] = [];

          if (this.brokerSearchInteracted() && this.brokerSearchQuery() && !this.isBrokerSearchValid()) {
               errors.push('No matching Loan Broker found.');
          }
          // Broker ID
          if (this.isBrokerIdTouched() || !this.loanBrokerId) {
               if (!this.loanBrokerId) {
                    errors.push('Loan Broker ID is required.');
               } else if (!this.isBrokerIdValid()) {
                    errors.push('Loan Broker ID must be a 64-character hex string.');
               }
          }

          // Principal
          if (this.isPrincipalTouched() || !this.principalRequested) {
               if (!this.principalRequested) {
                    errors.push('Principal Requested is required.');
               } else if (this.isPrincipalInvalid()) {
                    errors.push('Invalid principal amount format.');
               }
          }

          // Counterparty
          if (this.counterpartySearchInteracted() || this.isCounterpartyTouched() || !this.loanStoreService.counterparty()) {
               if (!this.loanStoreService.counterparty()) {
                    errors.push('Counterparty (borrower) address is required.');
               } else if (!this.isCounterpartyValid()) {
                    errors.push('Invalid counterparty address.');
               }
          }



          // Data
          if (this.isDataTouched() && this.data && this.isDataInvalid()) {
               errors.push('Data exceeds 256 bytes limit.');
          }

          if (this.isPaymentIntervalInvalid()) {
               errors.push('Payment Interval must be at least 60 seconds.');
          }
          if (this.isGracePeriodInvalid()) {
               errors.push('Grace Period must be at least 60 seconds and cannot exceed the Payment Interval.');
          }
          if (this.isPaymentTotalInvalid()) {
               errors.push('Payment Total must be a whole number greater than or equal to 1.');
          }
          const overpaymentFee = this.overpaymentFee ?? 0;
          const overpaymentInterestRate = this.overpaymentInterestRate ?? 0;
          if (overpaymentFee + overpaymentInterestRate >= 100000) {
               errors.push('Overpayment Fee plus Overpayment Interest Rate must be less than 100000 (100%).');
          }

          for (const [label, value] of [['Loan Origination Fee', this.loanOriginationFee], ['Loan Service Fee', this.loanServiceFee], ['Late Payment Fee', this.latePaymentFee], ['Close Payment Fee', this.closePaymentFee]] as const) {
               const text = String(value ?? '').trim();
               if (text && !/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(text.replace(/,/g, ''))) {
                    errors.push(`${label} must be a non-negative amount.`);
               }
          }

          const signedBlob = String(this.loanStoreService.loanSignedBlob() ?? '').replace(/\s+/g, '');
          if (signedBlob && (!/^[0-9a-fA-F]+$/.test(signedBlob) || signedBlob.length % 2 !== 0)) {
               errors.push('Borrower-cosigned transaction blob must be hexadecimal. Paste the full signed blob returned by the borrower.');
          } else if (signedBlob && !this.loanStoreService.loanSigningRequestBlob()) {
               errors.push('Prepare the broker-signed request before pasting the borrower-cosigned transaction blob.');
          }

          if (this.termError()) errors.push(this.termError());
          if (this.vaultPhaseError()) errors.push(this.vaultPhaseError());

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     // Toggle helper methods
     toggleBrokerIdHelper() {
          this.showBrokerIdHelper.set(!this.showBrokerIdHelper());
     }

     togglePrincipalHelper() {
          this.showPrincipalHelper.set(!this.showPrincipalHelper());
     }

     toggleCounterpartyHelper() {
          this.showCounterpartyHelper.set(!this.showCounterpartyHelper());
     }

     toggleDataHelper() {
          this.showDataHelper.set(!this.showDataHelper());
     }

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
          this.optionsHasError.set(validation.hasError);
          this.optionsErrorMsg.set(validation.message || '');
          this.optionsErrors.set(validation.errors || []);
     }

     // Reset validation state
     resetValidationState() {
          this.isBrokerIdTouched.set(false);
          this.isPrincipalTouched.set(false);
          this.isCounterpartyTouched.set(false);
          this.isDataTouched.set(false);
          this.isFormDirty.set(false);
          this.isCounterpartyValid.set(false);
          this.manualBrokerEntry.set(false);
     }
}

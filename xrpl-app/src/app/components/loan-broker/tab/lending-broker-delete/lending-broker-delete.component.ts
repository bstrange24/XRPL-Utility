import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, output, signal } from '@angular/core';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { AppConstants } from '../../../../core/app.constants';
import { LoanBrokerStoreService } from '../../../../services/loan-broker/loan-broker-store/loan-broker-store.service';
import { LoanBrokerUtilService } from '../../../../services/loan-broker/loan-broker-util/loan-broker-util.service';
import { LoanBrokerViewModelService } from '../../../../services/loan-broker/loan-broker-view-model/loan-broker-view-model.service';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';
import { XrplCacheService } from '../../../../services/xrpl-cache/xrpl-cache.service';

@Component({
     selector: 'app-lending-broker-delete',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent],
     templateUrl: './lending-broker-delete.component.html',
     styleUrl: './lending-broker-delete.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LendingBrokerDeleteComponent {
     public readonly loanBrokerStoreService = inject(LoanBrokerStoreService);
     public readonly loanBrokerUtilService = inject(LoanBrokerUtilService);
     public readonly loanBrokerViewModelService = inject(LoanBrokerViewModelService);
     private readonly txEnvironmentService = inject(TxEnvironmentService);
     private readonly xrplCacheService = inject(XrplCacheService);
     public readonly walletsUtilService = inject(WalletsUtilService);

     readonly brokerDeletionObligations = signal<string[]>([]);
     readonly brokerDeletionCheckLoading = signal(false);
     readonly brokerDeletionCheckError = signal('');
     readonly brokerDeletionCheckedId = signal<string | null>(null);

     // Helper Items
     readonly brokerSelectorHelperItems = AppConstants.LOAN_BROKER_SELECTOR_HELPER_ITEMS || [];

     // === TOUCHED/DIRTY STATE TRACKING ===
     private isBrokerSelectorTouched = signal(false);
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

     // Confirmation state
     readonly confirmationChecked = signal(false);
     readonly confirmationBrokerIdChecked = signal(false);

     // Outputs
     readonly canDeleteBrokerChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();

     // UI Signals
     showBrokerSelectorHelper = signal(false);

     // Computed display values (handles null safely)
     public selectedBrokerManagementFeeDisplay = computed(() => {
          const fee = this.selectedBrokerManagementFee();
          if (fee === null || fee === undefined) return null;
          return fee / 1000;
     });

     constructor() {
          effect(() => {
               this.canDeleteBrokerChange.emit(this.canDeleteBroker());
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });

          effect(() => {
               const brokerId = this.loanBrokerStoreService.selectedBrokerId();
               if (!brokerId) {
                    this.brokerDeletionCheckedId.set(null);
                    this.brokerDeletionObligations.set([]);
                    this.brokerDeletionCheckError.set('');
                    this.brokerDeletionCheckLoading.set(false);
                    return;
               }
               if (this.brokerDeletionCheckedId() !== brokerId) {
                    void this.checkBrokerDeletionObligations(brokerId);
               }
          });

          // Reset confirmations when broker selection changes
          effect(() => {
               // Track the selected broker ID
               const selectedId = this.loanBrokerStoreService.selectedBrokerId();
               // Reset confirmations when broker changes
               this.confirmationChecked.set(false);
               this.confirmationBrokerIdChecked.set(false);
          });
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
               return;
          }

          const brokers = this.loanBrokerStoreService.existingBrokers();
          const broker = this.loanBrokerUtilService.getBrokerById(brokers, item.id);

          if (broker) {
               if (broker.VaultID !== undefined && broker.VaultID !== null) {
                    this.loanBrokerStoreService.setField('vaultId', broker.VaultID);
               }

               this.loanBrokerStoreService.setField('selectedBrokerId', item.id);
               this.brokerDeletionCheckedId.set(null);
               void this.checkBrokerDeletionObligations(item.id);
               // Reset confirmations when broker changes
               this.confirmationChecked.set(false);
               this.confirmationBrokerIdChecked.set(false);
          }
     }

     private async checkBrokerDeletionObligations(brokerId: string): Promise<void> {
          this.brokerDeletionCheckedId.set(brokerId);
          this.brokerDeletionCheckLoading.set(true);
          this.brokerDeletionObligations.set([]);
          this.brokerDeletionCheckError.set('');

          try {
               const env = await this.txEnvironmentService.getValidatedEnvironment(true);
               if (!env?.client) throw new Error('Unable to connect to the XRP Ledger.');

               const brokerResult = await this.xrplCacheService.getBrokerInfo(env.client, brokerId, true);
               const broker = (brokerResult as any)?.result?.node;
               if (!broker) throw new Error('Unable to load the selected Loan Broker.');

               const obligations: string[] = [];
               if (Number(broker.OwnerCount ?? 0) > 0) {
                    obligations.push(`Loan Broker has ${broker.OwnerCount} active loan${broker.OwnerCount === 1 ? '' : 's'} or other owned ledger obligations`);
               }
               if (!/^[-+]?0(?:\.0+)?$/.test(String(broker.DebtTotal ?? '0').trim())) {
                    obligations.push(`Loan Broker has remaining debt: ${broker.DebtTotal}`);
               }

               if (!/^[-+]?0(?:\.0+)?$/.test(String(broker.CoverAvailable ?? '0').trim())) {
                    obligations.push(`Loan Broker has cover balance: ${broker.CoverAvailable}`);

                    if (broker.VaultID) {
                         try {
                              const vaultResult = await this.xrplCacheService.getVaultInfo(env.client, broker.VaultID, true);
                              const vault = (vaultResult as any)?.result?.vault;
                              const currency = vault?.Asset?.currency;
                              if (currency && currency !== 'XRP') {
                                   const pseudoAccount = broker.Account;
                                   for (const account of [broker.Owner, pseudoAccount].filter((value): value is string => typeof value === 'string' && value.length > 0)) {
                                        try {
                                             const lines = await env.client.request({
                                                  command: 'account_lines',
                                                  account,
                                                  ledger_index: 'validated',
                                             } as any);
                                             const matchingLines = (((lines as any).result?.lines ?? []) as any[]).filter((line: any) => String(line.currency ?? '') === String(currency));
                                             if (matchingLines.some((line: any) => line.freeze || line.freeze_peer || line.deep_freeze)) {
                                                  obligations.push(`Loan Broker cover is blocked by a frozen or locked trust line for ${account}`);
                                             }
                                        } catch {}
                                   }
                              }
                         } catch {}
                    }
               }

               const pseudoAccount = broker.Account;
               if (pseudoAccount) {
                    // try {
                    //      const pseudoInfo = await env.client.request({
                    //           command: 'account_info',
                    //           account: String(pseudoAccount),
                    //           ledger_index: 'validated',
                    //      } as any);
                    //      const pseudoData = (pseudoInfo as any).result?.account_data;
                    //      if (Number(pseudoData?.OwnerCount ?? 0) > 0) {
                    //           obligations.push(`Loan Broker pseudo-account owns ${pseudoData.OwnerCount} ledger object${pseudoData.OwnerCount === 1 ? '' : 's'}`);
                    //      }
                    // } catch {}

                    try {
                         const pseudoObjects = await this.xrplCacheService.getAccountObjects(env.client, String(pseudoAccount), true);
                         for (const object of ((pseudoObjects as any).result?.account_objects ?? []) as any[]) {
                              if (object.LedgerEntryType === 'RippleState') {
                                   const balance = String(object.Balance?.value ?? object.Balance ?? '0');
                                   if (!/^[-+]?0(?:\.0+)?$/.test(balance.trim())) {
                                        obligations.push(`Loan Broker pseudo-account has an IOU balance: ${balance}`);
                                   }
                              }
                              if (object.LedgerEntryType === 'Loan') {
                                   obligations.push(`Active Loan owned by Loan Broker: ${object.index || object.LoanID || 'unknown loan ID'} (${object.PaymentRemaining ?? 'unknown'} payments remaining)`);
                              }
                              if (object.LedgerEntryType !== 'Loan' && object.LedgerEntryType !== 'RippleState') {
                                   obligations.push(`Loan Broker pseudo-account owns ledger object: ${object.LedgerEntryType}`);
                              }
                         }
                    } catch {}
               }

               if (this.loanBrokerStoreService.selectedBrokerId() !== brokerId) return;
               this.brokerDeletionObligations.set(obligations);
          } catch (error) {
               if (this.loanBrokerStoreService.selectedBrokerId() !== brokerId) return;
               this.brokerDeletionCheckError.set(error instanceof Error ? error.message : 'Unable to check Loan Broker deletion obligations.');
          } finally {
               if (this.loanBrokerStoreService.selectedBrokerId() === brokerId) {
                    this.brokerDeletionCheckLoading.set(false);
               }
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

     // Helper to get the broker ID for display in confirmation
     public getBrokerIdForConfirmation(): string {
          const broker = this.getSelectedBroker();
          if (!broker) return '';
          return broker.LoanBrokerID || broker.id || broker.index || '';
     }

     // Computed validation
     canDeleteBroker = computed(() => {
          const hasBrokerSelected = !!this.loanBrokerStoreService.selectedBrokerId();
          if (!hasBrokerSelected) return false;
          const brokerId = this.loanBrokerStoreService.selectedBrokerId();
          if (this.brokerDeletionCheckedId() !== brokerId) return false;
          if (this.brokerDeletionCheckLoading()) return false;
          if (this.brokerDeletionCheckError()) return false;
          if (this.brokerDeletionObligations().length > 0) return false;

          // Both confirmations must be checked
          if (!this.confirmationChecked()) return false;
          if (!this.confirmationBrokerIdChecked()) return false;

          return true;
     });

     validationErrorMessages = computed(() => {
          const errors: string[] = [];
          if (this.brokerSearchInteracted() && this.brokerSearchQuery() && !this.isBrokerSearchValid()) errors.push('No matching Loan Broker found.');

          // Broker selection
          if (this.isBrokerSelectorTouched() && !this.loanBrokerStoreService.selectedBrokerId()) {
               errors.push('Please select a Loan Broker to delete.');
          }

          if (this.brokerDeletionCheckLoading()) {
               errors.push('Checking Loan Broker deletion obligations.');
          } else if (this.brokerDeletionCheckError()) {
               errors.push(this.brokerDeletionCheckError());
          } else if (this.brokerDeletionObligations().length > 0) {
               errors.push(...this.brokerDeletionObligations());
          }

          // Confirmation fields are rendered only after obligations pass.
          const confirmationSectionVisible = this.loanBrokerStoreService.selectedBrokerId() && this.brokerDeletionCheckedId() === this.loanBrokerStoreService.selectedBrokerId() && !this.brokerDeletionCheckLoading() && !this.brokerDeletionCheckError() && this.brokerDeletionObligations().length === 0;

          if (confirmationSectionVisible) {
               if (!this.confirmationChecked()) {
                    errors.push('Please confirm that you understand this action is permanent.');
               }
               if (!this.confirmationBrokerIdChecked()) {
                    errors.push('Please confirm the Loan Broker you want to delete.');
               }
          }

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     // Toggle helper methods
     toggleBrokerSelectorHelper() {
          this.showBrokerSelectorHelper.set(!this.showBrokerSelectorHelper());
     }

     // Reset validation state
     resetValidationState() {
          this.isBrokerSelectorTouched.set(false);
          this.isFormDirty.set(false);
          this.confirmationChecked.set(false);
          this.confirmationBrokerIdChecked.set(false);
     }
}

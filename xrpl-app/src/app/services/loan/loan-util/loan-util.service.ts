import { computed, inject, Injectable, signal } from '@angular/core';
import * as xrpl from 'xrpl';
import { LoanDisplayItem, LoanSet } from '../../../components/loan/constants/loan.types';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { ToastService } from '../../utils/toast/toast.service';
import { CopyUtilService } from '../../utils/copy-util/copy-util.service';
import { DownloadUtilService } from '../../utils/download-util/download-util.service';
import { XrplDateService } from '../../../core/xrpl-date.service';
import { XrplCacheService } from '../../xrpl-cache/xrpl-cache.service';
import { SelectItem } from '../../../components/shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { AppConstants } from '../../../core/app.constants';
import { LoanStoreService } from '../loan-store/loan-store.service';
import { MAX_CLOSE_INTEREST_RATE, MAX_DATA_LENGTH, MAX_INTEREST_RATE, MAX_LATE_INTEREST_RATE, MAX_OVER_PAYMENT_FEE_RATE, MAX_OVER_PAYMENT_INTEREST_RATE, MIN_PAYMENT_INTERVAL } from '../../../components/loan/constants/loan.constants';
import { LogServiceService } from '../../shared/log-service/log-service.service';
import { LoanBrokerStoreService } from '../../loan-broker/loan-broker-store/loan-broker-store.service';
import { VaultStoreService } from '../../vault/vault-store/vault-store.service';
import { StorageService } from '../../shared/local-storage/storage.service';

@Injectable({
     providedIn: 'root',
})
export class LoanUtilService {
     public readonly utilsService = inject(UtilsService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly copyUtilService = inject(CopyUtilService);
     public readonly toastService = inject(ToastService);
     public readonly logService = inject(LogServiceService);
     public readonly xrplDateService = inject(XrplDateService);
     private readonly xrplCache = inject(XrplCacheService);
     public readonly loanStoreService = inject(LoanStoreService);
     public readonly loanBrokerStoreService = inject(LoanBrokerStoreService);
     public readonly vaultStoreService = inject(VaultStoreService);
     private readonly storageService = inject(StorageService);

     readonly selectedLoanId = signal<string | null>(null);

     getDisplayAddress(address: string | null | undefined): string {
          if (!address) return '';
          const normalizedAddress = address.toLowerCase();
          const wallet = this.walletManagerService.wallets().find(item =>
               (item.classicAddress || item.address)?.toLowerCase() === normalizedAddress);
          return wallet?.name?.trim() || address;
     }

     onLoanSelectedInUi(loan: LoanDisplayItem) {
          const loanId = loan.index || loan.id;
          if (loanId) {
               this.loanStoreService.setField('selectedLoanId', loanId);
               this.loanStoreService.setField('loanBrokerId', loan.LoanBrokerID || '');
               this.loanStoreService.setField('paymentAmount', '');
               this.loanStoreService.setField('assetScale', null);
               this.loanStoreService.setField('tfLoanOverpayment', false);
               this.loanStoreService.setField('tfLoanFullPayment', false);
               this.loanStoreService.setField('tfLoanLatePayment', false);
          }
     }

     async getExistingLoans(accountObjects: xrpl.AccountObjectsResponse, classicAddress: string): Promise<LoanDisplayItem[]> {
          const filtered = (accountObjects.result.account_objects ?? []).filter((obj: any) => obj.LedgerEntryType === 'Loan');

          const mapped = await Promise.all(
               filtered.map(async (obj: any): Promise<LoanDisplayItem> => {
                    const loanBrokerId = obj.LoanBrokerID || '';
                    const principalRequested = obj.PrincipalRequested?.toString() ?? '0';

                    let decodedData = '';
                    if (obj.Data) {
                         try {
                              decodedData = xrpl.convertHexToString(obj.Data);
                         } catch {
                              decodedData = obj.Data;
                         }
                    }

                    const remainingBalance = (obj.TotalValueOutstanding ?? obj.PrincipalOutstanding)?.toString() || principalRequested;
                    const loanId = obj.index || '';
                    const initialPaymentRemaining = this.getInitialPaymentRemaining(loanId, obj.PaymentRemaining);

                    // Determine loan status
                    let status: 'active' | 'defaulted' | 'closed' | 'pending' | 'impaired' = 'active';
                    const flags = obj.Flags || 0;
                    const totalOutstanding = Number(obj.TotalValueOutstanding ?? obj.PrincipalOutstanding ?? 0);
                    const principalOutstanding = Number(obj.PrincipalOutstanding ?? obj.TotalValueOutstanding ?? 0);
                    if (Number.isFinite(totalOutstanding) && Number.isFinite(principalOutstanding) && totalOutstanding <= 0 && principalOutstanding <= 0) {
                         status = 'closed';
                    } else if (flags & 0x00010000) {
                         status = 'defaulted';
                    } else if (flags & 0x00020000) {
                         status = 'impaired';
                    }

                    return {
                         tab: 'createLoan' as any,
                         id: obj.index || '',
                         index: obj.index || '',
                         LoanBrokerID: loanBrokerId,
                         PrincipalRequested: principalRequested,
                         Counterparty: obj.Counterparty || '',
                         Data: decodedData,
                         LoanOriginationFee: obj.LoanOriginationFee?.toString(),
                         LoanServiceFee: obj.LoanServiceFee?.toString(),
                         LatePaymentFee: obj.LatePaymentFee?.toString(),
                         ClosePaymentFee: obj.ClosePaymentFee?.toString(),
                         OverpaymentFee: obj.OverpaymentFee,
                         InterestRate: obj.InterestRate,
                         LateInterestRate: obj.LateInterestRate,
                         CloseInterestRate: obj.CloseInterestRate,
                         OverpaymentInterestRate: obj.OverpaymentInterestRate,
                         PaymentTotal: initialPaymentRemaining ?? undefined,
                         PaymentInterval: obj.PaymentInterval,
                         GracePeriod: obj.GracePeriod,
                         LoanSequence: obj.LoanSequence,
                         NextPaymentDueDate: obj.NextPaymentDueDate,
                         PaymentRemaining: obj.PaymentRemaining,
                         PeriodicPayment: obj.PeriodicPayment,
                         PrincipalOutstanding: obj.PrincipalOutstanding,
                         StartDate: obj.StartDate,
                         TotalValueOutstanding: obj.TotalValueOutstanding,
                         LoanScale: obj.LoanScale,
                         Borrower: obj.Borrower || '',
                         Flags: obj.Flags ?? 0,
                         owner: obj.Borrower || '',
                         Account: obj.Account || '',
                         amountDisplay: `${principalRequested}`,
                         display: `Loan ${loanBrokerId.slice(0, 8)}... - ${principalRequested}`,
                         status: status,
                         remainingBalance: remainingBalance,
                         isImpaired: status === 'impaired',
                         isDefaulted: status === 'defaulted',
                    };
               })
          );

          mapped.sort((a, b) => (a.LoanBrokerID || '').localeCompare(b.LoanBrokerID || ''));
          this.logService.logObjects(`getExistingLoans`, mapped);
          return mapped;
     }

     async getExistingLoans123(accountObjects: xrpl.AccountObjectsResponse, classicAddress: string): Promise<LoanDisplayItem[]> {
          const filtered = (accountObjects.result.account_objects ?? []).filter((obj: any) => obj.LedgerEntryType === 'Loan');

          const mapped = await Promise.all(
               filtered.map(async (obj: any): Promise<LoanDisplayItem> => {
                    const loanBrokerId = obj.LoanBrokerID || '';
                    const principalRequested = obj.PrincipalRequested?.toString() ?? '0';

                    let decodedData = '';
                    if (obj.Data) {
                         try {
                              decodedData = xrpl.convertHexToString(obj.Data);
                         } catch {
                              decodedData = obj.Data;
                         }
                    }

                    // Calculate remaining balance (placeholder - would need actual payment history)
                    const remainingBalance = principalRequested;
                    const loanId = obj.index || '';
                    const initialPaymentRemaining = this.getInitialPaymentRemaining(loanId, obj.PaymentRemaining);

                    // Determine loan status
                    let status: 'active' | 'defaulted' | 'closed' | 'pending' = 'active';
                    const flags = obj.Flags || 0;
                    if (flags & 0x00010000) {
                         // tfLoanDefault
                         status = 'defaulted';
                    }

                    return {
                         tab: 'createLoan' as any,
                         id: obj.index || '',
                         index: obj.index || '',
                         LoanBrokerID: loanBrokerId,
                         PrincipalRequested: principalRequested,
                         Counterparty: obj.Counterparty || '',
                         Data: decodedData,
                         LoanOriginationFee: obj.LoanOriginationFee?.toString(),
                         LoanServiceFee: obj.LoanServiceFee?.toString(),
                         LatePaymentFee: obj.LatePaymentFee?.toString(),
                         ClosePaymentFee: obj.ClosePaymentFee?.toString(),
                         OverpaymentFee: obj.OverpaymentFee,
                         InterestRate: obj.InterestRate,
                         LateInterestRate: obj.LateInterestRate,
                         CloseInterestRate: obj.CloseInterestRate,
                         OverpaymentInterestRate: obj.OverpaymentInterestRate,
                         PaymentTotal: initialPaymentRemaining ?? undefined,
                         PaymentInterval: obj.PaymentInterval,
                         GracePeriod: obj.GracePeriod,
                         LoanSequence: obj.LoanSequence,
                         NextPaymentDueDate: obj.NextPaymentDueDate,
                         PaymentRemaining: obj.PaymentRemaining,
                         PeriodicPayment: obj.PeriodicPayment,
                         PrincipalOutstanding: obj.PrincipalOutstanding,
                         StartDate: obj.StartDate,
                         TotalValueOutstanding: obj.TotalValueOutstanding,
                         LoanScale: obj.LoanScale,
                         Borrower: obj.Borrower,
                         Flags: obj.Flags || 0,
                         owner: obj.Borrower || obj.Account || '',
                         Account: obj.Borrower || obj.Account || '',
                         amountDisplay: `${principalRequested}`,
                         display: `Loan ${loanBrokerId.slice(0, 8)}... - ${principalRequested}`,
                         status: status,
                         remainingBalance: remainingBalance,
                    };
               })
          );

          mapped.sort((a, b) => (a.LoanBrokerID || '').localeCompare(b.LoanBrokerID || ''));
          this.logService.logObjects(`getExistingLoans`, mapped);
          return mapped;
     }

     loanItems(loans: LoanDisplayItem[]): SelectItem[] {
          if (!loans || loans.length === 0) return [];

          return loans.map(loan => {
               const loanId = loan.index || loan.id || '';
               const brokerId = loan.LoanBrokerID || '';
               const shortBrokerId = brokerId.length > 16 ? `${brokerId.slice(0, 8)}...${brokerId.slice(-8)}` : brokerId;
               const principal = loan.remainingBalance || loan.PrincipalOutstanding || '0';
               const owner = loan.Borrower || loan.Account || '';
               const shortOwner = owner.length > 12 ? `${owner.slice(0, 6)}...${owner.slice(-6)}` : owner;
               const badgeTone: 'blue' = 'blue';

               return {
                    id: loanId,
                    label: `Loan ${shortBrokerId} - ${principal}`,
                    secondaryLabel: `Owner: ${shortOwner}`,
                    display: `${principal} (${brokerId})`,
                    secondary: `Loan ID: ${loanId} • Broker: ${brokerId} • Owner: ${owner}`,
                    title: 'Loan',
                    icon: 'coins',
                    badge: principal,
                    badgeTone,
                    brokerId: brokerId,
               };
          });
     }

     selectedLoanItem(items: SelectItem[], selectedLoanId: string | null): SelectItem | null {
          if (!selectedLoanId) return null;
          return items.find(item => item.id === selectedLoanId) || null;
     }

     getLoanById(loans: LoanDisplayItem[], loanId: string): LoanDisplayItem | null {
          return (
               loans.find(loan => {
                    const id = loan.index || loan.id;
                    return id === loanId;
               }) || null
          );
     }

     /**
      * Get the asset type of the vault associated with the selected Loan Broker
      * Returns: 'XRP', 'MPT', 'IOU', or 'Unknown'
      */
     getLoanAssetType(): string {
          // Get the selected Loan Broker ID
          const loanBrokerId = this.loanStoreService.loanBrokerId();
          if (!loanBrokerId) return 'Unknown';

          // Find the Loan Broker
          const broker = this.findLoanBroker(loanBrokerId);

          if (!broker) return 'Unknown';

          // Get the Vault ID from the broker
          const vaultId = broker.VaultID;
          if (!vaultId) return 'Unknown';

          // Find the vault
          const vaults = this.vaultStoreService.existingVaults();
          const vault = vaults.find(v => (v.index || v.id) === vaultId);

          if (!vault) return 'Unknown';

          // this.loanStoreService.setField('vault', vault);

          // Determine the asset type from the vault's Asset field
          const asset = vault.Asset || vault.SendMax;

          if (!asset) return 'Unknown';

          if (asset?.currency === 'XRP' || asset === 'XRP') {
               return 'XRP';
          }

          if (asset?.mpt_issuance_id) {
               return 'MPT';
          }

          if (asset?.currency && asset?.issuer) {
               return 'IOU';
          }

          return 'Unknown';
     }

     private findLoanBroker(loanBrokerId: string) {
          return this.loanBrokerStoreService.existingBrokers().find(broker => [broker.id, broker.index, broker.LoanBrokerID].some(id => id && String(id) === loanBrokerId));
     }

     /**
      * Get the vault's asset details for display
      */
     getLoanAssetDetails(): { type: string; display: string; issuanceId?: string } {
          const loanBrokerId = this.loanStoreService.loanBrokerId();
          if (!loanBrokerId) return { type: 'Unknown', display: 'Unknown' };

          const broker = this.findLoanBroker(loanBrokerId);

          if (!broker) return { type: 'Unknown', display: 'Unknown' };

          const vaultId = broker.VaultID;
          if (!vaultId) return { type: 'Unknown', display: 'Unknown' };

          const vaults = this.vaultStoreService.existingVaults();
          const vault = vaults.find(v => (v.index || v.id) === vaultId);

          if (!vault) return { type: 'Unknown', display: 'Unknown' };

          const asset = vault.Asset || vault.SendMax;

          if (!asset) return { type: 'Unknown', display: 'Unknown' };

          if (asset?.currency === 'XRP' || asset === 'XRP') {
               return { type: 'XRP', display: 'XRP' };
          }

          if (asset?.mpt_issuance_id) {
               const issuanceId = asset.mpt_issuance_id;
               const shortId = issuanceId.length > 16 ? `${issuanceId.slice(0, 8)}...${issuanceId.slice(-8)}` : issuanceId;
               return {
                    type: 'MPT',
                    display: `MPT (${shortId})`,
                    issuanceId: issuanceId,
               };
          }

          if (asset?.currency && asset?.issuer) {
               const currency = asset.currency;
               const issuer = asset.issuer;
               const shortIssuer = issuer.length > 12 ? `${issuer.slice(0, 6)}...${issuer.slice(-6)}` : issuer;
               return {
                    type: 'IOU',
                    display: `${currency} (${shortIssuer})`,
                    // issuanceId: issuanceId,
               };
          }

          return { type: 'Unknown', display: 'Unknown' };
     }

     /**
      * Get the vault's balance for display
      */
     getVaultBalance(): string {
          const loanBrokerId = this.loanStoreService.loanBrokerId();
          if (!loanBrokerId) return '0';

          const broker = this.findLoanBroker(loanBrokerId);

          if (!broker) return '0';

          const vaultId = broker.VaultID;
          if (!vaultId) return '0';

          const vaults = this.vaultStoreService.existingVaults();
          const vault = vaults.find(v => (v.index || v.id) === vaultId);

          if (!vault) return '0';

          return this.toDisplayAmount(vault.AssetsAvailable);
     }

     // Redemption Date (Ripple epoch seconds) of the selected broker's closed-ended vault, if any
     getVaultRedemptionDate(): number | null {
          const loanBrokerId = this.loanStoreService.loanBrokerId();
          if (!loanBrokerId) return null;
          const broker = this.findLoanBroker(loanBrokerId);
          if (!broker?.VaultID) return null;
          const vault = this.vaultStoreService.existingVaults().find(v => (v.index || v.id) === broker.VaultID);
          return vault?.redemptionDate ?? null;
     }

     // Subscription Date (Ripple epoch seconds) of the selected broker's closed-ended vault, if any
     getVaultSubscriptionDate(): number | null {
          const loanBrokerId = this.loanStoreService.loanBrokerId();
          if (!loanBrokerId) return null;
          const broker = this.findLoanBroker(loanBrokerId);
          if (!broker?.VaultID) return null;
          const vault = this.vaultStoreService.existingVaults().find(v => (v.index || v.id) === broker.VaultID);
          return vault?.subscriptionDate ?? null;
     }

     // XRP vault amounts are stored in drops; other assets are shown as stored
     private toDisplayAmount(value: string | undefined): string {
          if (!value) return '0';
          if (this.getLoanAssetType() === 'XRP' && /^\d+$/.test(value)) return xrpl.dropsToXrp(value).toString();
          return value;
     }

     /**
      * Get the vault's total assets for display
      */
     getVaultTotalAssets(): string {
          const loanBrokerId = this.loanStoreService.loanBrokerId();
          if (!loanBrokerId) return '0';

          const broker = this.findLoanBroker(loanBrokerId);

          if (!broker) return '0';

          const vaultId = broker.VaultID;
          if (!vaultId) return '0';

          const vaults = this.vaultStoreService.existingVaults();
          const vault = vaults.find(v => (v.index || v.id) === vaultId);

          if (!vault) return '0';

          return this.toDisplayAmount(vault.AssetsTotal);
     }

     private formatXRPLNumber(value: any): string {
          if (!value) return '0';
          if (typeof value === 'string') {
               try {
                    return xrpl.dropsToXrp(value).toString();
               } catch {
                    return value;
               }
          }
          if (typeof value === 'number') {
               return value.toString();
          }
          if (value?.value) {
               return value.value;
          }
          return '0';
     }

     // Validation methods
     private getInitialPaymentRemaining(loanId: string, currentRemaining: any): number | null {
          if (!loanId) return null;
          const remaining = Number(currentRemaining);
          if (!Number.isInteger(remaining) || remaining < 0) return null;

          const environment = localStorage.getItem('selectedNetwork') || 'devnet';
          const key = `loanPaymentTotals_${environment}`;
          const totals = this.storageService.get(key) || {};
          const recorded = Number(totals[loanId]);

          if (!Number.isInteger(recorded) || recorded < remaining) {
               totals[loanId] = remaining;
               this.storageService.set(key, totals);
               return remaining;
          }

          return recorded;
     }

     validateLoanBrokerId(value: string): boolean {
          if (!value) return false;
          return /^[0-9A-Fa-f]{64}$/.test(value);
     }

     validateData(value: string): boolean {
          if (!value) return true;
          try {
               const hex = xrpl.convertStringToHex(value);
               return hex.length <= MAX_DATA_LENGTH * 2;
          } catch {
               return false;
          }
     }

     validateInterestRate(value: number | null): boolean {
          if (value === null || value === undefined) return true;
          return value >= 0 && value <= MAX_INTEREST_RATE;
     }

     validateLateInterestRate(value: number | null): boolean {
          if (value === null || value === undefined) return true;
          return value >= 0 && value <= MAX_LATE_INTEREST_RATE;
     }

     validateCloseInterestRate(value: number | null): boolean {
          if (value === null || value === undefined) return true;
          return value >= 0 && value <= MAX_CLOSE_INTEREST_RATE;
     }

     validateOverpaymentInterestRate(value: number | null): boolean {
          if (value === null || value === undefined) return true;
          return value >= 0 && value <= MAX_OVER_PAYMENT_INTEREST_RATE;
     }

     validateOverpaymentFee(value: number | null): boolean {
          if (value === null || value === undefined) return true;
          return value >= 0 && value <= MAX_OVER_PAYMENT_FEE_RATE;
     }

     validatePaymentInterval(value: number | null): boolean {
          if (value === null || value === undefined) return true;
          return value >= MIN_PAYMENT_INTERVAL;
     }

     validateGracePeriod(value: number | null, paymentInterval: number | null): boolean {
          if (value === null || value === undefined) return true;
           if (!Number.isInteger(value) || value < 60) return false;
          if (paymentInterval === null || paymentInterval === undefined) return true;
          return value <= paymentInterval;
     }

     // Button labels
     readonly createLoanButtonLabel = computed(() => {
          const step = this.txUiService.currentStep();
          if (step === 'idle') return 'Create Loan';
          if (step === 'waiting_validation') return 'Create Loan';
          return this.txUiService.stepMessage();
     });

     readonly modifyLoanButtonLabel = computed(() => {
          const step = this.txUiService.currentStep();
          if (step === 'idle') return 'Modify Loan';
          if (step === 'waiting_validation') return 'Modify Loan';
          return this.txUiService.stepMessage();
     });

     readonly payLoanButtonLabel = computed(() => {
          const step = this.txUiService.currentStep();
          if (step === 'idle') return 'Pay Loan';
          if (step === 'waiting_validation') return 'Pay Loan';
          return this.txUiService.stepMessage();
     });

     readonly defaultLoanButtonLabel = computed(() => {
          const step = this.txUiService.currentStep();
          if (step === 'idle') return 'Default Loan';
          if (step === 'waiting_validation') return 'Default Loan';
          return this.txUiService.stepMessage();
     });

     readonly impairLoanButtonLabel = computed(() => {
          const step = this.txUiService.currentStep();
          if (step === 'idle') return 'Impair Loan';
          if (step === 'waiting_validation') return 'Impair Loan';
          return this.txUiService.stepMessage();
     });

     readonly unimpairLoanButtonLabel = computed(() => {
          const step = this.txUiService.currentStep();
          if (step === 'idle') return 'Unimpair Loan';
          if (step === 'waiting_validation') return 'Unimpair Loan';
          return this.txUiService.stepMessage();
     });

     readonly deleteLoanButtonLabel = computed(() => {
          const step = this.txUiService.currentStep();
          if (step === 'idle') return 'Delete Loan';
          if (step === 'waiting_validation') return 'Delete Loan';
          return this.txUiService.stepMessage();
     });
}

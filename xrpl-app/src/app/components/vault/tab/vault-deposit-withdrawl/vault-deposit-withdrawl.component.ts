import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { TransactionDropdownService } from '../../../../services/transaction-dropdown/transaction-dropdown.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { AppConstants } from '../../../../core/app.constants';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { VaultViewModelService } from '../../../../services/vault/vault-view-model/vault-view-model.service';
import { VaultUtilService } from '../../../../services/vault/vault-util/vault-util.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { AccountConfiguratorStoreService } from '../../../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { VaultDepositValidatorService } from '../../../../services/vault/vault-deposit-validator/vault-deposit-validator.service';
import * as xrpl from 'xrpl';
import { describeVaultWithdrawalFee, loadVaultWithdrawalFee, VaultWithdrawalFeeData } from '../../../../services/vault/vault-withdrawl-transfer-fee/vault-withdrawal-transfer-fee';
import { ToastService } from '../../../../services/utils/toast/toast.service';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';
import { XrplCacheService } from '../../../../services/xrpl-cache/xrpl-cache.service';
import { VaultCacheService } from '../../../../services/vault/vault-cache/vault-cache.service';
import { XrplService } from '../../../../services/xrpl-services/xrpl.service';
import { MptOrchestratorServiceService } from '../../../../services/mpt/mpt-orchestrator/mpt-orchestrator.service.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { TransactionOptionsSectionComponent } from '../../../shared/transaction-options-section/transaction-options-section.component';
import { FieldHelpComponent } from '../../../shared/field-help/field-help.component';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';

@Component({
     selector: 'app-vault-deposit-withdraw',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, FieldHelpComponent, LucideAngularModule, NgIcon, SelectSearchDropdownComponent, InputIconsComponent, TransactionOptionsSectionComponent],
     templateUrl: './vault-deposit-withdrawl.component.html',
     styleUrl: './vault-deposit-withdrawl.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VaultDepositWithdrawComponent {
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly transactionDropdownService = inject(TransactionDropdownService);
     public readonly utilsService = inject(UtilsService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly amountValidatorService = inject(AmountValidatorService);
     public readonly copyUtilService = inject(CopyUtilService);
     public readonly vaultStoreService = inject(VaultStoreService);
     public readonly vaultViewModelService = inject(VaultViewModelService);
     public readonly vaultUtilService = inject(VaultUtilService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly accountConfiguratorStoreService = inject(AccountConfiguratorStoreService);
     public readonly vaultDepositValidator = inject(VaultDepositValidatorService);
     public readonly toastService = inject(ToastService);
     private readonly xrplCacheService = inject(XrplCacheService);
     private readonly txEnvironmentService = inject(TxEnvironmentService);
     private readonly vaultCacheService = inject(VaultCacheService);
     private readonly xrplService = inject(XrplService);
     private readonly mptOrchestratorService = inject(MptOrchestratorServiceService);
     private readonly mptStoreService = inject(MptStoreService);
     private readonly mptUtilService = inject(MptUtilService);
     public readonly walletsUtilService = inject(WalletsUtilService);
     private readonly rippleEpochOffset = 946684800;
     private readonly nowTick = signal(Date.now());
     private readonly nowTimer = setInterval(() => this.nowTick.set(Date.now()), 1000);
     private readonly destroyRef = inject(DestroyRef);
     private readonly clearNowTimer = this.destroyRef.onDestroy(() => clearInterval(this.nowTimer));

     // Helper Items
     readonly vaultActionHelperItems = AppConstants.VAULT_ACTION_HELPER_ITEMS;
     readonly vaultSelectorHelperItems = AppConstants.VAULT_SELECTOR_HELPER_ITEMS;
     readonly vaultAmountHelperItems = AppConstants.VAULT_AMOUNT_HELPER_ITEMS;
     readonly vaultDestinationHelperItems = AppConstants.VAULT_DESTINATION_HELPER_ITEMS;

     // UI Signals
     showVaultActionHelper = signal(false);
     showVaultSelectorHelper = signal(false);
     showVaultAmountHelper = signal(false);
     showVaultDestinationHelper = signal(false);
     isFocused = signal(false);
     isDestinationValid = signal(false);
     manualVaultEntry = signal(false);
     // manualVaultId = signal<string>('');

     // Add a loading state
     isLoadingVault = signal(false);
     vaultFetchError = signal<string | null>(null);

     // === TOUCHED/DIRTY STATE TRACKING ===
     private isVaultSelectorTouched = signal(false);
     private isAmountTouched = signal(false);
     private isDestinationTouched = signal(false);
     private isFormDirty = signal(false);
     private vaultSearchQuery = signal('');
     private vaultSearchInteracted = signal(false);
     private isVaultSearchValid = signal(true);

     handleVaultSearchQueryChange(query: string) {
          const trimmed = query?.trim() ?? '';
          this.vaultSearchQuery.set(trimmed);
          this.vaultSearchInteracted.set(trimmed.length > 0);
     }

     onVaultSearchValidationChange(isValid: boolean) {
          this.isVaultSearchValid.set(isValid);
     }
     private isActionSelected = signal(false);
     isMptAuthorized = signal<boolean | null>(null);
     isAuthorizingMpt = signal(false);

     // Inputs from parent
     readonly currentAddress = input<string>('');
     readonly lastIntendedDestination = input<string>('');
     readonly destinationSearchQuery = input<string>('');
     readonly showValidationErrors = input<boolean>(false);

     // Outputs to parent
     readonly canDepositWithdrawChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();
     readonly searchQueryChange = output<string>();
     readonly destinationChange = output<any>();
     readonly performAction = output<void>();
     readonly clearFields = output<void>();
     private readonly optionsErrors = signal<string[]>([]);

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
          this.optionsErrors.set(validation.errors || []);
     }

     private readonly withdrawalFeeKey = computed(() => {
          this.nowTick();
          const vaultId = this.vaultStoreService.selectedVaultId();
          if (this.vaultStoreService.vaultAction() !== 'withdraw' || !vaultId || !/^[A-Fa-f0-9]{64}$/.test(vaultId)) return '';
          const sender = this.currentAddress() || '';
          const destination = String(this.vaultStoreService.destination() || '');
          if (!sender || !destination || sender === destination) return '';
          let network = '';
          try {
               const net = this.xrplService.getNet?.();
               network = net ? `${net.environment}|${net.net}` : '';
          } catch {
               return '';
          }
          return JSON.stringify({ vaultId, network });
     });
     private readonly withdrawalFeeRefresh = computed(() => Math.floor(this.nowTick() / 60000));
     private readonly withdrawalFeeData = signal<{ key: string; data: VaultWithdrawalFeeData | null; failed: boolean } | null>(null);

     readonly withdrawalTransferFeeWarning = computed(() => {
          const key = this.withdrawalFeeKey();
          const state = this.withdrawalFeeData();
          if (!key || !state || state.key !== key) return '';
          if (state.failed) {
               const vault: any = this.getSelectedVault();
               const asset = vault?.Asset || vault?.SendMax;
               if (!asset || this.isXrpAsset(asset)) return '';
               return "Unable to check the asset issuer's transfer fee. Withdrawing to another account may redeem more assets from your vault position to cover this fee.";
          }
          return describeVaultWithdrawalFee(state.data, this.currentAddress(), String(this.vaultStoreService.destination() || ''), String(this.vaultStoreService.vaultAmount() || ''), this.vaultStoreService.withdrawMode?.() === 'shares');
     });

     constructor() {
          effect(onCleanup => {
               const key = this.withdrawalFeeKey();
               this.withdrawalFeeRefresh();
               if (!key) {
                    this.withdrawalFeeData.set(null);
                    return;
               }
               let cancelled = false;
               onCleanup(() => {
                    cancelled = true;
               });
               const { vaultId, network } = JSON.parse(key);
               void (async () => {
                    try {
                         const client = await this.xrplService.getClient();
                         if (cancelled) return;
                         const selected = this.getSelectedVault() as any;
                         const cachedAsset = selected?.Asset || selected?.SendMax;
                         const normalize = (url: string) => String(url || '').replace(/\/+$/, '');
                         const expectedServer = network ? network.slice(network.indexOf('|') + 1) : '';
                         if (expectedServer && client.url && normalize(client.url) !== normalize(expectedServer)) throw new Error('Network connection changed');
                         const data = this.isXrpAsset(cachedAsset) ? null : await loadVaultWithdrawalFee(client, vaultId);
                         if (!cancelled) this.withdrawalFeeData.set({ key, data, failed: false });
                    } catch {
                         if (!cancelled) this.withdrawalFeeData.set({ key, data: null, failed: true });
                    }
               })();
          });

          // Emit validation status changes
          effect(() => {
               this.canDepositWithdrawChange.emit(this.canDepositWithdraw());
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });

          effect(() => {
               const address = this.currentAddress();
               if (address) {
                    this.vaultCacheService.setWalletAddress(address);
                    if (this.vaultStoreService.vaultAction() === 'withdraw' && !this.vaultStoreService.destination()) {
                         this.vaultStoreService.setField('destination', address);
                         this.vaultViewModelService.selectedDestinationAddress.set(address);
                    }
               }
          });

          effect(() => {
               const action = this.vaultStoreService.vaultAction();
               const address = this.currentAddress();
               if (action === 'withdraw' && address) {
                    const destination = this.vaultStoreService.destination();
                    if (!destination) {
                         this.vaultStoreService.setField('destination', address);
                         this.vaultViewModelService.selectedDestinationAddress.set(address);
                    }
               }
          });
     }

     public get activeTab() {
          return this.vaultViewModelService.activeTab();
     }

     // Helper method for parseFloat in template
     public parseFloat(value: any): number {
          return parseFloat(value);
     }

     // Vault Action
     get vaultAction() {
          return this.vaultStoreService.vaultAction();
     }

     setVaultAction(action: 'deposit' | 'withdraw') {
          this.isActionSelected.set(true);
          this.isFormDirty.set(true);
          this.vaultStoreService.setField('vaultAction', action);
          // Clear related fields when switching
          this.vaultStoreService.setField('vaultAmount', '');
          if (action === 'deposit') {
               this.vaultStoreService.setField('destination', '');
               this.vaultViewModelService.selectedDestinationAddress.set('');
          } else {
               const address = this.currentAddress();
               if (address) {
                    this.vaultStoreService.setField('destination', address);
                    this.vaultViewModelService.selectedDestinationAddress.set(address);
               }
          }
     }

     isVaultIdValid(): boolean {
          const id = this.vaultStoreService.manualVaultId();
          if (!id) return false;
          if (!/^[0-9A-Fa-f]+$/.test(id)) return false;
          if (id.length < 10) return false;

          const allVaults = this.vaultStoreService.existingVaults() || [];
          const exists = allVaults.some((v: any) => {
               const vaultId = v.index || v.id;
               return vaultId === id;
          });

          return exists || this.vaultStoreService.selectedVaultId() === id;
     }

     isVaultIdInvalid(): boolean {
          const id = this.vaultStoreService.manualVaultId();
          if (!id) return false;
          return !this.isVaultIdValid();
     }

     async onManualVaultIdChange(value: string) {
          this.vaultStoreService.setField('manualVaultId', value);
          this.manualVaultEntry.set(value.trim().length > 0);
          this.vaultFetchError.set(null);
          this.isVaultSelectorTouched.set(true);
          this.isFormDirty.set(true);

          // Clear selection if empty
          if (!value || value.trim().length === 0) {
               this.vaultStoreService.setField('selectedVaultId', null);
               this.vaultStoreService.setField('selectedVaultSequence', null);
               this.vaultStoreService.setField('vaultAmount', '');
               this.vaultStoreService.setField('manuallyFetchedVault', null);
               return;
          }

          // Validate hex format
          if (!/^[0-9A-Fa-f]+$/.test(value)) {
               this.vaultFetchError.set('Invalid Vault ID format - must be hexadecimal');
               return;
          }

          // Minimum length for a vault ID
          if (value.length < 10) {
               return;
          }

          this.isLoadingVault.set(true);

          try {
               // First, check if it's in the local cache (vaults owned by this wallet)
               const allVaults = this.vaultStoreService.existingVaults() || [];
               let vault = allVaults.find((v: any) => {
                    const vaultId = String(v.index || v.id || '');
                    return vaultId === value;
               });

               // If not found locally, fetch from ledger
               if (!vault) {
                    const env = await this.txEnvironmentService.getValidatedEnvironment(false);
                    if (!env?.client) {
                         this.vaultFetchError.set('Unable to connect to network');
                         this.isLoadingVault.set(false);
                         return;
                    }

                    const result = await this.xrplCacheService.getVaultInfo(env.client, value);

                    if (!result) {
                         this.vaultFetchError.set('Vault not found on ledger');
                         this.isLoadingVault.set(false);
                         return;
                    }

                    // Check if vault is private
                    const isPrivate = (result.result.vault.Flags & 0x00010000) !== 0;
                    const owner = result.result.vault.Owner || result.result.vault.Account;
                    const currentAddress = this.currentAddress();

                    if (isPrivate && owner !== currentAddress) {
                         this.vaultFetchError.set('This vault is private and you are not the owner');
                         this.isLoadingVault.set(false);
                         return;
                    }

                    // Store the manually fetched vault separately - NOT in existingVaults
                    const vaultItem = this.mapLedgerVaultToDisplayItem(result.result.vault);
                    if (vaultItem) {
                         const vaultId = String(vaultItem.index || vaultItem.id || '');
                         this.vaultCacheService.setVault(vaultId, vaultItem);

                         // Store in a separate field
                         this.vaultStoreService.setField('manuallyFetchedVault', vaultItem);
                         vault = vaultItem;
                    } else {
                         this.vaultFetchError.set('Failed to parse vault data');
                         this.isLoadingVault.set(false);
                         return;
                    }
               }

               // Success - set the selected vault
               if (vault) {
                    const vaultId = String(vault.index || vault.id || '');
                    this.vaultStoreService.setField('selectedVaultId', vaultId);
                    this.vaultStoreService.setField('selectedVaultSequence', vault.VaultSequence || vault.Sequence);
                    this.vaultFetchError.set(null);

                    // Check MPT authorization if applicable
                    const asset = vault.Asset || vault.SendMax;
                    if (asset?.mpt_issuance_id) {
                         await this.checkMptAuthorizationStatus();
                    }
               }
          } catch (error: any) {
               console.error('Error fetching vault:', error);
               this.vaultFetchError.set(error.message || 'Failed to fetch vault details');
          } finally {
               this.isLoadingVault.set(false);
          }
     }

     private mapLedgerVaultToDisplayItem(vault: any): any {
          try {
               const asset = vault.Asset || vault.SendMax;
               const maxAmount = this.parseAssetsMaximum(vault.AssetsMaximum);
               const assetsAvailable = this.parseAssetsMaximum(vault.AssetsAvailable);
               const assetsTotal = this.parseAssetsMaximum(vault.AssetsTotal);

               return {
                    id: vault.index || vault.id || '',
                    index: vault.index || vault.id || '',
                    VaultSequence: vault.VaultSequence || vault.Sequence || 0,
                    Sequence: vault.Sequence || 0,
                    amount: maxAmount,
                    owner: vault.Owner || vault.Account || '',
                    Account: vault.Owner || vault.Account || '',
                    Asset: asset,
                    AssetsMaximum: vault.AssetsMaximum,
                    AssetsAvailable: assetsAvailable,
                    AssetsTotal: assetsTotal,
                    Flags: vault.Flags || 0,
                    Shares: vault.shares || vault.Shares || [],
                    shareMPTID: vault.ShareMPTID || '',
                    DomainID: vault.DomainID || '',
                    Data: vault.Data || '',
                    vaultKind: vault.VaultKind ?? vault.vaultKind,
                    subscriptionDate: vault.SubscriptionDate ?? vault.subscriptionDate,
                    redemptionDate: vault.RedemptionDate ?? vault.redemptionDate,
               };
          } catch (error) {
               console.error('Error mapping vault:', error);
               return null;
          }
     }

     private parseAssetsMaximum(assetsMaximum: any): string {
          if (!assetsMaximum) return '0';
          if (typeof assetsMaximum === 'string') {
               return assetsMaximum;
          }
          if (typeof assetsMaximum === 'number') {
               return assetsMaximum.toString();
          }
          if (assetsMaximum?.value) {
               return assetsMaximum.value;
          }
          return '0';
     }

     public vaultItems() {
          // Only use existing vaults from account objects, NOT manually fetched
          const allVaults = this.vaultStoreService.existingVaults() || [];
          const action = this.vaultStoreService.vaultAction();
          const currentWallet = this.walletManagerService.getSelectedWallet();
          const currentAddress = currentWallet?.classicAddress || currentWallet?.address || '';
          const normalizedAddress = currentAddress.toLowerCase();

          if (action === 'deposit') {
               return this.vaultUtilService.vaultItemsForDeposit(allVaults);
          } else {
               const holderVaults = allVaults.filter(vault => {
                    if (vault.isParticipating === true) return true;
                    if (vault.Shares && Array.isArray(vault.Shares)) {
                         const isShareHolder = vault.Shares.some((share: any) => String(share.Holder || share.Account || '').toLowerCase() === normalizedAddress);
                         if (isShareHolder) return true;
                    }
                    const owner = vault.owner || vault.Account || vault.Owner;
                    return String(owner || '').toLowerCase() === normalizedAddress;
               });
               return this.vaultUtilService.vaultItemsForDeposit(holderVaults);
          }
     }

     public selectedVaultItem() {
          const selectedId = this.vaultStoreService.selectedVaultId();
          if (!selectedId) return null;

          // First check in dropdown items (which only has existing vaults)
          const items = this.vaultItems();
          let item = items.find(item => item.id === selectedId);

          // If not found, check manually fetched vault
          if (!item) {
               const manuallyFetched = this.vaultStoreService.manuallyFetchedVault();
               if (manuallyFetched) {
                    const vaultId = String(manuallyFetched.index || manuallyFetched.id || '');
                    if (vaultId === selectedId) {
                         const asset = manuallyFetched.Asset || manuallyFetched.SendMax;
                         const amount = this.vaultUtilService.formatVaultAmount(asset, manuallyFetched.AssetsMaximum);
                         const owner = manuallyFetched.owner || manuallyFetched.Account || '';
                         const shortOwner = owner.length > 12 ? `${owner.slice(0, 6)}...${owner.slice(-6)}` : owner;

                         return {
                              id: vaultId,
                              label: `Vault ${vaultId.slice(0, 8)}... - ${amount}`,
                              secondaryLabel: `Owner: ${shortOwner}`,
                              display: `${amount} (${shortOwner})`,
                              detailFields:
                                   this.vaultStoreService.vaultAction() === 'withdraw'
                                        ? [
                                               { label: 'Vault ID', value: vaultId },
                                               { label: 'Vault Owner', value: owner },
                                               { label: 'Deposited by You', value: this.formatSelectedVaultBalance(this.selectedVaultDepositedRaw(manuallyFetched), manuallyFetched.Asset || manuallyFetched.SendMax) },
                                               { label: 'Available to Withdraw', value: this.formatSelectedVaultBalance(this.selectedVaultAvailableBalanceRaw(manuallyFetched), manuallyFetched.Asset || manuallyFetched.SendMax) },
                                          ]
                                        : [],
                         };
                    }
               }
          }

          if (!item) return null;

          const vault = this.getSelectedVault();
          if (this.vaultStoreService.vaultAction() !== 'withdraw' || !vault) return item;

          const existingFields = (item as any).detailFields ?? [];
          const asset = vault.Asset || vault.SendMax;
          return {
               ...item,
               detailFields: [...existingFields, { label: 'Deposited by You', value: this.selectedVaultDepositedBalance() }, { label: 'Available to Withdraw', value: this.selectedVaultAvailableBalanceWithUnit() }],
          };
     }

     public getSelectedVault() {
          const selectedId = this.vaultStoreService.selectedVaultId();
          if (!selectedId) return null;

          // 1. Check existing vaults (owned by this wallet)
          const vaults = this.vaultStoreService.existingVaults();
          let vault = vaults?.find((v: any) => {
               const vaultId = String(v.index || v.id || '');
               return vaultId === selectedId;
          });

          // 2. If not found, check manually fetched vault
          if (!vault) {
               vault = this.vaultStoreService.manuallyFetchedVault();
          }

          // 3. If still not found, check cached vaults
          if (!vault) {
               vault = this.vaultCacheService.getVault(selectedId);
          }

          return vault || null;
     }

     public onVaultSelected(item: SelectItem | null) {
          this.isVaultSelectorTouched.set(true);
          this.isFormDirty.set(true);
          if (!item) {
               this.vaultSearchQuery.set('');
               this.vaultSearchInteracted.set(false);
          }
          this.manualVaultEntry.set(false);
          this.vaultStoreService.setField('manualVaultId', '');

          if (!item?.id) {
               this.vaultStoreService.setField('selectedVaultId', null);
               this.vaultStoreService.setField('selectedVaultSequence', null);
               this.vaultStoreService.setField('vaultAmount', '');
               return;
          }

          // Search in all vaults (not filtered)
          const allVaults = this.vaultStoreService.existingVaults() || [];
          const vault = allVaults.find((v: any) => {
               const vaultId = v.index || v.id;
               return vaultId?.toString() === item.id;
          });

          if (vault) {
               const vaultId = vault.index || vault.id;
               this.vaultStoreService.setField('selectedVaultId', vaultId);
               this.vaultStoreService.setField('selectedVaultSequence', vault.VaultSequence || vault.Sequence);

               // Reset fields
               this.vaultStoreService.setField('vaultAmount', '');
               this.vaultStoreService.setField('destination', '');
          }
     }

     // Getters for selected vault details
     public selectedVaultOwner(): string {
          const vault = this.getSelectedVault();
          return this.walletsUtilService.getDisplayAddress(vault?.owner || vault?.Account || '');
     }

     public selectedVaultTotalAssets(): string {
          const vault = this.getSelectedVault();
          if (!vault) return 'N/A';

          const asset = vault.Asset || vault.SendMax;
          const total = this.toAssetUnits(vault.AssetsTotal || '0', asset);

          if (this.isXrpAsset(asset)) {
               return `${total} XRP`;
          } else if (asset?.mpt_issuance_id) {
               return `${total} MPT`;
          } else if (asset?.currency && asset?.issuer) {
               const currency = this.utilsService.normalizeCurrencyCode(asset.currency);
               return `${total} ${currency}`;
          }
          return total;
     }

     public selectedVaultAvailableBalance(): string {
          const vault = this.getSelectedVault();
          if (!vault) return '0';

          const asset = vault.Asset || vault.SendMax;
          const shareId = vault.shareMPTID || '';
          const heldShareMpt = shareId ? this.mptStoreService.existingMpts().find((mpt: any) => [mpt.mpt_issuance_id, mpt.MPTokenIssuanceID, mpt.id].some(id => id && String(id) === String(shareId))) : null;
          const available = vault.isParticipating === true ? (vault.mySharesBalance ?? heldShareMpt?.MPTAmount ?? heldShareMpt?.balance ?? heldShareMpt?.amount ?? '0') : (vault.AssetsAvailable ?? parseFloat(vault.AssetsTotal || '0') - parseFloat(vault.AssetsWithdrawn || '0'));
          return this.toAssetUnits(available, asset);
     }

     public selectedVaultDepositedBalance(): string {
          const vault = this.getSelectedVault();
          if (!vault) return '0';
          return this.formatSelectedVaultBalance(this.selectedVaultDepositedRaw(vault), vault.Asset || vault.SendMax);
     }

     public selectedVaultAvailableBalanceWithUnit(): string {
          const vault = this.getSelectedVault();
          if (!vault) return '0';
          return this.formatSelectedVaultBalance(this.selectedVaultAvailableBalanceRaw(vault), vault.Asset || vault.SendMax);
     }

     private selectedVaultDepositedRaw(vault: any): string {
          const currentAddress = (this.walletManagerService.getSelectedWallet()?.classicAddress || this.walletManagerService.getSelectedWallet()?.address || '').toLowerCase();
          if (vault.isParticipating === true) {
               return String(vault.mySharesBalance ?? vault.myShareMpt?.MPTAmount ?? vault.myShareMpt?.balance ?? vault.myShareMpt?.amount ?? '0');
          }

          const shares = Array.isArray(vault.Shares) ? vault.Shares : [];
          const matchingShare = shares.find((share: any) => String(share.Account || share.Holder || '').toLowerCase() === currentAddress);
          return String(matchingShare?.MPTAmount ?? matchingShare?.Amount ?? matchingShare?.Assets ?? '0');
     }

     private selectedVaultAvailableBalanceRaw(vault: any): string {
          const asset = vault.Asset || vault.SendMax;
          const shareId = vault.shareMPTID || vault.ShareMPTID || '';
          const heldShareMpt = shareId ? this.mptStoreService.existingMpts().find((mpt: any) => [mpt.mpt_issuance_id, mpt.MPTokenIssuanceID, mpt.id].some(id => id && String(id) === String(shareId))) : null;
          return String(vault.isParticipating === true ? (vault.mySharesBalance ?? heldShareMpt?.MPTAmount ?? heldShareMpt?.balance ?? heldShareMpt?.amount ?? '0') : (vault.AssetsAvailable ?? Math.max(0, parseFloat(vault.AssetsTotal || '0') - parseFloat(vault.AssetsWithdrawn || '0')).toString()));
     }

     private formatSelectedVaultBalance(raw: string, asset: any): string {
          const amount = this.toAssetUnits(raw, asset);
          if (this.isXrpAsset(asset)) return `${amount} XRP`;
          if (asset?.mpt_issuance_id) return `${amount} MPT`;
          if (asset?.currency && asset?.issuer) {
               return `${amount} ${this.utilsService.normalizeCurrencyCode(asset.currency)}`;
          }
          return amount;
     }

     public selectedVaultBalanceLabel(): string {
          return this.getSelectedVault()?.isParticipating === true ? 'Your Vault Balance' : 'Available Balance';
     }

     private isXrpAsset(asset: any): boolean {
          return asset === 'XRP' || asset?.currency === 'XRP';
     }

     // Vault totals for XRP are stored in drops, while users enter XRP.
     private toAssetUnits(raw: string | number, asset: any): string {
          const value = String(raw ?? '0');
          if (!this.isXrpAsset(asset)) return value;
          const drops = Number(value);
          if (!Number.isFinite(drops)) return value;
          return String(xrpl.dropsToXrp(Math.trunc(drops).toString()));
     }

     public selectedVaultMaximumAmount(): string {
          const vault = this.getSelectedVault();
          if (!vault) return 'N/A';

          const asset = vault.Asset || vault.SendMax;
          const max = this.toAssetUnits(vault.AssetsMaximum || '0', asset);

          if (this.isXrpAsset(asset)) {
               return `${max} XRP`;
          } else if (asset?.mpt_issuance_id) {
               return `${max} MPT`;
          } else if (asset?.currency && asset?.issuer) {
               const currency = this.utilsService.normalizeCurrencyCode(asset.currency);
               return `${max} ${currency}`;
          }
          return max;
     }

     public selectedVaultAvailableSpace(): string {
          const vault = this.getSelectedVault();
          if (!vault) return '0';

          const max = parseFloat(vault.AssetsMaximum || '0');
          // A maximum of 0 means the vault has no cap
          if (!max) return 'Unlimited';

          const total = parseFloat(vault.AssetsTotal || '0');
          return this.toAssetUnits(max - total, vault.Asset || vault.SendMax);
     }

     public getAssetType(): string {
          const vault = this.getSelectedVault();
          return this.vaultUtilService.getAssetType(vault);
          // if (!vault) return 'Unknown';
          // const asset = vault.Asset || vault.SendMax;
          // if (!asset) return 'Unknown';
          // if (asset?.currency === 'XRP') return 'XRP';
          // if (asset?.mpt_issuance_id) return 'MPT';
          // if (asset?.currency && asset?.issuer) return 'IOU';
          // if (typeof asset === 'string') return 'XRP';
          // return 'Unknown';
     }

     public getAssetDetails(): { currency: string; issuer: string; mptId: string } {
          const vault = this.getSelectedVault();
          return this.vaultUtilService.getAssetDetails(vault);
          // if (!vault) return { currency: '', issuer: '', mptId: '' };
          // const asset = vault.Asset || vault.SendMax;
          // if (!asset) return { currency: '', issuer: '', mptId: '' };
          // if (asset?.currency === 'XRP') {
          //      return { currency: 'XRP', issuer: '', mptId: '' };
          // }
          // if (asset?.mpt_issuance_id) {
          //      return { currency: 'MPT', issuer: '', mptId: asset.mpt_issuance_id };
          // }
          // if (asset?.currency && asset?.issuer) {
          //      return { currency: this.utilsService.normalizeCurrencyCode(asset.currency), issuer: asset.issuer, mptId: '' };
          // }
          // return { currency: '', issuer: '', mptId: '' };
     }

     get withdrawMode(): 'assets' | 'shares' {
          return this.vaultStoreService.withdrawMode();
     }
     set withdrawMode(v: 'assets' | 'shares') {
          this.vaultStoreService.setField('withdrawMode', v);
     }
     get credentialIdsText(): string {
          return this.vaultStoreService.credentialIds().join(',');
     }
     set credentialIdsText(v: string) {
          this.vaultStoreService.setField(
               'credentialIds',
               v
                    .split(',')
                    .map(x => x.trim())
                    .filter(Boolean)
          );
     }
     get destinationTagText(): string {
          return this.vaultStoreService.destinationTag();
     }
     set destinationTagText(v: string) {
          this.vaultStoreService.setField('destinationTag', v);
     }

     // Form field accessors
     get vaultAmount() {
          return this.vaultStoreService.vaultAmount();
     }

     set vaultAmount(value: string) {
          this.isAmountTouched.set(true);
          this.isFormDirty.set(true);
          this.vaultStoreService.setField('vaultAmount', value);
     }

     // Handle destination change locally
     public onDestinationChange(item: SelectItem | null) {
          this.isDestinationTouched.set(true);
          this.isFormDirty.set(true);

          if (!item) {
               this.vaultStoreService.setField('destination', '');
               this.vaultViewModelService.selectedDestinationAddress.set('');
               this.destinationChange.emit(null);
               return;
          }

          const addr = item?.id || '';
          this.vaultStoreService.setField('destination', addr);
          this.vaultViewModelService.selectedDestinationAddress.set(addr);
          this.destinationChange.emit(item);
     }

     // Update the search query
     public onSearchQueryChange(query: string) {
          this.vaultViewModelService.destinationSearchQuery.set(query);
          this.searchQueryChange.emit(query);
     }

     // Amount validation
     isAmountValid(): boolean {
          const amount = this.vaultAmount;
          if (!amount) return false;
          return !this.amountValidatorService.isVaultAmountInvalid('vaultAmount');
     }

     isAmountInvalid(): boolean {
          const amount = this.vaultAmount;
          if (!amount) return false;
          return this.amountValidatorService.isVaultAmountInvalid('vaultAmount');
     }

     onDestinationValidationChange(isValid: boolean) {
          this.isDestinationValid.set(isValid);
          if (isValid) {
               this.isDestinationTouched.set(true);
          }
     }

     get destinationItems() {
          return this.vaultViewModelService.destinationItems();
     }

     get selectedDestinationItem() {
          return this.vaultViewModelService.selectedDestinationItem();
     }

     public onDestinationItemSelected(item: SelectItem | null) {
          if (!item) {
               this.vaultStoreService.setField('destination', '');
               this.vaultViewModelService.selectedDestinationAddress.set('');
               return;
          }

          const addr = item.id;
          if (addr && xrpl.isValidAddress(addr)) {
               this.vaultStoreService.setField('destination', addr);
               this.vaultViewModelService.selectedDestinationAddress.set(addr);
               this.destinationChange.emit(item);
          }
     }

     async authorizeMpt() {
          if (this.isAuthorizingMpt()) return;

          const selectedVault = this.getSelectedVault();
          if (!selectedVault) {
               // this.toastService.error('Select a vault before authorizing an MPT.', AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError('Select a vault before authorizing an MPT.');
               return;
          }

          const asset = selectedVault.Asset || selectedVault.SendMax;
          if (!asset?.mpt_issuance_id) {
               // this.toastService.error('The selected vault does not have an MPT asset.', AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError('The selected vault does not have an MPT asset.');
               return;
          }
          if (this.isCurrentWalletMptIssuer()) {
               // this.toastService.error('The MPT issuer cannot hold its own issuance. Select a different holder wallet to authorize it.', AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError('The MPT issuer cannot hold its own issuance. Select a different holder wallet to authorize it.');
               return;
          }

          this.isAuthorizingMpt.set(true);
          try {
               const wallet = this.walletManagerService.getSelectedWallet();
               if (!wallet) {
                    // this.toastService.error('No wallet selected', AppConstants.TOAST.ERROR);
                    this.txUiService.reportValidationError('No wallet selected');
                    return;
               }
               const env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
               });
               const client = env?.client;
               const accountInfo = env?.accountInfo;
               const fee = env?.fee;
               const ledgerInfo = env?.ledgerInfo;
               const serverInfo = env?.serverInfo;
               if (!client || !accountInfo || typeof fee !== 'string' || !fee || !ledgerInfo?.lastIndex || !serverInfo?.result?.info) {
                    throw new Error('Required XRPL network data is missing for MPT authorization.');
               }

               const preFetchedEnv = {
                    client,
                    accountInfo,
                    accountObjects: env.accountObjects,
                    fee,
                    currentLedger: env.currentLedger ?? ledgerInfo.lastIndex,
                    ledgerInfo,
                    serverInfo,
                    wallet: env.wallet,
               };
               const config = {
                    mpt: {
                         ...this.mptStoreService.getAll(),
                         mptIssuanceId: asset.mpt_issuance_id,
                         authAction: 'authorize' as const,
                         destination: '',
                    },
                    account: this.accountConfiguratorStoreService.getAll(),
                    txOptions: this.xrplTxOptionsStore.getAll(),
                    wallet,
                    preFetchedEnv,
                    extra: {},
               };
               const result = await this.mptOrchestratorService.executeMptTx('authorizeMpt', config);
               if (!result.success) {
                    // this.toastService.error(result.error || 'Failed to authorize this MPT.', AppConstants.TOAST.ERROR);
                    this.txUiService.reportValidationError(result.error || 'Failed to authorize this MPT.');
                    return;
               }

               if (!this.xrplTxOptionsStore.isSimulateEnabled()) {
                    await this.checkMptAuthorizationStatus();
               }
          } catch (error) {
               console.error('Failed to authorize MPT:', error);
               // this.toastService.error(error instanceof Error ? error.message : 'Failed to authorize MPT.', AppConstants.TOAST.ERROR);
               this.txUiService.reportValidationError(error instanceof Error ? error.message : 'Failed to authorize MPT.');
          } finally {
               this.isAuthorizingMpt.set(false);
          }
     }

     async validateMptAuthorization(client: xrpl.Client): Promise<boolean> {
          const selectedVault = this.getSelectedVault();
          if (!selectedVault) return false;

          const asset = selectedVault.Asset || selectedVault.SendMax;

          // Check if the asset is an MPT
          if (!asset?.mpt_issuance_id) {
               // Not an MPT - no authorization needed
               return true;
          }

          const mptIssuanceId = asset.mpt_issuance_id;
          const currentAddress = this.currentAddress();

          // Check if the wallet is authorized to hold this MPT
          return await this.vaultUtilService.checkMptAuthorization(client, mptIssuanceId, currentAddress);
     }

     async checkMptAuthorizationStatus() {
          const selectedVault = this.getSelectedVault();
          if (!selectedVault) return;

          const asset = selectedVault.Asset || selectedVault.SendMax;
          if (!asset?.mpt_issuance_id) {
               this.isMptAuthorized.set(null);
               return;
          }

          if (this.isCurrentWalletMptIssuer()) {
               this.isMptAuthorized.set(false);
               return;
          }

          try {
               const client = await this.xrplService.getClient(); // Get client
               const authorized = await this.vaultUtilService.checkMptAuthorization(client, asset.mpt_issuance_id, this.currentAddress());
               this.isMptAuthorized.set(authorized);
          } catch (error) {
               console.error('Failed to check MPT authorization:', error);
               this.isMptAuthorized.set(false);
          }
     }

     isCurrentWalletMptIssuer(): boolean {
          const selectedVault = this.getSelectedVault();
          const asset = selectedVault?.Asset || selectedVault?.SendMax;
          if (!asset?.mpt_issuance_id) return false;

          const issuerAddress = this.mptUtilService.getIssuerFromMptId(asset.mpt_issuance_id);
          const walletAddress = this.currentAddress() || this.walletManagerService.getSelectedWallet()?.classicAddress || '';
          return !!issuerAddress && issuerAddress === walletAddress;
     }

     // Validation
     closedEndedVaultDateError = computed(() => {
          this.nowTick();
          const selectedVault = this.getSelectedVault();
          if (!selectedVault) return '';
          const dateError = this.vaultUtilService.validateClosedEndedVaultAction(selectedVault, this.vaultStoreService.vaultAction()) || '';
          if (!dateError) return '';

          const action = this.vaultStoreService.vaultAction();
          const ledgerVault = selectedVault.result?.vault ?? selectedVault;
          const phaseDate = action === 'withdraw' ? (ledgerVault.RedemptionDate ?? ledgerVault.redemptionDate) : (ledgerVault.SubscriptionDate ?? ledgerVault.subscriptionDate);
          if (phaseDate === undefined || phaseDate === null) return dateError;

          const countdown = this.countdownToRipple(Number(phaseDate));
          return countdown ? `${dateError} Time remaining: ${countdown}.` : dateError;
     });

     countdownToRipple(seconds: number): string {
          this.nowTick();
          const remaining = seconds - (Math.floor(this.nowTick() / 1000) - this.rippleEpochOffset);
          if (remaining <= 0) return '';
          if (remaining < 60) return `${remaining}s`;

          const minutes = Math.floor(remaining / 60);
          const secondsInMinute = remaining % 60;
          if (minutes < 60) return secondsInMinute ? `${minutes}m ${secondsInMinute}s` : `${minutes}m`;

          const hours = Math.floor(minutes / 60);
          const remainingMinutes = minutes % 60;
          if (hours < 24) return remainingMinutes ? `${hours}h ${remainingMinutes}m` : `${hours}h`;

          const days = Math.floor(hours / 24);
          const remainingHours = hours % 24;
          return remainingHours ? `${days}d ${remainingHours}h` : `${days}d`;
     }

     canDepositWithdraw = computed(() => {
          const hasVaultSelected = !!this.vaultStoreService.selectedVaultId();
          if (!hasVaultSelected) return false;
          if (this.closedEndedVaultDateError()) return false;

          const amount = this.vaultStoreService.vaultAmount();
          if (!amount || amount.trim().length === 0) return false;

          if (this.amountValidatorService.isVaultAmountInvalid('vaultAmount')) {
               return false;
          }

          const action = this.vaultStoreService.vaultAction();
          const amountNum = parseFloat(amount);

          if (action === 'deposit') {
               // For deposit, no holder needed - the sender is the holder
               // Check if amount exceeds available space
               const availableSpace = parseFloat(this.selectedVaultAvailableSpace());
               if (!isNaN(availableSpace) && amountNum > availableSpace) {
                    return false;
               }
          } else {
               // For withdrawal, destination is optional (defaults to the sender) but must be valid if provided
               if (this.vaultStoreService.destination() && !this.isDestinationValid()) return false;
               if (this.txUiService.wantsOptions() && this.optionsErrors().length > 0) return false;

               // Check if amount exceeds available balance
               const availableBalance = parseFloat(this.selectedVaultAvailableBalance());
               if (!isNaN(availableBalance) && amountNum > availableBalance) {
                    return false;
               }
          }

          return true;
     });

     // Updated validation with touched/dirty state
     validationErrorMessages = computed(() => {
          const errors: string[] = [];

          const manualVaultId = this.vaultStoreService.manualVaultId()?.trim() ?? '';
          if (manualVaultId) {
               if (this.vaultFetchError()) {
                    errors.push(this.vaultFetchError()!);
               } else if (this.isVaultIdInvalid()) {
                    errors.push('Vault ID must be hexadecimal and at least 10 characters.');
               }
          }

          if (this.vaultSearchInteracted() && this.vaultSearchQuery() && !this.isVaultSearchValid()) {
               errors.push('No matching vault found.');
          }

          const dateError = this.closedEndedVaultDateError();
          if (dateError) errors.push(dateError);

          const amount = this.vaultStoreService.vaultAmount();
          if (amount && amount.trim().length > 0) {
               const action = this.vaultStoreService.vaultAction();
               const amountNum = parseFloat(amount);

               if (action === 'deposit') {
                    const availableSpace = parseFloat(this.selectedVaultAvailableSpace());
                    if (!isNaN(availableSpace) && amountNum > availableSpace) {
                         errors.push(`Amount exceeds available space of ${this.selectedVaultAvailableSpace()}.`);
                    }
               } else {
                    const availableBalance = parseFloat(this.selectedVaultAvailableBalance());
                    if (!isNaN(availableBalance) && amountNum > availableBalance) {
                         errors.push(`Amount exceeds available balance of ${this.selectedVaultAvailableBalance()}.`);
                    }
               }
          }

          // Required-field messages are shown even before submit so a disabled Deposit/Withdraw button is explained.

          // Only show vault selection error if touched
          if (!this.vaultStoreService.selectedVaultId()) {
               errors.push('Please select a vault.');
          }

          // Only show amount errors if touched
          if (this.vaultStoreService.selectedVaultId()) {
               const amount = this.vaultStoreService.vaultAmount();
               if (!amount || amount.trim().length === 0) {
                    errors.push('Please enter an amount.');
               } else if (this.amountValidatorService.isVaultAmountInvalid('vaultAmount')) {
                    errors.push('Invalid amount format.');
               }
          }

          // Only show destination errors if touched and action is withdraw
          if ((this.isDestinationTouched() || this.showValidationErrors()) && this.vaultStoreService.vaultAction() === 'withdraw') {
               if (this.vaultStoreService.destination() && !this.isDestinationValid()) {
                    errors.push('Please enter a valid destination address.');
               }
          }

          if (this.txUiService.wantsOptions() && this.vaultStoreService.vaultAction() === 'withdraw') {
               errors.push(...this.optionsErrors());
          }

          return errors;
     });

     hasValidationErrors = computed(() => this.validationErrorMessages().length > 0);

     // Toggle helper methods
     toggleActionHelper() {
          this.showVaultActionHelper.set(!this.showVaultActionHelper());
     }

     toggleVaultSelectorHelper() {
          this.showVaultSelectorHelper.set(!this.showVaultSelectorHelper());
     }

     toggleAmountHelper() {
          this.showVaultAmountHelper.set(!this.showVaultAmountHelper());
     }

     toggleDestinationHelper() {
          this.showVaultDestinationHelper.set(!this.showVaultDestinationHelper());
     }

     clearField(field: 'vaultAmount' | 'vaultAction') {
          if (field === 'vaultAmount') {
               this.vaultStoreService.setField('vaultAmount', '');
          } else if (field === 'vaultAction') {
               this.vaultStoreService.setField('vaultAction', 'deposit');
          }
     }

     // Reset validation state when component initializes or tab changes
     resetValidationState() {
          this.isVaultSelectorTouched.set(false);
          this.isAmountTouched.set(false);
          this.isDestinationTouched.set(false);
          this.isFormDirty.set(false);
          this.isActionSelected.set(false);
          this.manualVaultEntry.set(false);
     }
}

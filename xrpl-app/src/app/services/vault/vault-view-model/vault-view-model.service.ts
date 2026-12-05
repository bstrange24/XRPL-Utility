import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { AnyVaultDisplayItem, VaultActionTypes, VaultInfoData } from '../../../components/vault/constants/vault.types';
import { ChecksStoreService } from '../../checks/checks-store/checks-store.service';
import { CheckUtilService } from '../../checks/checks-util/check-util.service';
import { CurrencyStoreService } from '../../currency/currency-store/currency-store.service';
import { MptStoreService } from '../../mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../mpt/mpt-util/mpt-util.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../trustlines/trustline-currency/trustline-currency.service';
import { TrustlineStoreService } from '../../trustlines/trustline-store/trustline-store.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { XrplTxOptionsStore } from '../../../components/shared/stores/xrpl-tx-options.store';
import { AcccountDataService } from '../../account-data/acccount-data.service';
import { TransactionDropdownService } from '../../transaction-dropdown/transaction-dropdown.service';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { CopyUtilService } from '../../utils/copy-util/copy-util.service';
import { DownloadUtilService } from '../../utils/download-util/download-util.service';
import { ToastService } from '../../utils/toast/toast.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { SelectItem } from '../../shared/destination-dropdown/destination-dropdown.service';
import * as xrpl from 'xrpl';
import { VaultStoreService } from '../vault-store/vault-store.service';
import { VaultCacheService } from '../vault-cache/vault-cache.service';
import { XrplCacheService } from '../../xrpl-cache/xrpl-cache.service';
import { LoanBrokerStoreService } from '../../loan-broker/loan-broker-store/loan-broker-store.service';
import { VaultUtilService } from '../vault-util/vault-util.service';

@Injectable({
     providedIn: 'root',
})
export class VaultViewModelService {
     public readonly checksStoreService = inject(ChecksStoreService);
     public readonly checkUtilService = inject(CheckUtilService);
     public readonly utilsService = inject(UtilsService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly copyUtilService = inject(CopyUtilService);
     public readonly toastService = inject(ToastService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly xrplTransactionService = inject(XrplTransactionService);
     public readonly txEnvironmentService = inject(TxEnvironmentService);
     public readonly transactionDropdownService = inject(TransactionDropdownService);
     public readonly acccountDataService = inject(AcccountDataService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly trustlineStoreService = inject(TrustlineStoreService);
     public readonly mptUtilService = inject(MptUtilService);
     public readonly mptStoreService = inject(MptStoreService);
     public readonly vaultStoreService = inject(VaultStoreService);
     public readonly vaultCacheService = inject(VaultCacheService);
     private readonly xrplCacheService = inject(XrplCacheService);
     private readonly loanBrokerStoreService = inject(LoanBrokerStoreService);
     public readonly vaultUtilService = inject(VaultUtilService);

     readonly selectedDestinationAddress = signal<string>('');
     readonly destinationSearchQuery = signal<string>('');
     readonly activeTab = signal<VaultActionTypes>('createVault');

     // Build destination computed signals once here using TransactionDropdownService
     private readonly _allDestinations = this.transactionDropdownService.allDestinations(this.transactionDropdownService.customDestinations);
     private readonly _destinationMap = this.transactionDropdownService.destinationMap(this._allDestinations);
     private readonly _destinationItems = this.transactionDropdownService.destinationItems(this._allDestinations);
     private readonly _selectedDestinationItem = this.transactionDropdownService.selectedDestinationItem(this.selectedDestinationAddress, this._destinationMap, this._destinationItems);

     constructor() {
          effect(() => {
               const info = this.infoData();
               console.log('Info data changed:', info?.vaultCount, info?.vaultsToShow?.length);
          });
     }

     // Unwrapped accessors for templates
     destinationItems() {
          return this._destinationItems();
     }

     selectedDestinationItem() {
          return this._selectedDestinationItem();
     }

     destinationSearchQuery_value() {
          return this.destinationSearchQuery();
     }

     currencyItems = this.trustlineCurrencyService.currencyItems;
     issuerItems = this.trustlineCurrencyService.issuerItems;
     currencyBalanceField = this.currencyStoreService.balance();
     selectedIssuerAddress = computed(() => this.currencyStoreService.issuer());

     // Selected currency
     selectedCurrencyItem = computed(() => {
          const code = this.currencyStoreService.currency();
          if (!code) return null;
          return this.trustlineCurrencyService.currencyItems().find(item => item.id === code) || null;
     });

     // Selected issuer
     selectedIssuerItem = computed(() => {
          const addr = this.currencyStoreService.issuer();
          if (!addr) return null;
          return this.issuerItems().find(item => item.id === addr) || null;
     });

     readonly currentWalletData = computed(() => {
          const currentAddr = this.walletManagerService.getSelectedWallet()?.address;
          if (!currentAddr) return null;

          const wallet = this.walletManagerService.wallets().find(w => w.address === currentAddr);
          if (!wallet?.address) return null;

          return {
               address: wallet.address,
               name: wallet.name || wallet.address.slice(0, 10) + '...',
          };
     });

     readonly explorerLinks = computed(() => {
          const tab = this.activeTab();
          if (tab !== 'createVault') return null;

          const wallet = this.currentWalletData();
          if (!wallet) return null;

          const base = this.txUiService.explorerUrl();
          const addr = wallet.address;

          const links: string[] = [];

          if (this.trustlineStoreService.existingIOUs().length > 0) {
               links.push(`<a href="${base}account/${addr}/tokens" target="_blank" rel="noopener" class="xrpl-win-link">View IOUs</a>`);
          }
          if (this.mptStoreService.existingMpts().length > 0) {
               links.push(`<a href="${base}account/${addr}/mpts/owned" target="_blank" rel="noopener" class="xrpl-win-link">View MPTs</a>`);
          }

          return links.length > 0 ? links.join(' | ') : null;
     });

     readonly infoData = computed((): VaultInfoData | null => {
          const wallet = this.currentWalletData();
          if (!wallet) return null;

          const existingVaults = this.vaultStoreService.existingVaults() || [];
          const activeTab = this.activeTab();
          console.log('Computing infoData, vaults count:', existingVaults.length);
          console.log('Computing infoData, activeTab:', activeTab);

          const walletAddress = this.currentWalletData()?.address || '';
          const ownedVaults = (this.vaultStoreService.existingVaults() || []).filter(vault => vault.isOwned !== false && vault.isParticipating !== true && (vault.owner === walletAddress || vault.sender === walletAddress));
          const participatingVaultsFromStore = (this.vaultStoreService.existingVaults() || []).filter(vault => vault.isParticipating === true);
          const allMpts = this.mptStoreService.existingMpts() || [];

          // 1. Enrich owned vaults (Wallet A)
          const enrichedOwned = ownedVaults.map(vault => {
               const shareId = vault.shareMPTID || (vault.currency === 'MPT' ? vault.issuer : null);
               const normalizedShareId = String(shareId || '').toUpperCase();
               const matchingMpt = normalizedShareId
                    ? allMpts.find(m => {
                         const mptId = String(m.MPTIssuanceID || m.MPTokenIssuanceID || m.id || m.mpt_issuance_id || '').toUpperCase();
                         return mptId === normalizedShareId;
                    })
                    : null;
               const shareEntry = (vault.Shares || []).find((share: any) =>
                    String(share.Holder || share.Account || share.Owner || '').toLowerCase() === walletAddress.toLowerCase());
               const sharesFromVault = shareEntry
                    ? String(shareEntry.MPTAmount || shareEntry.Amount || shareEntry.balance || shareEntry.Balance || '0')
                    : null;

               return {
                    ...vault,
                    myShareMpt: matchingMpt,
                    mySharesBalance: sharesFromVault ?? matchingMpt?.MPTAmount ?? matchingMpt?.balance ?? matchingMpt?.amount ?? '0',
                    isOwned: true,
               } as AnyVaultDisplayItem;
          });

          // Shares of vaults the wallet owns are already represented by the owned vault entry.
          // Resolved participant vaults come from held share MPT issuances.
          const allVaultsToShow = [...enrichedOwned, ...participatingVaultsFromStore];
          const vaultsToShow = this.getVaultsForTab(allVaultsToShow, activeTab);

          console.log('Owned vaults:', enrichedOwned.length);
          console.log('Total vaultsToShow:', allVaultsToShow.length);

          return {
               walletName: wallet.name,
               vaultCount: vaultsToShow.length,
               ownedCount: enrichedOwned.length,
               participatingCount: participatingVaultsFromStore.length,
               vaultsToShow,
               mpts: allMpts,
               links: this.explorerLinks(),
               activeTab: this.activeTab(),
          };
     });

     private getVaultsForTab(vaults: any[], tab: VaultActionTypes): AnyVaultDisplayItem[] {
          const currentAddress = this.currentWalletData()?.address;
          if (!currentAddress) return [];

          switch (tab) {
               case 'createVault':
                    // Create-tab users can see participating vaults, but owner-only actions
                    // remain guarded by the Create tab and vault ownership checks.
                    return vaults.filter(v => v.isOwned === true || v.isParticipating === true);
               case 'deleteVault':
               case 'modifyVault':
               case 'clawbackVault':
                    // Only vaults this wallet actually created/owns
                    return vaults.filter(v => v.isOwned === true && (v.owner === currentAddress || v.sender === currentAddress));

               default:
                    // For all other tabs (main view, deposit, withdraw, etc.)
                    // Show BOTH: vaults I own + vaults where I hold shares
                    return vaults.filter(v => v.isOwned === true || v.isParticipating === true);
          }
     }

     readonly safeWarningMessage = computed(() => this.txUiService.warningMessage?.replaceAll('<', '&lt;').replaceAll('>', '&gt;') ?? '');
     mptItems = computed(() => this.mptUtilService.computeMptItems(this.mptStoreService.existingMpts()));
     selectedMptItem = computed(() => this.mptUtilService.computeSelectedMptItem(this.mptItems(), this.mptStoreService.mptIssuanceId()));

     public async resolveParticipatingVaults(env: any): Promise<void> {
          const walletAddress = this.currentWalletData()?.address;
          if (!walletAddress || !env?.client) return;

          const mpts = this.mptStoreService.existingMpts() || [];
          const participantVaults: AnyVaultDisplayItem[] = [];
          const participantBrokers: any[] = [];

          for (const mpt of mpts as any[]) {
               const issuanceId = String(mpt.mpt_issuance_id || mpt.MPTIssuanceID || mpt.id || '');
               const balance = String(mpt.MPTAmount || mpt.balance || mpt.amount || '0');
               if (!issuanceId || /^[-+]?0(?:\.0+)?$/.test(balance.trim())) continue;

               try {
                    let pseudoAccount = mpt.Issuer ? String(mpt.Issuer) : '';
                    if (!pseudoAccount || pseudoAccount === 'Unknown') {
                         const issuanceResult = await env.client.request({
                              command: 'ledger_entry',
                              mpt_issuance: issuanceId,
                              ledger_index: 'validated',
                         } as any);
                         const issuance = (issuanceResult as any)?.result?.node;
                         pseudoAccount = String(issuance?.Issuer || issuance?.Account || '');
                    }
                    if (!pseudoAccount) continue;

                    const pseudoObjects = await this.xrplCacheService.getAccountObjects(env.client, String(pseudoAccount), true);
                    const pseudoObjectItems = ((pseudoObjects as any).result?.account_objects ?? []) as any[];
                    const vaultObject = pseudoObjectItems.find((object: any) => object.LedgerEntryType === 'Vault' && String(object.ShareMPTID ?? '') === issuanceId);
                    let vaultId = vaultObject?.index || vaultObject?.id;
                    if (!vaultId) {
                         const pseudoAccountInfo = await this.xrplCacheService.getAccountInfo(String(pseudoAccount), true);
                         vaultId = (pseudoAccountInfo as any)?.result?.account_data?.VaultID;
                    }
                    if (!vaultId) continue;

                    const resolvedVault = await this.vaultUtilService.getVaultById(env.client, String(vaultId));
                    if (!resolvedVault) continue;

                    participantVaults.push({
                         ...resolvedVault,
                         isOwned: false,
                         isParticipating: true,
                         myShareMpt: mpt,
                         mySharesBalance: balance,
                         shareMPTID: issuanceId,
                         id: String(vaultId),
                         index: String(vaultId),
                    } as AnyVaultDisplayItem);

                    const vaultOwner = String(resolvedVault.owner || resolvedVault.Account || '');
                    let brokerObjectItems = pseudoObjectItems;
                    if (vaultOwner && vaultOwner !== String(pseudoAccount)) {
                         const ownerObjects = await this.xrplCacheService.getAccountObjects(env.client, vaultOwner, true);
                         brokerObjectItems = [...brokerObjectItems, ...(((ownerObjects as any).result?.account_objects ?? []) as any[])];
                    }

                    for (const object of brokerObjectItems) {
                         if (object.LedgerEntryType === 'LoanBroker' && String(object.VaultID ?? '') === String(vaultId)) {
                              const brokerId = String(object.index || object.LoanBrokerID || '');
                              if (brokerId && !participantBrokers.some(broker => broker.index === brokerId || broker.LoanBrokerID === brokerId)) {
                                   participantBrokers.push({
                                        ...object,
                                        id: brokerId,
                                        index: brokerId,
                                        LoanBrokerID: brokerId,
                                        isParticipating: true,
                                        isOwned: false,
                                   });
                              }
                         }
                    }
               } catch (error) {
                    console.warn(`Unable to resolve vault participation for MPT ${issuanceId}:`, error);
               }
          }

          const currentVaults = this.vaultStoreService.existingVaults() || [];
          const ownedVaults = currentVaults.filter(vault => vault.isOwned !== false && vault.isParticipating !== true);
          const ownedVaultIds = new Set(ownedVaults.map(vault => String(vault.id || vault.index || '')).filter(Boolean));
          const uniqueParticipants = participantVaults.filter((participant, index, all) => {
               const participantId = String(participant.id || participant.index || '');
               if (!participantId || ownedVaultIds.has(participantId)) return false;
               return all.findIndex(other => String(other.id || other.index || '') === participantId) === index;
          });
          this.vaultStoreService.setField('existingVaults', [...ownedVaults, ...uniqueParticipants]);

          const currentBrokers = this.loanBrokerStoreService.existingBrokers() || [];
          const ownedOrKnown = currentBrokers.filter(broker => broker.isOwned !== false && broker.isParticipating !== true);
          const ownedOrKnownBrokerIds = new Set(ownedOrKnown.map(broker => String(broker.index || broker.id || broker.LoanBrokerID || '')).filter(Boolean));
          const uniqueParticipantBrokers = participantBrokers.filter((participant, index, all) => {
               const participantId = String(participant.index || participant.id || participant.LoanBrokerID || '');
               if (!participantId || ownedOrKnownBrokerIds.has(participantId)) return false;
               return all.findIndex(other => String(other.index || other.id || other.LoanBrokerID || '') === participantId) === index;
          });
          this.loanBrokerStoreService.setField('existingBrokers', [...ownedOrKnown, ...uniqueParticipantBrokers]);
     }

     selectedMPT(item: SelectItem | null) {
          this.mptStoreService.setField('mptIssuanceId', item?.id || '');
     }

     public async refreshMpts(forceRefresh = false): Promise<void> {
          if (!this.currentWalletData()) return;

          try {
               const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
               if (!env?.client) return;

               const walletAddress = this.currentWalletData()?.address;
               if (!walletAddress) return;

               // Option 1: Get MPTs from account_objects (MPTs held by the wallet)
               const response = await this.xrplCacheService.getMptTokens(env.client, walletAddress, '', true);

               const mptokens = response.result.account_objects || [];

               // Map MPTs to a consistent format
               const formattedMpts = mptokens.map((mpt: any) => ({
                    ...mpt,
                    id: mpt.MPTIssuanceID || mpt.mpt_issuance_id || mpt.id,
                    issuanceId: mpt.MPTIssuanceID || mpt.mpt_issuance_id || mpt.id,
                    balance: mpt.MPTAmount || mpt.balance || '0',
                    Account: mpt.Account || walletAddress,
                    owner: mpt.Account || walletAddress,
               }));

               // Also get MPTs from account objects for vaults (if needed)
               // This gets MPTs that the wallet has issued (as opposed to held)
               let issuedMpts: any[] = [];
               if (env.accountObjects) {
                    issuedMpts = (await this.mptUtilService.getMpts(env.accountObjects, walletAddress)) || [];
               }

               // Combine both sources, avoiding duplicates
               const allMpts = [...formattedMpts];
               issuedMpts.forEach((mpt: any) => {
                    const id = mpt.MPTIssuanceID || mpt.mpt_issuance_id || mpt.id;
                    const exists = allMpts.some((existing: any) => existing.MPTIssuanceID === id || existing.mpt_issuance_id === id || existing.id === id);
                    if (!exists) {
                         allMpts.push(mpt);
                    }
               });

               // Log what we found
               console.log('Total MPTs found:', allMpts.length);
               console.log(
                    'Share MPTs (with VaultID):',
                    allMpts.filter(m => m.VaultID || m.vault_id || m.VaultSequence)
               );

               this.mptStoreService.setField('existingMpts', allMpts);
               await this.resolveParticipatingVaults(env);
          } catch (error) {
               console.error('refreshMpts failed', error);
          }
     }

     metadataByteLength = computed(() => {
          const meta = this.mptStoreService.metaData().trim();
          if (!meta) return 0;

          try {
               // Convert to hex (same as xrpl.convertStringToHex does)
               const hex = xrpl.convertStringToHex(meta);
               return hex.length / 2; // hex string: 2 chars = 1 byte
          } catch {
               return 0;
          }
     });

     metadataIsValid = computed(() => {
          return this.metadataByteLength() <= 1024;
     });
}

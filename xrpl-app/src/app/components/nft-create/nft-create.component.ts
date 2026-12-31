import { OnInit, Component, inject, ChangeDetectionStrategy, computed, effect, signal, input, output, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { OverlayModule } from '@angular/cdk/overlay';
import { A11yModule } from '@angular/cdk/a11y';
import * as xrpl from 'xrpl';
import { AppConstants } from '../../core/app.constants';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { WalletManagerService, Wallet } from '../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { DropdownItem } from '../../models/dropdown-item.model';
import { TransactionOptionsComponent } from '../shared/transaction-options/transaction-options.component';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { SelectItem } from '../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { ToastService } from '../../services/utils/toast/toast.service';
import { TrustlineCurrencyService } from '../../services/trustlines/trustline-currency/trustline-currency.service';
import { ActivatedRoute } from '@angular/router';
import { NFT_CREATE_TAB_META, NFT_CREATE_TABS } from './constants/nft-create.ui';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { NftTransactionViewModelService } from '../../services/nft/nft-transaction-view-model/nft-transaction-view-model.service';
import { NFT_CREATE_TAB, NFT_FLAGS_CONFIG } from './constants/nft-create.constants';
import { NftCreateActionTypes, NftCreateTxConfig } from './constants/nft-create.types';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { CreateNftStoreService } from '../../services/nft/nft-store/nft-store.service';
import { NftUtilService } from '../../services/nft/nft-util/nft-util.service';
import { NftCreateSummaryComponent } from './ui-components/nft-create-summary/nft-create-summary.component';
import { NftTransactionOrchestrator } from '../../services/nft/nft-orchestrator/nft-orchestrator.service';
import { NftCreateFieldsComponent } from './tab/nft-create-fields/nft-create-fields.component';
import { NftBurnComponent } from './tab/nft-burn/nft-burn.component';
import { NftModifyComponent } from './tab/nft-modify/nft-modify.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { NftRequirementsInfoComponent } from './ui-components/nft-requirements-info/nft-requirements-info.component';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { TrustlineStoreService } from '../../services/trustlines/trustline-store/trustline-store.service';
import { CurrencyStoreService } from '../../services/currency/currency-store/currency-store.service';
import { TrustlineUtilService } from '../../services/trustlines/trustline-utils/trustline-util.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { FlagSelectorComponent } from '../shared/flag-selector/flag-selector.component';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { XrplService } from '../../services/xrpl-services/xrpl.service';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';

@Component({
     selector: 'app-nft-create',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, ButtonTooltipComponent, LucideAngularModule, OverlayModule, TransactionOptionsComponent, ExecutionTimeDisplayComponent, TransactionPreviewComponent, NftCreateFieldsComponent, NftModifyComponent, NftBurnComponent, WarningMessageComponent, FlagSelectorComponent, ValidationErrorsComponent],
     templateUrl: './nft-create.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateNftComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly trustlineStoreService = inject(TrustlineStoreService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly nftCreateTransactionViewModelService = inject(NftTransactionViewModelService);
     public readonly nftCreateStoreService = inject(CreateNftStoreService);
     public readonly nftUtilService = inject(NftUtilService);
     public readonly nftTransactionOrchestrator = inject(NftTransactionOrchestrator);
     private readonly rightPanelService = inject(RightPanelService);
     public readonly tabs = NFT_CREATE_TABS;
     public readonly tabMeta = NFT_CREATE_TAB_META;
     public readonly nftFlagsConfig = NFT_FLAGS_CONFIG;
     public canCreatNft = signal(false);
     public canModifyNft = signal(false);
     public canBurnNft = signal(false);
     public nftValidationErrors = signal<string[]>([]);
     public readonly submissionErrors = signal<string[]>([]);

     private reportPageError(message: string): void {
          const text = message?.trim() || 'Transaction failed.';
          this.submissionErrors.set([text]);
          this.txUiService.reportValidationError(text);
     }

     private walletAddress(): string {
          const wallet = this.currentWallet();
          return wallet?.classicAddress || wallet?.address || '';
     }

     private nftDataReady(): boolean {
          return this.hasWallets() && !this.isSummaryLoading();
     }

     private findOwnedNft(nftId: string): any {
          const id = (nftId || '').trim().toUpperCase();
          if (!id) return null;
          return this.nftCreateStoreService.existingNfts().find((nft: any) => (nft?.NFTokenID || '').toUpperCase() === id) ?? null;
     }

     isMutableNft(nft: any): boolean {
          return ((nft?.Flags ?? 0) & 0x00000010) !== 0;
     }

     /** The current holder can always burn an NFT, and the listed NFTs are held by this wallet. */
     canBurnNftCard(nft: any): boolean {
          return !!this.walletAddress() && !!nft?.NFTokenID;
     }

     /** Only the issuer or its authorized minter can change the URI, and only when the NFT is mutable. */
     canUpdateNftCard(nft: any): boolean {
          return !!this.walletAddress() && this.isMutableNft(nft);
     }

     nftRoleLabel(nft: any): string {
          const wallet = this.walletAddress();
          if (!wallet || !nft) return '';
          const parts = [nft.Issuer === wallet ? 'Issued by this wallet' : 'Issued by ' + (nft.Issuer || 'another account')];
          parts.push(this.isMutableNft(nft) ? 'Mutable' : 'Not mutable');
          if (((nft.Flags ?? 0) & 0x00000001) !== 0) parts.push('Burnable');
          return parts.join(' · ');
     }

     readonly mutableNfts = computed(() => this.nftCreateStoreService.existingNfts().filter((nft: any) => this.isMutableNft(nft)));
     readonly showUpdateAction = computed(() => !this.nftDataReady() || this.mutableNfts().length > 0);
     readonly showBurnAction = computed(() => !this.nftDataReady() || this.nftCreateStoreService.existingNfts().length > 0);

     readonly nftRoleNotes = computed(() => {
          if (!this.nftDataReady()) return [];
          const notes: string[] = [];
          const all = this.nftCreateStoreService.existingNfts();
          if (this.mutableNfts().length === 0) {
               notes.push(all.length === 0 ? 'Update is hidden because this wallet holds no NFTs. Only the issuer or its authorized minter can change an NFT URI, and only when the NFT was minted as mutable.' : 'Update is hidden because none of the NFTs held by this wallet is mutable. Only the issuer or its authorized minter can change an NFT URI, and only when the NFT was minted as mutable.');
          }
          if (all.length === 0) {
               notes.push('Burn is hidden because this wallet holds no NFTs. The current holder can always burn an NFT, and the issuer or its authorized minter can burn it when it was minted as burnable.');
          }
          return notes;
     });

     /** Reasons the active wallet cannot perform the open operation, based on ledger data. */
     readonly roleValidationErrors = computed(() => {
          if (!this.nftDataReady()) return [];
          const tab = this.nftCreateTransactionViewModelService.activeTab();
          const wallet = this.walletAddress();
          const ids = (this.nftCreateStoreService.nftId() || '').split(',').map((id: string) => id.trim()).filter(Boolean);

          if (tab === 'updateNFTMetadata') {
               if (this.mutableNfts().length === 0) {
                    return [this.nftCreateStoreService.existingNfts().length === 0 ? 'This wallet holds no NFTs to update. Only the issuer or its authorized minter can change an NFT URI, and only when the NFT was minted as mutable.' : 'None of the NFTs held by this wallet is mutable, so none of them can be updated. Only an NFT minted with the Mutable flag can have its URI changed.'];
               }
               if (ids.length !== 1) return [];
               const nft = this.findOwnedNft(ids[0]);
               if (!nft) return [];
               if (!this.isMutableNft(nft)) return ['This NFT is not mutable, so its URI cannot be changed. Only an NFT minted with the Mutable flag can be updated.'];
               return [];
          }

          if (tab === 'burnNft') {
               if (this.nftCreateStoreService.existingNfts().length === 0) {
                    return ['This wallet holds no NFTs to burn. The current holder can always burn an NFT, and the issuer or its authorized minter can burn it when it was minted as burnable.'];
               }
               const notOwned = ids.filter((id: string) => /^[0-9A-Fa-f]{64}$/.test(id) && !this.findOwnedNft(id));
               if (notOwned.length > 0) {
                    return [`These NFTs are not held by this wallet: ${notOwned.join(', ')}. The holder can always burn an NFT. The issuer or its authorized minter can burn an NFT it does not hold only when it is burnable, and this form cannot name that holder.`];
               }
               return [];
          }

          return [];
     });

     readonly roleNotices = computed(() => {
          if (!this.nftDataReady()) return [];
          if (this.nftCreateTransactionViewModelService.activeTab() !== 'updateNFTMetadata') return [];
          const ids = (this.nftCreateStoreService.nftId() || '').split(',').map((id: string) => id.trim()).filter(Boolean);
          if (ids.length !== 1) return [];
          const nft = this.findOwnedNft(ids[0]);
          if (!nft || !this.isMutableNft(nft)) return [];
          if (nft.Issuer && nft.Issuer !== 'N/A' && nft.Issuer !== this.walletAddress()) {
               return ['This wallet holds this NFT but did not issue it. Only the issuer or its authorized minter can change the URI, so the update fails unless this wallet is the authorized minter.'];
          }
          return [];
     });

     readonly displayedValidationErrors = computed(() => [...new Set([...this.nftValidationErrors(), ...this.roleValidationErrors(), ...this.submissionErrors()])]);
     public lastIntendedDestination = signal<string>('');
     public resetTrigger = input<number>(0);
     nftSelected = output<any>();

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();

          // Track intended destination for warning message
          effect(() => {
               const currentSelected = this.selectedDestinationAddress();
               if (currentSelected) {
                    this.lastIntendedDestination.set(currentSelected);
               }
          });

          // Auto-clear search when parent tells us to reset
          effect(() => {
               this.resetTrigger(); // track changes
               // this.clearSearch();
          });
     }

     activeTabForRequirements = computed(() => this.nftCreateTransactionViewModelService.activeTab());
     readonly summaryExpanded = signal<boolean>(false);
     readonly nftDrawerOpen = signal(false);
     private nftReturnFocus: HTMLElement | null = null;
     private nftBodyOverflow: string | null = null;

     public async openNftOperation(tab: string, nftId?: string): Promise<void> {
          if (!this.prepareNftTab(tab)) return;
          this.submissionErrors.set([]);
          this.nftValidationErrors.set([]);
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          if (nftId) {
               this.nftCreateStoreService.setField('nftId', nftId);
               if (tab === 'updateNFTMetadata') {
                    // Start from the NFT's current URI instead of the default mint URI.
                    const nft = this.findOwnedNft(nftId);
                    if (nft) this.nftCreateStoreService.setField('initialURI', nft.URI || '');
               }
          }
          this.openNftDrawer();
          if (this.hasWallets()) void this.getNFT();
     }

     public openNftDrawer(): void {
          if (typeof document !== 'undefined' && !this.nftDrawerOpen()) {
               this.nftReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.nftBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.nftDrawerOpen.set(true);
     }

     public closeNftDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.nftDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.nftBodyOverflow !== null) {
               document.body.style.overflow = this.nftBodyOverflow;
               this.nftBodyOverflow = null;
          }
          const target = this.nftReturnFocus;
          this.nftReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          return this.tabMeta[this.nftCreateTransactionViewModelService.activeTab()]?.title || 'NFT Transaction';
     }

     operationDescription(): string {
          return this.tabMeta[this.nftCreateTransactionViewModelService.activeTab()]?.desc || 'Configure this NFT transaction.';
     }

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, NFT_CREATE_TAB, tab => this.setTab(tab));
          this.trustlineCurrencyService.load();
          this.trustlineCurrencyService.preferXrpAsDefault.set(true);
          this.trustlineCurrencyService.addXrpInCurrencyDropdown.set(true);
          this.trustlineCurrencyService.addMptInCurrencyDropdown.set(false);
          this.transactionDropdownService.loadCustomDestinations();
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.trustlineCurrencyService.refreshCurrentBalance();
          this.nftUtilService.resetFlags();

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.nftBodyOverflow !== null) document.body.style.overflow = this.nftBodyOverflow;
     }

     private readonly updateRightPanelEffect = effect(() => {
          const wallet = this.currentWallet();
          if (wallet?.address) {
               this.setRightPanel();
          }
     });


     protected override clearStaleAccountData(): void {
          this.nftCreateStoreService.setField('existingNfts', []);
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          this.rightPanelService.resetFilters();
          await this.getNFT(false);
     }

     async onCurrencyChange(item: any) {
          const currency = item?.id ?? item ?? 'XRP';
          this.trustlineCurrencyService.selectCurrency(currency);
          await this.syncAfterSelection();
     }

     async onIssuerChange(item: any) {
          const issuer = item?.id ?? item ?? 'XRP';
          this.trustlineCurrencyService.selectIssuer(issuer);
          await this.syncAfterSelection();
     }

     async onCurrencySelected(item: SelectItem | null) {
          const currency = item?.id ?? 'XRP';
          this.trustlineCurrencyService.selectCurrency(currency);
          await this.trustlineUtilService.loadTrustlines(false);
          await this.trustlineCurrencyService.refreshCurrentBalance();
     }

     async onIssuerSelected(item: SelectItem | null) {
          const address = item?.id || '';
          this.trustlineCurrencyService.selectIssuer(address);

          // Add this: If both currency and issuer are set, fetch env and update flags
          if (this.currencyStoreService.currency() && address) {
               await this.trustlineUtilService.loadTrustlines(false);
               await this.trustlineCurrencyService.refreshCurrentBalance();
          }
     }

     onNftSelected(item: SelectItem | null) {
          const id = item?.id || '';
          this.nftCreateStoreService.setField('nftId', id);
          this.nftSelected.emit(item); // ← Forward to parent
     }

     onNftSelectedFromSummary(nft: any) {
          const id = nft?.NFTokenID || nft?.id;
          if (!id) {
               return;
          }

          const cleanId = id.toString().trim();

          this.nftCreateStoreService.setField('nftId', cleanId);

          // Auto-fill URI if available
          const uri = nft.URI || nft.uri;
          if (uri) {
               this.nftCreateStoreService.setField('initialURI', uri);
          }
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');
          this.trustlineCurrencyService.refreshCurrentBalance();
          this.nftUtilService.resetFlags();
          // NFTs selected for the previous wallet must not carry over to the new one.
          this.nftCreateStoreService.setField('nftId', '');
          this.nftCreateStoreService.setField('nftOwnerAddress', '');
          this.submissionErrors.set([]);
          this.populateDefaultDateTime();
     }

     trackByAddress(_index: number, item: DropdownItem): string {
          return item.address;
     }

     toggleExistingNfts() {
          this.nftCreateStoreService.setField('existingNftsCollapsed', !this.nftCreateStoreService.existingNftsCollapsed());
     }

     onWalletSelected(wallet: Wallet): void {
          this.selectWallet(wallet);
     }

     get onlyXrpEnabled(): boolean {
          return this.nftUtilService.nftFlags().onlyXrpNft ?? false;
     }

     private prepareNftTab(tab: string): boolean {
          if (!NFT_CREATE_TAB.includes(tab as any)) return false;
          this.nftCreateTransactionViewModelService.activeTab.set(tab as NftCreateActionTypes);
          this.submissionErrors.set([]);
          this.clearInputFields();
          this.nftUtilService.resetFlags();
          return true;
     }

     async setTab(tab: string): Promise<boolean> {
          if (!this.prepareNftTab(tab)) return false;
          if (this.hasWallets()) await this.getNFT();
          return true;
     }

     async getNFT(forceRefresh = false): Promise<void> {
          const address = this.walletManager.getSelectedWallet()?.classicAddress ?? '';
          this.isSummaryLoading.set(true);
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('getNFT', true, async () => {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();
               this.trustlineStoreService.reset();

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    if (!env) throw new Error('Unable to get environment.');

                    await this.refreshAccountObject(env);
                    this.updateSharedObjectsStore(env);
                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
               } catch (error: any) {
                    console.error('Error in getNFT:', error);
                    this.toastService.error(error.message || 'Failed to load NFTs', AppConstants.TOAST.ERROR);
               } finally {
                    this.isSummaryLoading.set(false);
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     async performAction(): Promise<void> {
          const currentTab = this.nftCreateTransactionViewModelService.activeTab();
          const wallet = this.currentWallet();
          this.submissionErrors.set([]);

          if (this.roleValidationErrors().length > 0) {
               this.reportPageError(this.roleValidationErrors()[0]);
               return;
          }

          if (currentTab === 'burnNft' || currentTab === 'updateNFTMetadata') {
               const nftId = this.nftCreateStoreService.nftId();
               if (!nftId) {
                    // this.toastService.error('Please select a valid NFT ID', AppConstants.TOAST.ERROR);
                    const errorMessage = currentTab === 'burnNft' ? 'Select the NFT to burn.' : 'Select the NFT to update.';
                    this.reportPageError(errorMessage);
                    return;
               }
          }

          let destinationAddress = '';
          if (currentTab === 'createNft') {
               this.nftCreateStoreService.setField('nftFlags', this.nftUtilService.getFlagsValue());
               this.nftCreateStoreService.setField('decodedNftFlags', this.nftUtilService.decodeNftFlags(this.nftUtilService.getFlagsValue()));
               destinationAddress = this.transactionDropdownService.getFinalDestinationAddress(this.selectedDestinationAddress, this.destinationSearchQuery);
               if (!destinationAddress || !xrpl.isValidAddress(destinationAddress)) {
                    this.selectedDestinationAddress.set(destinationAddress);
                    this.nftCreateStoreService.setField('destination', destinationAddress);
               }
          }

          let env: any = null;
          try {
               env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeTrustlines: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
                    includeDestinationAccountInfo: true,
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);
               // this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
               const errorMessage = err?.message ? `Failed to prepare transaction environment: ${err.message}` : `Failed to prepare transaction environment.`;
               this.reportPageError(errorMessage);
               return;
          }

          if (currentTab === 'burnNft') {
               const validNFTs = this.nftUtilService.parseAndValidateNFTokenIDs(this.nftCreateStoreService.nftId());
               if (validNFTs.length === 0) {
                    const errorMessage = `Select at least one NFT to burn. Each NFT Token ID must be a 64-character hexadecimal value.`;
                    this.reportPageError(errorMessage);
                    // this.toastService.error('Please select a valid NFT ID', AppConstants.TOAST.ERROR);
                    return;
               }
               if (validNFTs.length > 8) {
                    const errorMessage = `A Batch can contain no more than 8 NFT burn transactions.`;
                    this.reportPageError(errorMessage);
                    // this.toastService.error('A Batch can contain no more than 8 NFT burn transactions.', AppConstants.TOAST.ERROR);
                    return;
               }
          }

          const nftState = this.nftCreateStoreService.getAll();
          const currency = this.currencyStoreService.getAll();
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();

          const config: NftCreateTxConfig = {
               nft: nftState,
               account: accountState,
               txOptions: txOptionsState,
               currency: currency,
               wallet: wallet,
               preFetchedEnv: env,
               extra: {},
          };

          let txResult: { success: boolean; hash?: string; error?: string } | null = null;

          await this.withPerf('performAction', async () => {
               try {
                    switch (currentTab) {
                         case 'createNft':
                              txResult = await this.nftTransactionOrchestrator.executeCreateNftTx('createNft', config);
                              break;
                         case 'burnNft':
                              txResult = await this.nftTransactionOrchestrator.executeCreateNftTx('burnNft', config);
                              break;
                         case 'updateNFTMetadata':
                              txResult = await this.nftTransactionOrchestrator.executeCreateNftTx('updateNFTMetadata', config);
                              break;
                    }
               } catch (error: any) {
                    console.error(`[${currentTab}] execution failed:`, error);
                    // this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
                    // return;
                    const errorMessage = error.message || 'Unexpected error when submitting transaction.';
                    this.reportPageError(errorMessage);
                    return;
               }
          });

          if (!txResult) {
               this.reportPageError('Unexpected error when submitting transaction.');
               return;
          }

          const completedResult = txResult as { success: boolean; error?: string };
          if (!completedResult.success) this.submissionErrors.set([completedResult.error || 'The NFT transaction did not succeed.']);
          const txSucceeded = await this.handleTxResult(txResult, env.client, env.wallet, nftState.nftCreator, this.nftCreateStoreService.destination(), '', { includeNftObjects: true });
          if (txSucceeded) {
               const mintSimulation = currentTab === 'createNft' && !!txOptionsState?.isSimulateEnabled;
               if (!mintSimulation) this.nftUtilService.resetFlags();
               if (!mintSimulation && currentTab === 'createNft') {
                    try {
                         const refreshedEnv = await this.txEnvironmentService.getValidatedEnvironment(true);
                         if (refreshedEnv) await this.refreshAccountObject(refreshedEnv);
                    } catch (error: any) {
                         console.error('Failed to refresh minted NFTs:', error);
                    }
               }
          }
          this.txUiService.resetCurrentStepToIdle();
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          try {
               let accountNfts: any = null;
               for (let attempt = 0; attempt < 3; attempt++) {
                    accountNfts = await this.xrplService.getAccountNFTs(env.client, env.wallet.classicAddress, 'validated', '');
                    const nftCount = Array.isArray(accountNfts) ? accountNfts.length : (accountNfts?.result?.account_nfts?.length ?? 0);
                    if (nftCount > 0 && attempt === 2) break;
                    await new Promise(resolve => setTimeout(resolve, 1200));
               }
               if (this.walletManagerService.getSelectedWallet()?.classicAddress !== env.wallet.classicAddress) return;
               this.nftCreateTransactionViewModelService.getExistingNfts(accountNfts, env.wallet.classicAddress, env.accountObjects);
          } catch (error: any) {
               console.error('Failed to load NFT metadata from account_nfts:', error);
               this.toastService.error(error.message || 'Failed to load NFT metadata. Showing available account data.', AppConstants.TOAST.ERROR);
               this.nftUtilService.getExistingNfts(env.accountObjects, env.wallet.classicAddress);
          }
     }

     protected override handleCachedAccountObjects(accountObjects: xrpl.AccountObjectsResponse, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.rememberDisplayedAccount(address);
          this.nftUtilService.getExistingNfts(accountObjects, address);
     }

     onCanCreateNftChange(canCreate: boolean) {
          this.canCreatNft.set(canCreate);
     }

     onCanModifyNftChange(canModify: boolean) {
          this.canModifyNft.set(canModify);
     }

     onCanBurnNftChange(canBurn: boolean) {
          this.canBurnNft.set(canBurn);
     }

     toggleOptions(enabled: boolean): void {
          this.nftCreateStoreService.setField('enableSellOnNftCreation', enabled);
     }

     toggleExpiration(enabled: boolean): void {
          this.nftCreateStoreService.setField('enableExpirationDate', enabled);
          if (!enabled) {
               this.nftCreateStoreService.setField('expiration', '');
          }
     }

     private async syncAfterSelection(load = true) {
          if (load) await this.trustlineUtilService.loadTrustlines();
          await this.trustlineCurrencyService.refreshCurrentBalance();
     }

     public currencyItems() {
          return this.trustlineCurrencyService.currencyItems();
     }

     public selectedCurrencyItem() {
          const code = this.currencyStoreService.currency();
          if (!code) return null;
          return this.currencyItems().find(item => item.id === code) || null;
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: NftCreateSummaryComponent,
               summaryInputs: {
                    info: this.nftCreateTransactionViewModelService.infoData(),
                    tab: this.nftCreateTransactionViewModelService.activeTab(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },

               mainComponent: NftRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
               },
               summaryLabel: () => {
                    const count = this.nftCreateTransactionViewModelService.infoData()?.nftCount ?? 0;
                    return `${count} ${count === 1 ? 'NFT' : 'NFTs'}`;
               },
          });
     }

     handleSearchQueryChange(query: string) {
          this.destinationSearchQuery.set(query);
          this.nftCreateStoreService.setField('nftIdSearchQuery', query);
     }

     handleDestinationChange(item: SelectItem | null) {
          const addr = item?.id || '';
          this.selectedDestinationAddress.set(addr);
          this.nftCreateStoreService.setField('destination', addr);
     }

     populateDefaultDateTime() {
          this.nftCreateStoreService.setField('expiration', '');
     }

     readonly isNftBatchEnabled = computed(() => {
          const tab = this.nftCreateTransactionViewModelService.activeTab();
          if (tab === 'createNft') {
               const nftCount = Number.parseInt(this.nftCreateStoreService.nftCountField() || '1', 10) || 1;
               return nftCount > 1;
          }
          if (tab === 'burnNft') {
               const nftIds = this.nftUtilService.parseAndValidateNFTokenIDs(this.nftCreateStoreService.nftId());
               return nftIds.length > 1 && this.nftCreateStoreService.burnWithBatch();
          }
          return false;
     });

     public canPerformAction = computed(() => {
          const idle = this.isIdle();
          if (!idle || !this.hasWallets()) return false;

          const tab = this.nftCreateTransactionViewModelService.activeTab();

          // Force reactivity by reading key signals
          const nftId = this.nftCreateStoreService.nftId() ?? '';

          if (this.roleValidationErrors().length > 0) return false;

          switch (tab) {
               case 'createNft':
                    return this.canCreatNft();

               case 'updateNFTMetadata':
                    return this.canModifyNft() && !!nftId;

               case 'burnNft':
                    return this.canBurnNft() && !!nftId;

               default:
                    return false;
          }
     });

     getButtonTooltip(): string {
          if (!this.connectionGuard.isConnectionReady()) {
               return 'Connection not ready. Please wait.';
          }

          if (!this.isIdle() || !this.hasWallets()) {
               return 'Please wait or select a wallet';
          }

          const tab = this.nftCreateTransactionViewModelService.activeTab();
          const nftId = this.nftCreateStoreService.nftId() ?? '';

          if (!this.canPerformAction()) {
               if (this.roleValidationErrors().length > 0) return this.roleValidationErrors()[0];
               if (tab === 'createNft') {
                    return 'Enter a valid taxon. The URI, transfer fee, and minter must also be valid when provided.';
               }
               if (tab === 'updateNFTMetadata' || tab === 'burnNft') {
                    if (!nftId) {
                         return tab === 'updateNFTMetadata' ? 'Select the NFT to update.' : 'Select at least one NFT to burn.';
                    }
                    return tab === 'updateNFTMetadata' ? 'The selected NFT or the new URI is not valid.' : 'One or more selected NFT Token IDs are not valid.';
               }
               return 'Cannot perform this action';
          }

          return '';
     }

     protected clearInputFields() {
          this.clearFields();
     }

     clearFields() {
          this.submissionErrors.set([]);
          this.nftCreateStoreService.resetNftFields();
          this.nftUtilService.resetFlags();
          this.selectedDestinationAddress.set('');
          this.destinationSearchQuery.set('');
     }
}

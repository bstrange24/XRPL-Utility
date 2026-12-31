import { OnInit, Component, inject, computed, ChangeDetectionStrategy, signal, output, ChangeDetectorRef, effect, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { OverlayModule } from '@angular/cdk/overlay';
import { A11yModule } from '@angular/cdk/a11y';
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
import { AccountConfiguratorStoreService } from '../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { CurrencyStoreService } from '../../services/currency/currency-store/currency-store.service';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { NftOffersTransactionViewModelService } from '../../services/nft/nft-offers-transaction-view-model/nft-offers-transaction-view-model.service';
import { NFT_OFFERS_TAB_META, NFT_OFFERS_TABS } from './constants/nft-offers.ui';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { NFT_FLAGS, NFT_OFFERS_TAB } from './constants/nft-offers.constants';
import { TrustlineStoreService } from '../../services/trustlines/trustline-store/trustline-store.service';
import * as xrpl from 'xrpl';
import { TrustlineUtilService } from '../../services/trustlines/trustline-utils/trustline-util.service';
import { NftUtilService } from '../../services/nft/nft-util/nft-util.service';
import { CreateNftStoreService } from '../../services/nft/nft-store/nft-store.service';
import { NftOfferActionTypes, NftOfferTxConfig } from './constants/nft-offers.types';
import { NftOffersRequirementsInfoComponent } from './ui-components/nft-offers-requirements-info/nft-offers-requirements-info.component';
import { NftOffersSummaryComponent } from './ui-components/nft-offers-summary/nft-offers-summary.component';
import { NftBuyComponent } from './tab/nft-buy/nft-buy.component';
import { NftCancelOffersComponent } from './tab/nft-cancel-offers/nft-cancel-offers.component';
import { NftSellComponent } from './tab/nft-sell/nft-sell.component';
import { NftOffersOrchestratorService } from '../../services/nft/nft-offers-orchestrator/nft-offers-orchestrator.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { ValidationErrorsComponent } from '../shared/validation-errors/validation-errors.component';

@Component({
     selector: 'app-nft-offers',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, ButtonTooltipComponent, LucideAngularModule, OverlayModule, TransactionOptionsComponent, ExecutionTimeDisplayComponent, WarningMessageComponent, TransactionPreviewComponent, NftSellComponent, NftBuyComponent, NftCancelOffersComponent, ValidationErrorsComponent],
     templateUrl: './nft-offers.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NftOffersComponent extends WalletDestinationBase implements OnInit {
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly trustlineStoreService = inject(TrustlineStoreService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly nftOffersTransactionViewModelService = inject(NftOffersTransactionViewModelService);
     public readonly accountConfiguratorStore = inject(AccountConfiguratorStoreService);
     public readonly nftOffersOrchestratorService = inject(NftOffersOrchestratorService);
     public readonly nftCreateStoreService = inject(CreateNftStoreService);
     public readonly nftUtilService = inject(NftUtilService);
     private readonly rightPanelService = inject(RightPanelService);
     private readonly cdr = inject(ChangeDetectorRef);

     public readonly tabs = NFT_OFFERS_TABS;
     public readonly tabMeta = NFT_OFFERS_TAB_META;
     public canBuyNft = signal(false);
     public canSellNft = signal(false);
     public canCancelNftOffer = signal(false);
     public nftOfferValidationErrors = signal<string[]>([]);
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

     private offerDataReady(): boolean {
          return this.hasWallets() && !this.isSummaryLoading();
     }

     private offerOwner(offer: any): string {
          return offer?.Owner || offer?.owner || '';
     }

     private findKnownOffer(offerId: string): any {
          const id = (offerId || '').trim().toUpperCase();
          if (!id) return null;
          return this.availableNftOffers().find((offer: any) => (offer.OfferIndex || offer.index || '').toUpperCase() === id) ?? null;
     }

     /**
      * Buy accepts a sell offer. The offers listed on this page were created by this wallet, and the
      * account that created an offer cannot accept it.
      */
     canBuyOfferCard(offer: any): boolean {
          const wallet = this.walletAddress();
          if (!wallet || offer?.offerKind !== 'sell') return false;
          const owner = this.offerOwner(offer);
          return !!owner && owner !== wallet;
     }

     /** The creator, the offer destination, or anyone after expiration can cancel an offer. */
     canCancelOfferCard(offer: any): boolean {
          const wallet = this.walletAddress();
          if (!wallet || !offer) return false;
          const owner = this.offerOwner(offer);
          if (!owner || owner === wallet) return true;
          if (offer.Destination === wallet) return true;
          return !!offer.isExpired;
     }

     offerRoleLabel(offer: any): string {
          const wallet = this.walletAddress();
          if (!wallet || !offer) return '';
          const owner = this.offerOwner(offer);
          const parts: string[] = [];
          if (offer.offerKind === 'sell') {
               parts.push(!owner || owner === wallet ? 'Sell offer created by this wallet' : 'Sell offer created by ' + owner);
          } else {
               parts.push(!owner || owner === wallet ? 'Buy offer created by this wallet' : 'Buy offer created by ' + owner);
          }
          if (offer.Destination) parts.push('Only ' + offer.Destination + ' can accept it');
          if (offer.isExpired) parts.push('Expired');
          return parts.join(' · ');
     }

     readonly showSellAction = computed(() => !this.offerDataReady() || this.nftCreateStoreService.existingNfts().length > 0);
     readonly showCancelAction = computed(() => !this.offerDataReady() || this.availableNftOffers().length > 0);

     readonly offerRoleNotes = computed(() => {
          if (!this.offerDataReady()) return [];
          const notes: string[] = [];
          if (this.nftCreateStoreService.existingNfts().length === 0) {
               notes.push('Sell is hidden because this wallet holds no NFTs. Only the current holder of an NFT can create a sell offer for it.');
          }
          if (this.availableNftOffers().length === 0) {
               notes.push('Cancel is hidden because this wallet has no NFT offers. An offer can be canceled by the account that created it, by its destination, or by anyone after it expires.');
          }
          if (this.nftCreateStoreService.existingSellOffers().length > 0) {
               notes.push('Buy is not offered on these cards because the listed sell offers were created by this wallet, and the account that created an offer cannot accept it. Use Buy to accept a sell offer created by another account.');
          }
          if (this.nftCreateStoreService.existingBuyOffers().length > 0) {
               notes.push('A buy offer created by this wallet is accepted by the holder of that NFT. This page can cancel it.');
          }
          return notes;
     });

     /** Reasons the active wallet cannot perform the open operation, based on ledger data. */
     readonly roleValidationErrors = computed(() => {
          if (!this.offerDataReady()) return [];
          const tab = this.nftOffersTransactionViewModelService.activeTab();
          const wallet = this.walletAddress();

          if (tab === 'sellNft') {
               const owned = this.nftCreateStoreService.existingNfts();
               if (owned.length === 0) {
                    return ['This wallet holds no NFTs, so it cannot create a sell offer. Only the current holder of an NFT can create a sell offer for it.'];
               }
               const ids = (this.nftCreateStoreService.nftId() || '').split(',').map((id: string) => id.trim()).filter(Boolean);
               const ownedIds = new Set(owned.map((nft: any) => (nft?.NFTokenID || '').toUpperCase()));
               const notOwned = ids.filter((id: string) => /^[0-9A-Fa-f]{64}$/.test(id) && !ownedIds.has(id.toUpperCase()));
               if (notOwned.length > 0) {
                    return ['These NFTs are not held by this wallet: ' + notOwned.join(', ') + '. Only the current holder of an NFT can create a sell offer for it.'];
               }
               return [];
          }

          if (tab === 'cancelNftOffer') {
               if (this.availableNftOffers().length === 0 && !(this.nftCreateStoreService.nftOfferId() || '').trim()) {
                    return ['This wallet has no NFT offers to cancel. An offer can be canceled by the account that created it, by its destination, or by anyone after it expires.'];
               }
               const ids = (this.nftCreateStoreService.nftOfferId() || '').split(',').map((id: string) => id.trim()).filter(Boolean);
               const blocked = ids.filter((id: string) => {
                    const offer = this.findKnownOffer(id);
                    return offer && !this.canCancelOfferCard(offer);
               });
               if (blocked.length > 0) {
                    return ['This wallet cannot cancel these offers: ' + blocked.join(', ') + '. An offer can be canceled by the account that created it, by its destination, or by anyone after it expires.'];
               }
               return [];
          }

          if (tab === 'buyNft') {
               const offer = this.findKnownOffer(this.nftCreateStoreService.nftOfferId() || '');
               if (offer && offer.offerKind === 'sell' && this.offerOwner(offer) === wallet) {
                    return ['This wallet created the selected sell offer. The account that created an offer cannot accept it.'];
               }
               if (offer && offer.offerKind === 'buy') {
                    return ['The selected offer is a buy offer. Buy accepts a sell offer. A buy offer is accepted by the holder of the NFT.'];
               }
          }

          return [];
     });

     readonly transferFeeNotices = computed(() => {
          if (this.nftOffersTransactionViewModelService.activeTab() !== 'buyNft') return [];
          return ['If this NFT has an issuer transfer fee, the fee is charged when the sale is a secondary sale, and the seller receives the price minus that fee. No transfer fee is charged when the issuer is the buyer or the seller.'];
     });

     readonly displayedValidationErrors = computed(() => [...new Set([...this.nftOfferValidationErrors(), ...this.roleValidationErrors(), ...this.submissionErrors()])]);
     public resetTrigger = input<number>(0);
     nftSelected = output<any>();

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();
          // Auto-clear search when parent tells us to reset
          effect(() => {
               this.resetTrigger(); // track changes
               // this.clearSearch();
          });
     }

     activeTabForRequirements = computed(() => this.nftOffersTransactionViewModelService.activeTab());
     readonly summaryExpanded = signal<boolean>(false);
     readonly offerDrawerOpen = signal(false);
     private offerReturnFocus: HTMLElement | null = null;
     private offerBodyOverflow: string | null = null;

     availableNftOffers = computed(() => [
          ...this.nftCreateStoreService.existingSellOffers().map(offer => ({ ...offer, offerKind: 'sell' as const })),
          ...this.nftCreateStoreService.existingBuyOffers().map(offer => ({ ...offer, offerKind: 'buy' as const })),
     ]);

     public async openOfferOperation(tab: string, offer?: any): Promise<void> {
          if (!this.prepareOfferTab(tab)) return;
          this.submissionErrors.set([]);
          this.nftOfferValidationErrors.set([]);
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.clearExecutionTime();
          if (offer) this.onNftOfferSelectedFromSummary(offer);
          this.openOfferDrawer();
          if (this.hasWallets()) void this.getNFTOffers(false);
     }

     public openOfferDrawer(): void {
          if (typeof document !== 'undefined' && !this.offerDrawerOpen()) {
               this.offerReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.offerBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.offerDrawerOpen.set(true);
     }

     public closeOfferDrawer(): void {
          if (this.txUiService.transactionReviewActive() || !this.isIdle()) return;
          this.offerDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.offerBodyOverflow !== null) {
               document.body.style.overflow = this.offerBodyOverflow;
               this.offerBodyOverflow = null;
          }
          const target = this.offerReturnFocus;
          this.offerReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          return this.tabMeta[this.nftOffersTransactionViewModelService.activeTab()]?.title || 'NFT Offer Transaction';
     }

     operationDescription(): string {
          return this.tabMeta[this.nftOffersTransactionViewModelService.activeTab()]?.desc || 'Configure this NFT offer transaction.';
     }

     ngOnInit(): void {
          this.applyTabFromQueryParam(this.route, NFT_OFFERS_TAB, tab => this.setTab(tab));
          this.trustlineCurrencyService.load();
          this.trustlineCurrencyService.preferXrpAsDefault.set(true);
          this.trustlineCurrencyService.addXrpInCurrencyDropdown.set(true);
          this.trustlineCurrencyService.addMptInCurrencyDropdown.set(false);
          this.transactionDropdownService.loadCustomDestinations();
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.trustlineCurrencyService.refreshCurrentBalance();

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.offerBodyOverflow !== null) document.body.style.overflow = this.offerBodyOverflow;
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
          await this.getNFTOffers(false);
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

     selectedOfferItem = computed(() => {
          const id = this.nftCreateStoreService.nftIndex();
          if (!id) return null;
          return this.nftOffersTransactionViewModelService.offerItems().find(i => i.id === id) || null;
     });

     onNftSelected(item: SelectItem | null) {
          const id = item?.id || '';
          this.nftCreateStoreService.setField('nftId', id);
          this.nftSelected.emit(item); // ← Forward to parent
     }

     onNftOfferSelectedFromSummary(data: any) {
          // Handle multiple possible shapes
          const nftId = data?.nftId || data?.NFTokenID || data?.id;
          const offerId = data?.index || data?.OfferIndex || data?.nftOfferIndex || data?.id;

          if (nftId) {
               this.nftCreateStoreService.setField('nftId', nftId.toString().trim());
          }
          if (offerId) {
               this.nftCreateStoreService.setField('nftOfferId', offerId.toString().trim());
          }

          this.cdr.detectChanges();
          this.cdr.markForCheck();
     }

     onSelectNftOfferIndex(nftOfferIndex: string | null) {
          this.nftCreateStoreService.setField('selectedNftOfferIndex', nftOfferIndex ?? '');
          this.nftCreateStoreService.setField('nftIndex', nftOfferIndex ?? '');
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address === this.currentWallet()?.address) return;
          this.currentWallet.set(wallet);
          if (this.selectedDestinationAddress() === wallet.address) this.selectedDestinationAddress.set('');
          this.trustlineCurrencyService.refreshCurrentBalance();
          this.populateDefaultDateTime();
          // NFTs and offers selected for the previous wallet must not carry over to the new one.
          this.nftCreateStoreService.setField('nftId', '');
          this.nftCreateStoreService.setField('nftOfferId', '');
          this.submissionErrors.set([]);
     }

     trackByAddress(_index: number, item: DropdownItem): string {
          return item.address;
     }

     trackByOfferIndex(_index: number, offer: any): string {
          return offer.OfferIndex;
     }

     toggleExistingNfts() {
          this.nftCreateStoreService.setField('existingNftsCollapsed', !this.nftCreateStoreService.existingNftsCollapsed());
     }

     toggleExistingSellOffers() {
          this.nftCreateStoreService.setField('existingSellOffersCollapsed', !this.nftCreateStoreService.existingSellOffersCollapsed());
     }

     onWalletSelected(wallet: Wallet): void {
          this.selectWallet(wallet);
          this.getNFTOffers(true);
     }

     private prepareOfferTab(tab: string): boolean {
          if (!NFT_OFFERS_TAB.includes(tab as any)) return false;
          this.nftOffersTransactionViewModelService.activeTab.set(tab as NftOfferActionTypes);
          this.submissionErrors.set([]);
          this.clearInputFields();
          return true;
     }

     async setTab(tab: string): Promise<boolean> {
          if (!this.prepareOfferTab(tab)) return false;
          if (this.hasWallets()) await this.getNFTOffers(false);
          return true;
     }

     async getNFTOffers(forceRefresh = false): Promise<void> {
          const address = this.walletManager.getSelectedWallet()?.classicAddress ?? '';
          this.isSummaryLoading.set(true);
          if (!forceRefresh) this.tryPrePopulateFromCache(address);
          await this.measure('getNFTOffers', true, async () => {
               this.txUiService.resetCurrentStepToIdle();
               this.txUiService.clearAllOptionsAndMessages();
               this.xrplTxOptionsStore.reset();
               this.trustlineStoreService.reset();

               if (!this.walletManagerService.ensureWalletSelected()) return;

               try {
                    const env = await this.txEnvironmentService.getValidatedEnvironment(forceRefresh);
                    if (!env) throw new Error('Unable to get environment.');

                    this.acccountDataService.refreshUiState(env.wallet, env.accountInfo, env.accountObjects);
                    const ledgerInfo = await this.xrplCache.getLedgerInfo(env.client);
                    this.nftUtilService.getExistingSellOffers(env.accountObjects, ledgerInfo);
                    this.nftUtilService.getExistingBuyOffers(env.accountObjects, ledgerInfo);
                    this.nftUtilService.getExistingNfts(env.accountObjects, env.wallet.classicAddress);
                    this.updateSharedObjectsStore(env);

                    const currencyValue = this.currencyStoreService.currency() ?? 'XRP';
                    if (currencyValue !== 'XRP' && currencyValue !== 'MPT' && this.currencyStoreService.issuer()) {
                         await this.trustlineUtilService.loadTrustlines(forceRefresh);
                         this.trustlineCurrencyService.selectCurrency(currencyValue);
                    }
               } catch (error: any) {
                    console.error('Error in getNFT:', error);
                    this.toastService.error(error.message || 'Failed to load NFT Offers', AppConstants.TOAST.ERROR);
               } finally {
                    this.isSummaryLoading.set(false);
                    this.txUiService.resetCurrentStepToIdle();
               }
          });
     }

     private getBuyOfferBalanceError(offer: any, wallet: Wallet, env: any): string {
          const amount = offer?.amount ?? offer?.Amount;

          if (typeof amount === 'string') {
               if (!/^\d+$/.test(amount)) return '';
               const required = Number(xrpl.dropsToXrp(amount));
               const spendable = Number(wallet?.spendableXrp);
               const walletBalance = Number(wallet?.balance);
               const available = Number.isFinite(spendable) && spendable > 0 ? spendable : Number.isFinite(walletBalance) && walletBalance > 0 ? walletBalance : Number(env?.accountInfo?.result?.account_data?.Balance ?? 0) / 1_000_000;

               if (required <= available) return '';
               return `Insufficient balance. You have ${available.toFixed(6)} XRP available.`;
          }

          if (amount && typeof amount === 'object') {
               const iou = amount as { value?: unknown; currency?: unknown; issuer?: unknown };
               const required = Number(iou.value);
               const currency = typeof iou.currency === 'string' ? iou.currency : '';
               const issuer = typeof iou.issuer === 'string' ? iou.issuer : '';
               if (!Number.isFinite(required) || required <= 0 || !currency || !issuer) return '';

               let trustlines = this.trustlineStoreService.existingIOUs();
               if (!trustlines.length && env?.accountObjects) {
                    trustlines = this.trustlineCurrencyService.getExistingIOUs(env.accountObjects, wallet.classicAddress);
               }
               const trustline = trustlines.find((line: any) => line.currency === currency && line.issuer === issuer);
               const available = trustline ? Number(trustline.balance) : 0;
               if (trustline && available >= required) return '';
               return `Insufficient balance. You have ${available.toFixed(6)} ${currency} available.`;
          }

          return '';
     }

     async performAction(): Promise<void> {
          const currentTab = this.nftOffersTransactionViewModelService.activeTab();
          const wallet = this.currentWallet();
          this.submissionErrors.set([]);

          if (this.roleValidationErrors().length > 0) {
               this.reportPageError(this.roleValidationErrors()[0]);
               return;
          }

          if (currentTab !== 'cancelNftOffer' && !this.nftCreateStoreService.nftId()) {
               const errorMessage = currentTab === 'buyNft' ? 'Enter the NFT Token ID of the NFT to buy.' : 'Select at least one NFT to sell.';
               this.reportPageError(errorMessage);
               // this.toastService.error('NFT Token ID can not be empty.', AppConstants.TOAST.ERROR);
               return;
          }

          let env: any = null;
          try {
               env = await this.txEnvironmentService.prepareTxEnvironmentWithWallet(wallet, {
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
                    includeNftSellOffers: currentTab === 'buyNft',
                    includeNftBuyOffers: false,
               });
               if (!env) throw new Error('Unable to get environment.');
          } catch (err: any) {
               console.error('prepareTxEnvironment failed:', err);
               // this.toastService.error('Failed to prepare transaction environment', AppConstants.TOAST.ERROR);
               const errorMessage = err?.message ? `Failed to prepare transaction environment: ${err.message}` : `Failed to prepare transaction environment.`;
               this.reportPageError(errorMessage);
               return;
          }

          if (currentTab === 'buyNft') {
               const sellOffer = env.nftSellOffersObject.result?.offers || [];
               if (!Array.isArray(sellOffer) || sellOffer.length === 0) {
                    // this.toastService.error(`No sell offers found for this NFT ${this.nftCreateStoreService.nftId()}`, AppConstants.TOAST.ERROR);
                    const errorMessage = `No sell offers found for this NFT ${this.nftCreateStoreService.nftId()}.`;
                    this.reportPageError(errorMessage);
                    return;
               }

               const validOffers = this.nftUtilService.filterOffers(sellOffer, wallet);
               if (validOffers.length === 0) {
                    // this.toastService.error(`No matching sell offers found for this wallet.`, AppConstants.TOAST.ERROR);
                    const errorMessage = `None of the sell offers for this NFT can be accepted by this wallet. A sell offer can name a destination, and only that account can accept it.`;
                    this.reportPageError(errorMessage);
                    return;
               }

               const selectedOffer = validOffers[0];
               let buyOffer = selectedOffer;
               const selectedOfferId = this.nftCreateStoreService.nftOfferId()?.trim();
               if (selectedOfferId) {
                    const matchingOffer = sellOffer.find((offer: any) => (offer.nft_offer_index || offer.offer_index || offer.OfferIndex) === selectedOfferId);
                    if (!matchingOffer) {
                         // this.toastService.error('The selected NFT offer is no longer available.', AppConstants.TOAST.ERROR);
                         const errorMessage = `The selected NFT offer is no longer available.`;
                         this.reportPageError(errorMessage);
                         return;
                    }
                    buyOffer = matchingOffer;
                    if (matchingOffer.NFTokenID && matchingOffer.NFTokenID !== this.nftCreateStoreService.nftId()) {
                         // this.toastService.error('The selected offer does not belong to the entered NFT.', AppConstants.TOAST.ERROR);
                         const errorMessage = `The selected offer does not belong to the entered NFT.`;
                         this.reportPageError(errorMessage);
                         return;
                    }
                    if (matchingOffer.Destination && matchingOffer.Destination !== wallet.classicAddress) {
                         // this.toastService.error(`This NFT is only purchasable by: ${matchingOffer.Destination}`, AppConstants.TOAST.ERROR);
                         const errorMessage = `This sell offer can only be accepted by: ${matchingOffer.Destination}.`;
                         this.reportPageError(errorMessage);
                         return;
                    }
                    if (matchingOffer.owner === wallet.classicAddress || matchingOffer.Owner === wallet.classicAddress) {
                         // this.toastService.error('You already own this NFT.', AppConstants.TOAST.ERROR);
                         const errorMessage = `This wallet created this sell offer and already holds the NFT. The account that created an offer cannot accept it.`;
                         this.reportPageError(errorMessage);
                         return;
                    }
                    if (matchingOffer.isExpired) {
                         // this.toastService.error('The selected NFT offer has expired.', AppConstants.TOAST.ERROR);
                         const errorMessage = `The selected NFT offer has expired.`;
                         this.reportPageError(errorMessage);
                         return;
                    }
               }

               const balanceError = this.getBuyOfferBalanceError(buyOffer, wallet, env);
               if (balanceError) {
                    // this.toastService.error(balanceError, AppConstants.TOAST.ERROR);
                    this.reportPageError(balanceError);
                    return;
               }

               // Check the offer that will actually be accepted. A sell offer whose destination is this wallet can be accepted by it.
               const offerToAccept = buyOffer ?? selectedOffer;
               const offerDestination = offerToAccept?.Destination || offerToAccept?.destination;
               if (offerDestination && offerDestination !== wallet.classicAddress) {
                    const errorMessage = `This sell offer can only be accepted by: ${offerDestination}.`;
                    this.reportPageError(errorMessage);
                    return;
               }

               const offerOwner = offerToAccept?.owner || offerToAccept?.Owner;
               if (offerOwner === wallet.classicAddress) {
                    const errorMessage = `This wallet created this sell offer and already holds the NFT. The account that created an offer cannot accept it.`;
                    this.reportPageError(errorMessage);
                    return;
               }
          }

          const nftState = this.nftCreateStoreService.getAll();
          const currencyState = this.currencyStoreService.getAll();
          const accountState = this.accountConfiguratorStoreService.getAll();
          const txOptionsState = this.xrplTxOptionsStore.getAll();

          const config: NftOfferTxConfig = {
               nft: nftState,
               account: accountState,
               currency: currencyState,
               txOptions: txOptionsState,
               wallet: wallet,
               preFetchedEnv: env,
               extra: {},
          };

          let txResult: { success: boolean; hash?: string; error?: string } | null = null;

          await this.withPerf('performAction', async () => {
               try {
                    switch (currentTab) {
                         case 'buyNft':
                              txResult = await this.nftOffersOrchestratorService.executeNftOfferTx('buyNft', config);
                              break;
                         case 'sellNft':
                              txResult = await this.nftOffersOrchestratorService.executeNftOfferTx('sellNft', config);
                              break;
                         case 'cancelNftOffer':
                              txResult = await this.nftOffersOrchestratorService.executeNftOfferTx('cancelNftOffer', config);
                              break;
                    }
               } catch (error: any) {
                    console.error(`[${currentTab}] execution failed:`, error);
                    // this.toastService.error(error.message || 'Transaction failed', AppConstants.TOAST.ERROR);
                    const errorMessage = error.message || 'Unexpected error when submitting transaction.';
                    this.reportPageError(errorMessage);
                    return;
               }
          });

          if (!txResult) {
               // this.toastService.error('Unexpected error when submitting transaction.', AppConstants.TOAST.ERROR);
               const errorMessage = `Unexpected error when submitting transaction.`;
               this.reportPageError(errorMessage);
               return;
          }

          const completedResult = txResult as { success: boolean; error?: string };
          if (!completedResult.success) this.submissionErrors.set([completedResult.error || 'The NFT offer transaction did not succeed.']);
          await this.handleTxResult(txResult, env.client, env.wallet, nftState.nftCreator, this.nftCreateStoreService.destination(), '', { includeNftObjects: true });
          this.txUiService.resetCurrentStepToIdle();
     }

     decodeNftFlags(value: number): string {
          const active: string[] = [];
          for (const [name, bit] of Object.entries(NFT_FLAGS)) {
               if ((value & bit) !== 0) {
                    active.push(name);
               }
          }
          return active.join(', ');
     }

     decodeOfferFlags(value: number): string[] {
          const active: string[] = [];

          for (const [name, bit] of Object.entries(NFT_FLAGS)) {
               if ((value & bit) !== 0) {
                    active.push(name);
               }
          }

          return active;
     }

     protected async refreshAccountObject(env: any): Promise<void> {
          if (!this.canApplyAccountData(env?.wallet?.classicAddress)) return;
          const ledgerInfo = await this.xrplCache.getLedgerInfo(env.client);
          if (this.walletManagerService.getSelectedWallet()?.classicAddress !== env.wallet.classicAddress) return;
          this.nftUtilService.getExistingSellOffers(env.accountObjects, ledgerInfo);
          this.nftUtilService.getExistingBuyOffers(env.accountObjects, ledgerInfo);
          this.nftUtilService.getExistingNfts(env.accountObjects, env.wallet.classicAddress);
     }

     protected override handleCachedAccountObjects(accountObjects: xrpl.AccountObjectsResponse, address: string): void {
          if (!this.canApplyAccountData(address)) return;
          this.rememberDisplayedAccount(address);
          const ledgerInfo = this.xrplCache.get<{ currentRippleTime: number }>('server:ledgerInfo:all');
          this.nftUtilService.getExistingSellOffers(accountObjects, ledgerInfo);
          this.nftUtilService.getExistingBuyOffers(accountObjects, ledgerInfo);
          this.nftUtilService.getExistingNfts(accountObjects, address);
     }

     onCanBuyNftChange(canBuy: boolean) {
          this.canBuyNft.set(canBuy);
     }

     onCanSellNftChange(canSellNft: boolean) {
          this.canSellNft.set(canSellNft);
     }

     onCanCancelNftOfferChange(canCancelNftOffer: boolean) {
          this.canCancelNftOffer.set(canCancelNftOffer);
     }

     toggleOptions(enabled: boolean): void {
          this.txUiService.wantsOptions.set(enabled);
     }

     toggleExpiration(enabled: boolean): void {
          this.nftCreateStoreService.setField('enableExpirationDate', enabled);
          if (!enabled) {
               this.nftCreateStoreService.setField('expiration', '');
          }
     }

     onNftOfferBatchChange(enabled: boolean): void {
          const tab = this.nftOffersTransactionViewModelService.activeTab();
          if (tab === 'sellNft') {
               this.nftCreateStoreService.setField('sellWithBatch', enabled);
          } else if (tab === 'cancelNftOffer') {
               this.nftCreateStoreService.setField('cancelOfferWithBatch', enabled);
          }
     }

     private async syncAfterSelection(load = true) {
          if (load) await this.trustlineUtilService.loadTrustlines();
          await this.trustlineCurrencyService.refreshCurrentBalance();
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               summaryComponent: NftOffersSummaryComponent,
               summaryInputs: {
                    info: this.nftOffersTransactionViewModelService.infoData(),
                    tab: this.nftOffersTransactionViewModelService.activeTab(),
                    resetTrigger: this.rightPanelService.resetTrigger(),
               },

               mainComponent: NftOffersRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.activeTabForRequirements,
               },
               summaryLabel: () => {
                    const count = this.nftOffersTransactionViewModelService.infoData()?.offerCount ?? 0;
                    return `${count} ${count === 1 ? 'NFT Offer' : 'NFT Offers'}`;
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

     readonly isNftOfferBatchEnabled = computed(() => {
          const tab = this.nftOffersTransactionViewModelService.activeTab();
          if (tab === 'sellNft') {
               const nftIds = (this.nftCreateStoreService.nftId() || '')
                    .split(',')
                    .map((id: string) => id.trim())
                    .filter(Boolean);
               return nftIds.length > 1 && this.nftCreateStoreService.sellWithBatch();
          }
          if (tab !== 'cancelNftOffer') return false;
          const offerIds = (this.nftCreateStoreService.nftOfferId() || '')
               .split(',')
               .map((id: string) => id.trim())
               .filter(Boolean);
          return offerIds.length > 1 && this.nftCreateStoreService.cancelOfferWithBatch();
     });

     public canPerformAction = computed(() => {
          const idle = this.isIdle();
          if (!idle || !this.hasWallets()) return false;

          const tab = this.nftOffersTransactionViewModelService.activeTab();

          // Force reactivity by reading key signals
          const nftId = this.nftCreateStoreService.nftId() ?? '';
          const nftOfferId = this.nftCreateStoreService.nftOfferId() ?? '';
          const amount = this.nftCreateStoreService.amount() ?? '';
          const destination = this.nftCreateStoreService.destination() ?? '';

          if (this.roleValidationErrors().length > 0) return false;

          switch (tab) {
               case 'buyNft':
                    return this.canBuyNft();

               case 'sellNft':
                    return this.canSellNft();

               case 'cancelNftOffer':
                    return this.canCancelNftOffer() && !!nftOfferId;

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

          const tab = this.nftOffersTransactionViewModelService.activeTab();
          const nftId = this.nftCreateStoreService.nftId() ?? '';
          const nftOfferId = this.nftCreateStoreService.nftOfferId() ?? '';
          const amount = this.nftCreateStoreService.amount() ?? '';

          if (!this.canPerformAction()) {
               if (this.roleValidationErrors().length > 0) return this.roleValidationErrors()[0];
               switch (tab) {
                    case 'buyNft':
                         return !nftId ? 'Enter the NFT Token ID, then select a sell offer.' : !nftOfferId ? 'Select the sell offer to accept.' : 'The NFT Token ID or offer index is not valid.';
                    case 'sellNft':
                         return !nftId ? 'Select at least one NFT to sell.' : !amount ? 'Enter the price for the sell offer.' : 'The NFT, price, or currency is not valid.';
                    case 'cancelNftOffer':
                         return !nftOfferId ? 'Select at least one offer to cancel.' : 'One or more selected offer indexes are not valid.';
                    default:
                         return 'Cannot perform this action';
               }
          }

          return '';
     }

     protected clearInputFields(): void {
          this.submissionErrors.set([]);
          this.destinationSearchQuery.set('');
          this.selectedDestinationAddress.set('');
          this.nftCreateStoreService.resetNftFields();
          this.currencyStoreService.resetOptions();
          this.trustlineCurrencyService.selectCurrency('XRP');
          this.txUiService.disableAdditionalFields();
     }
}

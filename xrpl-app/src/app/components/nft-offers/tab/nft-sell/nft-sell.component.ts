import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, input, output, signal, TemplateRef, ViewChild, ViewContainerRef } from '@angular/core';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { XrplDateService } from '../../../../core/xrpl-date.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { XrplExpirationInputComponent } from '../../../shared/xrpl-expiration-input/xrpl-expiration-input.component';
import { CreateNftStoreService } from '../../../../services/nft/nft-store/nft-store.service';
import { NftUtilService } from '../../../../services/nft/nft-util/nft-util.service';
import { CurrencyAmountFormComponent } from '../../../shared/currency-amount-form/currency-amount-form.component';
import { NftOffersTransactionViewModelService } from '../../../../services/nft/nft-offers-transaction-view-model/nft-offers-transaction-view-model.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { NftTransactionViewModelService } from '../../../../services/nft/nft-transaction-view-model/nft-transaction-view-model.service';
import { NftTransactionOrchestrator } from '../../../../services/nft/nft-orchestrator/nft-orchestrator.service';
import { LucideAngularModule } from 'lucide-angular';
import { AppConstants } from '../../../../core/app.constants';
import { NgIcon } from '@ng-icons/core';
import { NftSellService } from '../../../../services/shared/validators/nft-offer/nft-sell/nft-sell.service';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { NftOfferValidatorService } from '../../../../services/shared/validators/nft-offer/nft-offer-validator/nft-offer-validator.service';
import { NftValidatorService } from '../../../../services/shared/validators/nft/nft-validator/nft-validator.service';
import { TrustlineStoreService } from '../../../../services/trustlines/trustline-store/trustline-store.service';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
     selector: 'app-nft-sell',
     standalone: true,
     imports: [CommonModule, FormsModule, LucideAngularModule, XrplExpirationInputComponent, MatSlideToggleModule, CurrencyAmountFormComponent, NgIcon, FieldHelperComponent],
     templateUrl: './nft-sell.component.html',
     styleUrl: './nft-sell.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NftSellComponent {
     private nftOverlayRef: OverlayRef | null = null;
     private readonly overlay = inject(Overlay);
     private readonly viewContainerRef = inject(ViewContainerRef);
     private readonly destroyRef = inject(DestroyRef);

     @ViewChild('nftDropdownInput') nftDropdownInput!: ElementRef<HTMLInputElement>;
     @ViewChild('nftDropdownTemplate') nftDropdownTemplate!: TemplateRef<any>;

     public readonly txUiService = inject(TransactionUiService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly nftOffersTransactionViewModelService = inject(NftOffersTransactionViewModelService);
     public readonly utilsService = inject(UtilsService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly xrplDateService = inject(XrplDateService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly nftUtilService = inject(NftUtilService);
     public readonly trustlineCurrency = inject(TrustlineCurrencyService);
     public readonly nftCreateTransactionViewModelService = inject(NftTransactionViewModelService);
     public readonly nftCreateStoreService = inject(CreateNftStoreService);
     public readonly nftTransactionOrchestrator = inject(NftTransactionOrchestrator);
     public readonly nftOfferValidatorService = inject(NftOfferValidatorService);
     public readonly nftSellService = inject(NftSellService);
     public readonly nftValidatorService = inject(NftValidatorService);
     private readonly trustlineStoreService = inject(TrustlineStoreService);

     constructor() {
          // Emit validation status changes
          effect(() => {
               // Creating a sell offer does not spend the price, so the seller's balance is not compared with the price.
               const balanceError = '';
               const trustlineError = this.getSellIouTrustlineError();
               this.canSellNftChange.emit(this.nftSellService.canSellNft() && !trustlineError);
               const errors = this.nftOfferValidatorService.getAllValidationErrors();
               const balanceErrors = [balanceError, trustlineError].filter(Boolean);
               this.validationErrorsChange.emit(balanceErrors.length ? [...errors.filter(error => !error.startsWith('Insufficient balance.') && !error.startsWith('No trustline exists.')), ...balanceErrors] : errors);
          });
     }

     getSellAmountBalanceError(): string {
          // The price of a sell offer is paid by the buyer, not the seller.
          return '';
          const amount = Number(this.nftCreateStoreService.amount());
          if (!Number.isFinite(amount) || amount <= 0) return '';

          const currency = (this.currencyStoreService.currency() || '').trim().toUpperCase();
          if (currency && currency !== 'XRP') return '';

          const wallet = this.walletManagerService.getSelectedWallet();
          const spendable = Number(wallet?.spendableXrp);
          const walletBalance = Number(wallet?.balance);
          const available = Number.isFinite(spendable) && spendable > 0 ? spendable : Number.isFinite(walletBalance) && walletBalance > 0 ? walletBalance : Number(this.currencyStoreService.balance()) || 0;

          if (amount <= available) return '';
          return `Insufficient balance. You have ${available.toFixed(6)} XRP available.`;
     }

     getSellIouTrustlineError(): string {
          const currency = (this.currencyStoreService.currency() || '').trim();
          const issuer = (this.currencyStoreService.issuer() || '').trim();
          if (!currency || currency === 'XRP' || currency === 'MPT') return '';
          if (!issuer) return '';

          const normalizedCurrency = this.utilsService.normalizeCurrencyCode(currency);
          const hasTrustline = this.trustlineStoreService.existingIOUs().some((line: any) => this.utilsService.normalizeCurrencyCode(line.currency) === normalizedCurrency && (line.issuer === issuer || line.account === issuer));
          return hasTrustline ? '' : `No trustline exists for ${currency} (${issuer}).`;
     }

     // Helper info items
     readonly nftIdHelperItems = AppConstants.NFT_ID_HELPER_ITEMS;
     readonly selectNftHelperItems = AppConstants.NFT_SELECT_HELPER_ITEMS;

     // Inputs
     readonly destinationItems = input.required<SelectItem[]>();
     readonly selectedDestinationItem = input<SelectItem | null>(null);
     readonly destinationSearchQuery = input<string | null>(null);

     // Outputs
     readonly canSellNftChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();
     readonly nftSelected = output<any>();
     readonly destinationChanged = output<SelectItem | null>();
     readonly optionsToggled = output<boolean>();
     readonly expirationToggled = output<boolean>();
     readonly destinationSearchQueryChange = output<string>();
     readonly destinationValueChange = output<SelectItem | null>();
     readonly currencySelected = output<SelectItem | null>();
     readonly issuerSelected = output<SelectItem | null>();

     // UI State
     showOfferIndexHelper = signal(false);
     showNftIdHelper = signal(false);
     isNftIdFocused = signal(false);
     showSelectNftHelper = signal(false);
     nftSearchQuery = signal('');

     readonly selectedNftIds = computed(() => {
          return (this.nftCreateStoreService.nftId() || '')
               .split(',')
               .map((id: string) => id.trim())
               .filter(Boolean);
     });

     readonly filteredSellableNftItems = computed(() => {
          const query = this.nftSearchQuery().trim().toLowerCase();
          const items = this.sellableNftItems();
          if (!query) return items;
          return items.filter((item: SelectItem) => item.id.toLowerCase().includes(query) || item.display.toLowerCase().includes(query) || (item.secondary?.toLowerCase().includes(query) ?? false));
     });

     readonly allSellableNftsSelected = computed(() => {
          const items = this.sellableNftItems();
          return items.length > 0 && items.every((item: SelectItem) => this.selectedNftIds().includes(item.id));
     });

     openNftDropdown(): void {
          if (!this.nftOverlayRef) {
               this.nftOverlayRef = this.overlay.create({
                    hasBackdrop: true,
                    backdropClass: 'cdk-overlay-transparent-backdrop',
                    positionStrategy: this.overlay
                         .position()
                         .flexibleConnectedTo(this.nftDropdownInput)
                         .withPositions([
                              { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
                              { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
                         ]),
                    scrollStrategy: this.overlay.scrollStrategies.reposition(),
                    width: this.nftDropdownInput.nativeElement.offsetWidth,
               });
               this.nftOverlayRef
                    .backdropClick()
                    .pipe(takeUntilDestroyed(this.destroyRef))
                    .subscribe(() => this.closeNftDropdown());
          }
          if (!this.nftOverlayRef.hasAttached()) {
               this.nftOverlayRef.attach(new TemplatePortal(this.nftDropdownTemplate, this.viewContainerRef));
          }
     }

     closeNftDropdown(): void {
          this.nftOverlayRef?.dispose();
          this.nftOverlayRef = null;
          this.nftSearchQuery.set('');
     }

     toggleNftDropdown(): void {
          this.nftOverlayRef?.hasAttached() ? this.closeNftDropdown() : this.openNftDropdown();
     }

     onNftSearchInput(event: Event): void {
          this.nftSearchQuery.set((event.target as HTMLInputElement).value);
     }

     toggleNftSelection(item: SelectItem): void {
          const ids = this.selectedNftIds();
          const next = ids.includes(item.id) ? ids.filter(id => id !== item.id) : [...ids, item.id];
          this.nftCreateStoreService.setField('nftId', next.join(', '));
     }

     toggleSelectAllNfts(): void {
          if (this.allSellableNftsSelected()) {
               this.clearAllSelections();
          } else {
               this.nftCreateStoreService.setField(
                    'nftId',
                    this.sellableNftItems()
                         .map(item => item.id)
                         .join(', ')
               );
          }
     }

     clearAllSelections(): void {
          this.nftCreateStoreService.setField('nftId', '');
          this.nftSearchQuery.set('');
     }

     readonly sellableNftItems = computed(() => {
          const offeredNftIds = new Set(
               this.nftCreateStoreService
                    .existingSellOffers()
                    .map((offer: any) => offer.NFTokenID || offer.nftId)
                    .filter((id: unknown): id is string => typeof id === 'string' && id.length > 0)
          );
          // An NFT can have more than one sell offer, so NFTs that already have a sell offer stay selectable.
          void offeredNftIds;
          return this.nftUtilService.nftItems();
     });

     readonly sellableSelectedNftItem = computed(() => {
          const nftId = this.nftCreateStoreService.nftId();
          if (!nftId) return null;
          return this.sellableNftItems().find(item => item.id === nftId) ?? null;
     });

     get nftId() {
          return this.nftCreateStoreService.nftId();
     }

     set nftId(value: string) {
          this.nftCreateStoreService.setField('nftId', value);
     }

     onFocus(event: FocusEvent): void {
          const input = event.target as HTMLInputElement;
          if (input.value) {
               const num = Number.parseFloat(input.value);
               if (!Number.isNaN(num)) input.value = num.toFixed(6);
          }
     }

     setNftExpirationDate = (value: string): void => {
          this.nftCreateStoreService.setField('expiration', value);
     };

     onNftSelected(item: SelectItem | null) {
          if (!item) {
               this.nftCreateStoreService.setField('nftId', '');
               this.nftCreateStoreService.setField('initialURI', '');
               this.nftSelected.emit(null);
               return;
          }
          const id = item?.id || '';
          this.nftCreateStoreService.setField('nftId', id);
          this.nftSelected.emit(item); // ← Forward to parent
     }

     // Clear methods
     clearNftId() {
          this.nftCreateStoreService.setField('nftId', '');
     }

     // Helper toggles
     toggleNftIdHelper() {
          this.showNftIdHelper.set(!this.showNftIdHelper());
     }

     toggleOfferIndexHelper() {
          this.showOfferIndexHelper.set(!this.showOfferIndexHelper());
     }

     // Focus handlers
     onNftIdFocus() {
          this.isNftIdFocused.set(true);
     }

     onNftIdBlur() {
          this.isNftIdFocused.set(false);
     }

     // Get formatted balance display
     getFormattedBalance(): string {
          const balance = this.currencyStoreService.balance();
          const currency = this.currencyStoreService.currency();
          return `${Number(balance).toFixed(6)} ${currency}`;
     }
}

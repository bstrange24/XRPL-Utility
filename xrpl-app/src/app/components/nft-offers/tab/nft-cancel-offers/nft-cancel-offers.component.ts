import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, input, output, signal, TemplateRef, ViewChild, ViewContainerRef } from '@angular/core';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { CreateNftStoreService } from '../../../../services/nft/nft-store/nft-store.service';
import { XrplDateService } from '../../../../core/xrpl-date.service';
import { ChecksStoreService } from '../../../../services/checks/checks-store/checks-store.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { NftUtilService } from '../../../../services/nft/nft-util/nft-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { NftOffersTransactionViewModelService } from '../../../../services/nft/nft-offers-transaction-view-model/nft-offers-transaction-view-model.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { LucideAngularModule } from 'lucide-angular';
import { AppConstants } from '../../../../core/app.constants';
import { NftOfferValidatorService } from '../../../../services/shared/validators/nft-offer/nft-offer-validator/nft-offer-validator.service';
import { NftCancelOfferService } from '../../../../services/shared/validators/nft-offer/nft-cancel-offer/nft-cancel-offer.service';
import { NgIcon } from '@ng-icons/core';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
     selector: 'app-nft-cancel-offers',
     standalone: true,
     imports: [CommonModule, FormsModule, LucideAngularModule, MatSlideToggleModule, NgIcon, FieldHelperComponent],
     templateUrl: './nft-cancel-offers.component.html',
     styleUrl: './nft-cancel-offers.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NftCancelOffersComponent {
     private offerOverlayRef: OverlayRef | null = null;
     private readonly overlay = inject(Overlay);
     private readonly viewContainerRef = inject(ViewContainerRef);
     private readonly destroyRef = inject(DestroyRef);

     @ViewChild('offerDropdownInput') offerDropdownInput!: ElementRef<HTMLInputElement>;
     @ViewChild('offerDropdownTemplate') offerDropdownTemplate!: TemplateRef<any>;

     public readonly txUiService = inject(TransactionUiService);
     public readonly checksStoreService = inject(ChecksStoreService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly utilsService = inject(UtilsService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly xrplDateService = inject(XrplDateService);
     public readonly nftUtilService = inject(NftUtilService);
     public readonly nftCreateStoreService = inject(CreateNftStoreService);
     public readonly nftOffersTransactionViewModelService = inject(NftOffersTransactionViewModelService);
     public readonly nftOfferValidatorService = inject(NftOfferValidatorService);
     public readonly nftCancelService = inject(NftCancelOfferService);

     constructor() {
          // Emit validation status changes
          effect(() => {
               this.canCancelNftOfferChange.emit(this.nftCancelService.canCancelOffer());
               this.validationErrorsChange.emit(this.nftDropdownValidationErrors().concat(this.nftOfferValidatorService.getAllValidationErrors()));
          });
     }

     // Helper info items
     readonly offerIndexHelperItems = AppConstants.NFT_OFFER_INDEX_HELPER_ITEMS;
     readonly selectNftHelperItems = AppConstants.NFT_OFFER_SELECT_HELPER_ITEMS;

     // Inputs
     readonly destinationItems = input.required<SelectItem[]>();
     readonly selectedDestinationItem = input<SelectItem | null>(null);
     readonly destinationSearchQuery = input<string | null>(null);

     // Outputs
     readonly canCancelNftOfferChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();
     readonly nftSelected = output<any>();
     readonly searchQueryChange = output<string>();
     readonly destinationChange = output<any>();
     readonly destinationChanged = output<SelectItem | null>();
     readonly optionsToggled = output<boolean>();
     readonly expirationToggled = output<boolean>();
     readonly destinationSearchQueryChange = output<string>();
     readonly destinationValueChange = output<SelectItem | null>();
     readonly currencySelected = output<SelectItem | null>();
     readonly issuerSelected = output<SelectItem | null>();

     // UI State
     showSelectNftHelper = signal(false);
     showOfferIndexHelper = signal(false);
     isOfferIndexFocused = signal(false);
     offerSearchQuery = signal('');
     offerSearchInteracted = signal(false);
     isOfferSearchValid = signal(true);

     readonly selectedOfferIds = computed(() => {
          return (this.nftCreateStoreService.nftOfferId() || '')
               .split(',')
               .map((id: string) => id.trim())
               .filter(Boolean);
     });

     readonly filteredOfferItems = computed(() => {
          const query = this.offerSearchQuery().trim().toLowerCase();
          const items = (this.nftOffersTransactionViewModelService.cancelOfferItems?.() ?? this.nftOffersTransactionViewModelService.offerItems());
          if (!query) return items;
          return items.filter((item: SelectItem) => item.id.toLowerCase().includes(query) || item.display.toLowerCase().includes(query) || (item.secondary?.toLowerCase().includes(query) ?? false));
     });

     readonly allOffersSelected = computed(() => {
          const items = (this.nftOffersTransactionViewModelService.cancelOfferItems?.() ?? this.nftOffersTransactionViewModelService.offerItems());
          return items.length > 0 && items.every((item: SelectItem) => this.selectedOfferIds().includes(item.id));
     });

     openOfferDropdown(): void {
          if (!this.offerOverlayRef) {
               this.offerOverlayRef = this.overlay.create({
                    hasBackdrop: true,
                    backdropClass: 'cdk-overlay-transparent-backdrop',
                    positionStrategy: this.overlay
                         .position()
                         .flexibleConnectedTo(this.offerDropdownInput)
                         .withPositions([
                              { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
                              { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
                         ]),
                    scrollStrategy: this.overlay.scrollStrategies.reposition(),
                    width: this.offerDropdownInput.nativeElement.offsetWidth,
               });
               this.offerOverlayRef
                    .backdropClick()
                    .pipe(takeUntilDestroyed(this.destroyRef))
                    .subscribe(() => this.closeOfferDropdown());
          }
          if (!this.offerOverlayRef.hasAttached()) {
               this.offerOverlayRef.attach(new TemplatePortal(this.offerDropdownTemplate, this.viewContainerRef));
          }
     }

     closeOfferDropdown(): void {
          this.offerOverlayRef?.dispose();
          this.offerOverlayRef = null;
          this.offerSearchQuery.set('');
          this.offerSearchInteracted.set(false);
     }

     toggleOfferDropdown(): void {
          this.offerOverlayRef?.hasAttached() ? this.closeOfferDropdown() : this.openOfferDropdown();
     }

     onOfferSearchInput(event: Event): void {
          const query = (event.target as HTMLInputElement).value;
          this.offerSearchQuery.set(query);
          this.offerSearchInteracted.set(query.trim().length > 0);
     }

     toggleOfferSelection(item: SelectItem): void {
          const ids = this.selectedOfferIds();
          const next = ids.includes(item.id) ? ids.filter(id => id !== item.id) : [...ids, item.id];
          this.nftCreateStoreService.setField('nftOfferId', next.join(', '));
     }

     toggleSelectAllOffers(): void {
          if (this.allOffersSelected()) {
               this.clearAllSelections();
          } else {
               const items = (this.nftOffersTransactionViewModelService.cancelOfferItems?.() ?? this.nftOffersTransactionViewModelService.offerItems());
               this.nftCreateStoreService.setField('nftOfferId', items.map((item: SelectItem) => item.id).join(', '));
          }
     }

     clearAllSelections(): void {
          this.nftCreateStoreService.setField('nftOfferId', '');
          this.nftCreateStoreService.setField('nftId', '');
          this.offerSearchQuery.set('');
          this.offerSearchInteracted.set(false);
     }

     handleOfferSearchQueryChange(query: string) {
          const trimmed = query?.trim() ?? '';
          this.offerSearchQuery.set(trimmed);
          this.offerSearchInteracted.set(trimmed.length > 0);
     }
     onOfferSearchValidationChange(isValid: boolean) {
          this.isOfferSearchValid.set(isValid);
     }
     nftDropdownValidationErrors = () => {
          if (this.offerSearchInteracted() && this.offerSearchQuery() && !this.isOfferSearchValid()) {
               return ['No matching NFT offer found.'];
          }
          return [];
     };

     onFocus(event: FocusEvent): void {
          const input = event.target as HTMLInputElement;
          if (input.value) {
               const num = Number.parseFloat(input.value);
               if (!Number.isNaN(num)) input.value = num.toFixed(6);
          }
     }

     get nftOfferId() {
          return this.nftCreateStoreService.nftOfferId();
     }

     set nftOfferId(value: string) {
          this.nftCreateStoreService.setField('nftOfferId', value);
     }

     setNftExpirationDate = (value: string): void => {
          this.nftCreateStoreService.setField('expiration', value);
     };

     selectedOfferItem = computed(() => {
          const id = this.nftCreateStoreService.nftOfferId();
          if (!id) return null;
          return (this.nftOffersTransactionViewModelService.cancelOfferItems?.() ?? this.nftOffersTransactionViewModelService.offerItems()).find(i => i.id === id) || null;
     });

     onNftSelected(item: SelectItem | null) {
          if (!item) return;
          const id = item?.id || '';

          this.nftCreateStoreService.setField('nftId', id);
     }

     onOfferSelected(item: SelectItem | null) {
          if (!item) {
               this.offerSearchQuery.set('');
               this.offerSearchInteracted.set(false);
               this.nftCreateStoreService.setField('nftOfferId', '');
               this.nftCreateStoreService.setField('nftId', '');
               return;
          }
          const id = item?.id || '';
          this.nftCreateStoreService.setField('nftOfferId', id);
     }

     // Clear methods
     clearOfferIndex() {
          this.nftCreateStoreService.setField('nftOfferId', '');
     }

     // Helper toggles
     toggleOfferIndexHelper() {
          this.showOfferIndexHelper.set(!this.showOfferIndexHelper());
     }

     // Focus handlers
     onOfferIndexFocus() {
          this.isOfferIndexFocused.set(true);
     }

     onOfferIndexBlur() {
          this.isOfferIndexFocused.set(false);
     }

     toggleSelectNftHelper() {
          this.showSelectNftHelper.update(v => !v);
     }
}

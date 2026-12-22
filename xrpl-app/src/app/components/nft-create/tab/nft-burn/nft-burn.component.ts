import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, input, output, signal, TemplateRef, ViewChild, ViewContainerRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { XrplDateService } from '../../../../core/xrpl-date.service';
import { DownloadUtilService } from '../../../../services/utils/download-util/download-util.service';
import { NftTransactionOrchestrator } from '../../../../services/nft/nft-orchestrator/nft-orchestrator.service';
import { CreateNftStoreService } from '../../../../services/nft/nft-store/nft-store.service';
import { NftTransactionViewModelService } from '../../../../services/nft/nft-transaction-view-model/nft-transaction-view-model.service';
import { NftUtilService } from '../../../../services/nft/nft-util/nft-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { SelectSearchDropdownComponent, SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { LucideAngularModule } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { AppConstants } from '../../../../core/app.constants';
import { NftCreateValidatorService } from '../../../../services/shared/validators/nft/nft-create-validator/nft-create-validator.service';
import { NftValidatorService } from '../../../../services/shared/validators/nft/nft-validator/nft-validator.service';
import { NftBurnValidatorService } from '../../../../services/shared/validators/nft/nft-burn-validator/nft-burn-validator.service';
import { ToggleSliderComponent } from '../../../shared/toggle-slider/toggle-slider.component';

@Component({
     selector: 'app-nft-burn',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, LucideAngularModule, MatSlideToggleModule, NgIcon, ToggleSliderComponent],
     templateUrl: './nft-burn.component.html',
     styleUrl: './nft-burn.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NftBurnComponent {
     private nftOverlayRef: OverlayRef | null = null;
     private readonly overlay = inject(Overlay);
     private readonly viewContainerRef = inject(ViewContainerRef);
     private readonly destroyRef = inject(DestroyRef);

     @ViewChild('nftDropdownInput') nftDropdownInput!: ElementRef<HTMLInputElement>;
     @ViewChild('nftDropdownTemplate') nftDropdownTemplate!: TemplateRef<any>;

     public readonly txUiService = inject(TransactionUiService);
     public readonly utilsService = inject(UtilsService);
     public readonly trustlineUtilService = inject(TrustlineUtilService);
     public readonly xrplDateService = inject(XrplDateService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly trustlineCurrency = inject(TrustlineCurrencyService);
     public readonly nftCreateTransactionViewModelService = inject(NftTransactionViewModelService);
     public readonly nftCreateStoreService = inject(CreateNftStoreService);
     public readonly nftUtilService = inject(NftUtilService);
     public readonly nftTransactionOrchestrator = inject(NftTransactionOrchestrator);
     public readonly nftCreateValidator = inject(NftCreateValidatorService);
     public readonly nftValidatorService = inject(NftValidatorService);
     public readonly nftBurnValidatorService = inject(NftBurnValidatorService);

     constructor() {
          // Emit validation status changes
          effect(() => {
               this.canBurnNftChange.emit(this.nftBurnValidatorService.canBurnNft());
               this.validationErrorsChange.emit(this.nftDropdownValidationErrors().concat(this.nftValidatorService.getAllValidationErrors()));
          });
     }

     // Helpler info
     readonly nftIdHelperItems = AppConstants.NFT_ID_HELPER_ITEMS;
     readonly selectNftHelperItems = AppConstants.NFT_SELECT_HELPER_ITEMS;

     // Inputs
     readonly destinationItems = input<SelectItem[]>([]);
     readonly selectedDestinationItem = input<SelectItem | null>(null);
     readonly destinationSearchQuery = input<string | null>(null);

     // Outputs
     readonly canBurnNftChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();
     readonly nftSelected = output<any>();
     readonly destinationChanged = output<SelectItem | null>();
     readonly optionsToggled = output<boolean>();
     readonly expirationToggled = output<boolean>();
     readonly destinationSearchQueryChange = output<string>();
     readonly destinationValueChange = output<SelectItem | null>();

     // Signals
     showSelectNftHelper = signal(false);
     showNftHelper = signal(false);
     nftSearchQuery = signal('');
     nftSearchInteracted = signal(false);
     isNftSearchValid = signal(true);

     readonly selectedNftIds = computed(() => {
          return (this.nftCreateStoreService.nftId() || '')
               .split(',')
               .map((id: string) => id.trim())
               .filter(Boolean);
     });

     readonly filteredNftItems = computed(() => {
          const query = this.nftSearchQuery().trim().toLowerCase();
          const items = this.nftUtilService.nftItems();
          if (!query) return items;
          return items.filter((item: SelectItem) =>
               item.id.toLowerCase().includes(query) ||
               item.display.toLowerCase().includes(query) ||
               (item.secondary?.toLowerCase().includes(query) ?? false)
          );
     });

     readonly allNftsSelected = computed(() => {
          const items = this.nftUtilService.nftItems();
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
               this.nftOverlayRef.backdropClick().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.closeNftDropdown());
          }
          if (!this.nftOverlayRef.hasAttached()) {
               this.nftOverlayRef.attach(new TemplatePortal(this.nftDropdownTemplate, this.viewContainerRef));
          }
     }

     closeNftDropdown(): void {
          this.nftOverlayRef?.dispose();
          this.nftOverlayRef = null;
          this.nftSearchQuery.set('');
          this.nftSearchInteracted.set(false);
     }

     toggleNftDropdown(): void {
          this.nftOverlayRef?.hasAttached() ? this.closeNftDropdown() : this.openNftDropdown();
     }

     onNftSearchInput(event: Event): void {
          const query = (event.target as HTMLInputElement).value;
          this.nftSearchQuery.set(query);
          this.nftSearchInteracted.set(query.trim().length > 0);
     }

     toggleNftSelection(item: SelectItem): void {
          const ids = this.selectedNftIds();
          const next = ids.includes(item.id) ? ids.filter(id => id !== item.id) : [...ids, item.id];
          this.nftCreateStoreService.setField('nftId', next.join(', '));
     }

     toggleSelectAllNfts(): void {
          const items = this.nftUtilService.nftItems();
          if (this.allNftsSelected()) {
               this.clearAllSelections();
          } else {
               this.nftCreateStoreService.setField('nftId', items.map((item: SelectItem) => item.id).join(', '));
          }
     }

     clearAllSelections(): void {
          this.nftCreateStoreService.setField('nftId', '');
          this.nftCreateStoreService.setField('initialURI', '');
          this.nftCreateStoreService.setField('nftOwnerAddress', '');
          this.nftSearchQuery.set('');
          this.nftSearchInteracted.set(false);
     }

     getNftItem(nftId: string): SelectItem | undefined {
          return this.nftUtilService.nftItems().find((item: SelectItem) => item.id === nftId);
     }

     handleNftSearchQueryChange(query: string) {
          const trimmed = query?.trim() ?? '';
          this.nftSearchQuery.set(trimmed);
          this.nftSearchInteracted.set(trimmed.length > 0);
     }
     onNftSearchValidationChange(isValid: boolean) {
          this.isNftSearchValid.set(isValid);
     }
     nftDropdownValidationErrors = () => {
          if (this.nftSearchInteracted() && this.nftSearchQuery() && !this.isNftSearchValid()) {
               return ['No matching NFT found.'];
          }
          return [];
     };

     get nftId() {
          return this.nftCreateStoreService.nftId();
     }

     set nftId(value: string) {
          this.nftCreateStoreService.setField('nftId', value);
     }

     onNftSelected(item: SelectItem | null) {
          if (!item) {
               this.nftSearchQuery.set('');
               this.nftSearchInteracted.set(false);
          }
          const id = item?.id || '';

          this.nftCreateStoreService.setField('nftId', id);

          if (id) {
               this.nftUtilService.onNftSelectedInUi(item);
          } else {
               this.nftCreateStoreService.setField('initialURI', '');
               this.nftCreateStoreService.setField('nftOwnerAddress', '');
          }

          this.nftSelected.emit(item);
     }

     toggleNftHelper() {
          this.showNftHelper.update(v => !v);
     }

     toggleSelectNftHelper() {
          this.showSelectNftHelper.update(v => !v);
     }
}

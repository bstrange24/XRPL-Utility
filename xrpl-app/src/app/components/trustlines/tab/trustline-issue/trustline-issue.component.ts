import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, effect, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TrustlineViewModelService } from '../../../../services/trustlines/trustline-view-model/trustline-view-model.service';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { NgIcon } from '@ng-icons/core';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { AppConstants } from '../../../../core/app.constants';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { ToggleSliderComponent } from '../../../shared/toggle-slider/toggle-slider.component';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';
import * as xrpl from 'xrpl';
import { TransactionOptionsSectionComponent } from '../../../shared/transaction-options-section/transaction-options-section.component';
import { LucideAngularModule } from 'lucide-angular';

@Component({
     selector: 'app-trustline-issue',
     standalone: true,
     imports: [CommonModule, FormsModule, FieldHelperComponent, FocusBorderDirective, SelectSearchDropdownComponent, NgIcon, LucideAngularModule, ToggleSliderComponent, TransactionOptionsSectionComponent],
     templateUrl: './trustline-issue.component.html',
     styleUrl: './trustline-issue.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrustlineIssueComponent {
     public readonly viewModel = inject(TrustlineViewModelService);
     public readonly utilsService = inject(UtilsService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);
     public readonly txUiService = inject(TransactionUiService);
     public readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     private readonly themeService = inject(ThemeService);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });

     // === Helper Items ===
     readonly iouDestinationHelperItems = AppConstants.IOU_DESTINATION_HELPER_ITEMS;
     readonly iouDestinationTagHelperItems = AppConstants.IOU_DESTINATION_TAG_HELPER_ITEMS;
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;

     private readonly optionsHasError = signal(false);
     private readonly optionsErrorMsg = signal('');
     private readonly optionsErrors = signal<string[]>([]);

     @Input() activeTab!: 'sendCurrency' | 'issueCurrency' | 'clawbackTokens';
     @Input() destinationTag: string = '';

     @Output() destinationTagChange = new EventEmitter<string>();

     view = input.required<any>();
     destinationItems = input.required<any[]>();
     permissionedDomainItems = input<SelectItem[]>([]);
     selectedDestinationItem = input.required<any>();
     destinationSearchQuery = input.required<string>();
     canSubmit = input<boolean>(false);

     performAction = output<void>();
     clearFields = output<void>();
     searchQueryChange = output<string>();
     destinationChange = output<any>();
     validationErrorsChange = output<string[]>();

     isDestinationValid = signal(true);
     destinationInteracted = signal(false);
     destinationSearchValue = signal('');

     // UI Signals
     showIouDestinationHelper = signal(false);
     showIouDestinationTagHelper = signal(false);
     showOptionalFieldsHelper = signal(false);
     selectedPermissionedDomainItem = computed(() => {
          const domainId = this.permissionedDomainStoreService.domainId();
          return this.permissionedDomainItems().find(item => item.id === domainId) ?? null;
     });

     constructor() {
          effect(() => {
               this.validationErrorsChange.emit(this.validationErrorMessages());
          });
     }

     onDestinationValidationChange(isValid: boolean) {
          this.isDestinationValid.set(isValid);
     }

     validationErrorMessages = computed(() => {
          const address = this.destinationSearchValue() || this.destinationSearchQuery()?.trim() || '';
          if (this.destinationInteracted() && address && !xrpl.isValidAddress(address)) {
               return ['Destination address is invalid.'];
          }
          return [];
     });

     isDestinationTagValid = computed(() => {
          const amount = this.xrplTxOptionsStore.destinationTag();
          if (amount === null || amount === '') return true;
          const numAmount = Number(amount);
          return Number.isSafeInteger(numAmount) && numAmount > 0 && numAmount <= 4294967295;
     });

     isDestinationTagInvalid = computed(() => {
          const amount = this.xrplTxOptionsStore.destinationTag();
          if (amount === null || amount === '') return false;
          return !this.isDestinationTagValid();
     });

     handleSearchQueryChange(query: string) {
          const trimmedQuery = query?.trim() ?? '';
          this.destinationSearchValue.set(trimmedQuery);
          this.destinationInteracted.set(trimmedQuery.length > 0);
          this.searchQueryChange.emit(query);
     }

     handleDestinationChange(item: any) {
          if (!item) {
               this.destinationSearchValue.set('');
               this.destinationInteracted.set(false);
          } else {
               this.destinationSearchValue.set(item.id || '');
               this.destinationInteracted.set(true);
          }
          this.destinationChange.emit(item);
     }

     onPermissionedDomainSelected(item: SelectItem | null): void {
          this.permissionedDomainStoreService.setField('domainId', item?.id ?? '');
     }

     onOptionalFieldsToggled(enabled: boolean): void {
          this.txUiService.toggleOptions(enabled);
          if (!enabled) {
               this.xrplTxOptionsStore.setField('destinationTag', '');
               this.permissionedDomainStoreService.setField('domainId', '');
          }
     }

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
          this.optionsHasError.set(validation.hasError);
          this.optionsErrorMsg.set(validation.message || '');
          this.optionsErrors.set(validation.errors || []);
     }

     // Toggle Methods
     toggleDestinationHelper() {
          this.showIouDestinationHelper.set(!this.showIouDestinationHelper());
     }

     toggleDestinationTagHelper() {
          this.showIouDestinationTagHelper.set(!this.showIouDestinationTagHelper());
     }

     toggleOptionalFieldsHelper() {
          this.showOptionalFieldsHelper.set(!this.showOptionalFieldsHelper());
     }
}

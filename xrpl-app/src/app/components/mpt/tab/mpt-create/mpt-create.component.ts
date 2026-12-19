import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, ViewChild } from '@angular/core';
import { JsonEditorComponent } from '../../../shared/json-editor/json-editor.component';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptTransactionViewModelService } from '../../../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { MptValidatorService } from '../../../../services/shared/validators/mpt/mpt-validator/mpt-validator.service';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { AppConstants } from '../../../../core/app.constants';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { DomainIdValidatorService } from '../../../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TransactionOptionsSectionComponent } from '../../../shared/transaction-options-section/transaction-options-section.component';
import { ToggleSliderComponent } from '../../../shared/toggle-slider/toggle-slider.component';

@Component({
     selector: 'app-mpt-create',
     standalone: true,
     imports: [CommonModule, FormsModule, FocusBorderDirective, FieldHelperComponent, LucideAngularModule, JsonEditorComponent, NgIcon, InputIconsComponent, TransactionOptionsSectionComponent, ToggleSliderComponent],
     templateUrl: './mpt-create.component.html',
     styleUrl: './mpt-create.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MptCreateComponent {
     @ViewChild('jsonEditor') jsonEditor!: JsonEditorComponent;

     public readonly mptStoreService = inject(MptStoreService);
     public readonly viewModel = inject(MptTransactionViewModelService);
     public readonly mptUtil = inject(MptUtilService);
     public readonly mptValidator = inject(MptValidatorService);
     public readonly amountValidatorService = inject(AmountValidatorService);
     public readonly utilsService = inject(UtilsService);
     public readonly permissionedDomainStoreService = inject(PermissionedDomainStoreService);
     public readonly domainIdValidatorService = inject(DomainIdValidatorService);
     public readonly txUiService = inject(TransactionUiService);

     // Pass these from parent if needed
     readonly metadataByteLength = input.required<number>();
     readonly metadataIsValid = input.required<boolean>();
     readonly permissionedDomainItems = input<SelectItem[]>([]);
     selectedPermissionedDomainItem = computed(() => {
          const domainId = this.permissionedDomainStoreService.domainId();
          return this.permissionedDomainItems().find(item => item.id === domainId) ?? null;
     });

     // Outputs
     canCreateMptChange = output<boolean>();
     validationErrorsChange = output<string[]>();

     // Preset values for quick selection
     readonly assetScalePresets = AppConstants.ASSET_SCALE_PRESETS;
     readonly tokenCountPresets = AppConstants.MPT_TOKEN_COUNT_PRESETS;
     readonly transferFeePresets = AppConstants.TRANSFER_RATE_PRESETS;
     readonly transferFeeHelperItems = AppConstants.TRANSFER_FEE_HELPER_ITEMS;
     readonly assetScaleHelperItems = AppConstants.ASSET_SCALE_HELPER_ITEMS;
     readonly mptMetadataHelperItems = AppConstants.MPT_META_DATA_HELPER;
     readonly mptMaxTokenHelperItems = AppConstants.MPT_MAX_TOKEN_HELPER;
     readonly domainIdHelperItems = AppConstants.DOMAIN_ID_HELPER_ITEMS;
     readonly optionalFieldsHelperItems = AppConstants.OPTIONAL_FIELDS_HELPER_ITEMS;

     showAssetScaleHelper = signal(false);
     showTransferFeeHelper = signal(false);
     showMptMetadataHelper = signal(false);
     showMaxTokensHelper = signal(false);
     showDomainIdHelper = signal(false);
     isFocused = signal(false);
     isFocusedTokenCount = signal(false);
     isFocusedAssetScale = signal(false);
     isFocusedTransferFee = signal(false);
     readonly showOptionalFieldsHelper = signal(false);
     public mptOptionsValidationError = signal(false);

     constructor() {
          // Emit validation status changes
          effect(() => {
               const domainInvalid = this.permissionedDomainStoreService.domainId() && this.domainIdValidatorService.hasInvalidDomainId();
               this.canCreateMptChange.emit(this.mptValidator.canCreateMpt() && !domainInvalid);
               const errors = [...this.mptValidator.getAllValidationErrors()];
               if (domainInvalid) {
                    errors.push('Domain ID must be a valid hex string with an even number of characters.');
               }
               this.validationErrorsChange.emit(errors);
          });
     }

     // Getters / Setters for cleaner template
     get assetScale() {
          return this.mptStoreService.assetScale();
     }

     set assetScale(value: number) {
          this.mptStoreService.setField('assetScale', value);
     }

     get tokenCount() {
          return this.mptStoreService.tokenCount();
     }

     set tokenCount(value: number) {
          this.mptStoreService.setField('tokenCount', value);
     }

     get transferFee() {
          return this.mptStoreService.transferFee();
     }

     set transferFee(value: number) {
          this.mptStoreService.setField('transferFee', value);
     }

     get metaData() {
          return this.mptStoreService.metaData();
     }

     set metaData(value: string) {
          this.mptStoreService.setField('metaData', value);
     }

     formatJson() {
          if (this.jsonEditor) {
               this.jsonEditor.format();
          }
     }

     onMetadataChanged(newMetadata: string) {
          this.mptStoreService.setField('metaData', newMetadata.trim());
     }

     loadExampleMetadata() {
          const exampleMetadata = this.mptStoreService.XLS89_TEMPLATE();
          this.mptStoreService.setField('metaData', exampleMetadata);
          queueMicrotask(() => this.jsonEditor?.format());
     }

     setPresetTokenCount(count: number) {
          this.mptStoreService.setField('tokenCount', count);
     }

     setPresetAssetScale(scale: number) {
          this.mptStoreService.setField('assetScale', scale);
     }

     setPresetTransferFee(fee: number) {
          this.mptStoreService.setField('transferFee', fee);
     }

     clearField(field: 'tokenCount' | 'assetScale' | 'transferFee') {
          this.mptStoreService.setField(field, null as any);
     }

     onPermissionedDomainSelected(item: SelectItem | null): void {
          this.permissionedDomainStoreService.setField('domainId', item?.id ?? '');
     }

     toggleAssetScaleHelper() {
          this.showAssetScaleHelper.set(!this.showAssetScaleHelper());
     }

     toggleTransferFeeHelper() {
          this.showTransferFeeHelper.set(!this.showTransferFeeHelper());
     }

     toggleMptMetadataHelper() {
          this.showMptMetadataHelper.update(v => !v);
     }

     toggleMaxTokensHelper() {
          this.showMaxTokensHelper.update(v => !v);
     }

     toggleDomainIdHelper() {
          this.showDomainIdHelper.set(!this.showDomainIdHelper());
     }

     onOptionsValidationChange(event: { hasError: boolean }): void {
          this.mptOptionsValidationError.set(event.hasError);
     }

     toggleOptionalFieldsHelper(): void {
          this.showOptionalFieldsHelper.update(value => !value);
     }

     toggleOptions(enabled: boolean): void {
          this.txUiService.wantsOptions.set(enabled);
     }
}

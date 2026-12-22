import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { MptCreateComponent } from './mpt-create.component';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptTransactionViewModelService } from '../../../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { MptValidatorService } from '../../../../services/shared/validators/mpt/mpt-validator/mpt-validator.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { DomainIdValidatorService } from '../../../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { JsonEditorComponent } from '../../../shared/json-editor/json-editor.component';

describe('MptCreateComponent', () => {
     let component: MptCreateComponent;
     let fixture: ComponentFixture<MptCreateComponent>;

     let mptStoreService: any;
     let viewModel: any;
     let mptUtil: any;
     let mptValidator: any;
     let amountValidatorService: any;
     let utilsService: any;
     let permissionedDomainStoreService: any;
     let domainIdValidatorService: any;
     let txUiService: any;

     let mockJsonEditor: jasmine.SpyObj<JsonEditorComponent>;

     let assetScaleSignal: ReturnType<typeof signal<number | null>>;
     let tokenCountSignal: ReturnType<typeof signal<number | null>>;
     let transferFeeSignal: ReturnType<typeof signal<number | null>>;
     let metadataSignal: ReturnType<typeof signal<string>>;
     let domainIdSignal: ReturnType<typeof signal<string>>;
     let wantsOptionsSignal: ReturnType<typeof signal<boolean>>;

     const metadataExample = '{"t":"TBILL","n":"T-Bill Yield Token"}';

     const mockDomainItem = {
          id: 'AABBCCDD',
          display: 'Test Permissioned Domain',
          secondary: 'AABBCCDD',
     } as SelectItem;

     beforeEach(async () => {
          mockJsonEditor = jasmine.createSpyObj<JsonEditorComponent>('JsonEditorComponent', ['format']);

          assetScaleSignal = signal<number | null>(0);
          tokenCountSignal = signal<number | null>(0);
          transferFeeSignal = signal<number | null>(0);
          metadataSignal = signal<string>('{}');
          domainIdSignal = signal<string>('');
          wantsOptionsSignal = signal(false);

          mptStoreService = {
               assetScale: assetScaleSignal.asReadonly(),
               tokenCount: tokenCountSignal.asReadonly(),
               transferFee: transferFeeSignal.asReadonly(),
               metaData: metadataSignal.asReadonly(),
               XLS89_TEMPLATE: signal(metadataExample),

               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    switch (field) {
                         case 'assetScale':
                              assetScaleSignal.set(value);
                              break;
                         case 'tokenCount':
                              tokenCountSignal.set(value);
                              break;
                         case 'transferFee':
                              transferFeeSignal.set(value);
                              break;
                         case 'metaData':
                              metadataSignal.set(value);
                              break;
                    }
               }),
          };

          viewModel = {
               metadataByteLength: signal(0),
          };

          mptUtil = {
               flags: signal({
                    canTransfer: false,
               }),
               getFlagsValue: jasmine.createSpy('getFlagsValue').and.returnValue(0),
               metadataIsValid: signal(true),
               metadataByteLength: signal(0),
          };

          mptValidator = {
               canCreateMpt: jasmine.createSpy('canCreateMpt').and.returnValue(true),
               getAllValidationErrors: jasmine.createSpy('getAllValidationErrors').and.returnValue([]),

               isTokenCountValid: jasmine.createSpy('isTokenCountValid').and.returnValue(true),
               isTokenCountInvalid: jasmine.createSpy('isTokenCountInvalid').and.returnValue(false),
               getTokenCountErrorMessage: jasmine.createSpy('getTokenCountErrorMessage').and.returnValue(''),

               isAssetScaleValid: jasmine.createSpy('isAssetScaleValid').and.returnValue(true),
               isAssetScaleInvalid: jasmine.createSpy('isAssetScaleInvalid').and.returnValue(false),
               getAssetScaleErrorMessage: jasmine.createSpy('getAssetScaleErrorMessage').and.returnValue(''),

               isTransferFeeValid: jasmine.createSpy('isTransferFeeValid').and.returnValue(true),
               isTransferFeeInvalid: jasmine.createSpy('isTransferFeeInvalid').and.returnValue(false),
               getTransferFeeErrorMessage: jasmine.createSpy('getTransferFeeErrorMessage').and.returnValue(''),

               isMetadataInvalid: jasmine.createSpy('isMetadataInvalid').and.returnValue(false),
               getMetadataErrorMessage: jasmine.createSpy('getMetadataErrorMessage').and.returnValue(''),
          };

          amountValidatorService = {
               onAmountInput: jasmine.createSpy('onAmountInput'),
               onAmountBlur: jasmine.createSpy('onAmountBlur'),
               onAmountKeyPress: jasmine.createSpy('onAmountKeyPress'),
          };

          utilsService = {
               preventNegative: jasmine.createSpy('preventNegative'),
          };

          permissionedDomainStoreService = {
               domainId: domainIdSignal.asReadonly(),
               setField: jasmine.createSpy('setField').and.callFake((field: string, value: string) => {
                    if (field === 'domainId') {
                         domainIdSignal.set(value);
                    }
               }),
          };

          domainIdValidatorService = {
               hasInvalidDomainId: jasmine.createSpy('hasInvalidDomainId').and.returnValue(false),
          };

          txUiService = {
               wantsOptions: wantsOptionsSignal,
          };

          await TestBed.configureTestingModule({
               imports: [MptCreateComponent],
               providers: [
                    { provide: MptStoreService, useValue: mptStoreService },
                    { provide: MptTransactionViewModelService, useValue: viewModel },
                    { provide: MptUtilService, useValue: mptUtil },
                    { provide: MptValidatorService, useValue: mptValidator },
                    { provide: AmountValidatorService, useValue: amountValidatorService },
                    { provide: UtilsService, useValue: utilsService },
                    { provide: PermissionedDomainStoreService, useValue: permissionedDomainStoreService },
                    { provide: DomainIdValidatorService, useValue: domainIdValidatorService },
                    { provide: TransactionUiService, useValue: txUiService },
               ],
          })
               .overrideComponent(MptCreateComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(MptCreateComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('metadataByteLength', 0);
          fixture.componentRef.setInput('metadataIsValid', true);
          fixture.componentRef.setInput('permissionedDomainItems', []);

          fixture.detectChanges();
     });

     // ---------------------------------------------------------
     // Component creation and inputs
     // ---------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should accept the required metadataByteLength input', () => {
          expect(component.metadataByteLength()).toBe(0);
     });

     it('should accept the required metadataIsValid input', () => {
          expect(component.metadataIsValid()).toBeTrue();
     });

     it('should update metadataByteLength when the input changes', () => {
          fixture.componentRef.setInput('metadataByteLength', 512);
          fixture.detectChanges();

          expect(component.metadataByteLength()).toBe(512);
     });

     it('should update metadataIsValid when the input changes', () => {
          fixture.componentRef.setInput('metadataIsValid', false);
          fixture.detectChanges();

          expect(component.metadataIsValid()).toBeFalse();
     });

     it('should default permissionedDomainItems to an empty array', () => {
          expect(component.permissionedDomainItems()).toEqual([]);
     });

     it('should accept permissionedDomainItems input', () => {
          fixture.componentRef.setInput('permissionedDomainItems', [mockDomainItem]);
          fixture.detectChanges();

          expect(component.permissionedDomainItems()).toEqual([mockDomainItem]);
     });

     // ---------------------------------------------------------
     // Selected permissioned domain
     // ---------------------------------------------------------

     it('should return null when no permissioned domain is selected', () => {
          expect(component.selectedPermissionedDomainItem()).toBeNull();
     });

     it('should return the selected permissioned domain item', () => {
          fixture.componentRef.setInput('permissionedDomainItems', [mockDomainItem]);
          domainIdSignal.set('AABBCCDD');

          expect(component.selectedPermissionedDomainItem()).toEqual(mockDomainItem);
     });

     it('should return null when the selected domain is not in the available items', () => {
          fixture.componentRef.setInput('permissionedDomainItems', [mockDomainItem]);
          domainIdSignal.set('11223344');

          expect(component.selectedPermissionedDomainItem()).toBeNull();
     });

     // ---------------------------------------------------------
     // Asset scale getter/setter
     // ---------------------------------------------------------

     it('should return assetScale from the store', () => {
          assetScaleSignal.set(5);

          expect(component.assetScale).toBe(5);
     });

     it('should set assetScale in the store', () => {
          component.assetScale = 10;

          expect(mptStoreService.setField).toHaveBeenCalledWith('assetScale', 10);
          expect(component.assetScale).toBe(10);
     });

     it('should support a null assetScale value', () => {
          component.assetScale = null as any;

          expect(mptStoreService.setField).toHaveBeenCalledWith('assetScale', null);
     });

     // ---------------------------------------------------------
     // Token count getter/setter
     // ---------------------------------------------------------

     it('should return tokenCount from the store', () => {
          tokenCountSignal.set(1000);

          expect(component.tokenCount).toBe(1000);
     });

     it('should set tokenCount in the store', () => {
          component.tokenCount = 5000;

          expect(mptStoreService.setField).toHaveBeenCalledWith('tokenCount', 5000);
          expect(component.tokenCount).toBe(5000);
     });

     it('should support a null tokenCount value', () => {
          component.tokenCount = null as any;

          expect(mptStoreService.setField).toHaveBeenCalledWith('tokenCount', null);
     });

     // ---------------------------------------------------------
     // Transfer fee getter/setter
     // ---------------------------------------------------------

     it('should return transferFee from the store', () => {
          transferFeeSignal.set(500);

          expect(component.transferFee).toBe(500);
     });

     it('should set transferFee in the store', () => {
          component.transferFee = 1000;

          expect(mptStoreService.setField).toHaveBeenCalledWith('transferFee', 1000);
          expect(component.transferFee).toBe(1000);
     });

     it('should support a null transferFee value', () => {
          component.transferFee = null as any;

          expect(mptStoreService.setField).toHaveBeenCalledWith('transferFee', null);
     });

     // ---------------------------------------------------------
     // Metadata getter/setter
     // ---------------------------------------------------------

     it('should return metadata from the store', () => {
          const testMetadata = '{"test":"value"}';
          metadataSignal.set(testMetadata);

          expect(component.metaData).toBe(testMetadata);
     });

     it('should set metadata in the store', () => {
          const newMetadata = '{"new":"data"}';

          component.metaData = newMetadata;

          expect(mptStoreService.setField).toHaveBeenCalledWith('metaData', newMetadata);
          expect(component.metaData).toBe(newMetadata);
     });

     // ---------------------------------------------------------
     // JSON editor
     // ---------------------------------------------------------

     it('should format JSON when the editor exists', () => {
          (component as any).jsonEditor = mockJsonEditor;

          component.formatJson();

          expect(mockJsonEditor.format).toHaveBeenCalled();
     });

     it('should not throw when the JSON editor is undefined', () => {
          (component as any).jsonEditor = undefined;

          expect(() => component.formatJson()).not.toThrow();
     });

     it('should load example metadata into the store', () => {
          component.loadExampleMetadata();

          expect(mptStoreService.setField).toHaveBeenCalledWith('metaData', metadataExample);
     });

     it('should format the editor after loading example metadata', async () => {
          (component as any).jsonEditor = mockJsonEditor;

          component.loadExampleMetadata();

          await Promise.resolve();

          expect(mockJsonEditor.format).toHaveBeenCalled();
     });

     it('should safely load example metadata when the editor is undefined', async () => {
          (component as any).jsonEditor = undefined;

          expect(() => component.loadExampleMetadata()).not.toThrow();

          await Promise.resolve();
     });

     it('should load valid JSON as the example metadata', () => {
          component.loadExampleMetadata();

          expect(() => JSON.parse(metadataSignal())).not.toThrow();
          expect(JSON.parse(metadataSignal()).t).toBe('TBILL');
     });

     // ---------------------------------------------------------
     // Metadata changes
     // ---------------------------------------------------------

     it('should trim metadata before setting it in the store', () => {
          component.onMetadataChanged('  {"test":"value"}  ');

          expect(mptStoreService.setField).toHaveBeenCalledWith('metaData', '{"test":"value"}');
     });

     it('should handle empty metadata', () => {
          component.onMetadataChanged('');

          expect(mptStoreService.setField).toHaveBeenCalledWith('metaData', '');
     });

     it('should trim metadata containing only spaces to an empty string', () => {
          component.onMetadataChanged('   ');

          expect(mptStoreService.setField).toHaveBeenCalledWith('metaData', '');
     });

     it('should preserve internal whitespace while trimming metadata', () => {
          const metadata = '  {\n  "name": "Test"\n}  ';

          component.onMetadataChanged(metadata);

          expect(mptStoreService.setField).toHaveBeenCalledWith('metaData', '{\n  "name": "Test"\n}');
     });

     // ---------------------------------------------------------
     // Preset values
     // ---------------------------------------------------------

     it('should set a token count preset', () => {
          component.setPresetTokenCount(1000000);

          expect(mptStoreService.setField).toHaveBeenCalledWith('tokenCount', 1000000);
     });

     it('should set an asset scale preset', () => {
          component.setPresetAssetScale(8);

          expect(mptStoreService.setField).toHaveBeenCalledWith('assetScale', 8);
     });

     it('should set a transfer fee preset', () => {
          component.setPresetTransferFee(500);

          expect(mptStoreService.setField).toHaveBeenCalledWith('transferFee', 500);
     });

     it('should allow a zero transfer fee preset', () => {
          component.setPresetTransferFee(0);

          expect(mptStoreService.setField).toHaveBeenCalledWith('transferFee', 0);
     });

     // ---------------------------------------------------------
     // Clear fields
     // ---------------------------------------------------------

     it('should clear tokenCount', () => {
          component.clearField('tokenCount');

          expect(mptStoreService.setField).toHaveBeenCalledWith('tokenCount', null);
     });

     it('should clear assetScale', () => {
          component.clearField('assetScale');

          expect(mptStoreService.setField).toHaveBeenCalledWith('assetScale', null);
     });

     it('should clear transferFee', () => {
          component.clearField('transferFee');

          expect(mptStoreService.setField).toHaveBeenCalledWith('transferFee', null);
     });

     // ---------------------------------------------------------
     // Permissioned domain selection
     // ---------------------------------------------------------

     it('should set the selected permissioned domain ID', () => {
          component.onPermissionedDomainSelected(mockDomainItem);

          expect(permissionedDomainStoreService.setField).toHaveBeenCalledWith('domainId', 'AABBCCDD');

          expect(domainIdSignal()).toBe('AABBCCDD');
     });

     it('should clear the permissioned domain ID when selection is null', () => {
          domainIdSignal.set('AABBCCDD');

          component.onPermissionedDomainSelected(null);

          expect(permissionedDomainStoreService.setField).toHaveBeenCalledWith('domainId', '');

          expect(domainIdSignal()).toBe('');
     });

     // ---------------------------------------------------------
     // Helper visibility toggles
     // ---------------------------------------------------------

     it('should toggle the asset scale helper on', () => {
          component.toggleAssetScaleHelper();

          expect(component.showAssetScaleHelper()).toBeTrue();
     });

     it('should toggle the asset scale helper off', () => {
          component.showAssetScaleHelper.set(true);

          component.toggleAssetScaleHelper();

          expect(component.showAssetScaleHelper()).toBeFalse();
     });

     it('should toggle the transfer fee helper on', () => {
          component.toggleTransferFeeHelper();

          expect(component.showTransferFeeHelper()).toBeTrue();
     });

     it('should toggle the transfer fee helper off', () => {
          component.showTransferFeeHelper.set(true);

          component.toggleTransferFeeHelper();

          expect(component.showTransferFeeHelper()).toBeFalse();
     });

     it('should toggle the metadata helper on', () => {
          component.toggleMptMetadataHelper();

          expect(component.showMptMetadataHelper()).toBeTrue();
     });

     it('should toggle the metadata helper off', () => {
          component.showMptMetadataHelper.set(true);

          component.toggleMptMetadataHelper();

          expect(component.showMptMetadataHelper()).toBeFalse();
     });

     it('should toggle the maximum tokens helper on', () => {
          component.toggleMaxTokensHelper();

          expect(component.showMaxTokensHelper()).toBeTrue();
     });

     it('should toggle the maximum tokens helper off', () => {
          component.showMaxTokensHelper.set(true);

          component.toggleMaxTokensHelper();

          expect(component.showMaxTokensHelper()).toBeFalse();
     });

     it('should toggle the domain ID helper on', () => {
          component.toggleDomainIdHelper();

          expect(component.showDomainIdHelper()).toBeTrue();
     });

     it('should toggle the domain ID helper off', () => {
          component.showDomainIdHelper.set(true);

          component.toggleDomainIdHelper();

          expect(component.showDomainIdHelper()).toBeFalse();
     });

     it('should toggle the optional fields helper on', () => {
          component.toggleOptionalFieldsHelper();

          expect(component.showOptionalFieldsHelper()).toBeTrue();
     });

     it('should toggle the optional fields helper off', () => {
          component.showOptionalFieldsHelper.set(true);

          component.toggleOptionalFieldsHelper();

          expect(component.showOptionalFieldsHelper()).toBeFalse();
     });

     // ---------------------------------------------------------
     // Focus state
     // ---------------------------------------------------------

     it('should initialize focus signals as false', () => {
          expect(component.isFocused()).toBeFalse();
          expect(component.isFocusedTokenCount()).toBeFalse();
          expect(component.isFocusedAssetScale()).toBeFalse();
     });

     it('should allow focus signals to be updated', () => {
          component.isFocused.set(true);
          component.isFocusedTokenCount.set(true);
          component.isFocusedAssetScale.set(true);

          expect(component.isFocused()).toBeTrue();
          expect(component.isFocusedTokenCount()).toBeTrue();
          expect(component.isFocusedAssetScale()).toBeTrue();
     });

     // ---------------------------------------------------------
     // Transaction options
     // ---------------------------------------------------------

     it('should initialize MPT options validation error as false', () => {
          expect(component.mptOptionsValidationError()).toBeFalse();
     });

     it('should update MPT options validation error when options are invalid', () => {
          component.onOptionsValidationChange({ hasError: true });

          expect(component.mptOptionsValidationError()).toBeTrue();
     });

     it('should clear MPT options validation error when options are valid', () => {
          component.mptOptionsValidationError.set(true);

          component.onOptionsValidationChange({ hasError: false });

          expect(component.mptOptionsValidationError()).toBeFalse();
     });

     it('should enable transaction options', () => {
          component.toggleOptions(true);

          expect(txUiService.wantsOptions()).toBeTrue();
     });

     it('should disable transaction options', () => {
          txUiService.wantsOptions.set(true);

          component.toggleOptions(false);

          expect(txUiService.wantsOptions()).toBeFalse();
     });

     it('should toggle transaction options using the current state', () => {
          component.toggleOptions(!txUiService.wantsOptions());

          expect(txUiService.wantsOptions()).toBeTrue();

          component.toggleOptions(!txUiService.wantsOptions());

          expect(txUiService.wantsOptions()).toBeFalse();
     });

     // ---------------------------------------------------------
     // Validation effect
     // ---------------------------------------------------------

     it('should emit canCreateMpt when the component initializes', () => {
          const emitSpy = spyOn(component.canCreateMptChange, 'emit');

          mptValidator.canCreateMpt.and.returnValue(true);
          fixture.detectChanges();

          expect(emitSpy).toHaveBeenCalledWith(true);
     });

     it('should emit false when the MPT validator reports invalid data', () => {
          const emitSpy = spyOn(component.canCreateMptChange, 'emit');

          mptValidator.canCreateMpt.and.returnValue(false);

          // Trigger the effect by changing a tracked dependency.
          domainIdSignal.set('AABBCCDD');
          fixture.detectChanges();

          expect(emitSpy).toHaveBeenCalledWith(false);
     });

     it('should emit validation errors from the MPT validator', () => {
          const errors = ['Invalid token count', 'Invalid asset scale'];
          const emitSpy = spyOn(component.validationErrorsChange, 'emit');

          mptValidator.getAllValidationErrors.and.returnValue(errors);

          domainIdSignal.set('AABBCCDD');
          fixture.detectChanges();

          expect(emitSpy).toHaveBeenCalledWith(errors);
     });

     it('should add a domain ID validation error when the domain ID is invalid', () => {
          const emitSpy = spyOn(component.validationErrorsChange, 'emit');

          domainIdSignal.set('INVALID');
          domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);

          fixture.detectChanges();

          expect(emitSpy).toHaveBeenCalledWith(jasmine.arrayContaining(['Domain ID must be a valid hex string with an even number of characters.']));
     });

     it('should disable MPT creation when the domain ID is invalid', () => {
          const emitSpy = spyOn(component.canCreateMptChange, 'emit');

          domainIdSignal.set('INVALID');
          domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);

          fixture.detectChanges();

          expect(emitSpy).toHaveBeenCalledWith(false);
     });

     it('should not add a domain ID error when no domain ID is selected', () => {
          const emitSpy = spyOn(component.validationErrorsChange, 'emit');

          domainIdSignal.set('');
          domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);

          fixture.detectChanges();

          const emittedErrors = emitSpy.calls.mostRecent().args[0];

          expect(emittedErrors).not.toContain('Domain ID must be a valid hex string with an even number of characters.');
     });

     it('should emit valid status when the domain ID is valid', () => {
          const emitSpy = spyOn(component.canCreateMptChange, 'emit');

          domainIdSignal.set('AABBCCDD');
          domainIdValidatorService.hasInvalidDomainId.and.returnValue(false);
          mptValidator.canCreateMpt.and.returnValue(true);

          fixture.detectChanges();

          expect(emitSpy).toHaveBeenCalledWith(true);
     });

     // ---------------------------------------------------------
     // Injected services
     // ---------------------------------------------------------

     it('should expose the injected MPT store service', () => {
          expect(component.mptStoreService).toBe(mptStoreService);
     });

     it('should expose the injected transaction view model', () => {
          expect(component.viewModel).toBe(viewModel);
     });

     it('should expose the injected MPT utility service', () => {
          expect(component.mptUtil).toBe(mptUtil);
     });

     it('should expose the injected MPT validator service', () => {
          expect(component.mptValidator).toBe(mptValidator);
     });

     it('should expose the injected amount validator service', () => {
          expect(component.amountValidatorService).toBe(amountValidatorService);
     });

     it('should expose the injected utility service', () => {
          expect(component.utilsService).toBe(utilsService);
     });

     it('should expose the injected permissioned domain store service', () => {
          expect(component.permissionedDomainStoreService).toBe(permissionedDomainStoreService);
     });

     it('should expose the injected domain ID validator service', () => {
          expect(component.domainIdValidatorService).toBe(domainIdValidatorService);
     });

     it('should expose the injected transaction UI service', () => {
          expect(component.txUiService).toBe(txUiService);
     });

     // ---------------------------------------------------------
     // Preset and helper constants
     // ---------------------------------------------------------

     it('should expose the asset scale presets', () => {
          expect(component.assetScalePresets).toBeDefined();
          expect(Array.isArray(component.assetScalePresets)).toBeTrue();
     });

     it('should expose the token count presets', () => {
          expect(component.tokenCountPresets).toBeDefined();
          expect(Array.isArray(component.tokenCountPresets)).toBeTrue();
     });

     it('should expose the transfer fee presets', () => {
          expect(component.transferFeePresets).toBeDefined();
          expect(Array.isArray(component.transferFeePresets)).toBeTrue();
     });

     it('should expose the transfer fee helper items', () => {
          expect(component.transferFeeHelperItems).toBeDefined();
     });

     it('should expose the asset scale helper items', () => {
          expect(component.assetScaleHelperItems).toBeDefined();
     });

     it('should expose the metadata helper items', () => {
          expect(component.mptMetadataHelperItems).toBeDefined();
     });

     it('should expose the maximum token helper items', () => {
          expect(component.mptMaxTokenHelperItems).toBeDefined();
     });

     it('should expose the domain ID helper items', () => {
          expect(component.domainIdHelperItems).toBeDefined();
     });

     it('should expose the optional fields helper items', () => {
          expect(component.optionalFieldsHelperItems).toBeDefined();
     });

     // ---------------------------------------------------------
     // Sequential updates
     // ---------------------------------------------------------

     it('should handle rapid sequential store updates', () => {
          component.assetScale = 2;
          component.tokenCount = 100;
          component.transferFee = 250;
          component.metaData = '{"test":1}';

          expect(mptStoreService.setField).toHaveBeenCalledTimes(4);
          expect(component.assetScale).toBe(2);
          expect(component.tokenCount).toBe(100);
          expect(component.transferFee).toBe(250);
          expect(component.metaData).toBe('{"test":1}');
     });
});

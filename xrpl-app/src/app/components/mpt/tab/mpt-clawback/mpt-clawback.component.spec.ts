import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { MptClawbackComponent } from './mpt-clawback.component';
import { MptTransactionViewModelService } from '../../../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { MptSendValidatorService } from '../../../../services/shared/validators/mpt/mpt-send-validator/mpt-send-validator.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { MptAuthorizeValidatorService } from '../../../../services/shared/validators/mpt/mpt-authorize-validator/mpt-authorize-validator.service';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';

describe('MptClawbackComponent', () => {
     let component: MptClawbackComponent;
     let fixture: ComponentFixture<MptClawbackComponent>;

     // Services
     let mptStoreService: any;
     let viewModel: any;
     let mptUtil: any;
     let amountValidatorService: any;
     let mptSendValidator: any;
     let utilsService: any;
     let mptAuthorizeValidator: any;

     // Writable signals
     let mptIssuanceIdSignal: WritableSignal<string>;
     let amountSignal: WritableSignal<string>;
     let destinationSignal: WritableSignal<string>;
     let mptItemsSignal: WritableSignal<any[]>;
     let issuerMptItemsSignal: WritableSignal<SelectItem[]>;
     let nonIssuerMptSelectionSignal: WritableSignal<any>;

     // Mock data
     const mockDestinationItems = [
          { id: 'rDest1', display: 'Destination 1' },
          { id: 'rDest2', display: 'Destination 2' },
     ] as SelectItem[];

     const mockMptItems = [
          { id: 'mpt123', display: 'MPT • 1000 held', assetScale: 0 },
          { id: 'mpt456', display: 'MPT • 250.50 held', assetScale: 2 },
          { id: 'mpt789', display: 'MPT • 5000 held', assetScale: 6 },
     ];

     const mockIssuerMptItems = [
          { id: 'mpt123', display: 'Test Token', secondary: 'Issuer One' },
          { id: 'mpt456', display: 'Another Token', secondary: 'Issuer Two' },
          { id: 'mpt789', display: 'Demo Asset', secondary: 'Example Issuer' },
     ] as SelectItem[];

     const mockSelectedMpt = {
          id: 'mpt999',
          display: 'Non-Issuer Token',
          secondary: 'External Issuer',
     };

     beforeEach(async () => {
          // Initialize writable signals
          mptIssuanceIdSignal = signal('');
          amountSignal = signal('');
          destinationSignal = signal('');

          mptItemsSignal = signal(mockMptItems);
          issuerMptItemsSignal = signal(mockIssuerMptItems);
          nonIssuerMptSelectionSignal = signal(null);

          // Store mock
          mptStoreService = {
               mptIssuanceId: mptIssuanceIdSignal.asReadonly(),
               amount: amountSignal.asReadonly(),
               destination: destinationSignal.asReadonly(),
               setField: jasmine.createSpy('setField'),
          };

          // View model mock
          viewModel = {
               mptItems: mptItemsSignal.asReadonly(),
               issuerMptItems: issuerMptItemsSignal.asReadonly(),
               nonIssuerMptSelection: nonIssuerMptSelectionSignal,
               isMptIssuedBySelectedWallet: jasmine.createSpy('isMptIssuedBySelectedWallet').and.returnValue(true),
          };

          // Utility mock
          mptUtil = {
               formatMptAmount: jasmine.createSpy('formatMptAmount').and.returnValue('Formatted Amount'),
          };

          // Amount validator mock
          amountValidatorService = {};

          // MPT send validator mock
          mptSendValidator = {
               canSendMpt: jasmine.createSpy('canSendMpt').and.returnValue(true),
               getAllValidationErrors: jasmine.createSpy('getAllValidationErrors').and.returnValue([]),
               setDestinationValidation: jasmine.createSpy('setDestinationValidation'),
          };

          // Other services
          utilsService = {};

          mptAuthorizeValidator = {
               validateMptIssuanceId: jasmine.createSpy('validateMptIssuanceId'),
          };

          await TestBed.configureTestingModule({
               imports: [MptClawbackComponent],
               providers: [
                    { provide: MptStoreService, useValue: mptStoreService },
                    { provide: MptTransactionViewModelService, useValue: viewModel },
                    { provide: MptUtilService, useValue: mptUtil },
                    { provide: AmountValidatorService, useValue: amountValidatorService },
                    { provide: MptSendValidatorService, useValue: mptSendValidator },
                    { provide: UtilsService, useValue: utilsService },
                    { provide: MptAuthorizeValidatorService, useValue: mptAuthorizeValidator },
               ],
          })
               .overrideComponent(MptClawbackComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(MptClawbackComponent);
          component = fixture.componentInstance;

          // Set required inputs
          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('mptItems', mockMptItems);

          fixture.detectChanges();
     });

     // -------------------------------------------------------------------------
     // Component creation
     // -------------------------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // -------------------------------------------------------------------------
     // Input signals
     // -------------------------------------------------------------------------

     describe('Input signals', () => {
          it('should accept destinationItems input', () => {
               expect(component.destinationItems()).toEqual(mockDestinationItems);
          });

          it('should accept mptItems input', () => {
               expect(component.mptItems()).toEqual(mockMptItems);
          });

          it('should use null as the default selectedDestinationItem', () => {
               expect(component.selectedDestinationItem()).toBeNull();
          });

          it('should accept selectedDestinationItem input', () => {
               const item = { id: 'rDest1', display: 'Destination 1' };

               fixture.componentRef.setInput('selectedDestinationItem', item);
               fixture.detectChanges();

               expect(component.selectedDestinationItem()).toEqual(item);
          });

          it('should use an empty string as the default currentAddress', () => {
               expect(component.currentAddress()).toBe('');
          });

          it('should accept currentAddress input', () => {
               fixture.componentRef.setInput('currentAddress', 'rCurrentAddress');
               fixture.detectChanges();

               expect(component.currentAddress()).toBe('rCurrentAddress');
          });

          it('should accept selectedDestinationAddr input', () => {
               fixture.componentRef.setInput('selectedDestinationAddr', 'rDestination');
               fixture.detectChanges();

               expect(component.selectedDestinationAddr()).toBe('rDestination');
          });

          it('should return undefined as the default selectedDestinationAddr', () => {
               expect(component.selectedDestinationAddr()).toBeUndefined();
          });

          it('should use an empty string as the default lastIntendedDestination', () => {
               expect(component.lastIntendedDestination()).toBe('');
          });

          it('should accept lastIntendedDestination input', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rLastDestination');
               fixture.detectChanges();

               expect(component.lastIntendedDestination()).toBe('rLastDestination');
          });

          it('should accept destinationSearchQuery input', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'search query');
               fixture.detectChanges();

               expect(component.destinationSearchQuery()).toBe('search query');
          });

          it('should return undefined as the default destinationSearchQuery', () => {
               expect(component.destinationSearchQuery()).toBeUndefined();
          });
     });

     // -------------------------------------------------------------------------
     // Output signals
     // -------------------------------------------------------------------------

     describe('Output signals', () => {
          it('should have selectedDestinationAddress output', () => {
               expect(component.selectedDestinationAddress).toBeDefined();
          });

          it('should have selectedMPT output', () => {
               expect(component.selectedMPT).toBeDefined();
          });

          it('should have canSendMptChange output', () => {
               expect(component.canSendMptChange).toBeDefined();
          });

          it('should have validationErrorsChange output', () => {
               expect(component.validationErrorsChange).toBeDefined();
          });

          it('should have clearFields output', () => {
               expect(component.clearFields).toBeDefined();
          });

          it('should have searchQueryChange output', () => {
               expect(component.searchQueryChange).toBeDefined();
          });

          it('should have destinationChange output', () => {
               expect(component.destinationChange).toBeDefined();
          });

          it('should have toggleOptions output', () => {
               expect(component.toggleOptions).toBeDefined();
          });

          it('should have canSendXrpChange output', () => {
               expect(component.canSendXrpChange).toBeDefined();
          });

          it('should emit selectedDestinationAddress', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               component.selectedDestinationAddress.emit('rDestination');

               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('rDestination');
          });

          it('should emit selectedMPT', () => {
               spyOn(component.selectedMPT, 'emit');

               const item = { id: 'mpt123', display: 'Test MPT' } as SelectItem;

               component.selectedMPT.emit(item);

               expect(component.selectedMPT.emit).toHaveBeenCalledWith(item);
          });
     });

     // -------------------------------------------------------------------------
     // Helper items and preset amounts
     // -------------------------------------------------------------------------

     describe('Helper items and preset amounts', () => {
          it('should expose MPT clawback select helper items', () => {
               expect(component.mptClawbackSelectHelperItems).toBeDefined();
          });

          it('should expose MPT issuance ID helper items', () => {
               expect(component.mptIssuanceIdHelperItems).toBeDefined();
          });

          it('should expose MPT holder helper items', () => {
               expect(component.mptHolderHelperItems).toBeDefined();
          });

          it('should expose MPT clawback amount helper items', () => {
               expect(component.mptClawbackAmountHelperItems).toBeDefined();
          });

          it('should expose MPT ID examples', () => {
               expect(component.mptIdExamples).toBeDefined();
          });

          it('should expose the expected amount presets', () => {
               expect(component.amountPresets).toEqual([10, 100, 1000, 10000, 100000]);
          });
     });

     // -------------------------------------------------------------------------
     // Computed signals
     // -------------------------------------------------------------------------

     describe('showIssuerRequiredWarning', () => {
          it('should return false when no non-issuer MPT is selected', () => {
               nonIssuerMptSelectionSignal.set(null);

               expect(component.showIssuerRequiredWarning()).toBeFalse();
          });

          it('should return false when MPT is issued by the selected wallet', () => {
               nonIssuerMptSelectionSignal.set(mockSelectedMpt);
               viewModel.isMptIssuedBySelectedWallet.and.returnValue(true);

               expect(component.showIssuerRequiredWarning()).toBeFalse();
               expect(viewModel.isMptIssuedBySelectedWallet).toHaveBeenCalledWith(mockSelectedMpt);
          });

          it('should return true when MPT is not issued by the selected wallet', () => {
               nonIssuerMptSelectionSignal.set(mockSelectedMpt);
               viewModel.isMptIssuedBySelectedWallet.and.returnValue(false);

               expect(component.showIssuerRequiredWarning()).toBeTrue();
          });

          it('should update when non-issuer MPT selection changes', () => {
               nonIssuerMptSelectionSignal.set(mockSelectedMpt);
               viewModel.isMptIssuedBySelectedWallet.and.returnValue(false);

               expect(component.showIssuerRequiredWarning()).toBeTrue();

               nonIssuerMptSelectionSignal.set(null);

               expect(component.showIssuerRequiredWarning()).toBeFalse();
          });
     });

     // -------------------------------------------------------------------------
     // Store getters and setters
     // -------------------------------------------------------------------------

     describe('mptIssuanceId', () => {
          it('should return MPT issuance ID from store', () => {
               mptIssuanceIdSignal.set('mpt123');

               expect(component.mptIssuanceId).toBe('mpt123');
          });

          it('should set MPT issuance ID in store', () => {
               component.mptIssuanceId = 'mpt456';

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'mpt456');
          });

          it('should handle empty MPT issuance ID', () => {
               component.mptIssuanceId = '';

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });
     });

     describe('amount', () => {
          it('should return amount from store', () => {
               amountSignal.set('100');

               expect(component.amount).toBe('100');
          });

          it('should return empty amount from store', () => {
               expect(component.amount).toBe('');
          });

          it('should set amount in store', () => {
               component.amount = '500';

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '500');
          });

          it('should handle empty amount', () => {
               component.amount = '';

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '');
          });
     });

     describe('destination', () => {
          it('should return destination from store', () => {
               destinationSignal.set('rDestination');

               expect(component.destination).toBe('rDestination');
          });

          it('should return empty destination from store', () => {
               expect(component.destination).toBe('');
          });

          it('should set destination in store', () => {
               component.destination = 'rNewDestination';

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', 'rNewDestination');
          });

          it('should handle empty destination', () => {
               component.destination = '';

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', '');
          });
     });

     // -------------------------------------------------------------------------
     // Destination handling
     // -------------------------------------------------------------------------

     describe('onDestinationValidationChange', () => {
          it('should set destination validity to true', () => {
               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeTrue();
               expect(mptSendValidator.setDestinationValidation).toHaveBeenCalledWith(true);
          });

          it('should set destination validity to false', () => {
               component.onDestinationValidationChange(false);

               expect(component.isDestinationValid()).toBeFalse();
               expect(mptSendValidator.setDestinationValidation).toHaveBeenCalledWith(false);
          });
     });

     describe('onDestinationChange', () => {
          it('should update destination and emit selected address', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               const item = { id: 'rDest123', display: 'Destination' } as SelectItem;

               component.onDestinationChange(item);

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', 'rDest123');
               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('rDest123');
          });

          it('should emit empty string when item is null', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               component.onDestinationChange(null);

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', '');
               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('');
          });

          it('should handle an item with empty ID', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               component.onDestinationChange({ id: '', display: 'Empty' } as SelectItem);

               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('');
          });

          it('should handle an item with undefined ID', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               component.onDestinationChange({ display: 'No ID' } as SelectItem);

               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('');
          });
     });

     describe('onSearchQueryChange', () => {
          it('should emit the search query', () => {
               spyOn(component.searchQueryChange, 'emit');

               component.onSearchQueryChange('rSearchAddress');

               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('rSearchAddress');
          });

          it('should update destination in store', () => {
               component.onSearchQueryChange('rSearchAddress');

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', 'rSearchAddress');
          });

          it('should handle empty search query', () => {
               spyOn(component.searchQueryChange, 'emit');

               component.onSearchQueryChange('');

               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('');
               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', '');
          });
     });

     // -------------------------------------------------------------------------
     // MPT issuance ID handling
     // -------------------------------------------------------------------------

     describe('setMptIssuanceId', () => {
          it('should set MPT issuance ID in store', () => {
               component.setMptIssuanceId('mpt123');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'mpt123');
          });

          it('should handle empty MPT issuance ID', () => {
               component.setMptIssuanceId('');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });
     });

     describe('onMptIssuanceIdBlur', () => {
          it('should set focus state to false', () => {
               component.isMptIssuanceIdFocused.set(true);

               component.onMptIssuanceIdBlur();

               expect(component.isMptIssuanceIdFocused()).toBeFalse();
          });

          it('should validate MPT issuance ID on blur', () => {
               mptIssuanceIdSignal.set('mpt123');

               component.onMptIssuanceIdBlur();

               expect(mptAuthorizeValidator.validateMptIssuanceId).toHaveBeenCalledWith('mpt123');
          });

          it('should validate empty MPT issuance ID on blur', () => {
               component.onMptIssuanceIdBlur();

               expect(mptAuthorizeValidator.validateMptIssuanceId).toHaveBeenCalledWith('');
          });
     });

     describe('onMptIssuanceIdFocus', () => {
          it('should set focus state to true', () => {
               component.onMptIssuanceIdFocus();

               expect(component.isMptIssuanceIdFocused()).toBeTrue();
          });
     });

     describe('clearMptIssuanceId', () => {
          it('should clear MPT issuance ID', () => {
               component.clearMptIssuanceId();

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });
     });

     describe('setExampleMptId', () => {
          it('should set example MPT issuance ID', () => {
               component.setExampleMptId('exampleMpt123');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'exampleMpt123');
          });
     });

     // -------------------------------------------------------------------------
     // MPT selection
     // -------------------------------------------------------------------------

     describe('onMptSelection', () => {
          it('should clear MPT search query when an MPT is selected', () => {
               component.onMptSearchQueryChange('test search');

               component.onMptSelection({ id: 'mpt123', display: 'Test MPT' } as SelectItem);

               expect(component.mptSearchQuery()).toBe('');
          });

          it('should clear non-issuer MPT selection when an MPT is selected', () => {
               nonIssuerMptSelectionSignal.set(mockSelectedMpt);

               component.onMptSelection({ id: 'mpt123', display: 'Test MPT' } as SelectItem);

               expect(nonIssuerMptSelectionSignal()).toBeNull();
          });

          it('should set MPT issuance ID when an MPT is selected', () => {
               const item = { id: 'mpt123', display: 'Test MPT' } as SelectItem;

               component.onMptSelection(item);

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'mpt123');
          });

          it('should emit selected MPT when an MPT is selected', () => {
               spyOn(component.selectedMPT, 'emit');

               const item = { id: 'mpt123', display: 'Test MPT' } as SelectItem;

               component.onMptSelection(item);

               expect(component.selectedMPT.emit).toHaveBeenCalledWith(item);
          });

          it('should clear MPT issuance ID when null is selected', () => {
               component.onMptSelection(null);

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });

          it('should clear amount when null is selected', () => {
               component.onMptSelection(null);

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '');
          });

          it('should emit null when no MPT is selected', () => {
               spyOn(component.selectedMPT, 'emit');

               component.onMptSelection(null);

               expect(component.selectedMPT.emit).toHaveBeenCalledWith(null);
          });

          it('should clear issuance ID and amount when item has no ID', () => {
               component.onMptSelection({ display: 'No ID' } as SelectItem);

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '');
          });

          it('should clear non-issuer selection when null is selected', () => {
               nonIssuerMptSelectionSignal.set(mockSelectedMpt);

               component.onMptSelection(null);

               expect(nonIssuerMptSelectionSignal()).toBeNull();
          });
     });

     describe('onMptSearchQueryChange', () => {
          it('should update MPT search query', () => {
               component.onMptSearchQueryChange('Test Token');

               expect(component.mptSearchQuery()).toBe('Test Token');
          });

          it('should handle empty search query', () => {
               component.onMptSearchQueryChange('');

               expect(component.mptSearchQuery()).toBe('');
          });

          it('should replace the previous search query', () => {
               component.onMptSearchQueryChange('First');
               component.onMptSearchQueryChange('Second');

               expect(component.mptSearchQuery()).toBe('Second');
          });
     });

     // -------------------------------------------------------------------------
     // Field clearing
     // -------------------------------------------------------------------------

     describe('clearField', () => {
          it('should clear MPT issuance ID', () => {
               component.clearField('mptIssuanceId');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });

          it('should clear amount', () => {
               component.clearField('amount');

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '');
          });

          it('should clear destination', () => {
               component.clearField('destination');

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', '');
          });

          it('should only update the requested field', () => {
               component.clearField('amount');

               expect(mptStoreService.setField).toHaveBeenCalledTimes(1);
               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '');
          });
     });

     // -------------------------------------------------------------------------
     // Preset amounts
     // -------------------------------------------------------------------------

     describe('setPresetAmount', () => {
          it('should set preset amount to string', () => {
               component.setPresetAmount(100);

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '100');
          });

          it('should handle zero amount', () => {
               component.setPresetAmount(0);

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '0');
          });

          it('should handle decimal amounts', () => {
               component.setPresetAmount(10.5);

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '10.5');
          });

          it('should handle large preset amounts', () => {
               component.setPresetAmount(100000);

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '100000');
          });
     });

     // -------------------------------------------------------------------------
     // Helper toggles
     // -------------------------------------------------------------------------

     describe('toggleMptHelper', () => {
          it('should toggle MPT clawback helper from false to true', () => {
               component.toggleMptHelper();

               expect(component.showMptClawbackSelectHelper()).toBeTrue();
          });

          it('should toggle MPT clawback helper from true to false', () => {
               component.showMptClawbackSelectHelper.set(true);

               component.toggleMptHelper();

               expect(component.showMptClawbackSelectHelper()).toBeFalse();
          });
     });

     describe('toggleMptIssuanceHelper', () => {
          it('should toggle MPT issuance ID helper from false to true', () => {
               component.toggleMptIssuanceHelper();

               expect(component.showMptIssuanceIdHelper()).toBeTrue();
          });

          it('should toggle MPT issuance ID helper from true to false', () => {
               component.showMptIssuanceIdHelper.set(true);

               component.toggleMptIssuanceHelper();

               expect(component.showMptIssuanceIdHelper()).toBeFalse();
          });
     });

     describe('toggleDestinationHelper', () => {
          it('should toggle MPT holder helper from false to true', () => {
               component.toggleDestinationHelper();

               expect(component.showMptHolderHelper()).toBeTrue();
          });

          it('should toggle MPT holder helper from true to false', () => {
               component.showMptHolderHelper.set(true);

               component.toggleDestinationHelper();

               expect(component.showMptHolderHelper()).toBeFalse();
          });
     });

     describe('toggleAmountHelper', () => {
          it('should toggle MPT clawback amount helper from false to true', () => {
               component.toggleAmountHelper();

               expect(component.showMptClawbackAmountHelper()).toBeTrue();
          });

          it('should toggle MPT clawback amount helper from true to false', () => {
               component.showMptClawbackAmountHelper.set(true);

               component.toggleAmountHelper();

               expect(component.showMptClawbackAmountHelper()).toBeFalse();
          });
     });

     // -------------------------------------------------------------------------
     // Available balance
     // -------------------------------------------------------------------------

     describe('getAvailableBalance', () => {
          it('should return zero when selected MPT does not exist', () => {
               mptIssuanceIdSignal.set('nonexistent');

               expect(component.getAvailableBalance()).toBe('0');
          });

          it('should return zero when no MPT issuance ID exists', () => {
               mptIssuanceIdSignal.set('');

               expect(component.getAvailableBalance()).toBe('0');
          });

          it('should extract whole number balance from MPT display', () => {
               mptIssuanceIdSignal.set('mpt123');

               expect(component.getAvailableBalance()).toBe('1000');
          });

          it('should extract decimal balance from MPT display', () => {
               mptIssuanceIdSignal.set('mpt456');

               expect(component.getAvailableBalance()).toBe('250.50');
          });

          it('should extract balance from another MPT', () => {
               mptIssuanceIdSignal.set('mpt789');

               expect(component.getAvailableBalance()).toBe('5000');
          });

          it('should return zero when display does not match expected format', () => {
               mptItemsSignal.set([{ id: 'mptTest', display: 'Test MPT balance: 1000' }]);
               mptIssuanceIdSignal.set('mptTest');

               expect(component.getAvailableBalance()).toBe('0');
          });

          it('should return zero when display has no numeric balance', () => {
               mptItemsSignal.set([{ id: 'mptTest', display: 'MPT • held' }]);
               mptIssuanceIdSignal.set('mptTest');

               expect(component.getAvailableBalance()).toBe('0');
          });

          it('should extract the first matching numeric amount', () => {
               mptItemsSignal.set([{ id: 'mptTest', display: 'MPT • 123.45 held' }]);
               mptIssuanceIdSignal.set('mptTest');

               expect(component.getAvailableBalance()).toBe('123.45');
          });
     });

     // -------------------------------------------------------------------------
     // Amount formatting
     // -------------------------------------------------------------------------

     describe('formatAmountWithScale', () => {
          it('should return original amount when MPT does not exist', () => {
               mptIssuanceIdSignal.set('nonexistent');

               expect(component.formatAmountWithScale('100')).toBe('100');
               expect(mptUtil.formatMptAmount).not.toHaveBeenCalled();
          });

          it('should return empty amount when amount is empty', () => {
               mptIssuanceIdSignal.set('mpt123');

               expect(component.formatAmountWithScale('')).toBe('');
               expect(mptUtil.formatMptAmount).not.toHaveBeenCalled();
          });

          it('should return original amount when asset scale is zero', () => {
               mptIssuanceIdSignal.set('mpt123');

               expect(component.formatAmountWithScale('1000')).toBe('1000');
               expect(mptUtil.formatMptAmount).not.toHaveBeenCalled();
          });

          it('should format amount when asset scale is greater than zero', () => {
               mptIssuanceIdSignal.set('mpt456');

               expect(component.formatAmountWithScale('100')).toBe('Formatted Amount');
               expect(mptUtil.formatMptAmount).toHaveBeenCalledWith('100', 2);
          });

          it('should use the selected MPT asset scale', () => {
               mptIssuanceIdSignal.set('mpt789');

               component.formatAmountWithScale('500');

               expect(mptUtil.formatMptAmount).toHaveBeenCalledWith('500', 6);
          });

          it('should use zero asset scale when assetScale is undefined', () => {
               mptItemsSignal.set([{ id: 'mptTest', display: 'MPT • 1000 held' }]);
               mptIssuanceIdSignal.set('mptTest');

               expect(component.formatAmountWithScale('100')).toBe('100');
               expect(mptUtil.formatMptAmount).not.toHaveBeenCalled();
          });

          it('should convert numeric amount to string before formatting', () => {
               mptIssuanceIdSignal.set('mpt456');

               component.formatAmountWithScale('123.456');

               expect(mptUtil.formatMptAmount).toHaveBeenCalledWith('123.456', 2);
          });

          it('should format zero amount when asset scale is greater than zero', () => {
               mptIssuanceIdSignal.set('mpt456');

               component.formatAmountWithScale('0');

               expect(mptUtil.formatMptAmount).toHaveBeenCalledWith('0', 2);
          });
     });

     // -------------------------------------------------------------------------
     // Constructor effect and validation
     // -------------------------------------------------------------------------

     describe('Constructor effect', () => {
          it('should call canSendMpt validator', () => {
               expect(mptSendValidator.canSendMpt).toHaveBeenCalled();
          });

          it('should call getAllValidationErrors', () => {
               expect(mptSendValidator.getAllValidationErrors).toHaveBeenCalled();
          });

          it('should emit validation status changes', () => {
               const emitSpy = spyOn(component.canSendMptChange, 'emit');

               component.onMptSearchQueryChange('mpt123');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(true);
          });

          it('should emit validation errors', () => {
               const errors = ['Invalid amount', 'Invalid destination'];
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               mptSendValidator.getAllValidationErrors.and.returnValue(errors);

               component.onMptSearchQueryChange('mpt123');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(errors);
          });

          it('should emit empty validation errors when validator returns no errors', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               mptSendValidator.getAllValidationErrors.and.returnValue([]);

               component.onMptSearchQueryChange('');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith([]);
          });

          it('should not add an error when search query is empty', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               mptSendValidator.getAllValidationErrors.and.returnValue([]);

               component.onMptSearchQueryChange('   ');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith([]);
          });

          it('should not add an error when query matches MPT ID', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('mpt123');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith([]);
          });

          it('should not add an error when query matches MPT display', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('Test Token');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith([]);
          });

          it('should match MPT display without case sensitivity', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('test token');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith([]);
          });

          it('should not add an error when query matches MPT secondary text', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('Issuer One');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith([]);
          });

          it('should match MPT secondary text without case sensitivity', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('issuer one');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith([]);
          });

          it('should match partial MPT display text', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('Token');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith([]);
          });

          it('should match partial MPT secondary text', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('Issuer');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith([]);
          });

          it('should add an error when selected MPT is not found', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('unknown');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(['Selected MPT not found among MPTs issued by this wallet.']);
          });

          it('should preserve existing validation errors when selected MPT is not found', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               mptSendValidator.getAllValidationErrors.and.returnValue(['Invalid amount']);

               component.onMptSearchQueryChange('unknown');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(['Invalid amount', 'Selected MPT not found among MPTs issued by this wallet.']);
          });

          it('should trim whitespace before searching for MPT', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('  mpt123  ');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith([]);
          });

          it('should update validation when issuer MPT items change', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('newtoken');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(['Selected MPT not found among MPTs issued by this wallet.']);

               issuerMptItemsSignal.set([{ id: 'newtoken', display: 'New Token', secondary: 'New Issuer' }]);

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith([]);
          });

          it('should handle no issuer MPT items', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               issuerMptItemsSignal.set([]);
               component.onMptSearchQueryChange('mpt123');
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(['Selected MPT not found among MPTs issued by this wallet.']);
          });
     });

     // -------------------------------------------------------------------------
     // Service injections
     // -------------------------------------------------------------------------

     describe('Service injections', () => {
          it('should have MPT store service injected', () => {
               expect(component.mptStoreService).toBe(mptStoreService);
          });

          it('should have transaction view model injected', () => {
               expect(component.viewModel).toBe(viewModel);
          });

          it('should have MPT utility service injected', () => {
               expect(component.mptUtil).toBe(mptUtil);
          });

          it('should have MPT send validator injected', () => {
               expect(component.mptSendValidator).toBe(mptSendValidator);
          });

          it('should have amount validator injected', () => {
               expect(component.amountValidatorService).toBe(amountValidatorService);
          });

          it('should have MPT authorize validator injected', () => {
               expect(component.mptAuthorizeValidator).toBe(mptAuthorizeValidator);
          });

          it('should have utility service injected', () => {
               expect(component.utilsService).toBe(utilsService);
          });
     });

     // -------------------------------------------------------------------------
     // Edge cases
     // -------------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle repeated MPT selection changes', () => {
               component.onMptSelection({ id: 'mpt123', display: 'First' } as SelectItem);
               component.onMptSelection({ id: 'mpt456', display: 'Second' } as SelectItem);

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'mpt123');
               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'mpt456');
          });

          it('should handle repeated amount changes', () => {
               component.setPresetAmount(100);
               component.setPresetAmount(1000);
               component.setPresetAmount(10000);

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '100');
               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '1000');
               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '10000');
          });

          it('should handle repeated destination validation changes', () => {
               component.onDestinationValidationChange(true);
               component.onDestinationValidationChange(false);
               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeTrue();
               expect(mptSendValidator.setDestinationValidation).toHaveBeenCalledTimes(3);
          });

          it('should handle repeated MPT helper toggles', () => {
               component.toggleMptHelper();
               component.toggleMptHelper();
               component.toggleMptHelper();

               expect(component.showMptClawbackSelectHelper()).toBeTrue();
          });

          it('should handle repeated issuance ID changes', () => {
               component.setMptIssuanceId('mpt123');
               component.setMptIssuanceId('mpt456');
               component.clearMptIssuanceId();

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });

          it('should handle switching between issuer and non-issuer MPT selections', () => {
               nonIssuerMptSelectionSignal.set(mockSelectedMpt);

               expect(component.showIssuerRequiredWarning()).toBeFalse();

               viewModel.isMptIssuedBySelectedWallet.and.returnValue(false);

               expect(component.showIssuerRequiredWarning()).toBeTrue();

               nonIssuerMptSelectionSignal.set(null);

               expect(component.showIssuerRequiredWarning()).toBeFalse();
          });
     });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { MptSendComponent } from './mpt-send.component';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptTransactionViewModelService } from '../../../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { MptSendValidatorService } from '../../../../services/shared/validators/mpt/mpt-send-validator/mpt-send-validator.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { MptAuthorizeValidatorService } from '../../../../services/shared/validators/mpt/mpt-authorize-validator/mpt-authorize-validator.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';

describe('MptSendComponent', () => {
     let component: MptSendComponent;
     let fixture: ComponentFixture<MptSendComponent>;

     let mptStoreService: any;
     let viewModel: any;
     let mptUtil: any;
     let mptSendValidator: any;
     let amountValidatorService: any;
     let mptAuthorizeValidator: any;
     let utilsService: any;

     const mockDestinationItems: SelectItem[] = [{ id: 'rDest1', display: 'Destination 1' } as SelectItem, { id: 'rDest2', display: 'Destination 2' } as SelectItem];

     const mockSelectedDestinationItem: SelectItem = {
          id: 'rDest1',
          display: 'Destination 1',
     } as SelectItem;

     const mockMptItems = [
          {
               id: 'mpt123',
               display: 'MPT • 1000 held',
               secondary: 'MPT One',
               assetScale: 0,
          },
          {
               id: 'mpt456',
               display: 'MPT • 500.25 held',
               secondary: 'MPT Two',
               assetScale: 2,
          },
          {
               id: 'mpt789',
               display: 'MPT • 250 held',
               secondary: 'MPT Three',
               assetScale: 4,
          },
     ];

     beforeEach(async () => {
          mptStoreService = {
               mptIssuanceId: signal(''),
               amount: signal(''),
               destination: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          viewModel = {
               activeTab: signal('sendMpt'),
               nonIssuerMptSelection: signal(null),
               mptItems: signal(mockMptItems),
               selectedMptItem: signal(mockMptItems[0]),
          };

          mptUtil = {
               formatMptAmount: jasmine.createSpy('formatMptAmount').and.returnValue('10.00'),
          };

          mptSendValidator = {
               canSendMpt: signal(false),
               getAllValidationErrors: jasmine.createSpy('getAllValidationErrors').and.returnValue([]),
               setDestinationValidation: jasmine.createSpy('setDestinationValidation'),
          };

          amountValidatorService = {
               onAmountInput: jasmine.createSpy('onAmountInput'),
               onAmountBlur: jasmine.createSpy('onAmountBlur'),
               onAmountKeyPress: jasmine.createSpy('onAmountKeyPress'),
          };

          mptAuthorizeValidator = {
               validateMptIssuanceId: jasmine.createSpy('validateMptIssuanceId'),
          };

          utilsService = {
               preventNegative: jasmine.createSpy('preventNegative'),
          };

          await TestBed.configureTestingModule({
               imports: [MptSendComponent],
               providers: [
                    { provide: MptStoreService, useValue: mptStoreService },
                    { provide: MptTransactionViewModelService, useValue: viewModel },
                    { provide: MptUtilService, useValue: mptUtil },
                    { provide: MptSendValidatorService, useValue: mptSendValidator },
                    { provide: AmountValidatorService, useValue: amountValidatorService },
                    { provide: MptAuthorizeValidatorService, useValue: mptAuthorizeValidator },
                    { provide: UtilsService, useValue: utilsService },
               ],
          })
               .overrideComponent(MptSendComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(MptSendComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('selectedDestinationItem', mockSelectedDestinationItem);
          fixture.componentRef.setInput('mptItems', mockMptItems);

          fixture.detectChanges();
     });

     // ─────────────────────────────────────────────
     // Component creation
     // ─────────────────────────────────────────────

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ─────────────────────────────────────────────
     // Input signals
     // ─────────────────────────────────────────────

     describe('Input signals', () => {
          it('should accept destinationItems input', () => {
               expect(component.destinationItems()).toEqual(mockDestinationItems);
          });

          it('should accept selectedDestinationItem input', () => {
               expect(component.selectedDestinationItem()).toEqual(mockSelectedDestinationItem);
          });

          it('should accept mptItems input', () => {
               expect(component.mptItems()).toEqual(mockMptItems);
          });

          it('should use the default currentAddress value', () => {
               expect(component.currentAddress()).toBe('');
          });

          it('should use the default lastIntendedDestination value', () => {
               expect(component.lastIntendedDestination()).toBe('');
          });

          it('should update destinationItems when changed', () => {
               const newItems = [{ id: 'rNew', display: 'New destination' } as SelectItem];

               fixture.componentRef.setInput('destinationItems', newItems);
               fixture.detectChanges();

               expect(component.destinationItems()).toEqual(newItems);
          });

          it('should update selectedDestinationItem when changed', () => {
               const newItem = {
                    id: 'rNew',
                    display: 'New selected destination',
               } as SelectItem;

               fixture.componentRef.setInput('selectedDestinationItem', newItem);
               fixture.detectChanges();

               expect(component.selectedDestinationItem()).toEqual(newItem);
          });

          it('should update mptItems when changed', () => {
               const newItems = [{ id: 'new-mpt', display: 'New MPT' } as SelectItem];

               fixture.componentRef.setInput('mptItems', newItems);
               fixture.detectChanges();

               expect(component.mptItems()).toEqual(newItems);
          });

          it('should accept currentAddress input', () => {
               fixture.componentRef.setInput('currentAddress', 'rCurrentAddress');
               fixture.detectChanges();

               expect(component.currentAddress()).toBe('rCurrentAddress');
          });

          it('should accept selectedDestinationAddr input', () => {
               fixture.componentRef.setInput('selectedDestinationAddr', 'rSelectedAddress');
               fixture.detectChanges();

               expect(component.selectedDestinationAddr()).toBe('rSelectedAddress');
          });

          it('should accept lastIntendedDestination input', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rLastDestination');
               fixture.detectChanges();

               expect(component.lastIntendedDestination()).toBe('rLastDestination');
          });

          it('should accept destinationSearchQuery input', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'destination search');
               fixture.detectChanges();

               expect(component.destinationSearchQuery()).toBe('destination search');
          });

          it('should handle empty destinationItems', () => {
               fixture.componentRef.setInput('destinationItems', []);
               fixture.detectChanges();

               expect(component.destinationItems()).toEqual([]);
          });

          it('should handle empty mptItems input', () => {
               fixture.componentRef.setInput('mptItems', []);
               fixture.detectChanges();

               expect(component.mptItems()).toEqual([]);
          });

          it('should handle a null selectedDestinationItem', () => {
               fixture.componentRef.setInput('selectedDestinationItem', null);
               fixture.detectChanges();

               expect(component.selectedDestinationItem()).toBeNull();
          });
     });

     // ─────────────────────────────────────────────
     // Service injections
     // ─────────────────────────────────────────────

     describe('Service injections', () => {
          it('should inject MptStoreService', () => {
               expect(component.mptStoreService).toBe(mptStoreService);
          });

          it('should inject MptTransactionViewModelService', () => {
               expect(component.viewModel).toBe(viewModel);
          });

          it('should inject MptUtilService', () => {
               expect(component.mptUtil).toBe(mptUtil);
          });

          it('should inject MptSendValidatorService', () => {
               expect(component.mptSendValidator).toBe(mptSendValidator);
          });

          it('should inject AmountValidatorService', () => {
               expect(component.amountValidatorService).toBe(amountValidatorService);
          });

          it('should inject MptAuthorizeValidatorService', () => {
               expect(component.mptAuthorizeValidator).toBe(mptAuthorizeValidator);
          });

          it('should inject UtilsService', () => {
               expect(component.utilsService).toBe(utilsService);
          });
     });

     // ─────────────────────────────────────────────
     // Store getters and setters
     // ─────────────────────────────────────────────

     describe('mptIssuanceId getter and setter', () => {
          it('should return the issuance ID from the store', () => {
               mptStoreService.mptIssuanceId.set('test-issuance-id');

               expect(component.mptIssuanceId).toBe('test-issuance-id');
          });

          it('should return an empty string when no issuance ID is set', () => {
               expect(component.mptIssuanceId).toBe('');
          });

          it('should update the issuance ID through the setter', () => {
               component.mptIssuanceId = 'new-issuance-id';

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'new-issuance-id');
          });

          it('should allow clearing the issuance ID through the setter', () => {
               component.mptIssuanceId = '';

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });
     });

     describe('amount getter and setter', () => {
          it('should return the amount from the store', () => {
               mptStoreService.amount.set('1000');

               expect(component.amount).toBe('1000');
          });

          it('should return an empty string when no amount is set', () => {
               expect(component.amount).toBe('');
          });

          it('should update the amount through the setter', () => {
               component.amount = '500';

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '500');
          });

          it('should allow clearing the amount through the setter', () => {
               component.amount = '';

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '');
          });
     });

     describe('destination getter and setter', () => {
          it('should return the destination from the store', () => {
               mptStoreService.destination.set('rDestination');

               expect(component.destination).toBe('rDestination');
          });

          it('should update the destination through the setter', () => {
               component.destination = 'rNewDestination';

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', 'rNewDestination');
          });

          it('should allow clearing the destination', () => {
               component.destination = '';

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', '');
          });
     });

     // ─────────────────────────────────────────────
     // Destination handlers
     // ─────────────────────────────────────────────

     describe('onDestinationValidationChange', () => {
          it('should set destination validity to true', () => {
               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeTrue();
          });

          it('should set destination validity to false', () => {
               component.onDestinationValidationChange(false);

               expect(component.isDestinationValid()).toBeFalse();
          });

          it('should pass the validation result to MptSendValidatorService', () => {
               component.onDestinationValidationChange(true);

               expect(mptSendValidator.setDestinationValidation).toHaveBeenCalledWith(true);
          });

          it('should pass an invalid result to MptSendValidatorService', () => {
               component.onDestinationValidationChange(false);

               expect(mptSendValidator.setDestinationValidation).toHaveBeenCalledWith(false);
          });
     });

     describe('onDestinationChange', () => {
          it('should update the destination from the selected item', () => {
               const item = {
                    id: 'rHolder123',
                    display: 'Holder',
               } as SelectItem;

               component.onDestinationChange(item);

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', 'rHolder123');
          });

          it('should emit the selected destination address', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               const item = {
                    id: 'rHolder123',
                    display: 'Holder',
               } as SelectItem;

               component.onDestinationChange(item);

               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('rHolder123');
          });

          it('should emit an empty string when the item is null', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               component.onDestinationChange(null);

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', '');
               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('');
          });

          it('should emit an empty string when the item has no ID', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               const item = {
                    display: 'Holder without ID',
               } as SelectItem;

               component.onDestinationChange(item);

               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('');
          });
     });

     describe('onSearchQueryChange', () => {
          it('should emit the destination search query', () => {
               spyOn(component.searchQueryChange, 'emit');

               component.onSearchQueryChange('rSearchAddress');

               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('rSearchAddress');
          });

          it('should update the destination in the store', () => {
               component.onSearchQueryChange('rSearchAddress');

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', 'rSearchAddress');
          });

          it('should support an empty search query', () => {
               component.onSearchQueryChange('');

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', '');
          });
     });

     // ─────────────────────────────────────────────
     // MPT issuance ID handlers
     // ─────────────────────────────────────────────

     describe('setMptIssuanceId', () => {
          it('should update the issuance ID in the store', () => {
               component.setMptIssuanceId('new-mpt-id');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'new-mpt-id');
          });

          it('should support an empty issuance ID', () => {
               component.setMptIssuanceId('');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });
     });

     describe('MPT issuance ID focus and blur', () => {
          it('should mark the issuance ID as focused', () => {
               component.onMptIssuanceIdFocus();

               expect(component.isMptIssuanceIdFocused()).toBeTrue();
          });

          it('should mark the issuance ID as not focused on blur', () => {
               component.onMptIssuanceIdFocus();
               component.onMptIssuanceIdBlur();

               expect(component.isMptIssuanceIdFocused()).toBeFalse();
          });

          it('should validate the current issuance ID on blur', () => {
               mptStoreService.mptIssuanceId.set('test-mpt-id');

               component.onMptIssuanceIdBlur();

               expect(mptAuthorizeValidator.validateMptIssuanceId).toHaveBeenCalledWith('test-mpt-id');
          });

          it('should validate an empty issuance ID on blur', () => {
               component.onMptIssuanceIdBlur();

               expect(mptAuthorizeValidator.validateMptIssuanceId).toHaveBeenCalledWith('');
          });
     });

     describe('clearMptIssuanceId', () => {
          it('should clear the issuance ID', () => {
               component.clearMptIssuanceId();

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });
     });

     describe('setExampleMptId', () => {
          it('should set the supplied example ID', () => {
               component.setExampleMptId('example-mpt-id');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'example-mpt-id');
          });
     });

     // ─────────────────────────────────────────────
     // MPT selection and search
     // ─────────────────────────────────────────────

     describe('onMptSelection', () => {
          it('should clear the MPT search query', () => {
               component.onMptSearchQueryChange('MPT One');

               component.onMptSelection(mockMptItems[0] as SelectItem);

               expect(component.mptSearchQuery()).toBe('');
          });

          it('should set the issuance ID when an MPT is selected', () => {
               const item = mockMptItems[0] as SelectItem;

               component.onMptSelection(item);

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'mpt123');
          });

          it('should emit the selected MPT', () => {
               spyOn(component.selectedMPT, 'emit');

               const item = mockMptItems[0] as SelectItem;

               component.onMptSelection(item);

               expect(component.selectedMPT.emit).toHaveBeenCalledWith(item);
          });

          it('should clear the issuance ID when selection is null', () => {
               component.onMptSelection(null);

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });

          it('should clear the amount when selection is null', () => {
               component.onMptSelection(null);

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '');
          });

          it('should emit null when selection is null', () => {
               spyOn(component.selectedMPT, 'emit');

               component.onMptSelection(null);

               expect(component.selectedMPT.emit).toHaveBeenCalledWith(null);
          });

          it('should clear the issuance ID and amount when the item has no ID', () => {
               const item = {
                    display: 'MPT without ID',
               } as SelectItem;

               component.onMptSelection(item);

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '');
          });
     });

     describe('onMptSearchQueryChange', () => {
          it('should update the MPT search query', () => {
               component.onMptSearchQueryChange('MPT One');

               expect(component.mptSearchQuery()).toBe('MPT One');
          });

          it('should replace the previous search query', () => {
               component.onMptSearchQueryChange('First');
               component.onMptSearchQueryChange('Second');

               expect(component.mptSearchQuery()).toBe('Second');
          });

          it('should accept an empty search query', () => {
               component.onMptSearchQueryChange('');

               expect(component.mptSearchQuery()).toBe('');
          });
     });

     // ─────────────────────────────────────────────
     // Clear field behavior
     // ─────────────────────────────────────────────

     describe('clearField', () => {
          it('should clear the issuance ID and amount when clearing mptIssuanceId', () => {
               component.clearField('mptIssuanceId');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '');
          });

          it('should clear only the amount when clearing amount', () => {
               component.clearField('amount');

               expect(mptStoreService.setField).toHaveBeenCalledTimes(1);
               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '');
          });

          it('should clear destination and amount when clearing destination', () => {
               component.clearField('destination');

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', '');
               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '');
          });
     });

     // ─────────────────────────────────────────────
     // Amount presets
     // ─────────────────────────────────────────────

     describe('amountPresets', () => {
          it('should contain the expected preset amounts', () => {
               expect(component.amountPresets).toEqual([10, 100, 1000, 10000, 100000]);
          });
     });

     describe('setPresetAmount', () => {
          it('should set the amount as a string', () => {
               component.setPresetAmount(100);

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '100');
          });

          it('should support decimal amounts', () => {
               component.setPresetAmount(10.5);

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '10.5');
          });

          it('should support zero', () => {
               component.setPresetAmount(0);

               expect(mptStoreService.setField).toHaveBeenCalledWith('amount', '0');
          });
     });

     // ─────────────────────────────────────────────
     // Available balance
     // ─────────────────────────────────────────────

     describe('getAvailableBalance', () => {
          it('should return zero when no MPT is selected', () => {
               mptStoreService.mptIssuanceId.set('unknown-mpt');

               expect(component.getAvailableBalance()).toBe('0');
          });

          it('should return zero when the view model has no MPT items', () => {
               viewModel.mptItems.set([]);
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.getAvailableBalance()).toBe('0');
          });

          it('should extract the held balance from the selected MPT display', () => {
               mptStoreService.mptIssuanceId.set('mpt456');

               expect(component.getAvailableBalance()).toBe('500.25');
          });

          it('should extract an integer balance', () => {
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.getAvailableBalance()).toBe('1000');
          });

          it('should return zero when the display does not contain a matching balance', () => {
               viewModel.mptItems.set([
                    {
                         id: 'mpt-no-balance',
                         display: 'MPT without balance information',
                         secondary: '',
                    },
               ]);

               mptStoreService.mptIssuanceId.set('mpt-no-balance');

               expect(component.getAvailableBalance()).toBe('0');
          });
     });

     // ─────────────────────────────────────────────
     // Amount formatting
     // ─────────────────────────────────────────────

     describe('formatAmountWithScale', () => {
          it('should return the original amount when no MPT is selected', () => {
               mptStoreService.mptIssuanceId.set('unknown-mpt');

               expect(component.formatAmountWithScale('100')).toBe('100');
               expect(mptUtil.formatMptAmount).not.toHaveBeenCalled();
          });

          it('should return the original amount when amount is empty', () => {
               mptStoreService.mptIssuanceId.set('mpt456');

               expect(component.formatAmountWithScale('')).toBe('');
               expect(mptUtil.formatMptAmount).not.toHaveBeenCalled();
          });

          it('should return the original amount when asset scale is zero', () => {
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.formatAmountWithScale('1000')).toBe('1000');
               expect(mptUtil.formatMptAmount).not.toHaveBeenCalled();
          });

          it('should format the amount when asset scale is greater than zero', () => {
               mptStoreService.mptIssuanceId.set('mpt456');

               const result = component.formatAmountWithScale('1000');

               expect(mptUtil.formatMptAmount).toHaveBeenCalledWith('1000', 2);
               expect(result).toBe('10.00');
          });

          it('should pass the selected MPT asset scale to the formatter', () => {
               mptStoreService.mptIssuanceId.set('mpt789');

               component.formatAmountWithScale('2500');

               expect(mptUtil.formatMptAmount).toHaveBeenCalledWith('2500', 4);
          });

          it('should use a default asset scale of zero when assetScale is missing', () => {
               viewModel.mptItems.set([
                    {
                         id: 'mpt-no-scale',
                         display: 'MPT • 100 held',
                    },
               ]);

               mptStoreService.mptIssuanceId.set('mpt-no-scale');

               expect(component.formatAmountWithScale('100')).toBe('100');
               expect(mptUtil.formatMptAmount).not.toHaveBeenCalled();
          });
     });

     // ─────────────────────────────────────────────
     // Helper visibility toggles
     // ─────────────────────────────────────────────

     describe('toggleMptHelper', () => {
          it('should show the MPT selection helper', () => {
               component.toggleMptHelper();

               expect(component.showMptSelectHelper()).toBeTrue();
          });

          it('should hide the MPT selection helper when already visible', () => {
               component.showMptSelectHelper.set(true);

               component.toggleMptHelper();

               expect(component.showMptSelectHelper()).toBeFalse();
          });
     });

     describe('toggleMptIssuanceHelper', () => {
          it('should show the issuance ID helper', () => {
               component.toggleMptIssuanceHelper();

               expect(component.showMptIssuanceIdHelper()).toBeTrue();
          });

          it('should hide the issuance ID helper when already visible', () => {
               component.showMptIssuanceIdHelper.set(true);

               component.toggleMptIssuanceHelper();

               expect(component.showMptIssuanceIdHelper()).toBeFalse();
          });
     });

     describe('toggleDestinationHelper', () => {
          it('should show the destination helper', () => {
               component.toggleDestinationHelper();

               expect(component.showMptDestinationHelper()).toBeTrue();
          });

          it('should hide the destination helper when already visible', () => {
               component.showMptDestinationHelper.set(true);

               component.toggleDestinationHelper();

               expect(component.showMptDestinationHelper()).toBeFalse();
          });
     });

     describe('toggleAmountHelper', () => {
          it('should show the amount helper', () => {
               component.toggleAmountHelper();

               expect(component.showMptAmountHelper()).toBeTrue();
          });

          it('should hide the amount helper when already visible', () => {
               component.showMptAmountHelper.set(true);

               component.toggleAmountHelper();

               expect(component.showMptAmountHelper()).toBeFalse();
          });
     });

     // ─────────────────────────────────────────────
     // Focus state
     // ─────────────────────────────────────────────

     describe('isFocused', () => {
          it('should default to false', () => {
               expect(component.isFocused()).toBeFalse();
          });

          it('should allow setting focus to true', () => {
               component.isFocused.set(true);

               expect(component.isFocused()).toBeTrue();
          });

          it('should allow setting focus back to false', () => {
               component.isFocused.set(true);
               component.isFocused.set(false);

               expect(component.isFocused()).toBeFalse();
          });
     });

     // ─────────────────────────────────────────────
     // Outputs
     // ─────────────────────────────────────────────

     describe('Output signals', () => {
          it('should expose selectedDestinationAddress', () => {
               expect(component.selectedDestinationAddress).toBeDefined();
               expect(component.selectedDestinationAddress.emit).toBeDefined();
          });

          it('should expose selectedMPT', () => {
               expect(component.selectedMPT).toBeDefined();
               expect(component.selectedMPT.emit).toBeDefined();
          });

          it('should expose canSendMptChange', () => {
               expect(component.canSendMptChange).toBeDefined();
               expect(component.canSendMptChange.emit).toBeDefined();
          });

          it('should expose validationErrorsChange', () => {
               expect(component.validationErrorsChange).toBeDefined();
               expect(component.validationErrorsChange.emit).toBeDefined();
          });

          it('should expose clearFields', () => {
               expect(component.clearFields).toBeDefined();
               expect(component.clearFields.emit).toBeDefined();
          });

          it('should expose searchQueryChange', () => {
               expect(component.searchQueryChange).toBeDefined();
               expect(component.searchQueryChange.emit).toBeDefined();
          });

          it('should expose destinationChange', () => {
               expect(component.destinationChange).toBeDefined();
               expect(component.destinationChange.emit).toBeDefined();
          });

          it('should expose toggleOptions', () => {
               expect(component.toggleOptions).toBeDefined();
               expect(component.toggleOptions.emit).toBeDefined();
          });

          it('should expose canSendXrpChange', () => {
               expect(component.canSendXrpChange).toBeDefined();
               expect(component.canSendXrpChange.emit).toBeDefined();
          });
     });

     // ─────────────────────────────────────────────
     // Validation effect
     // ─────────────────────────────────────────────

     describe('validation effect', () => {
          it('should emit the current canSendMpt value', () => {
               spyOn(component.canSendMptChange, 'emit');

               mptSendValidator.canSendMpt.set(true);
               fixture.detectChanges();

               expect(component.canSendMptChange.emit).toHaveBeenCalledWith(true);
          });

          it('should emit validation errors from the validator', () => {
               const errors = ['Invalid MPT amount'];

               mptSendValidator.getAllValidationErrors.and.returnValue(errors);

               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith(errors);
          });

          it('should add an error when the MPT search query does not match a holding and no issuance ID is set', () => {
               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('unknown-mpt');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith(['Selected MPT not found in your holdings. Please select a valid MPT from the dropdown or enter a valid MPT Issuance ID.']);
          });

          it('should not add an error when the search query matches an MPT ID', () => {
               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('mpt123');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith([]);
          });

          it('should not add an error when the search query matches the display text', () => {
               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('MPT • 1000 held');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith([]);
          });

          it('should match the display text without case sensitivity', () => {
               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('mpt • 1000 HELD');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith([]);
          });

          it('should match the secondary text', () => {
               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('MPT One');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith([]);
          });

          it('should trim whitespace from the search query', () => {
               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('  mpt123  ');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith([]);
          });

          it('should not add an unmatched MPT error when an issuance ID is already set', () => {
               spyOn(component.validationErrorsChange, 'emit');

               mptStoreService.mptIssuanceId.set('manual-issuance-id');
               component.onMptSearchQueryChange('unknown-mpt');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith([]);
          });

          it('should preserve validator errors when adding an unmatched MPT error', () => {
               mptSendValidator.getAllValidationErrors.and.returnValue(['Another validation error']);

               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('unknown-mpt');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith(['Another validation error', 'Selected MPT not found in your holdings. Please select a valid MPT from the dropdown or enter a valid MPT Issuance ID.']);
          });
     });

     // ─────────────────────────────────────────────
     // Edge cases
     // ─────────────────────────────────────────────

     describe('Edge cases', () => {
          it('should handle repeated amount changes', () => {
               component.amount = '100';
               component.amount = '200';
               component.amount = '300';

               expect(mptStoreService.setField).toHaveBeenCalledTimes(3);
               expect(mptStoreService.setField).toHaveBeenCalledWith(1, 'amount', '100');
               expect(mptStoreService.setField).toHaveBeenCalledWith(2, 'amount', '200');
               expect(mptStoreService.setField).toHaveBeenCalledWith(3, 'amount', '300');
          });

          it('should handle repeated issuance ID changes', () => {
               component.mptIssuanceId = 'id1';
               component.mptIssuanceId = 'id2';
               component.mptIssuanceId = 'id3';

               expect(mptStoreService.setField).toHaveBeenCalledTimes(3);
               expect(mptStoreService.setField).toHaveBeenCalledWith(1, 'mptIssuanceId', 'id1');
               expect(mptStoreService.setField).toHaveBeenCalledWith(2, 'mptIssuanceId', 'id2');
               expect(mptStoreService.setField).toHaveBeenCalledWith(3, 'mptIssuanceId', 'id3');
          });

          it('should handle an empty view model MPT list', () => {
               viewModel.mptItems.set([]);

               expect(component.viewModel.mptItems()).toEqual([]);
               expect(component.getAvailableBalance()).toBe('0');
          });

          it('should handle repeated destination changes', () => {
               component.destination = 'rFirst';
               component.destination = 'rSecond';
               component.destination = '';

               expect(mptStoreService.setField).toHaveBeenCalledTimes(3);
               expect(mptStoreService.setField).toHaveBeenCalledWith(1, 'destination', 'rFirst');
               expect(mptStoreService.setField).toHaveBeenCalledWith(2, 'destination', 'rSecond');
               expect(mptStoreService.setField).toHaveBeenCalledWith(3, 'destination', '');
          });
     });
});

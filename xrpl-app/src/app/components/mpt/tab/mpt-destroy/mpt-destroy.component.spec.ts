import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { MptDestroyComponent } from './mpt-destroy.component';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptTransactionViewModelService } from '../../../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { MptAuthorizeValidatorService } from '../../../../services/shared/validators/mpt/mpt-authorize-validator/mpt-authorize-validator.service';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';

describe('MptDestroyComponent', () => {
     let component: MptDestroyComponent;
     let fixture: ComponentFixture<MptDestroyComponent>;

     let mockMptStoreService: any;
     let mockViewModel: any;
     let mockMptUtilService: jasmine.SpyObj<MptUtilService>;
     let mockMptAuthorizeValidator: jasmine.SpyObj<MptAuthorizeValidatorService>;

     let mptIssuanceIdSignal: ReturnType<typeof signal<string>>;
     let destinationSignal: ReturnType<typeof signal<string>>;
     let destroyMptItemsSignal: ReturnType<typeof signal<SelectItem[]>>;
     let infoDataSignal: ReturnType<typeof signal<any>>;

     const mockMptItems = [
          { id: 'mpt123', display: 'MPT 1', secondary: '1000 issued' },
          { id: 'mpt456', display: 'MPT 2', secondary: '500 held' },
          { id: 'mpt789', display: 'MPT 3', secondary: '0 issued' },
     ] as SelectItem[];

     const mockMptData = [
          {
               mpt_issuance_id: 'mpt123',
               id: 'mpt123',
               asset_scale: 6,
          },
          {
               mpt_issuance_id: 'mpt456',
               id: 'mpt456',
               asset_scale: 2,
          },
     ];

     const mockValidationErrors = ['Invalid MPT configuration'];

     beforeEach(async () => {
          mptIssuanceIdSignal = signal('');
          destinationSignal = signal('');
          destroyMptItemsSignal = signal(mockMptItems);
          infoDataSignal = signal({
               mptsToShow: mockMptData,
          });

          mockMptStoreService = {
               mptIssuanceId: mptIssuanceIdSignal,
               destination: destinationSignal,

               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    if (field === 'mptIssuanceId') {
                         mptIssuanceIdSignal.set(value);
                    }

                    if (field === 'destination') {
                         destinationSignal.set(value);
                    }
               }),

               getAuthorizedHolders: jasmine.createSpy('getAuthorizedHolders').and.returnValue([]),
          };

          mockViewModel = {
               destroyMptItems: destroyMptItemsSignal,
               infoData: infoDataSignal,
          };

          mockMptUtilService = jasmine.createSpyObj<MptUtilService>('MptUtilService', ['hasNoOutstandingMpts', 'getDestroyWarningMessage']);

          mockMptUtilService.hasNoOutstandingMpts.and.returnValue(true);
          mockMptUtilService.getDestroyWarningMessage.and.returnValue('This MPT has authorized holders.');

          mockMptAuthorizeValidator = jasmine.createSpyObj<MptAuthorizeValidatorService>('MptAuthorizeValidatorService', ['getAllValidationErrors', 'setDestinationValidation', 'validateMptIssuanceId']);

          mockMptAuthorizeValidator.getAllValidationErrors.and.returnValue([]);

          await TestBed.configureTestingModule({
               imports: [MptDestroyComponent],
               providers: [
                    { provide: MptStoreService, useValue: mockMptStoreService },
                    { provide: MptTransactionViewModelService, useValue: mockViewModel },
                    { provide: MptUtilService, useValue: mockMptUtilService },
                    { provide: MptAuthorizeValidatorService, useValue: mockMptAuthorizeValidator },
               ],
          })
               .overrideComponent(MptDestroyComponent, {
                    set: {
                         template: '<div></div>',
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(MptDestroyComponent);
          component = fixture.componentInstance;

          // Required inputs
          fixture.componentRef.setInput('destinationItems', []);
          fixture.componentRef.setInput('mptItems', mockMptItems);

          fixture.detectChanges();
     });

     // --------------------------------------------------
     // Component creation and inputs
     // --------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('Input signals', () => {
          it('should accept destinationItems', () => {
               const items = [{ id: 'rDestination1', display: 'Destination 1', secondary: 'Account 1' }] as SelectItem[];

               fixture.componentRef.setInput('destinationItems', items);

               expect(component.destinationItems()).toEqual(items);
          });

          it('should accept mptItems', () => {
               expect(component.mptItems()).toEqual(mockMptItems);
          });

          it('should update mptItems', () => {
               const items = [{ id: 'newMpt', display: 'New MPT', secondary: 'New asset' }] as SelectItem[];

               fixture.componentRef.setInput('mptItems', items);

               expect(component.mptItems()).toEqual(items);
          });

          it('should accept availableMpts', () => {
               fixture.componentRef.setInput('availableMpts', mockMptData);

               expect(component.availableMpts()).toEqual(mockMptData);
          });

          it('should accept currentAddress', () => {
               fixture.componentRef.setInput('currentAddress', 'rCurrentAddress');

               expect(component.currentAddress()).toBe('rCurrentAddress');
          });

          it('should accept selectedDestinationAddr', () => {
               fixture.componentRef.setInput('selectedDestinationAddr', 'rDestination');

               expect(component.selectedDestinationAddr()).toBe('rDestination');
          });

          it('should accept lastIntendedDestination', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rLastDestination');

               expect(component.lastIntendedDestination()).toBe('rLastDestination');
          });

          it('should accept selectedDestinationItem', () => {
               const item = {
                    id: 'rDestination',
                    display: 'Destination',
                    secondary: 'Account',
               } as SelectItem;

               fixture.componentRef.setInput('selectedDestinationItem', item);

               expect(component.selectedDestinationItem()).toEqual(item);
          });

          it('should accept destinationSearchQuery', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'search');

               expect(component.destinationSearchQuery()).toBe('search');
          });
     });

     // --------------------------------------------------
     // Output signals
     // --------------------------------------------------

     describe('Output signals', () => {
          it('should expose selectedDestinationAddress output', () => {
               expect(component.selectedDestinationAddress).toBeDefined();
          });

          it('should expose selectedMPT output', () => {
               expect(component.selectedMPT).toBeDefined();
          });

          it('should expose validationErrorsChange output', () => {
               expect(component.validationErrorsChange).toBeDefined();
          });

          it('should expose confirmDestroy output', () => {
               expect(component.confirmDestroy).toBeDefined();
          });

          it('should expose clearFields output', () => {
               expect(component.clearFields).toBeDefined();
          });

          it('should expose searchQueryChange output', () => {
               expect(component.searchQueryChange).toBeDefined();
          });

          it('should expose destinationChange output', () => {
               expect(component.destinationChange).toBeDefined();
          });

          it('should expose toggleOptions output', () => {
               expect(component.toggleOptions).toBeDefined();
          });

          it('should expose canSendXrpChange output', () => {
               expect(component.canSendXrpChange).toBeDefined();
          });
     });

     // --------------------------------------------------
     // Destination getter and setter
     // --------------------------------------------------

     describe('destination getter and setter', () => {
          it('should return destination from the store', () => {
               destinationSignal.set('rDestination');

               expect(component.destination).toBe('rDestination');
          });

          it('should update destination in the store', () => {
               component.destination = 'rNewDestination';

               expect(mockMptStoreService.setField).toHaveBeenCalledWith('destination', 'rNewDestination');

               expect(destinationSignal()).toBe('rNewDestination');
          });

          it('should handle an empty destination', () => {
               component.destination = '';

               expect(mockMptStoreService.setField).toHaveBeenCalledWith('destination', '');
          });
     });

     // --------------------------------------------------
     // Destination validation
     // --------------------------------------------------

     describe('onDestinationValidationChange', () => {
          it('should update isDestinationValid to true', () => {
               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeTrue();
          });

          it('should update isDestinationValid to false', () => {
               component.onDestinationValidationChange(false);

               expect(component.isDestinationValid()).toBeFalse();
          });

          it('should update the validator destination validation state', () => {
               component.onDestinationValidationChange(true);

               expect(mockMptAuthorizeValidator.setDestinationValidation).toHaveBeenCalledWith(true);
          });
     });

     // --------------------------------------------------
     // Destination selection and search
     // --------------------------------------------------

     describe('onDestinationChange', () => {
          it('should update the destination when an item is selected', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               const item = {
                    id: 'rSelectedDestination',
                    display: 'Destination',
                    secondary: 'Account',
               } as SelectItem;

               component.onDestinationChange(item);

               expect(mockMptStoreService.setField).toHaveBeenCalledWith('destination', 'rSelectedDestination');
          });

          it('should emit the selected destination address', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               const item = {
                    id: 'rSelectedDestination',
                    display: 'Destination',
                    secondary: 'Account',
               } as SelectItem;

               component.onDestinationChange(item);

               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('rSelectedDestination');
          });

          it('should clear the destination when selection is null', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               component.onDestinationChange(null);

               expect(mockMptStoreService.setField).toHaveBeenCalledWith('destination', '');

               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('');
          });

          it('should handle an item without an ID', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               const item = {
                    display: 'Destination',
                    secondary: 'Account',
               } as SelectItem;

               component.onDestinationChange(item);

               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('');
          });
     });

     describe('onSearchQueryChange', () => {
          it('should emit the search query', () => {
               spyOn(component.searchQueryChange, 'emit');

               component.onSearchQueryChange('destination search');

               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('destination search');
          });

          it('should update the destination field in the store', () => {
               component.onSearchQueryChange('rSearchDestination');

               expect(mockMptStoreService.setField).toHaveBeenCalledWith('destination', 'rSearchDestination');
          });

          it('should handle an empty search query', () => {
               component.onSearchQueryChange('');

               expect(mockMptStoreService.setField).toHaveBeenCalledWith('destination', '');
          });
     });

     // --------------------------------------------------
     // MPT issuance ID
     // --------------------------------------------------

     describe('mptIssuanceId getter and setter', () => {
          it('should return the MPT issuance ID from the store', () => {
               mptIssuanceIdSignal.set('mpt123');

               expect(component.mptIssuanceId).toBe('mpt123');
          });

          it('should set the MPT issuance ID in the store', () => {
               component.setMptIssuanceId('mpt456');

               expect(mockMptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'mpt456');

               expect(mptIssuanceIdSignal()).toBe('mpt456');
          });

          it('should handle an empty MPT issuance ID', () => {
               component.setMptIssuanceId('');

               expect(mockMptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });
     });

     describe('onMptSelection', () => {
          it('should reset the MPT search query', () => {
               component.onMptSearchQueryChange('mpt123');

               component.onMptSelection(mockMptItems[0]);

               expect(component.mptSearchQuery()).toBe('');
          });

          it('should emit the selected MPT', () => {
               spyOn(component.selectedMPT, 'emit');

               component.onMptSelection(mockMptItems[0]);

               expect(component.selectedMPT.emit).toHaveBeenCalledWith(mockMptItems[0]);
          });

          it('should not update the store when a valid MPT is selected', () => {
               component.onMptSelection(mockMptItems[0]);

               expect(mockMptStoreService.setField).not.toHaveBeenCalledWith('mptIssuanceId', '');
          });

          it('should clear the MPT issuance ID when selection is null', () => {
               spyOn(component.selectedMPT, 'emit');

               mptIssuanceIdSignal.set('mpt123');

               component.onMptSelection(null);

               expect(mockMptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');

               expect(component.selectedMPT.emit).toHaveBeenCalledWith(null);
          });

          it('should clear the MPT issuance ID when the selected item has no ID', () => {
               spyOn(component.selectedMPT, 'emit');

               const item = {
                    display: 'MPT without ID',
                    secondary: 'Asset',
               } as SelectItem;

               component.onMptSelection(item);

               expect(mockMptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');

               expect(component.selectedMPT.emit).toHaveBeenCalledWith(null);
          });
     });

     describe('onMptSearchQueryChange', () => {
          it('should update the MPT search query', () => {
               component.onMptSearchQueryChange('mpt123');

               expect(component.mptSearchQuery()).toBe('mpt123');
          });

          it('should handle an empty search query', () => {
               component.onMptSearchQueryChange('');

               expect(component.mptSearchQuery()).toBe('');
          });
     });

     // --------------------------------------------------
     // MPT issuance ID focus and validation
     // --------------------------------------------------

     describe('MPT issuance ID focus and blur', () => {
          it('should set issuance ID focus to true', () => {
               component.onMptIssuanceIdFocus();

               expect(component.isMptIssuanceIdFocused()).toBeTrue();
          });

          it('should set issuance ID focus to false on blur', () => {
               component.onMptIssuanceIdFocus();

               component.onMptIssuanceIdBlur();

               expect(component.isMptIssuanceIdFocused()).toBeFalse();
          });

          it('should validate the current issuance ID on blur', () => {
               mptIssuanceIdSignal.set('mpt123');

               component.onMptIssuanceIdBlur();

               expect(mockMptAuthorizeValidator.validateMptIssuanceId).toHaveBeenCalledWith('mpt123');
          });

          it('should validate an empty issuance ID on blur', () => {
               component.onMptIssuanceIdBlur();

               expect(mockMptAuthorizeValidator.validateMptIssuanceId).toHaveBeenCalledWith('');
          });
     });

     describe('clearMptIssuanceId', () => {
          it('should clear the MPT issuance ID', () => {
               component.clearMptIssuanceId();

               expect(mockMptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });
     });

     describe('setExampleMptId', () => {
          it('should set the provided example MPT ID', () => {
               component.setExampleMptId('exampleMpt123');

               expect(mockMptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'exampleMpt123');
          });
     });

     // --------------------------------------------------
     // Helper toggles
     // --------------------------------------------------

     describe('toggleMptHelper', () => {
          it('should toggle MPT helper on', () => {
               component.toggleMptHelper();

               expect(component.showMptHelper()).toBeTrue();
          });

          it('should toggle MPT helper off', () => {
               component.showMptHelper.set(true);

               component.toggleMptHelper();

               expect(component.showMptHelper()).toBeFalse();
          });
     });

     describe('toggleDestinationHelper', () => {
          it('should toggle destination helper on', () => {
               component.toggleDestinationHelper();

               expect(component.showDestinationHelper()).toBeTrue();
          });

          it('should toggle destination helper off', () => {
               component.showDestinationHelper.set(true);

               component.toggleDestinationHelper();

               expect(component.showDestinationHelper()).toBeFalse();
          });
     });

     describe('toggleMptSelectHelper', () => {
          it('should toggle MPT destroy select helper on', () => {
               component.toggleMptSelectHelper();

               expect(component.showMptDestroySelectHelper()).toBeTrue();
          });

          it('should toggle MPT destroy select helper off', () => {
               component.showMptDestroySelectHelper.set(true);

               component.toggleMptSelectHelper();

               expect(component.showMptDestroySelectHelper()).toBeFalse();
          });
     });

     describe('toggleMptIssuanceHelper', () => {
          it('should toggle MPT issuance helper on', () => {
               component.toggleMptIssuanceHelper();

               expect(component.showMptIssuanceIdHelper()).toBeTrue();
          });

          it('should toggle MPT issuance helper off', () => {
               component.showMptIssuanceIdHelper.set(true);

               component.toggleMptIssuanceHelper();

               expect(component.showMptIssuanceIdHelper()).toBeFalse();
          });
     });

     // --------------------------------------------------
     // Selected MPT computed
     // --------------------------------------------------

     describe('selectedMpt', () => {
          it('should return null when no issuance ID is selected', () => {
               mptIssuanceIdSignal.set('');

               expect(component.selectedMpt()).toBeNull();
          });

          it('should find the MPT by mpt_issuance_id', () => {
               mptIssuanceIdSignal.set('mpt123');

               expect(component.selectedMpt()).toEqual(mockMptData[0]);
          });

          it('should find the MPT by id when mpt_issuance_id does not match', () => {
               mptIssuanceIdSignal.set('mpt456');

               expect(component.selectedMpt()).toEqual(mockMptData[1]);
          });

          it('should return null when the issuance ID is not found', () => {
               mptIssuanceIdSignal.set('unknownMpt');

               expect(component.selectedMpt()).toBeNull();
          });

          it('should use availableMpts when infoData has no MPT summary', () => {
               fixture.componentRef.setInput('availableMpts', mockMptData);
               infoDataSignal.set({});

               mptIssuanceIdSignal.set('mpt123');

               expect(component.selectedMpt()).toEqual(mockMptData[0]);
          });

          it('should use an empty array when no MPT data is available', () => {
               fixture.componentRef.setInput('availableMpts', []);
               infoDataSignal.set(null);

               mptIssuanceIdSignal.set('mpt123');

               expect(component.selectedMpt()).toBeNull();
          });

          it('should react to changes in the issuance ID', () => {
               mptIssuanceIdSignal.set('mpt123');

               expect(component.selectedMpt()).toEqual(mockMptData[0]);

               mptIssuanceIdSignal.set('mpt456');

               expect(component.selectedMpt()).toEqual(mockMptData[1]);
          });
     });

     // --------------------------------------------------
     // Destroy warning computed
     // --------------------------------------------------

     describe('destroyWarningMessage', () => {
          it('should return null when the selected MPT is not issued by this wallet', () => {
               mptIssuanceIdSignal.set('unknownMpt');

               expect(component.destroyWarningMessage()).toBeNull();
          });

          it('should return the warning message when the selected MPT is issued by this wallet', () => {
               mptIssuanceIdSignal.set('mpt123');

               expect(component.destroyWarningMessage()).toBe('This MPT has authorized holders.');
          });

          it('should call getDestroyWarningMessage for an issued MPT', () => {
               mptIssuanceIdSignal.set('mpt123');

               component.destroyWarningMessage();

               expect(mockMptUtilService.getDestroyWarningMessage).toHaveBeenCalled();
          });

          it('should not call getDestroyWarningMessage for an MPT not issued by this wallet', () => {
               mptIssuanceIdSignal.set('unknownMpt');

               component.destroyWarningMessage();

               expect(mockMptUtilService.getDestroyWarningMessage).not.toHaveBeenCalled();
          });

          it('should react when the selected issuance ID changes', () => {
               mptIssuanceIdSignal.set('unknownMpt');

               expect(component.destroyWarningMessage()).toBeNull();

               mptIssuanceIdSignal.set('mpt123');

               expect(component.destroyWarningMessage()).toBe('This MPT has authorized holders.');
          });
     });

     // --------------------------------------------------
     // Tracked authorized holders
     // --------------------------------------------------

     describe('trackedHolders', () => {
          it('should return an empty array when no issuance ID is selected', () => {
               mptIssuanceIdSignal.set('');

               expect(component.trackedHolders()).toEqual([]);
               expect(mockMptStoreService.getAuthorizedHolders).not.toHaveBeenCalled();
          });

          it('should retrieve authorized holders for the selected MPT', () => {
               const holders = ['rHolder1', 'rHolder2'];

               mockMptStoreService.getAuthorizedHolders.and.returnValue(holders);
               mptIssuanceIdSignal.set('mpt123');

               expect(component.trackedHolders()).toEqual(holders);
               expect(mockMptStoreService.getAuthorizedHolders).toHaveBeenCalledWith('mpt123');
          });

          it('should retrieve updated holders when the issuance ID changes', () => {
               mockMptStoreService.getAuthorizedHolders.and.returnValue(['rHolder1']);

               mptIssuanceIdSignal.set('mpt123');

               expect(component.trackedHolders()).toEqual(['rHolder1']);

               mockMptStoreService.getAuthorizedHolders.and.returnValue(['rHolder2']);

               mptIssuanceIdSignal.set('mpt456');

               expect(component.trackedHolders()).toEqual(['rHolder2']);
          });
     });

     // --------------------------------------------------
     // Validation effect
     // --------------------------------------------------

     describe('validation effect', () => {
          it('should emit the validator errors', () => {
               mockMptAuthorizeValidator.getAllValidationErrors.and.returnValue(mockValidationErrors);

               const emittedErrors = jasmine.createSpy('emittedErrors');
               component.validationErrorsChange.subscribe(emittedErrors);

               // Trigger the effect through a tracked signal.
               component.onMptSearchQueryChange('mpt123');
               fixture.detectChanges();

               expect(emittedErrors).toHaveBeenCalledWith(mockValidationErrors);
          });

          it('should add an error when the search query does not match an issued MPT', () => {
               const emittedErrors = jasmine.createSpy('emittedErrors');
               component.validationErrorsChange.subscribe(emittedErrors);

               component.onMptSearchQueryChange('not-found');
               fixture.detectChanges();

               expect(emittedErrors).toHaveBeenCalledWith(['Selected MPT not found among MPTs issued by this wallet.']);
          });

          it('should not add a search error when the query matches an MPT ID', () => {
               const emittedErrors = jasmine.createSpy('emittedErrors');
               component.validationErrorsChange.subscribe(emittedErrors);

               component.onMptSearchQueryChange('mpt123');
               fixture.detectChanges();

               expect(emittedErrors).toHaveBeenCalledWith([]);
          });

          it('should match an MPT using its display text', () => {
               const emittedErrors = jasmine.createSpy('emittedErrors');
               component.validationErrorsChange.subscribe(emittedErrors);

               component.onMptSearchQueryChange('MPT 1');
               fixture.detectChanges();

               expect(emittedErrors).toHaveBeenCalledWith([]);
          });

          it('should match an MPT using its secondary text', () => {
               const emittedErrors = jasmine.createSpy('emittedErrors');
               component.validationErrorsChange.subscribe(emittedErrors);

               component.onMptSearchQueryChange('1000 issued');
               fixture.detectChanges();

               expect(emittedErrors).toHaveBeenCalledWith([]);
          });

          it('should perform a case-insensitive search', () => {
               const emittedErrors = jasmine.createSpy('emittedErrors');
               component.validationErrorsChange.subscribe(emittedErrors);

               component.onMptSearchQueryChange('mPt 1');
               fixture.detectChanges();

               expect(emittedErrors).toHaveBeenCalledWith([]);
          });

          it('should trim whitespace from the search query', () => {
               const emittedErrors = jasmine.createSpy('emittedErrors');
               component.validationErrorsChange.subscribe(emittedErrors);

               component.onMptSearchQueryChange('  mpt123  ');
               fixture.detectChanges();

               expect(emittedErrors).toHaveBeenCalledWith([]);
          });

          it('should not add a search error when the query is empty', () => {
               const emittedErrors = jasmine.createSpy('emittedErrors');
               component.validationErrorsChange.subscribe(emittedErrors);

               component.onMptSearchQueryChange('');
               fixture.detectChanges();

               expect(emittedErrors).toHaveBeenCalledWith([]);
          });

          it('should add an error when outstanding MPTs exist', () => {
               mockMptUtilService.hasNoOutstandingMpts.and.returnValue(false);

               const emittedErrors = jasmine.createSpy('emittedErrors');
               component.validationErrorsChange.subscribe(emittedErrors);

               component.onMptSearchQueryChange('mpt123');
               fixture.detectChanges();

               expect(emittedErrors).toHaveBeenCalledWith(['Cannot destroy MPT with outstanding tokens. All tokens must be clawed back or destroyed first.']);
          });

          it('should include validator, search, and outstanding MPT errors together', () => {
               mockMptAuthorizeValidator.getAllValidationErrors.and.returnValue(['Invalid MPT configuration']);

               mockMptUtilService.hasNoOutstandingMpts.and.returnValue(false);

               const emittedErrors = jasmine.createSpy('emittedErrors');
               component.validationErrorsChange.subscribe(emittedErrors);

               component.onMptSearchQueryChange('not-found');
               fixture.detectChanges();

               expect(emittedErrors).toHaveBeenCalledWith(['Invalid MPT configuration', 'Selected MPT not found among MPTs issued by this wallet.', 'Cannot destroy MPT with outstanding tokens. All tokens must be clawed back or destroyed first.']);
          });
     });

     // --------------------------------------------------
     // Service injections and constants
     // --------------------------------------------------

     describe('Service injections', () => {
          it('should inject MptStoreService', () => {
               expect(component.mptStoreService).toBe(mockMptStoreService);
          });

          it('should inject MptTransactionViewModelService', () => {
               expect(component.viewModel).toBe(mockViewModel);
               expect(component.mptTransactionViewModelService).toBe(mockViewModel);
          });

          it('should inject MptUtilService', () => {
               expect(component.mptUtilService).toBe(mockMptUtilService);
          });

          it('should inject MptAuthorizeValidatorService', () => {
               expect(component.mptAuthorizeValidator).toBe(mockMptAuthorizeValidator);
          });
     });

     describe('Helper constants', () => {
          it('should expose MPT destroy select helper items', () => {
               expect(component.mptDestroySelectHelperItems).toBeDefined();
          });

          it('should expose MPT issuance ID helper items', () => {
               expect(component.mptIssuanceIdHelperItems).toBeDefined();
          });

          it('should expose MPT ID examples', () => {
               expect(component.mptIdExamples).toBeDefined();
          });
     });

     // --------------------------------------------------
     // Edge cases
     // --------------------------------------------------

     describe('Edge cases', () => {
          it('should handle rapid MPT issuance ID changes', () => {
               component.setMptIssuanceId('mpt1');
               component.setMptIssuanceId('mpt2');
               component.setMptIssuanceId('mpt3');

               expect(mockMptStoreService.setField).toHaveBeenCalledTimes(3);
               expect(mptIssuanceIdSignal()).toBe('mpt3');
          });

          it('should handle rapid MPT selections', () => {
               spyOn(component.selectedMPT, 'emit');

               component.onMptSelection(mockMptItems[0]);
               component.onMptSelection(mockMptItems[1]);
               component.onMptSelection(null);

               expect(component.selectedMPT.emit).toHaveBeenCalledTimes(3);
               expect(component.selectedMPT.emit).toHaveBeenCalledWith(mockMptItems[0]);
               expect(component.selectedMPT.emit).toHaveBeenCalledWith(mockMptItems[1]);
               expect(component.selectedMPT.emit).toHaveBeenCalledWith(null);
          });

          it('should handle an empty destroy MPT list', () => {
               destroyMptItemsSignal.set([]);

               mptIssuanceIdSignal.set('mpt123');

               expect(component.destroyWarningMessage()).toBeNull();
          });

          it('should handle an empty MPT summary', () => {
               infoDataSignal.set({ mptsToShow: [] });
               fixture.componentRef.setInput('availableMpts', []);

               mptIssuanceIdSignal.set('mpt123');

               expect(component.selectedMpt()).toBeNull();
          });
     });
});

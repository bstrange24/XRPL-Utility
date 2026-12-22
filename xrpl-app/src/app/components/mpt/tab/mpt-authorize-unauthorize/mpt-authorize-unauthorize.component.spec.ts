import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { MptAuthorizeUnauthorizeComponent } from './mpt-authorize-unauthorize.component';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { MptTransactionViewModelService } from '../../../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { MptAuthorizeValidatorService } from '../../../../services/shared/validators/mpt/mpt-authorize-validator/mpt-authorize-validator.service';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';

describe('MptAuthorizeUnauthorizeComponent', () => {
     let component: MptAuthorizeUnauthorizeComponent;
     let fixture: ComponentFixture<MptAuthorizeUnauthorizeComponent>;

     // Services
     let mptStoreService: any;
     let mptUtilService: any;
     let mptTransactionViewModelService: any;
     let mptAuthorizeValidatorService: any;

     // Writable signals
     let infoDataSignal: WritableSignal<any>;
     let mptItemsSignal: WritableSignal<SelectItem[]>;

     // Mock data
     const mockDestinationItems = [
          { id: 'rDest1', display: 'Destination 1' },
          { id: 'rDest2', display: 'Destination 2' },
     ];

     const mockSelectedDestinationItem = { id: 'rDest1', display: 'Destination 1' };

     const mockMptsToShow = [
          { mpt_issuance_id: 'mpt123', flags: ['isRequireAuth'] },
          { mpt_issuance_id: 'mpt456', flags: [] },
          { mpt_issuance_id: 'mpt789', flags: ['canLock', 'canTrade'] },
     ];

     const mockMptItems = [
          { id: 'mpt123', display: 'MPT 123' },
          { id: 'mpt456', display: 'MPT 456' },
     ] as SelectItem[];

     const mockMptDetails = {
          mpt_issuance_id: 'mpt123',
          flags: ['isRequireAuth'],
          AssetScale: 6,
          MaximumAmount: '1000000',
          formattedAmount: '500000',
     };

     const mockFormattedDetails = {
          id: 'mpt123',
          assetScale: 6,
          maxAmount: '1000000',
          outstanding: '500000',
     };

     beforeEach(async () => {
          // Initialize writable signals
          infoDataSignal = signal({
               mptsToShow: mockMptsToShow,
          });

          mptItemsSignal = signal(mockMptItems);

          mptStoreService = {
               mptIssuanceId: signal(''),
               authAction: signal('authorize'),
               destination: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          mptUtilService = {
               decodeMptFlagsForUi: jasmine.createSpy('decodeMptFlagsForUi').and.returnValue([]),
          };

          mptTransactionViewModelService = {
               infoData: infoDataSignal.asReadonly(),
               mptItems: mptItemsSignal.asReadonly(),
          };

          mptAuthorizeValidatorService = {
               canAuthorize: jasmine.createSpy('canAuthorize').and.returnValue(true),
               getAllValidationErrors: jasmine.createSpy('getAllValidationErrors').and.returnValue([]),
               validateMptIssuanceId: jasmine.createSpy('validateMptIssuanceId'),
               setDestinationValidation: jasmine.createSpy('setDestinationValidation'),
               getFormattedMptDetails: jasmine.createSpy('getFormattedMptDetails').and.returnValue(null),
               mptDetails: jasmine.createSpy('mptDetails').and.returnValue(null),
               fetchedMptDetails: jasmine.createSpy('fetchedMptDetails').and.returnValue(null),
          };

          await TestBed.configureTestingModule({
               imports: [MptAuthorizeUnauthorizeComponent],
               providers: [
                    { provide: MptStoreService, useValue: mptStoreService },
                    { provide: MptUtilService, useValue: mptUtilService },
                    { provide: MptTransactionViewModelService, useValue: mptTransactionViewModelService },
                    { provide: MptAuthorizeValidatorService, useValue: mptAuthorizeValidatorService },
               ],
          })
               .overrideComponent(MptAuthorizeUnauthorizeComponent, { set: { template: '<div></div>' } })
               .compileComponents();

          fixture = TestBed.createComponent(MptAuthorizeUnauthorizeComponent);
          component = fixture.componentInstance;

          // Set required inputs
          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('selectedDestinationItem', mockSelectedDestinationItem);

          fixture.detectChanges();
     });

     afterEach(() => {
          mptStoreService.setField.calls.reset();
     });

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

          it('should accept selectedDestinationItem input', () => {
               expect(component.selectedDestinationItem()).toEqual(mockSelectedDestinationItem);
          });

          it('should use null as the default selectedDestinationItem', () => {
               fixture.componentRef.setInput('selectedDestinationItem', null);
               fixture.detectChanges();

               expect(component.selectedDestinationItem()).toBeNull();
          });

          it('should use an empty array as the default availableMpts', () => {
               expect(component.availableMpts()).toEqual([]);
          });

          it('should accept availableMpts input', () => {
               fixture.componentRef.setInput('availableMpts', mockMptsToShow);
               fixture.detectChanges();

               expect(component.availableMpts()).toEqual(mockMptsToShow);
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

          it('should use an empty string as the default lastIntendedDestination', () => {
               expect(component.lastIntendedDestination()).toBe('');
          });

          it('should accept lastIntendedDestination input', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rDestination');
               fixture.detectChanges();

               expect(component.lastIntendedDestination()).toBe('rDestination');
          });

          it('should accept destinationSearchQuery input', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'search');
               fixture.detectChanges();

               expect(component.destinationSearchQuery()).toBe('search');
          });

          it('should use undefined as the default destinationSearchQuery', () => {
               expect(component.destinationSearchQuery()).toBeUndefined();
          });
     });

     // -------------------------------------------------------------------------
     // Output signals
     // -------------------------------------------------------------------------

     describe('Output signals', () => {
          it('should have selectedDestinationAddress output', () => {
               expect(component.selectedDestinationAddress).toBeDefined();
               expect(component.selectedDestinationAddress.emit).toBeDefined();
          });

          it('should emit selectedDestinationAddress when called', () => {
               spyOn(component.selectedDestinationAddress, 'emit');
               const address = 'rTestAddress';

               component.selectedDestinationAddress.emit(address);

               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith(address);
          });

          it('should have selectedMPT output', () => {
               expect(component.selectedMPT).toBeDefined();
               expect(component.selectedMPT.emit).toBeDefined();
          });

          it('should emit selectedMPT when called', () => {
               spyOn(component.selectedMPT, 'emit');
               const item = { id: 'mpt123', display: 'MPT 1' } as SelectItem;

               component.selectedMPT.emit(item);

               expect(component.selectedMPT.emit).toHaveBeenCalledWith(item);
          });

          it('should have canAuthorizeChange output', () => {
               expect(component.canAuthorizeChange).toBeDefined();
               expect(component.canAuthorizeChange.emit).toBeDefined();
          });

          it('should have validationErrorsChange output', () => {
               expect(component.validationErrorsChange).toBeDefined();
               expect(component.validationErrorsChange.emit).toBeDefined();
          });

          it('should have clearFields output', () => {
               expect(component.clearFields).toBeDefined();
               expect(component.clearFields.emit).toBeDefined();
          });

          it('should have searchQueryChange output', () => {
               expect(component.searchQueryChange).toBeDefined();
               expect(component.searchQueryChange.emit).toBeDefined();
          });

          it('should have destinationChange output', () => {
               expect(component.destinationChange).toBeDefined();
               expect(component.destinationChange.emit).toBeDefined();
          });

          it('should have toggleOptions output', () => {
               expect(component.toggleOptions).toBeDefined();
               expect(component.toggleOptions.emit).toBeDefined();
          });

          it('should have canSendXrpChange output', () => {
               expect(component.canSendXrpChange).toBeDefined();
               expect(component.canSendXrpChange.emit).toBeDefined();
          });
     });

     // -------------------------------------------------------------------------
     // Computed signals
     // -------------------------------------------------------------------------

     describe('mptIssuanceItems', () => {
          it('should return MPT items from the transaction view model', () => {
               expect(component.mptIssuanceItems()).toEqual(mockMptItems as any);
          });

          it('should update when MPT items change', () => {
               const updatedItems = [{ id: 'mpt789', display: 'MPT 789' }] as SelectItem[];

               mptItemsSignal.set(updatedItems);

               expect(component.mptIssuanceItems()).toEqual(updatedItems as any);
          });
     });

     describe('selectedMptIssuanceItem', () => {
          it('should return null when no issuance ID exists', () => {
               mptStoreService.mptIssuanceId.set('');

               expect(component.selectedMptIssuanceItem()).toBeNull();
          });

          it('should return the matching issuance item', () => {
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.selectedMptIssuanceItem()).toEqual(mockMptItems[0] as any);
          });

          it('should return null when issuance ID does not match an item', () => {
               mptStoreService.mptIssuanceId.set('nonexistent');

               expect(component.selectedMptIssuanceItem()).toBeNull();
          });
     });

     describe('selectedMpt', () => {
          it('should return null when no issuance ID exists', () => {
               mptStoreService.mptIssuanceId.set('');

               expect(component.selectedMpt()).toBeNull();
          });

          it('should return matching MPT by mpt_issuance_id', () => {
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.selectedMpt()).toEqual(mockMptsToShow[0]);
          });

          it('should return matching MPT by id', () => {
               infoDataSignal.set({
                    mptsToShow: [{ id: 'mpt999', flags: [] }],
               });
               mptStoreService.mptIssuanceId.set('mpt999');

               expect(component.selectedMpt()).toEqual({ id: 'mpt999', flags: [] });
          });

          it('should use availableMpts when infoData has no mptsToShow', () => {
               infoDataSignal.set({});
               fixture.componentRef.setInput('availableMpts', [{ id: 'mptAvailable' }]);
               mptStoreService.mptIssuanceId.set('mptAvailable');

               expect(component.selectedMpt()).toEqual({ id: 'mptAvailable' });
          });

          it('should use availableMpts when infoData is null', () => {
               infoDataSignal.set(null);
               fixture.componentRef.setInput('availableMpts', [{ id: 'mptAvailable' }]);
               mptStoreService.mptIssuanceId.set('mptAvailable');

               expect(component.selectedMpt()).toEqual({ id: 'mptAvailable' });
          });

          it('should return validator mptDetails when local MPT is not found', () => {
               infoDataSignal.set({ mptsToShow: [] });
               mptAuthorizeValidatorService.mptDetails.and.returnValue(mockMptDetails);
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.selectedMpt()).toEqual(mockMptDetails);
               expect(mptAuthorizeValidatorService.mptDetails).toHaveBeenCalled();
          });

          it('should use fetchedMptDetails.node when mptDetails returns null', () => {
               const fetchedDetails = { node: mockMptDetails };

               infoDataSignal.set({ mptsToShow: [] });
               mptAuthorizeValidatorService.mptDetails.and.returnValue(null);
               mptAuthorizeValidatorService.fetchedMptDetails.and.returnValue(fetchedDetails);
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.selectedMpt()).toEqual(mockMptDetails);
          });

          it('should use fetchedMptDetails directly when node does not exist', () => {
               infoDataSignal.set({ mptsToShow: [] });
               mptAuthorizeValidatorService.mptDetails.and.returnValue(null);
               mptAuthorizeValidatorService.fetchedMptDetails.and.returnValue(mockMptDetails);
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.selectedMpt()).toEqual(mockMptDetails);
          });

          it('should return null when no local or fetched MPT exists', () => {
               infoDataSignal.set({ mptsToShow: [] });
               mptAuthorizeValidatorService.mptDetails.and.returnValue(null);
               mptAuthorizeValidatorService.fetchedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.selectedMpt()).toBeNull();
          });

          it('should handle an empty fetched node', () => {
               infoDataSignal.set({ mptsToShow: [] });
               mptAuthorizeValidatorService.mptDetails.and.returnValue(null);
               mptAuthorizeValidatorService.fetchedMptDetails.and.returnValue({ node: null });
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.selectedMpt()).toBeNull();
          });
     });

     describe('selectedMpt2', () => {
          it('should return null when no issuance ID exists', () => {
               mptStoreService.mptIssuanceId.set('');

               expect(component.selectedMpt2()).toBeNull();
          });

          it('should return matching MPT by mpt_issuance_id', () => {
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.selectedMpt2()).toEqual(mockMptsToShow[0]);
          });

          it('should return matching MPT by id', () => {
               infoDataSignal.set({
                    mptsToShow: [{ id: 'mpt999' }],
               });
               mptStoreService.mptIssuanceId.set('mpt999');

               expect(component.selectedMpt2()).toEqual({ id: 'mpt999' });
          });

          it('should use availableMpts when infoData is null', () => {
               infoDataSignal.set(null);
               fixture.componentRef.setInput('availableMpts', [{ id: 'mptAvailable' }]);
               mptStoreService.mptIssuanceId.set('mptAvailable');

               expect(component.selectedMpt2()).toEqual({ id: 'mptAvailable' });
          });

          it('should return null when MPT is not found', () => {
               infoDataSignal.set({ mptsToShow: [] });
               mptStoreService.mptIssuanceId.set('nonexistent');

               expect(component.selectedMpt2()).toBeNull();
          });
     });

     describe('requiresIssuerAuth', () => {
          it('should return false when no MPT is selected', () => {
               mptStoreService.mptIssuanceId.set('');

               expect(component.requiresIssuerAuth()).toBeFalse();
          });

          it('should return true when MPT has isRequireAuth flag', () => {
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.requiresIssuerAuth()).toBeTrue();
          });

          it('should return true when MPT has tfMPTRequireAuth flag', () => {
               infoDataSignal.set({
                    mptsToShow: [{ mpt_issuance_id: 'mptTest', flags: ['tfMPTRequireAuth'] }],
               });
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.requiresIssuerAuth()).toBeTrue();
          });

          it('should return true when Flags contains the numeric require auth flag', () => {
               infoDataSignal.set({
                    mptsToShow: [{ mpt_issuance_id: 'mptTest', Flags: 0x00000004 }],
               });
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.requiresIssuerAuth()).toBeTrue();
          });

          it('should return true when flags contains the numeric require auth flag', () => {
               infoDataSignal.set({
                    mptsToShow: [{ mpt_issuance_id: 'mptTest', flags: 0x00000004 }],
               });
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.requiresIssuerAuth()).toBeTrue();
          });

          it('should return false when MPT does not have require auth flag', () => {
               mptStoreService.mptIssuanceId.set('mpt456');

               expect(component.requiresIssuerAuth()).toBeFalse();
          });

          it('should return false when MPT flags are undefined', () => {
               infoDataSignal.set({
                    mptsToShow: [{ mpt_issuance_id: 'mptTest' }],
               });
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.requiresIssuerAuth()).toBeFalse();
          });

          it('should return false when MPT flags are an empty array', () => {
               infoDataSignal.set({
                    mptsToShow: [{ mpt_issuance_id: 'mptTest', flags: [] }],
               });
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.requiresIssuerAuth()).toBeFalse();
          });
     });

     describe('isHolderAuthorized', () => {
          it('should return false when no MPT is selected', () => {
               mptStoreService.mptIssuanceId.set('');

               expect(component.isHolderAuthorized()).toBeFalse();
          });

          it('should return false when destination is empty', () => {
               mptStoreService.mptIssuanceId.set('mpt123');
               mptStoreService.destination.set('');

               expect(component.isHolderAuthorized()).toBeFalse();
          });

          it('should return true when MPT is authorized and destination exists', () => {
               infoDataSignal.set({
                    mptsToShow: [
                         {
                              mpt_issuance_id: 'mptTest',
                              isAuthorized: true,
                         },
                    ],
               });
               mptStoreService.mptIssuanceId.set('mptTest');
               mptStoreService.destination.set('rDestination');

               expect(component.isHolderAuthorized()).toBeTrue();
          });

          it('should return true when Authorized is true and destination exists', () => {
               infoDataSignal.set({
                    mptsToShow: [
                         {
                              mpt_issuance_id: 'mptTest',
                              Authorized: true,
                         },
                    ],
               });
               mptStoreService.mptIssuanceId.set('mptTest');
               mptStoreService.destination.set('rDestination');

               expect(component.isHolderAuthorized()).toBeTrue();
          });

          it('should return false when MPT is not authorized', () => {
               infoDataSignal.set({
                    mptsToShow: [
                         {
                              mpt_issuance_id: 'mptTest',
                              isAuthorized: false,
                              Authorized: false,
                         },
                    ],
               });
               mptStoreService.mptIssuanceId.set('mptTest');
               mptStoreService.destination.set('rDestination');

               expect(component.isHolderAuthorized()).toBeFalse();
          });
     });

     // -------------------------------------------------------------------------
     // Store getters and setters
     // -------------------------------------------------------------------------

     describe('authAction', () => {
          it('should return authAction from store', () => {
               expect(component.authAction).toBe('authorize');
          });

          it('should return updated authAction from store', () => {
               mptStoreService.authAction.set('unauthorize');

               expect(component.authAction).toBe('unauthorize');
          });
     });

     describe('setAuthAction', () => {
          it('should set authorize action', () => {
               component.setAuthAction('authorize');

               expect(mptStoreService.setField).toHaveBeenCalledWith('authAction', 'authorize');
          });

          it('should set unauthorize action', () => {
               component.setAuthAction('unauthorize');

               expect(mptStoreService.setField).toHaveBeenCalledWith('authAction', 'unauthorize');
          });
     });

     describe('destination', () => {
          it('should return destination from store', () => {
               mptStoreService.destination.set('rDestination');

               expect(component.destination).toBe('rDestination');
          });

          it('should return empty string when destination is empty', () => {
               mptStoreService.destination.set('');

               expect(component.destination).toBe('');
          });

          it('should set destination in store', () => {
               component.destination = 'rNewDestination';

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', 'rNewDestination');
          });
     });

     describe('mptIssuanceId', () => {
          it('should return mptIssuanceId from store', () => {
               mptStoreService.mptIssuanceId.set('test123');

               expect(component.mptIssuanceId).toBe('test123');
          });

          it('should return empty string when no issuance ID exists', () => {
               expect(component.mptIssuanceId).toBe('');
          });
     });

     describe('setMptIssuanceId', () => {
          it('should set mptIssuanceId in store', () => {
               component.setMptIssuanceId('newId123');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'newId123');
          });

          it('should handle empty string', () => {
               component.setMptIssuanceId('');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });
     });

     // -------------------------------------------------------------------------
     // Destination handling
     // -------------------------------------------------------------------------

     describe('onDestinationChange', () => {
          it('should emit selectedDestinationAddress with item id', () => {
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

          it('should handle item with empty id', () => {
               spyOn(component.selectedDestinationAddress, 'emit');
               const item = { id: '', display: 'Empty' } as SelectItem;

               component.onDestinationChange(item);

               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('');
          });

          it('should handle item with undefined id', () => {
               spyOn(component.selectedDestinationAddress, 'emit');
               const item = { display: 'No ID' } as SelectItem;

               component.onDestinationChange(item);

               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('');
          });
     });

     describe('onSearchQueryChange', () => {
          it('should emit the search query', () => {
               spyOn(component.searchQueryChange, 'emit');

               component.onSearchQueryChange('rSearchAddress');

               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('rSearchAddress');
          });

          it('should update destination in store with search query', () => {
               component.onSearchQueryChange('rSearchAddress');

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', 'rSearchAddress');
          });

          it('should handle an empty search query', () => {
               spyOn(component.searchQueryChange, 'emit');

               component.onSearchQueryChange('');

               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('');
               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', '');
          });
     });

     describe('onDestinationValidationChange', () => {
          it('should set destination validity to true', () => {
               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeTrue();
               expect(mptAuthorizeValidatorService.setDestinationValidation).toHaveBeenCalledWith(true);
          });

          it('should set destination validity to false', () => {
               component.onDestinationValidationChange(false);

               expect(component.isDestinationValid()).toBeFalse();
               expect(mptAuthorizeValidatorService.setDestinationValidation).toHaveBeenCalledWith(false);
          });
     });

     // -------------------------------------------------------------------------
     // MPT issuance ID handling
     // -------------------------------------------------------------------------

     describe('onMptIssuanceIdSelected', () => {
          it('should set the selected MPT issuance ID', () => {
               const item = { id: 'mpt123', display: 'MPT 123' } as SelectItem;

               component.onMptIssuanceIdSelected(item);

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'mpt123');
          });

          it('should validate the selected MPT issuance ID', () => {
               const item = { id: 'mpt123', display: 'MPT 123' } as SelectItem;

               component.onMptIssuanceIdSelected(item);

               expect(mptAuthorizeValidatorService.validateMptIssuanceId).toHaveBeenCalledWith('mpt123');
          });

          it('should clear the issuance ID when null is selected', () => {
               component.onMptIssuanceIdSelected(null);

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
               expect(mptAuthorizeValidatorService.validateMptIssuanceId).toHaveBeenCalledWith('');
          });
     });

     describe('onMptIssuanceIdBlur', () => {
          it('should set focus state to false', () => {
               component.isMptIssuanceIdFocused.set(true);

               component.onMptIssuanceIdBlur();

               expect(component.isMptIssuanceIdFocused()).toBeFalse();
          });

          it('should validate MPT issuance ID on blur', () => {
               mptStoreService.mptIssuanceId.set('mpt123');

               component.onMptIssuanceIdBlur();

               expect(mptAuthorizeValidatorService.validateMptIssuanceId).toHaveBeenCalledWith('mpt123');
          });

          it('should validate empty MPT issuance ID on blur', () => {
               component.onMptIssuanceIdBlur();

               expect(mptAuthorizeValidatorService.validateMptIssuanceId).toHaveBeenCalledWith('');
          });
     });

     describe('onMptIssuanceIdFocus', () => {
          it('should set focus state to true', () => {
               component.onMptIssuanceIdFocus();

               expect(component.isMptIssuanceIdFocused()).toBeTrue();
          });
     });

     describe('clearMptIssuanceId', () => {
          it('should clear the MPT issuance ID', () => {
               component.clearMptIssuanceId();

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });
     });

     describe('setExampleMptId', () => {
          it('should set the example MPT issuance ID', () => {
               component.setExampleMptId('exampleMpt123');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'exampleMpt123');
          });
     });

     // -------------------------------------------------------------------------
     // Helper toggles
     // -------------------------------------------------------------------------

     describe('toggleMptHelper', () => {
          it('should toggle MPT helper from false to true', () => {
               component.toggleMptHelper();

               expect(component.showMptHelper()).toBeTrue();
          });

          it('should toggle MPT helper from true to false', () => {
               component.showMptHelper.set(true);

               component.toggleMptHelper();

               expect(component.showMptHelper()).toBeFalse();
          });
     });

     describe('toggleActionHelper', () => {
          it('should toggle action helper from false to true', () => {
               component.toggleActionHelper();

               expect(component.showMptActionHelper()).toBeTrue();
          });

          it('should toggle action helper from true to false', () => {
               component.showMptActionHelper.set(true);

               component.toggleActionHelper();

               expect(component.showMptActionHelper()).toBeFalse();
          });
     });

     describe('toggleDestinationHelper', () => {
          it('should toggle destination helper from false to true', () => {
               component.toggleDestinationHelper();

               expect(component.showMptDestinationHelper()).toBeTrue();
          });

          it('should toggle destination helper from true to false', () => {
               component.showMptDestinationHelper.set(true);

               component.toggleDestinationHelper();

               expect(component.showMptDestinationHelper()).toBeFalse();
          });
     });

     describe('toggleMptIssuanceIdHelper', () => {
          it('should toggle MPT issuance ID helper from false to true', () => {
               component.toggleMptIssuanceIdHelper();

               expect(component.showMptIssuanceIdHelper()).toBeTrue();
          });

          it('should toggle MPT issuance ID helper from true to false', () => {
               component.showMptIssuanceIdHelper.set(true);

               component.toggleMptIssuanceIdHelper();

               expect(component.showMptIssuanceIdHelper()).toBeFalse();
          });
     });

     // -------------------------------------------------------------------------
     // MPT display information
     // -------------------------------------------------------------------------

     describe('getMptDisplayInfo', () => {
          it('should return formatted details from validator when available', () => {
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(mockFormattedDetails);

               expect(component.getMptDisplayInfo()).toEqual(mockFormattedDetails);
          });

          it('should return null when no formatted details and no MPT exists', () => {
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('');

               expect(component.getMptDisplayInfo()).toBeNull();
          });

          it('should return local MPT display information', () => {
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.getMptDisplayInfo()).toEqual({
                    id: 'mpt123',
                    assetScale: 0,
                    maxAmount: 'Unlimited',
                    outstanding: '0',
               });
          });

          it('should use AssetScale when available', () => {
               infoDataSignal.set({
                    mptsToShow: [
                         {
                              mpt_issuance_id: 'mptTest',
                              AssetScale: 6,
                         },
                    ],
               });
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.getMptDisplayInfo()?.assetScale).toBe(6);
          });

          it('should use assetScale when AssetScale is unavailable', () => {
               infoDataSignal.set({
                    mptsToShow: [
                         {
                              mpt_issuance_id: 'mptTest',
                              assetScale: 4,
                         },
                    ],
               });
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.getMptDisplayInfo()?.assetScale).toBe(4);
          });

          it('should use zero when asset scale is unavailable', () => {
               infoDataSignal.set({
                    mptsToShow: [{ mpt_issuance_id: 'mptTest' }],
               });
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.getMptDisplayInfo()?.assetScale).toBe(0);
          });

          it('should use MaximumAmount when available', () => {
               infoDataSignal.set({
                    mptsToShow: [
                         {
                              mpt_issuance_id: 'mptTest',
                              MaximumAmount: '1000000',
                         },
                    ],
               });
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.getMptDisplayInfo()?.maxAmount).toBe('1000000');
          });

          it('should use maximumAmount when MaximumAmount is unavailable', () => {
               infoDataSignal.set({
                    mptsToShow: [
                         {
                              mpt_issuance_id: 'mptTest',
                              maximumAmount: '2000000',
                         },
                    ],
               });
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.getMptDisplayInfo()?.maxAmount).toBe('2000000');
          });

          it('should use formattedMaxAmount when other maximum amount properties are unavailable', () => {
               infoDataSignal.set({
                    mptsToShow: [
                         {
                              mpt_issuance_id: 'mptTest',
                              formattedMaxAmount: '3000000',
                         },
                    ],
               });
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.getMptDisplayInfo()?.maxAmount).toBe('3000000');
          });

          it('should use Unlimited when maximum amount properties are unavailable', () => {
               infoDataSignal.set({
                    mptsToShow: [{ mpt_issuance_id: 'mptTest' }],
               });
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.getMptDisplayInfo()?.maxAmount).toBe('Unlimited');
          });

          it('should use formattedAmount when available', () => {
               infoDataSignal.set({
                    mptsToShow: [
                         {
                              mpt_issuance_id: 'mptTest',
                              formattedAmount: '500000',
                         },
                    ],
               });
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.getMptDisplayInfo()?.outstanding).toBe('500000');
          });

          it('should use formattedOutstanding when formattedAmount is unavailable', () => {
               infoDataSignal.set({
                    mptsToShow: [
                         {
                              mpt_issuance_id: 'mptTest',
                              formattedOutstanding: '750000',
                         },
                    ],
               });
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.getMptDisplayInfo()?.outstanding).toBe('750000');
          });

          it('should use zero when outstanding amount properties are unavailable', () => {
               infoDataSignal.set({
                    mptsToShow: [{ mpt_issuance_id: 'mptTest' }],
               });
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('mptTest');

               expect(component.getMptDisplayInfo()?.outstanding).toBe('0');
          });

          it('should use id when mpt_issuance_id is unavailable', () => {
               infoDataSignal.set({
                    mptsToShow: [
                         {
                              id: 'mptById',
                              AssetScale: 2,
                         },
                    ],
               });
               mptAuthorizeValidatorService.getFormattedMptDetails.and.returnValue(null);
               mptStoreService.mptIssuanceId.set('mptById');

               expect(component.getMptDisplayInfo()?.id).toBe('mptById');
          });
     });

     // -------------------------------------------------------------------------
     // Service injections
     // -------------------------------------------------------------------------

     describe('Service injections', () => {
          it('should have mptStoreService injected', () => {
               expect(component['mptStoreService']).toBe(mptStoreService);
          });

          it('should have mptUtilService injected', () => {
               expect(component.mptUtilService).toBe(mptUtilService);
          });

          it('should have mptTransactionViewModelService injected', () => {
               expect(component.mptTransactionViewModelService).toBe(mptTransactionViewModelService);
          });

          it('should have mptAuthorizeValidator injected', () => {
               expect(component.mptAuthorizeValidator).toBe(mptAuthorizeValidatorService);
          });
     });

     // -------------------------------------------------------------------------
     // Constructor effect
     // -------------------------------------------------------------------------

     describe('Constructor effect', () => {
          it('should emit canAuthorize status', () => {
               const emitSpy = spyOn(component.canAuthorizeChange, 'emit');

               mptAuthorizeValidatorService.canAuthorize.and.returnValue(false);

               mptAuthorizeValidatorService.canAuthorize.calls.reset();

               fixture.detectChanges();

               expect(mptAuthorizeValidatorService.canAuthorize).toHaveBeenCalled();
               expect(emitSpy).toHaveBeenCalledWith(false);
          });

          it('should emit validation errors', () => {
               const errors = ['Invalid destination', 'Invalid MPT ID'];
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               mptAuthorizeValidatorService.getAllValidationErrors.and.returnValue(errors);

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(errors);
          });
     });

     // -------------------------------------------------------------------------
     // Edge cases
     // -------------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty mptsToShow', () => {
               infoDataSignal.set({ mptsToShow: [] });
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.selectedMpt()).toBeNull();
          });

          it('should handle missing infoData', () => {
               infoDataSignal.set(null);
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.selectedMpt()).toBeNull();
          });

          it('should handle missing mptsToShow property', () => {
               infoDataSignal.set({});
               mptStoreService.mptIssuanceId.set('mpt123');

               expect(component.selectedMpt()).toBeNull();
          });

          it('should handle rapid auth action changes', () => {
               component.setAuthAction('authorize');
               component.setAuthAction('unauthorize');
               component.setAuthAction('authorize');

               expect(mptStoreService.setField).toHaveBeenCalledTimes(3);
               expect(mptStoreService.setField).toHaveBeenCalledWith('authAction', 'authorize');
               expect(mptStoreService.setField).toHaveBeenCalledWith('authAction', 'unauthorize');
          });

          it('should handle rapid destination validation changes', () => {
               component.onDestinationValidationChange(true);
               component.onDestinationValidationChange(false);
               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeTrue();
               expect(mptAuthorizeValidatorService.setDestinationValidation).toHaveBeenCalledTimes(3);
          });

          it('should handle rapid MPT helper toggles', () => {
               component.toggleMptHelper();
               component.toggleMptHelper();
               component.toggleMptHelper();

               expect(component.showMptHelper()).toBeTrue();
          });

          it('should handle rapid issuance ID changes', () => {
               component.setMptIssuanceId('mpt123');
               component.setMptIssuanceId('mpt456');
               component.setMptIssuanceId('');

               expect(mptStoreService.setField).toHaveBeenCalledTimes(3);
               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });
     });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { computed, signal } from '@angular/core';

import { MptLockUnlockComponent } from './mpt-lock-unlock.component';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { MptTransactionViewModelService } from '../../../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { MptAuthorizeValidatorService } from '../../../../services/shared/validators/mpt/mpt-authorize-validator/mpt-authorize-validator.service';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';

describe('MptLockUnlockComponent', () => {
     let component: MptLockUnlockComponent;
     let fixture: ComponentFixture<MptLockUnlockComponent>;

     let mptStoreService: any;
     let mptUtilService: any;
     let mptTransactionViewModelService: any;
     let mptAuthorizeValidator: any;

     const mockDestinationItems: SelectItem[] = [{ id: 'rDest1', display: 'Destination 1' } as SelectItem, { id: 'rDest2', display: 'Destination 2' } as SelectItem];

     const mockSelectedDestinationItem: SelectItem = {
          id: 'rDest1',
          display: 'Destination 1',
     } as SelectItem;

     const mockIssuerMptItems = [
          {
               id: 'issuer-mpt-1',
               display: 'MPT One',
               secondary: '100 issued',
          },
          {
               id: 'issuer-mpt-2',
               display: 'MPT Two',
               secondary: '200 issued',
          },
     ];

     const mockMpts = [
          {
               mpt_issuance_id: 'issuer-mpt-1',
               AssetScale: 2,
               MaximumAmount: '100000',
               formattedAmount: '500',
          },
          {
               mpt_issuance_id: 'issuer-mpt-2',
               AssetScale: 4,
               MaximumAmount: '200000',
               formattedAmount: '1500',
          },
     ];

     beforeEach(async () => {
          mptStoreService = {
               lockAction: signal<'lock' | 'unlock'>('unlock'),
               mptIssuanceId: signal(''),
               destination: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          mptUtilService = {};

          mptTransactionViewModelService = {
               issuerMptItems: signal(mockIssuerMptItems),
               selectedIssuerMptItem: signal(null),
               infoData: signal({ mptsToShow: mockMpts }),
               nonIssuerMptSelection: signal(null),
               isMptIssuedBySelectedWallet: jasmine.createSpy('isMptIssuedBySelectedWallet').and.returnValue(true),
          };

          mptAuthorizeValidator = {
               canAuthorize: signal(false),
               getAllValidationErrors: jasmine.createSpy('getAllValidationErrors').and.returnValue([]),
               getActionErrorMessage: jasmine.createSpy('getActionErrorMessage').and.returnValue(''),
               getDestinationErrorMessage: jasmine.createSpy('getDestinationErrorMessage').and.returnValue(''),
               setDestinationValidation: jasmine.createSpy('setDestinationValidation'),
               validateMptIssuanceId: jasmine.createSpy('validateMptIssuanceId'),
          };

          await TestBed.configureTestingModule({
               imports: [MptLockUnlockComponent],
               providers: [
                    { provide: MptStoreService, useValue: mptStoreService },
                    { provide: MptUtilService, useValue: mptUtilService },
                    { provide: MptTransactionViewModelService, useValue: mptTransactionViewModelService },
                    { provide: MptAuthorizeValidatorService, useValue: mptAuthorizeValidator },
               ],
          })
               .overrideComponent(MptLockUnlockComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(MptLockUnlockComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('selectedDestinationItem', mockSelectedDestinationItem);

          fixture.detectChanges();
     });

     // ─────────────────────────────────────────────
     // Component creation and inputs
     // ─────────────────────────────────────────────

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('Input signals', () => {
          it('should accept destinationItems input', () => {
               expect(component.destinationItems()).toEqual(mockDestinationItems);
          });

          it('should accept selectedDestinationItem input', () => {
               expect(component.selectedDestinationItem()).toEqual(mockSelectedDestinationItem);
          });

          it('should use default availableMpts input', () => {
               expect(component.availableMpts()).toEqual([]);
          });

          it('should use default currentAddress input', () => {
               expect(component.currentAddress()).toBe('');
          });

          it('should use default lastIntendedDestination input', () => {
               expect(component.lastIntendedDestination()).toBe('');
          });

          it('should update destinationItems when changed', () => {
               const newItems = [{ id: 'rNew', display: 'New destination' } as SelectItem];

               fixture.componentRef.setInput('destinationItems', newItems);
               fixture.detectChanges();

               expect(component.destinationItems()).toEqual(newItems);
          });

          it('should update selectedDestinationItem when changed', () => {
               const newSelected = {
                    id: 'rNew',
                    display: 'New selected destination',
               } as SelectItem;

               fixture.componentRef.setInput('selectedDestinationItem', newSelected);
               fixture.detectChanges();

               expect(component.selectedDestinationItem()).toEqual(newSelected);
          });

          it('should accept availableMpts input', () => {
               fixture.componentRef.setInput('availableMpts', mockMpts);
               fixture.detectChanges();

               expect(component.availableMpts()).toEqual(mockMpts);
          });

          it('should accept currentAddress input', () => {
               fixture.componentRef.setInput('currentAddress', 'rCurrentAddress');
               fixture.detectChanges();

               expect(component.currentAddress()).toBe('rCurrentAddress');
          });

          it('should accept lastIntendedDestination input', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rDestination');
               fixture.detectChanges();

               expect(component.lastIntendedDestination()).toBe('rDestination');
          });

          it('should accept selectedDestinationAddr input', () => {
               fixture.componentRef.setInput('selectedDestinationAddr', 'rSelectedAddress');
               fixture.detectChanges();

               expect(component.selectedDestinationAddr()).toBe('rSelectedAddress');
          });

          it('should accept destinationSearchQuery input', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'search query');
               fixture.detectChanges();

               expect(component.destinationSearchQuery()).toBe('search query');
          });

          it('should handle an empty destinationItems array', () => {
               fixture.componentRef.setInput('destinationItems', []);
               fixture.detectChanges();

               expect(component.destinationItems()).toEqual([]);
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

          it('should inject MptUtilService', () => {
               expect(component.mptUtilService).toBe(mptUtilService);
          });

          it('should inject MptTransactionViewModelService', () => {
               expect(component.mptTransactionViewModelService).toBe(mptTransactionViewModelService);
          });

          it('should inject MptAuthorizeValidatorService', () => {
               expect(component.mptAuthorizeValidator).toBe(mptAuthorizeValidator);
          });
     });

     // ─────────────────────────────────────────────
     // Lock / unlock action
     // ─────────────────────────────────────────────

     describe('lockAction getter', () => {
          it('should return the current lock action from the store', () => {
               expect(component.lockAction).toBe('unlock');
          });

          it('should return lock when the store action is lock', () => {
               mptStoreService.lockAction.set('lock');

               expect(component.lockAction).toBe('lock');
          });

          it('should reflect changes to the store action', () => {
               mptStoreService.lockAction.set('lock');
               expect(component.lockAction).toBe('lock');

               mptStoreService.lockAction.set('unlock');
               expect(component.lockAction).toBe('unlock');
          });
     });

     describe('setLockAction', () => {
          it('should set the action to lock', () => {
               component.setLockAction('lock');

               expect(mptStoreService.setField).toHaveBeenCalledWith('lockAction', 'lock');
          });

          it('should set the action to unlock', () => {
               component.setLockAction('unlock');

               expect(mptStoreService.setField).toHaveBeenCalledWith('lockAction', 'unlock');
          });

          it('should allow repeated action changes', () => {
               component.setLockAction('lock');
               component.setLockAction('unlock');
               component.setLockAction('lock');

               expect(mptStoreService.setField).toHaveBeenCalledTimes(3);
               expect(mptStoreService.setField).toHaveBeenCalledWith(1, 'lockAction', 'lock');
               expect(mptStoreService.setField).toHaveBeenCalledWith(2, 'lockAction', 'unlock');
               expect(mptStoreService.setField).toHaveBeenCalledWith(3, 'lockAction', 'lock');
          });
     });

     // ─────────────────────────────────────────────
     // Destination
     // ─────────────────────────────────────────────

     describe('destination getter and setter', () => {
          it('should return the destination from the store', () => {
               mptStoreService.destination.set('rDestination');

               expect(component.destination).toBe('rDestination');
          });

          it('should set the destination in the store', () => {
               component.destination = 'rNewDestination';

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', 'rNewDestination');
          });

          it('should allow an empty destination', () => {
               component.destination = '';

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', '');
          });
     });

     describe('onDestinationValidationChange', () => {
          it('should update isDestinationValid to true', () => {
               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeTrue();
          });

          it('should update isDestinationValid to false', () => {
               component.onDestinationValidationChange(false);

               expect(component.isDestinationValid()).toBeFalse();
          });

          it('should pass the validation result to the validator service', () => {
               component.onDestinationValidationChange(true);

               expect(mptAuthorizeValidator.setDestinationValidation).toHaveBeenCalledWith(true);
          });

          it('should pass an invalid result to the validator service', () => {
               component.onDestinationValidationChange(false);

               expect(mptAuthorizeValidator.setDestinationValidation).toHaveBeenCalledWith(false);
          });
     });

     describe('onDestinationChange', () => {
          it('should set the destination from the selected item ID', () => {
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

          it('should emit an empty string when the selected item is null', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               component.onDestinationChange(null);

               expect(mptStoreService.setField).toHaveBeenCalledWith('destination', '');
               expect(component.selectedDestinationAddress.emit).toHaveBeenCalledWith('');
          });

          it('should emit an empty string when the item has no ID', () => {
               spyOn(component.selectedDestinationAddress, 'emit');

               const item = {
                    display: 'Holder',
               } as SelectItem;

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
     // MPT issuance ID
     // ─────────────────────────────────────────────

     describe('mptIssuanceId getter', () => {
          it('should return the issuance ID from the store', () => {
               mptStoreService.mptIssuanceId.set('test-issuance-id');

               expect(component.mptIssuanceId).toBe('test-issuance-id');
          });

          it('should return an empty string when no issuance ID is selected', () => {
               expect(component.mptIssuanceId).toBe('');
          });
     });

     describe('setMptIssuanceId', () => {
          it('should update the issuance ID in the store', () => {
               component.setMptIssuanceId('new-issuance-id');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'new-issuance-id');
          });

          it('should allow an empty issuance ID', () => {
               component.setMptIssuanceId('');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });
     });

     describe('onMptSelection', () => {
          it('should clear the MPT search query', () => {
               component.onMptSearchQueryChange('MPT One');

               component.onMptSelection(mockIssuerMptItems[0] as SelectItem);

               expect(component.mptSearchQuery()).toBe('');
          });

          it('should clear the non-issuer MPT selection', () => {
               mptTransactionViewModelService.nonIssuerMptSelection.set({
                    id: 'non-issuer-mpt',
               });

               component.onMptSelection(mockIssuerMptItems[0] as SelectItem);

               expect(mptTransactionViewModelService.nonIssuerMptSelection()).toBeNull();
          });

          it('should set the selected MPT issuance ID', () => {
               component.onMptSelection(mockIssuerMptItems[0] as SelectItem);

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'issuer-mpt-1');
          });

          it('should emit the selected MPT', () => {
               spyOn(component.selectedMPT, 'emit');

               const item = mockIssuerMptItems[0] as SelectItem;
               component.onMptSelection(item);

               expect(component.selectedMPT.emit).toHaveBeenCalledWith(item);
          });

          it('should clear the issuance ID when selection is null', () => {
               spyOn(component.selectedMPT, 'emit');

               component.onMptSelection(null);

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
               expect(component.selectedMPT.emit).toHaveBeenCalledWith(null);
          });

          it('should clear the issuance ID when the selected item has no ID', () => {
               const item = {
                    display: 'MPT without ID',
                    secondary: '',
               } as SelectItem;

               component.onMptSelection(item);

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });
     });

     describe('onMptSearchQueryChange', () => {
          it('should update the MPT search query', () => {
               component.onMptSearchQueryChange('MPT One');

               expect(component.mptSearchQuery()).toBe('MPT One');
          });

          it('should replace the previous search query', () => {
               component.onMptSearchQueryChange('First query');
               component.onMptSearchQueryChange('Second query');

               expect(component.mptSearchQuery()).toBe('Second query');
          });

          it('should accept an empty search query', () => {
               component.onMptSearchQueryChange('');

               expect(component.mptSearchQuery()).toBe('');
          });
     });

     // ─────────────────────────────────────────────
     // MPT issuance ID validation handlers
     // ─────────────────────────────────────────────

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
               mptStoreService.mptIssuanceId.set('test-issuance-id');

               component.onMptIssuanceIdBlur();

               expect(mptAuthorizeValidator.validateMptIssuanceId).toHaveBeenCalledWith('test-issuance-id');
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
          it('should set the supplied example issuance ID', () => {
               component.setExampleMptId('example-issuance-id');

               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'example-issuance-id');
          });
     });

     // ─────────────────────────────────────────────
     // Computed MPT selection and issuer warning
     // ─────────────────────────────────────────────

     describe('selectedMpt', () => {
          it('should return null when no issuance ID is selected', () => {
               expect(component.selectedMpt()).toBeNull();
          });

          it('should find the selected MPT by mpt_issuance_id', () => {
               mptStoreService.mptIssuanceId.set('issuer-mpt-1');

               expect(component.selectedMpt()).toEqual(mockMpts[0]);
          });

          it('should find the selected MPT by id', () => {
               mptTransactionViewModelService.infoData.set({
                    mptsToShow: [
                         {
                              id: 'issuer-mpt-by-id',
                              AssetScale: 3,
                         },
                    ],
               });

               mptStoreService.mptIssuanceId.set('issuer-mpt-by-id');

               expect(component.selectedMpt()).toEqual({
                    id: 'issuer-mpt-by-id',
                    AssetScale: 3,
               });
          });

          it('should return null when the issuance ID is not found', () => {
               mptStoreService.mptIssuanceId.set('unknown-issuance-id');

               expect(component.selectedMpt()).toBeNull();
          });

          it('should use availableMpts when infoData is null', () => {
               mptTransactionViewModelService.infoData.set(null);

               fixture.componentRef.setInput('availableMpts', mockMpts);
               fixture.detectChanges();

               mptStoreService.mptIssuanceId.set('issuer-mpt-2');

               expect(component.selectedMpt()).toEqual(mockMpts[1]);
          });
     });

     describe('showIssuerRequiredWarning', () => {
          it('should return false when there is no non-issuer MPT selection', () => {
               mptTransactionViewModelService.nonIssuerMptSelection.set(null);

               expect(component.showIssuerRequiredWarning()).toBeFalse();
          });

          it('should return false when the selected MPT is issued by the selected wallet', () => {
               const mpt = { id: 'issuer-mpt-1' };

               mptTransactionViewModelService.nonIssuerMptSelection.set(mpt);
               mptTransactionViewModelService.isMptIssuedBySelectedWallet.and.returnValue(true);

               expect(component.showIssuerRequiredWarning()).toBeFalse();
               expect(mptTransactionViewModelService.isMptIssuedBySelectedWallet).toHaveBeenCalledWith(mpt);
          });

          it('should return true when the selected MPT is not issued by the selected wallet', () => {
               const mpt = { id: 'non-issuer-mpt' };

               mptTransactionViewModelService.nonIssuerMptSelection.set(mpt);
               mptTransactionViewModelService.isMptIssuedBySelectedWallet.and.returnValue(false);

               expect(component.showIssuerRequiredWarning()).toBeTrue();
          });
     });

     // ─────────────────────────────────────────────
     // MPT display information
     // ─────────────────────────────────────────────

     describe('getMptDisplayInfo', () => {
          it('should return null when no MPT is selected', () => {
               expect(component.getMptDisplayInfo()).toBeNull();
          });

          it('should return the selected MPT display information', () => {
               mptStoreService.mptIssuanceId.set('issuer-mpt-1');

               expect(component.getMptDisplayInfo()).toEqual({
                    id: 'issuer-mpt-1',
                    assetScale: 2,
                    maxAmount: '100000',
                    outstanding: '500',
               });
          });

          it('should use alternate property names when primary properties are missing', () => {
               mptTransactionViewModelService.infoData.set({
                    mptsToShow: [
                         {
                              id: 'alternate-mpt',
                              assetScale: 5,
                              maximumAmount: '50000',
                              formattedOutstanding: '250',
                         },
                    ],
               });

               mptStoreService.mptIssuanceId.set('alternate-mpt');

               expect(component.getMptDisplayInfo()).toEqual({
                    id: 'alternate-mpt',
                    assetScale: 5,
                    maxAmount: '50000',
                    outstanding: '250',
               });
          });

          it('should use formattedMaxAmount when MaximumAmount and maximumAmount are missing', () => {
               mptTransactionViewModelService.infoData.set({
                    mptsToShow: [
                         {
                              id: 'formatted-mpt',
                              formattedMaxAmount: 'Unlimited supply',
                         },
                    ],
               });

               mptStoreService.mptIssuanceId.set('formatted-mpt');

               expect(component.getMptDisplayInfo()?.maxAmount).toBe('Unlimited supply');
          });

          it('should use default values when display properties are missing', () => {
               mptTransactionViewModelService.infoData.set({
                    mptsToShow: [
                         {
                              id: 'minimal-mpt',
                         },
                    ],
               });

               mptStoreService.mptIssuanceId.set('minimal-mpt');

               expect(component.getMptDisplayInfo()).toEqual({
                    id: 'minimal-mpt',
                    assetScale: 0,
                    maxAmount: 'Unlimited',
                    outstanding: '0',
               });
          });
     });

     // ─────────────────────────────────────────────
     // Helper visibility toggles
     // ─────────────────────────────────────────────

     describe('toggleMptHelper', () => {
          it('should show the MPT helper', () => {
               component.toggleMptHelper();

               expect(component.showMptHelper()).toBeTrue();
          });

          it('should hide the MPT helper when already visible', () => {
               component.showMptHelper.set(true);

               component.toggleMptHelper();

               expect(component.showMptHelper()).toBeFalse();
          });
     });

     describe('toggleActionHelper', () => {
          it('should show the lock action helper', () => {
               component.toggleActionHelper();

               expect(component.showMptLockActionHelper()).toBeTrue();
          });

          it('should hide the lock action helper when already visible', () => {
               component.showMptLockActionHelper.set(true);

               component.toggleActionHelper();

               expect(component.showMptLockActionHelper()).toBeFalse();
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

          it('should expose canAuthorizeChange', () => {
               expect(component.canAuthorizeChange).toBeDefined();
               expect(component.canAuthorizeChange.emit).toBeDefined();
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
          it('should emit the current canAuthorize value', () => {
               spyOn(component.canAuthorizeChange, 'emit');

               mptAuthorizeValidator.canAuthorize.set(true);
               fixture.detectChanges();

               expect(component.canAuthorizeChange.emit).toHaveBeenCalledWith(true);
          });

          it('should emit validation errors from the validator', () => {
               const errors = ['Invalid MPT issuance ID'];

               mptAuthorizeValidator.getAllValidationErrors.and.returnValue(errors);

               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith(errors);
          });

          it('should add an error when the MPT search query does not match an issuer MPT', () => {
               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('unknown-mpt');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith(['Selected MPT not found among MPTs issued by this wallet.']);
          });

          it('should not add an error when the search query matches an MPT ID', () => {
               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('issuer-mpt-1');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith([]);
          });

          it('should not add an error when the search query matches the MPT display text', () => {
               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('MPT One');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith([]);
          });

          it('should match the MPT display text without case sensitivity', () => {
               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('mpt one');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith([]);
          });

          it('should match the MPT secondary text', () => {
               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('100 issued');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith([]);
          });

          it('should trim whitespace from the MPT search query', () => {
               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('  issuer-mpt-1  ');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith([]);
          });

          it('should preserve validator errors while adding an unmatched MPT error', () => {
               mptAuthorizeValidator.getAllValidationErrors.and.returnValue(['Another validation error']);

               spyOn(component.validationErrorsChange, 'emit');

               component.onMptSearchQueryChange('unknown-mpt');
               fixture.detectChanges();

               expect(component.validationErrorsChange.emit).toHaveBeenCalledWith(['Another validation error', 'Selected MPT not found among MPTs issued by this wallet.']);
          });
     });

     // ─────────────────────────────────────────────
     // Edge cases
     // ─────────────────────────────────────────────

     describe('Edge cases', () => {
          it('should handle an empty MPT issuer list', () => {
               mptTransactionViewModelService.issuerMptItems.set([]);

               expect(component.mptTransactionViewModelService.issuerMptItems()).toEqual([]);
          });

          it('should handle an empty MPT summary list', () => {
               mptTransactionViewModelService.infoData.set({ mptsToShow: [] });
               mptStoreService.mptIssuanceId.set('unknown-mpt');

               expect(component.selectedMpt()).toBeNull();
          });

          it('should handle a null non-issuer MPT selection', () => {
               mptTransactionViewModelService.nonIssuerMptSelection.set(null);

               expect(component.showIssuerRequiredWarning()).toBeFalse();
          });

          it('should handle repeated destination validation changes', () => {
               component.onDestinationValidationChange(true);
               component.onDestinationValidationChange(false);
               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeTrue();
               expect(mptAuthorizeValidator.setDestinationValidation).toHaveBeenCalledTimes(3);
          });

          it('should handle repeated MPT search query changes', () => {
               component.onMptSearchQueryChange('first');
               component.onMptSearchQueryChange('second');
               component.onMptSearchQueryChange('');

               expect(component.mptSearchQuery()).toBe('');
          });
     });
});

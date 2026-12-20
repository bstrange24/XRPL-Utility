import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { CredentialCreateComponent } from './credential-create.component';
import { CredentialStore } from '../../../../services/credentials/credential-store/credential-store.service';
import { CredentialUtilService } from '../../../../services/credentials/credential-util/credential-util.service';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { CredentialValidatorService } from '../../../../services/shared/validators/credential-validator/credential-validator.service';

describe('CredentialCreateComponent', () => {
     let component: CredentialCreateComponent;
     let fixture: ComponentFixture<CredentialCreateComponent>;

     // Services
     let credentialStore: any;
     let credentialUtilService: any;
     let connectionGuardService: any;
     let txUiService: any;
     let credentialValidatorService: any;
     let xrplTxOptionsStore: any;

     // Mock data
     const mockView = {
          actionButtonClass: 'btn-primary',
          actionButtonLabel: 'Create Credential',
     };

     const mockDestinationItems = [
          { id: 'rPEPPER7kfTD9w2To4CQk6UCfuHM9c6GDY', display: 'Destination 1' },
          { id: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh', display: 'Destination 2' },
     ];

     const mockSelectedDestinationItem = { id: 'rPEPPER7kfTD9w2To4CQk6UCfuHM9c6GDY', display: 'Destination 1' };
     const mockDestinationSearchQuery = '';

     beforeEach(async () => {
          credentialStore = {
               setField: jasmine.createSpy('setField'),
               getField: jasmine.createSpy('getField'),
                credentialType: signal(''),
          };

          credentialUtilService = {
               validateCredential: jasmine.createSpy('validateCredential'),
               setCredentialType: jasmine.createSpy('setCredentialType'),
          };

          connectionGuardService = {
               isConnected: signal(true),
          };

          txUiService = {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
               explorerUrl: signal('https://testnet.xrpl.org/'),
               clearAllOptionsAndMessages: jasmine.createSpy('clearAllOptionsAndMessages'),
               toggleOptions: jasmine.createSpy('toggleOptions'),
          };
          credentialValidatorService = {
               onCredentialTypeInput: jasmine.createSpy('onCredentialTypeInput'),
               isCredentialTypeLengthValid: jasmine.createSpy('isCredentialTypeLengthValid').and.returnValue(true),
               isCredentialTypeInvalid: jasmine.createSpy('isCredentialTypeInvalid').and.returnValue(false),
               isCredentialTypeValid: jasmine.createSpy('isCredentialTypeValid').and.returnValue(true),
               credentialTypeErrorMessage: jasmine.createSpy('credentialTypeErrorMessage').and.returnValue('Invalid credential type'),
          };
          xrplTxOptionsStore = {
               isMemoEnabled: jasmine.createSpy('isMemoEnabled').and.returnValue(false),
               useMultiSign: jasmine.createSpy('useMultiSign').and.returnValue(false),
               isRegularKeyAddress: jasmine.createSpy('isRegularKeyAddress').and.returnValue(false),
               isTicket: jasmine.createSpy('isTicket').and.returnValue(false),
               isSimulateEnabled: jasmine.createSpy('isSimulateEnabled').and.returnValue(false),
          };

          await TestBed.configureTestingModule({
               imports: [CredentialCreateComponent],
               providers: [
                    { provide: CredentialStore, useValue: credentialStore },
                    { provide: CredentialUtilService, useValue: credentialUtilService },
                    { provide: ConnectionGuardService, useValue: connectionGuardService },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: CredentialValidatorService, useValue: credentialValidatorService },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStore },
               ],
          })
               .overrideComponent(CredentialCreateComponent, { set: { template: '<div></div>' } })
               .compileComponents();

          fixture = TestBed.createComponent(CredentialCreateComponent);
          component = fixture.componentInstance;

          // Set required inputs
          fixture.componentRef.setInput('view', mockView);
          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('selectedDestinationItem', mockSelectedDestinationItem);
          fixture.componentRef.setInput('selectedDestinationAddress', mockSelectedDestinationItem.id);
          fixture.componentRef.setInput('destinationSearchQuery', mockDestinationSearchQuery);
          fixture.componentRef.setInput('canSubmit', false);
          fixture.componentRef.setInput('wantsOptions', false);
          fixture.componentRef.setInput('tab', 'createCredential');

          fixture.detectChanges();
     });

     afterEach(() => {
          // Reset any spies if needed
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('Input properties', () => {
          it('should accept view input', () => {
               expect(component.view()).toEqual(mockView);
          });

          it('should accept destinationItems input', () => {
               expect(component.destinationItems()).toEqual(mockDestinationItems);
          });

          it('should accept selectedDestinationItem input', () => {
               expect(component.selectedDestinationItem()).toEqual(mockSelectedDestinationItem);
          });

          it('should accept destinationSearchQuery input', () => {
               expect(component.destinationSearchQuery()).toBe('');
          });

          it('should accept canSubmit input defaulting to false', () => {
               expect(component.canSubmit()).toBeFalse();
          });

          it('should update view input when changed', () => {
               const newView = { actionButtonLabel: 'New Label' };
               fixture.componentRef.setInput('view', newView);
               fixture.detectChanges();
               expect(component.view()).toEqual(newView);
          });

          it('should update destinationItems input when changed', () => {
               const newItems = [{ id: 'new', display: 'New' }];
               fixture.componentRef.setInput('destinationItems', newItems);
               fixture.detectChanges();
               expect(component.destinationItems()).toEqual(newItems);
          });

          it('should update selectedDestinationItem input when changed', () => {
               const newSelected = { id: 'new', display: 'New Selected' };
               fixture.componentRef.setInput('selectedDestinationItem', newSelected);
               fixture.detectChanges();
               expect(component.selectedDestinationItem()).toEqual(newSelected);
          });

          it('should update destinationSearchQuery input when changed', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'new search');
               fixture.detectChanges();
               expect(component.destinationSearchQuery()).toBe('new search');
          });

          it('should update canSubmit input when changed', () => {
               fixture.componentRef.setInput('canSubmit', true);
               fixture.detectChanges();
               expect(component.canSubmit()).toBeTrue();
          });
     });

     describe('Output signals', () => {
          it('should have performAction output', () => {
               expect(component.performAction).toBeDefined();
               expect(component.performAction.emit).toBeDefined();
          });

          it('should emit performAction when called', () => {
               spyOn(component.performAction, 'emit');
               component.performAction.emit();
               expect(component.performAction.emit).toHaveBeenCalled();
          });

          it('should have clearFields output', () => {
               expect(component.clearFields).toBeDefined();
               expect(component.clearFields.emit).toBeDefined();
          });

          it('should emit clearFields when called', () => {
               spyOn(component.clearFields, 'emit');
               component.clearFields.emit();
               expect(component.clearFields.emit).toHaveBeenCalled();
          });

          it('should have searchQueryChange output', () => {
               expect(component.searchQueryChange).toBeDefined();
               expect(component.searchQueryChange.emit).toBeDefined();
          });

          it('should emit searchQueryChange when called', () => {
               spyOn(component.searchQueryChange, 'emit');
               component.searchQueryChange.emit('test query');
               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('test query');
          });

          it('should have destinationChange output', () => {
               expect(component.destinationChange).toBeDefined();
               expect(component.destinationChange.emit).toBeDefined();
          });

          it('should emit destinationChange when called', () => {
               spyOn(component.destinationChange, 'emit');
               const mockDestination = { id: 'rDest', display: 'Destination' };
               component.destinationChange.emit(mockDestination);
               expect(component.destinationChange.emit).toHaveBeenCalledWith(mockDestination);
          });

          it('should have optionsToggled output', () => {
               expect(component.optionsToggled).toBeDefined();
               expect(component.optionsToggled.emit).toBeDefined();
          });

          it('should emit optionsToggled when called', () => {
               spyOn(component.optionsToggled, 'emit');
               component.optionsToggled.emit(true);
               expect(component.optionsToggled.emit).toHaveBeenCalledWith(true);
          });
     });

     describe('onOptionsToggled', () => {
          it('should update the transaction options state and notify the parent', () => {
               spyOn(component.optionsToggled, 'emit');

               component.onOptionsToggled(true);

               expect(txUiService.toggleOptions).toHaveBeenCalledWith(true);
               expect(component.optionsToggled.emit).toHaveBeenCalledWith(true);
          });
     });

     describe('handleSearchQueryChange', () => {
          it('should emit searchQueryChange with the query', () => {
               spyOn(component.searchQueryChange, 'emit');
               const query = 'test search';

               component.handleSearchQueryChange(query);

               expect(component.searchQueryChange.emit).toHaveBeenCalledWith(query);
          });

          it('should handle empty string', () => {
               spyOn(component.searchQueryChange, 'emit');

               component.handleSearchQueryChange('');

               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('');
          });

          it('should handle long query strings', () => {
               spyOn(component.searchQueryChange, 'emit');
               const longQuery = 'a'.repeat(1000);

               component.handleSearchQueryChange(longQuery);

               expect(component.searchQueryChange.emit).toHaveBeenCalledWith(longQuery);
          });
     });

     describe('handleDestinationChange', () => {
          it('should emit destinationChange with the item', () => {
               spyOn(component.destinationChange, 'emit');
               const mockItem = { id: 'rDest123', display: 'Destination' };

               component.handleDestinationChange(mockItem);

               expect(component.destinationChange.emit).toHaveBeenCalledWith(mockItem);
          });

          it('should handle null item', () => {
               spyOn(component.destinationChange, 'emit');

               component.handleDestinationChange(null);

               expect(component.destinationChange.emit).toHaveBeenCalledWith(null);
          });

          it('should handle undefined item', () => {
               spyOn(component.destinationChange, 'emit');

               component.handleDestinationChange(undefined);

               expect(component.destinationChange.emit).toHaveBeenCalledWith(undefined);
          });
     });

     describe('Service injections', () => {
          it('should have connectionGuardService injected', () => {
               expect(component.connectionGuard).toBe(connectionGuardService);
          });

          it('should have credentialStore injected', () => {
               expect(component.credentialStore).toBe(credentialStore);
          });

          it('should have credentialUtilService injected', () => {
               expect(component.credentialUtilService).toBe(credentialUtilService);
          });

          it('should have txUiService injected', () => {
               expect(component.txUiService).toBe(txUiService);
          });
     });

     describe('validation and helper behavior', () => {
          it('should track subject validation and credential type input', () => {
               component.onSubjectValidationChange(true);
               component.onCredentialTypeInput({ target: { value: 'KYC' } } as unknown as Event);
               expect(credentialValidatorService.onCredentialTypeInput).toHaveBeenCalled();
          });

          it('should clear credential type through the util service', () => {
               component.clearCredentialType();
               expect(credentialUtilService.setCredentialType).toHaveBeenCalledWith('');
               expect(component.credentialTypeInteracted()).toBeFalse();
          });

          it('should toggle all helper panels independently', () => {
               component.toggleSubjectHelper();
               component.toggleCredentialTypeHelper();
               component.toggleOptionalFieldsHelper();
               expect(component.showSubjectHelper()).toBeTrue();
               expect(component.showCredentialTypeHelper()).toBeTrue();
               expect(component.showOptionalFieldsHelper()).toBeTrue();
          });

          it('should validate submitted options', () => {
               txUiService.wantsOptions.set(true);
               component.onOptionsValidationChange({ hasError: true, message: 'Invalid options', errors: ['URI is invalid'] });
               expect(component.hasUserInteracted()).toBeTrue();
               expect(component.validationErrorMessages()).toContain('URI is invalid');
          });

          it('should compute disabled and enabled option state', () => {
               xrplTxOptionsStore.isMemoEnabled.and.returnValue(true);
               expect(component.hasAnyOptionEnabled()).toBeTrue();
               component.onSubjectValidationChange(true);
               credentialStore.credentialType.set('KYC');
               expect(component.canCreateCredential()).toBeTrue();
          });

          it('should block create when subject or credential type is missing', () => {
               component.onSubjectValidationChange(false);
               credentialStore.credentialType.set('');
               expect(component.canCreateCredential()).toBeFalse();
          });

          it('should expose credential type styling and length validation', () => {
               credentialStore.credentialType.set('KYC');
               expect(component.shouldShowCredentialTypeError()).toBeFalse();
               expect(component.isCredentialTypeValidForStyling()).toBeTrue();
               expect(component.isCredentialTypeLengthValid()).toBeTrue();
          });

          it('should reset validation interaction signals when resetValidation changes', () => {
               component.hasUserInteracted.set(true);
               fixture.componentRef.setInput('resetValidation', 1);
               fixture.detectChanges();
               expect(component.hasUserInteracted()).toBeFalse();
          });
     });

     describe('Template bindings (indirect tests)', () => {
          it('should have view available for template', () => {
               expect(component.view()).toBeDefined();
               expect(component.view().actionButtonLabel).toBe('Create Credential');
          });

          it('should have destinationItems available for template', () => {
               expect(component.destinationItems()).toBeDefined();
               expect(component.destinationItems().length).toBe(2);
          });

          it('should have selectedDestinationItem available for template', () => {
               expect(component.selectedDestinationItem()).toBeDefined();
          });

          it('should have destinationSearchQuery available for template', () => {
               expect(component.destinationSearchQuery()).toBeDefined();
          });

          it('should have canSubmit available for template', () => {
               expect(component.canSubmit()).toBeDefined();
          });
     });

     describe('Edge cases', () => {
          it('should handle view input with missing properties', () => {
               const incompleteView = {};
               fixture.componentRef.setInput('view', incompleteView);
               fixture.detectChanges();

               expect(component.view()).toEqual(incompleteView);
          });

          it('should handle destinationItems as empty array', () => {
               fixture.componentRef.setInput('destinationItems', []);
               fixture.detectChanges();

               expect(component.destinationItems()).toEqual([]);
          });

          it('should handle selectedDestinationItem as null', () => {
               fixture.componentRef.setInput('selectedDestinationItem', null);
               fixture.detectChanges();

               expect(component.selectedDestinationItem()).toBeNull();
          });

          it('should handle rapid output emissions', () => {
               const searchSpy = spyOn(component.searchQueryChange, 'emit');
               const destSpy = spyOn(component.destinationChange, 'emit');

               for (let i = 0; i < 10; i++) {
                    component.handleSearchQueryChange(`query${i}`);
                    component.handleDestinationChange({ id: `dest${i}` });
               }

               expect(searchSpy).toHaveBeenCalledTimes(10);
               expect(destSpy).toHaveBeenCalledTimes(10);
          });
     });
});

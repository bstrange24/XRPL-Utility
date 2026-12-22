import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TrustlineClawbackComponent } from './trustline-clawback.component';
import { TrustlineViewModelService } from '../../../../services/trustlines/trustline-view-model/trustline-view-model.service';
import { SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { NgIcon } from '@ng-icons/core';
import * as xrpl from 'xrpl';

describe('TrustlineClawbackComponent', () => {
     let component: TrustlineClawbackComponent;
     let fixture: ComponentFixture<TrustlineClawbackComponent>;
     let viewModelSpy: {
          formTitle: jasmine.Spy;
          hintText: jasmine.Spy;
          activeTab: jasmine.Spy;
          destinationTag: jasmine.Spy;
     };

     const mockDestinationItems = [
          { id: 'rDest1', display: 'Destination 1', secondary: 'rDest1' },
          { id: 'rDest2', display: 'Destination 2', secondary: 'rDest2' },
     ];

     const mockSelectedItem = {
          id: 'rDest1',
          display: 'Destination 1',
     };

     const validAddress = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';

     beforeEach(async () => {
          viewModelSpy = {
               formTitle: jasmine.createSpy('formTitle').and.returnValue('Issue Currency'),
               hintText: jasmine.createSpy('hintText').and.returnValue('Issue a new currency token'),
               activeTab: jasmine.createSpy('activeTab').and.returnValue('issueCurrency'),
               destinationTag: jasmine.createSpy('destinationTag').and.returnValue('12345'),
          };

          await TestBed.configureTestingModule({
               imports: [TrustlineClawbackComponent],
               providers: [
                    provideNoopAnimations(),
                    {
                         provide: TrustlineViewModelService,
                         useValue: viewModelSpy,
                    },
               ],
               schemas: [NO_ERRORS_SCHEMA],
          })
               .overrideComponent(TrustlineClawbackComponent, {
                    remove: {
                         imports: [SelectSearchDropdownComponent, FieldHelperComponent, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(TrustlineClawbackComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('view', {});
          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('selectedDestinationItem', mockSelectedItem);
          fixture.componentRef.setInput('destinationSearchQuery', '');

          component.activeTab = 'issueCurrency';

          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ---------------------------------------------------------
     // Inputs
     // ---------------------------------------------------------

     describe('Inputs', () => {
          it('should accept the issueCurrency active tab', () => {
               component.activeTab = 'issueCurrency';

               expect(component.activeTab).toBe('issueCurrency');
          });

          it('should accept the clawbackTokens active tab', () => {
               component.activeTab = 'clawbackTokens';

               expect(component.activeTab).toBe('clawbackTokens');
          });

          it('should accept a destination tag', () => {
               component.destinationTag = '12345';

               expect(component.destinationTag).toBe('12345');
          });

          it('should accept a view input', () => {
               const viewData = { test: 'data' };

               fixture.componentRef.setInput('view', viewData);
               fixture.detectChanges();

               expect(component.view()).toEqual(viewData);
          });

          it('should accept destination items', () => {
               expect(component.destinationItems()).toEqual(mockDestinationItems);
          });

          it('should accept a selected destination item', () => {
               expect(component.selectedDestinationItem()).toEqual(mockSelectedItem);
          });

          it('should accept a destination search query', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'search term');
               fixture.detectChanges();

               expect(component.destinationSearchQuery()).toBe('search term');
          });

          it('should default canSubmit to false', () => {
               expect(component.canSubmit()).toBeFalse();
          });

          it('should accept canSubmit as true', () => {
               fixture.componentRef.setInput('canSubmit', true);
               fixture.detectChanges();

               expect(component.canSubmit()).toBeTrue();
          });

          it('should accept an empty destination items array', () => {
               fixture.componentRef.setInput('destinationItems', []);
               fixture.detectChanges();

               expect(component.destinationItems()).toEqual([]);
          });

          it('should accept an undefined selected destination item', () => {
               fixture.componentRef.setInput('selectedDestinationItem', undefined);
               fixture.detectChanges();

               expect(component.selectedDestinationItem()).toBeUndefined();
          });
     });

     // ---------------------------------------------------------
     // Outputs
     // ---------------------------------------------------------

     describe('Outputs', () => {
          it('should emit performAction', () => {
               spyOn(component.performAction, 'emit');

               component.performAction.emit();

               expect(component.performAction.emit).toHaveBeenCalled();
          });

          it('should emit clearFields', () => {
               spyOn(component.clearFields, 'emit');

               component.clearFields.emit();

               expect(component.clearFields.emit).toHaveBeenCalled();
          });

          it('should emit searchQueryChange with the supplied query', () => {
               spyOn(component.searchQueryChange, 'emit');

               component.searchQueryChange.emit('test query');

               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('test query');
          });

          it('should emit destinationChange with the supplied destination', () => {
               spyOn(component.destinationChange, 'emit');

               const destination = { id: 'rTest', display: 'Test' };

               component.destinationChange.emit(destination);

               expect(component.destinationChange.emit).toHaveBeenCalledWith(destination);
          });

          it('should emit destinationTagChange', () => {
               spyOn(component.destinationTagChange, 'emit');

               component.destinationTag = '67890';
               component.destinationTagChange.emit(component.destinationTag);

               expect(component.destinationTagChange.emit).toHaveBeenCalledWith('67890');
          });

          it('should emit validationErrorsChange when validation errors change', () => {
               const emittedErrors: string[][] = [];

               component.validationErrorsChange.subscribe(errors => {
                    emittedErrors.push(errors);
               });

               component.handleSearchQueryChange('invalid-address');
               fixture.detectChanges();

               expect(emittedErrors[emittedErrors.length - 1]).toEqual(['Destination address is invalid.']);
          });

          it('should emit an empty validation errors array for a valid destination', () => {
               const emittedErrors: string[][] = [];

               component.validationErrorsChange.subscribe(errors => {
                    emittedErrors.push(errors);
               });

               component.handleSearchQueryChange(validAddress);
               fixture.detectChanges();

               expect(emittedErrors[emittedErrors.length - 1]).toEqual([]);
          });
     });

     // ---------------------------------------------------------
     // handleSearchQueryChange
     // ---------------------------------------------------------

     describe('handleSearchQueryChange', () => {
          it('should emit the original search query', () => {
               spyOn(component.searchQueryChange, 'emit');

               component.handleSearchQueryChange('new search');

               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('new search');
          });

          it('should trim whitespace from the internal search value', () => {
               component.handleSearchQueryChange('  test address  ');

               expect(component.destinationSearchValue()).toBe('test address');
          });

          it('should mark the destination as interacted with when the query is not empty', () => {
               component.handleSearchQueryChange('test address');

               expect(component.destinationInteracted()).toBeTrue();
          });

          it('should mark the destination as not interacted with when the query is empty', () => {
               component.handleSearchQueryChange('');

               expect(component.destinationInteracted()).toBeFalse();
          });

          it('should mark the destination as not interacted with when the query contains only whitespace', () => {
               component.handleSearchQueryChange('   ');

               expect(component.destinationSearchValue()).toBe('');
               expect(component.destinationInteracted()).toBeFalse();
          });

          it('should preserve the original query when emitting', () => {
               spyOn(component.searchQueryChange, 'emit');

               component.handleSearchQueryChange('  test address  ');

               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('  test address  ');
          });

          it('should handle a null query', () => {
               spyOn(component.searchQueryChange, 'emit');

               component.handleSearchQueryChange(null as any);

               expect(component.destinationSearchValue()).toBe('');
               expect(component.destinationInteracted()).toBeFalse();
               expect((component.searchQueryChange.emit as jasmine.Spy).calls.mostRecent().args[0]).toBeNull();
          });
     });

     // ---------------------------------------------------------
     // handleDestinationChange
     // ---------------------------------------------------------

     describe('handleDestinationChange', () => {
          it('should emit the selected destination', () => {
               spyOn(component.destinationChange, 'emit');

               const item = {
                    id: 'rNewDest',
                    display: 'New Destination',
               };

               component.handleDestinationChange(item);

               expect(component.destinationChange.emit).toHaveBeenCalledWith(item);
          });

          it('should update destinationSearchValue from the selected item ID', () => {
               const item = { id: 'rNewDest', display: 'New Destination' };

               component.handleDestinationChange(item);

               expect(component.destinationSearchValue()).toBe('rNewDest');
          });

          it('should mark the destination as interacted with when an item is selected', () => {
               component.handleDestinationChange(mockSelectedItem);

               expect(component.destinationInteracted()).toBeTrue();
          });

          it('should clear the search value when null is selected', () => {
               component.handleSearchQueryChange('previous address');

               component.handleDestinationChange(null);

               expect(component.destinationSearchValue()).toBe('');
          });

          it('should mark the destination as not interacted with when null is selected', () => {
               component.handleSearchQueryChange('previous address');

               component.handleDestinationChange(null);

               expect(component.destinationInteracted()).toBeFalse();
          });

          it('should emit null when null is selected', () => {
               spyOn(component.destinationChange, 'emit');

               component.handleDestinationChange(null);

               expect(component.destinationChange.emit).toHaveBeenCalledWith(null);
          });

          it('should use an empty string when the selected item has no ID', () => {
               component.handleDestinationChange({ display: 'No ID' });

               expect(component.destinationSearchValue()).toBe('');
               expect(component.destinationInteracted()).toBeTrue();
          });
     });

     // ---------------------------------------------------------
     // Destination validation
     // ---------------------------------------------------------

     describe('onDestinationValidationChange', () => {
          it('should set destination validity to true', () => {
               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeTrue();
          });

          it('should set destination validity to false', () => {
               component.onDestinationValidationChange(false);

               expect(component.isDestinationValid()).toBeFalse();
          });
     });

     // ---------------------------------------------------------
     // validationErrorMessages
     // ---------------------------------------------------------

     describe('validationErrorMessages', () => {
          it('should return no errors initially', () => {
               expect(component.validationErrorMessages()).toEqual([]);
          });

          it('should return no errors when the destination has not been interacted with', () => {
               component.destinationSearchValue.set('invalid-address');
               component.destinationInteracted.set(false);

               expect(component.validationErrorMessages()).toEqual([]);
          });

          it('should return an error for an invalid destination address', () => {
               component.handleSearchQueryChange('invalid-address');

               expect(component.validationErrorMessages()).toEqual(['Destination address is invalid.']);
          });

          it('should return no errors for a valid XRPL address', () => {
               component.handleSearchQueryChange(validAddress);

               expect(xrpl.isValidAddress(validAddress)).toBeTrue();
               expect(component.validationErrorMessages()).toEqual([]);
          });

          it('should return no errors when the destination is empty', () => {
               component.handleSearchQueryChange('');

               expect(component.validationErrorMessages()).toEqual([]);
          });

          it('should use destinationSearchValue before destinationSearchQuery', () => {
               fixture.componentRef.setInput('destinationSearchQuery', validAddress);
               fixture.detectChanges();

               component.handleSearchQueryChange('invalid-address');

               expect(component.validationErrorMessages()).toEqual(['Destination address is invalid.']);
          });

          it('should fall back to destinationSearchQuery when destinationSearchValue is empty', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'invalid-address');
               fixture.detectChanges();

               component.destinationSearchValue.set('');
               component.destinationInteracted.set(true);

               expect(component.validationErrorMessages()).toEqual(['Destination address is invalid.']);
          });

          it('should trim the destination search query before validating it', () => {
               fixture.componentRef.setInput('destinationSearchQuery', `  ${validAddress}  `);
               fixture.detectChanges();

               component.destinationSearchValue.set('');
               component.destinationInteracted.set(true);

               expect(component.validationErrorMessages()).toEqual([]);
          });

          it('should clear validation errors when a valid destination replaces an invalid one', () => {
               component.handleSearchQueryChange('invalid-address');

               expect(component.validationErrorMessages().length).toBe(1);

               component.handleSearchQueryChange(validAddress);

               expect(component.validationErrorMessages()).toEqual([]);
          });
     });

     // ---------------------------------------------------------
     // Helper toggle
     // ---------------------------------------------------------

     describe('toggleDestinationHelper', () => {
          it('should show the destination helper when toggled on', () => {
               expect(component.showClawbackDestinationHelper()).toBeFalse();

               component.toggleDestinationHelper();

               expect(component.showClawbackDestinationHelper()).toBeTrue();
          });

          it('should hide the destination helper when toggled off', () => {
               component.toggleDestinationHelper();

               expect(component.showClawbackDestinationHelper()).toBeTrue();

               component.toggleDestinationHelper();

               expect(component.showClawbackDestinationHelper()).toBeFalse();
          });
     });

     // ---------------------------------------------------------
     // Template
     // ---------------------------------------------------------

     describe('Template', () => {
          it('should display the view model form title for issueCurrency', () => {
               component.activeTab = 'issueCurrency';
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Issue Currency');
          });

          it('should display the view model hint text for issueCurrency', () => {
               component.activeTab = 'issueCurrency';
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Issue a new currency token');
          });

          it('should display Token Holder for clawbackTokens', () => {
               component.activeTab = 'clawbackTokens';
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Token Holder');
          });

          it('should display the clawbackTokens hint text', () => {
               component.activeTab = 'clawbackTokens';
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('The unique address of the account holding the tokens.');
          });

          it('should call the view model formTitle method', () => {
               component.activeTab = 'issueCurrency';
               fixture.detectChanges();

               expect(viewModelSpy.formTitle).toHaveBeenCalled();
          });

          it('should call the view model hintText method', () => {
               component.activeTab = 'issueCurrency';
               fixture.detectChanges();

               expect(viewModelSpy.hintText).toHaveBeenCalled();
          });

          it('should toggle the destination helper from the template button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button');

               expect(component.showClawbackDestinationHelper()).toBeFalse();

               buttons[0].click();
               fixture.detectChanges();

               expect(component.showClawbackDestinationHelper()).toBeTrue();
          });
     });

     // ---------------------------------------------------------
     // Service injection
     // ---------------------------------------------------------

     describe('Service Injection', () => {
          it('should inject TrustlineViewModelService', () => {
               expect(component.viewModel).toBe(viewModelSpy as any);
          });

          it('should expose the clawback destination helper items', () => {
               expect(component.clawbackDestinationHelperItems).toBeTruthy();
               expect(Array.isArray(component.clawbackDestinationHelperItems)).toBeTrue();
          });
     });
});

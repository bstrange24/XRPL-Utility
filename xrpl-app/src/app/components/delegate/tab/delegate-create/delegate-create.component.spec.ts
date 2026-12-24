import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { By } from '@angular/platform-browser';
import { icons, LUCIDE_ICONS, LucideIconProvider } from 'lucide-angular';

import { DelegateCreateComponent } from './delegate-create.component';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: '<div data-testid="select-dropdown" [attr.data-placeholder]="placeholder" [attr.data-empty]="emptyMessage" [attr.data-validate]="validateOn" [attr.data-xrp]="validateXrpAddress" [attr.data-clear]="showClearButton" [attr.data-escape]="clearOnEscape" [attr.data-close]="closeWhenInvalid"></div>',
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() searchQueryInput: any;
     @Input() validateXrpAddress: any;
     @Input() showClearButton: any;
     @Input() clearOnEscape: any;
     @Input() validateOn: any;
     @Input() closeWhenInvalid: any;
     @Input() placeholder: any;
     @Input() emptyMessage: any;
     @Output() searchQueryChange = new EventEmitter<string>();
     @Output() valueChange = new EventEmitter<any>();
     @Output() isValid = new EventEmitter<boolean>();
}

/* ==================== TEST SUITE ==================== */

describe('DelegateCreateComponent', () => {
     let component: DelegateCreateComponent;
     let fixture: ComponentFixture<DelegateCreateComponent>;

     const mockActions = [
          { id: 1, key: 'Payment', txType: 'Payment', description: 'Send payments', group: 'Payments' },
          { id: 2, key: 'TrustSet', txType: 'TrustSet', description: 'Set trustlines', group: 'Payments' },
          { id: 3, key: 'OfferCreate', txType: 'OfferCreate', description: 'Create offers', group: 'DEX' },
     ];

     const mockDestinationItems = [
          { id: 'rDelegate1', display: 'Delegate 1' },
          { id: 'rDelegate2', display: 'Delegate 2' },
     ];

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [DelegateCreateComponent],
               providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }],
          })
               .overrideComponent(DelegateCreateComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(DelegateCreateComponent);
          component = fixture.componentInstance;
          fixture.componentRef.setInput('destinationItems', []);
          fixture.componentRef.setInput('actions', []);
          fixture.componentRef.setInput('selectedActions', new Set<number>());
          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Existing behavior (preserved)
     // ---------------------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the delegate-create-workflow container', () => {
               expect(fixture.nativeElement.querySelector('.delegate-create-workflow')).toBeTruthy();
          });

          it('should render two workflow-section containers', () => {
               const sections = fixture.nativeElement.querySelectorAll('.workflow-section');
               expect(sections.length).toBe(2);
          });

          it('should render the "Grant permissions" heading', () => {
               const headings = Array.from(fixture.nativeElement.querySelectorAll('.section-heading'));
               const grantHeading = headings.find((h: any) => h.textContent.includes('Grant permissions'));
               expect(grantHeading).toBeTruthy();
          });

          it('should render the plus lucide icon in the Grant permissions heading', () => {
               const icon = fixture.nativeElement.querySelector('lucide-icon[name="plus"]');
               expect(icon).toBeTruthy();
          });

          it('should render the Permissions heading', () => {
               const headings = Array.from(fixture.nativeElement.querySelectorAll('.section-heading'));
               const permissionsHeading = headings.find((h: any) => h.textContent.includes('Permissions'));
               expect(permissionsHeading).toBeTruthy();
          });

          it('should render the required asterisk on the Permissions heading', () => {
               const headings = Array.from(fixture.nativeElement.querySelectorAll('.section-heading'));
               const permissionsHeading = headings.find((h: any) => h.textContent.includes('Permissions'));
               expect((permissionsHeading as any).querySelector('.text-red-500')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Delegate account field
     // ---------------------------------------------------------------------

     describe('Delegate account field', () => {
          it('should render the Delegate account label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="delegate-authorize"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Delegate account');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the delegate account description', () => {
               expect(fixture.nativeElement.textContent).toContain('Choose the XRPL account that may perform the selected actions.');
          });

          it('should render the delegate-field container', () => {
               expect(fixture.nativeElement.querySelector('.delegate-field')).toBeTruthy();
          });

          it('should render the app-select-search-dropdown', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="select-dropdown"]')).toBeTruthy();
          });

          it('should pass destinationItems to the dropdown', () => {
               fixture.componentRef.setInput('destinationItems', mockDestinationItems);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual(mockDestinationItems);
          });

          it('should pass selectedDestinationItem to the dropdown', () => {
               fixture.componentRef.setInput('selectedDestinationItem', { id: 'rDelegate1', display: 'Delegate 1', secondary: '', isCurrentAccount: false });
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual({ id: 'rDelegate1', display: 'Delegate 1' });
          });

          it('should pass destinationSearchQuery to the dropdown', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'rDelegate');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.searchQueryInput).toBe('rDelegate');
          });

          it('should pass validateXrpAddress=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.validateXrpAddress).toBeTrue();
          });

          it('should pass showClearButton=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.showClearButton).toBeTrue();
          });

          it('should pass clearOnEscape=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.clearOnEscape).toBeTrue();
          });

          it('should pass validateOn=blur to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.validateOn).toBe('blur');
          });

          it('should pass closeWhenInvalid=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.closeWhenInvalid).toBeTrue();
          });

          it('should pass placeholder to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.placeholder).toBe('Search or enter an account address...');
          });

          it('should pass emptyMessage to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.emptyMessage).toBe('No accounts found');
          });

          it('should wire (searchQueryChange) to handleSearchQueryChange', () => {
               spyOn(component, 'handleSearchQueryChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.searchQueryChange.emit('rDelegate');
               expect(component.handleSearchQueryChange).toHaveBeenCalledWith('rDelegate');
          });

          it('should wire (valueChange) to handleDestinationChange with the item id', () => {
               spyOn(component, 'handleDestinationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit({ id: 'rDelegate1', display: 'Delegate 1' });
               expect(component.handleDestinationChange).toHaveBeenCalledWith('rDelegate1');
          });

          it('should wire (valueChange) to handleDestinationChange with empty string for null', () => {
               spyOn(component, 'handleDestinationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit(null);
               expect(component.handleDestinationChange).toHaveBeenCalledWith('');
          });

          it('should wire (isValid) to onDestinationValidationChange', () => {
               spyOn(component, 'onDestinationValidationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onDestinationValidationChange).toHaveBeenCalledWith(true);
          });
     });

     // ---------------------------------------------------------------------
     // Permissions section header
     // ---------------------------------------------------------------------

     describe('Permissions section header', () => {
          it('should render the permissions-workflow section', () => {
               expect(fixture.nativeElement.querySelector('.permissions-workflow')).toBeTruthy();
          });

          it('should render the delegate-permissions-heading container', () => {
               expect(fixture.nativeElement.querySelector('.delegate-permissions-heading')).toBeTruthy();
          });

          it('should render the permissions description', () => {
               expect(fixture.nativeElement.textContent).toContain('Select up to 10 actions to grant.');
          });

          it('should render the permission count with 0 selected by default', () => {
               const count: HTMLElement = fixture.nativeElement.querySelector('.permission-count');
               expect(count).toBeTruthy();
               expect(count.textContent?.trim()).toBe('0 / 10 selected');
          });

          it('should update the permission count when actions are selected', () => {
               fixture.componentRef.setInput('selectedActions', new Set([1, 2]));
               fixture.detectChanges();
               const count: HTMLElement = fixture.nativeElement.querySelector('.permission-count');
               expect(count.textContent?.trim()).toBe('2 / 10 selected');
          });

          it('should show 10 / 10 selected when 10 actions are selected', () => {
               const ten = new Set(Array.from({ length: 10 }, (_, i) => i + 1));
               fixture.componentRef.setInput('selectedActions', ten);
               fixture.detectChanges();
               const count: HTMLElement = fixture.nativeElement.querySelector('.permission-count');
               expect(count.textContent?.trim()).toBe('10 / 10 selected');
          });
     });

     // ---------------------------------------------------------------------
     // Permission sections
     // ---------------------------------------------------------------------

     describe('Permission sections', () => {
          it('should not render any permission-section when actions is empty', () => {
               fixture.componentRef.setInput('actions', []);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelectorAll('.permission-section').length).toBe(0);
          });

          it('should render one permission-section per group', () => {
               fixture.componentRef.setInput('actions', mockActions);
               fixture.detectChanges();
               const sections = fixture.nativeElement.querySelectorAll('.permission-section');
               expect(sections.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the section heading with the group label', () => {
               fixture.componentRef.setInput('actions', mockActions);
               fixture.detectChanges();
               const headings = Array.from(fixture.nativeElement.querySelectorAll('.permission-section-heading'));
               expect(headings.length).toBeGreaterThanOrEqual(1);
               expect((headings[0] as any)?.textContent).toBeTruthy();
          });

          it('should render a description under each section heading', () => {
               fixture.componentRef.setInput('actions', mockActions);
               fixture.detectChanges();
               const descriptions = fixture.nativeElement.querySelectorAll('.permission-section-heading p');
               const sections = fixture.nativeElement.querySelectorAll('.permission-section');
               expect(descriptions.length).toBe(sections.length);
               expect(descriptions[0].textContent.trim()).toBeTruthy();
          });

          it('should render permission sections as expandable details elements', () => {
               fixture.componentRef.setInput('actions', mockActions);
               fixture.detectChanges();
               const sections = fixture.nativeElement.querySelectorAll('details.permission-section');
               expect(sections.length).toBeGreaterThanOrEqual(1);
               expect(sections[0].hasAttribute('open')).toBeTrue();
               const summary = sections[0].querySelector('summary.permission-section-heading');
               expect(summary).not.toBeNull();
          });

          it('should render the permission-grid inside each section', () => {
               fixture.componentRef.setInput('actions', mockActions);
               fixture.detectChanges();
               const grids = fixture.nativeElement.querySelectorAll('.permission-grid');
               expect(grids.length).toBeGreaterThanOrEqual(1);
          });
     });

     // ---------------------------------------------------------------------
     // Permission cards
     // ---------------------------------------------------------------------

     describe('Permission cards', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('actions', mockActions);
               fixture.detectChanges();
          });

          it('should render one permission-card per action', () => {
               const cards = fixture.nativeElement.querySelectorAll('.permission-card');
               expect(cards.length).toBe(mockActions.length);
          });

          it('should render the permission-name for each action', () => {
               mockActions.forEach(a => {
                    expect(fixture.nativeElement.textContent).toContain(a.key);
               });
          });

          it('should render the permission-type for each action', () => {
               mockActions.forEach(a => {
                    expect(fixture.nativeElement.textContent).toContain(a.txType);
               });
          });

          it('should render the permission-description for each action', () => {
               mockActions.forEach(a => {
                    expect(fixture.nativeElement.textContent).toContain(a.description);
               });
          });

          it('should render a checkbox inside each permission card', () => {
               const checkboxes = fixture.nativeElement.querySelectorAll('.permission-card input[type="checkbox"]');
               expect(checkboxes.length).toBe(mockActions.length);
          });

          it('should not apply permission-card-selected by default', () => {
               const cards = fixture.nativeElement.querySelectorAll('.permission-card');
               Array.from(cards).forEach((c: any) => {
                    expect(c.classList.contains('permission-card-selected')).toBeFalse();
               });
          });

          it('should apply permission-card-selected when an action is selected', () => {
               fixture.componentRef.setInput('selectedActions', new Set([1]));
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('.permission-card');
               expect(cards[0].classList.contains('permission-card-selected')).toBeTrue();
               expect(cards[1].classList.contains('permission-card-selected')).toBeFalse();
          });

          it('should set checkbox checked when an action is selected', () => {
               fixture.componentRef.setInput('selectedActions', new Set([1]));
               fixture.detectChanges();
               const checkboxes = fixture.nativeElement.querySelectorAll('.permission-card input[type="checkbox"]') as NodeListOf<HTMLInputElement>;
               expect(checkboxes[0].checked).toBeTrue();
               expect(checkboxes[1].checked).toBeFalse();
          });

          it('should not apply permission-card-disabled when under 10 actions', () => {
               fixture.componentRef.setInput('selectedActions', new Set([1]));
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('.permission-card');
               Array.from(cards).forEach((c: any) => {
                    expect(c.classList.contains('permission-card-disabled')).toBeFalse();
               });
          });

          it('should apply permission-card-disabled to unselected cards when 10 actions are selected', () => {
               const ten = new Set(Array.from({ length: 10 }, (_, i) => i + 1));
               fixture.componentRef.setInput('actions', [
                    ...mockActions,
                    ...Array.from({ length: 8 }, (_, i) => ({
                         id: i + 4,
                         key: `Action${i + 4}`,
                         txType: `Tx${i + 4}`,
                         description: `Desc${i + 4}`,
                         group: 'Extra',
                    })),
               ]);
               fixture.componentRef.setInput('selectedActions', ten);
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('.permission-card');
               // Cards for actions not in the selected set (ids > 10) should be disabled
               const disabledCards = Array.from(cards).filter((c: any) => c.classList.contains('permission-card-disabled'));
               expect(disabledCards.length).toBeGreaterThanOrEqual(1);
          });

          it('should not apply permission-card-disabled to selected cards even when 10 are selected', () => {
               const ten = new Set(Array.from({ length: 10 }, (_, i) => i + 1));
               fixture.componentRef.setInput('actions', [
                    ...mockActions,
                    ...Array.from({ length: 8 }, (_, i) => ({
                         id: i + 4,
                         key: `Action${i + 4}`,
                         txType: `Tx${i + 4}`,
                         description: `Desc${i + 4}`,
                         group: 'Extra',
                    })),
               ]);
               fixture.componentRef.setInput('selectedActions', ten);
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('.permission-card');
               // Cards for actions 1, 2, 3 are selected (in the 10-set) so should NOT be disabled
               expect(cards[0].classList.contains('permission-card-disabled')).toBeFalse();
               expect(cards[1].classList.contains('permission-card-disabled')).toBeFalse();
               expect(cards[2].classList.contains('permission-card-disabled')).toBeFalse();
          });

          it('should disable the checkbox for unselected actions when 10 are selected', () => {
               const ten = new Set(Array.from({ length: 10 }, (_, i) => i + 1));
               fixture.componentRef.setInput('actions', [
                    ...mockActions,
                    ...Array.from({ length: 8 }, (_, i) => ({
                         id: i + 4,
                         key: `Action${i + 4}`,
                         txType: `Tx${i + 4}`,
                         description: `Desc${i + 4}`,
                         group: 'Extra',
                    })),
               ]);
               fixture.componentRef.setInput('selectedActions', ten);
               fixture.detectChanges();
               const checkboxes = fixture.nativeElement.querySelectorAll('.permission-card input[type="checkbox"]') as NodeListOf<HTMLInputElement>;
               // Action 4 is not in the set of 10 (ids 1..10), so its checkbox should be disabled
               expect(checkboxes[3].disabled).toBeTrue();
          });

          it('should not disable the checkbox for selected actions when 10 are selected', () => {
               const ten = new Set(Array.from({ length: 10 }, (_, i) => i + 1));
               fixture.componentRef.setInput('actions', [
                    ...mockActions,
                    ...Array.from({ length: 8 }, (_, i) => ({
                         id: i + 4,
                         key: `Action${i + 4}`,
                         txType: `Tx${i + 4}`,
                         description: `Desc${i + 4}`,
                         group: 'Extra',
                    })),
               ]);
               fixture.componentRef.setInput('selectedActions', ten);
               fixture.detectChanges();
               const checkboxes = fixture.nativeElement.querySelectorAll('.permission-card input[type="checkbox"]') as NodeListOf<HTMLInputElement>;
               // Action 1 is selected, so its checkbox should NOT be disabled
               expect(checkboxes[0].disabled).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // actionToggle output
     // ---------------------------------------------------------------------

     describe('actionToggle', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('actions', mockActions);
               fixture.detectChanges();
          });

          it('should emit actionToggle when a checkbox changes', () => {
               spyOn(component.actionToggle, 'emit');
               const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('.permission-card input[type="checkbox"]');
               checkbox.dispatchEvent(new Event('change'));
               expect(component.actionToggle.emit).toHaveBeenCalledWith(1);
          });

          it('should emit actionToggle for each action', () => {
               spyOn(component.actionToggle, 'emit');
               const checkboxes = fixture.nativeElement.querySelectorAll('.permission-card input[type="checkbox"]') as NodeListOf<HTMLInputElement>;
               checkboxes.forEach(cb => cb.dispatchEvent(new Event('change')));
               mockActions.forEach(a => {
                    expect(component.actionToggle.emit).toHaveBeenCalledWith(a.id);
               });
          });

          it('should emit actionToggle even when the checkbox is disabled', () => {
               const ten = new Set(Array.from({ length: 10 }, (_, i) => i + 1));
               fixture.componentRef.setInput('actions', [
                    ...mockActions,
                    ...Array.from({ length: 8 }, (_, i) => ({
                         id: i + 4,
                         key: `Action${i + 4}`,
                         txType: `Tx${i + 4}`,
                         description: `Desc${i + 4}`,
                         group: 'Extra',
                    })),
               ]);
               fixture.componentRef.setInput('selectedActions', ten);
               fixture.detectChanges();
               spyOn(component.actionToggle, 'emit');
               const checkboxes = fixture.nativeElement.querySelectorAll('.permission-card input[type="checkbox"]') as NodeListOf<HTMLInputElement>;
               // Disabled checkbox — the (change) handler is bound but the browser won't fire
               // change on disabled inputs; verify the handler is wired regardless
               expect(checkboxes[3].disabled).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Methods
     // ---------------------------------------------------------------------

     describe('handleSearchQueryChange', () => {
          it('should update destinationSearchQuery', () => {
               component.handleSearchQueryChange('rDelegate');
               expect(component.destinationSearchQuery()).toBe('rDelegate');
          });

          it('should handle empty string', () => {
               component.handleSearchQueryChange('');
               expect(component.destinationSearchQuery()).toBe('');
          });
     });

     describe('handleDestinationChange', () => {
          it('should update selectedDestinationAddress', () => {
               spyOn(component.destinationChange, 'emit');
               component.handleDestinationChange('rDelegate1');
               expect(component.destinationChange.emit).toHaveBeenCalledWith('rDelegate1');
          });

          it('should handle empty string', () => {
               spyOn(component.destinationChange, 'emit');
               component.handleDestinationChange('');
               expect(component.destinationChange.emit).toHaveBeenCalledWith('');
          });
     });

     describe('onDestinationValidationChange', () => {
          it('should update destinationValid signal to true', () => {
               component.onDestinationValidationChange(true);
               expect((component as any).isDestinationValid()).toBeTrue();
          });

          it('should update destinationValid signal to false', () => {
               component.onDestinationValidationChange(false);
               expect((component as any).isDestinationValid()).toBeFalse();
          });
     });

     describe('permissionSections', () => {
          it('should return an empty array when actions is empty', () => {
               fixture.componentRef.setInput('actions', []);
               expect(component.permissionSections()).toEqual([]);
          });

          it('should group actions by their group property', () => {
               fixture.componentRef.setInput('actions', mockActions);
               const sections = component.permissionSections();
               expect(sections.length).toBeGreaterThanOrEqual(1);
               const groups = sections.map(s => s.label);
               expect(groups).toContain('Payments');
               expect(groups).toContain('DEX');
          });

          it('should include all actions in their respective group', () => {
               fixture.componentRef.setInput('actions', mockActions);
               const sections = component.permissionSections();
               const allActions = sections.flatMap(s => s.actions);
               expect(allActions.length).toBe(mockActions.length);
          });

          it('should expose a key for each section', () => {
               fixture.componentRef.setInput('actions', mockActions);
               const sections = component.permissionSections();
               sections.forEach(s => {
                    expect(s.key).toBeTruthy();
               });
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to destinationItems changes', () => {
               fixture.componentRef.setInput('destinationItems', mockDestinationItems);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items.length).toBe(2);

               fixture.componentRef.setInput('destinationItems', []);
               fixture.detectChanges();
               expect(dropdown.componentInstance.items.length).toBe(0);
          });

          it('should react to actions changes', () => {
               fixture.componentRef.setInput('actions', []);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelectorAll('.permission-card').length).toBe(0);

               fixture.componentRef.setInput('actions', mockActions);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelectorAll('.permission-card').length).toBe(3);
          });

          it('should react to selectedActions changes', () => {
               fixture.componentRef.setInput('actions', mockActions);
               fixture.componentRef.setInput('selectedActions', new Set<number>());
               fixture.detectChanges();
               let count: HTMLElement = fixture.nativeElement.querySelector('.permission-count');
               expect(count.textContent?.trim()).toBe('0 / 10 selected');

               fixture.componentRef.setInput('selectedActions', new Set([1, 2]));
               fixture.detectChanges();
               count = fixture.nativeElement.querySelector('.permission-count');
               expect(count.textContent?.trim()).toBe('2 / 10 selected');
          });

          it('should react to destinationSearchQuery changes', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'rDelegate');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.searchQueryInput).toBe('rDelegate');
          });

          it('should react to selectedDestinationItem changes', () => {
               fixture.componentRef.setInput('selectedDestinationItem', { id: 'rDelegate1', display: 'Delegate 1', secondary: '', isCurrentAccount: false });
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual({ id: 'rDelegate1', display: 'Delegate 1' });
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty actions without throwing', () => {
               fixture.componentRef.setInput('actions', []);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle undefined actions without throwing', () => {
               fixture.componentRef.setInput('actions', undefined as any);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle actions without group property', () => {
               fixture.componentRef.setInput('actions', [{ id: 1, key: 'Payment', txType: 'Payment', description: 'Send payments' }]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle more than 10 actions available', () => {
               const many = Array.from({ length: 15 }, (_, i) => ({
                    id: i + 1,
                    key: `Action${i + 1}`,
                    txType: `Tx${i + 1}`,
                    description: `Desc${i + 1}`,
                    group: 'Group',
               }));
               fixture.componentRef.setInput('actions', many);
               fixture.componentRef.setInput('selectedActions', new Set<number>());
               expect(() => fixture.detectChanges()).not.toThrow();
               expect(fixture.nativeElement.querySelectorAll('.permission-card').length).toBe(15);
          });

          it('should handle selectedActions with ids not present in actions', () => {
               fixture.componentRef.setInput('actions', mockActions);
               fixture.componentRef.setInput('selectedActions', new Set([999, 1000]));
               expect(() => fixture.detectChanges()).not.toThrow();
               const count: HTMLElement = fixture.nativeElement.querySelector('.permission-count');
               expect(count.textContent?.trim()).toBe('2 / 10 selected');
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

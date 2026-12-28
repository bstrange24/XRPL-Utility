import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Minus, Check, LUCIDE_ICONS, LucideIconProvider } from 'lucide-angular';

import { DelegateClearComponent } from './delegate-clear.component';

describe('DelegateClearComponent', () => {
     let component: DelegateClearComponent;
     let fixture: ComponentFixture<DelegateClearComponent>;

     const mockDelegation = {
          index: 'delegation-1',
          Authorize: 'rDelegateAddress1',
          Permissions: [{ Permission: { PermissionValue: 'Payment' } }, { Permission: { PermissionValue: 'TrustSet' } }],
     };

     const mockDelegationSinglePermission = {
          index: 'delegation-2',
          Authorize: 'rDelegateAddress2',
          Permissions: [{ Permission: { PermissionValue: 'OfferCreate' } }],
     };

     const mockDelegationZeroPermissions = {
          index: 'delegation-3',
          Authorize: 'rDelegateAddress3',
          Permissions: [],
     };

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [DelegateClearComponent],
               providers: [
                    {
                         provide: LUCIDE_ICONS,
                         useValue: new LucideIconProvider({ Minus, Check }),
                         multi: true,
                    },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(DelegateClearComponent);
          component = fixture.componentInstance;
          fixture.componentRef.setInput('delegations', []);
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
          it('should render the delegate-clear-workflow container', () => {
               expect(fixture.nativeElement.querySelector('.delegate-clear-workflow')).toBeTruthy();
          });

          it('should render the section heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.section-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('Delegations granted by this wallet');
          });

          it('should render the minus lucide icon in the heading', () => {
               const icon = fixture.nativeElement.querySelector('.section-heading lucide-icon[name="minus"]');
               expect(icon).toBeTruthy();
          });

          it('should render the description paragraph', () => {
               expect(fixture.nativeElement.textContent).toContain('These are permissions granted by the selected wallet.');
          });

          it('should render the description about selecting a delegate account', () => {
               expect(fixture.nativeElement.textContent).toContain('Select a delegate account, then tick permissions to remove.');
          });
     });

     // ---------------------------------------------------------------------
     // Empty state
     // ---------------------------------------------------------------------

     describe('Empty state', () => {
          it('should render the empty-delegations block when delegations is empty', () => {
               fixture.componentRef.setInput('delegations', []);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.empty-delegations')).toBeTruthy();
          });

          it('should render the empty-delegations status role', () => {
               fixture.componentRef.setInput('delegations', []);
               fixture.detectChanges();
               const empty: HTMLElement = fixture.nativeElement.querySelector('.empty-delegations');
               expect(empty.getAttribute('role')).toBe('status');
          });

          it('should render "No permissions granted" in the empty state', () => {
               fixture.componentRef.setInput('delegations', []);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('No permissions granted');
          });

          it('should render "This wallet has not granted permissions to any delegate." in the empty state', () => {
               fixture.componentRef.setInput('delegations', []);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('This wallet has not granted permissions to any delegate.');
          });

          it('should not render the delegation-list when delegations is empty', () => {
               fixture.componentRef.setInput('delegations', []);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.delegation-list')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Delegation list rendering
     // ---------------------------------------------------------------------

     describe('Delegation list rendering', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('delegations', [mockDelegation]);
               fixture.detectChanges();
          });

          it('should render the delegation-list when delegations exist', () => {
               expect(fixture.nativeElement.querySelector('.delegation-list')).toBeTruthy();
          });

          it('should not render the empty-delegations block when delegations exist', () => {
               expect(fixture.nativeElement.querySelector('.empty-delegations')).toBeNull();
          });

          it('should render one delegation-card per delegation', () => {
               const cards = fixture.nativeElement.querySelectorAll('.delegation-card');
               expect(cards.length).toBe(1);
          });

          it('should render multiple delegation-cards', () => {
               fixture.componentRef.setInput('delegations', [mockDelegation, mockDelegationSinglePermission]);
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('.delegation-card');
               expect(cards.length).toBe(2);
          });

          it('should render the delegation address', () => {
               expect(fixture.nativeElement.textContent).toContain('rDelegateAddress1');
          });

          it('should render the "Delegate account" label', () => {
               expect(fixture.nativeElement.textContent).toContain('Delegate account');
          });

          it('should render the granted permissions count', () => {
               expect(fixture.nativeElement.textContent).toContain('2 granted permissions');
          });

          it('should render "1 granted permission" (singular) when there is one permission', () => {
               fixture.componentRef.setInput('delegations', [mockDelegationSinglePermission]);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('1 granted permission');
               expect(fixture.nativeElement.textContent).not.toContain('1 granted permissions');
          });

          it('should render "0 granted permissions" when there are no permissions', () => {
               fixture.componentRef.setInput('delegations', [mockDelegationZeroPermissions]);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('0 granted permissions');
          });

          it('should render a radio input for each delegation', () => {
               const radios = fixture.nativeElement.querySelectorAll('input[type="radio"]');
               expect(radios.length).toBe(1);
          });

          it('should set the radio name to delegate-to-clear', () => {
               const radio: HTMLInputElement = fixture.nativeElement.querySelector('input[type="radio"]');
               expect(radio.name).toBe('delegate-to-clear');
          });

          it('should set the radio value to the delegation Authorize address', () => {
               const radio: HTMLInputElement = fixture.nativeElement.querySelector('input[type="radio"]');
               expect(radio.value).toBe('rDelegateAddress1');
          });

          it('should set the radio tabindex to -1', () => {
               const radio: HTMLInputElement = fixture.nativeElement.querySelector('input[type="radio"]');
               expect(radio.getAttribute('tabindex')).toBe('-1');
          });

          it('should set the card role to radio', () => {
               const card: HTMLElement = fixture.nativeElement.querySelector('.delegation-card');
               expect(card.getAttribute('role')).toBe('radio');
          });

          it('should set the card tabindex to 0', () => {
               const card: HTMLElement = fixture.nativeElement.querySelector('.delegation-card');
               expect(card.getAttribute('tabindex')).toBe('0');
          });
     });

     // ---------------------------------------------------------------------
     // Selection state
     // ---------------------------------------------------------------------

     describe('Selection state', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('delegations', [mockDelegation]);
               fixture.detectChanges();
          });

          it('should not apply delegation-card-selected class by default', () => {
               const card: HTMLElement = fixture.nativeElement.querySelector('.delegation-card');
               expect(card.classList.contains('delegation-card-selected')).toBeFalse();
          });

          it('should set aria-checked to false by default', () => {
               const card: HTMLElement = fixture.nativeElement.querySelector('.delegation-card');
               expect(card.getAttribute('aria-checked')).toBe('false');
          });

          it('should set radio checked to false by default', () => {
               const radio: HTMLInputElement = fixture.nativeElement.querySelector('input[type="radio"]');
               expect(radio.checked).toBeFalse();
          });

          it('should apply delegation-card-selected class when selected', () => {
               fixture.componentRef.setInput('selectedDestination', 'rDelegateAddress1');
               fixture.detectChanges();
               fixture.detectChanges();
               const card: HTMLElement = fixture.nativeElement.querySelector('.delegation-card');
               expect(card.classList.contains('delegation-card-selected')).toBeTrue();
          });

          it('should set aria-checked to true when selected', () => {
               fixture.componentRef.setInput('selectedDestination', 'rDelegateAddress1');
               fixture.detectChanges();
               fixture.detectChanges();
               const card: HTMLElement = fixture.nativeElement.querySelector('.delegation-card');
               expect(card.getAttribute('aria-checked')).toBe('true');
          });

          it('should set radio checked to true when selected', () => {
               fixture.componentRef.setInput('selectedDestination', 'rDelegateAddress1');
               fixture.detectChanges();
               fixture.detectChanges();
               const radio: HTMLInputElement = fixture.nativeElement.querySelector('input[type="radio"]');
               expect(radio.checked).toBeTrue();
          });

          it('should not select a delegation with a different address', () => {
               fixture.componentRef.setInput('selectedDestination', 'rOtherAddress');
               fixture.detectChanges();
               fixture.detectChanges();
               const card: HTMLElement = fixture.nativeElement.querySelector('.delegation-card');
               expect(card.classList.contains('delegation-card-selected')).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // toggleDelegation
     // ---------------------------------------------------------------------

     describe('toggleDelegation', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('delegations', [mockDelegation]);
               fixture.detectChanges();
          });

          it('should emit delegationSelected with the delegation address when clicked', () => {
               spyOn(component.destinationChange, 'emit');
               component.toggleDelegation(mockDelegation as any);
               expect(component.destinationChange.emit).toHaveBeenCalledWith('rDelegateAddress1');
          });

          it('should emit delegationSelected when the card is clicked', () => {
               spyOn(component.destinationChange, 'emit');
               const card: HTMLElement = fixture.nativeElement.querySelector('.delegation-card');
               card.click();
               expect(component.destinationChange.emit).toHaveBeenCalledWith('rDelegateAddress1');
          });

          it('should emit delegationSelected on Enter keydown', () => {
               spyOn(component.destinationChange, 'emit');
               const card: HTMLElement = fixture.nativeElement.querySelector('.delegation-card');
               card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
               expect(component.destinationChange.emit).toHaveBeenCalledWith('rDelegateAddress1');
          });

          it('should emit delegationSelected on Space keydown', () => {
               spyOn(component.destinationChange, 'emit');
               const card: HTMLElement = fixture.nativeElement.querySelector('.delegation-card');
               card.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
               expect(component.destinationChange.emit).toHaveBeenCalledWith('rDelegateAddress1');
          });
     });

     // ---------------------------------------------------------------------
     // Permission chips
     // ---------------------------------------------------------------------

     describe('Permission chips', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('delegations', [mockDelegation]);
               fixture.detectChanges();
          });

          it('should render a permission chip for each permission', () => {
               const chips = fixture.nativeElement.querySelectorAll('.permission-chip');
               expect(chips.length).toBe(2);
          });

          it('should render the permission value text', () => {
               expect(fixture.nativeElement.textContent).toContain('Payment');
               expect(fixture.nativeElement.textContent).toContain('TrustSet');
          });

          it('should render a plain span chip when the delegation is not selected', () => {
               const chips = fixture.nativeElement.querySelectorAll('span.permission-chip');
               expect(chips.length).toBe(2);
          });

          it('should not render a label chip when the delegation is not selected', () => {
               const labels = fixture.nativeElement.querySelectorAll('label.permission-chip');
               expect(labels.length).toBe(0);
          });

          it('should render a label chip when the delegation is selected', () => {
               fixture.componentRef.setInput('selectedDestination', 'rDelegateAddress1');
               fixture.detectChanges();
               fixture.detectChanges();
               const labels = fixture.nativeElement.querySelectorAll('label.permission-chip');
               expect(labels.length).toBe(2);
          });

          it('should not render a plain span chip when the delegation is selected', () => {
               fixture.componentRef.setInput('selectedDestination', 'rDelegateAddress1');
               fixture.detectChanges();
               fixture.detectChanges();
               const spans = fixture.nativeElement.querySelectorAll('span.permission-chip');
               expect(spans.length).toBe(0);
          });

          it('should render a checkbox inside each label chip when the delegation is selected', () => {
               fixture.componentRef.setInput('selectedDestination', 'rDelegateAddress1');
               fixture.detectChanges();
               fixture.detectChanges();
               const checkboxes = fixture.nativeElement.querySelectorAll('label.permission-chip input[type="checkbox"]');
               expect(checkboxes.length).toBe(2);
          });

          it('should hide the checkbox input', () => {
               fixture.componentRef.setInput('selectedDestination', 'rDelegateAddress1');
               fixture.detectChanges();
               fixture.detectChanges();
               const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('label.permission-chip input[type="checkbox"]');
               expect(checkbox.classList.contains('hidden')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Permission selection state
     // ---------------------------------------------------------------------

     describe('Permission selection state', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('delegations', [mockDelegation]);
               fixture.componentRef.setInput('selectedDestination', 'rDelegateAddress1');
               fixture.detectChanges();
               fixture.detectChanges();
          });

          it('should not select permissions by default', () => {
               const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('label.permission-chip input[type="checkbox"]');
               expect(checkbox.checked).toBeFalse();
          });

          it('should apply border-gray-300 to unselected permission chips', () => {
               const boxes = fixture.nativeElement.querySelectorAll('label.permission-chip span.rounded-md');
               Array.from(boxes).forEach((box: any) => {
                    expect(box.classList.contains('border-gray-300')).toBeTrue();
                    expect(box.classList.contains('border-red-500')).toBeFalse();
               });
          });

          it('should not render the check icon for unselected permissions', () => {
               const icons = fixture.nativeElement.querySelectorAll('lucide-icon[name="check"]');
               expect(icons.length).toBe(0);
          });

          it('should apply border-red-500 and bg-red-500 when a permission is selected', () => {
               spyOn(component, 'isPermissionSelected').and.returnValue(true);
               fixture.detectChanges();
               const boxes = fixture.nativeElement.querySelectorAll('label.permission-chip span.rounded-md');
               Array.from(boxes).forEach((box: any) => {
                    expect(box.classList.contains('border-red-500')).toBeTrue();
                    expect(box.classList.contains('bg-red-500')).toBeTrue();
               });
          });

          it('should render the check icon when a permission is selected', () => {
               spyOn(component, 'isPermissionSelected').and.returnValue(true);
               fixture.detectChanges();
               const icons = fixture.nativeElement.querySelectorAll('lucide-icon[name="check"]');
               expect(icons.length).toBe(2);
          });

          it('should set checkbox checked to true when a permission is selected', () => {
               spyOn(component, 'isPermissionSelected').and.returnValue(true);
               fixture.detectChanges();
               const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('label.permission-chip input[type="checkbox"]');
               expect(checkbox.checked).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // actionToggle output
     // ---------------------------------------------------------------------

     describe('actionToggle', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('delegations', [mockDelegation]);
               fixture.componentRef.setInput('selectedDestination', 'rDelegateAddress1');
               fixture.detectChanges();
               fixture.detectChanges();
          });

          it('should emit actionToggle when a checkbox changes', () => {
               spyOn(component.actionToggle, 'emit');
               spyOn(component, 'actionIdFor').and.returnValue(1);
               const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('label.permission-chip input[type="checkbox"]');
               checkbox.dispatchEvent(new Event('change'));
               expect(component.actionToggle.emit).toHaveBeenCalledWith(1);
          });

          it('should not emit actionToggle when actionIdFor returns null', () => {
               spyOn(component.actionToggle, 'emit');
               spyOn(component, 'actionIdFor').and.returnValue(null);
               const labels = fixture.nativeElement.querySelectorAll('label.permission-chip');
               // When actionIdFor returns null, the label branch is not rendered; no checkboxes exist
               expect(fixture.nativeElement.querySelectorAll('label.permission-chip').length).toBe(0);
               expect(component.actionToggle.emit).not.toHaveBeenCalled();
          });

          it('should stop propagation on permission chip label click', () => {
               const label: HTMLElement = fixture.nativeElement.querySelector('label.permission-chip');
               const event = new MouseEvent('click', { bubbles: true });
               spyOn(event, 'stopPropagation');
               label.dispatchEvent(event);
               expect(event.stopPropagation).toHaveBeenCalled();
          });
     });

     // ---------------------------------------------------------------------
     // isDelegationSelected
     // ---------------------------------------------------------------------

     describe('isDelegationSelected', () => {
          it('should return true when selectedDestination matches the delegation address', () => {
               fixture.componentRef.setInput('selectedDestination', 'rDelegateAddress1');
               fixture.detectChanges();
               expect(component.isDelegationSelected(mockDelegation as any)).toBeTrue();
          });

          it('should return false when selectedDestination does not match', () => {
               fixture.componentRef.setInput('selectedDestination', 'rOther');
               fixture.detectChanges();
               expect(component.isDelegationSelected(mockDelegation as any)).toBeFalse();
          });

          it('should return false when selectedDestination is empty', () => {
               fixture.componentRef.setInput('selectedDestination', '');
               fixture.detectChanges();
               expect(component.isDelegationSelected(mockDelegation as any)).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // isPermissionSelected
     // ---------------------------------------------------------------------

     describe('isPermissionSelected', () => {
          it('should return true when the permission value is selected', () => {
               fixture.componentRef.setInput('actions', [{ id: 1, key: 'Payment', txType: 'Payment', description: '' }]);
               fixture.componentRef.setInput('selectedActions', new Set([1]));
               fixture.detectChanges();
               expect(component.isPermissionSelected('Payment')).toBeTrue();
          });

          it('should return false when the permission value is not selected', () => {
               fixture.componentRef.setInput('actions', [{ id: 2, key: 'TrustSet', txType: 'TrustSet', description: '' }]);
               fixture.componentRef.setInput('selectedActions', new Set([2]));
               fixture.detectChanges();
               expect(component.isPermissionSelected('Payment')).toBeFalse();
          });

          it('should return false when selectedActions is empty', () => {
               fixture.componentRef.setInput('selectedActions', new Set<number>());
               fixture.detectChanges();
               expect(component.isPermissionSelected('Payment')).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // actionIdFor
     // ---------------------------------------------------------------------

     describe('actionIdFor', () => {
          it('should return an action id for a known permission', () => {
               const result = component.actionIdFor('Payment');
               expect(result).toBeDefined();
          });

          it('should return null for an unknown permission', () => {
               const result = component.actionIdFor('UnknownPermission');
               expect(result).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should re-render when delegations input changes', () => {
               fixture.componentRef.setInput('delegations', []);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.empty-delegations')).toBeTruthy();

               fixture.componentRef.setInput('delegations', [mockDelegation]);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.delegation-list')).toBeTruthy();
          });

          it('should re-render when selectedDestination changes', () => {
               fixture.componentRef.setInput('delegations', [mockDelegation]);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label.permission-chip')).toBeNull();

               fixture.componentRef.setInput('selectedDestination', 'rDelegateAddress1');
               fixture.detectChanges();
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label.permission-chip')).toBeTruthy();
          });

          it('should re-render when selectedActions changes', () => {
               fixture.componentRef.setInput('delegations', [mockDelegation]);
               fixture.componentRef.setInput('selectedDestination', 'rDelegateAddress1');
               fixture.detectChanges();
               fixture.detectChanges();

               fixture.componentRef.setInput('actions', [{ id: 1, key: 'Payment', txType: 'Payment', description: '' }]);
               fixture.componentRef.setInput('selectedActions', new Set([1]));
               fixture.detectChanges();
               fixture.detectChanges();
               // Permission selection affects the check icon rendering
               expect(fixture.nativeElement.querySelector('label.permission-chip')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle a delegation with zero permissions', () => {
               fixture.componentRef.setInput('delegations', [mockDelegationZeroPermissions]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle multiple delegations with the same address', () => {
               fixture.componentRef.setInput('delegations', [mockDelegation, { ...mockDelegation, index: 'delegation-dup' }]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle a delegation with a single permission', () => {
               fixture.componentRef.setInput('delegations', [mockDelegationSinglePermission]);
               expect(() => fixture.detectChanges()).not.toThrow();
               expect(fixture.nativeElement.textContent).toContain('1 granted permission');
          });

          it('should handle undefined delegations without throwing', () => {
               fixture.componentRef.setInput('delegations', undefined as any);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

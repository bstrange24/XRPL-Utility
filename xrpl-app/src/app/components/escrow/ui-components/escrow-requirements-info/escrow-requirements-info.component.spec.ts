import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideIcons } from '@ng-icons/core';
import {
     heroInformationCircle,
     heroDocumentText,
     heroExclamationTriangle,
} from '@ng-icons/heroicons/outline';
import { LUCIDE_ICONS, LucideIconProvider, icons, LucideAngularComponent } from 'lucide-angular';

import { EscrowRequirementsInfoComponent } from './escrow-requirements-info.component';

describe('EscrowRequirementsInfoComponent', () => {
     let component: EscrowRequirementsInfoComponent;
     let fixture: ComponentFixture<EscrowRequirementsInfoComponent>;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [EscrowRequirementsInfoComponent],
               providers: [
                    provideNoopAnimations(),
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroInformationCircle,
                         heroDocumentText,
                         heroExclamationTriangle,
                    }),
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(EscrowRequirementsInfoComponent);
          component = fixture.componentInstance;
          fixture.componentRef.setInput('page', true);
          fixture.detectChanges();
     });

     function getToggleButton(): HTMLButtonElement {
          return fixture.nativeElement.querySelector('button.requirement-main');
     }

     function getChevronIcon(): LucideAngularComponent {
          return fixture.debugElement.query(By.directive(LucideAngularComponent)).componentInstance;
     }

     function setPage(value: boolean) {
          fixture.componentRef.setInput('page', value);
          fixture.detectChanges();
     }

     // ---------------------------------------------------------------------
     // Existing behavior (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should accept page = true', () => {
               fixture.componentRef.setInput('page', true);
               fixture.detectChanges();
               expect(component.page()).toBeTrue();
          });

          it('should accept page = false', () => {
               fixture.componentRef.setInput('page', false);
               fixture.detectChanges();
               expect(component.page()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the outer space-y-6 p-3 container', () => {
               expect(fixture.nativeElement.querySelector('.space-y-6.p-3')).toBeTruthy();
          });

          it('should render the toggle button with requirement-main class', () => {
               expect(fixture.nativeElement.querySelector('button.requirement-main')).toBeTruthy();
          });

          it('should render the heroInformationCircle icon in the header', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroInformationCircle"]')).toBeTruthy();
          });

          it('should render the lucide chevron icon', () => {
               expect(fixture.debugElement.query(By.css('lucide-icon'))).not.toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Header title — page true vs false
     // ---------------------------------------------------------------------

     describe('Header title', () => {
          it('should show "Condition Info" when page is true', () => {
               setPage(true);
               expect(fixture.nativeElement.textContent).toContain('Condition Info');
               expect(fixture.nativeElement.textContent).not.toContain('Time-Based Info');
          });

          it('should show "Time-Based Info" when page is false', () => {
               setPage(false);
               expect(fixture.nativeElement.textContent).toContain('Time-Based Info');
               expect(fixture.nativeElement.textContent).not.toContain('Condition Info');
          });
     });

     // ---------------------------------------------------------------------
     // isExpanded signal
     // ---------------------------------------------------------------------

     describe('isExpanded signal', () => {
          it('should default to true', () => {
               expect(component.isExpanded()).toBeTrue();
          });

          it('should be settable directly', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(component.isExpanded()).toBeFalse();
          });

          it('should hide expanded content when isExpanded is false', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.space-y-6.overflow-hidden')).toBeNull();
          });

          it('should show expanded content when isExpanded is true', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.space-y-6.overflow-hidden')).not.toBeNull();
          });

          it('should toggle via the header button', () => {
               expect(component.isExpanded()).toBeTrue();
               getToggleButton().click();
               fixture.detectChanges();
               expect(component.isExpanded()).toBeFalse();
          });

          it('should toggle back to expanded via the header button', () => {
               getToggleButton().click();
               fixture.detectChanges();
               expect(component.isExpanded()).toBeFalse();
               getToggleButton().click();
               fixture.detectChanges();
               expect(component.isExpanded()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Chevron icon binding
     // ---------------------------------------------------------------------

     describe('Chevron icon binding', () => {
          it('should show chevron-up when expanded', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               expect(getChevronIcon().name).toBe('chevron-up');
          });

          it('should show chevron-down when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(getChevronIcon().name).toBe('chevron-down');
          });

          it('should update the chevron icon when the header button is clicked', () => {
               fixture.detectChanges();
               expect(getChevronIcon().name).toBe('chevron-up');

               getToggleButton().click();
               fixture.detectChanges();
               expect(getChevronIcon().name).toBe('chevron-down');

               getToggleButton().click();
               fixture.detectChanges();
               expect(getChevronIcon().name).toBe('chevron-up');
          });
     });

     // ---------------------------------------------------------------------
     // isDark styling bindings
     // ---------------------------------------------------------------------

     describe('isDark styling bindings', () => {
          it('should apply dark background to the toggle button when isDark is true', () => {
               component.isDark.set(true);
               fixture.detectChanges();
               expect(getToggleButton().style.background).toContain('rgb(17, 24, 39)');
          });

          it('should apply dark border color to the toggle button when isDark is true', () => {
               component.isDark.set(true);
               fixture.detectChanges();
               expect(getToggleButton().style.borderColor).toContain('rgb(51, 65, 85)');
          });

          it('should not apply dark background when isDark is false', () => {
               component.isDark.set(false);
               fixture.detectChanges();
               expect(getToggleButton().style.background).toBe('');
          });

          it('should not apply dark border color when isDark is false', () => {
               component.isDark.set(false);
               fixture.detectChanges();
               expect(getToggleButton().style.borderColor).toBe('');
          });

          it('should apply dark styles to inner cards when isDark is true', () => {
               component.isDark.set(true);
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('.rounded-2xl');
               expect(cards.length).toBeGreaterThan(0);
               const darkCards = Array.from(cards).filter((c: any) =>
                    (c as HTMLElement).style.background.includes('rgb(17, 24, 39)')
               );
               expect(darkCards.length).toBeGreaterThan(0);
          });

          it('should react to isDark changes', () => {
               component.isDark.set(true);
               fixture.detectChanges();
               expect(getToggleButton().style.background).toContain('rgb(17, 24, 39)');

               component.isDark.set(false);
               fixture.detectChanges();
               expect(getToggleButton().style.background).toBe('');
          });
     });

     // ---------------------------------------------------------------------
     // Main description card — Conditional mode (page = true)
     // ---------------------------------------------------------------------

     describe('Main description card — Conditional mode', () => {
          beforeEach(() => {
               setPage(true);
          });

          it('should render the "Conditional Escrow" heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Conditional Escrow');
          });

          it('should render the Conditional Escrow description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Conditional Escrows lock XRP (or an issued token) until a cryptographic fulfillment is provided.'
               );
          });

          it('should not render the Time-Based Escrow description', () => {
               expect(fixture.nativeElement.textContent).not.toContain(
                    'Time-based Escrows lock XRP (or an issued token) until a specified future time.'
               );
          });
     });

     // ---------------------------------------------------------------------
     // Main description card — Time-Based mode (page = false)
     // ---------------------------------------------------------------------

     describe('Main description card — Time-Based mode', () => {
          beforeEach(() => {
               setPage(false);
          });

          it('should render the "Time-Based Escrow" heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Time-Based Escrow');
          });

          it('should render the Time-Based Escrow description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Time-based Escrows lock XRP (or an issued token) until a specified future time.'
               );
          });

          it('should not render the Conditional Escrow description', () => {
               expect(fixture.nativeElement.textContent).not.toContain(
                    'Conditional Escrows lock XRP (or an issued token) until a cryptographic fulfillment is provided.'
               );
          });
     });

     // ---------------------------------------------------------------------
     // Requirements section — Conditional mode (page = true)
     // ---------------------------------------------------------------------

     describe('Requirements section — Conditional mode', () => {
          beforeEach(() => {
               setPage(true);
          });

          it('should render the Requirements heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Requirements');
          });

          it('should render the "Condition Only" pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Condition Only');
          });

          it('should render the green pill styling for Condition Only', () => {
               const pills = fixture.nativeElement.querySelectorAll('.bg-green-100');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the green text on the Condition Only pill', () => {
               const pills = fixture.nativeElement.querySelectorAll('.text-green-700');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the split-icon lucide icon in the Condition Only pill', () => {
               expect(fixture.nativeElement.querySelector('lucide-icon[name="split-icon"]')).toBeTruthy();
          });

          it('should render the Condition row', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between'));
               const condRow = rows.find((r: any) => r.textContent.includes('Condition'));
               expect(condRow).toBeTruthy();
               expect(condRow.textContent).toContain('Required');
          });

          it('should render the FinishAfter row with Optional value', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between'));
               const finishRow = rows.find((r: any) => r.textContent.includes('FinishAfter'));
               expect(finishRow).toBeTruthy();
               expect(finishRow.textContent).toContain('Optional');
          });

          it('should render the CancelAfter row with "Optional for XRP" value', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between'));
               const cancelRow = rows.find((r: any) => r.textContent.includes('CancelAfter'));
               expect(cancelRow).toBeTruthy();
               expect(cancelRow.textContent).toContain('Optional for XRP');
          });

          it('should not render the Time-Based pill', () => {
               expect(fixture.nativeElement.textContent).not.toContain('⏱️ Time-Based');
          });
     });

     // ---------------------------------------------------------------------
     // Requirements section — Time-Based mode (page = false)
     // ---------------------------------------------------------------------

     describe('Requirements section — Time-Based mode', () => {
          beforeEach(() => {
               setPage(false);
          });

          it('should render the Time-Based pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Time-Based');
          });

          it('should render the blue pill styling for Time-Based', () => {
               const pills = fixture.nativeElement.querySelectorAll('.bg-blue-100');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the blue text on the Time-Based pill', () => {
               const pills = fixture.nativeElement.querySelectorAll('.text-blue-700');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the FinishAfter row with Required value', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between'));
               const finishRow = rows.find((r: any) => r.textContent.includes('FinishAfter'));
               expect(finishRow).toBeTruthy();
               expect(finishRow.textContent).toContain('Required');
          });

          it('should render the CancelAfter row with "Optional for XRP" value', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between'));
               const cancelRow = rows.find((r: any) => r.textContent.includes('CancelAfter'));
               expect(cancelRow).toBeTruthy();
               expect(cancelRow.textContent).toContain('Optional for XRP');
          });

          it('should not render the "Condition Only" pill', () => {
               expect(fixture.nativeElement.textContent).not.toContain('Condition Only');
          });

          it('should not render the Condition row', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between'));
               const condRow = rows.find((r: any) => r.textContent.trim().startsWith('Condition'));
               expect(condRow).toBeUndefined();
          });
     });

     // ---------------------------------------------------------------------
     // Important Notes — Conditional mode
     // ---------------------------------------------------------------------

     describe('Important Notes — Conditional mode', () => {
          beforeEach(() => {
               setPage(true);
          });

          it('should render the Important Notes heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Important Notes');
          });

          it('should render the heroDocumentText icon in the Important Notes heading', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroDocumentText"]')).toBeTruthy();
          });

          it('should render the amber-styled card', () => {
               const cards = fixture.nativeElement.querySelectorAll('.bg-amber-50');
               expect(cards.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the Conditional "Condition is required" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Condition is required for conditional escrows.'
               );
          });

          it('should render the "cryptographic fulfillment" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'A valid cryptographic fulfillment is needed to finish the escrow.'
               );
          });

          it('should render the "FinishAfter or CancelAfter" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Include FinishAfter or CancelAfter. Token escrows require CancelAfter.'
               );
          });

          it('should render the owner reserve bullet', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Each escrow increases your account’s owner reserve until finished or canceled.'
               );
          });

          it('should render 4 list items in Conditional mode', () => {
               const list = fixture.nativeElement.querySelector('.bg-amber-50 ul.list-disc');
               expect(list).toBeTruthy();
               expect(list.querySelectorAll('li').length).toBe(4);
          });

          it('should not render the Time-Based "FinishAfter is required" bullet', () => {
               expect(fixture.nativeElement.textContent).not.toContain(
                    'FinishAfter is required for time-based escrows.'
               );
          });
     });

     // ---------------------------------------------------------------------
     // Important Notes — Time-Based mode
     // ---------------------------------------------------------------------

     describe('Important Notes — Time-Based mode', () => {
          beforeEach(() => {
               setPage(false);
          });

          it('should render the "FinishAfter is required" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'FinishAfter is required for time-based escrows.'
               );
          });

          it('should render the "CancelAfter must be later" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'If CancelAfter is set, it must be later than FinishAfter.'
               );
          });

          it('should render the owner reserve bullet', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Each escrow increases your account’s owner reserve until finished or canceled.'
               );
          });

          it('should render 3 list items in Time-Based mode', () => {
               const list = fixture.nativeElement.querySelector('.bg-amber-50 ul.list-disc');
               expect(list).toBeTruthy();
               expect(list.querySelectorAll('li').length).toBe(3);
          });

          it('should not render the Conditional "Condition is required" bullet', () => {
               expect(fixture.nativeElement.textContent).not.toContain(
                    'Condition is required for conditional escrows.'
               );
          });
     });

     // ---------------------------------------------------------------------
     // Important Warning — Conditional mode
     // ---------------------------------------------------------------------

     describe('Important Warning — Conditional mode', () => {
          beforeEach(() => {
               setPage(true);
          });

          it('should render the Important Warning heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Important Warning');
          });

          it('should render the heroExclamationTriangle icon in the Important Warning heading', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });

          it('should render the red-styled card', () => {
               const cards = fixture.nativeElement.querySelectorAll('.bg-red-50');
               expect(cards.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the Conditional warning text', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'If the fulfillment is never provided, funds may remain locked permanently unless CancelAfter is set.'
               );
          });

          it('should not render the Time-Based warning text', () => {
               expect(fixture.nativeElement.textContent).not.toContain(
                    'If no CancelAfter is set, the escrow cannot be canceled.'
               );
          });
     });

     // ---------------------------------------------------------------------
     // Important Warning — Time-Based mode
     // ---------------------------------------------------------------------

     describe('Important Warning — Time-Based mode', () => {
          beforeEach(() => {
               setPage(false);
          });

          it('should render the Time-Based warning text', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'If no CancelAfter is set, the escrow cannot be canceled.'
               );
          });

          it('should not render the Conditional warning text', () => {
               expect(fixture.nativeElement.textContent).not.toContain(
                    'If the fulfillment is never provided, funds may remain locked permanently unless CancelAfter is set.'
               );
          });
     });

     // ---------------------------------------------------------------------
     // Collapsible content visibility
     // ---------------------------------------------------------------------

     describe('Collapsible content visibility', () => {
          it('should hide all inner content when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               const text = fixture.nativeElement.textContent;
               expect(text).not.toContain('Conditional Escrow');
               expect(text).not.toContain('Requirements');
               expect(text).not.toContain('Important Notes');
               expect(text).not.toContain('Important Warning');
          });

          it('should show all inner content when expanded', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               const text = fixture.nativeElement.textContent;
               expect(text).toContain('Conditional Escrow');
               expect(text).toContain('Requirements');
               expect(text).toContain('Important Notes');
               expect(text).toContain('Important Warning');
          });

          it('should keep the header visible when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Condition Info');
          });
     });

     // ---------------------------------------------------------------------
     // @expandCollapse animation binding
     // ---------------------------------------------------------------------

     describe('expandCollapse animation binding', () => {
          it('should render the animated container when expanded', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.space-y-6.overflow-hidden')).not.toBeNull();
          });

          it('should not render the animated container when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.space-y-6.overflow-hidden')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity — page input changes
     // ---------------------------------------------------------------------

     describe('Reactivity — page input changes', () => {
          it('should switch from Conditional to Time-Based content', () => {
               setPage(true);
               expect(fixture.nativeElement.textContent).toContain('Conditional Escrow');

               setPage(false);
               expect(fixture.nativeElement.textContent).toContain('Time-Based Escrow');
               expect(fixture.nativeElement.textContent).not.toContain('Conditional Escrow');
          });

          it('should switch from Time-Based to Conditional content', () => {
               setPage(false);
               expect(fixture.nativeElement.textContent).toContain('Time-Based Escrow');

               setPage(true);
               expect(fixture.nativeElement.textContent).toContain('Conditional Escrow');
               expect(fixture.nativeElement.textContent).not.toContain('Time-Based Escrow');
          });

          it('should update header title when page changes', () => {
               setPage(true);
               expect(fixture.nativeElement.textContent).toContain('Condition Info');

               setPage(false);
               expect(fixture.nativeElement.textContent).toContain('Time-Based Info');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should not throw when destroyed while collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(() => fixture.destroy()).not.toThrow();
          });

          it('should not throw when destroyed while expanded', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               expect(() => fixture.destroy()).not.toThrow();
          });

          it('should handle rapid toggles', () => {
               getToggleButton().click();
               getToggleButton().click();
               getToggleButton().click();
               fixture.detectChanges();
               expect(component.isExpanded()).toBeFalse();
          });

          it('should handle isDark toggling while collapsed', () => {
               component.isExpanded.set(false);
               component.isDark.set(true);
               fixture.detectChanges();
               expect(getToggleButton().style.background).toContain('rgb(17, 24, 39)');

               component.isDark.set(false);
               fixture.detectChanges();
               expect(getToggleButton().style.background).toBe('');
          });

          it('should handle rapid page toggles', () => {
               setPage(true);
               setPage(false);
               setPage(true);
               setPage(false);
               expect(fixture.nativeElement.textContent).toContain('Time-Based Info');
          });
     });
});
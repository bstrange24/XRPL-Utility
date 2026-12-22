import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideIcons } from '@ng-icons/core';
import { heroInformationCircle } from '@ng-icons/heroicons/outline';
import { LUCIDE_ICONS, LucideIconProvider, icons, LucideAngularComponent } from 'lucide-angular';

import { DelegateRequirementInfoComponent } from './delegate-requirement-info.component';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { BehaviorSubject } from 'rxjs';

describe('DelegateRequirementInfoComponent', () => {
     let component: DelegateRequirementInfoComponent;
     let fixture: ComponentFixture<DelegateRequirementInfoComponent>;
     let darkMode$: BehaviorSubject<boolean>;

     beforeEach(async () => {
          darkMode$ = new BehaviorSubject(false);
          await TestBed.configureTestingModule({
               imports: [DelegateRequirementInfoComponent],
               providers: [provideNoopAnimations(), { provide: ThemeService, useValue: { darkMode$ } }, provideIcons({ heroInformationCircle }), { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }],
          }).compileComponents();

          fixture = TestBed.createComponent(DelegateRequirementInfoComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     function getToggleButton(): HTMLButtonElement {
          return fixture.nativeElement.querySelector('button.requirement-main');
     }

     function getChevronIcon(): LucideAngularComponent {
          return fixture.debugElement.query(By.directive(LucideAngularComponent)).componentInstance;
     }

     // ---------------------------------------------------------------------
     // Existing behavior (preserved)
     // ---------------------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should show a down chevron when collapsed and expand on click', () => {
          expect(component.isExpanded()).toBeTrue();
          expect(fixture.debugElement.query(By.css('lucide-icon')).componentInstance.name).toBe('chevron-up');

          fixture.nativeElement.querySelector('button').click();
          fixture.detectChanges();

          expect(component.isExpanded()).toBeFalse();
          expect(fixture.debugElement.query(By.css('lucide-icon')).componentInstance.name).toBe('chevron-down');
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
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroInformationCircle"]');
               expect(icon).toBeTruthy();
          });

          it('should render the "Delegate Permissions Info" header text', () => {
               expect(fixture.nativeElement.textContent).toContain('Delegate Permissions Info');
          });

          it('should render the lucide chevron icon', () => {
               expect(fixture.debugElement.query(By.css('lucide-icon'))).not.toBeNull();
          });

          it('should render the content container with id delegate-permissions-info', () => {
               expect(fixture.nativeElement.querySelector('#delegate-permissions-info')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // ARIA attributes
     // ---------------------------------------------------------------------

     describe('ARIA attributes', () => {
          it('should set aria-controls to delegate-permissions-info', () => {
               expect(getToggleButton().getAttribute('aria-controls')).toBe('delegate-permissions-info');
          });

          it('should set aria-expanded to true when expanded', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               expect(getToggleButton().getAttribute('aria-expanded')).toBe('true');
          });

          it('should set aria-expanded to false when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(getToggleButton().getAttribute('aria-expanded')).toBe('false');
          });

          it('should update aria-expanded when the button is clicked', () => {
               expect(getToggleButton().getAttribute('aria-expanded')).toBe('true');

               getToggleButton().click();
               fixture.detectChanges();
               expect(getToggleButton().getAttribute('aria-expanded')).toBe('false');

               getToggleButton().click();
               fixture.detectChanges();
               expect(getToggleButton().getAttribute('aria-expanded')).toBe('true');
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

          it('should apply text-gray-500 class to the chevron icon', () => {
               const icon: HTMLElement = fixture.nativeElement.querySelector('lucide-icon');
               expect(icon.classList.contains('text-gray-500')).toBeTrue();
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
               darkMode$.next(true);
               fixture.detectChanges();
               expect(getToggleButton().style.background).toContain('rgb(17, 24, 39)');
          });

          it('should apply dark border color to the toggle button when isDark is true', () => {
               darkMode$.next(true);
               fixture.detectChanges();
               expect(getToggleButton().style.borderColor).toContain('rgb(51, 65, 85)');
          });

          it('should not apply dark background when isDark is false', () => {
               darkMode$.next(false);
               fixture.detectChanges();
               expect(getToggleButton().style.background).toBe('');
          });

          it('should not apply dark border color when isDark is false', () => {
               darkMode$.next(false);
               fixture.detectChanges();
               expect(getToggleButton().style.borderColor).toBe('');
          });

          it('should apply dark styles to inner sections when isDark is true', () => {
               darkMode$.next(true);
               fixture.detectChanges();
               const sections = fixture.nativeElement.querySelectorAll('section.rounded-2xl');
               expect(sections.length).toBeGreaterThan(0);
               const darkSections = Array.from(sections).filter((s: any) => (s as HTMLElement).style.background.includes('rgb(17, 24, 39)'));
               expect(darkSections.length).toBeGreaterThan(0);
          });

          it('should react to isDark changes', () => {
               darkMode$.next(true);
               fixture.detectChanges();
               expect(getToggleButton().style.background).toContain('rgb(17, 24, 39)');

               darkMode$.next(false);
               fixture.detectChanges();
               expect(getToggleButton().style.background).toBe('');
          });
     });

     // ---------------------------------------------------------------------
     // Intro section
     // ---------------------------------------------------------------------

     describe('Intro section', () => {
          it('should render the intro section', () => {
               const sections = fixture.nativeElement.querySelectorAll('section.rounded-2xl');
               expect(sections.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the DelegateSet intro paragraph', () => {
               expect(fixture.nativeElement.textContent).toContain('DelegateSet grants another XRPL account only the transaction permissions you select.');
          });

          it('should render the intro text about signing keys', () => {
               expect(fixture.nativeElement.textContent).toContain("The delegate never receives your account's signing keys");
          });

          it('should render the intro text about granted actions', () => {
               expect(fixture.nativeElement.textContent).toContain('can perform only the granted actions');
          });
     });

     // ---------------------------------------------------------------------
     // Help grid
     // ---------------------------------------------------------------------

     describe('Help grid', () => {
          it('should render the delegate-help-grid', () => {
               expect(fixture.nativeElement.querySelector('.delegate-help-grid')).toBeTruthy();
          });

          it('should render the "Granting permissions" heading', () => {
               const headings = Array.from(fixture.nativeElement.querySelectorAll('.delegate-help-grid h4'));
               const grantHeading = headings.find((h: any) => h.textContent.includes('Granting permissions'));
               expect(grantHeading).toBeTruthy();
          });

          it('should render the "Removing a delegate" heading', () => {
               const headings = Array.from(fixture.nativeElement.querySelectorAll('.delegate-help-grid h4'));
               const removeHeading = headings.find((h: any) => h.textContent.includes('Removing a delegate'));
               expect(removeHeading).toBeTruthy();
          });

          it('should render two sections inside the help grid', () => {
               const sections = fixture.nativeElement.querySelectorAll('.delegate-help-grid section');
               expect(sections.length).toBe(2);
          });

          it('should render 3 list items under Granting permissions', () => {
               const sections = fixture.nativeElement.querySelectorAll('.delegate-help-grid section');
               const lists = sections[0].querySelectorAll('ul li');
               expect(lists.length).toBe(3);
          });

          it('should render 3 list items under Removing a delegate', () => {
               const sections = fixture.nativeElement.querySelectorAll('.delegate-help-grid section');
               const lists = sections[1].querySelectorAll('ul li');
               expect(lists.length).toBe(3);
          });

          it('should render the "Select the delegate account" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Select the delegate account and one or more permissions (up to 10).');
          });

          it('should render the "Changes take effect when" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Changes take effect when the DelegateSet transaction is validated.');
          });

          it('should render the "Each delegate object uses owner reserve" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Each delegate object uses owner reserve while it remains on the ledger.');
          });

          it('should render the "Select an active delegation" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Select an active delegation to remove all of its permissions.');
          });

          it('should render the "Revocation does not reverse" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Revocation does not reverse transactions the delegate already submitted.');
          });

          it('should render the "Only the delegating account" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Only the delegating account can create or remove its delegate objects.');
          });
     });

     // ---------------------------------------------------------------------
     // Warning section
     // ---------------------------------------------------------------------

     describe('Warning section', () => {
          it('should render the delegate-help-warning section', () => {
               expect(fixture.nativeElement.querySelector('.delegate-help-warning')).toBeTruthy();
          });

          it('should render the amber-styled background', () => {
               const warning: HTMLElement = fixture.nativeElement.querySelector('.delegate-help-warning');
               expect(warning.classList.contains('bg-amber-50')).toBeTrue();
          });

          it('should render the amber border', () => {
               const warning: HTMLElement = fixture.nativeElement.querySelector('.delegate-help-warning');
               expect(warning.classList.contains('border-amber-200')).toBeTrue();
          });

          it('should render the warning text', () => {
               expect(fixture.nativeElement.textContent).toContain('Grant permissions only to accounts you trust.');
          });

          it('should render the warning text about visibility on the ledger', () => {
               expect(fixture.nativeElement.textContent).toContain('Delegated permissions are visible on the ledger and remain active until changed or removed.');
          });

          it('should apply text-amber-800 to the warning paragraph', () => {
               const warning: HTMLElement = fixture.nativeElement.querySelector('.delegate-help-warning p');
               expect(warning.classList.contains('text-amber-800')).toBeTrue();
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
               expect(text).not.toContain('DelegateSet grants');
               expect(text).not.toContain('Granting permissions');
               expect(text).not.toContain('Removing a delegate');
               expect(text).not.toContain('Grant permissions only to accounts you trust');
          });

          it('should show all inner content when expanded', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               const text = fixture.nativeElement.textContent;
               expect(text).toContain('DelegateSet grants');
               expect(text).toContain('Granting permissions');
               expect(text).toContain('Removing a delegate');
               expect(text).toContain('Grant permissions only to accounts you trust');
          });

          it('should keep the header visible when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Delegate Permissions Info');
          });

          it('should keep the content container div visible when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('#delegate-permissions-info')).toBeTruthy();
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
               darkMode$.next(true);
               fixture.detectChanges();
               expect(getToggleButton().style.background).toContain('rgb(17, 24, 39)');

               darkMode$.next(false);
               fixture.detectChanges();
               expect(getToggleButton().style.background).toBe('');
          });

          it('should have aria-controls present even when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(getToggleButton().getAttribute('aria-controls')).toBe('delegate-permissions-info');
          });
     });
});

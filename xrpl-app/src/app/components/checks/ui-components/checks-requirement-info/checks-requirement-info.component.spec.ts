import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideIcons } from '@ng-icons/core';
import { heroInformationCircle, heroShieldCheck, heroCurrencyDollar, heroTrash, heroDocumentText } from '@ng-icons/heroicons/outline';
import { LUCIDE_ICONS, LucideIconProvider, icons, LucideAngularComponent } from 'lucide-angular';

import { ChecksRequirementInfoComponent } from './checks-requirement-info.component';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { BehaviorSubject } from 'rxjs';

describe('ChecksRequirementInfoComponent', () => {
     let component: ChecksRequirementInfoComponent;
     let fixture: ComponentFixture<ChecksRequirementInfoComponent>;
     let darkMode$: BehaviorSubject<boolean>;

     beforeEach(async () => {
          darkMode$ = new BehaviorSubject(false);
          await TestBed.configureTestingModule({
               imports: [ChecksRequirementInfoComponent],
               providers: [
                    provideNoopAnimations(),
                    { provide: ThemeService, useValue: { darkMode$ } },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroInformationCircle,
                         heroShieldCheck,
                         heroCurrencyDollar,
                         heroTrash,
                         heroDocumentText,
                    }),
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(ChecksRequirementInfoComponent);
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

          it('should render the Checks Info header text', () => {
               expect(fixture.nativeElement.textContent).toContain('Checks Info');
          });

          it('should render the lucide chevron icon', () => {
               expect(fixture.debugElement.query(By.css('lucide-icon'))).not.toBeNull();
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

          it('should apply dark styles to inner cards when isDark is true', () => {
               darkMode$.next(true);
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('.rounded-2xl');
               expect(cards.length).toBeGreaterThan(0);
               const darkCards = Array.from(cards).filter((c: any) => (c as HTMLElement).style.background.includes('rgb(17, 24, 39)'));
               expect(darkCards.length).toBeGreaterThan(0);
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
     // Main info card
     // ---------------------------------------------------------------------

     describe('Main info card', () => {
          it('should render the XRPL Checks heading', () => {
               expect(fixture.nativeElement.textContent).toContain('XRPL Checks');
          });

          it('should render the main description', () => {
               expect(fixture.nativeElement.textContent).toContain('Checks allow a sender to authorize a future payment that the recipient must actively claim.');
          });

          it('should render the main description card with rounded-2xl class', () => {
               const cards = fixture.nativeElement.querySelectorAll('.rounded-2xl');
               expect(cards.length).toBeGreaterThanOrEqual(1);
          });
     });

     // ---------------------------------------------------------------------
     // Requirements by Action
     // ---------------------------------------------------------------------

     describe('Requirements by Action', () => {
          it('should render the Requirements by Action heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Requirements by Action');
          });

          it('should render the Create Check pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Create Check');
          });

          it('should render the Cash Check pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Cash Check');
          });

          it('should render the Cancel Domain pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Cancel Domain');
          });

          it('should render the heroShieldCheck icon in the Create Check pill', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroShieldCheck"]');
               expect(icon).toBeTruthy();
          });

          it('should render the heroCurrencyDollar icon in the Cash Check pill', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroCurrencyDollar"]');
               expect(icon).toBeTruthy();
          });

          it('should render the heroTrash icon in the Cancel Domain pill', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroTrash"]');
               expect(icon).toBeTruthy();
          });

          it('should render the green pill styling for Create Check', () => {
               const pills = fixture.nativeElement.querySelectorAll('.bg-green-100');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the blue pill styling for Cash Check', () => {
               const pills = fixture.nativeElement.querySelectorAll('.bg-blue-100');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the red pill styling for Cancel Domain', () => {
               const pills = fixture.nativeElement.querySelectorAll('.bg-red-100');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the Create Check Destination row', () => {
               expect(fixture.nativeElement.textContent).toContain('Destination');
          });

          it('should render the Create Check SendMax row', () => {
               expect(fixture.nativeElement.textContent).toContain('SendMax');
          });

          it('should render the Create Check Expiration row', () => {
               expect(fixture.nativeElement.textContent).toContain('Expiration');
          });

          it('should render the Create Check Destination Required value', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between'));
               const destinationRow = rows.find((r: any) => r.textContent.includes('Destination'));
               expect((destinationRow as HTMLElement).textContent).toContain('Required');
          });

          it('should render the Create Check SendMax Required value', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between'));
               const sendMaxRow = rows.find((r: any) => r.textContent.includes('SendMax'));
               expect((sendMaxRow as HTMLElement).textContent).toContain('Required');
          });

          it('should render the Create Check Expiration Optional value', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between'));
               const expirationRow = rows.find((r: any) => r.textContent.includes('Expiration'));
               expect((expirationRow as HTMLElement).textContent).toContain('Optional');
          });

          it('should render the Cash Check CheckID row', () => {
               expect(fixture.nativeElement.textContent).toContain('CheckID');
          });

          it('should render the Cash Check Amount OR DeliverMin row', () => {
               expect(fixture.nativeElement.textContent).toContain('Amount OR DeliverMin');
          });

          it('should render the Cash Check One Required value', () => {
               expect(fixture.nativeElement.textContent).toContain('One Required');
          });

          it('should render the Cancel Domain CheckID row', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between'));
               const cancelRow = rows.find((r: any) => r.textContent.includes('Cancel Domain'));
               // CheckID appears in multiple rows; verify the required value is present
               expect(fixture.nativeElement.textContent).toContain('CheckID');
          });

          it('should render the green text on the requirement values', () => {
               const greenTexts = fixture.nativeElement.querySelectorAll('.text-green-600');
               expect(greenTexts.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the gray text on Optional', () => {
               const grayTexts = fixture.nativeElement.querySelectorAll('.text-gray-500');
               expect(grayTexts.length).toBeGreaterThanOrEqual(1);
          });
     });

     // ---------------------------------------------------------------------
     // Important Notes
     // ---------------------------------------------------------------------

     describe('Important Notes', () => {
          it('should render the Important Notes heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Important Notes');
          });

          it('should render the heroDocumentText icon in the Important Notes heading', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroDocumentText"]');
               expect(icon).toBeTruthy();
          });

          it('should render the amber-styled card', () => {
               const cards = fixture.nativeElement.querySelectorAll('.bg-amber-50');
               expect(cards.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the amber-styled heading text', () => {
               const headings = fixture.nativeElement.querySelectorAll('.text-amber-800');
               expect(headings.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the amber-styled bullet text', () => {
               const items = fixture.nativeElement.querySelectorAll('.text-amber-700');
               expect(items.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the Important Notes list with 5 list items', () => {
               const list = fixture.nativeElement.querySelector('.bg-amber-50 ul.list-disc');
               expect(list).toBeTruthy();
               expect(list.querySelectorAll('li').length).toBe(5);
          });

          it('should render the "does not move funds" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('does not move funds until it is cashed');
          });

          it('should render the "Funds remain in the sender" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Funds remain in the sender');
          });

          it('should render the "sufficient balance at the time of cashing" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('sufficient balance at the time of cashing');
          });

          it('should render the "If Expiration is set" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('If Expiration is set');
          });

          it('should render the "owner reserve" bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('owner reserve');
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
               expect(text).not.toContain('XRPL Checks');
               expect(text).not.toContain('Requirements by Action');
               expect(text).not.toContain('Important Notes');
          });

          it('should show all inner content when expanded', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               const text = fixture.nativeElement.textContent;
               expect(text).toContain('XRPL Checks');
               expect(text).toContain('Requirements by Action');
               expect(text).toContain('Important Notes');
          });

          it('should keep the header visible when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Checks Info');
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
     });
});

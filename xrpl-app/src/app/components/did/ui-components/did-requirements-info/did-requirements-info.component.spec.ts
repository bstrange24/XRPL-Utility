import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideIcons } from '@ng-icons/core';
import { heroExclamationTriangle, heroClock, heroChevronDown, heroInformationCircle, heroMagnifyingGlass, heroDocumentText, heroShieldCheck, heroTrash } from '@ng-icons/heroicons/outline';
import { LUCIDE_ICONS, LucideIconProvider, icons, LucideAngularComponent } from 'lucide-angular';
import { DidRequirementsInfoComponent } from './did-requirements-info.component';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { BehaviorSubject } from 'rxjs';

describe('DidRequirementsInfoComponent', () => {
     let component: DidRequirementsInfoComponent;
     let fixture: ComponentFixture<DidRequirementsInfoComponent>;
     let el: HTMLElement;
     let darkMode$: BehaviorSubject<boolean>;

     beforeEach(async () => {
          darkMode$ = new BehaviorSubject(false);
          await TestBed.configureTestingModule({
               imports: [DidRequirementsInfoComponent],
               providers: [
                    provideNoopAnimations(),
                    { provide: ThemeService, useValue: { darkMode$ } },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroExclamationTriangle,
                         heroClock,
                         heroChevronDown,
                         heroInformationCircle,
                         heroMagnifyingGlass,
                         heroDocumentText,
                         heroShieldCheck,
                         heroTrash,
                    }),
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(DidRequirementsInfoComponent);
          component = fixture.componentInstance;
          fixture.componentRef.setInput('activeTab', 'setDid');
          fixture.detectChanges();
          el = fixture.nativeElement as HTMLElement;
     });

     function getToggleButton(): HTMLButtonElement {
          return el.querySelector('button.requirement-main') as HTMLButtonElement;
     }

     function getChevronIcon(): LucideAngularComponent {
          return fixture.debugElement.query(By.directive(LucideAngularComponent)).componentInstance;
     }

     // ---------------------------------------------------------------------
     // Existing behavior (preserved â€” broken assertion fixed)
     // ---------------------------------------------------------------------

     describe('Existing behavior', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should start expanded', () => {
               expect(component.isExpanded()).toBeTrue();
          });

          it('should render expanded content initially', () => {
               expect(el.textContent).toContain('Create DID');
               expect(el.textContent).toContain('Delete DID');
               expect(el.textContent).toContain('Important Notes');
          });

          it('should show expanded header', () => {
               expect(el.textContent).toContain('Decentralized ID (DID)');
          });

          it('should collapse when header is clicked', () => {
               getToggleButton().click();
               fixture.detectChanges();
               expect(component.isExpanded()).toBeFalse();
          });

          it('should expand again when clicked twice', () => {
               getToggleButton().click();
               getToggleButton().click();
               fixture.detectChanges();
               expect(component.isExpanded()).toBeTrue();
          });

          it('should show expanded content when expanded', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               expect(el.textContent).toContain('DID Document');
          });

          it('should render DID sections', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               expect(el.textContent).toContain('Create DID');
               expect(el.textContent).toContain('Delete DID');
          });

          it('should render DID fields', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               expect(el.textContent).toContain('DID Document');
               expect(el.textContent).toContain('URI');
               expect(el.textContent).toContain('DID Data');
               expect(el.textContent).toContain('Account Authorization');
          });

          it('should render important notes', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               expect(el.textContent).toContain('DID amendment');
               expect(el.textContent).toContain('owner reserve');
               expect(el.textContent).toContain('publicly readable');
          });

          it('should render important considerations', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               expect(el.textContent).toContain('Important Considerations');
               expect(el.textContent).toContain('Losing your account keys');
               expect(el.textContent).toContain('avoid sensitive information');
          });

          it('should render header ng-icon', () => {
               expect(el.querySelector('ng-icon')).toBeTruthy();
          });

          it('should render lucide toggle icon', () => {
               expect(el.querySelector('lucide-icon')).toBeTruthy();
          });

          it('should accept activeTab input', () => {
               expect(component.activeTab()).toBe('setDid');
               fixture.componentRef.setInput('activeTab', 'deleteDid');
               fixture.detectChanges();
               expect(component.activeTab()).toBe('deleteDid');
          });

          it('should not break on rapid toggling', () => {
               for (let i = 0; i < 10; i++) {
                    component.isExpanded.set(!component.isExpanded());
               }
               fixture.detectChanges();
               expect(typeof component.isExpanded()).toBe('boolean');
          });

          it('should not throw during change detection when expanded', () => {
               component.isExpanded.set(true);
               expect(() => fixture.detectChanges()).not.toThrow();
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the outer space-y-6 p-3 container', () => {
               expect(el.querySelector('.space-y-6.p-3')).toBeTruthy();
          });

          it('should render the toggle button with requirement-main class', () => {
               expect(el.querySelector('button.requirement-main')).toBeTruthy();
          });

          it('should render the heroInformationCircle icon in the header', () => {
               expect(el.querySelector('ng-icon[name="heroInformationCircle"]')).toBeTruthy();
          });

          it('should render the "Decentralized ID (DID)" header text', () => {
               expect(el.textContent).toContain('Decentralized ID (DID)');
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
               expect(el.querySelector('.space-y-6.overflow-hidden')).toBeNull();
          });

          it('should show expanded content when isExpanded is true', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               expect(el.querySelector('.space-y-6.overflow-hidden')).not.toBeNull();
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
               const cards = el.querySelectorAll('.rounded-2xl');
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
     // Create DID card
     // ---------------------------------------------------------------------

     describe('Create DID card', () => {
          beforeEach(() => {
               component.isExpanded.set(true);
               fixture.detectChanges();
          });

          it('should render the Create DID pill', () => {
               expect(el.textContent).toContain('Create DID');
          });

          it('should render the heroShieldCheck icon in the Create DID pill', () => {
               expect(el.querySelector('ng-icon[name="heroShieldCheck"]')).toBeTruthy();
          });

          it('should render the green pill styling', () => {
               const pills = el.querySelectorAll('.bg-green-100');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the green text on the Create DID pill', () => {
               const pills = el.querySelectorAll('.text-green-700');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the DID Document row', () => {
               expect(el.textContent).toContain('DID Document');
          });

          it('should render the DID Document Optional (JSON) value', () => {
               const rows = Array.from(el.querySelectorAll('.justify-between'));
               const row = rows.find((r: any) => r.textContent.includes('DID Document'));
               expect((row as any)?.textContent).toContain('Optional (JSON)');
          });

          it('should render the URI row', () => {
               expect(el.textContent).toContain('URI');
          });

          it('should render the URI Optional (external link) value', () => {
               const rows = Array.from(el.querySelectorAll('.justify-between'));
               const row = rows.find((r: any) => r.textContent.includes('URI'));
               expect((row as any)?.textContent).toContain('Optional (external link)');
          });

          it('should render the DID Data row', () => {
               expect(el.textContent).toContain('DID Data');
          });

          it('should render the DID Data Optional value', () => {
               const rows = Array.from(el.querySelectorAll('.justify-between'));
               const row = rows.find((r: any) => r.textContent.includes('DID Data'));
               expect((row as any)?.textContent).toContain('Optional');
          });

          it('should render the "At least one field" row', () => {
               expect(el.textContent).toContain('At least one field');
          });

          it('should render the "At least one field" Required value', () => {
               const rows = Array.from(el.querySelectorAll('.justify-between'));
               const row = rows.find((r: any) => r.textContent.includes('At least one field'));
               expect((row as any)?.textContent).toContain('Required');
          });

          it('should render the green text on the Required values', () => {
               const greenTexts = el.querySelectorAll('.text-green-600');
               expect(greenTexts.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the gray text on the Optional (DID Data) value', () => {
               const grayTexts = el.querySelectorAll('.text-gray-500');
               expect(grayTexts.length).toBeGreaterThanOrEqual(1);
          });
     });

     // ---------------------------------------------------------------------
     // Delete DID card
     // ---------------------------------------------------------------------

     describe('Delete DID card', () => {
          beforeEach(() => {
               component.isExpanded.set(true);
               fixture.detectChanges();
          });

          it('should render the Delete DID pill', () => {
               expect(el.textContent).toContain('Delete DID');
          });

          it('should render the heroTrash icon in the Delete DID pill', () => {
               expect(el.querySelector('ng-icon[name="heroTrash"]')).toBeTruthy();
          });

          it('should render the red pill styling', () => {
               const pills = el.querySelectorAll('.bg-red-100');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the red text on the Delete DID pill', () => {
               const pills = el.querySelectorAll('.text-red-700');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the Account Authorization row', () => {
               expect(el.textContent).toContain('Account Authorization');
          });

          it('should render the Account Authorization Required value', () => {
               const rows = Array.from(el.querySelectorAll('.justify-between'));
               const row = rows.find((r: any) => r.textContent.includes('Account Authorization'));
               expect((row as any)?.textContent).toContain('Required');
          });
     });

     // ---------------------------------------------------------------------
     // Important Notes
     // ---------------------------------------------------------------------

     describe('Important Notes', () => {
          beforeEach(() => {
               component.isExpanded.set(true);
               fixture.detectChanges();
          });

          it('should render the Important Notes heading', () => {
               expect(el.textContent).toContain('Important Notes');
          });

          it('should render the heroDocumentText icon in the Important Notes heading', () => {
               expect(el.querySelector('ng-icon[name="heroDocumentText"]')).toBeTruthy();
          });

          it('should render the amber-styled card', () => {
               const cards = el.querySelectorAll('.bg-amber-50');
               expect(cards.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the amber-styled heading text', () => {
               const headings = el.querySelectorAll('.text-amber-800');
               expect(headings.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the amber-styled bullet text', () => {
               const items = el.querySelectorAll('.text-amber-700');
               expect(items.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the Important Notes list with 6 list items', () => {
               const list = el.querySelector('.bg-amber-50 ul.list-disc');
               expect(list).toBeTruthy();
               expect((list as any)?.querySelectorAll('li').length).toBe(6);
          });

          it('should render the DID amendment bullet', () => {
               expect(el.textContent).toContain('DID amendment');
          });

          it('should render the permanently-tied bullet', () => {
               expect(el.textContent).toContain('permanently tied to your XRPL account address');
          });

          it('should render the 256 UTF-8 bytes bullet', () => {
               expect(el.textContent).toContain('256 UTF-8 bytes each');
          });

          it('should render the URI off-chain bullet', () => {
               expect(el.textContent).toContain('IPFS, Arweave');
          });

          it('should render the owner reserve bullet', () => {
               expect(el.textContent).toContain('owner reserve');
          });

          it('should render the publicly readable bullet', () => {
               expect(el.textContent).toContain('publicly readable on the ledger');
          });
     });

     // ---------------------------------------------------------------------
     // Important Considerations
     // ---------------------------------------------------------------------

     describe('Important Considerations', () => {
          beforeEach(() => {
               component.isExpanded.set(true);
               fixture.detectChanges();
          });

          it('should render the Important Considerations heading', () => {
               expect(el.textContent).toContain('Important Considerations');
          });

          it('should render the heroExclamationTriangle icon in the Important Considerations heading', () => {
               expect(el.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });

          it('should render the red-styled card', () => {
               const cards = el.querySelectorAll('.bg-red-50');
               expect(cards.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the red-styled heading text', () => {
               const headings = el.querySelectorAll('.text-red-800');
               expect(headings.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the red-styled bullet text', () => {
               const items = el.querySelectorAll('.text-red-700');
               expect(items.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the Important Considerations list with 2 list items', () => {
               const list = el.querySelector('.bg-red-50 ul.list-disc');
               expect(list).toBeTruthy();
               expect((list as any)?.querySelectorAll('li').length).toBe(2);
          });

          it('should render the Losing account keys bullet', () => {
               expect(el.textContent).toContain('Losing your account keys');
          });

          it('should render the avoid sensitive information bullet', () => {
               expect(el.textContent).toContain('avoid sensitive information');
          });
     });

     // ---------------------------------------------------------------------
     // Collapsible content visibility
     // ---------------------------------------------------------------------

     describe('Collapsible content visibility', () => {
          it('should hide all inner content when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               const text = el.textContent;
               expect(text).not.toContain('Create DID');
               expect(text).not.toContain('Delete DID');
               expect(text).not.toContain('Important Notes');
               expect(text).not.toContain('Important Considerations');
          });

          it('should show all inner content when expanded', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               const text = el.textContent;
               expect(text).toContain('Create DID');
               expect(text).toContain('Delete DID');
               expect(text).toContain('Important Notes');
               expect(text).toContain('Important Considerations');
          });

          it('should keep the header visible when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(el.textContent).toContain('Decentralized ID (DID)');
          });
     });

     // ---------------------------------------------------------------------
     // @expandCollapse animation binding
     // ---------------------------------------------------------------------

     describe('expandCollapse animation binding', () => {
          it('should render the animated container when expanded', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               expect(el.querySelector('.space-y-6.overflow-hidden')).not.toBeNull();
          });

          it('should not render the animated container when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(el.querySelector('.space-y-6.overflow-hidden')).toBeNull();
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

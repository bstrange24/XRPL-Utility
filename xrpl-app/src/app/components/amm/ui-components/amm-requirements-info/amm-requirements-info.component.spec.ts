import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { AmmRequirementsInfoComponent } from './amm-requirements-info.component';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideIcons } from '@ng-icons/core';
import { heroExclamationTriangle, heroClock, heroChevronDown, heroInformationCircle, heroMagnifyingGlass, heroDocumentText, heroShieldCheck, heroCurrencyDollar, heroArrowUturnLeft, heroTrash } from '@ng-icons/heroicons/outline';
import { LUCIDE_ICONS, LucideIconProvider, icons, LucideAngularComponent } from 'lucide-angular';
import { provideRouter, ActivatedRoute } from '@angular/router';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { BehaviorSubject } from 'rxjs';

describe('AmmRequirementsInfoComponent', () => {
     let component: AmmRequirementsInfoComponent;
     let fixture: ComponentFixture<AmmRequirementsInfoComponent>;
     let darkMode$: BehaviorSubject<boolean>;

     beforeEach(async () => {
           darkMode$ = new BehaviorSubject(false);
          await TestBed.configureTestingModule({
               imports: [AmmRequirementsInfoComponent],
               providers: [
                    provideNoopAnimations(),
                    provideRouter([]),
                    { provide: ThemeService, useValue: { darkMode$ } },
                    { provide: ActivatedRoute, useValue: {} },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroExclamationTriangle,
                         heroClock,
                         heroChevronDown,
                         heroInformationCircle,
                         heroMagnifyingGlass,
                         heroDocumentText,
                         heroShieldCheck,
                         heroCurrencyDollar,
                         heroArrowUturnLeft,
                         heroTrash,
                    }),
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(AmmRequirementsInfoComponent);
          component = fixture.componentInstance;
          fixture.componentRef.setInput('activeTab', 'createAMM');
          fixture.detectChanges();
     });

     function getToggleButton(): HTMLButtonElement {
          return fixture.nativeElement.querySelector('button.requirement-main');
     }

     function getChevronIcon(): LucideAngularComponent {
          return fixture.debugElement.query(By.directive(LucideAngularComponent)).componentInstance;
     }

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ---------------------------------------------------------------------
     // Existing behavior (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior', () => {
          it('should toggle expanded state when header button is clicked', () => {
               const initial = component.isExpanded();
               const btn = fixture.nativeElement.querySelector('button');
               btn.click();
               fixture.detectChanges();
               expect(component.isExpanded()).toBe(!initial);
          });

          it('should render collapsible content when expanded', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               const content = fixture.nativeElement.querySelector('.space-y-6.overflow-hidden');
               expect(content).not.toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the outer container with space-y-6 p-3', () => {
               const outer: HTMLElement = fixture.nativeElement.querySelector('.space-y-6.p-3');
               expect(outer).toBeTruthy();
          });

          it('should render the toggle button with requirement-main class', () => {
               expect(fixture.nativeElement.querySelector('button.requirement-main')).toBeTruthy();
          });

          it('should render the heroInformationCircle icon in the header', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroInformationCircle"]');
               expect(icon).toBeTruthy();
          });

          it('should render the AMM Info header text', () => {
               expect(fixture.nativeElement.textContent).toContain('AMM Info');
          });

          it('should render the lucide chevron icon', () => {
               const icon = fixture.debugElement.query(By.css('lucide-icon'));
               expect(icon).not.toBeNull();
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
     // Main description card
     // ---------------------------------------------------------------------

     describe('Main description card', () => {
          it('should render the Automated Market Maker (AMM) heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Automated Market Maker (AMM)');
          });

          it('should render the main description paragraph', () => {
               expect(fixture.nativeElement.textContent).toContain('This page manages XRPL liquidity pools pairing one issued token with XRP.');
          });

          it('should render the description card with rounded-2xl class', () => {
               const cards = fixture.nativeElement.querySelectorAll('.rounded-2xl');
               expect(cards.length).toBeGreaterThanOrEqual(1);
          });
     });

     // ---------------------------------------------------------------------
     // Key Operations section
     // ---------------------------------------------------------------------

     describe('Key Operations section', () => {
          it('should render the Key Operations heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Key Operations');
          });

          it('should render the Create / Manage Liquidity pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Create / Manage Liquidity');
          });

          it('should render the Swap pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Swap');
          });

          it('should render the Clawback pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Clawback');
          });

          it('should render the Delete pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Delete');
          });

          it('should render the Asset 1 + Asset 2 row', () => {
               expect(fixture.nativeElement.textContent).toContain('Asset 1 + Asset 2');
          });

          it('should render the Asset 1 + Asset 2 Required value', () => {
               expect(fixture.nativeElement.textContent).toContain('Required');
          });

          it('should render the Amount 1 + Amount 2 row', () => {
               expect(fixture.nativeElement.textContent).toContain('Amount 1 +');
               expect(fixture.nativeElement.textContent).toContain('Amount 2');
          });

          it('should render the Amount 1 + Amount 2 Required (for create/deposit) value', () => {
               expect(fixture.nativeElement.textContent).toContain('Required');
               expect(fixture.nativeElement.textContent).toContain('(for create/deposit)');
          });

          it('should render the Trading Fee row', () => {
               expect(fixture.nativeElement.textContent).toContain('Trading Fee');
          });

          it('should render the Trading Fee Optional (0â€“1%) value', () => {
               expect(fixture.nativeElement.textContent).toContain('Optional (0â€“1%)');
          });

          it('should render the Pool assets (issued token + XRP) row', () => {
               expect(fixture.nativeElement.textContent).toContain('Pool assets (issued token + XRP)');
          });

          it('should render the Swap target + maximum XRP spend row', () => {
               expect(fixture.nativeElement.textContent).toContain('Swap target + maximum XRP spend');
          });

          it('should render the Required for swap value', () => {
               expect(fixture.nativeElement.textContent).toContain('Required for swap');
          });

          it('should render the Holder address row', () => {
               expect(fixture.nativeElement.textContent).toContain('Holder address');
          });

          it('should render the Required for clawback value', () => {
               expect(fixture.nativeElement.textContent).toContain('Required for clawback');
          });

          it('should render the heroShieldCheck icon in the Create / Manage Liquidity pill', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroShieldCheck"]');
               expect(icon).toBeTruthy();
          });

          it('should render the heroCurrencyDollar icon in the Swap pill', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroCurrencyDollar"]');
               expect(icon).toBeTruthy();
          });

          it('should render the heroArrowUturnLeft icon in the Clawback pill', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroArrowUturnLeft"]');
               expect(icon).toBeTruthy();
          });

          it('should render the heroTrash icon in the Delete pill', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroTrash"]');
               expect(icon).toBeTruthy();
          });

          it('should render the green pill styling', () => {
               const pills = fixture.nativeElement.querySelectorAll('.bg-green-100');
               expect(pills.length).toBeGreaterThanOrEqual(2);
          });

          it('should render the blue pill styling for Clawback', () => {
               const pills = fixture.nativeElement.querySelectorAll('.bg-blue-100');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the red pill styling for Delete', () => {
               const pills = fixture.nativeElement.querySelectorAll('.bg-red-100');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the green text on the Create / Manage Liquidity pill', () => {
               const pills = fixture.nativeElement.querySelectorAll('.text-green-700');
               expect(pills.length).toBeGreaterThanOrEqual(2);
          });

          it('should render the blue text on the Clawback pill', () => {
               const pills = fixture.nativeElement.querySelectorAll('.text-blue-700');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the red text on the Delete pill', () => {
               const pills = fixture.nativeElement.querySelectorAll('.text-red-700');
               expect(pills.length).toBeGreaterThanOrEqual(1);
          });
     });

     // ---------------------------------------------------------------------
     // Important Notes
     // ---------------------------------------------------------------------

     describe('Important Notes', () => {
          it('should render the Important Notes heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Important Notes');
          });

          it('should render the AMM amendment bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Requires the');
               expect(fixture.nativeElement.textContent).toContain('AMM');
               expect(fixture.nativeElement.textContent).toContain('amendment (XLS-30)');
          });

          it('should render the pool identification bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Each AMM pool is identified by its issued-token and XRP asset pair.');
          });

          it('should render the TradingFee bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('TradingFee is set once at creation');
          });

          it('should render the LP tokens bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Depositing liquidity mints LP tokens representing your share of the pool.');
          });

          it('should render the Swaps slippage bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Swaps are instant but subject to slippage.');
          });

          it('should render the Clawback bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Clawback requires the issuer to sign and identify the holder.');
          });

          it('should render the Allow Trust Line Clawback bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Allow Trust Line Clawback must be enabled while the issuerâ€™s owner directory is empty');
          });

          it('should render the Deleting an AMM bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Deleting an AMM requires zero outstanding LP tokens.');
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

          it('should render the Important Notes list with 7 list items', () => {
               const list = fixture.nativeElement.querySelector('.bg-amber-50 ul.list-disc');
               expect(list).toBeTruthy();
               expect(list.querySelectorAll('li').length).toBe(7);
          });
     });

     // ---------------------------------------------------------------------
     // Risks & Considerations
     // ---------------------------------------------------------------------

     describe('Risks & Considerations', () => {
          it('should render the Risks & Considerations heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Risks & Considerations');
          });

          it('should render the Impermanent loss bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Impermanent loss can occur if asset prices diverge.');
          });

          it('should render the TradingFee permanent bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('TradingFee is permanent â€” choose carefully.');
          });

          it('should render the owner reserve bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Many pools can consume significant owner reserve.');
          });

          it('should render the Devnet/Testnet testing bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Always test full flows on Devnet/Testnet first.');
          });

          it('should render the heroExclamationTriangle icon in the Risks heading', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]');
               expect(icon).toBeTruthy();
          });

          it('should render the red-styled card', () => {
               const cards = fixture.nativeElement.querySelectorAll('.bg-red-50');
               expect(cards.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the red-styled heading text', () => {
               const headings = fixture.nativeElement.querySelectorAll('.text-red-800');
               expect(headings.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the red-styled bullet text', () => {
               const items = fixture.nativeElement.querySelectorAll('.text-red-700');
               expect(items.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the Risks list with 4 list items', () => {
               const list = fixture.nativeElement.querySelector('.bg-red-50 ul.list-disc');
               expect(list).toBeTruthy();
               expect(list.querySelectorAll('li').length).toBe(4);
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
               expect(text).not.toContain('Automated Market Maker (AMM)');
               expect(text).not.toContain('Key Operations');
               expect(text).not.toContain('Important Notes');
               expect(text).not.toContain('Risks & Considerations');
          });

          it('should show all inner content when expanded', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               const text = fixture.nativeElement.textContent;
               expect(text).toContain('Automated Market Maker (AMM)');
               expect(text).toContain('Key Operations');
               expect(text).toContain('Important Notes');
               expect(text).toContain('Risks & Considerations');
          });

          it('should keep the header visible when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('AMM Info');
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

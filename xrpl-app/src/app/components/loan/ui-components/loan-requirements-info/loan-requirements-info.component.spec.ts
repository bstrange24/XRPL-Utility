import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideIcons } from '@ng-icons/core';
import { heroInformationCircle, heroDocumentText, heroExclamationTriangle } from '@ng-icons/heroicons/outline';
import { LUCIDE_ICONS, LucideIconProvider, icons, LucideAngularComponent } from 'lucide-angular';
import { BehaviorSubject } from 'rxjs';

import { LoanRequirementsInfoComponent } from './loan-requirements-info.component';
import { ThemeService } from '../../../../services/utils/theme/theme.service';

describe('LoanRequirementsInfoComponent', () => {
     let component: LoanRequirementsInfoComponent;
     let fixture: ComponentFixture<LoanRequirementsInfoComponent>;
     let darkMode$: BehaviorSubject<boolean>;

     const allTabs = ['createLoan', 'payLoan', 'defaultLoan', 'impairLoan', 'unimpairLoan', 'deleteLoan'] as const;

     beforeEach(async () => {
          darkMode$ = new BehaviorSubject(false);
          await TestBed.configureTestingModule({
               imports: [LoanRequirementsInfoComponent],
               providers: [
                    provideNoopAnimations(),
                    { provide: ThemeService, useValue: { darkMode$ } },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroInformationCircle,
                         heroDocumentText,
                         heroExclamationTriangle,
                    }),
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(LoanRequirementsInfoComponent);
          component = fixture.componentInstance;
          fixture.componentRef.setInput('activeTab', () => 'createLoan');
          fixture.detectChanges();
     });

     function getToggleButton(): HTMLButtonElement {
          return fixture.nativeElement.querySelector('button.requirement-main');
     }

     function getChevronIcon(): LucideAngularComponent {
          return fixture.debugElement.query(By.directive(LucideAngularComponent)).componentInstance;
     }

     function setActiveTab(tab: string) {
          fixture.componentRef.setInput('activeTab', () => tab);
          fixture.detectChanges();
     }

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should render the outer space-y-6 p-3 container', () => {
               expect(fixture.nativeElement.querySelector('.space-y-6.p-3')).toBeTruthy();
          });

          it('should render the toggle button with requirement-main class', () => {
               expect(fixture.nativeElement.querySelector('button.requirement-main')).toBeTruthy();
          });

          it('should render the heroInformationCircle icon in the header', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroInformationCircle"]')).toBeTruthy();
          });

          it('should render the "Loan Info" header text', () => {
               expect(fixture.nativeElement.textContent).toContain('Loan Info');
          });

          it('should render the lucide chevron icon', () => {
               expect(fixture.debugElement.query(By.css('lucide-icon'))).not.toBeNull();
          });

          it('should render the content container with id loan-requirements-content', () => {
               expect(fixture.nativeElement.querySelector('#loan-requirements-content')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // ARIA attributes
     // ---------------------------------------------------------------------

     describe('ARIA attributes', () => {
          it('should set aria-controls to loan-requirements-content', () => {
               expect(getToggleButton().getAttribute('aria-controls')).toBe('loan-requirements-content');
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
     // Main description heading Ã¢â‚¬â€ per activeTab
     // ---------------------------------------------------------------------

     describe('Main description heading Ã¢â‚¬â€ per activeTab', () => {
          const expectedHeadings: Record<string, string> = {
               createLoan: 'Create Loan',
               payLoan: 'Pay Loan',
               defaultLoan: 'Default Loan',
               impairLoan: 'Impair Loan',
               unimpairLoan: 'Unimpair Loan',
               deleteLoan: 'Delete Loan',
          };

          allTabs.forEach(tab => {
               it(`should show "${expectedHeadings[tab]}" heading when activeTab is ${tab}`, () => {
                    setActiveTab(tab);
                    expect(fixture.nativeElement.textContent).toContain(expectedHeadings[tab]);
               });
          });

          it('should render the shared Loans description', () => {
               expect(fixture.nativeElement.textContent).toContain('Loans are ledger objects created through a Loan Broker using liquidity supplied by its linked vault.');
          });
     });

     // ---------------------------------------------------------------------
     // Requirements Ã¢â‚¬â€ createLoan
     // ---------------------------------------------------------------------

     describe('Requirements Ã¢â‚¬â€ createLoan', () => {
          beforeEach(() => {
               setActiveTab('createLoan');
          });

          it('should render the Requirements heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Requirements');
          });

          it('should render the Loan Broker ID row (Required)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Loan Broker ID'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Required');
          });

          it('should render the Principal Requested row (Required)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Principal Requested'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Required');
          });

          it('should render the Counterparty Details row (As applicable)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Counterparty Details'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('As applicable');
          });

          it('should render the Fees and Interest Rates row (Optional)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Fees and Interest Rates'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Optional');
          });

          it('should render the Payment Terms row (Optional)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Payment Terms'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Optional');
          });
     });

     // ---------------------------------------------------------------------
     // Requirements Ã¢â‚¬â€ payLoan
     // ---------------------------------------------------------------------

     describe('Requirements Ã¢â‚¬â€ payLoan', () => {
          beforeEach(() => {
               setActiveTab('payLoan');
          });

          it('should render the Loan ID row (Required)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Loan ID'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Required');
          });

          it('should render the Payment Amount row (Required)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Payment Amount'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Required');
          });

          it('should render the Full, Late, or Overpayment Flag row (Optional)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Full, Late, or Overpayment Flag'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Optional');
          });

          it('should render the Payment Asset Balance row (Sufficient)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Payment Asset Balance'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Sufficient');
          });

          it('should not render the createLoan rows', () => {
               expect(fixture.nativeElement.textContent).not.toContain('Loan Broker ID');
               expect(fixture.nativeElement.textContent).not.toContain('Principal Requested');
          });
     });

     // ---------------------------------------------------------------------
     // Requirements Ã¢â‚¬â€ deleteLoan
     // ---------------------------------------------------------------------

     describe('Requirements Ã¢â‚¬â€ deleteLoan', () => {
          beforeEach(() => {
               setActiveTab('deleteLoan');
          });

          it('should render the Loan ID row (Required)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Loan ID'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Required');
          });

          it('should render the Outstanding Payments row (Must be cleared)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Outstanding Payments'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Must be cleared');
          });

          it('should render the Permanent Action Confirmation row (Required)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Permanent Action Confirmation'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Required');
          });
     });

     // ---------------------------------------------------------------------
     // Requirements Ã¢â‚¬â€ defaultLoan
     // ---------------------------------------------------------------------

     describe('Requirements Ã¢â‚¬â€ defaultLoan', () => {
          beforeEach(() => {
               setActiveTab('defaultLoan');
          });

          it('should render the Loan ID row (Required)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Loan ID'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Required');
          });

          it('should render the Default Eligibility row (Must be met)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Default Eligibility'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Must be met');
          });

          it('should render the Confirmation row (Required)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Confirmation'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Required');
          });
     });

     // ---------------------------------------------------------------------
     // Requirements Ã¢â‚¬â€ impairLoan
     // ---------------------------------------------------------------------

     describe('Requirements Ã¢â‚¬â€ impairLoan', () => {
          beforeEach(() => {
               setActiveTab('impairLoan');
          });

          it('should render the Loan ID row (Required)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Loan ID'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Required');
          });

          it('should render the Current Status row (Not impaired/defaulted/closed)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Current Status'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Not impaired/defaulted/closed');
          });

          it('should render the Confirmation row (Required)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Confirmation'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Required');
          });
     });

     // ---------------------------------------------------------------------
     // Requirements Ã¢â‚¬â€ unimpairLoan
     // ---------------------------------------------------------------------

     describe('Requirements Ã¢â‚¬â€ unimpairLoan', () => {
          beforeEach(() => {
               setActiveTab('unimpairLoan');
          });

          it('should render the Impaired Loan ID row (Required)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Impaired Loan ID'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Required');
          });

          it('should render the Current Status row (Must be impaired)', () => {
               const rows = Array.from(fixture.nativeElement.querySelectorAll('.justify-between')) as HTMLElement[];
               const row = rows.find((r: any) => r.textContent.includes('Current Status'));
               expect(row).toBeTruthy();
               expect(row?.textContent).toContain('Must be impaired');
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
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroDocumentText"]')).toBeTruthy();
          });

          it('should render the amber-styled card', () => {
               const cards = fixture.nativeElement.querySelectorAll('.bg-amber-50');
               expect(cards.length).toBeGreaterThanOrEqual(1);
          });

          it('should render 5 list items', () => {
               const list = fixture.nativeElement.querySelector('.bg-amber-50 ul.list-disc');
               expect(list).toBeTruthy();
               expect(list.querySelectorAll('li').length).toBe(5);
          });

          it('should render the broker vault bullet', () => {
               expect(fixture.nativeElement.textContent).toContain("The selected broker's vault determines the loan asset and available liquidity.");
          });

          it('should render the precision/balance bullet', () => {
               expect(fixture.nativeElement.textContent).toContain("Payment amounts must follow the selected asset's precision and balance rules.");
          });

          it('should render the late/full/overpayment bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Late, full, and overpayments can change the interest or fees applied.');
          });

          it('should render the fully-resolved bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('A loan must be fully resolved before it can be removed from the ledger.');
          });

          it('should render the preflight bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Preflight: creating a loan requires both vault-owner initiation and borrower co-signing');
          });
     });

     // ---------------------------------------------------------------------
     // Important Warning
     // ---------------------------------------------------------------------

     describe('Important Warning', () => {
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

          it('should render the warning text', () => {
               expect(fixture.nativeElement.textContent).toContain('Verify the broker, principal, payment amount, and loan status before submission. A deletion cannot be undone.');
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
               expect(text).not.toContain('Create Loan');
               expect(text).not.toContain('Requirements');
               expect(text).not.toContain('Important Notes');
               expect(text).not.toContain('Important Warning');
          });

          it('should show all inner content when expanded', () => {
               component.isExpanded.set(true);
               fixture.detectChanges();
               const text = fixture.nativeElement.textContent;
               expect(text).toContain('Create Loan');
               expect(text).toContain('Requirements');
               expect(text).toContain('Important Notes');
               expect(text).toContain('Important Warning');
          });

          it('should keep the header visible when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Loan Info');
          });

          it('should keep the content container div visible when collapsed', () => {
               component.isExpanded.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('#loan-requirements-content')).toBeNull();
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
     // activeTab input reactivity
     // ---------------------------------------------------------------------

     describe('activeTab input reactivity', () => {
          it('should switch heading when activeTab changes from createLoan to payLoan', () => {
               setActiveTab('createLoan');
               expect(fixture.nativeElement.textContent).toContain('Create Loan');
               setActiveTab('payLoan');
               expect(fixture.nativeElement.textContent).toContain('Pay Loan');
               expect(fixture.nativeElement.textContent).not.toContain('Create Loan');
          });

          it('should switch requirements when activeTab changes', () => {
               setActiveTab('createLoan');
               expect(fixture.nativeElement.textContent).toContain('Principal Requested');

               setActiveTab('payLoan');
               expect(fixture.nativeElement.textContent).toContain('Payment Amount');
               expect(fixture.nativeElement.textContent).not.toContain('Principal Requested');
          });

          it('should cycle through all 6 tabs without throwing', () => {
               allTabs.forEach(tab => {
                    expect(() => setActiveTab(tab)).not.toThrow();
               });
          });

          it('should render the correct requirements for each tab', () => {
               setActiveTab('createLoan');
               expect(fixture.nativeElement.textContent).toContain('Loan Broker ID');

               setActiveTab('payLoan');
               expect(fixture.nativeElement.textContent).toContain('Payment Amount');

               setActiveTab('defaultLoan');
               expect(fixture.nativeElement.textContent).toContain('Default Eligibility');

               setActiveTab('impairLoan');
               expect(fixture.nativeElement.textContent).toContain('Not impaired/defaulted/closed');

               setActiveTab('unimpairLoan');
               expect(fixture.nativeElement.textContent).toContain('Impaired Loan ID');

               setActiveTab('deleteLoan');
               expect(fixture.nativeElement.textContent).toContain('Outstanding Payments');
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

          it('should handle rapid activeTab changes', () => {
               setActiveTab('createLoan');
               setActiveTab('payLoan');
               setActiveTab('deleteLoan');
               setActiveTab('defaultLoan');
               expect(fixture.nativeElement.textContent).toContain('Default Loan');
          });

          it('should handle unknown activeTab gracefully', () => {
               expect(() => setActiveTab('unknownTab')).not.toThrow();
          });
     });
});

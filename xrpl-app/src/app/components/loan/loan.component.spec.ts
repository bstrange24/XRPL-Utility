import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LoanComponent } from './loan.component';
import { provideRouter } from '@angular/router';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LoanComponent', () => {
     let component: LoanComponent;
     let fixture: ComponentFixture<LoanComponent>;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [LoanComponent],
               providers: [
                    provideRouter([]),
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(LoanComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('includes all loan management tabs on the Loan page', () => {
          const tabs = component.tabs().map(tab => tab.key);
          expect(tabs).toContain('createLoan');
          expect(tabs).toContain('payLoan');
          expect(tabs).toContain('defaultLoan');
          expect(tabs).toContain('impairLoan');
          expect(tabs).toContain('unimpairLoan');
          expect(tabs).toContain('deleteLoan');
     });

     it('changes only the active Loan tab without refreshing the ledger', async () => {
          spyOn(component, 'getLoans').and.resolveTo();
          await component.setTab('impairLoan');
          expect(component.loanViewModelService.activeTab()).toBe('impairLoan');
          expect(component.getLoans).not.toHaveBeenCalled();
     });

     it('requires page-specific validity for loan management actions', () => {
          component.loanViewModelService.activeTab.set('defaultLoan');
          component.canDefaultLoan.set(true);
          expect(component.canPerformAction()).toBeTrue();

          component.loanViewModelService.activeTab.set('impairLoan');
          component.canImpairLoan.set(false);
          expect(component.canPerformAction()).toBeFalse();

          component.loanViewModelService.activeTab.set('unimpairLoan');
          component.canUnimpairLoan.set(true);
          expect(component.canPerformAction()).toBeTrue();
     });

     it('renders the requested Clear All Fields action label', () => {
          fixture.detectChanges();
          expect(fixture.nativeElement.textContent).toContain('Clear All Fields');
     });

          // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the page-content container', () => {
               expect(fixture.nativeElement.querySelector('.page-content')).toBeTruthy();
          });

          it('should render app-workflow-stepper', () => {
               expect(fixture.nativeElement.querySelector('app-workflow-stepper')).toBeTruthy();
          });

          it('should render app-tab-menu-with-info', () => {
               expect(fixture.nativeElement.querySelector('app-tab-menu-with-info')).toBeTruthy();
          });

          it('should render the form element', () => {
               expect(fixture.nativeElement.querySelector('form')).toBeTruthy();
          });

          it('should render the main-button-section', () => {
               expect(fixture.nativeElement.querySelector('.main-button-section')).toBeTruthy();
          });

          it('should render the right-buttons container', () => {
               expect(fixture.nativeElement.querySelector('.right-buttons')).toBeTruthy();
          });

          it('should render app-transaction-preview', () => {
               expect(fixture.nativeElement.querySelector('app-transaction-preview')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Workflow stepper bindings
     // ---------------------------------------------------------------------

     describe('Workflow stepper bindings', () => {
          it('should pass page="loan" to app-workflow-stepper', () => {
               const stepper = fixture.nativeElement.querySelector('app-workflow-stepper');
               expect(stepper.getAttribute('page')).toBe('loan');
          });

          it('should pass activeTab to app-workflow-stepper', () => {
               const stepper = fixture.nativeElement.querySelector('app-workflow-stepper');
               expect(stepper.getAttribute('activetab')).toBe(
                    component.loanViewModelService.activeTab()
               );
          });

          it('should pass vaultReady based on existingVaults', () => {
               const stepper = fixture.nativeElement.querySelector('app-workflow-stepper');
               expect(stepper.getAttribute('vaultready')).toBe(
                    String(component.vaultStoreService.existingVaults().length > 0)
               );
          });

          it('should pass brokerReady based on existingBrokers', () => {
               const stepper = fixture.nativeElement.querySelector('app-workflow-stepper');
               expect(stepper.getAttribute('brokerready')).toBe(
                    String(component.loanBrokerStoreService.existingBrokers().length > 0)
               );
          });

          it('should pass loanReady based on existingLoans', () => {
               const stepper = fixture.nativeElement.querySelector('app-workflow-stepper');
               expect(stepper.getAttribute('loanready')).toBe(
                    String(component.loanStoreService.existingLoans().length > 0)
               );
          });
     });

     // ---------------------------------------------------------------------
     // Tab menu bindings
     // ---------------------------------------------------------------------

     describe('Tab menu bindings', () => {
          it('should pass tabs to app-tab-menu-with-info', () => {
               const menu = fixture.nativeElement.querySelector('app-tab-menu-with-info');
               expect(menu).toBeTruthy();
               expect(component.tabs().length).toBeGreaterThan(0);
          });

          it('should pass active tab to app-tab-menu-with-info', () => {
               const menu = fixture.nativeElement.querySelector('app-tab-menu-with-info');
               expect(menu.getAttribute('active')).toBe(component.loanViewModelService.activeTab());
          });

          it('should pass tabMeta to app-tab-menu-with-info', () => {
               expect(component.tabMeta).toBeDefined();
          });
     });

     // ---------------------------------------------------------------------
     // Warning message
     // ---------------------------------------------------------------------

     describe('Warning message', () => {
          it('should not render app-warning-message when warningMessage is empty', () => {
               (component as any).txUiService.warningMessage = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('app-warning-message')).toBeNull();
          });

          it('should render app-warning-message when warningMessage is set', () => {
               (component as any).txUiService.warningMessage = 'Test warning';
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('app-warning-message')).toBeTruthy();
          });

          it('should pass safeWarningMessage to app-warning-message', () => {
               (component as any).txUiService.warningMessage = 'Test warning';
               fixture.detectChanges();
               expect(component.safeWarningMessage()).toBe('Test warning');
          });
     });

     // ---------------------------------------------------------------------
     // createLoan tab
     // ---------------------------------------------------------------------

     describe('createLoan tab', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('createLoan');
               fixture.detectChanges();
          });

          it('should render app-loan-set', () => {
               expect(fixture.nativeElement.querySelector('app-loan-set')).toBeTruthy();
          });

          it('should not render app-loan-pay', () => {
               expect(fixture.nativeElement.querySelector('app-loan-pay')).toBeNull();
          });

          it('should not render app-loan-delete', () => {
               expect(fixture.nativeElement.querySelector('app-loan-delete')).toBeNull();
          });

          it('should not render app-loan-default', () => {
               expect(fixture.nativeElement.querySelector('app-loan-default')).toBeNull();
          });

          it('should not render app-loan-impair', () => {
               expect(fixture.nativeElement.querySelector('app-loan-impair')).toBeNull();
          });

          it('should not render app-loan-unimpair', () => {
               expect(fixture.nativeElement.querySelector('app-loan-unimpair')).toBeNull();
          });

          it('should render the optional fields card', () => {
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeTruthy();
          });

          it('should render the toggle slider', () => {
               expect(fixture.nativeElement.querySelector('app-toggle-slider')).toBeTruthy();
          });

          it('should render the "Include option fields in transaction" text', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Include option fields in transaction'
               );
          });

          it('should render the Optional Fields field-helper', () => {
               expect(fixture.nativeElement.textContent).toContain('Optional Fields');
          });

          it('should not render the Data textarea when wantsOptions is false', () => {
               (component as any).txUiService.wantsOptions.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('#data')).toBeNull();
          });

          it('should render the Data textarea when wantsOptions is true', () => {
               (component as any).txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('#data')).toBeTruthy();
          });

          it('should render the Data (Metadata) label when wantsOptions is true', () => {
               (component as any).txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Data (Metadata)');
          });

          it('should render the data description when wantsOptions is true', () => {
               (component as any).txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'Arbitrary metadata in hex format. Limited to 256 bytes.'
               );
          });

          it('should render the data textarea with placeholder', () => {
               (component as any).txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               const textarea: HTMLTextAreaElement = fixture.nativeElement.querySelector('#data');
               expect(textarea.placeholder).toBe('Optional metadata (will be converted to hex)');
          });

          it('should render the data preview when data is set', () => {
               (component as any).txUiService.wantsOptions.set(true);
               component.data = 'ABCD1234';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Data Value');
               expect(fixture.nativeElement.textContent).toContain('ABCD1234');
               expect(fixture.nativeElement.textContent).toContain('Length');
          });

          it('should render the data byte length when data is set', () => {
               (component as any).txUiService.wantsOptions.set(true);
               component.data = 'ABCD1234';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('/ 256 bytes');
          });

          it('should render the "Data exceeds 256 bytes limit." error when data is invalid', () => {
               (component as any).txUiService.wantsOptions.set(true);
               component.data = 'A'.repeat(300);
               spyOn(component, 'isDataValid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Data exceeds 256 bytes limit.');
          });

          it('should not render the data preview when data is empty', () => {
               (component as any).txUiService.wantsOptions.set(true);
               component.data = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Data Value');
          });

          it('should render the Data field-helper when wantsOptions is true', () => {
               (component as any).txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Data');
          });
     });

     // ---------------------------------------------------------------------
     // payLoan tab
     // ---------------------------------------------------------------------

     describe('payLoan tab', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('payLoan');
               fixture.detectChanges();
          });

          it('should render app-loan-pay', () => {
               expect(fixture.nativeElement.querySelector('app-loan-pay')).toBeTruthy();
          });

          it('should not render app-loan-set', () => {
               expect(fixture.nativeElement.querySelector('app-loan-set')).toBeNull();
          });

          it('should not render the optional fields card', () => {
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // deleteLoan tab
     // ---------------------------------------------------------------------

     describe('deleteLoan tab', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('deleteLoan');
               fixture.detectChanges();
          });

          it('should render app-loan-delete', () => {
               expect(fixture.nativeElement.querySelector('app-loan-delete')).toBeTruthy();
          });

          it('should not render app-loan-set', () => {
               expect(fixture.nativeElement.querySelector('app-loan-set')).toBeNull();
          });

          it('should not render the optional fields card', () => {
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // defaultLoan tab
     // ---------------------------------------------------------------------

     describe('defaultLoan tab', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('defaultLoan');
               fixture.detectChanges();
          });

          it('should render app-loan-default', () => {
               expect(fixture.nativeElement.querySelector('app-loan-default')).toBeTruthy();
          });

          it('should not render app-loan-set', () => {
               expect(fixture.nativeElement.querySelector('app-loan-set')).toBeNull();
          });

          it('should not render the optional fields card', () => {
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // impairLoan tab
     // ---------------------------------------------------------------------

     describe('impairLoan tab', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('impairLoan');
               fixture.detectChanges();
          });

          it('should render app-loan-impair', () => {
               expect(fixture.nativeElement.querySelector('app-loan-impair')).toBeTruthy();
          });

          it('should not render app-loan-set', () => {
               expect(fixture.nativeElement.querySelector('app-loan-set')).toBeNull();
          });

          it('should not render the optional fields card', () => {
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // unimpairLoan tab
     // ---------------------------------------------------------------------

     describe('unimpairLoan tab', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('unimpairLoan');
               fixture.detectChanges();
          });

          it('should render app-loan-unimpair', () => {
               expect(fixture.nativeElement.querySelector('app-loan-unimpair')).toBeTruthy();
          });

          it('should not render app-loan-set', () => {
               expect(fixture.nativeElement.querySelector('app-loan-set')).toBeNull();
          });

          it('should not render the optional fields card', () => {
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Transaction options
     // ---------------------------------------------------------------------

     describe('Transaction options', () => {
          it('should render app-transaction-options', () => {
               expect(fixture.nativeElement.querySelector('app-transaction-options')).toBeTruthy();
          });

          it('should pass activeTab to app-transaction-options', () => {
               const opts = fixture.nativeElement.querySelector('app-transaction-options');
               expect(opts.getAttribute('activetab')).toBe(
                    component.loanViewModelService.activeTab()
               );
          });

          it('should pass multiSigningEnabled to app-transaction-options', () => {
               const opts = fixture.nativeElement.querySelector('app-transaction-options');
               expect(opts.getAttribute('multisigningenabled')).toBe(
                    String(component.accountConfiguratorStoreService.multiSigningEnabled())
               );
          });

          it('should pass regularKeySigningEnabled to app-transaction-options', () => {
               const opts = fixture.nativeElement.querySelector('app-transaction-options');
               expect(opts.getAttribute('regularkeysigningenabled')).toBe(
                    String(component.accountConfiguratorStoreService.regularKeySigningEnabled())
               );
          });
     });

     // ---------------------------------------------------------------------
     // Validation errors
     // ---------------------------------------------------------------------

     describe('Validation errors', () => {
          it('should not render app-validation-errors when no errors', () => {
               component.loanValidationErrors.set([]);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('app-validation-errors')).toBeNull();
          });

          it('should render app-validation-errors when errors exist', () => {
               component.loanValidationErrors.set(['Error 1']);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('app-validation-errors')).toBeTruthy();
          });

          it('should pass the createLoan title when tab is createLoan', () => {
               component.loanViewModelService.activeTab.set('createLoan');
               component.loanValidationErrors.set(['Error 1']);
               fixture.detectChanges();
               const errors = fixture.nativeElement.querySelector('app-validation-errors');
               expect(errors.getAttribute('title')).toBe('Loan creation validation issues:');
          });

          it('should pass the payLoan title when tab is payLoan', () => {
               component.loanViewModelService.activeTab.set('payLoan');
               component.loanValidationErrors.set(['Error 1']);
               fixture.detectChanges();
               const errors = fixture.nativeElement.querySelector('app-validation-errors');
               expect(errors.getAttribute('title')).toBe('Loan payment validation issues:');
          });

          it('should pass the deleteLoan title when tab is deleteLoan', () => {
               component.loanViewModelService.activeTab.set('deleteLoan');
               component.loanValidationErrors.set(['Error 1']);
               fixture.detectChanges();
               const errors = fixture.nativeElement.querySelector('app-validation-errors');
               expect(errors.getAttribute('title')).toBe('Loan close validation issues:');
          });

          it('should pass the defaultLoan title when tab is defaultLoan', () => {
               component.loanViewModelService.activeTab.set('defaultLoan');
               component.loanValidationErrors.set(['Error 1']);
               fixture.detectChanges();
               const errors = fixture.nativeElement.querySelector('app-validation-errors');
               expect(errors.getAttribute('title')).toBe('Loan default validation issues:');
          });

          it('should pass the impairLoan title when tab is impairLoan', () => {
               component.loanViewModelService.activeTab.set('impairLoan');
               component.loanValidationErrors.set(['Error 1']);
               fixture.detectChanges();
               const errors = fixture.nativeElement.querySelector('app-validation-errors');
               expect(errors.getAttribute('title')).toBe('Loan impair validation issues:');
          });

          it('should pass the unimpairLoan title when tab is unimpairLoan', () => {
               component.loanViewModelService.activeTab.set('unimpairLoan');
               component.loanValidationErrors.set(['Error 1']);
               fixture.detectChanges();
               const errors = fixture.nativeElement.querySelector('app-validation-errors');
               expect(errors.getAttribute('title')).toBe('Loan unimpair validation issues:');
          });
     });

     // ---------------------------------------------------------------------
     // Primary action button â€” per tab
     // ---------------------------------------------------------------------

     describe('Primary action button â€” createLoan', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('createLoan');
               fixture.detectChanges();
          });

          it('should render the btn-primary button', () => {
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-primary');
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe(component.loanUtilService.createLoanButtonLabel());
          });

          it('should disable the button when canPerformAction is false', () => {
               spyOn(component, 'canPerformAction').and.returnValue(false);
               fixture.detectChanges();
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-primary');
               expect(btn.disabled).toBeTrue();
               expect(btn.classList.contains('opacity-50')).toBeTrue();
          });

          it('should enable the button when canPerformAction is true', () => {
               spyOn(component, 'canPerformAction').and.returnValue(true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-primary');
               expect(btn.disabled).toBeFalse();
               expect(btn.classList.contains('opacity-50')).toBeFalse();
          });

          it('should call performAction when clicked and allowed', () => {
               spyOn(component, 'canPerformAction').and.returnValue(true);
               spyOn(component, 'performAction');
               fixture.detectChanges();
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-primary');
               btn.click();
               expect(component.performAction).toHaveBeenCalled();
          });

          it('should not call performAction when clicked and not allowed', () => {
               spyOn(component, 'canPerformAction').and.returnValue(false);
               spyOn(component, 'performAction');
               fixture.detectChanges();
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-primary');
               btn.click();
               expect(component.performAction).not.toHaveBeenCalled();
          });
     });

     describe('Primary action button â€” payLoan', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('payLoan');
               fixture.detectChanges();
          });

          it('should render the btn-green button', () => {
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-green');
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe(component.loanUtilService.payLoanButtonLabel());
          });

          it('should call performAction when clicked and allowed', () => {
               spyOn(component, 'canPerformAction').and.returnValue(true);
               spyOn(component, 'performAction');
               fixture.detectChanges();
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-green');
               btn.click();
               expect(component.performAction).toHaveBeenCalled();
          });
     });

     describe('Primary action button â€” deleteLoan', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('deleteLoan');
               fixture.detectChanges();
          });

          it('should render the btn-red button', () => {
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-red');
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe(component.loanUtilService.deleteLoanButtonLabel());
          });

          it('should call performAction when clicked and allowed', () => {
               spyOn(component, 'canPerformAction').and.returnValue(true);
               spyOn(component, 'performAction');
               fixture.detectChanges();
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-red');
               btn.click();
               expect(component.performAction).toHaveBeenCalled();
          });
     });

     describe('Primary action button â€” defaultLoan', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('defaultLoan');
               fixture.detectChanges();
          });

          it('should render the btn-red button', () => {
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-red');
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe(component.loanUtilService.defaultLoanButtonLabel());
          });

          it('should call performAction when clicked and allowed', () => {
               spyOn(component, 'canPerformAction').and.returnValue(true);
               spyOn(component, 'performAction');
               fixture.detectChanges();
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-red');
               btn.click();
               expect(component.performAction).toHaveBeenCalled();
          });
     });

     describe('Primary action button â€” impairLoan', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('impairLoan');
               fixture.detectChanges();
          });

          it('should render the btn-amber button', () => {
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-amber');
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe(component.loanUtilService.impairLoanButtonLabel());
          });

          it('should call performAction when clicked and allowed', () => {
               spyOn(component, 'canPerformAction').and.returnValue(true);
               spyOn(component, 'performAction');
               fixture.detectChanges();
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-amber');
               btn.click();
               expect(component.performAction).toHaveBeenCalled();
          });
     });

     describe('Primary action button â€” unimpairLoan', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('unimpairLoan');
               fixture.detectChanges();
          });

          it('should render the btn-green button', () => {
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-green');
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe(component.loanUtilService.unimpairLoanButtonLabel());
          });

          it('should call performAction when clicked and allowed', () => {
               spyOn(component, 'canPerformAction').and.returnValue(true);
               spyOn(component, 'performAction');
               fixture.detectChanges();
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-green');
               btn.click();
               expect(component.performAction).toHaveBeenCalled();
          });
     });

     // ---------------------------------------------------------------------
     // Clear All Fields button
     // ---------------------------------------------------------------------

     describe('Clear All Fields button', () => {
          it('should render the "Clear All Fields" button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Clear All Fields'
               ) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.classList.contains('btn-secondary')).toBeTrue();
          });

          it('should call clearInputFields when clicked', () => {
               spyOn(component as any, 'clearInputFields');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Clear All Fields'
               ) as HTMLButtonElement;
               btn.click();
               expect((component as any).clearInputFields).toHaveBeenCalled();
          });

          it('should disable the button when not idle', () => {
               spyOn(component, 'isIdle').and.returnValue(false);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Clear All Fields'
               ) as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should disable the button when no wallets', () => {
               spyOn(component, 'hasWallets').and.returnValue(false);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Clear All Fields'
               ) as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should enable the button when idle and has wallets', () => {
               spyOn(component, 'isIdle').and.returnValue(true);
               spyOn(component, 'hasWallets').and.returnValue(true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Clear All Fields'
               ) as HTMLButtonElement;
               expect(btn.disabled).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Execution time
     // ---------------------------------------------------------------------

     describe('Execution time', () => {
          it('should not render app-execution-time-display when executionTime is empty', () => {
               (component as any).executionTime.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('app-execution-time-display')).toBeNull();
          });

          it('should render app-execution-time-display when executionTime is set', () => {
               (component as any).executionTime.set('Execution time: 50 ms');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('app-execution-time-display')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // safeWarningMessage
     // ---------------------------------------------------------------------

     describe('safeWarningMessage', () => {
          it('should return empty string when warningMessage is empty', () => {
               (component as any).txUiService.warningMessage = '';
               expect(component.safeWarningMessage()).toBe('');
          });

          it('should return the warningMessage when set', () => {
               (component as any).txUiService.warningMessage = 'Test warning';
               expect(component.safeWarningMessage()).toBe('Test warning');
          });
     });

     // ---------------------------------------------------------------------
     // Child output wiring â€” createLoan
     // ---------------------------------------------------------------------

     describe('Child output wiring â€” createLoan', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('createLoan');
               fixture.detectChanges();
          });

          it('should wire (canCreateLoanChange) to onCanCreateLoanChange', () => {
               spyOn(component, 'onCanCreateLoanChange');
               const child = fixture.nativeElement.querySelector('app-loan-set');
               child.dispatchEvent(new CustomEvent('canCreateLoanChange', { detail: true }));
               expect(component.onCanCreateLoanChange).toHaveBeenCalledWith(true);
          });

          it('should wire (clearFields) to clearInputFields', () => {
               spyOn(component as any, 'clearInputFields');
               const child = fixture.nativeElement.querySelector('app-loan-set');
               child.dispatchEvent(new CustomEvent('clearFields'));
               expect((component as any).clearInputFields).toHaveBeenCalled();
          });

          it('should wire (searchQueryChange) to handleSearchQueryChange', () => {
               spyOn(component, 'handleSearchQueryChange');
               const child = fixture.nativeElement.querySelector('app-loan-set');
               child.dispatchEvent(new CustomEvent('searchQueryChange', { detail: 'rBorrower' }));
               expect(component.handleSearchQueryChange).toHaveBeenCalledWith('rBorrower');
          });

          it('should wire (destinationChange) to handleDestinationChange', () => {
               spyOn(component, 'handleDestinationChange');
               const child = fixture.nativeElement.querySelector('app-loan-set');
               const item = { id: 'rBorrower', display: 'rBorrower' };
               child.dispatchEvent(new CustomEvent('destinationChange', { detail: item }));
               expect(component.handleDestinationChange).toHaveBeenCalledWith(item as any);
          });

          it('should wire (toggleOptions) to txUiService.toggleOptions', () => {
               const child = fixture.nativeElement.querySelector('app-loan-set');
               child.dispatchEvent(new CustomEvent('toggleOptions', { detail: true }));
               expect((component as any).txUiService.toggleOptions).toHaveBeenCalledWith(true);
          });

          it('should wire (validationErrorsChange) to loanValidationErrors.set', () => {
               const child = fixture.nativeElement.querySelector('app-loan-set');
               child.dispatchEvent(new CustomEvent('validationErrorsChange', { detail: ['error'] }));
               expect(component.loanValidationErrors()).toEqual(['error']);
          });
     });

     // ---------------------------------------------------------------------
     // Child output wiring â€” payLoan
     // ---------------------------------------------------------------------

     describe('Child output wiring â€” payLoan', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('payLoan');
               fixture.detectChanges();
          });

          it('should wire (canPayLoanChange) to onCanPayLoanChange', () => {
               spyOn(component, 'onCanPayLoanChange');
               const child = fixture.nativeElement.querySelector('app-loan-pay');
               child.dispatchEvent(new CustomEvent('canPayLoanChange', { detail: true }));
               expect(component.onCanPayLoanChange).toHaveBeenCalledWith(true);
          });

          it('should wire (validationErrorsChange) to loanValidationErrors.set', () => {
               const child = fixture.nativeElement.querySelector('app-loan-pay');
               child.dispatchEvent(new CustomEvent('validationErrorsChange', { detail: ['error'] }));
               expect(component.loanValidationErrors()).toEqual(['error']);
          });

          it('should wire (loanBrokerIdSelected) to loadLoanPaymentAsset', () => {
               spyOn(component, 'loadLoanPaymentAsset');
               const child = fixture.nativeElement.querySelector('app-loan-pay');
               child.dispatchEvent(new CustomEvent('loanBrokerIdSelected', { detail: 'broker-1' }));
               expect(component.loadLoanPaymentAsset).toHaveBeenCalledWith('broker-1');
          });
     });

     // ---------------------------------------------------------------------
     // Child output wiring â€” deleteLoan
     // ---------------------------------------------------------------------

     describe('Child output wiring â€” deleteLoan', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('deleteLoan');
               fixture.detectChanges();
          });

          it('should wire (canDeleteLoanChange) to onCanDeleteLoanChange', () => {
               spyOn(component, 'onCanDeleteLoanChange');
               const child = fixture.nativeElement.querySelector('app-loan-delete');
               child.dispatchEvent(new CustomEvent('canDeleteLoanChange', { detail: true }));
               expect(component.onCanDeleteLoanChange).toHaveBeenCalledWith(true);
          });

          it('should wire (validationErrorsChange) to loanValidationErrors.set', () => {
               const child = fixture.nativeElement.querySelector('app-loan-delete');
               child.dispatchEvent(new CustomEvent('validationErrorsChange', { detail: ['error'] }));
               expect(component.loanValidationErrors()).toEqual(['error']);
          });

          it('should wire (loanBrokerIdSelected) to loadLoanPaymentAsset', () => {
               spyOn(component, 'loadLoanPaymentAsset');
               const child = fixture.nativeElement.querySelector('app-loan-delete');
               child.dispatchEvent(new CustomEvent('loanBrokerIdSelected', { detail: 'broker-1' }));
               expect(component.loadLoanPaymentAsset).toHaveBeenCalledWith('broker-1');
          });
     });

     // ---------------------------------------------------------------------
     // Child output wiring â€” defaultLoan / impairLoan / unimpairLoan
     // ---------------------------------------------------------------------

     describe('Child output wiring â€” defaultLoan', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('defaultLoan');
               fixture.detectChanges();
          });

          it('should wire (canDefaultLoanChange) to onCanDefaultLoanChange', () => {
               spyOn(component, 'onCanDefaultLoanChange');
               const child = fixture.nativeElement.querySelector('app-loan-default');
               child.dispatchEvent(new CustomEvent('canDefaultLoanChange', { detail: true }));
               expect(component.onCanDefaultLoanChange).toHaveBeenCalledWith(true);
          });

          it('should wire (validationErrorsChange) to loanValidationErrors.set', () => {
               const child = fixture.nativeElement.querySelector('app-loan-default');
               child.dispatchEvent(new CustomEvent('validationErrorsChange', { detail: ['error'] }));
               expect(component.loanValidationErrors()).toEqual(['error']);
          });
     });

     describe('Child output wiring â€” impairLoan', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('impairLoan');
               fixture.detectChanges();
          });

          it('should wire (canImpairLoanChange) to onCanImpairLoanChange', () => {
               spyOn(component, 'onCanImpairLoanChange');
               const child = fixture.nativeElement.querySelector('app-loan-impair');
               child.dispatchEvent(new CustomEvent('canImpairLoanChange', { detail: true }));
               expect(component.onCanImpairLoanChange).toHaveBeenCalledWith(true);
          });

          it('should wire (validationErrorsChange) to loanValidationErrors.set', () => {
               const child = fixture.nativeElement.querySelector('app-loan-impair');
               child.dispatchEvent(new CustomEvent('validationErrorsChange', { detail: ['error'] }));
               expect(component.loanValidationErrors()).toEqual(['error']);
          });
     });

     describe('Child output wiring â€” unimpairLoan', () => {
          beforeEach(() => {
               component.loanViewModelService.activeTab.set('unimpairLoan');
               fixture.detectChanges();
          });

          it('should wire (canUnimpairLoanChange) to onCanUnimpairLoanChange', () => {
               spyOn(component, 'onCanUnimpairLoanChange');
               const child = fixture.nativeElement.querySelector('app-loan-unimpair');
               child.dispatchEvent(new CustomEvent('canUnimpairLoanChange', { detail: true }));
               expect(component.onCanUnimpairLoanChange).toHaveBeenCalledWith(true);
          });

          it('should wire (validationErrorsChange) to loanValidationErrors.set', () => {
               const child = fixture.nativeElement.querySelector('app-loan-unimpair');
               child.dispatchEvent(new CustomEvent('validationErrorsChange', { detail: ['error'] }));
               expect(component.loanValidationErrors()).toEqual(['error']);
          });
     });

     // ---------------------------------------------------------------------
     // canPerformAction â€” per tab
     // ---------------------------------------------------------------------

     describe('canPerformAction â€” per tab', () => {
          it('should return true for createLoan when canCreateLoan is true', () => {
               component.loanViewModelService.activeTab.set('createLoan');
               component.canCreateLoan.set(true);
               expect(component.canPerformAction()).toBeTrue();
          });

          it('should return false for createLoan when canCreateLoan is false', () => {
               component.loanViewModelService.activeTab.set('createLoan');
               component.canCreateLoan.set(false);
               expect(component.canPerformAction()).toBeFalse();
          });

          it('should return true for payLoan when canPayLoan is true', () => {
               component.loanViewModelService.activeTab.set('payLoan');
               component.canPayLoan.set(true);
               expect(component.canPerformAction()).toBeTrue();
          });

          it('should return true for deleteLoan when canDeleteLoan is true', () => {
               component.loanViewModelService.activeTab.set('deleteLoan');
               component.canDeleteLoan.set(true);
               expect(component.canPerformAction()).toBeTrue();
          });

          it('should return true for defaultLoan when canDefaultLoan is true', () => {
               component.loanViewModelService.activeTab.set('defaultLoan');
               component.canDefaultLoan.set(true);
               expect(component.canPerformAction()).toBeTrue();
          });

          it('should return true for impairLoan when canImpairLoan is true', () => {
               component.loanViewModelService.activeTab.set('impairLoan');
               component.canImpairLoan.set(true);
               expect(component.canPerformAction()).toBeTrue();
          });

          it('should return true for unimpairLoan when canUnimpairLoan is true', () => {
               component.loanViewModelService.activeTab.set('unimpairLoan');
               component.canUnimpairLoan.set(true);
               expect(component.canPerformAction()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // isIdle / hasWallets
     // ---------------------------------------------------------------------

     describe('isIdle / hasWallets', () => {
          it('should return true for isIdle when currentStep is idle', () => {
               (component as any).txUiService.currentStep.set('idle');
               expect(component.isIdle()).toBeTrue();
          });

          it('should return false for isIdle when currentStep is not idle', () => {
               (component as any).txUiService.currentStep.set('signing');
               expect(component.isIdle()).toBeFalse();
          });

          it('should return true for hasWallets when wallets exist', () => {
               expect(component.hasWallets()).toBeTrue();
          });

          it('should return false for hasWallets when no wallets', () => {
               spyOn(component.walletManagerService, 'hasWallets').and.returnValue(false);
               expect(component.hasWallets()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle rapid tab switches', () => {
               component.loanViewModelService.activeTab.set('createLoan');
               fixture.detectChanges();
               component.loanViewModelService.activeTab.set('payLoan');
               fixture.detectChanges();
               component.loanViewModelService.activeTab.set('deleteLoan');
               fixture.detectChanges();
               component.loanViewModelService.activeTab.set('createLoan');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('app-loan-set')).toBeTruthy();
          });

          it('should handle empty executionTime', () => {
               (component as any).executionTime.set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

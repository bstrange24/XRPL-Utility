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
});

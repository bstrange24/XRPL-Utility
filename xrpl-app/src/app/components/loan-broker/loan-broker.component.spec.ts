import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LoanBrokerComponent } from './loan-broker.component';
import { provideRouter } from '@angular/router';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LoanBrokerComponent', () => {
  let component: LoanBrokerComponent;
  let fixture: ComponentFixture<LoanBrokerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoanBrokerComponent],
      providers: [
        provideRouter([]),
        { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LoanBrokerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps loan management actions off the Broker tab list', () => {
    const tabKeys = component.tabs.map(tab => tab.key);
    expect(tabKeys).not.toContain('defaultLoan');
    expect(tabKeys).not.toContain('impairLoan');
    expect(tabKeys).not.toContain('unimpairLoan');
  });

  it('does not refresh the ledger solely when a Broker tab changes', async () => {
    spyOn(component, 'getLoanBroker').and.resolveTo();
    await component.setTab('modifyBroker');
    expect(component.loanBrokerViewModelService.activeTab()).toBe('modifyBroker');
    expect(component.getLoanBroker).not.toHaveBeenCalled();
  });

  it('renders the requested Clear All Fields action label', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Clear All Fields');
  });
});

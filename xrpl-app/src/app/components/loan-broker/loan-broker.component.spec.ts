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
});

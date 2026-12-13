import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LoanDefaultComponent } from './loan-default.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LoanDefaultComponent', () => {
  let component: LoanDefaultComponent;
  let fixture: ComponentFixture<LoanDefaultComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoanDefaultComponent],
      providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LoanDefaultComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LoanImpairComponent } from './loan-impair.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LoanImpairComponent', () => {
  let component: LoanImpairComponent;
  let fixture: ComponentFixture<LoanImpairComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoanImpairComponent],
      providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LoanImpairComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LoanUnimpairComponent } from './loan-unimpair.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LoanUnimpairComponent', () => {
  let component: LoanUnimpairComponent;
  let fixture: ComponentFixture<LoanUnimpairComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoanUnimpairComponent],
      providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LoanUnimpairComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

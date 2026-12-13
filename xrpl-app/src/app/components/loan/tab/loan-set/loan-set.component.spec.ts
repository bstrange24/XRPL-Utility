import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LoanSetComponent } from './loan-set.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LoanSetComponent', () => {
     let component: LoanSetComponent;
     let fixture: ComponentFixture<LoanSetComponent>;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [LoanSetComponent],
               providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }],
          }).compileComponents();

          fixture = TestBed.createComponent(LoanSetComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });
});

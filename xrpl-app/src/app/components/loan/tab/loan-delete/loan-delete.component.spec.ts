import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LoanDeleteComponent } from './loan-delete.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LoanDeleteComponent', () => {
     let component: LoanDeleteComponent;
     let fixture: ComponentFixture<LoanDeleteComponent>;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [LoanDeleteComponent],
               providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }],
          }).compileComponents();

          fixture = TestBed.createComponent(LoanDeleteComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });
});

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
});

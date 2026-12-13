import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Minus, LUCIDE_ICONS, LucideIconProvider } from 'lucide-angular';

import { DelegateClearComponent } from './delegate-clear.component';

describe('DelegateClearComponent', () => {
     let component: DelegateClearComponent;
     let fixture: ComponentFixture<DelegateClearComponent>;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [DelegateClearComponent],
               providers: [
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider({ Minus }), multi: true },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(DelegateClearComponent);
          component = fixture.componentInstance;
          fixture.componentRef.setInput('delegations', []);
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });
});

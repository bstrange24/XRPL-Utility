import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LoanManageComponent } from './loan-manage.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LendingManageComponent', () => {
     let component: LoanManageComponent;
     let fixture: ComponentFixture<LoanManageComponent>;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [LoanManageComponent],
               providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }],
          }).compileComponents();

          fixture = TestBed.createComponent(LoanManageComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });
});

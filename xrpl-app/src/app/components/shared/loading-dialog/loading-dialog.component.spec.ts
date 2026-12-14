import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { LoadingDialogComponent } from './loading-dialog.component';

describe('LoadingDialogComponent', () => {
     let fixture: ComponentFixture<LoadingDialogComponent>;
     let component: LoadingDialogComponent;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [LoadingDialogComponent],
               providers: [
                    {
                         provide: MAT_DIALOG_DATA,
                         useValue: { title: 'Loading transaction', message: 'Please wait while the transaction is prepared.' },
                    },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(LoadingDialogComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should expose injected title and message', () => {
          expect(component.data.title).toBe('Loading transaction');
          expect(component.data.message).toContain('Please wait');
     });

     it('should render title and message', () => {
          expect(fixture.nativeElement.textContent).toContain('Loading transaction');
          expect(fixture.nativeElement.textContent).toContain('Please wait');
     });
});

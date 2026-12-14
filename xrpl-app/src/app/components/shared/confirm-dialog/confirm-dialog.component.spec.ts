import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmDialogComponent } from './confirm-dialog.component';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('ConfirmDialogComponent', () => {
  let component: ConfirmDialogComponent;
  let fixture: ComponentFixture<ConfirmDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmDialogComponent],
      providers: [
        { provide: MatDialogRef, useValue: { close: jasmine.createSpy('close') } },
        { provide: MAT_DIALOG_DATA, useValue: { title: 'Confirm', message: 'Are you sure?' } },
        { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ConfirmDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('closes with confirmation and cancellation values', () => {
    const dialogRef = TestBed.inject(MatDialogRef);
    component.onConfirm();
    component.onCancel();
    expect(dialogRef.close).toHaveBeenCalledWith(true);
    expect(dialogRef.close).toHaveBeenCalledWith(false);
  });
});

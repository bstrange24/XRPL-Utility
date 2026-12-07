import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
     selector: 'app-loading-dialog',
     standalone: true,
     imports: [CommonModule, MatDialogModule, MatProgressSpinnerModule],
     templateUrl: './loading-dialog.component.html',
     styleUrl: './loading-dialog.component.css',
})
export class LoadingDialogComponent {
     constructor(@Inject(MAT_DIALOG_DATA) public data: { title: string; message: string }) {}
}

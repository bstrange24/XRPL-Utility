import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, inject, input, output, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

export interface WorkspaceSelectOption {
     id: string;
     display: string;
}

@Component({
     selector: 'app-workspace-select',
     standalone: true,
     imports: [LucideAngularModule],
     templateUrl: './workspace-select.component.html',
     styleUrl: './workspace-select.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkspaceSelectComponent {
     private readonly elementRef = inject(ElementRef<HTMLElement>);

     readonly controlId = input.required<string>();
     readonly options = input.required<WorkspaceSelectOption[]>();
     readonly value = input.required<string>();
     readonly ariaLabel = input<string>('');
     readonly disabled = input(false);
     readonly valueChange = output<string>();
     readonly open = signal(false);
     readonly selected = computed(() => this.options().find(option => option.id === this.value()) ?? null);

     @HostListener('document:click', ['$event'])
     onDocumentClick(event: MouseEvent): void {
          if (!this.elementRef.nativeElement.contains(event.target as Node)) {
               this.open.set(false);
          }
     }

     toggle(): void {
          if (!this.disabled()) this.open.update(value => !value);
     }

     select(id: string): void {
          this.valueChange.emit(id);
          this.open.set(false);
     }

     close(): void {
          this.open.set(false);
     }
}

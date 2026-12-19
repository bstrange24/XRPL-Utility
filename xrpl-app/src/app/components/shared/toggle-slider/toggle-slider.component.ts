import { Component, Input, Output, EventEmitter } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

@Component({
     selector: 'app-toggle-slider',
     imports: [LucideAngularModule],
     templateUrl: './toggle-slider.component.html',
     styleUrl: './toggle-slider.component.css',
})
export class ToggleSliderComponent {
     @Input() checked = false;
     @Input() disabled = false;
     @Input() iconName = '';
     @Output() checkedChange = new EventEmitter<boolean>();

     onChange(event: Event) {
          const target = event.target as HTMLInputElement;
          if (this.disabled) {
               event.preventDefault();
               return;
          }
          this.checkedChange.emit(target.checked);
     }
}

import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { FieldHelperComponent } from '../field-helper/field-helper.component';

@Component({
     selector: 'app-field-help',
     standalone: true,
     imports: [NgIcon, FieldHelperComponent],
     templateUrl: './field-help.component.html',
     styleUrl: './field-help.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldHelpComponent {
     readonly title = input.required<string>();
     readonly items = input.required<string[]>();
     readonly show = signal(false);

     toggle(): void {
          this.show.update(value => !value);
     }
}

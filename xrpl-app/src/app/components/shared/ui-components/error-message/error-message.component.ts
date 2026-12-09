import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

@Component({
     selector: 'app-error-message',
     imports: [NgIcon],
     templateUrl: './error-message.component.html',
     styleUrl: './error-message.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorMessageComponent {
     @Input() errorMessage?: string;
}

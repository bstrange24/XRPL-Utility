import { ChangeDetectionStrategy, Component, input, output, TemplateRef } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { animation, expandCollapse } from '../../../../../services/utils/animations/animations.service';
import { inject } from '@angular/core';
import { ThemeService } from '../../../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
     selector: 'app-summary-container',
     standalone: true,
     imports: [NgIcon, LucideAngularModule],
     // animations: [animation, expandCollapse],
     templateUrl: './summary-container.component.html',
     styleUrl: './summary-container.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SummaryContainerComponent {
     private readonly themeService = inject(ThemeService);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });
     // Core inputs
     walletName = input<string>('');
     summaryText = input<string | null>(null);
     itemCount = input<number>(0);
     loading = input<boolean>(false);

     // Optional features
     links = input<string | null>(null);
     showExpandButton = input<boolean>(true);
     buttonLabel = input<string>('items');
     emptyStateMessage = input<string>('No items found.');
     emptyStateSubMessage = input<string>('');
     variant = input<'blue' | 'green'>('blue');

     // Expansion state
     infoPanelExpanded = input<boolean>();
     toggleInfoPanel = output<void>();

     // Custom header template
     headerContent = input<TemplateRef<any> | null>(null);
}

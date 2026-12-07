import { Component, inject, Input, OnChanges, OnInit } from '@angular/core';
import { KeyDetail, ParsedTransactionResult, TransactionParserService } from '../../../services/transaction-parser/transaction-parser.service';
import { CommonModule } from '@angular/common';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { ToastService } from '../../../services/utils/toast/toast.service';
import { AppConstants } from '../../../core/app.constants';
import { ThemeService } from '../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
     selector: 'app-transaction-results',
     standalone: true,
     imports: [CommonModule, NgIcon, LucideAngularModule],
     templateUrl: './transaction-results.component.html',
     styleUrl: './transaction-results.component.css',
})
export class TransactionResultsComponent implements OnInit, OnChanges {
     public readonly parser = inject(TransactionParserService);
     public readonly toastService = inject(ToastService);
     private readonly themeService = inject(ThemeService);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });

     @Input() resultData: any;
     @Input() explorerUrl: string = '';

     parsedResult: ParsedTransactionResult | null = null;
     showAffectedAccounts = false;
     showRawData = false;

     get keyDetailGroups(): Array<{ title: string; details: KeyDetail[] }> {
          if (!this.parsedResult) return [];

          const groups = [
               { title: 'Participants', details: [] as KeyDetail[] },
               { title: 'Amounts & assets', details: [] as KeyDetail[] },
               { title: 'Other details', details: [] as KeyDetail[] },
          ];

          for (const detail of this.parsedResult.keyDetails) {
               const label = detail.label.toLowerCase();
               const group = !/sequence/.test(label) && /sender|receiver|destination|account|owner|issuer|buyer|seller|source|recipient|signer/.test(label)
                    ? groups[0]
                    : /amount|fee|currency|asset|price|limit|balance|rate|cost|xrp|token/.test(label)
                         ? groups[1]
                         : groups[2];
               group.details.push(detail);
          }

          return groups.filter(group => group.details.length > 0);
     }

     formatDetailLabel(label: string | null | undefined): string {
          if (!label) return 'Unknown';

          const words = label
               .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
               .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
               .replace(/[_-]+/g, ' ')
               .trim()
               .split(/\s+/);
          const isAllCaps = label === label.toUpperCase();

          return words
               .map(word => isAllCaps ? word.toLowerCase() : word.length > 1 && word === word.toUpperCase() ? word : word.toLowerCase())
               .map(word => word.charAt(0).toUpperCase() + word.slice(1))
               .join(' ');
     }

     constructor() {}

     ngOnInit() {
          this.parseResult();
     }

     ngOnChanges() {
          this.parseResult();
     }

     private parseResult() {
          if (this.resultData) {
               this.parsedResult = this.parser.parse(this.resultData, this.explorerUrl);
          }
     }

     shortenHash(hash: string): string {
          if (!hash) return '';
          return `${hash.slice(0, 8)}...${hash.slice(-8)}`;
     }

     copyRawData() {
          if (this.parsedResult?.rawData) {
               navigator.clipboard.writeText(JSON.stringify(this.parsedResult.rawData, null, 2));
               this.toastService.success('Raw data copied to clipboard!', AppConstants.TOAST.INFO);
          }
     }

     downloadRawData() {
          if (this.parsedResult?.rawData) {
               const json = JSON.stringify(this.parsedResult?.rawData, null, 2);
               const blob = new Blob([json], { type: 'application/json' });
               const url = URL.createObjectURL(blob);
               const a = document.createElement('a');
               a.href = url;
               a.download = `tx-result-${Date.now()}.json`;
               a.click();
               URL.revokeObjectURL(url);
               this.toastService.success('Raw data downloaded!', AppConstants.TOAST.INFO);
          }
     }
}

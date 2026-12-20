import { Component, ElementRef, inject, Input, OnChanges, OnInit, ViewChild } from '@angular/core';
import { KeyDetail, ParsedTransactionResult, TransactionParserService } from '../../../services/transaction-parser/transaction-parser.service';
import { CommonModule } from '@angular/common';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { ToastService } from '../../../services/utils/toast/toast.service';
import { AppConstants } from '../../../core/app.constants';
import { ThemeService } from '../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';

@Component({
     selector: 'app-transaction-results',
     standalone: true,
     imports: [CommonModule, FormsModule, NgIcon, LucideAngularModule],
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
     rawSearchQuery = '';
     rawSearchIndex = 0;

     @ViewChild('rawResponsePre') rawResponsePre?: ElementRef<HTMLPreElement>;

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
               .map(word => (isAllCaps ? word.toLowerCase() : word.length > 1 && word === word.toUpperCase() ? word : word.toLowerCase()))
               .map(word => word.charAt(0).toUpperCase() + word.slice(1))
               .join(' ');
     }

     constructor() {}

     ngOnInit() {
          this.parseResult();
     }

     ngOnChanges() {
          this.rawSearchQuery = '';
          this.rawSearchIndex = 0;
          this.parseResult();
     }

     private parseResult() {
          if (this.resultData) {
               this.parsedResult = this.parser.parse(this.resultData, this.explorerUrl);
          }
     }

     getRawResponseText(): string {
          return this.parsedResult?.rawData ? JSON.stringify(this.parsedResult.rawData, null, 2) : '';
     }

     getRawSearchSegments(): Array<{ text: string; matched: boolean; active: boolean }> {
          const text = this.getRawResponseText();
          const query = this.rawSearchQuery.trim();
          if (!query) return [{ text, matched: false, active: false }];

          const segments: Array<{ text: string; matched: boolean; active: boolean }> = [];
          const lowerText = text.toLowerCase();
          const lowerQuery = query.toLowerCase();
          let from = 0;
          let matchIndex = 0;
          let matchAt = lowerText.indexOf(lowerQuery, from);

          while (matchAt >= 0) {
               if (matchAt > from) segments.push({ text: text.slice(from, matchAt), matched: false, active: false });
               segments.push({ text: text.slice(matchAt, matchAt + query.length), matched: true, active: matchIndex === this.rawSearchIndex });
               matchIndex++;
               from = matchAt + query.length;
               matchAt = lowerText.indexOf(lowerQuery, from);
          }

          if (from < text.length) segments.push({ text: text.slice(from), matched: false, active: false });
          return segments;
     }

     getRawSearchCount(): number {
          const text = this.getRawResponseText();
          const query = this.rawSearchQuery.trim();
          if (!text || !query) return 0;
          let count = 0;
          let index = text.toLowerCase().indexOf(query.toLowerCase());
          while (index >= 0) {
               count++;
               index = text.toLowerCase().indexOf(query.toLowerCase(), index + query.length);
          }
          return count;
     }

     onRawSearchChange(query: string): void {
          this.rawSearchQuery = query;
          this.rawSearchIndex = 0;
          queueMicrotask(() => this.scrollToRawSearchMatch());
     }

     nextRawSearchMatch(): void {
          const count = this.getRawSearchCount();
          if (!count) return;
          this.rawSearchIndex = (this.rawSearchIndex + 1) % count;
          queueMicrotask(() => this.scrollToRawSearchMatch());
     }

     previousRawSearchMatch(): void {
          const count = this.getRawSearchCount();
          if (!count) return;
          this.rawSearchIndex = (this.rawSearchIndex - 1 + count) % count;
          queueMicrotask(() => this.scrollToRawSearchMatch());
     }

     private scrollToRawSearchMatch(): void {
          this.rawResponsePre?.nativeElement.querySelector('mark.raw-search-active')?.scrollIntoView({ block: 'center', inline: 'nearest' });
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

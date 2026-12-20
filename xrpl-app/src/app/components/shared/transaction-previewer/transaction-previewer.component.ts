import { Component, ElementRef, inject, Input, OnChanges, OnInit, ViewChild } from '@angular/core';
import { KeyDetail, ParsedTransactionPreview, TransactionPreviewParserService } from '../../../services/transaction-preview-parser/transaction-preview-parser.service';
import { CommonModule } from '@angular/common';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { ToastService } from '../../../services/utils/toast/toast.service';
import { AppConstants } from '../../../core/app.constants';
import { ThemeService } from '../../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';

@Component({
     selector: 'app-transaction-previewer',
     standalone: true,
     imports: [CommonModule, FormsModule, NgIcon, LucideAngularModule],
     templateUrl: './transaction-previewer.component.html',
     styleUrl: './transaction-previewer.component.css',
})
export class TransactionPreviewerComponent implements OnInit, OnChanges {
     public readonly parser = inject(TransactionPreviewParserService);
     public readonly toastService = inject(ToastService);
     private readonly themeService = inject(ThemeService);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });

     @Input() transactionData: any;
     @Input() accountInfo?: any;

     parsedPreview: ParsedTransactionPreview | null = null;
     showRawData = false;
     rawSearchQuery = '';
     rawSearchIndex = 0;

     @ViewChild('rawRequestPre') rawRequestPre?: ElementRef<HTMLPreElement>;

     constructor() {}

     ngOnInit() {
          this.parsePreview();
     }

     ngOnChanges() {
          this.rawSearchQuery = '';
          this.rawSearchIndex = 0;
          this.parsePreview();
     }

     private parsePreview() {
          if (this.transactionData) {
               this.parsedPreview = this.parser.parse(this.transactionData, this.accountInfo);
          }
     }

     getRawRequestText(): string {
          return this.parsedPreview?.rawData ? JSON.stringify(this.parsedPreview.rawData, null, 2) : '';
     }

     getRawSearchSegments(): Array<{ text: string; matched: boolean; active: boolean }> {
          const text = this.getRawRequestText();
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
          const text = this.getRawRequestText();
          const query = this.rawSearchQuery.trim();
          if (!text || !query) return 0;
          const lowerText = text.toLowerCase();
          const lowerQuery = query.toLowerCase();
          let count = 0;
          let index = lowerText.indexOf(lowerQuery);
          while (index >= 0) {
               count++;
               index = lowerText.indexOf(lowerQuery, index + query.length);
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
          this.rawRequestPre?.nativeElement.querySelector('mark.raw-search-active')?.scrollIntoView({ block: 'center', inline: 'nearest' });
     }

     getIconForType(transactionType: string): string {
          console.log(transactionType);
          const icons: Record<string, string> = {
               Payment: '💸',
               OfferCreate: '📈',
               OfferCancel: '🗑️',
               AccountSet: '⚙️',
               TrustSet: '🤝',
               EscrowCreate: '🔒',
               EscrowFinish: '🔓',
               EscrowCancel: '🚫',
               PaymentChannelCreate: '📡',
               PaymentChannelClaim: '💵',
               PaymentChannelFund: '💰',
               SignerListSet: '✍️',
               NFTokenMint: '🎨',
               NFTokenBurn: '🔥',
               NFTokenCreateOffer: '💲',
               NFTokenAcceptOffer: '✅',
               NFTokenCancelOffer: '❌',
               PermissionedDomainCreate: '🏛️',
               PermissionedDomainSet: '📝',
               PermissionedDomainDelete: '🗑️',
               DidSet: '🆔',
               DidDelete: '❌',
          };
          return icons[transactionType] || '📄';
     }

     copyRawData() {
          if (this.parsedPreview?.rawData) {
               navigator.clipboard.writeText(JSON.stringify(this.parsedPreview.rawData, null, 2));
               this.toastService.success('Raw data copied to clipboard!', AppConstants.TOAST.INFO);
          }
     }

     downloadRawData() {
          if (this.parsedPreview?.rawData) {
               const json = JSON.stringify(this.parsedPreview.rawData, null, 2);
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

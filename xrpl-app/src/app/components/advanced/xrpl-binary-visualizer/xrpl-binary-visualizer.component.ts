import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIconComponent } from '@ng-icons/core';
import * as xrpl from 'xrpl';
import { decodeLedgerData } from 'ripple-binary-codec';

interface TreeRow {
     depth: number;
     key: string;
     type: string;
     value: string;
}

@Component({
     selector: 'app-xrpl-binary-visualizer',
     standalone: true,
     imports: [CommonModule, FormsModule, NgIconComponent],
     templateUrl: './xrpl-binary-visualizer.component.html',
     styleUrl: './xrpl-binary-visualizer.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class XrplBinaryVisualizerComponent {
     mode: 'decode' | 'encode' = 'decode';
     input = '';
     readonly decodePlaceholder = 'Paste transaction, ledger entry, ledger header, or STObject hex...';
     readonly encodePlaceholder = 'Enter an STObject JSON object, for example: {"TransactionType":"Payment","Account":"rExample"}';
     readonly rows = signal<TreeRow[]>([]);
     readonly jsonOutput = signal('');
     readonly encodedHex = signal('');
     readonly error = signal('');
     readonly byteCount = signal(0);

     setMode(mode: 'decode' | 'encode'): void {
          this.mode = mode;
          this.error.set('');
     }

     process(): void {
          this.error.set('');
          this.rows.set([]);
          this.jsonOutput.set('');
          this.encodedHex.set('');
          const source = this.input.trim();
          if (!source) return;

          if (this.mode === 'decode') {
               const hex = source.replace(/[\s-]/g, '');
               if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length % 2 !== 0) {
                    this.error.set('Enter a valid, even-length hexadecimal STObject or transaction blob.');
                    return;
               }
               this.byteCount.set(hex.length / 2);
               try {
                    const decoded = xrpl.decode(hex);
                    this.renderDecoded(decoded);
               } catch (transactionError) {
                    try {
                         const decoded = decodeLedgerData(hex);
                         this.renderDecoded(decoded);
                    } catch {
                         this.error.set(`Unable to decode this XRPL binary object: ${this.getErrorMessage(transactionError)}`);
                    }
               }
          } else {
               try {
                    const parsed = JSON.parse(source);
                    const hex = xrpl.encode(parsed);
                    this.encodedHex.set(hex);
                    this.jsonOutput.set(JSON.stringify(parsed, null, 2));
                    this.byteCount.set(hex.length / 2);
               } catch (error) {
                    this.error.set(`Unable to encode this STObject: ${this.getErrorMessage(error)}`);
               }
          }
     }

     private renderDecoded(value: unknown): void {
          const formatted = JSON.stringify(value, null, 2);
          this.jsonOutput.set(formatted);
          const rows: TreeRow[] = [];
          this.flatten(value, '$', 0, rows);
          this.rows.set(rows);
     }

     private flatten(value: unknown, key: string, depth: number, rows: TreeRow[]): void {
          if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
               rows.push({ depth, key, type: 'Object', value: '' });
               for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
                    this.flatten(childValue, childKey, depth + 1, rows);
               }
               return;
          }
          if (Array.isArray(value)) {
               rows.push({ depth, key, type: `Array (${value.length})`, value: '' });
               value.forEach((item, index) => this.flatten(item, `[${index}]`, depth + 1, rows));
               return;
          }
          let display = String(value);
          let type = value === null ? 'null' : typeof value;
          if (typeof value === 'string' && /^[0-9A-Fa-f]{16,}$/.test(value)) type = 'Hex';
          if (typeof value === 'string' && /^r[1-9A-HJ-NP-Za-km-z]{20,}$/.test(value)) type = 'Address';
          if (typeof value === 'number') display = value.toLocaleString('en-US');
          rows.push({ depth, key, type, value: display });
     }

     clear(): void {
          this.input = '';
          this.rows.set([]);
          this.jsonOutput.set('');
          this.encodedHex.set('');
          this.error.set('');
          this.byteCount.set(0);
     }

     async copy(value: string): Promise<void> {
          await navigator.clipboard?.writeText(value);
     }

     private getErrorMessage(error: unknown): string {
          return error instanceof Error ? error.message : String(error);
     }
}

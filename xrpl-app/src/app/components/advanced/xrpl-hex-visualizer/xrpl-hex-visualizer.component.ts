import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIconComponent } from '@ng-icons/core';
import * as xrpl from 'xrpl';

interface HexField {
     label: string;
     value: string;
}

@Component({
     selector: 'app-xrpl-hex-visualizer',
     standalone: true,
     imports: [CommonModule, FormsModule, NgIconComponent],
     templateUrl: './xrpl-hex-visualizer.component.html',
     styleUrl: './xrpl-hex-visualizer.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class XrplHexVisualizerComponent {
     hexInput = '';
     readonly fields = signal<HexField[]>([]);
     readonly error = signal('');
     readonly bytesCount = signal(0);

     convert(): void {
          this.error.set('');
          if (this.hexInput.trim() && !/^[0-9a-fA-F\s-]+$/.test(this.hexInput)) {
               this.error.set('Input contains characters that are not hexadecimal.');
               this.fields.set([]);
               this.bytesCount.set(0);
               return;
          }
          const normalized = this.hexInput.replace(/[\s-]/g, '');
          if (!normalized) {
               this.fields.set([]);
               this.bytesCount.set(0);
               return;
          }
          if (normalized.length % 2 !== 0) {
               this.error.set('Hex input must contain an even number of characters.');
               this.fields.set([]);
               this.bytesCount.set(0);
               return;
          }
          if (!/^[0-9a-fA-F]+$/.test(normalized)) {
               this.error.set('Input contains characters that are not hexadecimal.');
               return;
          }

          const bytes = new Uint8Array(normalized.match(/.{2}/g)!.map(pair => parseInt(pair, 16)));
          this.bytesCount.set(bytes.length);
          let text = '';
          try {
               text = xrpl.convertHexToString(normalized);
          } catch {
               text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
          }
          const printable = text.replace(/\0/g, '').trim();
          const utf8 = text;
          const binary = Array.from(bytes)
               .map(byte => byte.toString(2).padStart(8, '0'))
               .join(' ');
          const decimal = Array.from(bytes)
               .map(byte => byte.toString(10))
               .join(' ');
          let base64 = '';
          try {
               base64 = btoa(String.fromCharCode(...bytes));
          } catch {
               base64 = '';
          }
          const fields: HexField[] = [
               { label: 'Normalized HEX', value: normalized.toUpperCase() },
               { label: 'Lowercase HEX', value: normalized.toLowerCase() },
               { label: 'UTF-8 Text', value: printable || '(No printable text)' },
               { label: 'Bytes', value: decimal },
               { label: 'Binary', value: binary },
               { label: 'Base64', value: base64 || '(Too large to encode in this view)' },
               { label: 'Big-endian integer', value: BigInt('0x' + normalized || '0').toString(10) },
          ];
          if (bytes.length === 20) {
               try {
                    fields.push({ label: 'XRPL Classic Address', value: xrpl.encodeAccountID(bytes) });
               } catch {
                    // Account ID conversion is only valid for 20-byte values.
               }
          }
          if (bytes.length === 20 || bytes.length === 40) {
               fields.push({ label: 'XRPL Hex string', value: normalized.toUpperCase() });
          }
          this.fields.set(fields);
     }

     clear(): void {
          this.hexInput = '';
          this.fields.set([]);
          this.error.set('');
          this.bytesCount.set(0);
     }

     async copy(value: string): Promise<void> {
          await navigator.clipboard?.writeText(value);
     }
}

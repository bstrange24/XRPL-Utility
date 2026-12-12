import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIconComponent } from '@ng-icons/core';

@Component({
     selector: 'app-create-liquidity',
     standalone: true,
     imports: [CommonModule, FormsModule, NgIconComponent],
     templateUrl: './create-liquidity.component.html',
     styleUrl: './create-liquidity.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateLiquidityComponent {
     net = 'devnet';
     netPreset = 'devnet';
     customNetwork = '';
     customNetworks: string[] = [];

     // Changed from strings to an array of strings to hold our chips
     recipients: string[] = [];

     // Combobox state
     readonly walletQuery = signal('');
     readonly suggestionsOpen = signal(false);
     private el = inject(ElementRef);

     currency = '';
     steps = 5;
     base = 5;
     midPrice = 1.1;
     spread = 20;
     minPrice = 0.05;
     maxPrice = 2.1;
     fund = '';
     trust = false;
     issue = false;
     buy = false;
     sell = false;
     cancel = false;
     reset = false;
     report = false;
     reportFormat = 'table';
     reportDepth = 15;
     dryRun = false;
     help = false;

     readonly running = signal(false);
     readonly output = signal('');
     readonly error = signal('');
     @ViewChild('liquidityOutput') liquidityOutput?: ElementRef<HTMLPreElement>;

     /** Close the menu on outside click */
     @HostListener('document:click', ['$event'])
     onDocumentClick(event: MouseEvent): void {
          if (!this.el.nativeElement.contains(event.target)) {
               this.suggestionsOpen.set(false);
          }
     }

     constructor() {
          try {
               const stored = JSON.parse(localStorage.getItem('liquidityCustomNetworks') || '[]');
               if (Array.isArray(stored)) {
                    this.customNetworks = stored.filter((value): value is string => typeof value === 'string');
               }
          } catch {
               this.customNetworks = [];
          }
     }

     onNetworkPresetChange(value: string): void {
          this.netPreset = value;
          if (value === 'devnet') this.net = 'devnet';
          if (value === 'testnet') this.net = 'testnet';
          if (value === 'custom' && this.customNetworks.length > 0) this.net = this.customNetworks[0];
          if (this.customNetworks.includes(value)) this.net = value;
     }

     addCustomNetwork(): void {
          const network = this.customNetwork.trim();
          if (!/^wss?:\/\//i.test(network)) {
               this.error.set('Custom network must start with ws:// or wss://.');
               return;
          }
          if (!this.customNetworks.includes(network)) {
               this.customNetworks = [...this.customNetworks, network];
               localStorage.setItem('liquidityCustomNetworks', JSON.stringify(this.customNetworks));
          }
          this.net = network;
          this.netPreset = network;
          this.customNetwork = '';
          this.error.set('');
     }

     // ---- Combobox Seed Logic ----

     onInputFocus(): void {
          this.suggestionsOpen.set(true);
     }

     closeSuggestions(): void {
          this.suggestionsOpen.set(false);
     }

     /** Enter in the combobox: add the typed seed */
     addFromQuery(): void {
          const q = this.walletQuery().trim();
          if (!q) return;
          if (!this.recipients.includes(q)) {
               this.recipients = [...this.recipients, q];
          }
          this.walletQuery.set('');
          this.suggestionsOpen.set(false);
     }

     onRecipientSelect(seed: string): void {
          if (!this.recipients.includes(seed)) {
               this.recipients = [...this.recipients, seed];
          }
          this.walletQuery.set('');
     }

     removeRecipient(seed: string): void {
          this.recipients = this.recipients.filter(r => r !== seed);
     }

     clearRecipients(): void {
          this.recipients = [];
     }

     // ---- Run ----

     async run(): Promise<void> {
          this.error.set('');
          this.output.set('');
          if (!this.net.trim()) {
               this.error.set('Network is required.');
               return;
          }
          if (!this.currency.trim()) {
               this.error.set('Currency is required.');
               return;
          }
          if (this.recipients.length < 3) {
               this.error.set('Hot, Warm, and Cold seeds are required.');
               return;
          }

          this.running.set(true);
          try {
               const response = await fetch('/api/advance/create-liquidity/stream', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                         net: this.net.trim(),
                         currency: this.currency.trim(),
                         hotSeed: this.recipients[0],
                         warmSeed: this.recipients[1],
                         coldSeed: this.recipients[2],
                         steps: this.steps,
                         base: this.base,
                         midPrice: this.midPrice,
                         spread: this.spread,
                         minPrice: this.minPrice,
                         maxPrice: this.maxPrice,
                         fund: this.fund.trim(),
                         trust: this.trust,
                         issue: this.issue,
                         buy: this.buy,
                         sell: this.sell,
                         cancel: this.cancel,
                         reset: this.reset,
                         report: this.report,
                         reportFormat: this.reportFormat,
                         reportDepth: this.reportDepth,
                         'dry-run': this.dryRun,
                         help: this.help,
                    }),
               });
               if (!response.ok) {
                    const contentType = response.headers.get('content-type') || '';
                    if (contentType.includes('application/json')) {
                         const result = await response.json() as { error?: string };
                         throw new Error(result.error || 'Unable to start the create liquidity script.');
                    }
                    const text = await response.text();
                    throw new Error(text || 'Unable to start the create liquidity script.');
               }
               if (!response.body) throw new Error('Streaming is not supported by this browser.');

               const reader = response.body.getReader();
               const decoder = new TextDecoder();
               let buffer = '';
               while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    buffer += decoder.decode(value, { stream: true });
                    let separator = buffer.indexOf('\n\n');
                    while (separator >= 0) {
                         const block = buffer.slice(0, separator);
                         buffer = buffer.slice(separator + 2);
                         const line = block.split('\n').find(item => item.startsWith('data: '));
                         if (line) this.processEvent(line.slice(6));
                         separator = buffer.indexOf('\n\n');
                    }
               }
          } catch (err: unknown) {
               this.error.set(this.getErrorMessage(err));
          } finally {
               this.running.set(false);
          }
     }

          private processEvent(json: string): void {
               try {
                    const event = JSON.parse(json) as {
                         type: 'stdout' | 'stderr' | 'error' | 'done';
                         data?: string;
                         exitCode?: number;
                    };
                    if (event.type === 'stdout' || event.type === 'stderr') {
                         this.output.update(value => value + (event.data || ''));
                    } else if (event.type === 'error') {
                         this.error.set(event.data || 'The create liquidity script failed.');
                    } else if (event.type === 'done' && event.exitCode !== 0) {
                         this.error.set(`Script exited with code ${event.exitCode}.`);
                    }
                    queueMicrotask(() => {
                         const element = this.liquidityOutput?.nativeElement;
                         if (element) element.scrollTop = element.scrollHeight;
                    });
               } catch {
                    // Ignore incomplete or malformed stream frames.
               }
          }

     private getErrorMessage(err: unknown): string {
          if (typeof err === 'object' && err !== null && 'error' in err) {
               const responseError = (err as { error?: { error?: string } }).error;
               if (responseError?.error) return responseError.error;
          }
          return err instanceof Error ? err.message : 'The liquidity script failed.';
     }

     /** Helper to get the correct seed label based on its position */
     getSeedLabel(index: number): string {
          if (index === 0) return 'Hot Seed';
          if (index === 1) return 'Warm Seed';
          if (index === 2) return 'Cold Seed';
          return `Seed ${index + 1}`;
     }
}

import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { WalletManagerService } from '../../../services/wallets/manager/wallet-manager.service';
import { NgIconComponent } from '@ng-icons/core';

@Component({
     selector: 'app-fund-wallets',
     standalone: true,
     imports: [CommonModule, FormsModule, NgIconComponent],
     templateUrl: './fund-wallets.component.html',
     styleUrl: './fund-wallets.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FundWalletsComponent {
     network = 'wss://s.devnet.rippletest.net:51233';
     networkPreset = 'devnet';
     customNetwork = '';
     customNetworks: string[] = [];
     numberOfWallets = 5;
     recWallets = '';
     concurrency = 5;
     selectedRecipientWallet = '';
     readonly running = signal(false);
     readonly output = signal('');
     readonly error = signal('');
     readonly walletManager = inject(WalletManagerService);

     @ViewChild('fundOutput') fundOutput?: ElementRef<HTMLPreElement>;

     constructor() {
          try {
               const stored = JSON.parse(localStorage.getItem('fundWalletCustomNetworks') || '[]');
               if (Array.isArray(stored)) {
                    this.customNetworks = stored.filter((value): value is string => typeof value === 'string');
               }
          } catch {
               this.customNetworks = [];
          }
     }

     onNetworkPresetChange(value: string): void {
          this.networkPreset = value;
          if (value === 'devnet') this.network = 'wss://s.devnet.rippletest.net:51233';
          if (value === 'testnet') this.network = 'wss://s.altnet.rippletest.net:51233';
          if (value === 'custom' && this.customNetworks.length > 0) this.network = this.customNetworks[0];
          if (this.customNetworks.includes(value)) this.network = value;
     }

     addCustomNetwork(): void {
          const network = this.customNetwork.trim();
          if (!/^wss?:\/\//i.test(network)) {
               this.error.set('Custom network must start with ws:// or wss://.');
               return;
          }
          if (!this.customNetworks.includes(network)) {
               this.customNetworks = [...this.customNetworks, network];
               localStorage.setItem('fundWalletCustomNetworks', JSON.stringify(this.customNetworks));
          }
          this.network = network;
          this.networkPreset = network;
          this.customNetwork = '';
          this.error.set('');
     }

     // addRecipientWallet(): void {
     //      const address = this.selectedRecipientWallet.trim();
     //      if (!address) return;
     //      const recipients = this.recWallets
     //           .split(',')
     //           .map(value => value.trim())
     //           .filter(Boolean);
     //      if (!recipients.includes(address)) recipients.push(address);
     //      this.recWallets = recipients.join(',');
     // }

     // Derived view for rendering chips:
     get recipients(): string[] {
          return this.recWallets
               .split(',')
               .map(v => v.trim())
               .filter(Boolean);
     }

     addRecipientWallet(): void {
          this.onRecipientSelect(this.selectedRecipientWallet);
     }

     onRecipientSelect(address: string): void {
          const value = address.trim();
          this.selectedRecipientWallet = ''; // reset the select
          if (!value) return;
          if (this.recipients.includes(value)) return; // already present
          this.recWallets = [...this.recipients, value].join(',');
     }

     removeRecipient(address: string): void {
          this.recWallets = this.recipients.filter(a => a !== address).join(',');
     }

     /** Optional: clear all. */
     clearRecipients(): void {
          this.recWallets = '';
     }

     async run(): Promise<void> {
          this.error.set('');
          this.output.set('');
          if (!this.network.trim() || !this.numberOfWallets || this.numberOfWallets < 1) {
               this.error.set('Network and a positive number of wallets are required.');
               return;
          }

          this.running.set(true);
          try {
               const response = await fetch('/api/advance/fund-wallets/stream', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                         network: this.network.trim(),
                         numberOfWallets: this.numberOfWallets,
                         recWallets: this.recWallets,
                         concurrency: this.concurrency,
                    }),
               });
               if (!response.ok) {
                    const result = (await response.json()) as { error?: string };
                    throw new Error(result.error || 'Unable to start the fund wallet script.');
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
               const event = JSON.parse(json) as { type: 'stdout' | 'stderr' | 'error' | 'done'; data?: string; exitCode?: number };
               if (event.type === 'stdout' || event.type === 'stderr') {
                    this.output.update(value => value + (event.data || ''));
               } else if (event.type === 'error') {
                    this.error.set(event.data || 'The fund wallet script failed.');
               } else if (event.type === 'done') {
                    if (event.exitCode !== 0) {
                         this.error.set(event.exitCode === null ? 'The script stopped unexpectedly before it completed.' : `Script exited with code ${event.exitCode}.`);
                    }
                    this.selectedRecipientWallet = '';
                    this.recWallets = '';
               }
               queueMicrotask(() => {
                    const element = this.fundOutput?.nativeElement;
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
          return err instanceof Error ? err.message : 'The fund wallet script failed.';
     }
}

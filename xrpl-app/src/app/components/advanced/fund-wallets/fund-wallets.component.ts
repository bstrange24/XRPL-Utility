import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, HostListener, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { WalletManagerService } from '../../../services/wallets/manager/wallet-manager.service';
import { NgIconComponent } from '@ng-icons/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ThemeService } from '../../../services/utils/theme/theme.service';
import { StorageService } from '../../../services/shared/local-storage/storage.service';
import { NetworkService } from '../../../services/utils/network/network-service';
import { WorkspaceSelectComponent, WorkspaceSelectOption } from '../../shared/ui-components/workspace-select/workspace-select.component';
import { WalletDataService } from '../../../services/wallets/refresh-wallet/refresh-wallets.service';
import { XrplService } from '../../../services/xrpl-services/xrpl.service';

@Component({
     selector: 'app-fund-wallets',
     standalone: true,
     imports: [CommonModule, FormsModule, NgIconComponent, WorkspaceSelectComponent],
     templateUrl: './fund-wallets.component.html',
     styleUrl: './fund-wallets.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FundWalletsComponent {
     private readonly themeService = inject(ThemeService);
     private readonly storageService = inject(StorageService);
     private readonly networkService = inject(NetworkService);
     private readonly walletDataService = inject(WalletDataService);
     private readonly xrplService = inject(XrplService);
     readonly isDark = toSignal(this.themeService.darkMode$, { initialValue: false });

     network = 'wss://s.devnet.rippletest.net:51233';
     networkPreset = 'devnet';
     customNetwork = '';
     customNetworks: string[] = [];
     readonly networkOptions = (): WorkspaceSelectOption[] => [
          { id: 'devnet', display: 'Devnet - wss://s.devnet.rippletest.net:51233' },
          { id: 'testnet', display: 'Testnet - wss://s.altnet.rippletest.net:51233' },
          ...this.customNetworks.map(network => ({ id: network, display: network })),
          { id: 'custom', display: 'Add custom network...' },
     ];
     numberOfWallets = 5;
     recWallets = '';
     private readonly recipientRevision = signal(0);
     concurrency = 5;
     selectedRecipientWallet = '';

     /** Combobox query typed by the user. */
     readonly walletQuery = signal('');
     /** Whether the suggestion popover is currently visible. */
     readonly suggestionsOpen = signal(false);
     /** Bulk-paste textarea visibility (plain boolean — template-only toggle). */
     showPaste = false;
     /** Textarea bound value for bulk paste. */
     pasteInput = '';

     // Inject ElementRef so we can detect outside clicks
     @ViewChild('walletCombobox') walletCombobox?: ElementRef<HTMLElement>;

     readonly running = signal(false);
     readonly output = signal('');
     readonly error = signal('');
     readonly walletManager = inject(WalletManagerService);

     @ViewChild('fundOutput') fundOutput?: ElementRef<HTMLPreElement>;

     /** Close suggestions when clicking anywhere outside the combobox. */
     @HostListener('document:click', ['$event'])
     onDocumentClick(event: MouseEvent): void {
          const target = event.target as Node;

          if (!this.walletCombobox?.nativeElement.contains(target)) {
               this.suggestionsOpen.set(false);
          }
     }

     /** Wallets matching the current query (name or address), excluding already-selected. */
     readonly filteredWallets = computed(() => {
          const q = this.walletQuery().toLowerCase().trim();
          const all = this.walletManager.wallets();
          return all
               .filter(w => {
                    const addr = w.address || w.classicAddress || '';
                    if (!addr) return false;
                    if (q && !((w.name || '').toLowerCase().includes(q) || addr.toLowerCase().includes(q))) return false;
                    return true;
               })
               .map(w => ({ ...w, address: w.address || w.classicAddress }));
     });

     /** Number of visible suggestions that would actually be added by "Add all matching". */
     readonly addableCount = computed(() => {
          const selected = new Set(this.recipients);
          return this.filteredWallets().filter(w => !selected.has(w.address)).length;
     });

     constructor() {
          try {
               const stored = JSON.parse(localStorage.getItem('fundWalletCustomNetworks') || '[]');
               if (Array.isArray(stored)) {
                    this.customNetworks = stored.filter((value): value is string => typeof value === 'string');
               }
          } catch {
               this.customNetworks = [];
          }

          const selectedNetwork = this.storageService.getNet();
          this.applySelectedNetwork(selectedNetwork.environment, selectedNetwork.net);

          effect(() => {
               if (!this.networkService.networkChanged()) return;

               const selected = this.storageService.getNet();
               this.applySelectedNetwork(selected.environment, selected.net);
          });
     }

     onNetworkPresetChange(value: string): void {
          this.applySelectedNetwork(value);
     }

     private applySelectedNetwork(preset: string, server?: string | null): void {
          const normalizedPreset = preset.toLowerCase();
          this.networkPreset = normalizedPreset;
          if (normalizedPreset === 'devnet') this.network = server || 'wss://s.devnet.rippletest.net:51233';
          if (normalizedPreset === 'testnet') this.network = server || 'wss://s.altnet.rippletest.net:51233';
          if (normalizedPreset === 'mainnet') {
               this.networkPreset = 'mainnet';
               this.network = server || 'wss://s1.ripple.com';
          }
          if (normalizedPreset === 'custom' && this.customNetworks.length > 0) this.network = this.customNetworks[0];
          if (this.customNetworks.includes(preset)) {
               this.networkPreset = preset;
               this.network = preset;
          }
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

     // ---- Recipients: derived view + mutations ----
     get recipients(): string[] {
          this.recipientRevision();
          return this.recWallets
               .split(',')
               .map(v => v.trim())
               .filter(Boolean);
     }

     private setRecipients(addresses: string[]): void {
          this.recWallets = [...new Set(addresses)].join(',');
          this.recipientRevision.update(value => value + 1);
     }

     /** Open the menu when the user clicks into the input. */
     onInputFocus(): void {
          this.suggestionsOpen.set(true);
     }

     /** Template passthrough so the combobox binding stays `[(ngModel)]`-shaped. */
     filterSuggestions(value: string): void {
          this.walletQuery.set(value);
          this.suggestionsOpen.set(true);
     }

     closeSuggestions(): void {
          this.suggestionsOpen.set(false);
     }

     /** Enter in the combobox: add a matched wallet, or a pasted raw address. */
     addFromQuery(): void {
          const q = this.walletQuery().trim();
          if (!q) return;

          // 1) If the query matches exactly one known wallet, add it.
          const matches = this.filteredWallets();
          if (matches.length === 1) {
               this.onRecipientSelect(matches[0].address);
               this.walletQuery.set('');
               return;
          }

          // 2) Otherwise, if it looks like a Ripple address, add it as a raw address.
          if (/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(q)) {
               this.onRecipientSelect(q);
               this.walletQuery.set('');
               return;
          }

          // 3) Otherwise leave the query in place and let the user keep typing.
     }

     // onRecipientSelect(address: string): void {
     //      const value = (address || '').trim();
     //      if (!value) return;

     //      if (!this.recipients.includes(value)) {
     //           this.recWallets = [...this.recipients, value].join(',');
     //      }

     //      this.walletQuery.set('');
     //      this.suggestionsOpen.set(false);
     // }

     onRecipientSelect(address: string): void {
          const value = (address || '').trim();
          if (!value) return;
          if (this.recipients.includes(value)) return;
          this.setRecipients([...this.recipients, value]);
          this.walletQuery.set('');
     }

     removeRecipient(address: string): void {
          this.setRecipients(this.recipients.filter(a => a !== address));
     }

     clearRecipients(): void {
          this.setRecipients([]);
     }

     /** Add every currently-visible suggestion (skips dupes). */
     addAllFiltered(): void {
          const selected = new Set(this.recipients);
          const addrs = this.filteredWallets()
               .map(w => w.address)
               .filter(a => !selected.has(a));

          if (!addrs.length) return;
          const next = new Set(this.recipients);
          for (const a of addrs) next.add(a);
          this.setRecipients([...next]);
          this.walletQuery.set('');
     }

     /** Parse bulk-paste text (comma / newline / whitespace separated) and add all valid addresses. */
     applyPaste(): void {
          const tokens = this.pasteInput
               .split(/[\s,]+/)
               .map(t => t.trim())
               .filter(Boolean);
          if (!tokens.length) return;
          const next = new Set(this.recipients);
          for (const t of tokens) {
               // Accept any non-empty token — server validates. Prefer exact-match
               // against known wallets so we store the canonical address casing.
               const known = this.walletManager.wallets().find(w => (w.address || w.classicAddress) === t);
               next.add(known ? known.address || known.classicAddress : t);
          }
          this.setRecipients([...next]);
          this.pasteInput = '';
          this.showPaste = false;
     }

     // ---- Run ----

     // async run(): Promise<void> {
     //      this.error.set('');
     //      this.output.set('');
     //      if (!this.network.trim() || !this.numberOfWallets || this.numberOfWallets < 1) {
     //           this.error.set('Network and a positive number of wallets are required.');
     //           return;
     //      }

     //      this.running.set(true);
     //      try {
     //           const response = await fetch('/api/advance/fund-wallets', {
     //                method: 'POST',
     //                headers: { 'Content-Type': 'application/json' },
     //                body: JSON.stringify({
     //                     network: this.network.trim(),
     //                     numberOfWallets: this.numberOfWallets,
     //                     recWallets: this.recWallets,
     //                     concurrency: this.concurrency,
     //                }),
     //           });

     //           if (!response.ok) {
     //                const result = await response.json();
     //                throw new Error(result.error || 'Unable to start the fund wallet script.');
     //           }

     //           const result = await response.json();

     //           // Output the logs returned from the backend
     //           this.output.set(result.logs);

     //           if (!result.success) {
     //                this.error.set('The funding process completed with some errors. Check the output.');
     //           }

     //           this.selectedRecipientWallet = '';
     //           this.recWallets = '';
     //      } catch (err: unknown) {
     //           this.error.set(this.getErrorMessage(err));
     //      } finally {
     //           this.running.set(false);
     //      }
     // }

     async run(): Promise<void> {
          this.error.set('');
          this.output.set('');
          if (!this.network.trim() || !this.numberOfWallets || this.numberOfWallets < 1) {
               this.error.set('Network and a positive number of wallets are required.');
               return;
          }

          const recipientAddresses = [...this.recipients];
          let completedSuccessfully = false;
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
                         if (line && this.processEvent(line.slice(6))) completedSuccessfully = true;
                         separator = buffer.indexOf('\n\n');
                    }
               }
          } catch (err: unknown) {
               this.error.set(this.getErrorMessage(err));
          } finally {
               if (completedSuccessfully && recipientAddresses.length) {
                    try {
                         const client = await this.xrplService.getClient();
                         await this.walletDataService.refreshWallets(client, recipientAddresses);
                    } catch (err: unknown) {
                         this.error.set(`Funding completed, but the selected wallets could not be refreshed: ${this.getErrorMessage(err)}`);
                    }
               }
               this.running.set(false);
          }
     }

     private processEvent(json: string): boolean {
          try {
               const event = JSON.parse(json) as { type: 'stdout' | 'stderr' | 'error' | 'done'; data?: string; exitCode?: number };
               if (event.type === 'stdout' || event.type === 'stderr') {
                    this.output.update(value => value + (event.data || ''));
               } else if (event.type === 'error') {
                    this.error.set(event.data || 'The fund wallet script failed.');
               } else if (event.type === 'done') {
                    const completed = event.exitCode === 0;
                    if (event.exitCode !== 0) {
                         this.error.set(event.exitCode === null ? 'The script stopped unexpectedly before it completed.' : `Script exited with code ${event.exitCode}.`);
                    }
                    this.selectedRecipientWallet = '';
                    if (completed) return true;
               }
               queueMicrotask(() => {
                    const element = this.fundOutput?.nativeElement;
                    if (element) element.scrollTop = element.scrollHeight;
               });
          } catch {
               // Ignore incomplete or malformed stream frames.
          }
          return false;
     }

     private getErrorMessage(err: unknown): string {
          if (typeof err === 'object' && err !== null && 'error' in err) {
               const responseError = (err as { error?: { error?: string } }).error;
               if (responseError?.error) return responseError.error;
          }
          return err instanceof Error ? err.message : 'The fund wallet script failed.';
     }
}

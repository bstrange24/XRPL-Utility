import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectItem, SelectSearchDropdownComponent } from '../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { WalletManagerService } from '../../../services/wallets/manager/wallet-manager.service';
import { WorkspaceSelectComponent, WorkspaceSelectOption } from '../../shared/ui-components/workspace-select/workspace-select.component';

type SeedRole = 'buyer' | 'seller' | 'issuer';
type LiquidityOfferFlag = 'passive' | 'fillOrKill' | 'immediateOrCancel' | 'hybrid';

@Component({
     selector: 'app-create-liquidity',
     standalone: true,
     imports: [CommonModule, FormsModule, WorkspaceSelectComponent, SelectSearchDropdownComponent],
     templateUrl: './create-liquidity.component.html',
     styleUrl: './create-liquidity.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateLiquidityComponent {
     net = 'devnet';
     netPreset = 'devnet';
     customNetwork = '';
     customNetworks: string[] = [];
     readonly networkOptions = (): WorkspaceSelectOption[] => [
          { id: 'devnet', display: 'Devnet - wss://s.devnet.rippletest.net:51233' },
          { id: 'testnet', display: 'Testnet - wss://s.altnet.rippletest.net:51233' },
          ...this.customNetworks.map(network => ({ id: network, display: network })),
          { id: 'custom', display: 'Add custom network...' },
     ];
     readonly reportFormatOptions: WorkspaceSelectOption[] = [
          { id: 'table', display: 'table' },
          { id: 'json', display: 'json' },
     ];

     // Changed from strings to an array of strings to hold our chips
     recipients: string[] = [];

     // Combobox state
     readonly walletQuery = signal('');
     readonly suggestionsOpen = signal(false);
     private el = inject(ElementRef);
     private readonly walletManager = inject(WalletManagerService);

     readonly buyerSeed = signal('');
     readonly sellerSeed = signal('');
     readonly issuerSeed = signal('');
     readonly buyerSeedQuery = signal('');
     readonly sellerSeedQuery = signal('');
     readonly issuerSeedQuery = signal('');

     readonly seedItems = computed<SelectItem[]>(() => {
          const itemsBySeed = new Map<string, SelectItem>();
          for (const wallet of this.walletManager.wallets()) {
               if (!wallet.seed?.trim()) continue;
               itemsBySeed.set(wallet.seed.trim(), {
                    id: wallet.seed.trim(),
                    display: wallet.name || 'Wallet',
                    secondary: wallet.address,
                    group: wallet.groupId ? this.walletManager.groups().find(group => group.id === wallet.groupId)?.name : undefined,
               });
          }
          return Array.from(itemsBySeed.values());
     });

     readonly selectedBuyerSeed = computed(() => this.seedItems().find(item => item.id === this.buyerSeed()) ?? null);
     readonly selectedSellerSeed = computed(() => this.seedItems().find(item => item.id === this.sellerSeed()) ?? null);
     readonly selectedIssuerSeed = computed(() => this.seedItems().find(item => item.id === this.issuerSeed()) ?? null);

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
     offerFlag: LiquidityOfferFlag = 'passive';
     domainId = '';
     dryRun = false;
     help = false;

     readonly offerFlags: ReadonlyArray<{ value: LiquidityOfferFlag; label: string; description: string }> = [
          { value: 'passive', label: 'Passive', description: 'Avoid consuming exact-price matches.' },
          { value: 'fillOrKill', label: 'Fill Or Kill', description: 'Only create offers that can fill completely.' },
          { value: 'immediateOrCancel', label: 'Immediate Or Cancel', description: 'Match immediately without leaving an offer.' },
          { value: 'hybrid', label: 'Hybrid', description: 'Place offers in both a Permissioned Domain and the open order book.' },
     ];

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
          this.buyerSeed.set('');
          this.sellerSeed.set('');
          this.issuerSeed.set('');
          this.buyerSeedQuery.set('');
          this.sellerSeedQuery.set('');
          this.issuerSeedQuery.set('');
     }

     onBuyerSeedQueryChange(query: string): void {
          this.buyerSeedQuery.set(query);
          this.setSeedForRole('buyer', query);
     }

     onSellerSeedQueryChange(query: string): void {
          this.sellerSeedQuery.set(query);
          this.setSeedForRole('seller', query);
     }

     onIssuerSeedQueryChange(query: string): void {
          this.issuerSeedQuery.set(query);
          this.setSeedForRole('issuer', query);
     }

     onBuyerSeedSelected(item: SelectItem | null): void {
          if (item) {
               this.buyerSeedQuery.set('');
               this.setSeedForRole('buyer', item.id);
          } else {
               this.buyerSeed.set('');
               this.refreshRecipientSeeds();
          }
     }

     onSellerSeedSelected(item: SelectItem | null): void {
          if (item) {
               this.sellerSeedQuery.set('');
               this.setSeedForRole('seller', item.id);
          } else {
               this.sellerSeed.set('');
               this.refreshRecipientSeeds();
          }
     }

     onIssuerSeedSelected(item: SelectItem | null): void {
          if (item) {
               this.issuerSeedQuery.set('');
               this.setSeedForRole('issuer', item.id);
          } else {
               this.issuerSeed.set('');
               this.refreshRecipientSeeds();
          }
     }

     private setSeedForRole(role: SeedRole, seed: string): void {
          const value = seed.trim();
          if (role === 'buyer') this.buyerSeed.set(value);
          if (role === 'seller') this.sellerSeed.set(value);
          if (role === 'issuer') this.issuerSeed.set(value);

          this.refreshRecipientSeeds();
     }

     private refreshRecipientSeeds(): void {
          const seeds = [this.buyerSeed(), this.sellerSeed(), this.issuerSeed()].filter(Boolean);
          this.recipients = seeds;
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
          const seeds = [this.buyerSeed(), this.sellerSeed(), this.issuerSeed()].filter(Boolean);
          const runRecipients = seeds.length === 3 ? seeds : this.recipients;
          if (runRecipients.length < 3) {
               this.error.set('Buyer, Seller, and Issuer seeds are required.');
               return;
          }
          if (this.offerFlag === 'hybrid' && !this.domainId.trim()) {
               this.error.set('Domain ID is required for Hybrid offers.');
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
                         hotSeed: runRecipients[0],
                         warmSeed: runRecipients[1],
                         coldSeed: runRecipients[2],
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
                         offerFlag: this.offerFlag,
                         domainId: this.offerFlag === 'hybrid' ? this.domainId.trim() : '',
                         'dry-run': this.dryRun,
                         help: this.help,
                    }),
               });
               if (!response.ok) {
                    const contentType = response.headers.get('content-type') || '';
                    if (contentType.includes('application/json')) {
                         const result = (await response.json()) as { error?: string };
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
          if (index === 0) return 'Buyer Seed';
          if (index === 1) return 'Seller Seed';
          if (index === 2) return 'Issuer Seed';
          return `Seed ${index + 1}`;
     }
}

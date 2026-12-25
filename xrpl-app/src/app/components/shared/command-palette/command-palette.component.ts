import { AfterViewInit, Component, ElementRef, ViewChild, computed, output, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

interface CommandRoute {
     title: string;
     path: string;
     category: string;
     keywords: string;
}

@Component({
     selector: 'app-command-palette',
     standalone: true,
     imports: [LucideAngularModule],
     templateUrl: './command-palette.component.html',
     styleUrl: './command-palette.component.css',
})
export class CommandPaletteComponent implements AfterViewInit {
     @ViewChild('searchInput') private searchInput?: ElementRef<HTMLInputElement>;

     readonly closed = output<void>();
     readonly selected = output<string>();
     readonly query = signal('');
     readonly activeIndex = signal(0);
     readonly routes: readonly CommandRoute[] = [
          { title: 'Account Configurator', path: '/account-configurator', category: 'Accounts', keywords: 'flags metadata deposit auth regular key multi sign' },
          { title: 'Account Changes', path: '/account-balance-changes', category: 'Accounts', keywords: 'history balance ledger changes' },
          { title: 'Credentials', path: '/create-credentials', category: 'Accounts', keywords: 'credential issue accept verify delete' },
          { title: 'Account DID', path: '/create-did', category: 'Accounts', keywords: 'identity document' },
          { title: 'Delete Account', path: '/delete-account', category: 'Accounts', keywords: 'remove burn deactivate' },
          { title: 'Delegate Permissions', path: '/account-delegate', category: 'Accounts', keywords: 'grant remove delegate authorize' },
          { title: 'Permissioned Domain', path: '/permissioned-domain', category: 'Accounts', keywords: 'domain permission compliance' },
          { title: 'Account Sponsorship', path: '/account-sponsorship', category: 'Accounts', keywords: 'sponsor cosign reserve' },
          { title: 'Firewall', path: '/firewall', category: 'Accounts', keywords: 'create modify authorize unauthorize delete firewall' },
          { title: 'Wallets', path: '/wallet-configurator', category: 'Wallets', keywords: 'generate derive seed mnemonic secret numbers' },
          { title: 'Sign Transactions', path: '/sign-transactions', category: 'Transactions', keywords: 'json sign batch multisign regular key' },
          { title: 'Tickets', path: '/tickets', category: 'Transactions', keywords: 'sequence ticket reserve' },
          { title: 'Send XRP', path: '/send-xrp', category: 'Payments', keywords: 'payment transfer destination amount' },
          { title: 'Payment Channel', path: '/payment-channel', category: 'Payments', keywords: 'channel claim renew fund close' },
          { title: 'Checks', path: '/checks', category: 'Payments', keywords: 'create cash cancel check' },
          { title: 'Time Escrow', path: '/time-escrow', category: 'Payments', keywords: 'create finish cancel time lock' },
          { title: 'Conditional Escrow', path: '/conditional-escrow', category: 'Payments', keywords: 'condition fulfillment create finish' },
          { title: 'Trustlines', path: '/trustlines', category: 'Assets', keywords: 'issue trust line clawback flags' },
          { title: 'Multi-Purpose Tokens', path: '/mpt', category: 'Assets', keywords: 'mpt token create authorize send update lock confidential' },
          { title: 'Offers', path: '/create-offer', category: 'Markets', keywords: 'offer dex order book create cancel' },
          { title: 'Offer Order Book', path: '/offers/book', category: 'Markets', keywords: 'offers order book market liquidity bids asks' },
          { title: 'AMM', path: '/create-amm', category: 'Markets', keywords: 'pool deposit withdraw vote bid' },
          { title: 'Vault', path: '/vault', category: 'DeFi', keywords: 'create deposit withdraw clawback assets' },
          { title: 'Loan Broker', path: '/loan-broker', category: 'DeFi', keywords: 'broker first loss capital cover' },
          { title: 'Loan', path: '/loan', category: 'DeFi', keywords: 'create pay default impair unimpair delete' },
          { title: 'NFT', path: '/create-nft', category: 'NFTs', keywords: 'mint create burn modify token' },
          { title: 'NFT Offers', path: '/nft-offers', category: 'NFTs', keywords: 'buy sell cancel offer' },
          { title: 'Fund Test Wallets', path: '/fund-wallets', category: 'Advanced', keywords: 'faucet devnet testnet recipients' },
          { title: 'Create DEX Liquidity', path: '/create-liquidity', category: 'Advanced', keywords: 'market maker orders liquidity script' },
          { title: 'XRPL Amendments', path: '/amendments', category: 'Advanced', keywords: 'protocol enabled disabled amendments' },
          { title: 'Set Hook', path: '/set-hook', category: 'Developer Tools', keywords: 'hooks xahau wasm namespace trigger' },
          { title: 'HEX Visualizer', path: '/xrpl-hex-visualizer', category: 'Developer Tools', keywords: 'hex inspect decode visualizer' },
          { title: 'Binary Visualizer', path: '/xrpl-binary-visualizer', category: 'Developer Tools', keywords: 'binary codec inspect visualizer' },
     ];

     readonly results = computed(() => {
          const search = this.query().trim().toLowerCase();
          const filtered = search
               ? this.routes.filter(route => `${route.title} ${route.path} ${route.category} ${route.keywords}`.toLowerCase().includes(search))
               : this.routes;
          return filtered.slice(0, 14);
     });

     ngAfterViewInit(): void {
          this.searchInput?.nativeElement.focus();
     }

     updateQuery(event: Event): void {
          this.query.set((event.target as HTMLInputElement).value);
          this.activeIndex.set(0);
     }

     onDialogKeydown(event: KeyboardEvent): void {
          if (event.key === 'Escape') {
               event.preventDefault();
               this.closed.emit();
               return;
          }

          if (event.key === 'Tab') {
               const dialog = event.currentTarget as HTMLElement;
               const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(element => element.offsetParent !== null);
               if (!focusable.length) return;
               const first = focusable[0];
               const last = focusable[focusable.length - 1];
               if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
               } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
               }
               return;
          }

          const results = this.results();
          if (!results.length) return;
          if (event.key === 'ArrowDown') {
               event.preventDefault();
               this.activeIndex.update(index => (index + 1) % results.length);
               this.scrollActiveResultIntoView();
          } else if (event.key === 'ArrowUp') {
               event.preventDefault();
               this.activeIndex.update(index => (index - 1 + results.length) % results.length);
               this.scrollActiveResultIntoView();
          } else if (event.key === 'Enter') {
               event.preventDefault();
               this.selected.emit(results[this.activeIndex()].path);
          }
     }

     private scrollActiveResultIntoView(): void {
          setTimeout(() => document.querySelector<HTMLElement>('app-command-palette .command-palette-results > button.active')?.scrollIntoView({ block: 'nearest' }), 0);
     }
}

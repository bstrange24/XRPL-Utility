import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, EventEmitter, HostListener, inject, Output, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { LucideAngularModule } from 'lucide-angular';
import { filter } from 'rxjs';

import { NavbarStore } from '../../../../services/shared/navbar/navbar-store.service';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { XrplService } from '../../../../services/xrpl-services/xrpl.service';

@Component({
     selector: 'app-navbar',
     standalone: true,
     imports: [CommonModule, RouterModule, NgIcon, LucideAngularModule],
     templateUrl: './navbar.component.html',
     styleUrl: './navbar.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarComponent {
     @Output() openNetworkModalEvent = new EventEmitter<void>();
     @Output() sidebarCollapsedChange = new EventEmitter<boolean>();
     public readonly store = inject(NavbarStore);
     public readonly themeService = inject(ThemeService);
     public readonly router = inject(Router);
     public readonly elRef = inject(ElementRef);
     private readonly xrplService = inject(XrplService);

     isMobileMenuOpen = signal(false);
     isSidebarCollapsed = signal(false);
     expandedSection = signal<string | null>(null);
     flyoutSection = signal<string | null>(null);
     flyoutTop = signal(0);
     isDark = toSignal(this.themeService.darkMode$, { initialValue: false });

     // Use a signal that updates when network changes
     private readonly forceUpdate = signal(0);

     constructor() {
          this.expandedSection.set(this.getActiveSection(this.router.url));

          this.router.events
               .pipe(
                    filter((event): event is NavigationEnd => event instanceof NavigationEnd),
                    takeUntilDestroyed(),
               )
               .subscribe(event => {
                    this.expandedSection.set(this.getActiveSection(event.urlAfterRedirects));
               });

          // Listen for network changes from XRPL service
          effect(() => {
               // This will run whenever the XRPL service's network changes
               const network = this.xrplService.getNetworkName();
               console.log('Navbar detected network change:', network);
               // Force a UI update
               this.forceUpdate.update(v => v + 1);
          });

          // Also listen for storage changes (in case network is changed elsewhere)
          if (globalThis.window !== undefined) {
               globalThis.addEventListener('storage', event => {
                    if (event.key === 'network' || event.key?.includes('net')) {
                         console.log('Storage network change detected');
                         this.forceUpdate.update(v => v + 1);
                    }
               });

               // Listen for custom network changed event
               globalThis.addEventListener('networkChanged', ((event: CustomEvent) => {
                    console.log('Network changed event received:', event.detail);
                    this.forceUpdate.update(v => v + 1);
               }) as EventListener);
          }
     }

     // Computed signal that reads from XRPL service and forces update
     readonly selectedNetwork = computed(() => {
          // Force re-evaluation when forceUpdate changes
          this.forceUpdate();
          // Get network name from the source of truth
          return this.xrplService.getNetworkName();
     });

     @Output() transactionResult = new EventEmitter<{
          result: string;
          isError: boolean;
          isSuccess: boolean;
     }>();

     toggleMobileMenu() {
          this.isMobileMenuOpen.update(open => !open);
     }

     closeMobileMenu() {
          this.isMobileMenuOpen.set(false);
          this.flyoutSection.set(null);
     }

     toggleSidebar() {
          this.isSidebarCollapsed.update(collapsed => !collapsed);
          this.sidebarCollapsedChange.emit(this.isSidebarCollapsed());
          this.flyoutSection.set(null);
          if (this.isSidebarCollapsed()) {
               this.expandedSection.set(null);
          }
     }

     toggleSection(section: string, event?: Event) {
          if (this.isSidebarCollapsed()) {
               if (event?.currentTarget instanceof HTMLElement) {
                    const rect = event.currentTarget.getBoundingClientRect();
                    this.flyoutTop.set(Math.max(12, rect.top));
               }
               this.flyoutSection.update(current => (current === section ? null : section));
               return;
          }
          this.expandedSection.update(current => (current === section ? null : section));
     }

     isSectionExpanded(section: string): boolean {
          return this.expandedSection() === section;
     }

     private getActiveSection(url: string): string | null {
          if (this.isAccountsUrlActive(url)) return 'accounts';
          if (this.isTransactionsUrlActive(url)) return 'transactions';
          if (this.isPaymentsUrlActive(url)) return 'payments';
          if (this.isAssetsUrlActive(url)) return 'assets';
          if (this.isDeFiUrlActive(url)) return 'defi';
          if (this.isNftsUrlActive(url)) return 'nfts';
          if (this.isAdvancedUrlActive(url)) return 'advanced';
          return null;
     }

     private isUrlActive(url: string, routes: string[]): boolean {
          return routes.some(route => url === route || url.startsWith(route + '?'));
     }

     private isAccountsUrlActive(url: string): boolean {
          return this.isUrlActive(url, ['/account-balance-changes', '/account-configurator', '/account-sponsorship', '/account-delegate', '/delete-account', '/create-credentials', '/permissioned-domain', '/create-did']);
     }

     private isTransactionsUrlActive(url: string): boolean {
          return this.isUrlActive(url, ['/sign-transactions', '/tickets']);
     }

     private isPaymentsUrlActive(url: string): boolean {
          return this.isUrlActive(url, ['/send-xrp', '/payment-channel', '/checks', '/time-escrow', '/conditional-escrow']);
     }

     private isAssetsUrlActive(url: string): boolean {
          return this.isUrlActive(url, ['/trustlines', '/mpt']);
     }

     private isDeFiUrlActive(url: string): boolean {
          return this.isUrlActive(url, ['/vault', '/loan', '/loan-broker']);
     }

     private isNftsUrlActive(url: string): boolean {
          return this.isUrlActive(url, ['/create-nft', '/nft-offers']);
     }

     private isAdvancedUrlActive(url: string): boolean {
          return this.isUrlActive(url, ['/fund-wallets', '/create-liquidity', '/amendments', '/xrpl-hex-visualizer', '/xrpl-binary-visualizer']);
     }

     isAccountsActive(): boolean {
          return this.isAccountsUrlActive(this.router.url);
     }

     isTransactionsActive(): boolean {
          const routes = ['/sign-transactions', '/tickets'];
          return routes.some(route => this.router.url === route || this.router.url.startsWith(route + '?'));
     }

     isPaymentsActive(): boolean {
          const routes = ['/send-xrp', '/payment-channel', '/checks', '/time-escrow', '/conditional-escrow'];
          return routes.some(route => this.router.url === route || this.router.url.startsWith(route + '?'));
     }

     isEscrowsActive(): boolean {
          const escrowsRoutes = ['/time-escrow', '/conditional-escrow'];
          return escrowsRoutes.some(route => this.router.url === route || this.router.url.startsWith(route + '?'));
     }

     isNftsActive(): boolean {
          const nftRoutes = ['/create-nft', '/nft-offers'];
          return nftRoutes.some(route => this.router.url === route || this.router.url.startsWith(route + '?'));
     }

     isAssetsActive(): boolean {
          const routes = ['/trustlines', '/mpt'];
          return routes.some(route => this.router.url === route || this.router.url.startsWith(route + '?'));
     }

     isDeFiActive(): boolean {
          const defiRoutes = ['/vault', '/loan', '/loan-broker'];
          return defiRoutes.some(route => this.router.url === route || this.router.url.startsWith(route + '?'));
     }

     isAdvancedActive(): boolean {
          const routes = ['/fund-wallets', '/create-liquidity', '/amendments', '/xrpl-hex-visualizer', '/xrpl-binary-visualizer'];
          return routes.some(route => this.router.url === route || this.router.url.startsWith(route + '?'));
     }

     openNetworkModal() {
          this.openNetworkModalEvent.emit();
     }

     @HostListener('document:click', ['$event'])
     onClick(event: MouseEvent) {
          if (!this.elRef.nativeElement.contains(event.target)) {
               this.store.closeAllDropdowns();
               this.flyoutSection.set(null);
          }
     }
}

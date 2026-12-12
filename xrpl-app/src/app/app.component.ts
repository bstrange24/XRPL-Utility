import { ChangeDetectionStrategy, Component, DestroyRef, HostListener, OnInit, ViewChild, inject, signal, effect, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { Router, NavigationStart, NavigationEnd, NavigationCancel, NavigationError, ActivatedRoute, RouterOutlet } from '@angular/router';
import { filter, map, mergeMap } from 'rxjs/operators';
import { ToastService } from './services/utils/toast/toast.service';
import { animate, style, transition, trigger } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { WalletPanelComponent } from './components/wallet-panel/wallet-panel.component';
import { NavbarComponent } from './components/shared/ui-components/navbar/navbar.component';
import { WalletDestinationBase } from './services/wallets/walletDestinationBase';
import { Wallet, WalletManagerService } from './services/wallets/manager/wallet-manager.service';
import { TransactionUiService } from './services/transaction-ui/transaction-ui.service';
import { TransactionDropdownService } from './services/transaction-dropdown/transaction-dropdown.service';
import { WalletDataService } from './services/wallets/refresh-wallet/refresh-wallets.service';
import { AcccountDataService } from './services/account-data/acccount-data.service';
import { StorageService } from './services/shared/local-storage/storage.service';
import { TxEnvironmentService } from './services/transaction-environment/tx-environment.service';
import { CopyUtilService } from './services/utils/copy-util/copy-util.service';
import { RightPanelService } from './services/utils/right-panel/right-panel.service';
import { LucideAngularModule } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { XrplStatusBarComponent } from './components/shared/xrpl-status-bar/xrpl-status-bar.component';
import { NetworkModalService } from './services/utils/network-modal/network-modal.service';
import { NavbarStore } from './services/shared/navbar/navbar-store.service';

@Component({
     selector: 'app-root',
     standalone: true,
     imports: [RouterOutlet, CommonModule, WalletPanelComponent, NavbarComponent, NgIcon, LucideAngularModule, XrplStatusBarComponent],
     animations: [trigger('toastAnimation', [transition(':enter', [style({ opacity: 0, transform: 'translateY(100%)' }), animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))]), transition(':leave', [animate('200ms ease-in', style({ opacity: 0, transform: 'translateY(50%)' }))])])],
     templateUrl: './app.component.html',
     styleUrls: ['./app.component.css'],
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent extends WalletDestinationBase implements OnInit {
     @ViewChild(WalletPanelComponent)
     private walletPanel?: WalletPanelComponent;

     readonly isNavigating = signal(false);
     readonly isMobileViewport = signal(typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches);
     readonly pageTitle = signal('XRPL Utility');
     readonly desktopOverlayLeft = signal(300);
     readonly desktopOverlayTop = signal(102);
     readonly desktopWalletOverlayTop = signal(100);
     readonly accountMenuUngroupedCollapsed = signal(false);
     private readonly destroyRef = inject(DestroyRef);
     private readonly router = inject(Router);
     private readonly activatedRoute = inject(ActivatedRoute);
     private readonly titleService = inject(Title);
     public readonly rightPanelService = inject(RightPanelService);
     public readonly networkModalService = inject(NetworkModalService);
     public override readonly copyUtilService: CopyUtilService;
     private readonly navbarStore = inject(NavbarStore);

     sidebarCollapsed = false;
     walletDrawerOpen = signal(true);
     inspectorOpen = signal(false);
     mobileWalletDrawerOpen = signal(false);
     mobileInspectorOpen = signal(false);
     accountMenuOpen = signal(false);
     walletSearch = signal('');
     inspectorTab = signal<'summary' | 'details'>('summary');

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.copyUtilService = copyUtilService;
          const isMobileViewport = typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;
          if (isMobileViewport) {
               this.walletDrawerOpen.set(false);
               this.inspectorOpen.set(false);
               this.mobileWalletDrawerOpen.set(false);
               this.mobileInspectorOpen.set(false);
          }
          this.walletDrawerOpen.set(false);
          effect(() => {
               localStorage.setItem('walletDrawerOpen', this.walletDrawerOpen().toString());
          });
          effect(() => {
               if (typeof document === 'undefined') return;
               const hasMobileOverlay = this.isMobileViewport() && (this.accountMenuOpen() || this.mobileWalletDrawerOpen() || this.mobileInspectorOpen());
               document.documentElement.classList.toggle('mobile-overlay-open', hasMobileOverlay);
               document.body.classList.toggle('mobile-overlay-open', hasMobileOverlay);
               const hasScrollLock = this.accountMenuOpen() || this.walletDrawerOpen() || this.mobileWalletDrawerOpen() || this.inspectorOpen() || this.mobileInspectorOpen();
               document.documentElement.classList.toggle('scroll-locked', hasScrollLock);
               document.body.classList.toggle('scroll-locked', hasScrollLock);
          });
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {}

     protected async refreshAccountObject(_env: any): Promise<void> {
          return;
     }

     protected clearInputFields(): void {
          return;
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address !== this.currentWallet()?.address) {
               const index = this.walletManager.wallets().findIndex(w => w.address === wallet.address);
               if (index !== -1) {
                    this.walletManager.setSelectedIndex(index);
               }
          }
          this.walletDrawerOpen.set(false);
     }

     onWalletGenerated(wallet: Wallet): void {
          const index = this.walletManager.wallets().findIndex(w => w.address === (wallet.address || wallet.classicAddress));
          if (index >= 0) {
               this.walletManager.setSelectedIndex(index);
          }
          this.currentWallet.set(wallet);
          if (this.isMobileViewport()) {
               this.mobileWalletDrawerOpen.set(true);
          } else {
               this.walletDrawerOpen.set(true);
          }
     }

     readonly filteredAccountMenuWallets = computed(() => {
          const query = this.walletSearch().trim().toLowerCase();
          const groups = this.walletManager.groups();
          return this.walletManager
               .wallets()
               .map((wallet, index) => ({
                    wallet,
                    index,
                    groupName: groups.find(group => group.id === wallet.groupId)?.name || 'Ungrouped',
               }))
               .filter(({ wallet, groupName }) => {
                    if (!query) return true;
                    const name = (wallet.name || '').toLowerCase();
                    const address = (wallet.address || wallet.classicAddress || '').toLowerCase();
                    return name.includes(query) || address.includes(query) || groupName.toLowerCase().includes(query);
               });
     });

     readonly groupedAccountMenuWallets = computed(() => {
          const items = this.filteredAccountMenuWallets();
          const groups = this.walletManager.groups();
          const sections = groups
               .map(group => ({
                    groupId: group.id,
                    groupName: group.name,
                    collapsed: group.collapsed,
                    items: items.filter(item => item.wallet.groupId === group.id),
               }))
               .filter(section => section.items.length > 0);
          const ungroupedItems = items.filter(item => {
               const groupId = item.wallet.groupId;
               return !groupId || !groups.some(group => group.id === groupId);
          });
          if (ungroupedItems.length > 0) {
               sections.push({
                    groupId: 'ungrouped',
                    groupName: 'Ungrouped',
                    collapsed: this.accountMenuUngroupedCollapsed(),
                    items: ungroupedItems,
               });
          }
          return sections;
     });

     readonly accountMenuSelectedName = computed(() => {
          const wallet = this.walletManager.currentWallet();
          return wallet?.name || (wallet?.address ? `Wallet ${this.walletManager.selectedIndex() + 1}` : 'Accounts');
     });

     readonly accountMenuSelectedBalance = computed(() => {
          const wallet = this.walletManager.currentWallet();
          const balance = Number(wallet?.balance ?? 0);
          return Number.isFinite(balance) ? balance.toFixed(2) : '0.00';
     });

     readonly accountMenuSelectedAddress = computed(() => {
          const wallet = this.walletManager.currentWallet();
          return wallet?.address || wallet?.classicAddress || '';
     });

     readonly accountMenuSelectedIndex = computed(() => this.walletManager.selectedIndex());

     readonly contextBanner = computed(() => {
          if (!this.hasWallets()) {
               return { kind: 'no-wallets', message: 'No wallets yet. Generate your first wallet to begin.', action: 'Generate Wallet' };
          }

          // const network = this.xrplService.getNetworkName();
          // if (network === 'Mainnet') {
          //      return { kind: 'mainnet', message: 'Mainnet selected. All transactions use real XRP.', action: 'Use Devnet' };
          // }

          if (this.xrplService.isLedgerSyncing() || this.xrplService.ledgerSyncStatus$() !== 'synced') {
               return { kind: 'syncing', message: 'This node is syncing. Some transaction operations may be unavailable.', action: 'View Status' };
          }

          // if (network === 'Devnet') {
          //      return { kind: 'devnet', message: 'You are using Devnet. Transactions have no real-world value.', action: 'Change Network' };
          // }

          return null;
     });

     toggleAccountMenu(): void {
          const willOpen = !this.accountMenuOpen();
          if (willOpen) {
               this.mobileInspectorOpen.set(false);
               this.inspectorOpen.set(false);
               this.mobileWalletDrawerOpen.set(false);
          }
          this.accountMenuOpen.set(willOpen);
          if (willOpen) this.updateDesktopOverlayPosition();
          if (!willOpen) this.walletSearch.set('');
     }

     closeAccountMenu(): void {
          this.accountMenuOpen.set(false);
          this.walletSearch.set('');
     }

     updateDesktopOverlayPosition(): void {
          if (this.isMobileViewport() || typeof document === 'undefined') return;
          requestAnimationFrame(() => {
               const toggle = document.querySelector<HTMLElement>('.desktop-accounts-toggle');
               if (!toggle) return;
               const rect = toggle.getBoundingClientRect();
               this.desktopOverlayLeft.set(Math.round(rect.left));
               this.desktopOverlayTop.set(Math.round(rect.bottom + 4));
               this.desktopWalletOverlayTop.set(Math.round(rect.bottom + 2));
          });
     }

     onSidebarCollapsedChange(collapsed: boolean): void {
          this.sidebarCollapsed = collapsed;
          window.setTimeout(() => this.updateDesktopOverlayPosition(), 200);
     }

     toggleAccountMenuGroup(groupId: string, collapsed: boolean): void {
          if (groupId === 'ungrouped') {
               this.accountMenuUngroupedCollapsed.set(!collapsed);
               return;
          }
          this.walletManager.setGroupCollapsed(groupId, !collapsed);
     }

     setWalletSearch(event: Event): void {
          this.walletSearch.set((event.target as HTMLInputElement).value);
     }

     generateFirstWallet(): void {
          if (this.isMobileViewport()) {
               this.mobileWalletDrawerOpen.set(true);
          } else {
               this.walletDrawerOpen.set(true);
          }

          setTimeout(() => {
               void this.walletPanel?.generateNewAccount();
          }, 0);
     }

     selectMenuWallet(index: number): void {
          const wallet = this.walletManager.wallets()[index];
          if (!wallet) return;
          this.selectWallet(wallet);
          this.closeAccountMenu();
     }

     async refreshAccountMenuWallet(wallet: Wallet): Promise<void> {
          const address = wallet.address || wallet.classicAddress;
          if (!address) return;
          try {
               const client = await this.xrplService.getClient();
               await this.walletDataService.refreshWallets(client, [address]);
          } catch (error) {
               console.error('Refresh account menu wallet failed', error);
          }
     }

     openWalletManagement(): void {
          this.closeAccountMenu();
          if (this.isMobileViewport()) {
               this.mobileInspectorOpen.set(false);
               this.mobileWalletDrawerOpen.set(true);
          } else {
               this.walletDrawerOpen.set(true);
               this.updateDesktopOverlayPosition();
          }
     }

     toggleWalletDrawer(): void {
          if (this.isMobileViewport()) {
               const willOpen = !this.mobileWalletDrawerOpen();
               if (willOpen) {
                    this.mobileInspectorOpen.set(false);
                    this.closeAccountMenu();
               }
               this.mobileWalletDrawerOpen.set(willOpen);
               return;
          }
          this.walletDrawerOpen.update(open => !open);
          if (this.walletDrawerOpen()) this.updateDesktopOverlayPosition();
     }

     toggleInspector(): void {
          if (this.isMobileViewport()) {
               const willOpen = !this.mobileInspectorOpen();
               if (willOpen) {
                    this.mobileWalletDrawerOpen.set(false);
                    this.closeAccountMenu();
               }
               this.mobileInspectorOpen.set(willOpen);
               return;
          }
          this.inspectorOpen.update(open => !open);
     }

     setInspectorTab(tab: 'summary' | 'details'): void {
          this.inspectorTab.set(tab);
     }

     ngOnInit() {
          this.onViewportResize();
          void this.xrplService.getClient().catch(error => {
               console.error('Failed to establish initial XRPL connection:', error);
          });

          this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
               if (event instanceof NavigationStart) {
                    this.isNavigating.set(true);
               } else if (event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError) {
                    if (event instanceof NavigationEnd) {
                         this.txUiService.clearWalletOperationResult();
                         this.inspectorOpen.set(false);
                         this.mobileInspectorOpen.set(false);
                    }
                    this.isNavigating.set(false);
               }
          });

          this.router.events
               .pipe(
                    filter(event => event instanceof NavigationEnd),
                    map(() => this.activatedRoute),
                    map(route => {
                         while (route.firstChild) route = route.firstChild;
                         return route;
                    }),
                    mergeMap(route => route.data),
                    takeUntilDestroyed(this.destroyRef)
               )
               .subscribe(data => {
                    if (data?.['title']) {
                         this.pageTitle.set(data['title']);
                         this.titleService.setTitle(data['title']);
                    } else {
                         this.pageTitle.set('XRPL App');
                         this.titleService.setTitle('XRPL App');
                    }
               });
     }

     @HostListener('window:resize')
     onViewportResize(): void {
          const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;
          const changed = this.isMobileViewport() !== isMobile;
          this.isMobileViewport.set(isMobile);
          this.updateDesktopOverlayPosition();
          if (changed && isMobile) {
               this.walletDrawerOpen.set(false);
               this.inspectorOpen.set(false);
               this.mobileWalletDrawerOpen.set(false);
               this.mobileInspectorOpen.set(false);
          }
     }

     @HostListener('document:click', ['$event'])
     onDocumentClick(event: MouseEvent): void {
          const target = event.target as HTMLElement;
          if (!target.closest('.account-selector-wrap') && !target.closest('.account-selector-menu') && !target.closest('.mobile-drawer-actions')) {
               this.closeAccountMenu();
          }

          if (target.closest('button, input, select, textarea, a.tooltip-link')) return;

          const summaryItem = target.closest('app-summary-item');
          const closeFlag = summaryItem?.querySelector<HTMLElement>('li[data-close-inspector-on-click="true"]');
          if (!closeFlag) return;

          if (this.isMobileViewport()) {
               this.mobileInspectorOpen.set(false);
          } else {
               this.inspectorOpen.set(false);
          }
     }

     @HostListener('document:keydown.escape')
     onEscapeKey(): void {
          this.closeAccountMenu();
          if (this.isMobileViewport()) {
               this.mobileWalletDrawerOpen.set(false);
               this.mobileInspectorOpen.set(false);
          } else {
               this.walletDrawerOpen.set(false);
               this.inspectorOpen.set(false);
          }
     }

     openNetworkModal() {
          this.networkModalService.openModal();
     }

     isBalanceChangesPage(): boolean {
          const url = this.router.url;
          if (!url) return false; // Add this guard clause
          const isBalance = url === '/account-balance-changes' || url.startsWith('/account-balance-changes');
          return isBalance;
     }

     isSignTransactionsPage(): boolean {
          const url = this.router.url;
          return url === '/sign-transactions' || url.startsWith('/sign-transactions?') || url.startsWith('/sign-transactions/');
     }

     refreshAllWalletBalances(): void {
          // Implement the logic to refresh all wallets here
     }
}

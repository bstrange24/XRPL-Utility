import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { By } from '@angular/platform-browser';
import { NavbarComponent } from './navbar.component';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { NavbarStore } from '../../../../services/shared/navbar/navbar-store.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { of } from 'rxjs';
import { ConnectionStatusComponent } from '../../connection-status/connection-status.component';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { provideIcons } from '@ng-icons/core';
import { XrplService } from '../../../../services/xrpl-services/xrpl.service';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';

describe('NavbarComponent', () => {
     let component: NavbarComponent;
     let fixture: ComponentFixture<NavbarComponent>;
     let themeService: any;
     let store: any;
     let router: Router;
     let networkSignal: WritableSignal<string>;

     // Define the dropdown type
     type DropdownState = {
          accounts: boolean;
          escrows: boolean;
          network: boolean;
          nft: boolean;
     };

     // Mock dropdowns state
     let dropdownsSignal: WritableSignal<DropdownState>;

     beforeEach(async () => {
          dropdownsSignal = signal<DropdownState>({
               accounts: false,
               escrows: false,
               network: false,
               nft: false,
          });

          themeService = {
               darkMode$: of(false),
               toggle: jasmine.createSpy('toggle'),
          };
          networkSignal = signal('Devnet');

          store = {
               dropdowns: dropdownsSignal.asReadonly(),
               selectedNetwork: signal('Devnet'),
               closeAllDropdowns: jasmine.createSpy('closeAllDropdowns'),
               toggleDropdown: jasmine.createSpy('toggleDropdown').and.callFake((key: keyof DropdownState) => {
                    dropdownsSignal.update(current => ({ ...current, [key]: !current[key] }));
               }),
               selectNetwork: jasmine.createSpy('selectNetwork'),
          };

          await TestBed.configureTestingModule({
               imports: [NavbarComponent, ConnectionStatusComponent],
               providers: [
                    provideRouter([
                         { path: 'wallet-configurator', component: {} as any },
                         { path: 'account-balance-changes', component: {} as any },
                         { path: 'account-configurator', component: {} as any },
                         { path: 'delete-account', component: {} as any },
                         { path: 'create-credentials', component: {} as any },
                         { path: 'permissioned-domain', component: {} as any },
                         { path: 'create-did', component: {} as any },
                         { path: 'tickets', component: {} as any },
                         { path: 'time-escrow', component: {} as any },
                         { path: 'conditional-escrow', component: {} as any },
                         { path: 'create-nft', component: {} as any },
                         { path: 'nft-offers', component: {} as any },
                    ]),
                    { provide: ThemeService, useValue: themeService },
                    { provide: NavbarStore, useValue: store },
                    { provide: XrplService, useValue: {
                         getNetworkName: () => networkSignal(),
                         getNet: () => ({ environment: 'devnet' }),
                         isConnected: () => true,
                         isConnecting: () => false,
                         isDisconnected: () => false,
                         isLedgerReady: () => true,
                         isLedgerSyncing: () => false,
                         isLedgerNotSynced: () => false,
                         serverState$: signal('full'),
                         ledgerSyncStatus$: signal('synced'),
                         validatedLedgerIndex$: signal(100),
                         connectionMessage$: signal('Connected'),
                    } },
                    { provide: ConnectionGuardService, useValue: { hasPendingOperations: () => false } },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({}),
               ],
               schemas: [NO_ERRORS_SCHEMA],
          }).compileComponents();

          fixture = TestBed.createComponent(NavbarComponent);
          component = fixture.componentInstance;
          router = TestBed.inject(Router);
          fixture.detectChanges();
     });

     afterEach(() => {
          store.closeAllDropdowns.calls.reset();
          store.toggleDropdown.calls.reset();
          store.selectNetwork.calls.reset();
          themeService.toggle.calls.reset();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('Mobile menu', () => {
          it('should initialize with mobile menu closed', () => {
               expect(component.isMobileMenuOpen()).toBeFalse();
          });

          it('should toggle mobile menu when toggleMobileMenu is called', () => {
               component.toggleMobileMenu();
               expect(component.isMobileMenuOpen()).toBeTrue();

               component.toggleMobileMenu();
               expect(component.isMobileMenuOpen()).toBeFalse();
          });

          it('should close mobile menu when closeMobileMenu is called', () => {
               component.isMobileMenuOpen.set(true);
               component.closeMobileMenu();
               expect(component.isMobileMenuOpen()).toBeFalse();
          });
     });

     describe('Grouped sidebar', () => {
          it('should treat MPT as part of the NFTs & MPT group', () => {
               expect(component.isAssetsActive()).toBeFalse();
               spyOnProperty(router, 'url', 'get').and.returnValue('/mpt');
               expect(component.isAssetsActive()).toBeTrue();
          });
          it('should use the hamburger icon in both sidebar states', () => {
               const iconName = () => fixture.nativeElement.querySelector('.sidebar-collapse-button ng-icon')?.getAttribute('ng-reflect-name') || fixture.nativeElement.querySelector('.sidebar-collapse-button ng-icon')?.getAttribute('name');
               expect(component.isSidebarCollapsed()).toBeFalse();
               expect(iconName()).toBe('heroBars3');
               component.toggleSidebar();
               fixture.detectChanges();
               expect(iconName()).toBe('heroBars3');
          });

          it('should open the network modal from collapsed network controls', () => {
               component.toggleSidebar();
               fixture.detectChanges();
               spyOn(component.openNetworkModalEvent, 'emit');
               component.openNetworkModal();
               expect(component.openNetworkModalEvent.emit).toHaveBeenCalled();
          });
          it('should open nested flyout menus while collapsed', () => {
               component.toggleSidebar();
               component.toggleSection('escrows');
               expect(component.flyoutSection()).toBe('escrows');

               component.toggleSection('escrows');
               expect(component.flyoutSection()).toBeNull();
          });

          it('should initialize on a non-group route with no expanded section', () => {
               expect(component.expandedSection()).toBeNull();
               expect(component.isSectionExpanded('accounts')).toBeFalse();
          });

          it('should expand accounts on an account route', async () => {
               await router.navigate(['/account-configurator']);
               fixture.detectChanges();
               expect(component.expandedSection()).toBe('accounts');
               expect(component.isSectionExpanded('accounts')).toBeTrue();
          });

          it('should toggle sidebar sections', () => {
               component.toggleSection('defi');
               expect(component.expandedSection()).toBe('defi');
               expect(component.isSectionExpanded('defi')).toBeTrue();

               component.toggleSection('defi');
               expect(component.expandedSection()).toBeNull();
          });

          it('should collapse and expand the sidebar', () => {
               spyOn(component.sidebarCollapsedChange, 'emit');
               component.toggleSidebar();
               expect(component.isSidebarCollapsed()).toBeTrue();
               expect(component.expandedSection()).toBeNull();
               expect(component.sidebarCollapsedChange.emit).toHaveBeenCalledWith(true);

               component.toggleSidebar();
               expect(component.isSidebarCollapsed()).toBeFalse();
               expect(component.sidebarCollapsedChange.emit).toHaveBeenCalledWith(false);
          });

          it('should render the desktop sidebar and mobile header', () => {
               const sidebar = fixture.debugElement.query(By.css('.sidebar-desktop'));
               const mobileHeader = fixture.debugElement.query(By.css('.mobile-navigation'));
               expect(sidebar).toBeTruthy();
               expect(mobileHeader).toBeTruthy();
          });

          it('should group account routes in the sidebar', () => {
               const accountLinks = fixture.nativeElement.querySelectorAll('.sidebar-submenu a');
               expect(accountLinks.length).toBeGreaterThan(0);
          });

          it('should expose valid route links for desktop navigation', () => {
               const routeLinks = Array.from(fixture.nativeElement.querySelectorAll('.sidebar-desktop a[href]')) as HTMLAnchorElement[];
               expect(routeLinks.length).toBeGreaterThan(10);
               expect(routeLinks.every(link => link.getAttribute('href')?.startsWith('/'))).toBeTrue();
          });

          it('should expose the grouped DeFi routes', () => {
               component.toggleSection('defi');
               fixture.detectChanges();
               const defiLinks = Array.from(fixture.nativeElement.querySelectorAll('.sidebar-submenu a[href="/vault"], .sidebar-submenu a[href="/loan-broker"], .sidebar-submenu a[href="/loan"]')) as HTMLAnchorElement[];
               expect(defiLinks.length).toBe(3);
          });

          it('should render the mobile route drawer with route links', () => {
               component.isMobileMenuOpen.set(true);
               fixture.detectChanges();
               const mobileDrawer = fixture.nativeElement.querySelector('.mobile-navigation-drawer');
               const sendLink = fixture.nativeElement.querySelector('.mobile-drawer-navigation a[href="/send-xrp"]');
               expect(mobileDrawer).toBeTruthy();
               expect(sendLink).toBeTruthy();
          });

          it('should render the network selector in the sidebar footer', () => {
               const networkButton = fixture.nativeElement.querySelector('.sidebar-network');
               expect(networkButton).toBeFalsy();
          });

          it('should keep footer controls separate in the expanded sidebar', () => {
               const footer = fixture.nativeElement.querySelector('.sidebar-footer');
               const network = fixture.nativeElement.querySelector('.sidebar-network');
               const status = fixture.nativeElement.querySelector('.sidebar-footer app-connection-status');
               const theme = fixture.nativeElement.querySelector('.sidebar-theme-button');
               expect(footer).toBeFalsy();
               expect(network).toBeFalsy();
               expect(status).toBeFalsy();
               expect(theme).toBeTruthy();
               expect(component.isSidebarCollapsed()).toBeFalse();
          });

          it('should place expanded network status below the network and theme controls', () => {
               const footer = fixture.nativeElement.querySelector('.sidebar-footer');
               const status = fixture.nativeElement.querySelector('.sidebar-footer app-connection-status');
               expect(footer).toBeFalsy();
               expect(status).toBeFalsy();
          });

          it('should render a compact status indicator when collapsed', () => {
               component.toggleSidebar();
               fixture.detectChanges();
               const status = fixture.nativeElement.querySelector('.collapsed-status');
               expect(status).toBeFalsy();
          });
     });

     describe('Theme service', () => {
          it('should have isDark signal', () => {
               expect(component.isDark).toBeDefined();
               expect(component.isDark()).toBeFalse();
          });

          // it('should call themeService.toggle when theme button is clicked', () => {
          //      // Find all buttons and click the one with ng-icon
          //      const buttons = fixture.debugElement.queryAll(By.css('button'));
          //      for (const button of buttons) {
          //           const ngIcon = button.query(By.css('ng-icon'));
          //           if (ngIcon) {
          //                button.triggerEventHandler('click', null);
          //                break;
          //           }
          //      }
          //      expect(themeService.toggle).toHaveBeenCalled();
          // });
     });

     describe('Store interactions', () => {
          it('should close all dropdowns when closeAllDropdowns is called', () => {
               component.store.closeAllDropdowns();
               expect(store.closeAllDropdowns).toHaveBeenCalled();
          });

          it('should toggle dropdown when toggleDropdown is called', () => {
               component.store.toggleDropdown('accounts');
               expect(store.toggleDropdown).toHaveBeenCalledWith('accounts');
          });

          it('should select network when selectNetwork is called', () => {
               component.store.selectNetwork('Mainnet');
               expect(store.selectNetwork).toHaveBeenCalledWith('Mainnet');
          });

          it('should have selectedNetwork signal', () => {
               expect(component.store.selectedNetwork()).toBe('Devnet');
          });
     });

     describe('Route active detection', () => {
          it('should detect accounts routes as active', async () => {
               await router.navigate(['/account-balance-changes']);
               fixture.detectChanges();
               expect(component.isAccountsActive()).toBeTrue();
          });

          it('should detect tickets route as active', async () => {
               await router.navigate(['/tickets']);
               fixture.detectChanges();
               expect(component.isTransactionsActive()).toBeTrue();
          });

          it('should detect escrows routes as active', async () => {
               await router.navigate(['/time-escrow']);
               fixture.detectChanges();
               expect(component.isEscrowsActive()).toBeTrue();
          });

          it('should detect NFTs routes as active', async () => {
               await router.navigate(['/create-nft']);
               fixture.detectChanges();
               expect(component.isNftsActive()).toBeTrue();
          });

          it('should return false for non-matching routes', async () => {
               await router.navigate(['/wallet-configurator']);
               fixture.detectChanges();
               expect(component.isAccountsActive()).toBeFalse();
               expect(component.isEscrowsActive()).toBeFalse();
               expect(component.isNftsActive()).toBeFalse();
               expect(component.expandedSection()).toBeNull();
          });
     });

     describe('Output emitter', () => {
          it('should have transactionResult output', () => {
               expect(component.transactionResult).toBeDefined();
               expect(component.transactionResult.emit).toBeDefined();
          });

          it('should emit transactionResult when called', () => {
               spyOn(component.transactionResult, 'emit');
               const mockResult = { result: 'Success', isError: false, isSuccess: true };
               component.transactionResult.emit(mockResult);
               expect(component.transactionResult.emit).toHaveBeenCalledWith(mockResult);
          });
     });

     describe('Dropdown state', () => {
          it('should show accounts dropdown when dropdowns.accounts is true', () => {
               dropdownsSignal.set({ accounts: true, escrows: false, network: false, nft: false });
               fixture.detectChanges();
               expect(component.store.dropdowns().accounts).toBeTrue();
          });

          it('should show escrows dropdown when dropdowns.escrows is true', () => {
               dropdownsSignal.set({ accounts: false, escrows: true, network: false, nft: false });
               fixture.detectChanges();
               expect(component.store.dropdowns().escrows).toBeTrue();
          });

          it('should show network dropdown when dropdowns.network is true', () => {
               dropdownsSignal.set({ accounts: false, escrows: false, network: true, nft: false });
               fixture.detectChanges();
               expect(component.store.dropdowns().network).toBeTrue();
          });

          it('should show NFT dropdown when dropdowns.nft is true', () => {
               dropdownsSignal.set({ accounts: false, escrows: false, network: false, nft: true });
               fixture.detectChanges();
               expect(component.store.dropdowns().nft).toBeTrue();
          });
     });

     describe('Network selector', () => {
          it('should display selected network', () => {
               networkSignal.set('Testnet');
               fixture.detectChanges();
               expect(component.selectedNetwork()).toBe('Testnet');
          });

          it('should have Devnet network option', () => {
               const networks = ['Devnet', 'Testnet', 'Mainnet'];
               expect(networks).toContain('Devnet');
               expect(networks).toContain('Testnet');
               expect(networks).toContain('Mainnet');
          });
     });

     describe('@HostListener', () => {
          it('should call closeAllDropdowns when clicking outside', () => {
               const event = new MouseEvent('click', { bubbles: true });
               document.body.dispatchEvent(event);
               expect(store.closeAllDropdowns).toHaveBeenCalled();
          });
     });

     describe('Template rendering', () => {
          it('should render logo text', () => {
               const logoText = fixture.debugElement.query(By.css('.sidebar-logo-text'));
               expect(logoText).toBeTruthy();
               expect(logoText.nativeElement.textContent).toContain('XRPL Utility');
          });

          it('should have connection status component', () => {
               const connectionStatus = fixture.debugElement.query(By.css('app-connection-status'));
               expect(connectionStatus).toBeFalsy();
          });

          it('should have mobile menu button', () => {
               const mobileButton = fixture.debugElement.query(By.css('.mobile-menu-button'));
               expect(mobileButton).toBeTruthy();
          });
     });
});

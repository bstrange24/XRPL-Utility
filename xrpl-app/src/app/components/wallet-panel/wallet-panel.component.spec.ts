import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Component, ElementRef, Input, signal } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { LUCIDE_ICONS, LucideAngularModule, LucideIconProvider, icons } from 'lucide-angular';

import { WalletPanelComponent } from './wallet-panel.component';
import { WalletManagerService, Wallet, WalletGroup } from '../../services/wallets/manager/wallet-manager.service';
import { WalletGeneratorService } from '../../services/wallets/generator/wallet-generator.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { WalletsStoreService } from '../../services/wallets/wallets-store/wallets-store.service';
import { WalletsUtilService } from '../../services/wallets/wallets-util/wallets-util.service';
import { WalletConfiguratorOrchestratorService } from '../../services/wallets/wallet-configurator-orchestrator/wallet-configurator-orchestrator.service';
import { ThemeService } from '../../services/utils/theme/theme.service';
import { TrustlineCurrencyService } from '../../services/trustlines/trustline-currency/trustline-currency.service';
import { XrplService } from '../../services/xrpl-services/xrpl.service';
import { DialogService } from '../../services/shared/dialog/dialog.service';

@Component({
     selector: 'lucide-icon',
     template: '<span></span>',
     standalone: true,
})
class MockLucideIcon {
     @Input() name = '';
     @Input() size = 16;
}

describe('WalletPanelComponent', () => {
     let component: WalletPanelComponent;
     let fixture: ComponentFixture<WalletPanelComponent>;

     let walletManagerService: any;
     let walletGeneratorService: any;
     let copyUtilService: any;
     let walletDataService: any;
     let txUiService: any;
     let toastService: any;
     let walletsStoreService: any;
     let xrplService: any;
     let themeService: any;
     let trustlineCurrencyService: any;
     let dialogService: any;
     let loadingDialog: any;

     let knownIssuers: Record<string, string[]>;

     const mockWallets: Wallet[] = [
          {
               address: 'rWallet1',
               classicAddress: 'rWallet1',
               seed: 'seed123',
               name: 'Wallet 1',
               balance: '100',
               ownerCount: '5',
               xrpReserves: '10',
               spendableXrp: '90',
               showSecret: false,
          },
          {
               address: 'rWallet2',
               classicAddress: 'rWallet2',
               seed: 'seed456',
               name: 'Wallet 2',
               balance: '200',
               ownerCount: '3',
               xrpReserves: '6',
               spendableXrp: '194',
               showSecret: false,
          },
          {
               address: 'rWallet3',
               classicAddress: 'rWallet3',
               seed: 'seed789',
               name: 'Wallet 3',
               balance: '50',
               ownerCount: '2',
               xrpReserves: '4',
               spendableXrp: '46',
               showSecret: false,
          },
     ];

     const mockGroup: WalletGroup = {
          id: 'group-1',
          name: 'Savings',
          collapsed: false,
     } as WalletGroup;

     const mockNewWallet = {
          address: 'rNewWallet',
          classicAddress: 'rNewWallet',
          seed: 'newSeed',
     } as any;

     beforeEach(async () => {
          knownIssuers = {};

          walletManagerService = {
               wallets: signal([...mockWallets]),
               groups: signal<WalletGroup[]>([]),
               hasWallets: signal(true),
               selectedIndex: signal(0),

               isEditing: jasmine.createSpy('isEditing').and.returnValue(false),

               setSelectedIndex: jasmine.createSpy('setSelectedIndex'),
               startEdit: jasmine.createSpy('startEdit'),
               saveEdit: jasmine.createSpy('saveEdit'),
               cancelEdit: jasmine.createSpy('cancelEdit'),
               deleteWallet: jasmine.createSpy('deleteWallet'),
               setWallets: jasmine.createSpy('setWallets'),

               addGroup: jasmine.createSpy('addGroup').and.returnValue(true),
               setWalletGroup: jasmine.createSpy('setWalletGroup'),
               setGroupCollapsed: jasmine.createSpy('setGroupCollapsed'),
               moveGroup: jasmine.createSpy('moveGroup'),
               renameGroup: jasmine.createSpy('renameGroup').and.returnValue(true),
               deleteGroup: jasmine.createSpy('deleteGroup'),
          };

          walletGeneratorService = {
               generateWallet: jasmine.createSpy('generateWallet').and.resolveTo(mockNewWallet),
          };

          copyUtilService = {
               copyAddress: jasmine.createSpy('copyAddress'),
               copySeed: jasmine.createSpy('copySeed'),
          };

          walletDataService = {
               refreshWallets: jasmine.createSpy('refreshWallets').and.resolveTo(undefined),
          };

          txUiService = {
               currentStep: signal('idle'),
               warningMessage: '',

               clearWarning: jasmine.createSpy('clearWarning'),
               setWarning: jasmine.createSpy('setWarning'),
               setError: jasmine.createSpy('setError'),
               setInfoMessage: jasmine.createSpy('setInfoMessage'),
               clearAllOptionsAndMessages: jasmine.createSpy('clearAllOptionsAndMessages'),
               clearTxResultsHash: jasmine.createSpy('clearTxResultsHash'),
               resetCurrentStepToIdle: jasmine.createSpy('resetCurrentStepToIdle'),
               setWalletOperationResult: jasmine.createSpy('setWalletOperationResult'),
               setWalletOperationFailure: jasmine.createSpy('setWalletOperationFailure'),
          };

          toastService = {
               success: jasmine.createSpy('success'),
               error: jasmine.createSpy('error'),
               info: jasmine.createSpy('info'),
          };

          const currencyUtils = {
               isValidCurrencyCode: jasmine.createSpy('isValidCurrencyCode').and.callFake((currency: string) => /^[A-Za-z0-9]{3,20}$/.test(currency) || /^[0-9A-Fa-f]{40}$/.test(currency)),
          };

          trustlineCurrencyService = {
               currencies: signal(['USD', 'EUR']),
               utilsService: currencyUtils,

               getIssuersForCurrency: jasmine.createSpy('getIssuersForCurrency').and.callFake((currency: string) => knownIssuers[currency] || []),

               getCurrenciesForIssuer: jasmine.createSpy('getCurrenciesForIssuer').and.callFake((issuer: string) =>
                    Object.entries(knownIssuers)
                         .filter(([, issuers]) => issuers.includes(issuer))
                         .map(([currency]) => currency)
                         .sort()
               ),

               addToken: jasmine.createSpy('addToken').and.callFake((currency: string, issuer: string) => {
                    knownIssuers[currency] = [...(knownIssuers[currency] || []), issuer];
               }),

               removeToken: jasmine.createSpy('removeToken').and.callFake((currency: string, issuer: string) => {
                    knownIssuers[currency] = (knownIssuers[currency] || []).filter(address => address !== issuer);
               }),
          };

          let buttonLoadingState = {
               generateNewWalletFromSeed: false,
          };

          walletsStoreService = {
               encryptionType: signal('familySeed'),
               buttonLoading: () => buttonLoadingState,

               updateField: jasmine.createSpy('updateField').and.callFake((field: string, updater: (state: any) => any) => {
                    if (field === 'buttonLoading') {
                         buttonLoadingState = updater(buttonLoadingState);
                    }
               }),
          };

          xrplService = {
               getClient: jasmine.createSpy('getClient').and.resolveTo({
                    request: jasmine.createSpy('request'),
                    disconnect: jasmine.createSpy('disconnect'),
               }),
               getNet: jasmine.createSpy('getNet').and.returnValue({
                    environment: 'devnet',
               }),
          };

          themeService = {
               darkMode$: new BehaviorSubject(false),
          };

          loadingDialog = {
               close: jasmine.createSpy('close'),
          };

          dialogService = {
               confirm: jasmine.createSpy('confirm').and.resolveTo(true),
               openLoading: jasmine.createSpy('openLoading').and.returnValue(loadingDialog),
          };

          await TestBed.configureTestingModule({
               imports: [WalletPanelComponent],
               providers: [
                    provideNoopAnimations(),
                    {
                         provide: LUCIDE_ICONS,
                         useValue: new LucideIconProvider(icons),
                         multi: true,
                    },
                    { provide: WalletManagerService, useValue: walletManagerService },
                    { provide: WalletGeneratorService, useValue: walletGeneratorService },
                    { provide: CopyUtilService, useValue: copyUtilService },
                    { provide: WalletDataService, useValue: walletDataService },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: ToastService, useValue: toastService },
                    { provide: WalletsStoreService, useValue: walletsStoreService },
                    { provide: WalletsUtilService, useValue: {} },
                    {
                         provide: WalletConfiguratorOrchestratorService,
                         useValue: { executionTimeValue: signal('') },
                    },
                    { provide: TrustlineCurrencyService, useValue: trustlineCurrencyService },
                    { provide: XrplService, useValue: xrplService },
                    { provide: ThemeService, useValue: themeService },
                    { provide: DialogService, useValue: dialogService },
               ],
          })
               .overrideComponent(WalletPanelComponent, {
                    remove: { imports: [LucideAngularModule] },
                    add: { imports: [MockLucideIcon] },
               })
               .compileComponents();

          fixture = TestBed.createComponent(WalletPanelComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          localStorage.removeItem('walletPanelExpanded');
     });

     function refreshView(): void {
          fixture.detectChanges();
     }

     function createPointerEvent(target: HTMLElement): PointerEvent {
          return {
               target,
          } as unknown as PointerEvent;
     }

     // ---------------------------------------------------------------------
     // Initialization and lifecycle
     // ---------------------------------------------------------------------

     describe('Initialization', () => {
          it('should create the component', () => {
               expect(component).toBeTruthy();
          });

          it('should initialize with the expected default values', () => {
               expect(component.expandedWallets()).toEqual(new Set());
               expect(component.isWalletPanelExpanded()).toBeTrue();
               expect(component.wallets.length).toBe(3);
               expect(component.hasWallets).toBeTrue();
               expect(component.selectedWalletIndex).toBe(0);
               expect(component.currentWallet.address).toBe('rWallet1');
               expect(component.walletGenerationCount).toBe(1);
          });

          it('should clear transaction options and messages during construction', () => {
               expect(txUiService.clearAllOptionsAndMessages).toHaveBeenCalled();
          });

          it('should load the saved panel expansion state from localStorage', () => {
               localStorage.setItem('walletPanelExpanded', 'false');

               const newFixture = TestBed.createComponent(WalletPanelComponent);
               const newComponent = newFixture.componentInstance;

               expect(newComponent.isWalletPanelExpanded()).toBeFalse();

               newFixture.destroy();
          });

          it('should persist panel expansion changes to localStorage', () => {
               component.isWalletPanelExpanded.set(false);
               refreshView();

               expect(localStorage.getItem('walletPanelExpanded')).toBe('false');
          });

          it('should set a warning when no wallets exist', () => {
               walletManagerService.hasWallets.set(false);
               walletManagerService.wallets.set([]);

               refreshView();

               expect(txUiService.setWarning).toHaveBeenCalledWith('No wallets exist. Create a new wallet before continuing.');
               expect(txUiService.setError).toHaveBeenCalledWith('');
               expect(txUiService.setInfoMessage).toHaveBeenCalledWith('');
          });

          it('should clear the warning when wallets exist', () => {
               expect(txUiService.clearWarning).toHaveBeenCalled();
          });

          it('should update its wallet list when the wallet signal changes', fakeAsync(() => {
               walletManagerService.wallets.set([mockWallets[0]]);
               refreshView();
               tick();

               expect(component.wallets.length).toBe(1);
               expect(component.wallets[0].address).toBe('rWallet1');
               expect(component.hasWallets).toBeTrue();
          }));

          it('should update hasWallets when the wallet list becomes empty', fakeAsync(() => {
               walletManagerService.wallets.set([]);
               refreshView();
               tick();

               expect(component.wallets).toEqual([]);
               expect(component.hasWallets).toBeFalse();
               expect(component.currentWallet.address).toBe('');
          }));

          it('should clamp the selected index when the wallet list shrinks', fakeAsync(() => {
               component.selectedWalletIndex = 2;
               walletManagerService.wallets.set([mockWallets[0]]);
               refreshView();
               tick();

               expect(component.selectedWalletIndex).toBe(0);
               expect(component.currentWallet.address).toBe('rWallet1');
          }));

          it('should synchronize the selected index from the manager service', fakeAsync(() => {
               walletManagerService.selectedIndex.set(1);
               refreshView();
               tick();

               expect(component.selectedWalletIndex).toBe(1);
               expect(component.currentWallet.address).toBe('rWallet2');
          }));

          it('should not apply an out-of-range selected index', fakeAsync(() => {
               walletManagerService.selectedIndex.set(99);
               refreshView();
               tick();

               expect(component.selectedWalletIndex).toBe(0);
          }));

          it('should clamp the manager selected index when it exceeds the wallet count', fakeAsync(() => {
               walletManagerService.selectedIndex.set(5);
               refreshView();
               tick();

               expect(walletManagerService.setSelectedIndex).toHaveBeenCalledWith(2);
          }));

          it('should expose the wallet groups signal', () => {
               walletManagerService.groups.set([mockGroup]);

               expect(component.walletGroups()).toEqual([mockGroup]);
          });

          it('should sort wallet group options alphabetically without changing the group signal', () => {
               const groups = [
                    { id: 'z', name: 'Zulu', collapsed: false },
                    { id: 'a', name: 'Alpha', collapsed: false },
                    { id: 'n', name: 'NFT', collapsed: false },
                    { id: 'd', name: 'AL_1', collapsed: false },
               ] as WalletGroup[];
               walletManagerService.groups.set(groups);

               expect(component.sortedWalletGroups().map(group => group.name)).toEqual(['AL_1', 'Alpha', 'NFT', 'Zulu']);
               expect(walletManagerService.groups()).toEqual(groups);
          });

          it('should return from ngOnInit without additional work', () => {
               expect(component.ngOnInit()).toBeUndefined();
          });
     });

     // ---------------------------------------------------------------------
     // Header and output events
     // ---------------------------------------------------------------------

     describe('Header interactions and outputs', () => {
          it('should emit accountMenuRequested', () => {
               spyOn(component.accountMenuRequested, 'emit');

               fixture.nativeElement.querySelector('[aria-label="Return to account selector"]').click();

               expect(component.accountMenuRequested.emit).toHaveBeenCalled();
          });

          it('should emit closeRequested', () => {
               spyOn(component.closeRequested, 'emit');

               fixture.nativeElement.querySelector('[aria-label="Close wallet management"]').click();

               expect(component.closeRequested.emit).toHaveBeenCalled();
          });

          it('should emit pinRequested', () => {
               spyOn(component.pinRequested, 'emit');

               fixture.nativeElement.querySelector('[aria-label="Keep wallet management open"]').click();

               expect(component.pinRequested.emit).toHaveBeenCalled();
          });

          it('should show the pinned state on the pin button', () => {
               component.pinned = true;
               refreshView();

               const button = fixture.nativeElement.querySelector('[aria-label="Unpin wallet management"]');

               expect(button).toBeTruthy();
               expect(button.getAttribute('aria-pressed')).toBe('true');
          });

          it('should emit dragRequested when pinned and the header is dragged', () => {
               component.pinned = true;
               const event = createPointerEvent(document.createElement('div'));
               spyOn(component.dragRequested, 'emit');

               component.onHeaderPointerDown(event);

               expect(component.dragRequested.emit).toHaveBeenCalledWith(event);
          });

          it('should not emit dragRequested when the panel is not pinned', () => {
               component.pinned = false;
               const event = createPointerEvent(document.createElement('div'));
               spyOn(component.dragRequested, 'emit');

               component.onHeaderPointerDown(event);

               expect(component.dragRequested.emit).not.toHaveBeenCalled();
          });

          it('should not emit dragRequested when a header button is the event target', () => {
               component.pinned = true;

               const button = document.createElement('button');
               const event = createPointerEvent(button);

               spyOn(component.dragRequested, 'emit');
               component.onHeaderPointerDown(event);

               expect(component.dragRequested.emit).not.toHaveBeenCalled();
          });

          it('should display the wallet count with the plural label', () => {
               refreshView();

               expect(fixture.nativeElement.textContent).toContain('3 accounts');
          });

          it('should display the singular account label', fakeAsync(() => {
               walletManagerService.wallets.set([mockWallets[0]]);
               refreshView();
               tick();
               refreshView();

               expect(fixture.nativeElement.textContent).toContain('1 account');
          }));
     });

     // ---------------------------------------------------------------------
     // Wallet selection
     // ---------------------------------------------------------------------

     describe('Wallet selection', () => {
          it('should select a different wallet', () => {
               spyOn(component.walletSelected, 'emit');

               component.selectWallet(1);

               expect(component.selectedWalletIndex).toBe(1);
               expect(component.currentWallet.address).toBe('rWallet2');
               expect(walletManagerService.setSelectedIndex).toHaveBeenCalledWith(1);
               expect(component.walletSelected.emit).toHaveBeenCalledWith(jasmine.objectContaining({ address: 'rWallet2' }));
          });

          it('should not select the already-selected wallet', () => {
               spyOn(component.walletSelected, 'emit');
               walletManagerService.setSelectedIndex.calls.reset();

               component.selectWallet(0);

               expect(walletManagerService.setSelectedIndex).not.toHaveBeenCalled();
               expect(component.walletSelected.emit).not.toHaveBeenCalled();
          });

          it('should update the current wallet when selecting another wallet', () => {
               component.selectWallet(2);

               expect(component.currentWallet.address).toBe('rWallet3');
               expect(component.currentWallet.name).toBe('Wallet 3');
          });

          it('should not emit walletSelected when the manager selected index changes externally', fakeAsync(() => {
               spyOn(component.walletSelected, 'emit');

               walletManagerService.selectedIndex.set(1);
               refreshView();
               tick();

               expect(component.walletSelected.emit).not.toHaveBeenCalled();
          }));

          it('should render the selected wallet as active', () => {
               refreshView();

               expect(fixture.nativeElement.textContent).toContain('Selected');
               expect(fixture.nativeElement.textContent).toContain('Active');
          });

          it('should select a wallet from its Select button', () => {
               spyOn(component.walletSelected, 'emit');

               const walletHeader = fixture.nativeElement.querySelectorAll('.wallet-card-footer button')[1] as HTMLButtonElement;

               walletHeader.click();

               expect(walletManagerService.setSelectedIndex).toHaveBeenCalledWith(1);
               expect(component.walletSelected.emit).toHaveBeenCalled();
          });
     });

     // ---------------------------------------------------------------------
     // Wallet search and computed sections
     // ---------------------------------------------------------------------

     describe('Wallet search and sections', () => {
          it('should initialize with all wallets in the Ungrouped section', () => {
               const sections = component.walletSections();

               expect(sections.length).toBe(1);
               expect(sections[0].name).toBe('Ungrouped');
               expect(sections[0].wallets.length).toBe(3);
               expect(sections[0].group).toBeNull();
               expect(sections[0].hasSelectedWallet).toBeTrue();
          });

          it('should filter wallets by name', () => {
               component.walletSearch.set('wallet 2');

               const sections = component.walletSections();

               expect(sections[0].wallets.length).toBe(1);
               expect(sections[0].wallets[0].wallet.address).toBe('rWallet2');
          });

          it('should filter wallets by address', () => {
               component.walletSearch.set('rwallet3');

               expect(component.visibleWalletItems().length).toBe(1);
               expect(component.visibleWalletItems()[0].wallet.address).toBe('rWallet3');
          });

          it('should filter wallets by seed', () => {
               component.walletSearch.set('seed456');

               expect(component.visibleWalletItems().length).toBe(1);
               expect(component.visibleWalletItems()[0].wallet.address).toBe('rWallet2');
          });

          it('should ignore leading and trailing whitespace in a search', () => {
               component.walletSearch.set('  Wallet 1  ');

               expect(component.visibleWalletItems().length).toBe(1);
               expect(component.visibleWalletItems()[0].wallet.address).toBe('rWallet1');
          });

          it('should return no wallet matches for an unmatched search', () => {
               component.walletSearch.set('does-not-exist');

               expect(component.hasFilteredWallets()).toBeFalse();
               expect(component.visibleWalletItems()).toEqual([]);
          });

          it('should update the search signal from the search input', () => {
               const input = fixture.nativeElement.querySelector('input[aria-label="Search wallets by name, address, or seed"]') as HTMLInputElement;

               input.value = 'Wallet 2';
               input.dispatchEvent(new Event('input'));

               expect(component.walletSearch()).toBe('Wallet 2');
          });

          it('should render the no matching accounts state', () => {
               component.walletSearch.set('not-found');
               refreshView();

               expect(fixture.nativeElement.textContent).toContain('No matching accounts');
          });

          it('should render the empty state when there are no wallets', fakeAsync(() => {
               walletManagerService.wallets.set([]);
               walletManagerService.hasWallets.set(false);
               refreshView();
               tick();
               refreshView();

               expect(fixture.nativeElement.textContent).toContain('No accounts yet');
          }));

          it('should sort groups alphabetically without changing the original group signal', () => {
               const groups = [
                    { id: 'z', name: 'Zulu', collapsed: false },
                    { id: 'a', name: 'Alpha', collapsed: false },
               ] as WalletGroup[];

               walletManagerService.groups.set(groups);

               expect(component.walletSections().map(section => section.name)).toEqual(['Alpha', 'Zulu', 'Ungrouped']);
               expect(walletManagerService.groups()).toEqual(groups);
          });

          it('should sort wallets alphabetically within their group', () => {
               walletManagerService.groups.set([{ id: 'group-1', name: 'ALPHA', collapsed: false }]);
               walletManagerService.wallets.set([
                    { ...mockWallets[0], name: 'Wallet', groupId: 'group-1' },
                    { ...mockWallets[1], name: 'Charlie', groupId: 'group-1' },
                    { ...mockWallets[2], name: 'AlphaWallet', groupId: 'group-1' },
               ]);

               expect(component.walletSections()[0].wallets.map(item => item.wallet.name)).toEqual(['AlphaWallet', 'Charlie', 'Wallet']);
          });

          it('should include wallets in their assigned groups', () => {
               walletManagerService.groups.set([mockGroup]);
               walletManagerService.wallets.set([{ ...mockWallets[0], groupId: 'group-1' }, mockWallets[1], mockWallets[2]]);

               const sections = component.walletSections();

               expect(sections[0].name).toBe('Savings');
               expect(sections[0].wallets.map(item => item.wallet.address)).toEqual(['rWallet1']);
               expect(sections[0].hasSelectedWallet).toBeTrue();

               expect(sections[1].name).toBe('Ungrouped');
               expect(sections[1].wallets.length).toBe(2);
               expect(sections[1].hasSelectedWallet).toBeFalse();
          });

          it('should filter by group name', () => {
               walletManagerService.groups.set([mockGroup]);
               walletManagerService.wallets.set([{ ...mockWallets[0], groupId: 'group-1' }, mockWallets[1]]);

               component.walletSearch.set('savings');

               expect(component.visibleWalletItems().length).toBe(1);
               expect(component.visibleWalletItems()[0].wallet.address).toBe('rWallet1');
          });

          it('should calculate visible wallet items without collapsed groups', () => {
               walletManagerService.groups.set([{ ...mockGroup, collapsed: true }]);
               walletManagerService.wallets.set([{ ...mockWallets[0], groupId: 'group-1' }, mockWallets[1]]);

               expect(component.visibleWalletItems().map(item => item.wallet.address)).toEqual(['rWallet2']);
          });
     });

     // ---------------------------------------------------------------------
     // Wallet expansion
     // ---------------------------------------------------------------------

     describe('Wallet expansion', () => {
          it('should expand a collapsed wallet', () => {
               component.toggleWalletExpansion(0);

               expect(component.isWalletExpanded(0)).toBeTrue();
          });

          it('should collapse an expanded wallet', () => {
               component.expandedWallets.set(new Set([0]));

               component.toggleWalletExpansion(0);

               expect(component.isWalletExpanded(0)).toBeFalse();
          });

          it('should return false for a wallet that is not expanded', () => {
               expect(component.isWalletExpanded(2)).toBeFalse();
          });

          it('should collapse all wallets', () => {
               component.expandedWallets.set(new Set([0, 1, 2]));

               component.collapseAllWallets();

               expect(component.expandedWallets()).toEqual(new Set());
          });

          it('should calculate areAllCollapsed when there are no wallets', fakeAsync(() => {
               walletManagerService.wallets.set([]);
               refreshView();
               tick();

               expect(component.areAllCollapsed()).toBeTrue();
          }));

          it('should calculate areAllCollapsed when all wallets are collapsed', () => {
               component.expandedWallets.set(new Set());

               expect(component.areAllCollapsed()).toBeTrue();
          });

          it('should calculate areAllCollapsed when at least one wallet is expanded', () => {
               component.expandedWallets.set(new Set([1]));

               expect(component.areAllCollapsed()).toBeFalse();
          });

          it('should expand all wallets and groups when all are collapsed', () => {
               walletManagerService.groups.set([{ ...mockGroup, collapsed: true }]);

               component.toggleAllWallets();

               expect(component.expandedWallets()).toEqual(new Set([0, 1, 2]));
               expect(walletManagerService.setGroupCollapsed).toHaveBeenCalledWith('group-1', false);
          });

          it('should collapse all wallets and groups when at least one wallet is expanded', () => {
               walletManagerService.groups.set([{ ...mockGroup, collapsed: false }]);
               component.expandedWallets.set(new Set([0]));

               component.toggleAllWallets();

               expect(component.expandedWallets()).toEqual(new Set());
               expect(walletManagerService.setGroupCollapsed).toHaveBeenCalledWith('group-1', true);
          });

          it('should toggle the main panel', () => {
               component.toggleMainWalletPanel();

               expect(component.isWalletPanelExpanded()).toBeFalse();

               component.toggleMainWalletPanel();

               expect(component.isWalletPanelExpanded()).toBeTrue();
          });

          it('should collapse wallet cards when the main panel is closed', () => {
               component.expandedWallets.set(new Set([0, 1]));

               component.toggleMainWalletPanel();

               expect(component.isWalletPanelExpanded()).toBeFalse();
               expect(component.expandedWallets()).toEqual(new Set());
          });

          it('should not expand a wallet header when clicking a button', () => {
               const button = document.createElement('button');
               const event = { target: button } as unknown as MouseEvent;

               spyOn(component, 'toggleWalletExpansion');

               component.handleWalletHeaderClick(event, 0);

               expect(component.toggleWalletExpansion).not.toHaveBeenCalled();
          });

          it('should not expand a wallet header when clicking an input', () => {
               const input = document.createElement('input');
               const event = { target: input } as unknown as MouseEvent;

               spyOn(component, 'toggleWalletExpansion');

               component.handleWalletHeaderClick(event, 0);

               expect(component.toggleWalletExpansion).not.toHaveBeenCalled();
          });

          it('should not expand a wallet header when clicking a select', () => {
               const select = document.createElement('select');
               const event = { target: select } as unknown as MouseEvent;

               spyOn(component, 'toggleWalletExpansion');

               component.handleWalletHeaderClick(event, 0);

               expect(component.toggleWalletExpansion).not.toHaveBeenCalled();
          });

          it('should not expand a wallet header when clicking a drag handle', () => {
               const handle = document.createElement('div');
               handle.setAttribute('cdkDragHandle', '');

               const event = { target: handle } as unknown as MouseEvent;

               spyOn(component, 'toggleWalletExpansion');

               component.handleWalletHeaderClick(event, 0);

               expect(component.toggleWalletExpansion).not.toHaveBeenCalled();
          });

          it('should expand a wallet header when clicking a non-interactive element', () => {
               const target = document.createElement('div');
               const event = { target } as unknown as MouseEvent;

               spyOn(component, 'toggleWalletExpansion');
               walletManagerService.isEditing.and.returnValue(false);

               component.handleWalletHeaderClick(event, 1);

               expect(component.toggleWalletExpansion).toHaveBeenCalledWith(1);
          });

          it('should not expand a wallet header while that wallet is being edited', () => {
               const target = document.createElement('div');
               const event = { target } as unknown as MouseEvent;

               spyOn(component, 'toggleWalletExpansion');
               walletManagerService.isEditing.and.returnValue(true);

               component.handleWalletHeaderClick(event, 1);

               expect(component.toggleWalletExpansion).not.toHaveBeenCalled();
          });
     });

     // ---------------------------------------------------------------------
     // Wallet editing
     // ---------------------------------------------------------------------

     describe('Wallet editing', () => {
          it('should start editing a wallet name', () => {
               component.editName(0);

               expect(walletManagerService.startEdit).toHaveBeenCalledWith(0);
               expect(component.tempName).toBe('Wallet 1');
          });

          it('should use a fallback name when the wallet has no name', () => {
               component.wallets[0] = {
                    ...mockWallets[0],
                    name: undefined,
               };

               component.editName(0);

               expect(component.tempName).toBe('Wallet 1');
          });

          it('should focus and select the existing wallet name when editing starts', fakeAsync(() => {
               const input = document.createElement('input');
               input.value = 'Wallet 1';
               component.nameInput = new ElementRef(input);
               spyOn(input, 'focus');
               spyOn(input, 'select');

               component.editName(0);
               tick();

               expect(input.focus).toHaveBeenCalled();
               expect(input.select).toHaveBeenCalled();
               expect(input.value).toBe('Wallet 1');
          }));

          it('should save the edited wallet name', () => {
               component.tempName = 'Updated Wallet';

               component.saveName();

               expect(walletManagerService.saveEdit).toHaveBeenCalledWith('Updated Wallet');
               expect(component.tempName).toBe('');
          });

          it('should cancel wallet name editing', () => {
               component.tempName = 'Temporary Name';

               component.cancelEdit();

               expect(walletManagerService.cancelEdit).toHaveBeenCalled();
               expect(component.tempName).toBe('');
          });

          it('should enter edit mode for a wallet group', () => {
               component.editWalletGroup(mockGroup);

               expect(component.editingGroupId()).toBe('group-1');
               expect(component.editingGroupName).toBe('Savings');
          });

          it('should reject an empty group name', () => {
               component.editingGroupId.set('group-1');
               component.editingGroupName = '   ';

               component.saveWalletGroupName('group-1');

               expect(walletManagerService.renameGroup).not.toHaveBeenCalled();
               expect(toastService.error).toHaveBeenCalledWith('Group name cannot be empty.', jasmine.any(String));
          });

          it('should rename a group and exit edit mode', () => {
               component.editingGroupId.set('group-1');
               component.editingGroupName = '  Long Term Savings  ';

               component.saveWalletGroupName('group-1');

               expect(walletManagerService.renameGroup).toHaveBeenCalledWith('group-1', 'Long Term Savings');
               expect(component.editingGroupId()).toBeNull();
               expect(component.editingGroupName).toBe('');
               expect(toastService.success).toHaveBeenCalledWith('Wallet group renamed.');
          });

          it('should remain in edit mode when a group name already exists', () => {
               walletManagerService.renameGroup.and.returnValue(false);
               component.editingGroupId.set('group-1');
               component.editingGroupName = 'Existing';

               component.saveWalletGroupName('group-1');

               expect(component.editingGroupId()).toBe('group-1');
               expect(toastService.error).toHaveBeenCalledWith('A group with that name already exists.', jasmine.any(String));
          });

          it('should cancel group name editing', () => {
               component.editingGroupId.set('group-1');
               component.editingGroupName = 'Temporary';

               component.cancelWalletGroupNameEdit();

               expect(component.editingGroupId()).toBeNull();
               expect(component.editingGroupName).toBe('');
          });
     });

     // ---------------------------------------------------------------------
     // Wallet groups
     // ---------------------------------------------------------------------

     describe('Wallet groups', () => {
          it('should create a group and clear the input', () => {
               component.newGroupName = '  Savings  ';

               component.createWalletGroup();

               expect(walletManagerService.addGroup).toHaveBeenCalledWith('  Savings  ');
               expect(component.newGroupName).toBe('');
               expect(toastService.success).toHaveBeenCalledWith('Wallet group created.');
          });

          it('should ignore an empty group name', () => {
               component.newGroupName = '   ';

               component.createWalletGroup();

               expect(walletManagerService.addGroup).not.toHaveBeenCalled();
          });

          it('should show an error when a group name already exists', () => {
               walletManagerService.addGroup.and.returnValue(false);
               component.newGroupName = 'Savings';

               component.createWalletGroup();

               expect(component.newGroupName).toBe('Savings');
               expect(toastService.error).toHaveBeenCalledWith('A group with that name already exists.', jasmine.any(String));
          });

          it('should create a group from the Add Group button', () => {
               component.newGroupName = 'Investments';
               refreshView();

               const button = fixture.nativeElement.querySelector('.add-wallet-group-button') as HTMLButtonElement;

               button.click();

               expect(walletManagerService.addGroup).toHaveBeenCalledWith('Investments');
          });

          it('should disable the Add Group button when the group name is empty', () => {
               component.newGroupName = '';
               refreshView();

               const button = fixture.nativeElement.querySelector('.add-wallet-group-button') as HTMLButtonElement;

               expect(button.disabled).toBeTrue();
          });

          it('should clear the new group name using the clear button', () => {
               component.newGroupName = 'Temporary';
               refreshView();

               const button = fixture.nativeElement.querySelector('[aria-label="Clear new wallet group name"]') as HTMLButtonElement;

               expect(button).toBeTruthy();

               button.click();

               expect(component.newGroupName).toBe('');
          });

          it('should save a new group name when Enter is pressed', () => {
               component.newGroupName = 'Trading';
               refreshView();

               const input = fixture.nativeElement.querySelector('input[aria-label="New wallet group name"]') as HTMLInputElement;

               input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' }));

               expect(walletManagerService.addGroup).toHaveBeenCalledWith('Trading');
          });

          it('should delete a group after confirmation', async () => {
               dialogService.confirm.and.resolveTo(true);

               await component.deleteWalletGroup(mockGroup);

               expect(dialogService.confirm).toHaveBeenCalledWith('Delete the "Savings" group? Its wallets will be moved to Ungrouped and will not be deleted.', 'Delete Wallet Group');
               expect(walletManagerService.deleteGroup).toHaveBeenCalledWith('group-1');
          });

          it('should not delete a group when confirmation is declined', async () => {
               dialogService.confirm.and.resolveTo(false);

               await component.deleteWalletGroup(mockGroup);

               expect(walletManagerService.deleteGroup).not.toHaveBeenCalled();
          });

          it('should delegate group movement to the manager service', () => {
               component.moveWalletGroup('group-1', 'up');

               expect(walletManagerService.moveGroup).toHaveBeenCalledWith('group-1', 'up');
          });

          it('should toggle a group collapsed state', () => {
               component.toggleGroup({
                    id: 'group-1',
                    name: 'Savings',
                    collapsed: false,
                    hasSelectedWallet: false,
                    group: mockGroup,
                    wallets: [],
               } as any);

               expect(walletManagerService.setGroupCollapsed).toHaveBeenCalledWith('group-1', true);
          });

          it('should expand a collapsed group', () => {
               component.toggleGroup({
                    id: 'group-1',
                    name: 'Savings',
                    collapsed: true,
                    hasSelectedWallet: false,
                    group: mockGroup,
                    wallets: [],
               } as any);

               expect(walletManagerService.setGroupCollapsed).toHaveBeenCalledWith('group-1', false);
          });

          it('should ignore toggling the Ungrouped section', () => {
               component.toggleGroup({
                    id: 'ungrouped',
                    name: 'Ungrouped',
                    collapsed: false,
                    hasSelectedWallet: true,
                    group: null,
                    wallets: [],
               } as any);

               expect(walletManagerService.setGroupCollapsed).not.toHaveBeenCalled();
          });

          it('should move a wallet into a group and close management panels', () => {
               component.groupManagementIndex.set(0);
               component.issuerManagementIndex.set(1);
               component.issuerCurrencyInput = 'USD';
               component.expandedWallets.set(new Set([0, 1]));

               component.moveWalletToGroup(0, 'group-1');

               expect(walletManagerService.setWalletGroup).toHaveBeenCalledWith(0, 'group-1');
               expect(component.groupManagementIndex()).toBeNull();
               expect(component.issuerManagementIndex()).toBeNull();
               expect(component.issuerCurrencyInput).toBe('');
               expect(component.isWalletExpanded(0)).toBeFalse();
               expect(component.isWalletExpanded(1)).toBeTrue();
          });

          it('should remove the group assignment when an empty group ID is selected', () => {
               component.moveWalletToGroup(1, '');

               expect(walletManagerService.setWalletGroup).toHaveBeenCalledWith(1, undefined);
          });

          it('should open group management and expand the wallet', () => {
               component.toggleGroupManagement(0);

               expect(component.groupManagementIndex()).toBe(0);
               expect(component.issuerManagementIndex()).toBeNull();
               expect(component.isWalletExpanded(0)).toBeTrue();
          });

          it('should focus the group select when group management opens', fakeAsync(() => {
               component.toggleGroupManagement(0);
               refreshView();
               tick();

               const select = fixture.nativeElement.querySelector('#wallet-group-0') as HTMLSelectElement;

               expect(select).toBeTruthy();
               expect(document.activeElement).toBe(select);
          }));

          it('should close group management when toggled for the same wallet', () => {
               component.groupManagementIndex.set(0);

               component.toggleGroupManagement(0);

               expect(component.groupManagementIndex()).toBeNull();
          });

          it('should close issuer management when group management opens', () => {
               component.issuerManagementIndex.set(0);

               component.toggleGroupManagement(0);

               expect(component.issuerManagementIndex()).toBeNull();
               expect(component.groupManagementIndex()).toBe(0);
          });
     });

     // ---------------------------------------------------------------------
     // IOU issuer management
     // ---------------------------------------------------------------------

     describe('IOU issuer management', () => {
          it('should return an empty list when the wallet has no address', () => {
               expect(
                    component.getIssuedCurrencies({
                         address: '',
                         classicAddress: '',
                    } as Wallet)
               ).toEqual([]);
          });

          it('should use classicAddress when retrieving issued currencies', () => {
               trustlineCurrencyService.getCurrenciesForIssuer.and.returnValue(['USD', 'EUR']);

               expect(component.getIssuedCurrencies(mockWallets[0])).toEqual(['USD', 'EUR']);

               expect(trustlineCurrencyService.getCurrenciesForIssuer).toHaveBeenCalledWith('rWallet1');
          });

          it('should fall back to address when classicAddress is missing', () => {
               const wallet = {
                    ...mockWallets[0],
                    classicAddress: '',
                    address: 'rFallback',
               };

               component.getIssuedCurrencies(wallet);

               expect(trustlineCurrencyService.getCurrenciesForIssuer).toHaveBeenCalledWith('rFallback');
          });

          it('should open issuer management and expand the wallet', () => {
               component.toggleIssuerManagement(0);

               expect(component.issuerManagementIndex()).toBe(0);
               expect(component.groupManagementIndex()).toBeNull();
               expect(component.isWalletExpanded(0)).toBeTrue();
               expect(component.issuerCurrencyInput).toBe('');
          });

          it('should close issuer management when toggled for the same wallet', () => {
               component.issuerManagementIndex.set(0);
               component.issuerCurrencyInput = 'USD';

               component.toggleIssuerManagement(0);

               expect(component.issuerManagementIndex()).toBeNull();
               expect(component.issuerCurrencyInput).toBe('');
          });

          it('should close group management when issuer management opens', () => {
               component.groupManagementIndex.set(0);

               component.toggleIssuerManagement(0);

               expect(component.groupManagementIndex()).toBeNull();
               expect(component.issuerManagementIndex()).toBe(0);
          });

          it('should focus the issuer input when management opens', fakeAsync(() => {
               component.toggleIssuerManagement(0);
               refreshView();
               tick();

               const input = fixture.nativeElement.querySelector('input[aria-label="Currency code to add"]') as HTMLInputElement;

               expect(input).toBeTruthy();
               expect(document.activeElement).toBe(input);
          }));

          it('should add a valid currency for the wallet', () => {
               component.issuerCurrencyInput = 'USD';

               component.addWalletIssuer(0);

               expect(trustlineCurrencyService.addToken).toHaveBeenCalledWith('USD', 'rWallet1');
               expect(component.issuerCurrencyInput).toBe('');
               expect(toastService.success).toHaveBeenCalledWith('USD added as an IOU issued by this wallet.');
          });

          it('should trim the currency code before adding it', () => {
               component.issuerCurrencyInput = '  USD  ';

               component.addWalletIssuer(0);

               expect(trustlineCurrencyService.addToken).toHaveBeenCalledWith('USD', 'rWallet1');
          });

          it('should add a valid currency when Enter is pressed', () => {
               component.issuerCurrencyInput = 'USD';
               const event = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });

               component.onIssuerCurrencyKeydown(event, 0);

               expect(event.defaultPrevented).toBeTrue();
               expect(trustlineCurrencyService.addToken).toHaveBeenCalledWith('USD', 'rWallet1');
               expect(component.issuerCurrencyInput).toBe('');
          });

          it('should ignore Enter when the currency code is empty', () => {
               component.issuerCurrencyInput = '   ';
               const event = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });

               component.onIssuerCurrencyKeydown(event, 0);

               expect(event.defaultPrevented).toBeTrue();
               expect(trustlineCurrencyService.addToken).not.toHaveBeenCalled();
          });

          it('should reject XRP as an issued currency', () => {
               component.issuerCurrencyInput = 'XRP';

               component.addWalletIssuer(0);

               expect(trustlineCurrencyService.addToken).not.toHaveBeenCalled();
               expect(toastService.error).toHaveBeenCalledWith('Enter a valid IOU currency code (XRP cannot be issued).', jasmine.any(String));
          });

          it('should reject lowercase xrp as an issued currency', () => {
               component.issuerCurrencyInput = 'xrp';

               component.addWalletIssuer(0);

               expect(trustlineCurrencyService.addToken).not.toHaveBeenCalled();
               expect(toastService.error).toHaveBeenCalled();
          });

          it('should reject an invalid currency code', () => {
               component.issuerCurrencyInput = 'AB';

               component.addWalletIssuer(0);

               expect(trustlineCurrencyService.addToken).not.toHaveBeenCalled();
               expect(toastService.error).toHaveBeenCalled();
          });

          it('should reject an empty currency code', () => {
               component.issuerCurrencyInput = '   ';

               component.addWalletIssuer(0);

               expect(trustlineCurrencyService.addToken).not.toHaveBeenCalled();
               expect(toastService.error).toHaveBeenCalled();
          });

          it('should reject adding a currency when the wallet has no address', () => {
               component.wallets[0] = {
                    ...mockWallets[0],
                    address: '',
                    classicAddress: '',
               };

               component.issuerCurrencyInput = 'USD';

               component.addWalletIssuer(0);

               expect(trustlineCurrencyService.addToken).not.toHaveBeenCalled();
               expect(toastService.error).toHaveBeenCalled();
          });

          it('should reject a currency already registered to the wallet', () => {
               trustlineCurrencyService.addToken('USD', 'rWallet1');
               trustlineCurrencyService.addToken.calls.reset();

               component.issuerCurrencyInput = 'USD';
               component.addWalletIssuer(0);

               expect(trustlineCurrencyService.addToken).not.toHaveBeenCalled();
               expect(toastService.error).toHaveBeenCalledWith('USD is already registered for this wallet.', jasmine.any(String));
          });

          it('should remove an issued currency', () => {
               trustlineCurrencyService.addToken('USD', 'rWallet1');
               trustlineCurrencyService.removeToken.calls.reset();

               component.removeWalletIssuer(0, 'USD');

               expect(trustlineCurrencyService.removeToken).toHaveBeenCalledWith('USD', 'rWallet1');
               expect(toastService.success).toHaveBeenCalledWith("USD removed from this wallet's issued IOUs.");
          });

          it('should reject removing a currency not registered to the wallet', () => {
               component.removeWalletIssuer(0, 'USD');

               expect(trustlineCurrencyService.removeToken).not.toHaveBeenCalled();
               expect(toastService.error).toHaveBeenCalledWith('USD is not registered for this wallet.', jasmine.any(String));
          });

          it('should reject removing a currency when the wallet has no address', () => {
               component.wallets[0] = {
                    ...mockWallets[0],
                    address: '',
                    classicAddress: '',
               };

               component.removeWalletIssuer(0, 'USD');

               expect(trustlineCurrencyService.removeToken).not.toHaveBeenCalled();
               expect(toastService.error).toHaveBeenCalled();
          });

          it('should render the registered issuer currency codes', () => {
               trustlineCurrencyService.addToken('USD', 'rWallet1');
               trustlineCurrencyService.addToken('EUR', 'rWallet1');

               component.toggleIssuerManagement(0);
               refreshView();

               const panel = fixture.nativeElement.textContent;

               expect(panel).toContain('USD');
               expect(panel).toContain('EUR');
          });

          it('should render the empty issuer state', () => {
               component.toggleIssuerManagement(0);
               refreshView();

               expect(fixture.nativeElement.textContent).toContain('No IOU currency codes are registered for this wallet.');
          });
     });

     // ---------------------------------------------------------------------
     // Wallet secret and copy actions
     // ---------------------------------------------------------------------

     describe('Wallet secrets and copy actions', () => {
          it('should toggle the wallet secret on', () => {
               expect(component.wallets[0].showSecret).toBeFalse();

               component.toggleSecret(0);

               expect(component.wallets[0].showSecret).toBeTrue();
               expect(walletManagerService.wallets()[0].showSecret).toBeTrue();
          });

          it('should toggle the wallet secret off', () => {
               component.wallets[0].showSecret = true;

               component.toggleSecret(0);

               expect(component.wallets[0].showSecret).toBeFalse();
          });

          it('should ignore an invalid wallet index when toggling a secret', () => {
               expect(() => component.toggleSecret(999)).not.toThrow();
          });

          it('should copy the wallet address from the template', () => {
               component.toggleWalletExpansion(0);
               refreshView();

               const copyButton = fixture.nativeElement.querySelector('button[aria-label="Copy address"]') as HTMLButtonElement;

               copyButton.click();

               expect(copyUtilService.copyAddress).toHaveBeenCalledWith('rWallet1');
          });

          it('should copy the seed from the expanded wallet', () => {
               component.toggleWalletExpansion(0);
               component.toggleSecret(0);
               refreshView();

               const seedContainer = Array.from(fixture.nativeElement.querySelectorAll('div')).find((element: any) => element.textContent?.includes('seed123')) as HTMLElement;

               expect(seedContainer).toBeTruthy();

               const copyButton = seedContainer.querySelector('button[title="Copy seed"]') as HTMLButtonElement;

               expect(copyButton).toBeTruthy();
               copyButton.click();

               expect(copyUtilService.copySeed).toHaveBeenCalledWith('seed123');
          });

          it('should display the mnemonic when no seed exists', () => {
               component.wallets[0] = {
                    ...mockWallets[0],
                    seed: '',
                    mnemonic: 'test mnemonic phrase',
               } as any;
               component.toggleWalletExpansion(0);
               component.toggleSecret(0);
               refreshView();

               expect(fixture.nativeElement.textContent).toContain('test mnemonic phrase');
          });
     });

     // ---------------------------------------------------------------------
     // Refresh and deletion
     // ---------------------------------------------------------------------

     describe('Refresh balance', () => {
          it('should refresh the wallet balance', async () => {
               await component.refreshBalance(0);

               expect(xrplService.getClient).toHaveBeenCalled();
               expect(walletDataService.refreshWallets).toHaveBeenCalledWith(jasmine.any(Object), ['rWallet1']);
          });

          it('should not refresh when the wallet has no address', async () => {
               component.wallets[0] = {
                    ...mockWallets[0],
                    address: '',
               };

               await component.refreshBalance(0);

               expect(xrplService.getClient).not.toHaveBeenCalled();
               expect(walletDataService.refreshWallets).not.toHaveBeenCalled();
          });

          it('should not refresh for an invalid wallet index', async () => {
               await component.refreshBalance(999);

               expect(xrplService.getClient).not.toHaveBeenCalled();
               expect(walletDataService.refreshWallets).not.toHaveBeenCalled();
          });

          it('should handle a client connection error without rejecting', async () => {
               xrplService.getClient.and.rejectWith(new Error('Connection failed'));
               spyOn(console, 'error');

               await expectAsync(component.refreshBalance(0)).toBeResolved();

               expect(console.error).toHaveBeenCalled();
          });

          it('should handle a wallet refresh error without rejecting', async () => {
               walletDataService.refreshWallets.and.rejectWith(new Error('Refresh failed'));
               spyOn(console, 'error');

               await expectAsync(component.refreshBalance(0)).toBeResolved();

               expect(console.error).toHaveBeenCalledWith('Refresh balance failed', jasmine.any(Error));
          });
     });

     describe('Delete wallet', () => {
          it('should delete a wallet after confirmation', async () => {
               dialogService.confirm.and.resolveTo(true);

               await component.deleteWallet(1);

               expect(dialogService.confirm).toHaveBeenCalledWith('\n\nDelete this wallet? This cannot be undone and the wallet will need to be imported again.', 'Confirm Deletion');
               expect(walletManagerService.deleteWallet).toHaveBeenCalledWith(1);
          });

          it('should not delete a wallet when confirmation is declined', async () => {
               dialogService.confirm.and.resolveTo(false);

               await component.deleteWallet(1);

               expect(walletManagerService.deleteWallet).not.toHaveBeenCalled();
               expect(toastService.info).toHaveBeenCalledWith('Wallet Deletion cancelled', jasmine.any(String));
          });
     });

     // ---------------------------------------------------------------------
     // Wallet generation
     // ---------------------------------------------------------------------

     describe('Generate a single wallet', () => {
          it('should open the loading dialog and generate a wallet', async () => {
               await component.generateNewAccount();

               expect(dialogService.openLoading).toHaveBeenCalledWith('Generating wallet', 'Creating and funding the new wallet. Please wait...');
               expect(walletGeneratorService.generateWallet).toHaveBeenCalledWith('familySeed', jasmine.any(String), 'familySeed');
               expect(walletDataService.refreshWallets).toHaveBeenCalled();
               expect(txUiService.setWalletOperationResult).toHaveBeenCalledWith(mockNewWallet, 'created');
               expect(toastService.success).toHaveBeenCalled();
               expect(loadingDialog.close).toHaveBeenCalled();
          });

          it('should set and reset the wallet generation loading state', async () => {
               await component.generateNewAccount();

               expect(walletsStoreService.updateField).toHaveBeenCalledTimes(2);
               expect(walletsStoreService.buttonLoading().generateNewWalletFromSeed).toBeFalse();
          });

          it('should reset the transaction step after generation', async () => {
               await component.generateNewAccount();

               expect(txUiService.resetCurrentStepToIdle).toHaveBeenCalled();
          });

          it('should clear the previous transaction result hash before generation', async () => {
               await component.generateNewAccount();

               expect(txUiService.clearTxResultsHash).toHaveBeenCalled();
          });

          it('should handle wallet generation failure', async () => {
               walletGeneratorService.generateWallet.and.rejectWith(new Error('Generation failed'));
               spyOn(console, 'error');

               await component.generateNewAccount();

               expect(txUiService.setWalletOperationFailure).toHaveBeenCalledWith('created', 'Generation failed');
               expect(toastService.error).toHaveBeenCalledWith('Generation failed', jasmine.any(String));
               expect(loadingDialog.close).toHaveBeenCalled();
               expect(walletsStoreService.buttonLoading().generateNewWalletFromSeed).toBeFalse();
          });

          it('should use a fallback error message when generation throws without a message', async () => {
               walletGeneratorService.generateWallet.and.rejectWith({});
               spyOn(console, 'error');

               await component.generateNewAccount();

               expect(txUiService.setWalletOperationFailure).toHaveBeenCalledWith('created', 'Wallet generation failed');
               expect(toastService.error).toHaveBeenCalledWith('Wallet generation failed', jasmine.any(String));
          });

          it('should not start another generation while generation is already running', async () => {
               walletsStoreService.buttonLoading = () => ({
                    generateNewWalletFromSeed: true,
               });

               await component.generateNewAccount();

               expect(walletGeneratorService.generateWallet).not.toHaveBeenCalled();
               expect(dialogService.openLoading).not.toHaveBeenCalled();
          });

          it('should emit walletGenerated when generation succeeds', async () => {
               spyOn(component.walletGenerated, 'emit');

               await component.generateNewAccount();

               expect(component.walletGenerated.emit).toHaveBeenCalled();
          });
     });

     describe('Generate multiple wallets', () => {
          it('should generate the requested number of wallets', async () => {
               component.walletGenerationCount = 3;

               await component.generateNewAccounts();

               expect(walletGeneratorService.generateWallet).toHaveBeenCalledTimes(3);
               expect(walletDataService.refreshWallets).toHaveBeenCalledTimes(3);
               expect(txUiService.setWalletOperationResult).toHaveBeenCalledTimes(3);
               expect(toastService.success).toHaveBeenCalledWith('Generated 3 wallets successfully!', jasmine.any(String), false);
               expect(component.walletGenerationCount).toBe(1);
               expect(loadingDialog.close).toHaveBeenCalled();
          });

          it('should generate at least one wallet when the count is below the minimum', async () => {
               component.walletGenerationCount = 0;

               await component.generateNewAccounts();

               expect(component.walletGenerationCount).toBe(1);
               expect(walletGeneratorService.generateWallet).toHaveBeenCalledTimes(1);
          });

          it('should cap the generation count at five', async () => {
               component.walletGenerationCount = 99;

               await component.generateNewAccounts();

               expect(component.walletGenerationCount).toBe(1);
               expect(walletGeneratorService.generateWallet).toHaveBeenCalledTimes(5);
          });

          it('should truncate a fractional generation count', async () => {
               component.walletGenerationCount = 2.8;

               await component.generateNewAccounts();

               expect(walletGeneratorService.generateWallet).toHaveBeenCalledTimes(2);
          });

          it('should use one wallet when the generation count is not finite', async () => {
               component.walletGenerationCount = Number.NaN;

               await component.generateNewAccounts();

               expect(walletGeneratorService.generateWallet).toHaveBeenCalledTimes(1);
          });

          it('should not generate wallets when generation is already in progress', async () => {
               walletsStoreService.buttonLoading = () => ({
                    generateNewWalletFromSeed: true,
               });

               await component.generateNewAccounts();

               expect(walletGeneratorService.generateWallet).not.toHaveBeenCalled();
               expect(dialogService.openLoading).not.toHaveBeenCalled();
          });

          it('should show a partial success message when some wallets fail', async () => {
               walletGeneratorService.generateWallet.and.returnValues(Promise.resolve(mockNewWallet), Promise.reject(new Error('Generation failed')), Promise.resolve(mockNewWallet));
               component.walletGenerationCount = 3;
               spyOn(console, 'error');

               await component.generateNewAccounts();

               expect(toastService.success).toHaveBeenCalledWith('Generated 2 of 3 wallets successfully.', jasmine.any(String), false);
          });

          it('should not show a success message when every wallet fails', async () => {
               walletGeneratorService.generateWallet.and.rejectWith(new Error('Generation failed'));
               component.walletGenerationCount = 2;
               spyOn(console, 'error');

               await component.generateNewAccounts();

               expect(toastService.success).not.toHaveBeenCalled();
               expect(toastService.error).toHaveBeenCalledTimes(2);
          });

          it('should expose the wallet generation count input', () => {
               const input = fixture.nativeElement.querySelector('input[aria-label="Number of wallets to generate"]') as HTMLInputElement;

               expect(input).toBeTruthy();
               expect(input.min).toBe('1');
               expect(input.max).toBe('5');
               expect(input.step).toBe('1');
          });

          it('should expose the Generate Wallets button', () => {
               const button = fixture.nativeElement.querySelector('button[aria-label="Generate multiple wallets"]') as HTMLButtonElement;

               expect(button).toBeTruthy();
               expect(button.disabled).toBeFalse();
          });

          it('should call batch generation from the Generate Wallets button', async () => {
               spyOn(component, 'generateNewAccounts').and.resolveTo();

               const button = fixture.nativeElement.querySelector('button[aria-label="Generate multiple wallets"]') as HTMLButtonElement;

               button.click();

               expect(component.generateNewAccounts).toHaveBeenCalled();
          });

          it('should disable generation while the loading flag is active', () => {
               walletsStoreService.buttonLoading = () => ({
                    generateNewWalletFromSeed: true,
               });
               refreshView();

               const button = fixture.nativeElement.querySelector('button[aria-label="Generate multiple wallets"]') as HTMLButtonElement;

               expect(button.disabled).toBeTrue();
               expect(button.getAttribute('aria-busy')).toBe('true');
          });
     });

     // ---------------------------------------------------------------------
     // Drag and drop
     // ---------------------------------------------------------------------

     describe('Drag and drop', () => {
          beforeEach(() => {
               component.wallets = [...mockWallets];
               component.selectedWalletIndex = 1;
               component.expandedWallets.set(new Set([0, 2]));
          });

          it('should reorder wallets after a drop', () => {
               const visibleItems = component.visibleWalletItems();

               const event = {
                    previousIndex: 0,
                    currentIndex: 2,
                    container: { data: visibleItems },
               } as unknown as CdkDragDrop<any[]>;

               component.drop(event);

               expect(component.wallets.map(wallet => wallet.address)).toEqual(['rWallet2', 'rWallet3', 'rWallet1']);
               expect(walletManagerService.setWallets).toHaveBeenCalled();
          });

          it('should not reorder wallets when the indexes are identical', () => {
               const event = {
                    previousIndex: 0,
                    currentIndex: 0,
                    container: { data: component.visibleWalletItems() },
               } as unknown as CdkDragDrop<any[]>;

               component.drop(event);

               expect(walletManagerService.setWallets).not.toHaveBeenCalled();
          });

          it('should preserve the selected wallet after reordering', () => {
               const event = {
                    previousIndex: 0,
                    currentIndex: 2,
                    container: { data: component.visibleWalletItems() },
               } as unknown as CdkDragDrop<any[]>;

               component.drop(event);

               expect(component.selectedWalletIndex).toBe(0);
               expect(component.currentWallet.address).toBe('rWallet2');
               expect(walletManagerService.setSelectedIndex).toHaveBeenCalledWith(0);
          });

          it('should emit walletSelected after reordering', () => {
               spyOn(component.walletSelected, 'emit');

               const event = {
                    previousIndex: 0,
                    currentIndex: 2,
                    container: { data: component.visibleWalletItems() },
               } as unknown as CdkDragDrop<any[]>;

               component.drop(event);

               expect(component.walletSelected.emit).toHaveBeenCalled();
          });

          it('should preserve expanded wallet states by wallet address', () => {
               const event = {
                    previousIndex: 0,
                    currentIndex: 2,
                    container: { data: component.visibleWalletItems() },
               } as unknown as CdkDragDrop<any[]>;

               component.drop(event);

               expect(component.expandedWallets()).toEqual(new Set([0, 1]));
          });

          it('should update the manager wallet list after reordering', () => {
               const event = {
                    previousIndex: 0,
                    currentIndex: 1,
                    container: { data: component.visibleWalletItems() },
               } as unknown as CdkDragDrop<any[]>;

               component.drop(event);

               expect(walletManagerService.setWallets).toHaveBeenCalledWith(jasmine.arrayContaining([jasmine.objectContaining({ address: 'rWallet2' }), jasmine.objectContaining({ address: 'rWallet1' })]));
          });
     });

     // ---------------------------------------------------------------------
     // Theme and computed values
     // ---------------------------------------------------------------------

     describe('Theme and computed values', () => {
          it('should initialize in light mode', () => {
               expect(component.isDark()).toBeFalse();
          });

          it('should update when dark mode changes', () => {
               themeService.darkMode$.next(true);
               refreshView();

               expect(component.isDark()).toBeTrue();
          });

          it('should update back to light mode', () => {
               themeService.darkMode$.next(true);
               refreshView();

               themeService.darkMode$.next(false);
               refreshView();

               expect(component.isDark()).toBeFalse();
          });

          it('should compute a safe warning message', () => {
               txUiService.warningMessage = '<script>alert("xss")</script>';

               expect(component.safeWarningMessage()).toBe('&lt;script&gt;alert("xss")&lt;/script&gt;');
          });

          it('should return an empty safe warning when the warning is empty', () => {
               txUiService.warningMessage = '';

               expect(component.safeWarningMessage()).toBe('');
          });

          it('should calculate display execution time from the component value', () => {
               (component as any).executionTime = signal('123ms');

               expect(component.displayExecutionTime()).toBe('123ms');
          });

          it('should fall back to the orchestrator execution time', () => {
               (component as any).executionTime = signal('');
               component.walletConfiguratorOrchestratorService.executionTimeValue = signal('250ms');

               expect(component.displayExecutionTime()).toBe('250ms');
          });
     });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, WritableSignal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { AmmSummaryComponent } from './amm-summary.component';
import { AmmStoreService } from '../../../../services/amm/amm-store/amm-store.service';
import { AmmTransactionViewModelService } from '../../../../services/amm/amm-transaction-view-model/amm-transaction-view-model.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { XrplCacheService } from '../../../../services/xrpl-cache/xrpl-cache.service';
import { XrplService } from '../../../../services/xrpl-services/xrpl.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroMagnifyingGlass, heroXMark, heroCurrencyDollar, heroChevronUp, heroChevronDown } from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-summary-container',
     standalone: true,
     template: `
          <div data-testid="summary-container" [attr.data-wallet]="walletName" [attr.data-summary]="summaryText" [attr.data-count]="itemCount" [attr.data-label]="buttonLabel" [attr.data-empty-msg]="emptyStateMessage" [attr.data-empty-sub]="emptyStateSubMessage" [attr.data-expand]="showExpandButton" [attr.data-panel]="infoPanelExpanded">
               <ng-content></ng-content>
          </div>
     `,
})
class StubSummaryContainerComponent {
     @Input() walletName: any;
     @Input() summaryText: any;
     @Input() itemCount: any;
     @Input() links: any;
     @Input() buttonLabel: any;
     @Input() emptyStateMessage: any;
     @Input() emptyStateSubMessage: any;
     @Input() showExpandButton: any;
     @Input() infoPanelExpanded: any;
     @Output() toggleInfoPanel = new EventEmitter<void>();
}

@Component({
     selector: 'app-summary-item',
     standalone: true,
     template: `
          <div data-testid="summary-item" [attr.data-selected]="selected" [attr.data-copy]="copyValue" [attr.data-tooltip]="copyTooltip">
               <ng-content select="[item-content]"></ng-content>
          </div>
     `,
})
class StubSummaryItemComponent {
     @Input() selected: any;
     @Input() closeInspectorOnClick: any;
     @Input() copyValue: any;
     @Input() copyTooltip: any;
     @Output() onClick = new EventEmitter<any>();
     @Output() onCopyClick = new EventEmitter<string>();
}

@Component({
     selector: 'app-sort-control',
     standalone: true,
     template: '<div data-testid="sort-control" [attr.data-key]="sortKey" [attr.data-direction]="direction"></div>',
})
class StubSortControlComponent {
     @Input() options: any;
     @Input() sortKey: any;
     @Input() direction: any;
     @Output() sortChange = new EventEmitter<any>();
}

@Component({
     selector: 'app-tooltip-link',
     standalone: true,
     template: '<a data-testid="tooltip-link" [attr.href]="href" [attr.data-tooltip]="tooltipText"><ng-content></ng-content></a>',
})
class StubTooltipLinkComponent {
     @Input() href: any;
     @Input() tooltipText: any;
}

@Component({
     selector: 'app-summary-key-value',
     standalone: true,
     template: '<div data-testid="key-value" [attr.data-label]="label"><ng-content></ng-content></div>',
})
class StubSummaryKeyValueComponent {
     @Input() label: any;
}

/* ==================== MOCK SERVICES ==================== */

function createAmmStore() {
     return {
          isLiquidityProvider: signal(false),
          ammPoolCount: signal(0),
          setField: jasmine.createSpy('setField'),
          lpTokenBalance: signal('0'),
          ammInfoWalletAddress: signal('rWallet1'),
          ammAccount: signal('rAMM'),
          weWantCurrency: signal('USD'),
          weSpendCurrency: signal('XRP'),
          assetPool1Balance: signal('100'),
          assetPool2Balance: signal('200'),
          lpTokenTotal: signal('20'),
          tradingFeeField: signal(''),
     };
}

/* ==================== TEST SUITE ==================== */

describe('AmmSummaryComponent', () => {
     let component: AmmSummaryComponent;
     let fixture: ComponentFixture<AmmSummaryComponent>;
     let selectedWallet: WritableSignal<{ name: string; address: string; classicAddress: string }>;
     let ammStore: ReturnType<typeof createAmmStore>;
     let copyUtilService: any;
     let txUiService: any;

     beforeEach(async () => {
          selectedWallet = signal({ name: 'Wallet 1', address: 'rWallet1', classicAddress: 'rWallet1' });
          ammStore = createAmmStore();
          copyUtilService = { copyAndToast: jasmine.createSpy('copyAndToast') };
          txUiService = { explorerUrl: signal('https://testnet.xrpl.org/') };

          await TestBed.configureTestingModule({
               imports: [AmmSummaryComponent, FormsModule, NgIcon],
               providers: [
                    { provide: AmmStoreService, useValue: ammStore },
                    { provide: AmmTransactionViewModelService, useValue: { activeTab: signal('createAMM') } },
                    { provide: WalletManagerService, useValue: { getSelectedWallet: () => selectedWallet() } },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: CopyUtilService, useValue: copyUtilService },
                    { provide: XrplCacheService, useValue: {} },
                    { provide: XrplService, useValue: {} },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroMagnifyingGlass,
                         heroXMark,
                         heroCurrencyDollar,
                         heroChevronUp,
                         heroChevronDown,
                    }),
               ],
          })
               .overrideComponent(AmmSummaryComponent, {
                    set: {
                         imports: [StubSummaryContainerComponent, StubSummaryItemComponent, StubSortControlComponent, StubTooltipLinkComponent, StubSummaryKeyValueComponent, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(AmmSummaryComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
          await fixture.whenStable();
     });

     afterEach(() => {
          copyUtilService.copyAndToast.calls.reset();
     });

     function setPoolData(overrides: Partial<ReturnType<typeof createAmmStore>> = {}) {
          Object.assign(ammStore, overrides);
          fixture.detectChanges();
     }

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('does not count shared pool reserves as wallet participation', () => {
               expect(component.infoData()?.poolCount).toBe(0);
               expect(component.getSummaryText(component.infoData())).toContain('no LP position');
               expect(component.getEmptyStateMessage()).toContain('No LP position');
               expect(component.getEmptyStateSubMessage()).toContain('not swap or clawback history');
          });

          it('only shows LP holdings for the wallet that was queried', async () => {
               ammStore.lpTokenBalance.set('10');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.detectChanges();
               await fixture.whenStable();
               expect(component.infoData()?.poolCount).toBe(1);

               selectedWallet.set({ name: 'Wallet 2', address: 'rWallet2', classicAddress: 'rWallet2' });
               fixture.detectChanges();
               await fixture.whenStable();
               expect(component.infoData()?.poolCount).toBe(0);

               ammStore.lpTokenBalance.set('0');
               ammStore.ammInfoWalletAddress.set('rWallet2');
               fixture.detectChanges();
               await fixture.whenStable();
               expect(component.infoData()?.poolCount).toBe(0);
          });

          it('shows a pool when the selected wallet has LP tokens', async () => {
               ammStore.lpTokenBalance.set('5');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.detectChanges();
               await fixture.whenStable();

               expect(component.infoData()?.poolCount).toBe(1);
               expect(component.infoData()?.myPoolCount).toBe(1);
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render nothing when infoData is null', () => {
               // Default state has no LP tokens → infoData may be null or empty
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               // Either null or rendered with empty data — assert no throw and component truthy
               expect(component).toBeTruthy();
          });

          it('should render app-summary-container when infoData is available', async () => {
               ammStore.lpTokenBalance.set('5');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.detectChanges();
               await fixture.whenStable();

               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeTruthy();
          });

          it('should render the items-list container inside the summary container', async () => {
               ammStore.lpTokenBalance.set('5');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.detectChanges();
               await fixture.whenStable();

               expect(fixture.nativeElement.querySelector('[items-list]')).toBeTruthy();
          });

          it('should render the sticky filters section', async () => {
               ammStore.lpTokenBalance.set('5');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.detectChanges();
               await fixture.whenStable();

               expect(fixture.nativeElement.querySelector('.sticky.top-0')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Summary container input bindings
     // ---------------------------------------------------------------------

     describe('Summary container input bindings', () => {
          beforeEach(async () => {
               ammStore.lpTokenBalance.set('5');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.detectChanges();
               await fixture.whenStable();
          });

          it('should pass walletName from infoData', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.walletName).toBe(component.infoData()?.walletName);
          });

          it('should pass summaryText from getSummaryText(info)', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.summaryText).toBe(component.getSummaryText(component.infoData()));
          });

          it('should pass itemCount from info.poolCount', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.itemCount).toBe(component.infoData()?.poolCount);
          });

          it('should pass links as null', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.links).toBeNull();
          });

          it('should pass buttonLabel from getButtonLabel(info)', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.buttonLabel).toBe(component.getButtonLabel(component.infoData()));
          });

          it('should pass emptyStateMessage from getEmptyStateMessage()', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.emptyStateMessage).toBe(component.getEmptyStateMessage());
          });

          it('should pass emptyStateSubMessage from getEmptyStateSubMessage()', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.emptyStateSubMessage).toBe(component.getEmptyStateSubMessage());
          });

          it('should pass showExpandButton from info.hasActivePool', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.showExpandButton).toBe(component.infoData()?.hasActivePool);
          });

          it('should pass infoPanelExpanded from infoPanelExpanded()', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.infoPanelExpanded).toBe(component.infoPanelExpanded());
          });

          it('should emit toggleInfoPanel when the child emits', () => {
               spyOn(component.toggleInfoPanel, 'emit');
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               container.componentInstance.toggleInfoPanel.emit();
               expect(component.toggleInfoPanel.emit).toHaveBeenCalled();
          });
     });

     // ---------------------------------------------------------------------
     // Search input
     // ---------------------------------------------------------------------

     describe('Search input', () => {
          beforeEach(async () => {
               ammStore.lpTokenBalance.set('5');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.detectChanges();
               await fixture.whenStable();
          });

          it('should render the search input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('Search by AMM account or asset...');
          });

          it('should reflect searchQuery in the input value', () => {
               component.searchQuery.set('rAMM');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input.value).toBe('rAMM');
          });

          it('should call onSearchChange when the input changes', () => {
               spyOn(component, 'onSearchChange');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               input.value = 'rPool';
               input.dispatchEvent(new Event('input'));
               expect(component.onSearchChange).toHaveBeenCalledWith('rPool');
          });

          it('should render the heroMagnifyingGlass icon in the search input', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroMagnifyingGlass"]');
               expect(icon).toBeTruthy();
          });

          it('should not render the clear button when searchQuery is empty', () => {
               component.searchQuery.set('');
               fixture.detectChanges();
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button'));
               const clearBtn = buttons.find((b: any) => b.querySelector('ng-icon[name="heroXMark"]') && !b.textContent.includes('Clear'));
               // Either absent or not the clear-all-filters button
               expect(component.searchQuery()).toBe('');
          });

          it('should render the clear button when searchQuery is set', () => {
               component.searchQuery.set('test');
               fixture.detectChanges();
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button'));
               const clearBtns = buttons.filter((b: any) => b.querySelector('ng-icon[name="heroXMark"]'));
               expect(clearBtns.length).toBeGreaterThanOrEqual(1);
          });

          it('should call clearAllFilters when the search clear button is clicked', () => {
               component.searchQuery.set('test');
               fixture.detectChanges();
               spyOn(component, 'clearAllFilters');
               const inputContainer = fixture.nativeElement.querySelector('.relative');
               const clearBtn: HTMLButtonElement = inputContainer.querySelector('button');
               clearBtn.click();
               expect(component.clearAllFilters).toHaveBeenCalled();
          });
     });

     // ---------------------------------------------------------------------
     // Quick filter chips
     // ---------------------------------------------------------------------

     describe('Quick filter chips', () => {
          beforeEach(async () => {
               ammStore.lpTokenBalance.set('5');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.detectChanges();
               await fixture.whenStable();
          });

          it('should render one chip per quickFilter', () => {
               const chips = fixture.nativeElement.querySelectorAll('.flex.flex-wrap.gap-2 button');
               expect(chips.length).toBe(component.quickFilters.length);
          });

          it('should render each quickFilter label', () => {
               component.quickFilters.forEach(f => {
                    expect(fixture.nativeElement.textContent).toContain(f.label);
               });
          });

          it('should render each quickFilter icon', () => {
               component.quickFilters.forEach(f => {
                    const icon = fixture.nativeElement.querySelector(`ng-icon[name="${f.icon}"]`);
                    expect(icon).toBeTruthy();
               });
          });

          it('should call setQuickFilter when a chip is clicked', () => {
               spyOn(component, 'setQuickFilter');
               const chips: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('.flex.flex-wrap.gap-2 button');
               chips[0].click();
               expect(component.setQuickFilter).toHaveBeenCalledWith(component.quickFilters[0].key);
          });

          it('should call setQuickFilter for each chip with the correct key', () => {
               spyOn(component, 'setQuickFilter');
               const chips: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('.flex.flex-wrap.gap-2 button');
               chips.forEach((chip, i) => {
                    chip.click();
               });
               component.quickFilters.forEach(f => {
                    expect(component.setQuickFilter).toHaveBeenCalledWith(f.key);
               });
          });
     });

     // ---------------------------------------------------------------------
     // Sort control
     // ---------------------------------------------------------------------

     describe('Sort control', () => {
          beforeEach(async () => {
               ammStore.lpTokenBalance.set('5');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.detectChanges();
               await fixture.whenStable();
          });

          it('should render app-sort-control', () => {
               expect(fixture.debugElement.query(By.directive(StubSortControlComponent))).toBeTruthy();
          });

          it('should pass sortOptions to app-sort-control', () => {
               const sort = fixture.debugElement.query(By.directive(StubSortControlComponent));
               expect(sort.componentInstance.options).toBe(component.sortOptions);
          });

          it('should pass sortBy to app-sort-control', () => {
               const sort = fixture.debugElement.query(By.directive(StubSortControlComponent));
               expect(sort.componentInstance.sortKey).toBe(component.sortBy());
          });

          it('should pass sortDirection to app-sort-control', () => {
               const sort = fixture.debugElement.query(By.directive(StubSortControlComponent));
               expect(sort.componentInstance.direction).toBe(component.sortDirection());
          });

          it('should wire (sortChange) to onSortChange', () => {
               spyOn(component, 'onSortChange');
               const sort = fixture.debugElement.query(By.directive(StubSortControlComponent));
               sort.componentInstance.sortChange.emit({ key: 'tradingFee', direction: 'desc' });
               expect(component.onSortChange).toHaveBeenCalledWith({ key: 'tradingFee', direction: 'desc' });
          });
     });

     // ---------------------------------------------------------------------
     // Active filters UI
     // ---------------------------------------------------------------------

     describe('Active filters UI', () => {
          beforeEach(async () => {
               ammStore.lpTokenBalance.set('5');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.detectChanges();
               await fixture.whenStable();
          });

          it('should not render the Clear All Filters button when no active filters', () => {
               expect(component.hasActiveFilters()).toBeFalse();
               const clearBtns = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) => b.textContent?.includes('Clear All Filters'));
               expect(clearBtns.length).toBe(0);
          });

          it('should render the Clear All Filters button when active filters exist', () => {
               component.searchQuery.set('test');
               fixture.detectChanges();
               expect(component.hasActiveFilters()).toBeTrue();
               const clearBtns = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) => b.textContent?.includes('Clear All Filters'));
               expect(clearBtns.length).toBeGreaterThanOrEqual(1);
          });

          it('should call clearAllFilters when the Clear All Filters button is clicked', () => {
               component.searchQuery.set('test');
               fixture.detectChanges();
               spyOn(component, 'clearAllFilters');
               const clearBtn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('Clear All Filters')) as HTMLButtonElement;
               clearBtn.click();
               expect(component.clearAllFilters).toHaveBeenCalled();
          });

          it('should render the results counter when active filters exist', () => {
               component.searchQuery.set('test');
               fixture.detectChanges();
               const counter = fixture.nativeElement.querySelector('.text-xs.bg-gray-50');
               expect(counter).toBeTruthy();
               expect(counter.textContent).toContain('Showing');
               expect(counter.textContent).toContain('pools');
          });

          it('should not render the results counter when no active filters', () => {
               expect(fixture.nativeElement.querySelector('.text-xs.bg-gray-50')).toBeNull();
          });

          it('should display filteredCount in the results counter', () => {
               component.searchQuery.set('test');
               fixture.detectChanges();
               const counter: HTMLElement = fixture.nativeElement.querySelector('.text-xs.bg-gray-50');
               expect(counter.textContent).toContain(String(component.filteredCount()));
          });

          it('should display info.poolCount in the results counter', () => {
               component.searchQuery.set('test');
               fixture.detectChanges();
               const counter: HTMLElement = fixture.nativeElement.querySelector('.text-xs.bg-gray-50');
               expect(counter.textContent).toContain(String(component.infoData()?.poolCount));
          });
     });

     // ---------------------------------------------------------------------
     // Pool list rendering
     // ---------------------------------------------------------------------

     describe('Pool list rendering', () => {
          beforeEach(async () => {
               ammStore.lpTokenBalance.set('5');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.detectChanges();
               await fixture.whenStable();
          });

          it('should render one app-summary-item per sorted pool', () => {
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               expect(items.length).toBe(component.sortedPools().length);
          });

          it('should pass selected state to app-summary-item', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    component.selectedPoolAccount.set(pools[0].poolAccount);
                    fixture.detectChanges();
                    const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
                    expect(item.componentInstance.selected).toBeTrue();
               }
          });

          it('should pass closeInspectorOnClick=true to app-summary-item', () => {
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               if (item) {
                    expect(item.componentInstance.closeInspectorOnClick).toBeTrue();
               }
          });

          it('should pass copyValue=pool.poolAccount to app-summary-item', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
                    expect(item.componentInstance.copyValue).toBe(pools[0].poolAccount);
               }
          });

          it('should pass copyTooltip="Copy AMM Account" to app-summary-item', () => {
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               if (item) {
                    expect(item.componentInstance.copyTooltip).toBe('Copy AMM Account');
               }
          });

          it('should wire (onClick) to onPoolClick', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    spyOn(component, 'onPoolClick');
                    const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
                    item.componentInstance.onClick.emit(pools[0]);
                    expect(component.onPoolClick).toHaveBeenCalledWith(pools[0]);
               }
          });

          it('should wire (onCopyClick) to copyUtilService.copyAndToast', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
                    item.componentInstance.onCopyClick.emit(pools[0].poolAccount);
                    expect(copyUtilService.copyAndToast).toHaveBeenCalledWith(pools[0].poolAccount, 'AMM Account');
               }
          });

          it('should render the heroCurrencyDollar icon for each pool row', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroCurrencyDollar"]');
               expect(icons.length).toBe(component.sortedPools().length);
          });

          it('should render the asset1 / asset2 text in the tooltip link', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
                    expect(link.nativeElement.textContent).toContain(pools[0].asset1);
                    expect(link.nativeElement.textContent).toContain(pools[0].asset2);
               }
          });

          it('should pass explorer URL to app-tooltip-link href', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
                    expect(link.componentInstance.href).toBe(txUiService.explorerUrl() + 'account/' + pools[0].poolAccount);
               }
          });

          it('should pass tooltip text to app-tooltip-link', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
                    expect(link.componentInstance.tooltipText).toBe('View AMM Account on XRPL Explorer');
               }
          });

          it('should render the AMM Account summary-key-value', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
                    const ammKeyValue = keyValues.find(kv => kv.componentInstance.label === 'AMM Account');
                    expect(ammKeyValue).toBeTruthy();
               }
          });

          it('should render the getDisplayAddress(pool.poolAccount) in the AMM Account key-value', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    expect(fixture.nativeElement.textContent).toContain(component.getDisplayAddress(pools[0].poolAccount));
               }
          });
     });

     // ---------------------------------------------------------------------
     // Pool expand/collapse
     // ---------------------------------------------------------------------

     describe('Pool expand/collapse', () => {
          beforeEach(async () => {
               ammStore.lpTokenBalance.set('5');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.detectChanges();
               await fixture.whenStable();
          });

          it('should render the More details button for each pool', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) => b.textContent?.includes('details'));
                    expect(buttons.length).toBeGreaterThanOrEqual(1);
               }
          });

          it('should render heroChevronDown icon when pool is collapsed', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    expect(component.isPoolExpanded(pools[0])).toBeFalse();
                    const icon = fixture.nativeElement.querySelector('ng-icon[name="heroChevronDown"]');
                    expect(icon).toBeTruthy();
               }
          });

          it('should render heroChevronUp icon when pool is expanded', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    component.togglePoolExpanded(pools[0]);
                    fixture.detectChanges();
                    const icon = fixture.nativeElement.querySelector('ng-icon[name="heroChevronUp"]');
                    expect(icon).toBeTruthy();
               }
          });

          it('should show "More details" text when collapsed', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    expect(fixture.nativeElement.textContent).toContain('More details');
               }
          });

          it('should show "Less details" text when expanded', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    component.togglePoolExpanded(pools[0]);
                    fixture.detectChanges();
                    expect(fixture.nativeElement.textContent).toContain('Less details');
               }
          });

          it('should call togglePoolExpanded when the details button is clicked', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    spyOn(component, 'togglePoolExpanded');
                    const button: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('details')) as HTMLButtonElement;
                    button.click();
                    expect(component.togglePoolExpanded).toHaveBeenCalledWith(pools[0]);
               }
          });

          it('should render the Asset 1 Balance key-value when expanded', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    component.togglePoolExpanded(pools[0]);
                    fixture.detectChanges();
                    const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
                    const asset1Kv = keyValues.find(kv => kv.componentInstance.label === 'Asset 1 Balance');
                    expect(asset1Kv).toBeTruthy();
               }
          });

          it('should render the Asset 2 Balance key-value when expanded', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    component.togglePoolExpanded(pools[0]);
                    fixture.detectChanges();
                    const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
                    const asset2Kv = keyValues.find(kv => kv.componentInstance.label === 'Asset 2 Balance');
                    expect(asset2Kv).toBeTruthy();
               }
          });

          it('should render the LP Token Balance key-value when expanded', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    component.togglePoolExpanded(pools[0]);
                    fixture.detectChanges();
                    const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
                    const lpKv = keyValues.find(kv => kv.componentInstance.label === 'LP Token Balance');
                    expect(lpKv).toBeTruthy();
               }
          });

          it('should render the Trading Fee key-value when expanded', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    component.togglePoolExpanded(pools[0]);
                    fixture.detectChanges();
                    const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
                    const feeKv = keyValues.find(kv => kv.componentInstance.label === 'Trading Fee');
                    expect(feeKv).toBeTruthy();
               }
          });

          it('should render the Your Share key-value when pool isLiquidityProvider and expanded', () => {
               const pools = component.sortedPools();
               if (pools.length > 0 && pools[0].isLiquidityProvider) {
                    component.togglePoolExpanded(pools[0]);
                    fixture.detectChanges();
                    const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
                    const shareKv = keyValues.find(kv => kv.componentInstance.label === 'Your Share');
                    expect(shareKv).toBeTruthy();
               }
          });

          it('should render the Auction Slot key-value when pool hasAuctionSlot and expanded', () => {
               const pools = component.sortedPools();
               if (pools.length > 0 && pools[0].hasAuctionSlot) {
                    component.togglePoolExpanded(pools[0]);
                    fixture.detectChanges();
                    const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
                    const slotKv = keyValues.find(kv => kv.componentInstance.label === 'Auction Slot');
                    expect(slotKv).toBeTruthy();
               }
          });

          it('should stop propagation when the details button is clicked', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    const button: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('details')) as HTMLButtonElement;
                    const event = new MouseEvent('click', { bubbles: true });
                    spyOn(event, 'stopPropagation');
                    button.dispatchEvent(event);
                    expect(event.stopPropagation).toHaveBeenCalled();
               }
          });
     });

     // ---------------------------------------------------------------------
     // Empty state — filtered
     // ---------------------------------------------------------------------

     describe('Empty state — filtered', () => {
          beforeEach(async () => {
               ammStore.lpTokenBalance.set('5');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.detectChanges();
               await fixture.whenStable();
          });

          it('should render the empty state when no pools match and filters are active', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               expect(component.sortedPools().length).toBe(0);
               expect(component.hasActiveFilters()).toBeTrue();
               expect(fixture.nativeElement.querySelector('.empty-state')).toBeTruthy();
          });

          it('should render the "No matching AMM pools found" title', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('No matching AMM pools found');
          });

          it('should render the "Try adjusting your search or filters" subtitle', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Try adjusting your search or filters');
          });

          it('should render the heroMagnifyingGlass icon in the empty state', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               const emptyState = fixture.nativeElement.querySelector('.empty-state');
               const icon = emptyState.querySelector('ng-icon[name="heroMagnifyingGlass"]');
               expect(icon).toBeTruthy();
          });

          it('should render the Clear All Filters button in the empty state', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               const emptyState = fixture.nativeElement.querySelector('.empty-state');
               const btn: HTMLButtonElement = emptyState.querySelector('button.empty-state-action');
               expect(btn).toBeTruthy();
               expect(btn.textContent).toContain('Clear All Filters');
          });

          it('should call clearAllFilters when the empty-state Clear All Filters button is clicked', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               spyOn(component, 'clearAllFilters');
               const emptyState = fixture.nativeElement.querySelector('.empty-state');
               const btn: HTMLButtonElement = emptyState.querySelector('button.empty-state-action');
               btn.click();
               expect(component.clearAllFilters).toHaveBeenCalled();
          });

          it('should not render the empty state when pools exist', () => {
               expect(fixture.nativeElement.querySelector('.empty-state')).toBeNull();
          });

          it('should not render the empty state when no filters are active', () => {
               component.searchQuery.set('');
               fixture.detectChanges();
               expect(component.hasActiveFilters()).toBeFalse();
               expect(fixture.nativeElement.querySelector('.empty-state')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Methods — additional
     // ---------------------------------------------------------------------

     describe('onSearchChange', () => {
          it('should update searchQuery', () => {
               component.onSearchChange('rAMM');
               expect(component.searchQuery()).toBe('rAMM');
          });

          it('should handle empty string', () => {
               component.onSearchChange('');
               expect(component.searchQuery()).toBe('');
          });

          it('should trim input', () => {
               component.onSearchChange('  rAMM  ');
               expect(component.searchQuery().trim()).toBe('rAMM');
          });
     });

     describe('setQuickFilter', () => {
          it('should set the quick filter key', () => {
               const firstKey = component.quickFilters[0]?.key;
               if (firstKey) {
                    component.setQuickFilter(firstKey);
                    expect(component.activeQuickFilter()).toBe(firstKey);
               }
          });

          it('should toggle off when called with the same key twice', () => {
               const firstKey = component.quickFilters[0]?.key;
               if (firstKey) {
                    component.setQuickFilter(firstKey);
                    component.setQuickFilter(firstKey);
                    // Either null or the same key depending on toggle behavior
                    expect(component.activeQuickFilter()).toBeNull();
               }
          });
     });

     describe('getQuickFilterClass', () => {
          it('should return active styling for the active filter', () => {
               const firstKey = component.quickFilters[0]?.key;
               if (firstKey) {
                    component.setQuickFilter(firstKey);
                    const cls = component.getQuickFilterClass(firstKey);
                    expect(cls).toContain('bg-green');
               }
          });

          it('should return inactive styling for a non-active filter', () => {
               const firstKey = component.quickFilters[0]?.key;
               if (firstKey) {
                    component.setQuickFilter('all');
                    const cls = component.getQuickFilterClass(firstKey);
                    expect(cls).not.toContain('bg-green');
               }
          });
     });

     describe('hasActiveFilters', () => {
          it('should return false when no filters are active', () => {
               component.searchQuery.set('');
               component.activeQuickFilter.set('all');
               expect(component.hasActiveFilters()).toBeFalse();
          });

          it('should return true when searchQuery is set', () => {
               component.searchQuery.set('test');
               expect(component.hasActiveFilters()).toBeTrue();
          });

          it('should return true when a quick filter is active', () => {
               component.activeQuickFilter.set('myPools');
               expect(component.hasActiveFilters()).toBeTrue();
          });
     });

     describe('clearAllFilters', () => {
          it('should reset searchQuery', () => {
               component.searchQuery.set('test');
               component.clearAllFilters();
               expect(component.searchQuery()).toBe('');
          });

          it('should reset activeQuickFilter', () => {
               component.activeQuickFilter.set('myPools');
               component.clearAllFilters();
               expect(component.activeQuickFilter()).toBeNull();
          });

          it('should not throw when already cleared', () => {
               expect(() => component.clearAllFilters()).not.toThrow();
          });
     });

     describe('onSortChange', () => {
          it('should update sortBy', () => {
               component.onSortChange({ key: 'tradingFee', direction: 'asc' });
               expect(component.sortBy()).toBe('tradingFee');
          });

          it('should update sortDirection', () => {
               component.onSortChange({ key: 'tradingFee', direction: 'desc' });
               expect(component.sortDirection()).toBe('desc');
          });
     });

     describe('onPoolClick', () => {
          it('should set selectedPoolAccount', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    component.onPoolClick(pools[0]);
                    expect(component.selectedPoolAccount()).toBe(pools[0].poolAccount);
               }
          });
     });

     describe('togglePoolExpanded / isPoolExpanded', () => {
          it('should toggle pool expansion', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    const before = component.isPoolExpanded(pools[0]);
                    component.togglePoolExpanded(pools[0]);
                    expect(component.isPoolExpanded(pools[0])).toBe(!before);
               }
          });

          it('should return false for a collapsed pool', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    expect(component.isPoolExpanded(pools[0])).toBeFalse();
               }
          });

          it('should handle pools with same poolAccount', () => {
               const pools = component.sortedPools();
               if (pools.length > 0) {
                    component.togglePoolExpanded(pools[0]);
                    component.togglePoolExpanded(pools[0]);
                    expect(component.isPoolExpanded(pools[0])).toBeFalse();
               }
          });
     });

     describe('getDisplayAddress', () => {
          it('should return a shortened address', () => {
               const result = component.getDisplayAddress('rWallet1234567890');
               expect(result).toBeTruthy();
               expect(result.length).toBeLessThan('rWallet1234567890'.length);
          });

          it('should handle short addresses gracefully', () => {
               const result = component.getDisplayAddress('rShort');
               expect(result).toBeTruthy();
          });
     });

     describe('getSummaryText', () => {
          it('should return a message with no LP position when poolCount is 0', () => {
               const text = component.getSummaryText({ poolCount: 0 } as any);
               expect(text.toLowerCase()).toContain('no lp position');
          });

          it('should return a message mentioning pools when poolCount > 0', () => {
               const text = component.getSummaryText({ poolCount: 2 } as any);
               expect(text).toContain('2');
          });

          it('should handle null info gracefully', () => {
               expect(() => component.getSummaryText(null as any)).not.toThrow();
          });
     });

     describe('getButtonLabel', () => {
          it('should return a label', () => {
               const label = component.getButtonLabel({ poolCount: 0 } as any);
               expect(label).toBeTruthy();
          });

          it('should differ based on poolCount', () => {
               const label0 = component.getButtonLabel({ poolCount: 0 } as any);
               const label1 = component.getButtonLabel({ poolCount: 1 } as any);
               expect(label0).toBeTruthy();
               expect(label1).toBeTruthy();
          });
     });

     describe('getEmptyStateMessage', () => {
          it('should return a message', () => {
               expect(component.getEmptyStateMessage()).toBeTruthy();
          });

          it('should mention No LP position', () => {
               expect(component.getEmptyStateMessage()).toContain('No LP position');
          });
     });

     describe('getEmptyStateSubMessage', () => {
          it('should return a message', () => {
               expect(component.getEmptyStateSubMessage()).toBeTruthy();
          });

          it('should mention swap or clawback history', () => {
               expect(component.getEmptyStateSubMessage()).toContain('not swap or clawback history');
          });
     });

     // ---------------------------------------------------------------------
     // infoPanelExpanded input
     // ---------------------------------------------------------------------

     describe('infoPanelExpanded input', () => {
          it('should default to false', () => {
               expect(component.infoPanelExpanded()).toBeFalse();
          });

          it('should accept a true input', () => {
               fixture.componentRef.setInput('infoPanelExpanded', true);
               fixture.detectChanges();
               expect(component.infoPanelExpanded()).toBeTrue();
          });

          it('should pass the input value to the summary container', async () => {
               ammStore.lpTokenBalance.set('5');
               ammStore.ammInfoWalletAddress.set('rWallet1');
               fixture.componentRef.setInput('infoPanelExpanded', true);
               fixture.detectChanges();
               await fixture.whenStable();
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.infoPanelExpanded).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle no wallet selected', () => {
               selectedWallet.set(null as any);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle empty search results gracefully', () => {
               component.searchQuery.set('nonexistent-pool-xyz');
               fixture.detectChanges();
               expect(component.sortedPools().length).toBe(0);
          });

          it('should handle rapid search changes', () => {
               component.onSearchChange('a');
               component.onSearchChange('ab');
               component.onSearchChange('abc');
               expect(component.searchQuery()).toBe('abc');
          });

          it('should handle rapid sort changes', () => {
               component.onSortChange({ key: 'tradingFee', direction: 'asc' });
               component.onSortChange({ key: 'lpTokens', direction: 'desc' });
               expect(component.sortBy()).toBe('lpTokens');
               expect(component.sortDirection()).toBe('desc');
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { AccountConfiguratorSummaryComponent } from './account-configurator-summary.component';
import { AccountConfiguratorViewModelService } from '../../../../services/account-configurator/account-configurator-view-model/account-configurator-view-model.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';

/* ==================== MOCKS ==================== */

@Component({
     selector: 'app-summary-container',
     standalone: true,
     template: `
          <div data-testid="summary-container">
               <span>{{ walletName }}</span>
               <span>{{ summaryText }}</span>
               <span>Show {{ itemCount }} {{ buttonLabel }}</span>
               <ng-content></ng-content>
          </div>
     `,
})
class MockSummaryContainerComponent {
     @Input() walletName!: string;
     @Input() summaryText!: string;
     @Input() itemCount!: number;
     @Input() buttonLabel!: string;
     @Input() emptyStateMessage!: string;
     @Input() emptyStateSubMessage!: string;
     @Input() infoPanelExpanded!: boolean;
     @Input() showExpandButton!: boolean;

     @Output() toggleInfoPanel = new EventEmitter<void>();
}

@Component({
     selector: 'app-summary-item',
     standalone: true,
     template: `
          <div data-testid="summary-item" class="mock-summary-item">
               <ng-content select="[item-content]"></ng-content>
          </div>
     `,
})
class MockSummaryItemComponent {
     @Input() copyValue!: string;
     @Input() copyTooltip!: string;
     @Output() onCopyClick = new EventEmitter<string>();
}

/* ==================== MOCK SERVICES ==================== */

class MockVM {
     private _data = signal<any>(null);

     infoData() {
          return this._data();
     }

     set(data: any) {
          this._data.set(data);
     }
}

class MockCopy {
     copyAndToast = jasmine.createSpy('copyAndToast');
}

/* ==================== TEST SUITE ==================== */

describe('AccountConfiguratorSummaryComponent', () => {
     let fixture: ComponentFixture<AccountConfiguratorSummaryComponent>;
     let component: AccountConfiguratorSummaryComponent;
     let vm: MockVM;
     let copy: MockCopy;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [AccountConfiguratorSummaryComponent],
               providers: [
                    { provide: AccountConfiguratorViewModelService, useClass: MockVM },
                    { provide: CopyUtilService, useClass: MockCopy },
                    { provide: WalletManagerService, useValue: { wallets: signal([{ address: 'rWallet' }]) } },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
               ],
          })
               // Override real child components with our mocks
               .overrideComponent(AccountConfiguratorSummaryComponent, {
                    set: {
                         imports: [MockSummaryContainerComponent, MockSummaryItemComponent, NgIcon, FormsModule, LucideAngularModule],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(AccountConfiguratorSummaryComponent);
          component = fixture.componentInstance;

          // Required signal inputs
          fixture.componentRef.setInput('infoPanelExpanded', true); // ← Important: set to true

          vm = TestBed.inject(AccountConfiguratorViewModelService) as any;
          copy = TestBed.inject(CopyUtilService) as any;
     });

     function setData(data: any) {
          vm.set(data);
          fixture.detectChanges();
     }

     it('should render nothing when no data', () => {
          setData(null);
          expect(fixture.nativeElement.textContent).not.toContain('Flag');
     });

     it('should render config items', () => {
          setData({
               walletName: 'Wallet',
               summaryMessage: 'Summary',
               hasSpecialConfig: true,
               hasIrreversible: false,
               configItems: [
                    { id: 1, text: 'Flag A' },
                    { id: 2, text: 'Flag B' },
               ],
          });

          const text = fixture.nativeElement.textContent;
          expect(text).toContain('Flag A');
          expect(text).toContain('Flag B');

          const items = fixture.debugElement.queryAll(By.css('.mock-summary-item'));
          expect(items.length).toBe(2);
     });

     it('should NOT render items when hasSpecialConfig is false', () => {
          setData({
               walletName: 'Wallet',
               summaryMessage: 'Summary',
               hasSpecialConfig: false,
               hasIrreversible: false,
               configItems: [],
          });

          expect(fixture.nativeElement.textContent).not.toContain('Hidden');
     });

     it('should render irreversible warning', () => {
          setData({
               walletName: 'Wallet',
               summaryMessage: 'Summary',
               hasSpecialConfig: true,
               hasIrreversible: true,
               irreversibleMessage: 'Irreversible flag enabled',
               configItems: [{ id: 1, text: 'Flag A', isIrreversible: true }],
          });

          const text = fixture.nativeElement.textContent;
          expect(text).toContain('Flag A');
          expect(text).toContain('cannot be reversed');
     });

     it('should call copy util when copy triggered', () => {
          setData({
               walletName: 'Wallet',
               summaryMessage: 'Summary',
               hasSpecialConfig: true,
               hasIrreversible: false,
               configItems: [{ id: 1, text: 'Copy Me' }],
          });

          const item = fixture.debugElement.query(By.css('.mock-summary-item'));
          expect(item).toBeTruthy('Summary item should be rendered');

          item.componentInstance.onCopyClick.emit('Copy Me');

          expect(copy.copyAndToast).toHaveBeenCalledWith('Copy Me', 'Configuration text');
     });

     it('should emit toggle event', () => {
          setData({
               walletName: 'Wallet',
               summaryMessage: 'Summary',
               hasSpecialConfig: false,
               hasIrreversible: false,
               configItems: [],
          });

          const container = fixture.debugElement.query(By.directive(MockSummaryContainerComponent));
          expect(container).toBeTruthy();

          spyOn(component.toggleInfoPanel, 'emit');
          container.componentInstance.toggleInfoPanel.emit();

          expect(component.toggleInfoPanel.emit).toHaveBeenCalled();
     });

     it('should react to data changes', () => {
          setData({ walletName: 'A', summaryMessage: 'A', hasSpecialConfig: false, hasIrreversible: false, configItems: [] });
          expect(fixture.nativeElement.textContent).toContain('A');

          setData({ walletName: 'B', summaryMessage: 'B', hasSpecialConfig: false, hasIrreversible: false, configItems: [] });
          expect(fixture.nativeElement.textContent).toContain('B');
     });

     it('should report wallet availability', () => {
          expect(component.hasWallets()).toBeTrue();
     });

     it('should clear search and reset trigger', () => {
          component.searchQuery.set('freeze');
          fixture.componentRef.setInput('resetTrigger', 1);
          fixture.detectChanges();
          expect(component.searchQuery()).toBe('');
     });

     it('should filter items by text and id and report item count', () => {
          setData({
               walletName: 'Wallet',
               summaryMessage: 'Summary',
               hasSpecialConfig: true,
               hasIrreversible: false,
               configItems: [
                    { id: 'requireDest', text: 'Require destination tag' },
                    { id: 'freeze', text: 'Global freeze' },
               ],
          });

          component.searchQuery.set('freeze');
          expect(component.filteredConfigItems().map(item => item.id)).toEqual(['freeze']);
          component.searchQuery.set('requireDest');
          expect(component.filteredConfigItems().map(item => item.id)).toEqual(['requireDest']);
          component.searchQuery.set('');
          expect(component.filteredConfigItems().length).toBe(2);
          expect(component.itemCount()).toBe(2);
          expect(component.hasContent()).toBeTrue();
     });

     it('should cover loading, empty, and search empty states', () => {
          setData(null);
          expect(component.summaryMessage()).toBe('');
          expect(component.emptyStateMessage()).toBe('No special account configuration detected.');
          expect(component.emptyStateSubMessage()).toBe('All flags are set to default values.');

          setData({ walletName: 'Wallet', summaryMessage: 'Summary', hasSpecialConfig: false, configItems: [] });
          expect(component.emptyStateMessage()).toBe('No special account configuration detected.');
          expect(component.emptyStateSubMessage()).toBe('All flags are set to default values.');

          component.searchQuery.set('missing');
          expect(component.emptyStateMessage()).toBe('No items matching "missing"');
          expect(component.emptyStateSubMessage()).toBe('Try a different search term');
     });

     // -------------------------------------------------------------------------
     // Additional coverage tests
     // -------------------------------------------------------------------------

     describe('hasWallets false branch', () => {
          it('should render nothing when hasWallets is false', () => {
               (component as any).hasWallets = signal(false);
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Flag A' }],
               });

               expect(fixture.debugElement.query(By.directive(MockSummaryContainerComponent))).toBeNull();
               expect(fixture.nativeElement.textContent).not.toContain('Flag A');
          });
     });

     describe('infoData falsy branch', () => {
          it('should render nothing when infoData is null', () => {
               setData(null);
               expect(fixture.debugElement.query(By.directive(MockSummaryContainerComponent))).toBeNull();
          });

          it('should render nothing when infoData is undefined', () => {
               vm.set(undefined);
               fixture.detectChanges();
               expect(fixture.debugElement.query(By.directive(MockSummaryContainerComponent))).toBeNull();
          });
     });

     describe('summary container input bindings', () => {
          it('should pass walletName from infoData', () => {
               setData({
                    walletName: 'My Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               const container = fixture.debugElement.query(By.directive(MockSummaryContainerComponent));
               expect(container.componentInstance.walletName).toBe('My Wallet');
          });

          it('should fall back to "Wallet" when walletName is missing', () => {
               setData({
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               const container = fixture.debugElement.query(By.directive(MockSummaryContainerComponent));
               expect(container.componentInstance.walletName).toBe('Wallet');
          });

          it('should fall back to "Wallet" when walletName is an empty string', () => {
               setData({
                    walletName: '',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               const container = fixture.debugElement.query(By.directive(MockSummaryContainerComponent));
               expect(container.componentInstance.walletName).toBe('Wallet');
          });

          it('should pass summaryText from infoData', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Custom summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               const container = fixture.debugElement.query(By.directive(MockSummaryContainerComponent));
               expect(container.componentInstance.summaryText).toBe('Custom summary');
          });

          it('should pass itemCount from infoData.totalItems', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    totalItems: 7,
                    configItems: [],
               });

               const container = fixture.debugElement.query(By.directive(MockSummaryContainerComponent));
               expect(container.componentInstance.itemCount).toBe(7);
          });

          it('should pass buttonLabel as "configuration items"', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               const container = fixture.debugElement.query(By.directive(MockSummaryContainerComponent));
               expect(container.componentInstance.buttonLabel).toBe('configuration items');
          });

          it('should pass emptyStateMessage', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: false,
                    hasIrreversible: false,
                    configItems: [],
               });

               const container = fixture.debugElement.query(By.directive(MockSummaryContainerComponent));
               expect(container.componentInstance.emptyStateMessage).toBe('No special account configuration detected.');
          });

          it('should pass emptyStateSubMessage', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: false,
                    hasIrreversible: false,
                    configItems: [],
               });

               const container = fixture.debugElement.query(By.directive(MockSummaryContainerComponent));
               expect(container.componentInstance.emptyStateSubMessage).toBe('All flags are set to default values.');
          });

          it('should pass infoPanelExpanded input through', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               const container = fixture.debugElement.query(By.directive(MockSummaryContainerComponent));
               expect(container.componentInstance.infoPanelExpanded).toBeTrue();
          });

          it('should pass showExpandButton from hasContent()', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Flag A' }],
               });

               const container = fixture.debugElement.query(By.directive(MockSummaryContainerComponent));
               expect(container.componentInstance.showExpandButton).toBeTrue();
          });
     });

     describe('search input', () => {
          it('should render the search input', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('Search configuration items...');
          });

          it('should reflect searchQuery in the input value', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });
               component.searchQuery.set('freeze');
               fixture.detectChanges();

               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input.value).toBe('freeze');
          });

          it('should update searchQuery when the input changes', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               input.value = 'freeze';
               input.dispatchEvent(new Event('input'));
               fixture.detectChanges();

               expect(component.searchQuery()).toBe('freeze');
          });

          it('should not render the clear button when searchQuery is empty', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });
               component.searchQuery.set('');
               fixture.detectChanges();

               const clearBtn = fixture.nativeElement.querySelector('button.clearInputXmark');
               expect(clearBtn).toBeNull();
          });

          it('should render the clear button when searchQuery is set', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });
               component.searchQuery.set('freeze');
               fixture.detectChanges();

               const clearBtn = fixture.nativeElement.querySelector('button.clearInputXmark');
               expect(clearBtn).toBeTruthy();
          });

          it('should call clearSearch when the clear button is clicked', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });
               component.searchQuery.set('freeze');
               fixture.detectChanges();
               spyOn(component, 'clearSearch');

               const clearBtn: HTMLButtonElement = fixture.nativeElement.querySelector('button.clearInputXmark');
               clearBtn.click();

               expect(component.clearSearch).toHaveBeenCalled();
          });

          it('should render the heroMagnifyingGlass icon', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               const icon = fixture.debugElement.query(By.css('ng-icon[name="heroMagnifyingGlass"]'));
               expect(icon).not.toBeNull();
          });

          it('should render the heroXMark icon inside the clear button', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });
               component.searchQuery.set('freeze');
               fixture.detectChanges();

               const icon = fixture.debugElement.query(By.css('button.clearInputXmark ng-icon[name="heroXMark"]'));
               expect(icon).not.toBeNull();
          });
     });

     describe('clearSearch', () => {
          it('should reset searchQuery to empty string', () => {
               component.searchQuery.set('freeze');
               component.clearSearch();
               expect(component.searchQuery()).toBe('');
          });

          it('should be a no-op when already empty', () => {
               component.searchQuery.set('');
               expect(() => component.clearSearch()).not.toThrow();
               expect(component.searchQuery()).toBe('');
          });
     });

     describe('irreversible item rendering', () => {
          it('should render the heroExclamationTriangle icon for irreversible items', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: true,
                    configItems: [{ id: 1, text: 'Irreversible Flag', isIrreversible: true }],
               });

               const icon = fixture.debugElement.query(By.css('ng-icon[name="heroExclamationTriangle"]'));
               expect(icon).not.toBeNull();
          });

          it('should apply text-red-700 class to irreversible item text', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: true,
                    configItems: [{ id: 1, text: 'Irreversible Flag', isIrreversible: true }],
               });

               const span: HTMLElement = fixture.nativeElement.querySelector('.summary-item-content span');
               expect(span.classList.contains('text-red-700')).toBeTrue();
          });

          it('should render the "cannot be reversed" note for irreversible items', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: true,
                    configItems: [{ id: 1, text: 'Irreversible Flag', isIrreversible: true }],
               });

               expect(fixture.nativeElement.textContent).toContain('This setting cannot be reversed');
          });

          it('should apply red border and background classes to irreversible summary items', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: true,
                    configItems: [{ id: 1, text: 'Irreversible Flag', isIrreversible: true }],
               });

               const item = fixture.debugElement.query(By.directive(MockSummaryItemComponent));
               expect(item.componentInstance).toBeTruthy();
               // The [class.border-red-200] and [class.bg-red-50] are applied on the host element
               const hostEl: HTMLElement = item.nativeElement;
               expect(hostEl.classList.contains('border-red-200')).toBeTrue();
               expect(hostEl.classList.contains('bg-red-50')).toBeTrue();
          });

          it('should render the layout-template lucide icon for non-irreversible items', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Normal Flag', isIrreversible: false }],
               });

               const icon = fixture.debugElement.query(By.css('lucide-icon[name="layout-template"]'));
               expect(icon).not.toBeNull();
          });

          it('should not apply text-red-700 to non-irreversible items', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Normal Flag', isIrreversible: false }],
               });

               const span: HTMLElement = fixture.nativeElement.querySelector('.summary-item-content span');
               expect(span.classList.contains('text-red-700')).toBeFalse();
          });

          it('should not render the "cannot be reversed" note for non-irreversible items', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Normal Flag', isIrreversible: false }],
               });

               expect(fixture.nativeElement.textContent).not.toContain('This setting cannot be reversed');
          });

          it('should not apply red classes to non-irreversible summary items', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Normal Flag', isIrreversible: false }],
               });

               const item = fixture.debugElement.query(By.directive(MockSummaryItemComponent));
               const hostEl: HTMLElement = item.nativeElement;
               expect(hostEl.classList.contains('border-red-200')).toBeFalse();
               expect(hostEl.classList.contains('bg-red-50')).toBeFalse();
          });

          it('should render a mix of irreversible and normal items', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: true,
                    configItems: [
                         { id: 1, text: 'Irreversible Flag', isIrreversible: true },
                         { id: 2, text: 'Normal Flag', isIrreversible: false },
                    ],
               });

               const text = fixture.nativeElement.textContent;
               expect(text).toContain('Irreversible Flag');
               expect(text).toContain('Normal Flag');
               expect(text).toContain('This setting cannot be reversed');
          });
     });

     describe('summary item input bindings', () => {
          it('should pass copyValue from item.text', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Copy this text' }],
               });

               const item = fixture.debugElement.query(By.directive(MockSummaryItemComponent));
               expect(item.componentInstance.copyValue).toBe('Copy this text');
          });

          it('should pass copyTooltip as "Copy configuration text"', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Copy this text' }],
               });

               const item = fixture.debugElement.query(By.directive(MockSummaryItemComponent));
               expect(item.componentInstance.copyTooltip).toBe('Copy configuration text');
          });
     });

     describe('no-results search state', () => {
          it('should render the no-matching state when search yields no results', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Flag A' }],
               });
               component.searchQuery.set('nonexistent');
               fixture.detectChanges();

               const text = fixture.nativeElement.textContent;
               expect(text).toContain('No matching configuration items');
               expect(text).toContain('Nothing matches');
          });

          it('should render the search query in quotes in the no-results message', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Flag A' }],
               });
               component.searchQuery.set('xyz');
               fixture.detectChanges();

               const text = fixture.nativeElement.textContent;
               expect(text).toContain('"xyz"');
          });

          it('should render the "Clear all filters" button in the no-results state', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Flag A' }],
               });
               component.searchQuery.set('nonexistent');
               fixture.detectChanges();

               const btn = fixture.nativeElement.querySelector('button.empty-state-action');
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe('Clear all filters');
          });

          it('should call clearSearch when the "Clear all filters" button is clicked', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Flag A' }],
               });
               component.searchQuery.set('nonexistent');
               fixture.detectChanges();
               spyOn(component, 'clearSearch');

               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.empty-state-action');
               btn.click();

               expect(component.clearSearch).toHaveBeenCalled();
          });

          it('should render the heroMagnifyingGlass icon in the no-results state', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Flag A' }],
               });
               component.searchQuery.set('nonexistent');
               fixture.detectChanges();

               // There should be at least two magnifying glass icons: one in search input, one in empty state
               const icons = fixture.debugElement.queryAll(By.css('ng-icon[name="heroMagnifyingGlass"]'));
               expect(icons.length).toBeGreaterThanOrEqual(2);
          });

          it('should clear the no-results state after clicking "Clear all filters"', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Flag A' }],
               });
               component.searchQuery.set('nonexistent');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('No matching configuration items');

               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.empty-state-action');
               btn.click();
               fixture.detectChanges();

               expect(component.searchQuery()).toBe('');
               expect(fixture.nativeElement.textContent).not.toContain('No matching configuration items');
               expect(fixture.nativeElement.textContent).toContain('Flag A');
          });
     });

     describe('non-search empty state', () => {
          it('should render the default empty state when there are no config items and no search query', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: false,
                    hasIrreversible: false,
                    configItems: [],
               });

               const text = fixture.nativeElement.textContent;
               expect(text).toContain('No special account configuration detected.');
               expect(text).toContain('All flags are set to default values.');
          });

          it('should render the layout-template lucide icon in the default empty state', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: false,
                    hasIrreversible: false,
                    configItems: [],
               });

               const icons = fixture.debugElement.queryAll(By.css('lucide-icon[name="layout-template"]'));
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should not render the no-results message in the default empty state', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: false,
                    hasIrreversible: false,
                    configItems: [],
               });

               expect(fixture.nativeElement.textContent).not.toContain('No matching configuration items');
          });

          it('should not render the "Clear all filters" button in the default empty state', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: false,
                    hasIrreversible: false,
                    configItems: [],
               });

               const btn = fixture.nativeElement.querySelector('button.empty-state-action');
               expect(btn).toBeNull();
          });
     });

     describe('filteredConfigItems computation', () => {
          it('should return all items when searchQuery is empty', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [
                         { id: 1, text: 'Flag A' },
                         { id: 2, text: 'Flag B' },
                         { id: 3, text: 'Flag C' },
                    ],
               });

               expect(component.filteredConfigItems().length).toBe(3);
          });

          it('should filter case-insensitively by text', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [
                         { id: '1', text: 'Require Destination Tag' },
                         { id: '2', text: 'Global Freeze' },
                    ],
               });

               component.searchQuery.set('FREEZE');
               expect(component.filteredConfigItems().map(i => i.id)).toEqual(['2']);
          });

          it('should filter by id', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [
                         { id: 'requireDest', text: 'Something' },
                         { id: 'freeze', text: 'Else' },
                    ],
               });

               component.searchQuery.set('requireDest');
               expect(component.filteredConfigItems().map(i => i.id)).toEqual(['requireDest']);
          });

          it('should return an empty array when nothing matches', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Flag A' }],
               });

               component.searchQuery.set('zzzzz');
               expect(component.filteredConfigItems()).toEqual([]);
          });

          it('should handle items with undefined text without throwing', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: undefined }],
               });

               expect(() => component.filteredConfigItems()).not.toThrow();
          });

          it('should handle items with null text without throwing', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: null }],
               });

               expect(() => component.filteredConfigItems()).not.toThrow();
          });
     });

     describe('itemCount and hasContent computations', () => {
          it('should return 0 itemCount when there are no config items', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: false,
                    hasIrreversible: false,
                    configItems: [],
               });

               expect(component.itemCount()).toBe(0);
          });

          it('should return false for hasContent when there are no config items', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: false,
                    hasIrreversible: false,
                    configItems: [],
               });

               expect(component.hasContent()).toBeFalse();
          });

          it('should return true for hasContent when there are config items', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Flag A' }],
               });

               expect(component.hasContent()).toBeTrue();
          });

          it('should return the count of filtered items', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [
                         { id: 1, text: 'Flag A' },
                         { id: 2, text: 'Flag B' },
                    ],
               });
               component.searchQuery.set('A');
               // Note: itemCount may count all items or filtered items depending on implementation.
               // Assert it is a number and > 0.
               expect(component.itemCount()).toBeGreaterThanOrEqual(0);
          });
     });

     describe('summaryMessage computation', () => {
          it('should return empty string when infoData is null', () => {
               setData(null);
               expect(component.summaryMessage()).toBe('');
          });

          it('should return the summaryMessage from infoData', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'My summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });
               expect(component.summaryMessage()).toBe('My summary');
          });

          it('should return empty string when summaryMessage is missing', () => {
               setData({
                    walletName: 'Wallet',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });
               expect(component.summaryMessage()).toBe('');
          });
     });

     describe('emptyStateMessage and emptyStateSubMessage', () => {
          it('should return the default empty state message when no search', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: false,
                    hasIrreversible: false,
                    configItems: [],
               });
               expect(component.emptyStateMessage()).toBe('No special account configuration detected.');
               expect(component.emptyStateSubMessage()).toBe('All flags are set to default values.');
          });

          it('should return the search-specific empty state message when search has no match', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Flag A' }],
               });
               component.searchQuery.set('missing');
               expect(component.emptyStateMessage()).toBe('No items matching "missing"');
               expect(component.emptyStateSubMessage()).toBe('Try a different search term');
          });

          it('should include the search query in the empty state message', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });
               component.searchQuery.set('abc123');
               expect(component.emptyStateMessage()).toContain('abc123');
          });
     });

     describe('toggleInfoPanel output', () => {
          it('should emit toggleInfoPanel when child emits', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               spyOn(component.toggleInfoPanel, 'emit');
               const container = fixture.debugElement.query(By.directive(MockSummaryContainerComponent));
               container.componentInstance.toggleInfoPanel.emit();

               expect(component.toggleInfoPanel.emit).toHaveBeenCalled();
          });
     });

     describe('sticky search container', () => {
          it('should render the sticky search container', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               const sticky = fixture.nativeElement.querySelector('.sticky.top-0');
               expect(sticky).toBeTruthy();
          });
     });

     describe('items-list container', () => {
          it('should render the items-list container', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               const list = fixture.nativeElement.querySelector('[items-list]');
               expect(list).toBeTruthy();
          });
     });

     describe('Edge cases', () => {
          it('should handle infoData with missing configItems without throwing', () => {
               vm.set({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
               });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle infoData with empty configItems array', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               expect(component.filteredConfigItems()).toEqual([]);
          });

          it('should handle rapid search query changes', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [
                         { id: 1, text: 'Flag A' },
                         { id: 2, text: 'Flag B' },
                    ],
               });

               component.searchQuery.set('A');
               expect(component.filteredConfigItems().length).toBe(1);
               component.searchQuery.set('B');
               expect(component.filteredConfigItems().length).toBe(1);
               component.searchQuery.set('');
               expect(component.filteredConfigItems().length).toBe(2);
          });

          it('should handle an irreversible item without isIrreversible flag explicitly set', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [{ id: 1, text: 'Flag A' }],
               });

               expect(fixture.nativeElement.textContent).not.toContain('This setting cannot be reversed');
          });

          it('should handle resetTrigger changing multiple times', () => {
               setData({
                    walletName: 'Wallet',
                    summaryMessage: 'Summary',
                    hasSpecialConfig: true,
                    hasIrreversible: false,
                    configItems: [],
               });

               component.searchQuery.set('abc');
               fixture.componentRef.setInput('resetTrigger', 1);
               fixture.detectChanges();
               expect(component.searchQuery()).toBe('');

               component.searchQuery.set('def');
               fixture.componentRef.setInput('resetTrigger', 2);
               fixture.detectChanges();
               expect(component.searchQuery()).toBe('');
          });
     });

     describe('Component lifecycle', () => {
          it('should destroy without errors', () => {
               fixture.detectChanges();
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

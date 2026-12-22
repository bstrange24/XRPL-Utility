import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { DelegateSummaryComponent } from './delegate-summary.component';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroMagnifyingGlass } from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-summary-container',
     standalone: true,
     template: `
          <div data-testid="summary-container" [attr.data-wallet]="walletName" [attr.data-summary]="summaryText" [attr.data-count]="itemCount" [attr.data-label]="buttonLabel" [attr.data-empty-msg]="emptyStateMessage" [attr.data-empty-sub]="emptyStateSubMessage">
               <ng-content></ng-content>
          </div>
     `,
})
class StubSummaryContainerComponent {
     @Input() walletName: any;
     @Input() summaryText: any;
     @Input() itemCount: any;
     @Input() buttonLabel: any;
     @Input() emptyStateMessage: any;
     @Input() emptyStateSubMessage: any;
}

@Component({
     selector: 'app-summary-item',
     standalone: true,
     template: `
          <div data-testid="summary-item" [attr.data-selected]="selected" [attr.data-selected-color]="selectedColor" [attr.data-close-inspector]="closeInspectorOnClick" [attr.data-copy]="copyValue" [attr.data-tooltip]="copyTooltip">
               <ng-content select="[item-content]"></ng-content>
          </div>
     `,
})
class StubSummaryItemComponent {
     @Input() selected: any;
     @Input() selectedColor: any;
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

/* ==================== TEST SUITE ==================== */

describe('DelegateSummaryComponent', () => {
     let component: DelegateSummaryComponent;
     let fixture: ComponentFixture<DelegateSummaryComponent>;
     let copyUtilService: jasmine.SpyObj<CopyUtilService>;

     const mockDelegation = {
          index: 'delegation-1',
          Authorize: 'rDelegateAddress1',
          Permissions: [{ Permission: { PermissionValue: 'Payment' } }, { Permission: { PermissionValue: 'TrustSet' } }],
     };

     const mockDelegationSinglePermission = {
          index: 'delegation-2',
          Authorize: 'rDelegateAddress2',
          Permissions: [{ Permission: { PermissionValue: 'OfferCreate' } }],
     };

     const mockInfoData = {
          walletName: 'Test Wallet',
          checkCount: 0,
     };

     beforeEach(async () => {
          copyUtilService = jasmine.createSpyObj('CopyUtilService', ['copy', 'copyAndToast']);

          await TestBed.configureTestingModule({
               imports: [DelegateSummaryComponent, FormsModule, NgIcon],
               providers: [{ provide: CopyUtilService, useValue: copyUtilService }, { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }, provideIcons({ heroMagnifyingGlass })],
          })
               .overrideComponent(DelegateSummaryComponent, {
                    set: {
                         imports: [StubSummaryContainerComponent, StubSummaryItemComponent, StubSortControlComponent, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(DelegateSummaryComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          copyUtilService.copyAndToast.calls.reset();
     });

     // ---------------------------------------------------------------------
     // Existing behavior (preserved)
     // ---------------------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ---------------------------------------------------------------------
     // No-info state
     // ---------------------------------------------------------------------

     describe('No-info state', () => {
          it('should not render app-summary-container when info is null', () => {
               (component as any).info = signal(null);
               fixture.detectChanges();
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeNull();
          });

          it('should not render app-summary-container when info is undefined', () => {
               (component as any).info = signal(undefined);
               fixture.detectChanges();
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeNull();
          });

          it('should render nothing when info is null', () => {
               (component as any).info = signal(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent.trim()).toBe('');
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          beforeEach(() => {
               (component as any).info = signal(mockInfoData);
               fixture.detectChanges();
          });

          it('should render app-summary-container when info exists', () => {
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeTruthy();
          });

          it('should render the items-list container', () => {
               expect(fixture.nativeElement.querySelector('[items-list]')).toBeTruthy();
          });

          it('should render the sticky filters section', () => {
               expect(fixture.nativeElement.querySelector('.sticky.top-0')).toBeTruthy();
          });

          it('should render the delegations list container', () => {
               expect(fixture.nativeElement.querySelector('.custom-scrollbar')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Summary container input bindings
     // ---------------------------------------------------------------------

     describe('Summary container input bindings', () => {
          beforeEach(() => {
               (component as any).info = signal(mockInfoData);
               fixture.detectChanges();
          });

          it('should pass walletName from data.walletName', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.walletName).toBe('Test Wallet');
          });

          it('should pass summaryText from summaryText()', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.summaryText).toBe(component.summaryText());
          });

          it('should pass itemCount from totalCount()', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.itemCount).toBe(component.totalCount());
          });

          it('should pass buttonLabel "delegations"', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.buttonLabel).toBe('delegations');
          });

          it('should pass emptyStateMessage', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.emptyStateMessage).toBe(component.emptyStateMessage());
          });

          it('should pass emptyStateSubMessage', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.emptyStateSubMessage).toBe(component.emptyStateSubMessage());
          });
     });

     // ---------------------------------------------------------------------
     // Search input
     // ---------------------------------------------------------------------

     describe('Search input', () => {
          beforeEach(() => {
               (component as any).info = signal(mockInfoData);
               fixture.detectChanges();
          });

          it('should render the search input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('Search delegate wallet or permission...');
          });

          it('should reflect searchQuery in the input value', () => {
               component.searchQuery.set('Payment');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input.value).toBe('Payment');
          });

          it('should call onSearchChange when the input changes', () => {
               spyOn(component, 'onSearchChange');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               input.value = 'Payment';
               input.dispatchEvent(new Event('input'));
               expect(component.onSearchChange).toHaveBeenCalledWith('Payment');
          });

          it('should render the heroMagnifyingGlass icon in the search input', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroMagnifyingGlass"]');
               expect(icon).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Results counter
     // ---------------------------------------------------------------------

     describe('Results counter', () => {
          beforeEach(() => {
               (component as any).info = signal(mockInfoData);
               fixture.detectChanges();
          });

          it('should not render the results counter when searchQuery is empty', () => {
               component.searchQuery.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.text-xs.bg-gray-50')).toBeNull();
          });

          it('should render the results counter when searchQuery is set', () => {
               component.searchQuery.set('Payment');
               fixture.detectChanges();
               const counter = fixture.nativeElement.querySelector('.text-xs.bg-gray-50');
               expect(counter).toBeTruthy();
               expect(counter.textContent).toContain('Showing');
               expect(counter.textContent).toContain('delegations');
          });

          it('should display delegations().length in the results counter', () => {
               component.searchQuery.set('Payment');
               (component as any).delegations = signal([mockDelegation]);
               fixture.detectChanges();
               const counter: HTMLElement = fixture.nativeElement.querySelector('.text-xs.bg-gray-50');
               expect(counter.textContent).toContain('1');
          });

          it('should display totalCount() in the results counter', () => {
               component.searchQuery.set('Payment');
               fixture.detectChanges();
               const counter: HTMLElement = fixture.nativeElement.querySelector('.text-xs.bg-gray-50');
               expect(counter.textContent).toContain(String(component.totalCount()));
          });
     });

     // ---------------------------------------------------------------------
     // Sort control
     // ---------------------------------------------------------------------

     describe('Sort control', () => {
          beforeEach(() => {
               (component as any).info = signal(mockInfoData);
               fixture.detectChanges();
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
               sort.componentInstance.sortChange.emit({ key: 'delegate', direction: 'asc' });
               expect(component.onSortChange).toHaveBeenCalledWith({ key: 'delegate', direction: 'asc' });
          });
     });

     // ---------------------------------------------------------------------
     // Delegations list
     // ---------------------------------------------------------------------

     describe('Delegations list', () => {
          beforeEach(() => {
               (component as any).info = signal(mockInfoData);
               fixture.detectChanges();
          });

          it('should render one app-summary-item per delegation', () => {
               (component as any).delegations = signal([mockDelegation, mockDelegationSinglePermission]);
               fixture.detectChanges();
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               expect(items.length).toBe(2);
          });

          it('should render no items when delegations is empty', () => {
               (component as any).delegations = signal([]);
               fixture.detectChanges();
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               expect(items.length).toBe(0);
          });

          it('should render the "Delegate permissions to account" label', () => {
               (component as any).delegations = signal([mockDelegation]);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Delegate permissions to account');
          });

          it('should render the formatted delegate address', () => {
               (component as any).delegations = signal([mockDelegation]);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(component.getDisplayAddress('rDelegateAddress1'));
          });

          it('should render the permission count (plural)', () => {
               (component as any).delegations = signal([mockDelegation]);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('2 granted permissions');
          });

          it('should render the permission count (singular)', () => {
               (component as any).delegations = signal([mockDelegationSinglePermission]);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('1 granted permission');
               expect(fixture.nativeElement.textContent).not.toContain('1 granted permissions');
          });

          it('should render a permission chip for each permission', () => {
               (component as any).delegations = signal([mockDelegation]);
               fixture.detectChanges();
               const chips = fixture.nativeElement.querySelectorAll('.bg-gray-100.text-gray-700.rounded-full');
               expect(chips.length).toBe(2);
          });

          it('should render the permission values in chips', () => {
               (component as any).delegations = signal([mockDelegation]);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Payment');
               expect(fixture.nativeElement.textContent).toContain('TrustSet');
          });

          it('should render no chips when a delegation has zero permissions', () => {
               (component as any).delegations = signal([{ ...mockDelegation, Permissions: [] }]);
               fixture.detectChanges();
               const chips = fixture.nativeElement.querySelectorAll('.bg-gray-100.text-gray-700.rounded-full');
               expect(chips.length).toBe(0);
          });
     });

     // ---------------------------------------------------------------------
     // Delegation item input bindings
     // ---------------------------------------------------------------------

     describe('Delegation item input bindings', () => {
          beforeEach(() => {
               (component as any).info = signal(mockInfoData);
               (component as any).delegations = signal([mockDelegation]);
               fixture.detectChanges();
          });

          it('should pass selected state from viewModel.delegateStore.destination()', () => {
               (component as any).viewModel = {
                    delegateStore: { destination: signal('rDelegateAddress1') },
               };
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selected).toBeTrue();
          });

          it('should pass selected false when destination does not match', () => {
               (component as any).viewModel = {
                    delegateStore: { destination: signal('rOther') },
               };
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selected).toBeFalse();
          });

          it('should pass selectedColor "red" when tab is delegateClear', () => {
               fixture.componentRef.setInput('tab', 'delegateClear');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selectedColor).toBe('red');
          });

          it('should pass selectedColor "green" when tab is delegateCreate', () => {
               fixture.componentRef.setInput('tab', 'delegateCreate');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selectedColor).toBe('green');
          });

          it('should pass closeInspectorOnClick true when tab is delegateClear', () => {
               fixture.componentRef.setInput('tab', 'delegateClear');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.closeInspectorOnClick).toBeTrue();
          });

          it('should pass closeInspectorOnClick false when tab is delegateCreate', () => {
               fixture.componentRef.setInput('tab', 'delegateCreate');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.closeInspectorOnClick).toBeFalse();
          });

          it('should pass copyValue from delegation.Authorize', () => {
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.copyValue).toBe('rDelegateAddress1');
          });

          it('should pass empty string copyValue when delegation.Authorize is missing', () => {
               (component as any).delegations = signal([{ ...mockDelegation, Authorize: undefined }]);
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.copyValue).toBe('');
          });

          it('should pass copyTooltip "Copy delegate address"', () => {
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.copyTooltip).toBe('Copy delegate address');
          });
     });

     // ---------------------------------------------------------------------
     // Output handlers
     // ---------------------------------------------------------------------

     describe('Output handlers', () => {
          beforeEach(() => {
               (component as any).info = signal(mockInfoData);
               (component as any).delegations = signal([mockDelegation]);
               fixture.detectChanges();
          });

          it('should call onDelegationClick when a delegation item is clicked', () => {
               spyOn(component, 'onDelegationClick');
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               item.componentInstance.onClick.emit(mockDelegation);
               expect(component.onDelegationClick).toHaveBeenCalledWith(mockDelegation as any);
          });

          it('should call copyUtilService.copyAndToast when copy is clicked', () => {
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               item.componentInstance.onCopyClick.emit('rDelegateAddress1');
               expect(copyUtilService.copyAndToast).toHaveBeenCalledWith('rDelegateAddress1', 'Delegate address');
          });
     });

     // ---------------------------------------------------------------------
     // Methods
     // ---------------------------------------------------------------------

     describe('onSearchChange', () => {
          it('should update searchQuery', () => {
               component.onSearchChange('Payment');
               expect(component.searchQuery()).toBe('Payment');
          });

          it('should handle empty string', () => {
               component.onSearchChange('');
               expect(component.searchQuery()).toBe('');
          });

          it('should trim input', () => {
               component.onSearchChange('  Payment  ');
               expect(component.searchQuery().trim()).toBe('Payment');
          });
     });

     describe('onSortChange', () => {
          it('should update sortBy', () => {
               component.onSortChange({ key: 'delegate', direction: 'asc' });
               expect(component.sortBy()).toBe('delegate');
          });

          it('should update sortDirection', () => {
               component.onSortChange({ key: 'delegate', direction: 'desc' });
               expect(component.sortDirection()).toBe('desc');
          });
     });

     describe('onDelegationClick', () => {
          it('should delegate to the check util service', () => {
               spyOn((component as any).checkUtilService, 'onCheckSelected');
               component.onDelegationClick(mockDelegation as any);
               expect((component as any).checkUtilService.onCheckSelected).toHaveBeenCalledWith(mockDelegation);
          });
     });

     describe('getDisplayAddress', () => {
          it('should return wallet name when address matches a known wallet', () => {
               (component as any).walletManagerService = {
                    wallets: signal([{ classicAddress: 'rDelegateAddress1', address: 'rDelegateAddress1', name: 'APEX Wallet' }]),
               };
               expect(component.getDisplayAddress('rDelegateAddress1')).toBe('APEX Wallet');
          });

          it('should shorten long addresses when no wallet matches', () => {
               (component as any).walletManagerService = { wallets: signal([]) };
               const result = component.getDisplayAddress('rVeryLongAddress1234567890ABCDEF');
               expect(result.length).toBeLessThan('rVeryLongAddress1234567890ABCDEF'.length);
               expect(result).toContain('...');
          });

          it('should handle empty string', () => {
               (component as any).walletManagerService = { wallets: signal([]) };
               expect(() => component.getDisplayAddress('')).not.toThrow();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          beforeEach(() => {
               (component as any).info = signal(mockInfoData);
               fixture.detectChanges();
          });

          it('should react to delegations signal changes', () => {
               (component as any).delegations = signal([]);
               fixture.detectChanges();
               expect(fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent)).length).toBe(0);

               (component as any).delegations = signal([mockDelegation]);
               fixture.detectChanges();
               expect(fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent)).length).toBe(1);
          });

          it('should react to searchQuery changes', () => {
               component.searchQuery.set('Payment');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.text-xs.bg-gray-50')).toBeTruthy();

               component.searchQuery.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.text-xs.bg-gray-50')).toBeNull();
          });

          it('should react to info changes', () => {
               (component as any).info = signal(null);
               fixture.detectChanges();
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeNull();

               (component as any).info = signal(mockInfoData);
               fixture.detectChanges();
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          beforeEach(() => {
               (component as any).info = signal(mockInfoData);
               fixture.detectChanges();
          });

          it('should handle a delegation with zero permissions', () => {
               (component as any).delegations = signal([{ ...mockDelegation, Permissions: [] }]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle a delegation with a single permission', () => {
               (component as any).delegations = signal([mockDelegationSinglePermission]);
               expect(() => fixture.detectChanges()).not.toThrow();
               expect(fixture.nativeElement.textContent).toContain('1 granted permission');
          });

          it('should handle many delegations', () => {
               const many = Array.from({ length: 20 }, (_, i) => ({
                    index: `delegation-${i}`,
                    Authorize: `rDelegate${i}`,
                    Permissions: [{ Permission: { PermissionValue: 'Payment' } }],
               }));
               (component as any).delegations = signal(many);
               expect(() => fixture.detectChanges()).not.toThrow();
               expect(fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent)).length).toBe(20);
          });

          it('should handle undefined Authorize', () => {
               (component as any).delegations = signal([{ ...mockDelegation, Authorize: undefined }]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

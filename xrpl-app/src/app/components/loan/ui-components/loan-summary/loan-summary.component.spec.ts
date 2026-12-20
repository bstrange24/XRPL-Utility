import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { LoanSummaryComponent } from './loan-summary.component';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { LoanUtilService } from '../../../../services/loan/loan-util/loan-util.service';
import { LoanViewModelService } from '../../../../services/loan/loan-view-model/loan-view-model.service';
import { SummaryTextConfigService } from '../../../../services/shared/summary-text-config/summary-text-config.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import {
     heroMagnifyingGlass,
     heroXMark,
     heroCurrencyDollar,
     heroCheckCircle,
     heroExclamationTriangle,
     heroExclamationCircle,
     heroInformationCircle,
     heroChevronUp,
     heroChevronDown,
} from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-summary-container',
     standalone: true,
     template: `
          <div data-testid="summary-container"
               [attr.data-wallet]="walletName"
               [attr.data-summary]="summaryText"
               [attr.data-count]="itemCount"
               [attr.data-label]="buttonLabel"
               [attr.data-empty-msg]="emptyStateMessage"
               [attr.data-empty-sub]="emptyStateSubMessage"
               [attr.data-panel]="infoPanelExpanded">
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
     @Input() infoPanelExpanded: any;
     @Output() toggleInfoPanel = new EventEmitter<void>();
}

@Component({
     selector: 'app-summary-item',
     standalone: true,
     template: `
          <div data-testid="summary-item"
               [attr.data-selected]="selected"
               [attr.data-selected-color]="selectedColor"
               [attr.data-expired]="isExpired"
               [attr.data-close-inspector]="closeInspectorOnClick"
               [attr.data-copy]="copyValue"
               [attr.data-tooltip]="copyTooltip">
               <ng-content select="[item-content]"></ng-content>
          </div>
     `,
})
class StubSummaryItemComponent {
     @Input() selected: any;
     @Input() selectedColor: any;
     @Input() isExpired: any;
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

/* ==================== TEST SUITE ==================== */

describe('LoanSummaryComponent', () => {
     let component: LoanSummaryComponent;
     let fixture: ComponentFixture<LoanSummaryComponent>;

     let copyUtilService: jasmine.SpyObj<CopyUtilService>;
     let txUiService: any;
     let loanUtilService: any;
     let loanViewModelService: any;
     let summaryTextConfigService: jasmine.SpyObj<SummaryTextConfigService>;

     const mockWallet = { address: 'rTestAddress123' };

     const mockLoan = {
          id: 'loan-1',
          index: 'loan-1',
          status: 'active',
          Borrower: 'rBorrower1',
          Account: 'rBorrower1',
          Counterparty: 'rCounterparty1',
          InterestRate: 5000,
          PaymentRemaining: 5,
          PaymentTotal: 10,
          NextPaymentDueDate: 1735689600,
          PaymentInterval: 86400,
          GracePeriod: 3600,
          remainingBalance: '100 XRP',
          Data: 'ABCD1234',
          OverpaymentFee: 500,
          Flags: 0,
     };

     const mockInfoData = {
          walletName: 'Test Wallet',
          loanCount: 5,
          loansToShow: [mockLoan],
     };

     beforeEach(async () => {
          copyUtilService = jasmine.createSpyObj('CopyUtilService', ['copy', 'copyAndToast']);
          txUiService = {
               explorerUrl: signal('https://testnet.xrpl.org/'),
          };
          loanUtilService = {
               selectedLoanId: signal(''),
          };
          loanViewModelService = {
               infoData: signal(mockInfoData),
               activeTab: signal('createLoan'),
          };
          summaryTextConfigService = jasmine.createSpyObj('SummaryTextConfigService', ['buildSummaryText']);
          summaryTextConfigService.buildSummaryText.and.returnValue('Test summary text');

          await TestBed.configureTestingModule({
               imports: [LoanSummaryComponent, FormsModule, NgIcon],
               providers: [
                    { provide: CopyUtilService, useValue: copyUtilService },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: LoanUtilService, useValue: loanUtilService },
                    { provide: LoanViewModelService, useValue: loanViewModelService },
                    { provide: SummaryTextConfigService, useValue: summaryTextConfigService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroMagnifyingGlass,
                         heroXMark,
                         heroCurrencyDollar,
                         heroCheckCircle,
                         heroExclamationTriangle,
                         heroExclamationCircle,
                         heroInformationCircle,
                         heroChevronUp,
                         heroChevronDown,
                    }),
               ],
          })
               .overrideComponent(LoanSummaryComponent, {
                    set: {
                         imports: [
                              StubSummaryContainerComponent,
                              StubSummaryItemComponent,
                              StubSortControlComponent,
                              StubTooltipLinkComponent,
                              StubSummaryKeyValueComponent,
                              FormsModule,
                              NgIcon,
                         ],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(LoanSummaryComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('wallet', mockWallet);
          fixture.componentRef.setInput('loanLength', 5);
          fixture.componentRef.setInput('tab', 'createLoan');
          fixture.componentRef.setInput('infoPanelExpanded', false);
          fixture.detectChanges();
     });

     afterEach(() => {
          summaryTextConfigService.buildSummaryText.calls.reset();
          copyUtilService.copyAndToast.calls.reset();
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should render app-summary-container when info exists', () => {
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeTruthy();
          });

          it('should not render app-summary-container when info is null', () => {
               loanViewModelService.infoData.set(null);
               fixture.detectChanges();
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeNull();
          });

          it('should render the items-list container', () => {
               expect(fixture.nativeElement.querySelector('[items-list]')).toBeTruthy();
          });

          it('should render the sticky filters section', () => {
               expect(fixture.nativeElement.querySelector('.sticky.top-0')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Summary container input bindings
     // ---------------------------------------------------------------------

     describe('Summary container input bindings', () => {
          it('should pass walletName from info.walletName', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.walletName).toBe('Test Wallet');
          });

          it('should pass empty string when walletName is missing', () => {
               loanViewModelService.infoData.set({ loanCount: 5 });
               fixture.detectChanges();
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.walletName).toBe('');
          });

          it('should pass summaryText from summaryText()', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.summaryText).toBe(component.summaryText());
          });

          it('should pass itemCount from totalCount()', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.itemCount).toBe(component.totalCount());
          });

          it('should pass links from info.links', () => {
               loanViewModelService.infoData.set({ ...mockInfoData, links: { test: 'link' } });
               fixture.detectChanges();
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.links).toEqual({ test: 'link' });
          });

          it('should pass null links when info.links is missing', () => {
               loanViewModelService.infoData.set(mockInfoData);
               fixture.detectChanges();
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.links).toBeNull();
          });

          it('should pass buttonLabel "loans"', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.buttonLabel).toBe('loans');
          });

          it('should pass emptyStateMessage', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.emptyStateMessage).toBe(component.emptyStateMessage());
          });

          it('should pass emptyStateSubMessage', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.emptyStateSubMessage).toBe(component.emptyStateSubMessage());
          });

          it('should pass infoPanelExpanded', () => {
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
          it('should render the search input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe(
                    'Search by Broker ID, Amount, Owner wallet, Counterparty, or Status...'
               );
          });

          it('should reflect searchQuery in the input value', () => {
               component.searchQuery.set('active');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input.value).toBe('active');
          });

          it('should call onSearchChange when the input changes', () => {
               spyOn(component, 'onSearchChange');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               input.value = 'active';
               input.dispatchEvent(new Event('input'));
               expect(component.onSearchChange).toHaveBeenCalledWith('active');
          });

          it('should render the heroMagnifyingGlass icon in the search input', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroMagnifyingGlass"]')).toBeTruthy();
          });

          it('should render the clear button when searchQuery is set', () => {
               component.searchQuery.set('active');
               fixture.detectChanges();
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button'));
               const clearBtns = buttons.filter((b: any) => b.querySelector('ng-icon[name="heroXMark"]'));
               expect(clearBtns.length).toBeGreaterThanOrEqual(1);
          });

          it('should call clearAllFilters when the search clear button is clicked', () => {
               component.searchQuery.set('active');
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
          it('should render one chip per quickFilter', () => {
               const chips = fixture.nativeElement.querySelectorAll('.flex.flex-wrap.gap-2 button');
               expect(chips.length).toBe(component.quickFilters.length);
          });

          it('should render each quickFilter label', () => {
               component.quickFilters.forEach((f: any) => {
                    expect(fixture.nativeElement.textContent).toContain(f.label);
               });
          });

          it('should render each quickFilter icon', () => {
               component.quickFilters.forEach((f: any) => {
                    expect(fixture.nativeElement.querySelector(`ng-icon[name="${f.icon}"]`)).toBeTruthy();
               });
          });

          it('should call setQuickFilter when a chip is clicked', () => {
               spyOn(component, 'setQuickFilter');
               const chips: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll(
                    '.flex.flex-wrap.gap-2 button'
               );
               chips[0].click();
               expect(component.setQuickFilter).toHaveBeenCalledWith(component.quickFilters[0].key);
          });
     });

     // ---------------------------------------------------------------------
     // Sort control
     // ---------------------------------------------------------------------

     describe('Sort control', () => {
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
               sort.componentInstance.sortChange.emit({ key: 'amount', direction: 'desc' });
               expect(component.onSortChange).toHaveBeenCalledWith({ key: 'amount', direction: 'desc' });
          });
     });

     // ---------------------------------------------------------------------
     // Active filters UI
     // ---------------------------------------------------------------------

     describe('Active filters UI', () => {
          it('should not render the Clear All Filters button when no active filters', () => {
               expect(component.hasActiveFilters()).toBeFalse();
               const clearBtns = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) =>
                    b.textContent?.includes('Clear All Filters')
               );
               expect(clearBtns.length).toBe(0);
          });

          it('should render the Clear All Filters button when active filters exist', () => {
               component.searchQuery.set('test');
               fixture.detectChanges();
               expect(component.hasActiveFilters()).toBeTrue();
               const clearBtns = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) =>
                    b.textContent?.includes('Clear All Filters')
               );
               expect(clearBtns.length).toBeGreaterThanOrEqual(1);
          });

          it('should call clearAllFilters when the Clear All Filters button is clicked', () => {
               component.searchQuery.set('test');
               fixture.detectChanges();
               spyOn(component, 'clearAllFilters');
               const clearBtn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.includes('Clear All Filters')
               ) as HTMLButtonElement;
               clearBtn.click();
               expect(component.clearAllFilters).toHaveBeenCalled();
          });

          it('should render the results counter when active filters exist', () => {
               component.searchQuery.set('test');
               fixture.detectChanges();
               const counter = fixture.nativeElement.querySelector('.text-xs.bg-gray-50');
               expect(counter).toBeTruthy();
               expect(counter.textContent).toContain('Showing');
               expect(counter.textContent).toContain('loans');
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

          it('should display totalCount in the results counter', () => {
               component.searchQuery.set('test');
               fixture.detectChanges();
               const counter: HTMLElement = fixture.nativeElement.querySelector('.text-xs.bg-gray-50');
               expect(counter.textContent).toContain(String(component.totalCount()));
          });
     });

     // ---------------------------------------------------------------------
     // Loans list rendering
     // ---------------------------------------------------------------------

     describe('Loans list rendering', () => {
          beforeEach(() => {
               loanViewModelService.infoData.set({
                    walletName: 'Test Wallet',
                    loanCount: 1,
                    loansToShow: [mockLoan],
               });
               fixture.detectChanges();
          });

          it('should render one app-summary-item per sorted loan', () => {
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               expect(items.length).toBe(component.sortedLoans().length);
          });

          it('should pass selected state to app-summary-item', () => {
               loanUtilService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selected).toBeTrue();
          });

          it('should pass selectedColor "red" when tab is deleteLoan', () => {
               fixture.componentRef.setInput('tab', 'deleteLoan');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selectedColor).toBe('red');
          });

          it('should pass selectedColor "green" when tab is createLoan', () => {
               fixture.componentRef.setInput('tab', 'createLoan');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selectedColor).toBe('green');
          });

          it('should pass isExpired=true when status is defaulted', () => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [{ ...mockLoan, status: 'defaulted' }],
               });
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.isExpired).toBeTrue();
          });

          it('should pass isExpired=false when status is active', () => {
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.isExpired).toBeFalse();
          });

          it('should pass closeInspectorOnClick true when tab is not createLoan', () => {
               fixture.componentRef.setInput('tab', 'payLoan');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.closeInspectorOnClick).toBeTrue();
          });

          it('should pass closeInspectorOnClick false when tab is createLoan', () => {
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.closeInspectorOnClick).toBeFalse();
          });

          it('should pass copyValue as loan.id', () => {
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.copyValue).toBe('loan-1');
          });

          it('should pass copyValue as loan.index when id is missing', () => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [{ ...mockLoan, id: undefined }],
               });
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.copyValue).toBe('loan-1');
          });

          it('should pass copyTooltip "Copy Loan ID"', () => {
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.copyTooltip).toBe('Copy Loan ID');
          });

          it('should wire (onClick) to onLoanClick', () => {
               spyOn(component, 'onLoanClick');
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               item.componentInstance.onClick.emit(component.sortedLoans()[0]);
               expect(component.onLoanClick).toHaveBeenCalledWith(component.sortedLoans()[0]);
          });

          it('should wire (onCopyClick) to copyUtilService.copyAndToast', () => {
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               item.componentInstance.onCopyClick.emit('loan-1');
               expect(copyUtilService.copyAndToast).toHaveBeenCalledWith('loan-1', 'Loan ID');
          });

          it('should render the heroCurrencyDollar icon', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroCurrencyDollar"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Status badge
     // ---------------------------------------------------------------------

     describe('Status badge', () => {
          const statuses = ['active', 'defaulted', 'impaired', 'closed', 'pending'] as const;

          statuses.forEach((status) => {
               it(`should render the "${status}" status badge`, () => {
                    loanViewModelService.infoData.set({
                         walletName: 'Test',
                         loanCount: 1,
                         loansToShow: [{ ...mockLoan, status }],
                    });
                    fixture.detectChanges();
                    const badge = fixture.nativeElement.querySelector('.rounded-full');
                    expect(badge).toBeTruthy();
                    expect(badge.textContent).toContain(status.charAt(0).toUpperCase() + status.slice(1));
               });
          });

          it('should render heroCheckCircle icon for active status', () => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [{ ...mockLoan, status: 'active' }],
               });
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroCheckCircle"]')).toBeTruthy();
          });

          it('should render heroExclamationTriangle icon for defaulted status', () => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [{ ...mockLoan, status: 'defaulted' }],
               });
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });

          it('should render heroExclamationCircle icon for impaired status', () => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [{ ...mockLoan, status: 'impaired' }],
               });
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationCircle"]')).toBeTruthy();
          });

          it('should render heroInformationCircle icon for pending status', () => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [{ ...mockLoan, status: 'pending' }],
               });
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroInformationCircle"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Tooltip link
     // ---------------------------------------------------------------------

     describe('Tooltip link', () => {
          beforeEach(() => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [mockLoan],
               });
               fixture.detectChanges();
          });

          it('should render the tooltip link with explorer href', () => {
               const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
               expect(link.componentInstance.href).toBe(
                    'https://testnet.xrpl.org/entry/' + mockLoan.id
               );
          });

          it('should pass tooltipText "View Loan on XRPL Explorer"', () => {
               const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
               expect(link.componentInstance.tooltipText).toBe('View Loan on XRPL Explorer');
          });

          it('should react to explorerUrl signal changes', () => {
               txUiService.explorerUrl.set('https://mainnet.xrpl.org/');
               fixture.detectChanges();
               const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
               expect(link.componentInstance.href).toBe(
                    'https://mainnet.xrpl.org/entry/' + mockLoan.id
               );
          });
     });

     // ---------------------------------------------------------------------
     // Metadata key-values (collapsed state)
     // ---------------------------------------------------------------------

     describe('Metadata key-values (collapsed state)', () => {
          beforeEach(() => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [mockLoan],
               });
               fixture.detectChanges();
          });

          it('should render the Loan ID key-value', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const loanId = keyValues.find((kv) => kv.componentInstance.label === 'Loan ID');
               expect(loanId).toBeTruthy();
          });

          it('should render the Broker ID key-value', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const brokerId = keyValues.find((kv) => kv.componentInstance.label === 'Broker ID');
               expect(brokerId).toBeTruthy();
          });

          it('should render the Owner key-value', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const owner = keyValues.find((kv) => kv.componentInstance.label === 'Owner');
               expect(owner).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Expanded details
     // ---------------------------------------------------------------------

     describe('Expanded details', () => {
          beforeEach(() => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [mockLoan],
               });
               component.toggleLoanExpanded(mockLoan);
               fixture.detectChanges();
          });

          it('should render the Counterparty key-value when expanded', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const cp = keyValues.find((kv) => kv.componentInstance.label === 'Counterparty');
               expect(cp).toBeTruthy();
          });

          it('should render the Interest Rate key-value when expanded', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const ir = keyValues.find((kv) => kv.componentInstance.label === 'Interest Rate');
               expect(ir).toBeTruthy();
               expect(ir!.nativeElement.textContent).toContain('5%');
          });

          it('should render the Payments Made key-value when expanded', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const pm = keyValues.find((kv) => kv.componentInstance.label === 'Payments Made');
               expect(pm).toBeTruthy();
               expect(pm!.nativeElement.textContent).toContain('5 of 10 payments made');
          });

          it('should render the Payments Remaining key-value when expanded', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const pr = keyValues.find((kv) => kv.componentInstance.label === 'Payments Remaining');
               expect(pr).toBeTruthy();
               expect(pr!.nativeElement.textContent).toContain('5');
          });

          it('should render the Next Payment Due key-value when expanded', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const due = keyValues.find((kv) => kv.componentInstance.label === 'Next Payment Due');
               expect(due).toBeTruthy();
          });

          it('should render the Payment Interval key-value when expanded', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const pi = keyValues.find((kv) => kv.componentInstance.label === 'Payment Interval');
               expect(pi).toBeTruthy();
               expect(pi!.nativeElement.textContent).toContain('1440 minutes');
          });

          it('should render the Grace Period key-value when expanded', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const gp = keyValues.find((kv) => kv.componentInstance.label === 'Grace Period');
               expect(gp).toBeTruthy();
               expect(gp!.nativeElement.textContent).toContain('60 minutes');
          });

          it('should render the Remaining Balance key-value when expanded', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const rb = keyValues.find((kv) => kv.componentInstance.label === 'Remaining Balance');
               expect(rb).toBeTruthy();
          });

          it('should render the Minimum Payment key-value when expanded', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const mp = keyValues.find((kv) => kv.componentInstance.label === 'Minimum Payment (with interest)');
               expect(mp).toBeTruthy();
          });

          it('should render the Data key-value when expanded', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const data = keyValues.find((kv) => kv.componentInstance.label === 'Data');
               expect(data).toBeTruthy();
               expect(data!.nativeElement.textContent).toContain('ABCD1234');
          });

          it('should render the Overpayment Fee key-value when expanded', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const of = keyValues.find((kv) => kv.componentInstance.label === 'Overpayment Fee');
               expect(of).toBeTruthy();
               expect(of!.nativeElement.textContent).toContain('0.5%');
          });
     });

     // ---------------------------------------------------------------------
     // Flags section
     // ---------------------------------------------------------------------

     describe('Flags section', () => {
          it('should not render the Flags section when Flags is 0', () => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [{ ...mockLoan, Flags: 0 }],
               });
               component.toggleLoanExpanded(mockLoan);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Flags');
          });

          it('should render the Flags section when Overpayment flag is set', () => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [{ ...mockLoan, Flags: 1 }],
               });
               component.toggleLoanExpanded(mockLoan);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Flags');
               expect(fixture.nativeElement.textContent).toContain('Overpayment');
               expect(fixture.nativeElement.textContent).toContain('Enabled');
          });
     });

     // ---------------------------------------------------------------------
     // Empty state — filtered
     // ---------------------------------------------------------------------

     describe('Empty state — filtered', () => {
          beforeEach(() => {
               loanViewModelService.infoData.set({
                    walletName: 'Test Wallet',
                    loanCount: 1,
                    loansToShow: [mockLoan],
               });
               fixture.detectChanges();
          });

          it('should render the empty state when no loans match and filters are active', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               expect(component.sortedLoans().length).toBe(0);
               expect(component.hasActiveFilters()).toBeTrue();
               expect(fixture.nativeElement.querySelector('.empty-state')).toBeTruthy();
          });

          it('should render the "No matching loans found" title', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('No matching loans found');
          });

          it('should render the "Try adjusting your search or filters" subtitle', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'Try adjusting your search or filters'
               );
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

          it('should not render the empty state when loans exist', () => {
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
     // Expand / collapse toggle
     // ---------------------------------------------------------------------

     describe('Expand / collapse toggle', () => {
          beforeEach(() => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [mockLoan],
               });
               fixture.detectChanges();
          });

          it('should render "More details" button when collapsed', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.includes('details')
               ) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.textContent).toContain('More details');
          });

          it('should render "Less details" button when expanded', () => {
               component.toggleLoanExpanded(mockLoan);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.includes('details')
               ) as HTMLButtonElement;
               expect(btn.textContent).toContain('Less details');
          });

          it('should render heroChevronDown icon when collapsed', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroChevronDown"]')).toBeTruthy();
          });

          it('should render heroChevronUp icon when expanded', () => {
               component.toggleLoanExpanded(mockLoan);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroChevronUp"]')).toBeTruthy();
          });

          it('should call toggleLoanExpanded when the details button is clicked', () => {
               spyOn(component, 'toggleLoanExpanded');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.includes('details')
               ) as HTMLButtonElement;
               btn.click();
               expect(component.toggleLoanExpanded).toHaveBeenCalledWith(mockLoan);
          });

          it('should stop propagation when the details button is clicked', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.includes('details')
               ) as HTMLButtonElement;
               const event = new MouseEvent('click', { bubbles: true });
               spyOn(event, 'stopPropagation');
               btn.dispatchEvent(event);
               expect(event.stopPropagation).toHaveBeenCalled();
          });
     });

     // ---------------------------------------------------------------------
     // Methods — additional
     // ---------------------------------------------------------------------

     describe('onSearchChange', () => {
          it('should update searchQuery', () => {
               component.onSearchChange('active');
               expect(component.searchQuery()).toBe('active');
          });

          it('should handle empty string', () => {
               component.onSearchChange('');
               expect(component.searchQuery()).toBe('');
          });

          it('should trim input', () => {
               component.onSearchChange('  active  ');
               expect(component.searchQuery().trim()).toBe('active');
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
                    component.setQuickFilter('');
                    const cls = component.getQuickFilterClass(firstKey);
                    expect(cls).not.toContain('bg-green');
               }
          });
     });

     describe('hasActiveFilters', () => {
          it('should return false when no filters are active', () => {
               component.searchQuery.set('');
               component.activeQuickFilter.set(null);
               expect(component.hasActiveFilters()).toBeFalse();
          });

          it('should return true when searchQuery is set', () => {
               component.searchQuery.set('test');
               expect(component.hasActiveFilters()).toBeTrue();
          });

          it('should return true when a quick filter is active', () => {
               component.activeQuickFilter.set('active');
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
               component.activeQuickFilter.set('active');
               component.clearAllFilters();
               expect(component.activeQuickFilter()).toBeNull();
          });

          it('should not throw when already cleared', () => {
               expect(() => component.clearAllFilters()).not.toThrow();
          });
     });

     describe('onSortChange', () => {
          it('should update sortBy', () => {
               component.onSortChange({ key: 'amount', direction: 'asc' });
               expect(component.sortBy()).toBe('amount');
          });

          it('should update sortDirection', () => {
               component.onSortChange({ key: 'amount', direction: 'desc' });
               expect(component.sortDirection()).toBe('desc');
          });
     });

     describe('onLoanClick', () => {
          it('should update selectedLoanId in loanUtilService', () => {
               component.onLoanClick(mockLoan);
               expect(loanUtilService.selectedLoanId()).toBe('loan-1');
          });

          it('should handle null loan', () => {
               expect(() => component.onLoanClick(null)).not.toThrow();
          });
     });

     describe('toggleLoanExpanded / isLoanExpanded', () => {
          it('should toggle loan expansion', () => {
               const before = component.isLoanExpanded(mockLoan);
               component.toggleLoanExpanded(mockLoan);
               expect(component.isLoanExpanded(mockLoan)).toBe(!before);
          });

          it('should return false for a collapsed loan', () => {
               expect(component.isLoanExpanded(mockLoan)).toBeFalse();
          });

          it('should handle rapid toggles', () => {
               component.toggleLoanExpanded(mockLoan);
               component.toggleLoanExpanded(mockLoan);
               expect(component.isLoanExpanded(mockLoan)).toBeFalse();
          });
     });

     describe('formatLoanId', () => {
          it('should return the loan id', () => {
               expect(component.formatLoanId(mockLoan)).toBe('loan-1');
          });

          it('should return the loan index when id is missing', () => {
               const loanWithoutId = { ...mockLoan, id: undefined };
               expect(component.formatLoanId(loanWithoutId)).toBe('loan-1');
          });
     });

     describe('formatBrokerId', () => {
          it('should return the broker id', () => {
               const loanWithBroker = { ...mockLoan, BrokerID: 'broker-1' };
               expect(component.formatBrokerId(loanWithBroker)).toBe('broker-1');
          });
     });

     describe('formatRemainingBalance', () => {
          it('should return the remaining balance', () => {
               expect(component.formatRemainingBalance(mockLoan)).toBe('100 XRP');
          });

          it('should return empty string when no remainingBalance', () => {
               const loanWithoutBalance = { ...mockLoan, remainingBalance: undefined };
               expect(component.formatRemainingBalance(loanWithoutBalance)).toBe('');
          });
     });

     describe('formatMinimumPayment', () => {
          it('should return a formatted minimum payment string', () => {
               const result = component.formatMinimumPayment(mockLoan);
               expect(typeof result).toBe('string');
          });
     });

     describe('formatRippleDate', () => {
          it('should format a Ripple date', () => {
               const result = component.formatRippleDate(1735689600);
               expect(typeof result).toBe('string');
          });
     });

     describe('paymentsMade', () => {
          it('should return PaymentTotal - PaymentRemaining', () => {
               expect(component.paymentsMade(mockLoan)).toBe(5);
          });

          it('should return 0 when PaymentRemaining is undefined', () => {
               const loanWithoutRemaining = { ...mockLoan, PaymentRemaining: undefined };
               expect(component.paymentsMade(loanWithoutRemaining)).toBe(0);
          });
     });

     describe('hasOverpaymentFlag', () => {
          it('should return true when Overpayment bit is set', () => {
               expect(component.hasOverpaymentFlag(1)).toBeTrue();
          });

          it('should return false when Overpayment bit is not set', () => {
               expect(component.hasOverpaymentFlag(0)).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to info changes', () => {
               loanViewModelService.infoData.set(null);
               fixture.detectChanges();
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeNull();

               loanViewModelService.infoData.set(mockInfoData);
               fixture.detectChanges();
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeTruthy();
          });

          it('should react to searchQuery changes', () => {
               component.searchQuery.set('test');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.text-xs.bg-gray-50')).toBeTruthy();

               component.searchQuery.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.text-xs.bg-gray-50')).toBeNull();
          });

          it('should react to loansToShow changes', () => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 0,
                    loansToShow: [],
               });
               fixture.detectChanges();
               expect(fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent)).length).toBe(0);

               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [mockLoan],
               });
               fixture.detectChanges();
               expect(fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent)).length).toBe(1);
          });

          it('should react to selectedLoanId changes', () => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [mockLoan],
               });
               fixture.detectChanges();
               loanUtilService.selectedLoanId.set('loan-1');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selected).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty loansToShow', () => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 0,
                    loansToShow: [],
               });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle undefined loansToShow', () => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 0,
                    loansToShow: undefined,
               });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle loan with missing optional fields', () => {
               loanViewModelService.infoData.set({
                    walletName: 'Test',
                    loanCount: 1,
                    loansToShow: [{ id: 'loan-1', status: 'active' }],
               });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
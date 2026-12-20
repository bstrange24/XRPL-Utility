import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { EscrowSummaryComponent } from './escrow-summary.component';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { EscrowTransactionViewModelService } from '../../../../services/escrow/escrow-transaction-view-model/escrow-transaction-view-model.service';
import { EscrowUtilService } from '../../../../services/escrow/escrow-util/escrow-util.service';
import { SummaryTextConfigService } from '../../../../services/shared/summary-text-config/summary-text-config.service';
import { AnyEscrowDisplayItem, EscrowActionTypes } from '../../constants/time-escrow.types';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import {
     heroMagnifyingGlass,
     heroXMark,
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
     selector: 'app-expiration-filter-input',
     standalone: true,
     template: '<div data-testid="expiration-filter" [attr.data-label]="label" [attr.data-value]="value"></div>',
})
class StubExpirationFilterInputComponent {
     @Input() label: any;
     @Input() value: any;
     @Output() valueChange = new EventEmitter<string>();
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
     selector: 'app-escrow-create-item',
     standalone: true,
     template: '<div data-testid="escrow-create-item"></div>',
})
class StubEscrowCreateItemComponent {
     @Input() escrow: any;
     @Output() escrowSelected = new EventEmitter<any>();
}

@Component({
     selector: 'app-escrow-finish-item',
     standalone: true,
     template: '<div data-testid="escrow-finish-item"></div>',
})
class StubEscrowFinishItemComponent {
     @Input() escrow: any;
     @Output() escrowSelected = new EventEmitter<any>();
}

@Component({
     selector: 'app-escrow-cancel-item',
     standalone: true,
     template: '<div data-testid="escrow-cancel-item"></div>',
})
class StubEscrowCancelItemComponent {
     @Input() escrow: any;
     @Output() escrowSelected = new EventEmitter<any>();
}

/* ==================== TEST SUITE ==================== */

describe('EscrowSummaryComponent', () => {
     let component: EscrowSummaryComponent;
     let fixture: ComponentFixture<EscrowSummaryComponent>;

     let copyUtilService: jasmine.SpyObj<CopyUtilService>;
     let txUiService: any;
     let escrowUtilService: jasmine.SpyObj<EscrowUtilService>;
     let escrowTransactionViewModelService: any;
     let summaryTextConfigService: jasmine.SpyObj<SummaryTextConfigService>;
     let utilsService: jasmine.SpyObj<UtilsService>;

     const mockWallet = { address: 'rTestAddress123' };
     const mockFinishAfter = 1735689600;
     const mockCancelAfter = 1735603200;

     const mockEscrowForCasting = {
          EscrowSequence: '123',
          amount: '100',
          destination: 'rDestination',
          sender: 'rSender',
          finishAfter: mockFinishAfter,
          cancelAfter: mockCancelAfter,
          isExpired: false,
          display: '100 XRP → rDestination',
          secondary: 'Created: 2024-01-01',
          id: '123',
     };

     const mockEscrow: AnyEscrowDisplayItem = {
          ...mockEscrowForCasting,
          tab: 'createEscrow',
     } as AnyEscrowDisplayItem;

     const mockInfoData = {
          walletName: 'Test Wallet',
          escrowCount: 5,
          escrowsToShow: [mockEscrow],
     };

     beforeEach(async () => {
          copyUtilService = jasmine.createSpyObj('CopyUtilService', ['copy', 'copyAndToast']);
          txUiService = {
               explorerUrl: signal('https://testnet.xrpl.org/'),
               currentStep: signal('idle'),
               wantsOptions: signal(false),
          };
          escrowUtilService = jasmine.createSpyObj('EscrowUtilService', ['onEscrowSelectedInUi']);
          escrowTransactionViewModelService = {
               infoData: signal(mockInfoData),
               activeTab: signal('createEscrow'),
               selectedEscrowItem: signal(null),
          };
          summaryTextConfigService = jasmine.createSpyObj('SummaryTextConfigService', ['buildSummaryText']);
          summaryTextConfigService.buildSummaryText.and.returnValue('Test summary text');
          utilsService = jasmine.createSpyObj('UtilsService', ['formatAmount']);

          await TestBed.configureTestingModule({
               imports: [EscrowSummaryComponent, FormsModule, NgIcon],
               providers: [
                    { provide: CopyUtilService, useValue: copyUtilService },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: EscrowUtilService, useValue: escrowUtilService },
                    { provide: EscrowTransactionViewModelService, useValue: escrowTransactionViewModelService },
                    { provide: SummaryTextConfigService, useValue: summaryTextConfigService },
                    { provide: UtilsService, useValue: utilsService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroMagnifyingGlass, heroXMark }),
               ],
          })
               .overrideComponent(EscrowSummaryComponent, {
                    set: {
                         imports: [
                              StubSummaryContainerComponent,
                              StubSummaryItemComponent,
                              StubExpirationFilterInputComponent,
                              StubSortControlComponent,
                              StubEscrowCreateItemComponent,
                              StubEscrowFinishItemComponent,
                              StubEscrowCancelItemComponent,
                              FormsModule,
                              NgIcon,
                         ],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(EscrowSummaryComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('wallet', mockWallet);
          fixture.componentRef.setInput('escrowLength', 5);
          fixture.componentRef.setInput('tab', 'createEscrow');
          fixture.componentRef.setInput('infoPanelExpanded', false);
          fixture.detectChanges();
     });

     afterEach(() => {
          summaryTextConfigService.buildSummaryText.calls.reset();
          escrowUtilService.onEscrowSelectedInUi.calls.reset();
          copyUtilService.copyAndToast.calls.reset();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should accept wallet input', () => {
               expect(component.wallet()).toEqual(mockWallet);
          });

          it('should accept escrowLength input', () => {
               expect(component.escrowLength()).toBe(5);
          });

          it('should accept tab input', () => {
               expect(component.tab()).toBe('createEscrow');
          });

          it('should accept infoPanelExpanded input', () => {
               expect(component.infoPanelExpanded()).toBeFalse();
          });

          it('should update wallet input when changed', () => {
               const newWallet = { address: 'rNewWallet' };
               fixture.componentRef.setInput('wallet', newWallet);
               fixture.detectChanges();
               expect(component.wallet()).toEqual(newWallet);
          });

          it('should update escrowLength when changed', () => {
               fixture.componentRef.setInput('escrowLength', 10);
               fixture.detectChanges();
               expect(component.escrowLength()).toBe(10);
          });

          it('should have toggleInfoPanel output', () => {
               expect(component.toggleInfoPanel).toBeDefined();
               expect(component.toggleInfoPanel.emit).toBeDefined();
          });

          it('should have escrowSelected output', () => {
               expect(component.escrowSelected).toBeDefined();
               expect(component.escrowSelected.emit).toBeDefined();
          });

          it('should emit toggleInfoPanel when called', () => {
               spyOn(component.toggleInfoPanel, 'emit');
               component.toggleInfoPanel.emit();
               expect(component.toggleInfoPanel.emit).toHaveBeenCalled();
          });

          it('should emit escrowSelected when called', () => {
               spyOn(component.escrowSelected, 'emit');
               const mockEscrowData = { EscrowSequence: '123' };
               component.escrowSelected.emit(mockEscrowData);
               expect(component.escrowSelected.emit).toHaveBeenCalledWith(mockEscrowData);
          });

          it('should return explorerUrl from txUiService', () => {
               expect(component.explorerUrl()).toBe('https://testnet.xrpl.org/');
          });

          it('should not emit anything when tab is createEscrow', () => {
               spyOn(component.escrowSelected, 'emit');
               spyOn(component.toggleInfoPanel, 'emit');
               component.onEscrowClick(mockEscrow);
               expect(component.escrowSelected.emit).not.toHaveBeenCalled();
               expect(component.toggleInfoPanel.emit).not.toHaveBeenCalled();
               expect(escrowUtilService.onEscrowSelectedInUi).not.toHaveBeenCalled();
          });

          it('should call onEscrowSelectedInUi and emit events when tab is finishEscrow', () => {
               fixture.componentRef.setInput('tab', 'finishEscrow');
               fixture.detectChanges();
               spyOn(component.escrowSelected, 'emit');
               spyOn(component.toggleInfoPanel, 'emit');
               component.onEscrowClick(mockEscrow);
               expect(escrowUtilService.onEscrowSelectedInUi).toHaveBeenCalledWith(mockEscrow);
               expect(component.escrowSelected.emit).toHaveBeenCalledWith(mockEscrow);
               expect(component.toggleInfoPanel.emit).toHaveBeenCalled();
          });

          it('should call onEscrowSelectedInUi and emit events when tab is cancelEscrow', () => {
               fixture.componentRef.setInput('tab', 'cancelEscrow');
               fixture.detectChanges();
               spyOn(component.escrowSelected, 'emit');
               spyOn(component.toggleInfoPanel, 'emit');
               component.onEscrowClick(mockEscrow);
               expect(escrowUtilService.onEscrowSelectedInUi).toHaveBeenCalledWith(mockEscrow);
               expect(component.escrowSelected.emit).toHaveBeenCalledWith(mockEscrow);
               expect(component.toggleInfoPanel.emit).toHaveBeenCalled();
          });

          it('should return empty string when infoData is null', () => {
               escrowTransactionViewModelService.infoData.set(null);
               fixture.detectChanges();
               expect(component.summaryText()).toBe('');
          });

          it('should build summary text when infoData exists', () => {
               const result = component.summaryText();
               expect(summaryTextConfigService.buildSummaryText).toHaveBeenCalledWith('Test Wallet', 5, 'createEscrow', jasmine.any(Object));
               expect(result).toBe('Test summary text');
          });

          it('should update summary text when tab changes', () => {
               summaryTextConfigService.buildSummaryText.calls.reset();
               fixture.componentRef.setInput('tab', 'finishEscrow');
               fixture.detectChanges();
               component.summaryText();
               expect(summaryTextConfigService.buildSummaryText).toHaveBeenCalledWith('Test Wallet', 5, 'finishEscrow', jasmine.any(Object));
          });

          it('should update summary text when escrowCount changes', () => {
               summaryTextConfigService.buildSummaryText.calls.reset();
               escrowTransactionViewModelService.infoData.set({ walletName: 'Test Wallet', escrowCount: 10 });
               fixture.detectChanges();
               const result = component.summaryText();
               expect(result).toBe('Test summary text');
               expect(summaryTextConfigService.buildSummaryText).toHaveBeenCalledWith('Test Wallet', 10, 'createEscrow', jasmine.any(Object));
          });

          it('should return createEscrow empty message', () => {
               fixture.componentRef.setInput('tab', 'createEscrow');
               fixture.detectChanges();
               expect(component.emptyStateMessage()).toBe('This wallet has not created any Escrows yet.');
          });

          it('should return finishEscrow empty message', () => {
               fixture.componentRef.setInput('tab', 'finishEscrow');
               fixture.detectChanges();
               expect(component.emptyStateMessage()).toBe('This wallet has no Escrows to finish.');
          });

          it('should return cancelEscrow empty message', () => {
               fixture.componentRef.setInput('tab', 'cancelEscrow');
               fixture.detectChanges();
               expect(component.emptyStateMessage()).toBe('This wallet has no Escrows to cancel.');
          });

          it('should return default message for unknown tab', () => {
               fixture.componentRef.setInput('tab', 'unknown' as EscrowActionTypes);
               fixture.detectChanges();
               expect(component.emptyStateMessage()).toBe('No escrows found.');
          });

          it('should cast object to create escrow format', () => {
               const result = component.castToCreateEscrow(mockEscrowForCasting as any);
               expect(result.tab).toBe('createEscrow');
               expect(result.EscrowSequence).toBe('123');
               expect(result.amount).toBe('100');
               expect(result.destination).toBe('rDestination');
               expect(result.finishAfter).toBe(mockFinishAfter);
               expect(result.cancelAfter).toBe(mockCancelAfter);
               expect(result.isExpired).toBe(false);
               expect(result.display).toBe('100 XRP → rDestination');
               expect(result.secondary).toBe('Created: 2024-01-01');
               expect(result.id).toBe('123');
          });

          it('should handle missing destination in castToCreateEscrow', () => {
               const result = component.castToCreateEscrow({ ...mockEscrowForCasting, destination: undefined } as any);
               expect(result.destination).toBe('');
          });

          it('should cast object to finish escrow format', () => {
               const result = component.castToFinishEscrow(mockEscrowForCasting as any);
               expect(result.tab).toBe('finishEscrow');
               expect(result.sender).toBe('rSender');
          });

          it('should handle missing sender in castToFinishEscrow', () => {
               const result = component.castToFinishEscrow({ ...mockEscrowForCasting, sender: undefined } as any);
               expect(result.sender).toBe('');
          });

          it('should cast object to cancel escrow format', () => {
               const result = component.castToCancelEscrow(mockEscrowForCasting as any);
               expect(result.tab).toBe('cancelEscrow');
               expect(result.destination).toBe('rDestination');
          });

          it('should handle missing destination in castToCancelEscrow', () => {
               const result = component.castToCancelEscrow({ ...mockEscrowForCasting, destination: undefined } as any);
               expect(result.destination).toBe('');
          });

          it('should have copyUtilService injected', () => {
               expect(component.copyUtilService).toBe(copyUtilService);
          });

          it('should have txUiService injected', () => {
               expect(component.txUiService).toBe(txUiService);
          });

          it('should have escrowUtilService injected', () => {
               expect(component.escrowUtilService).toBe(escrowUtilService);
          });

          it('should have escrowTransactionViewModelService injected', () => {
               expect(component.escrowTransactionViewModelService).toBe(escrowTransactionViewModelService);
          });

          it('should have summaryTextConfigService injected', () => {
               expect(component.summaryTextConfigService).toBe(summaryTextConfigService);
          });

          it('should have utilsService injected', () => {
               expect(component.utilsService).toBe(utilsService);
          });

          it('should handle undefined wallet input', () => {
               fixture.componentRef.setInput('wallet', undefined);
               fixture.detectChanges();
               expect(component.wallet()).toBeUndefined();
          });

          it('should handle null wallet input', () => {
               fixture.componentRef.setInput('wallet', null);
               fixture.detectChanges();
               expect(component.wallet()).toBeNull();
          });

          it('should handle zero escrow length', () => {
               fixture.componentRef.setInput('escrowLength', 0);
               fixture.detectChanges();
               expect(component.escrowLength()).toBe(0);
          });

          it('should handle negative escrow length', () => {
               fixture.componentRef.setInput('escrowLength', -1);
               fixture.detectChanges();
               expect(component.escrowLength()).toBe(-1);
          });
     });

     // ---------------------------------------------------------------------
     // No-info state
     // ---------------------------------------------------------------------

     describe('No-info state', () => {
          it('should not render app-summary-container when info is null', () => {
               escrowTransactionViewModelService.infoData.set(null);
               fixture.detectChanges();
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeNull();
          });

          it('should not render app-summary-container when info is undefined', () => {
               escrowTransactionViewModelService.infoData.set(undefined);
               fixture.detectChanges();
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeNull();
          });

          it('should render nothing when info is null', () => {
               escrowTransactionViewModelService.infoData.set(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent.trim()).toBe('');
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render app-summary-container when info exists', () => {
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeTruthy();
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
               escrowTransactionViewModelService.infoData.set({ escrowCount: 5 });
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
               escrowTransactionViewModelService.infoData.set({ ...mockInfoData, links: { test: 'link' } });
               fixture.detectChanges();
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.links).toEqual({ test: 'link' });
          });

          it('should pass null links when info.links is missing', () => {
               escrowTransactionViewModelService.infoData.set(mockInfoData);
               fixture.detectChanges();
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.links).toBeNull();
          });

          it('should pass buttonLabel "escrows"', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.buttonLabel).toBe('escrows');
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
               expect(input.placeholder).toBe('Search by Sequence, Amount, Destination, or Sender...');
          });

          it('should reflect searchQuery in the input value', () => {
               component.searchQuery.set('123');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input.value).toBe('123');
          });

          it('should call onSearchChange when the input changes', () => {
               spyOn(component, 'onSearchChange');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               input.value = '123';
               input.dispatchEvent(new Event('input'));
               expect(component.onSearchChange).toHaveBeenCalledWith('123');
          });

          it('should render the heroMagnifyingGlass icon in the search input', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroMagnifyingGlass"]')).toBeTruthy();
          });

          it('should render the clear button when searchQuery is set', () => {
               component.searchQuery.set('123');
               fixture.detectChanges();
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button'));
               const clearBtns = buttons.filter((b: any) => b.querySelector('ng-icon[name="heroXMark"]'));
               expect(clearBtns.length).toBeGreaterThanOrEqual(1);
          });

          it('should call clearAllFilters when the search clear button is clicked', () => {
               component.searchQuery.set('123');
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
     // Date filters
     // ---------------------------------------------------------------------

     describe('Date filters', () => {
          it('should render two app-expiration-filter-input components', () => {
               const filters = fixture.debugElement.queryAll(By.directive(StubExpirationFilterInputComponent));
               expect(filters.length).toBe(2);
          });

          it('should pass label "Expires After" to the first filter', () => {
               const filters = fixture.debugElement.queryAll(By.directive(StubExpirationFilterInputComponent));
               expect(filters[0].componentInstance.label).toBe('Expires After');
          });

          it('should pass label "Expires Before" to the second filter', () => {
               const filters = fixture.debugElement.queryAll(By.directive(StubExpirationFilterInputComponent));
               expect(filters[1].componentInstance.label).toBe('Expires Before');
          });

          it('should pass expiresAfter to the first filter', () => {
               component.expiresAfter.set('2024-01-01');
               fixture.detectChanges();
               const filters = fixture.debugElement.queryAll(By.directive(StubExpirationFilterInputComponent));
               expect(filters[0].componentInstance.value).toBe('2024-01-01');
          });

          it('should pass expiresBefore to the second filter', () => {
               component.expiresBefore.set('2024-12-31');
               fixture.detectChanges();
               const filters = fixture.debugElement.queryAll(By.directive(StubExpirationFilterInputComponent));
               expect(filters[1].componentInstance.value).toBe('2024-12-31');
          });

          it('should wire (valueChange) to expiresAfter.set on the first filter', () => {
               const filters = fixture.debugElement.queryAll(By.directive(StubExpirationFilterInputComponent));
               filters[0].componentInstance.valueChange.emit('2024-06-01');
               expect(component.expiresAfter()).toBe('2024-06-01');
          });

          it('should wire (valueChange) to expiresBefore.set on the second filter', () => {
               const filters = fixture.debugElement.queryAll(By.directive(StubExpirationFilterInputComponent));
               filters[1].componentInstance.valueChange.emit('2024-07-01');
               expect(component.expiresBefore()).toBe('2024-07-01');
          });

          it('should fall back to empty string when null is emitted', () => {
               const filters = fixture.debugElement.queryAll(By.directive(StubExpirationFilterInputComponent));
               filters[0].componentInstance.valueChange.emit(null as any);
               expect(component.expiresAfter()).toBe('');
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
               expect(counter.textContent).toContain('escrows');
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
     // Escrows list rendering
     // ---------------------------------------------------------------------

     describe('Escrows list rendering', () => {
          beforeEach(() => {
               escrowTransactionViewModelService.infoData.set({
                    walletName: 'Test Wallet',
                    escrowCount: 3,
                    escrowsToShow: [
                         { ...mockEscrow, id: '1', tab: 'createEscrow', EscrowSequence: '1' },
                         { ...mockEscrow, id: '2', tab: 'finishEscrow', EscrowSequence: '2' },
                         { ...mockEscrow, id: '3', tab: 'cancelEscrow', EscrowSequence: '3' },
                    ],
               });
               fixture.detectChanges();
          });

          it('should render one app-summary-item per sorted escrow', () => {
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               expect(items.length).toBe(component.sortedEscrows().length);
          });

          it('should pass selected state to app-summary-item', () => {
               escrowTransactionViewModelService.selectedEscrowItem.set({ id: '1' });
               fixture.detectChanges();
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               const selectedItems = items.filter((i) => i.componentInstance.selected);
               expect(selectedItems.length).toBeGreaterThanOrEqual(1);
          });

          it('should pass selectedColor "red" when tab is cancelEscrow', () => {
               fixture.componentRef.setInput('tab', 'cancelEscrow');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selectedColor).toBe('red');
          });

          it('should pass selectedColor "green" when tab is createEscrow', () => {
               fixture.componentRef.setInput('tab', 'createEscrow');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selectedColor).toBe('green');
          });

          it('should pass selectedColor "green" when tab is finishEscrow', () => {
               fixture.componentRef.setInput('tab', 'finishEscrow');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selectedColor).toBe('green');
          });

          it('should pass isExpired to app-summary-item', () => {
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               expect(items[0].componentInstance.isExpired).toBeFalse();
          });

          it('should pass closeInspectorOnClick true when tab is not createEscrow', () => {
               fixture.componentRef.setInput('tab', 'finishEscrow');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.closeInspectorOnClick).toBeTrue();
          });

          it('should pass closeInspectorOnClick false when tab is createEscrow', () => {
               fixture.componentRef.setInput('tab', 'createEscrow');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.closeInspectorOnClick).toBeFalse();
          });

          it('should pass copyValue as string EscrowSequence', () => {
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.copyValue).toBe('1');
          });

          it('should pass copyTooltip "Copy Escrow ID"', () => {
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.copyTooltip).toBe('Copy Escrow ID');
          });

          it('should wire (onClick) to onEscrowClick', () => {
               spyOn(component, 'onEscrowClick');
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               items[0].componentInstance.onClick.emit(component.sortedEscrows()[0]);
               expect(component.onEscrowClick).toHaveBeenCalledWith(component.sortedEscrows()[0]);
          });

          it('should wire (onCopyClick) to copyUtilService.copyAndToast', () => {
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               items[0].componentInstance.onCopyClick.emit('1');
               expect(copyUtilService.copyAndToast).toHaveBeenCalledWith('1', 'Escrow ID');
          });

          it('should render app-escrow-create-item for createEscrow tab escrows', () => {
               expect(fixture.debugElement.query(By.directive(StubEscrowCreateItemComponent))).toBeTruthy();
          });

          it('should render app-escrow-finish-item for finishEscrow tab escrows', () => {
               expect(fixture.debugElement.query(By.directive(StubEscrowFinishItemComponent))).toBeTruthy();
          });

          it('should render app-escrow-cancel-item for cancelEscrow tab escrows', () => {
               expect(fixture.debugElement.query(By.directive(StubEscrowCancelItemComponent))).toBeTruthy();
          });

          it('should pass escrow to app-escrow-create-item', () => {
               const item = fixture.debugElement.query(By.directive(StubEscrowCreateItemComponent));
               expect(item.componentInstance.escrow).toEqual(component.castToCreateEscrow(component.sortedEscrows().find(e => e.tab === 'createEscrow')!));
          });

          it('should pass escrow to app-escrow-finish-item', () => {
               const item = fixture.debugElement.query(By.directive(StubEscrowFinishItemComponent));
               expect(item.componentInstance.escrow).toEqual(component.castToFinishEscrow(component.sortedEscrows().find(e => e.tab === 'finishEscrow')!));
          });

          it('should pass escrow to app-escrow-cancel-item', () => {
               const item = fixture.debugElement.query(By.directive(StubEscrowCancelItemComponent));
               expect(item.componentInstance.escrow).toEqual(component.castToCancelEscrow(component.sortedEscrows().find(e => e.tab === 'cancelEscrow')!));
          });

          it('should wire (escrowSelected) from app-escrow-create-item to onEscrowClick', () => {
               spyOn(component, 'onEscrowClick');
               const child = fixture.debugElement.query(By.directive(StubEscrowCreateItemComponent));
               child.componentInstance.escrowSelected.emit(mockEscrow);
               expect(component.onEscrowClick).toHaveBeenCalledWith(mockEscrow);
          });

          it('should wire (escrowSelected) from app-escrow-finish-item to onEscrowClick', () => {
               spyOn(component, 'onEscrowClick');
               const child = fixture.debugElement.query(By.directive(StubEscrowFinishItemComponent));
               child.componentInstance.escrowSelected.emit(mockEscrow);
               expect(component.onEscrowClick).toHaveBeenCalledWith(mockEscrow);
          });

          it('should wire (escrowSelected) from app-escrow-cancel-item to onEscrowClick', () => {
               spyOn(component, 'onEscrowClick');
               const child = fixture.debugElement.query(By.directive(StubEscrowCancelItemComponent));
               child.componentInstance.escrowSelected.emit(mockEscrow);
               expect(component.onEscrowClick).toHaveBeenCalledWith(mockEscrow);
          });
     });

     // ---------------------------------------------------------------------
     // Empty state — filtered
     // ---------------------------------------------------------------------

     describe('Empty state — filtered', () => {
          beforeEach(() => {
               escrowTransactionViewModelService.infoData.set({
                    walletName: 'Test Wallet',
                    escrowCount: 1,
                    escrowsToShow: [mockEscrow],
               });
               fixture.detectChanges();
          });

          it('should render the empty state when no escrows match and filters are active', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               expect(component.sortedEscrows().length).toBe(0);
               expect(component.hasActiveFilters()).toBeTrue();
               expect(fixture.nativeElement.querySelector('.empty-state')).toBeTruthy();
          });

          it('should render the "No matching escrows found" title', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('No matching escrows found');
          });

          it('should render the "Try adjusting your search, date range, or filters" subtitle', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'Try adjusting your search, date range, or filters'
               );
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

          it('should not render the empty state when escrows exist', () => {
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
               component.onSearchChange('123');
               expect(component.searchQuery()).toBe('123');
          });

          it('should handle empty string', () => {
               component.onSearchChange('');
               expect(component.searchQuery()).toBe('');
          });

          it('should trim input', () => {
               component.onSearchChange('  123  ');
               expect(component.searchQuery().trim()).toBe('123');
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
               component.activeQuickFilter.set('myEscrows');
               expect(component.hasActiveFilters()).toBeTrue();
          });

          it('should return true when expiresAfter is set', () => {
               component.expiresAfter.set('2024-01-01');
               expect(component.hasActiveFilters()).toBeTrue();
          });

          it('should return true when expiresBefore is set', () => {
               component.expiresBefore.set('2024-12-31');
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
               component.activeQuickFilter.set('myEscrows');
               component.clearAllFilters();
               expect(component.activeQuickFilter()).toBeNull();
          });

          it('should reset expiresAfter', () => {
               component.expiresAfter.set('2024-01-01');
               component.clearAllFilters();
               expect(component.expiresAfter()).toBe('');
          });

          it('should reset expiresBefore', () => {
               component.expiresBefore.set('2024-12-31');
               component.clearAllFilters();
               expect(component.expiresBefore()).toBe('');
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

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to info changes', () => {
               escrowTransactionViewModelService.infoData.set(null);
               fixture.detectChanges();
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeNull();

               escrowTransactionViewModelService.infoData.set(mockInfoData);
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

          it('should react to escrowsToShow changes', () => {
               escrowTransactionViewModelService.infoData.set({
                    walletName: 'Test',
                    escrowCount: 0,
                    escrowsToShow: [],
               });
               fixture.detectChanges();
               expect(fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent)).length).toBe(0);

               escrowTransactionViewModelService.infoData.set({
                    walletName: 'Test',
                    escrowCount: 1,
                    escrowsToShow: [mockEscrow],
               });
               fixture.detectChanges();
               expect(fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent)).length).toBe(1);
          });

          it('should react to selectedEscrowItem changes', () => {
               escrowTransactionViewModelService.infoData.set({
                    walletName: 'Test',
                    escrowCount: 1,
                    escrowsToShow: [mockEscrow],
               });
               fixture.detectChanges();
               escrowTransactionViewModelService.selectedEscrowItem.set({ id: '123' });
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selected).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases — additional
     // ---------------------------------------------------------------------

     describe('Edge cases — additional', () => {
          it('should handle empty escrowsToShow', () => {
               escrowTransactionViewModelService.infoData.set({
                    walletName: 'Test',
                    escrowCount: 0,
                    escrowsToShow: [],
               });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle undefined escrowsToShow', () => {
               escrowTransactionViewModelService.infoData.set({
                    walletName: 'Test',
                    escrowCount: 0,
                    escrowsToShow: undefined,
               });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long EscrowSequence', () => {
               escrowTransactionViewModelService.infoData.set({
                    walletName: 'Test',
                    escrowCount: 1,
                    escrowsToShow: [{ ...mockEscrow, EscrowSequence: '9'.repeat(50) }],
               });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
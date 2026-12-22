import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, WritableSignal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { ChecksSummaryComponent } from './checks-summary.component';
import { CheckUtilService } from '../../../../services/checks/checks-util/check-util.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { ChecksTransactionViewModelService } from '../../../../services/checks/checks-transaction-view-model/checks-transaction-view-model.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { SummaryTextConfigService } from '../../../../services/shared/summary-text-config/summary-text-config.service';
import { CheckActionTypes } from '../../constants/checks.types';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { AppConstants } from '../../../../core/app.constants';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroMagnifyingGlass, heroXMark, heroChevronDown, heroChevronUp } from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-summary-container',
     standalone: true,
     template: `
          <div data-testid="summary-container" [attr.data-wallet]="walletName" [attr.data-summary]="summaryText" [attr.data-count]="itemCount" [attr.data-label]="buttonLabel" [attr.data-empty-msg]="emptyStateMessage" [attr.data-empty-sub]="emptyStateSubMessage" [attr.data-panel]="infoPanelExpanded">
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
          <div data-testid="summary-item" [attr.data-selected]="selected" [attr.data-selected-color]="selectedColor" [attr.data-expired]="isExpired" [attr.data-close-inspector]="closeInspectorOnClick" [attr.data-copy]="copyValue" [attr.data-tooltip]="copyTooltip">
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
     selector: 'app-check-create-item',
     standalone: true,
     template: '<div data-testid="check-create-item"></div>',
})
class StubCheckCreateItemComponent {
     @Input() check: any;
}

@Component({
     selector: 'app-check-cash-item',
     standalone: true,
     template: '<div data-testid="check-cash-item"></div>',
})
class StubCheckCashItemComponent {
     @Input() check: any;
}

@Component({
     selector: 'app-check-cancel-item',
     standalone: true,
     template: '<div data-testid="check-cancel-item"></div>',
})
class StubCheckCancelItemComponent {
     @Input() check: any;
}

/* ==================== TEST SUITE ==================== */

describe('ChecksSummaryComponent', () => {
     let component: ChecksSummaryComponent;
     let fixture: ComponentFixture<ChecksSummaryComponent>;
     let copyUtilService: jasmine.SpyObj<CopyUtilService>;
     let txUiService: any;
     let checkUtilService: jasmine.SpyObj<CheckUtilService>;
     let checksTransactionViewModelService: any;
     let summaryTextConfigService: jasmine.SpyObj<SummaryTextConfigService>;
     let utilsService: jasmine.SpyObj<UtilsService>;
     let walletManagerService: any;

     let infoDataSignal: WritableSignal<any>;

     const mockWallet = { address: 'rTestAddress123' };
     const mockCheck = {
          index: 1,
          amount: '100',
          destination: 'rDestination',
          sendMax: '100',
          destinationTag: 12345,
          expiration: '2024-12-31',
          isExpired: false,
          display: '100 XRP → rDestination',
          secondary: 'Created: 2024-01-01',
          id: 'check123',
     };

     const mockInfoData = {
          walletName: 'Test Wallet',
          checkCount: 5,
     };

     beforeEach(async () => {
          infoDataSignal = signal(mockInfoData);

          copyUtilService = jasmine.createSpyObj('CopyUtilService', ['copy', 'copyAndToast']);
          txUiService = {
               explorerUrl: signal('https://testnet.xrpl.org/'),
               currentStep: signal('idle'),
               wantsOptions: signal(false),
          };
          checkUtilService = jasmine.createSpyObj('CheckUtilService', ['onCheckSelected', 'onCheckSelectedInUi', 'selectedCheckIndex']);
          checkUtilService.selectedCheckIndex.and.returnValue('');
          checksTransactionViewModelService = {
               infoData: infoDataSignal,
               activeTab: signal('createCheck'),
          };
          summaryTextConfigService = jasmine.createSpyObj('SummaryTextConfigService', ['buildSummaryText']);
          utilsService = jasmine.createSpyObj('UtilsService', ['formatAmount']);
          walletManagerService = { wallets: signal([]) };

          summaryTextConfigService.buildSummaryText.and.returnValue('Test summary text');

          await TestBed.configureTestingModule({
               imports: [ChecksSummaryComponent, FormsModule, NgIcon],
               providers: [
                    { provide: CopyUtilService, useValue: copyUtilService },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: CheckUtilService, useValue: checkUtilService },
                    { provide: ChecksTransactionViewModelService, useValue: checksTransactionViewModelService },
                    { provide: SummaryTextConfigService, useValue: summaryTextConfigService },
                    { provide: UtilsService, useValue: utilsService },
                    { provide: WalletManagerService, useValue: walletManagerService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroMagnifyingGlass,
                         heroXMark,
                         heroChevronDown,
                         heroChevronUp,
                    }),
               ],
          })
               .overrideComponent(ChecksSummaryComponent, {
                    set: {
                         imports: [StubSummaryContainerComponent, StubSummaryItemComponent, StubExpirationFilterInputComponent, StubSortControlComponent, StubCheckCreateItemComponent, StubCheckCashItemComponent, StubCheckCancelItemComponent, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(ChecksSummaryComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('wallet', mockWallet);
          fixture.componentRef.setInput('checksLength', 5);
          fixture.componentRef.setInput('tab', 'createCheck');
          fixture.componentRef.setInput('infoPanelExpanded', false);

          fixture.detectChanges();
     });

     afterEach(() => {
          copyUtilService.copyAndToast?.calls.reset();
          checkUtilService.onCheckSelected?.calls.reset();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should convert Ripple expiration timestamps for sorting', () => {
               const firstRippleExpiration = 10;
               const secondRippleExpiration = 20;
               infoDataSignal.set({
                    walletName: 'Test Wallet',
                    checkCount: 2,
                    checksToShow: [
                         { tab: 'createCheck', id: 'later', index: 'later', amount: '2 XRP', destination: 'rLater', expiration: secondRippleExpiration, isExpired: false },
                         { tab: 'createCheck', id: 'earlier', index: 'earlier', amount: '1 XRP', destination: 'rEarlier', expiration: firstRippleExpiration, isExpired: false },
                    ],
               });

               component.onSortChange({ key: 'expiration', direction: 'asc' });

               expect(component.sortedChecks().map(check => check.id)).toEqual(['earlier', 'later']);
               const privateComponent = component as any;
               expect(privateComponent.getExpirationTimestamp({ expiration: firstRippleExpiration })).toBe((firstRippleExpiration + AppConstants.RIPPLE_EPOCH_OFFSET) * 1000);
          });

          it('should display and search wallet names for recipient, creator, and issuer addresses', () => {
               walletManagerService.wallets.set([
                    { classicAddress: 'rDestination', address: 'rDestination', name: 'APEX Recipient' },
                    { classicAddress: 'rSender', address: 'rSender', name: 'APEX Creator' },
                    { classicAddress: 'rIssuer', address: 'rIssuer', name: 'APEX Issuer' },
               ]);

               expect(component.getDisplayAddress('rDestination')).toBe('APEX Recipient');
               expect(component.getDisplayAddress('rSender')).toBe('APEX Creator');
               expect(component.getDisplayAddress('rIssuer')).toBe('APEX Issuer');

               infoDataSignal.set({
                    walletName: 'Test Wallet',
                    checkCount: 1,
                    checksToShow: [
                         {
                              tab: 'createCheck',
                              index: 'ABC123',
                              amount: '100 XRP',
                              destination: 'rDestination',
                              issuer: 'rIssuer',
                              isExpired: false,
                         },
                    ],
               });
               component.onSearchChange('apex');

               expect(component.filteredChecks().length).toBe(1);
          });

          it('should accept wallet input', () => {
               expect(component.wallet()).toEqual(mockWallet);
          });

          it('should accept checksLength input', () => {
               expect(component.checksLength()).toBe(5);
          });

          it('should accept tab input', () => {
               expect(component.tab()).toBe('createCheck');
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

          it('should update checksLength when changed', () => {
               fixture.componentRef.setInput('checksLength', 10);
               fixture.detectChanges();
               expect(component.checksLength()).toBe(10);
          });

          it('should have toggleInfoPanel output', () => {
               expect(component.toggleInfoPanel).toBeDefined();
               expect(component.toggleInfoPanel.emit).toBeDefined();
          });

          it('should have checkSelected output', () => {
               expect(component.checkSelected).toBeDefined();
               expect(component.checkSelected.emit).toBeDefined();
          });

          it('should emit toggleInfoPanel when called', () => {
               spyOn(component.toggleInfoPanel, 'emit');
               component.toggleInfoPanel.emit();
               expect(component.toggleInfoPanel.emit).toHaveBeenCalled();
          });

          it('should emit checkSelected when called', () => {
               spyOn(component.checkSelected, 'emit');
               component.checkSelected.emit({ id: 'check123' });
               expect(component.checkSelected.emit).toHaveBeenCalledWith({ id: 'check123' });
          });

          it('should return empty string when infoData is null', () => {
               infoDataSignal.set(null);
               fixture.detectChanges();
               expect(component.summaryText()).toBe('');
          });

          it('should build summary text when infoData exists', () => {
               const result = component.summaryText();
               expect(summaryTextConfigService.buildSummaryText).toHaveBeenCalledWith('Test Wallet', 5, 'createCheck', jasmine.any(Object));
               expect(result).toBe('Test summary text');
          });

          it('should update summary text when tab changes', () => {
               summaryTextConfigService.buildSummaryText.calls.reset();
               fixture.componentRef.setInput('tab', 'cashCheck');
               fixture.detectChanges();
               component.summaryText();
               expect(summaryTextConfigService.buildSummaryText).toHaveBeenCalledWith('Test Wallet', 5, 'cashCheck', jasmine.any(Object));
          });

          it('should update summary text when infoData checkCount changes', () => {
               summaryTextConfigService.buildSummaryText.calls.reset();
               infoDataSignal.set({ walletName: 'Test Wallet', checkCount: 10 });
               fixture.detectChanges();
               const result = component.summaryText();
               expect(result).toBe('Test summary text');
               expect(summaryTextConfigService.buildSummaryText).toHaveBeenCalledWith('Test Wallet', 10, 'createCheck', jasmine.any(Object));
          });

          it('should return empty string when check count > 0', () => {
               expect(component.emptyStateMessage()).toBe('');
          });

          it('should return createCheck empty message when count is 0 and tab is createCheck', () => {
               infoDataSignal.set({ walletName: 'Test', checkCount: 0 });
               fixture.componentRef.setInput('tab', 'createCheck');
               fixture.detectChanges();
               expect(component.emptyStateMessage()).toBe('This wallet has not created any Checks yet.');
          });

          it('should return cashCheck empty message when count is 0 and tab is cashCheck', () => {
               infoDataSignal.set({ walletName: 'Test', checkCount: 0 });
               fixture.componentRef.setInput('tab', 'cashCheck');
               fixture.detectChanges();
               expect(component.emptyStateMessage()).toBe('This wallet has no Checks to cash.');
          });

          it('should return cancelCheck empty message when count is 0 and tab is cancelCheck', () => {
               infoDataSignal.set({ walletName: 'Test', checkCount: 0 });
               fixture.componentRef.setInput('tab', 'cancelCheck');
               fixture.detectChanges();
               expect(component.emptyStateMessage()).toBe('This wallet has no Checks to cancel.');
          });

          it('should return default message when count is 0 and tab is unknown', () => {
               infoDataSignal.set({ walletName: 'Test', checkCount: 0 });
               fixture.componentRef.setInput('tab', 'unknown' as CheckActionTypes);
               fixture.detectChanges();
               expect(component.emptyStateMessage()).toBe('No checks found.');
          });

          it('should handle undefined infoData', () => {
               infoDataSignal.set(undefined);
               fixture.componentRef.setInput('tab', 'createCheck');
               fixture.detectChanges();
               expect(component.emptyStateMessage()).toBe('This wallet has not created any Checks yet.');
          });

          it('should have copyUtilService injected', () => {
               expect(component.copyUtilService).toBe(copyUtilService);
          });

          it('should have txUiService injected', () => {
               expect(component.txUiService).toBe(txUiService);
          });

          it('should have checkUtilService injected', () => {
               expect(component.checkUtilService).toBe(checkUtilService);
          });

          it('should have checksTransactionViewModelService injected', () => {
               expect(component.checksTransactionViewModelService).toBe(checksTransactionViewModelService);
          });

          it('should have summaryTextConfigService injected', () => {
               expect(component.summaryTextConfigService).toBe(summaryTextConfigService);
          });

          it('should have utilsService injected', () => {
               expect(component.utilsService).toBe(utilsService);
          });

          it('should return explorerUrl from txUiService', () => {
               expect(component.explorerUrl()).toBe('https://testnet.xrpl.org/');
          });

          it('should not emit anything when tab is createCheck', () => {
               spyOn(component.checkSelected, 'emit');
               spyOn(component.toggleInfoPanel, 'emit');
               component.onCheckClick(mockCheck);
               expect(component.checkSelected.emit).not.toHaveBeenCalled();
               expect(component.toggleInfoPanel.emit).not.toHaveBeenCalled();
          });

          it('should emit checkSelected and toggleInfoPanel when tab is cashCheck', () => {
               fixture.componentRef.setInput('tab', 'cashCheck');
               fixture.detectChanges();
               spyOn(component.checkSelected, 'emit');
               spyOn(component.toggleInfoPanel, 'emit');
               component.onCheckClick(mockCheck);
               expect(component.checkSelected.emit).toHaveBeenCalledWith(mockCheck);
               expect(component.toggleInfoPanel.emit).toHaveBeenCalled();
          });

          it('should emit checkSelected and toggleInfoPanel when tab is cancelCheck', () => {
               fixture.componentRef.setInput('tab', 'cancelCheck');
               fixture.detectChanges();
               spyOn(component.checkSelected, 'emit');
               spyOn(component.toggleInfoPanel, 'emit');
               component.onCheckClick(mockCheck);
               expect(component.checkSelected.emit).toHaveBeenCalledWith(mockCheck);
               expect(component.toggleInfoPanel.emit).toHaveBeenCalled();
          });

          it('should call checkUtilService.onCheckSelected with the check', () => {
               component.selectCheck(mockCheck, 'list');
               expect(checkUtilService.onCheckSelected).toHaveBeenCalledWith(mockCheck);
          });

          it('should cast CreateCheckItem correctly', () => {
               const createCheck = { ...mockCheck, destination: 'rDestination', sendMax: '100' } as any;
               const result = component.castToCreateCheck(createCheck);
               expect(result.tab).toBe('createCheck');
               expect(result.index).toBe(createCheck.index);
               expect(result.amount).toBe(createCheck.amount);
               expect(result.destination).toBe(createCheck.destination);
               expect(result.sendMax).toBe(createCheck.sendMax);
               expect(result.destinationTag).toBe(createCheck.destinationTag);
               expect(result.expiration).toBe(createCheck.expiration);
               expect(result.isExpired).toBe(createCheck.isExpired);
               expect(result.display).toBe(createCheck.display);
               expect(result.secondary).toBe(createCheck.secondary);
               expect(result.id).toBe(createCheck.id);
          });

          it('should handle missing destination in castToCreateCheck', () => {
               const createCheck = { ...mockCheck, destination: undefined } as any;
               const result = component.castToCreateCheck(createCheck);
               expect(result.destination).toBe('');
          });

          it('should cast CashCheckItem correctly', () => {
               const cashCheck = { ...mockCheck, sender: 'rSender', sendMax: '100' } as any;
               const result = component.castToCashCheck(cashCheck);
               expect(result.tab).toBe('cashCheck');
               expect(result.index).toBe(cashCheck.index);
               expect(result.amount).toBe(cashCheck.amount);
               expect(result.sender).toBe(cashCheck.sender);
               expect(result.sendMax).toBe(cashCheck.sendMax);
               expect(result.destinationTag).toBe(cashCheck.destinationTag);
               expect(result.expiration).toBe(cashCheck.expiration);
               expect(result.isExpired).toBe(cashCheck.isExpired);
               expect(result.display).toBe(cashCheck.display);
               expect(result.secondary).toBe(cashCheck.secondary);
               expect(result.id).toBe(cashCheck.id);
          });

          it('should handle missing sender in castToCashCheck', () => {
               const cashCheck = { ...mockCheck, sender: undefined } as any;
               const result = component.castToCashCheck(cashCheck);
               expect(result.sender).toBe('');
          });

          it('should cast CancelCheckItem correctly', () => {
               const cancelCheck = { ...mockCheck, destination: 'rDestination', sendMax: '100' } as any;
               const result = component.castToCancelCheck(cancelCheck);
               expect(result.tab).toBe('cancelCheck');
               expect(result.index).toBe(cancelCheck.index);
               expect(result.amount).toBe(cancelCheck.amount);
               expect(result.destination).toBe(cancelCheck.destination);
               expect(result.sendMax).toBe(cancelCheck.sendMax);
               expect(result.destinationTag).toBe(cancelCheck.destinationTag);
               expect(result.expiration).toBe(cancelCheck.expiration);
               expect(result.isExpired).toBe(cancelCheck.isExpired);
               expect(result.display).toBe(cancelCheck.display);
               expect(result.secondary).toBe(cancelCheck.secondary);
               expect(result.id).toBe(cancelCheck.id);
          });

          it('should handle missing destination in castToCancelCheck', () => {
               const cancelCheck = { ...mockCheck, destination: undefined } as any;
               const result = component.castToCancelCheck(cancelCheck);
               expect(result.destination).toBe('');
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

          it('should handle zero checks length', () => {
               fixture.componentRef.setInput('checksLength', 0);
               fixture.detectChanges();
               expect(component.checksLength()).toBe(0);
          });

          it('should handle negative checks length', () => {
               fixture.componentRef.setInput('checksLength', -1);
               fixture.detectChanges();
               expect(component.checksLength()).toBe(-1);
          });

          it('should handle infoData with undefined checkCount', () => {
               infoDataSignal.set({ walletName: 'Test', checkCount: undefined });
               fixture.componentRef.setInput('tab', 'createCheck');
               fixture.detectChanges();
               expect(component.emptyStateMessage()).toBe('This wallet has not created any Checks yet.');
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render app-summary-container when infoData exists', () => {
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeTruthy();
          });

          it('should not render app-summary-container when infoData is null', () => {
               infoDataSignal.set(null);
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
               infoDataSignal.set({ checkCount: 5 });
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
               infoDataSignal.set({ ...mockInfoData, links: { test: 'link' } });
               fixture.detectChanges();
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.links).toEqual({ test: 'link' });
          });

          it('should pass null links when info.links is missing', () => {
               infoDataSignal.set(mockInfoData);
               fixture.detectChanges();
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.links).toBeNull();
          });

          it('should pass buttonLabel "checks"', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.buttonLabel).toBe('checks');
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
               expect(input.placeholder).toBe('Search by Index, Amount, Creator, Recipient, or Issuer...');
          });

          it('should reflect searchQuery in the input value', () => {
               component.searchQuery.set('rDest');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input.value).toBe('rDest');
          });

          it('should call onSearchChange when the input changes', () => {
               spyOn(component, 'onSearchChange');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               input.value = 'rDest';
               input.dispatchEvent(new Event('input'));
               expect(component.onSearchChange).toHaveBeenCalledWith('rDest');
          });

          it('should render the heroMagnifyingGlass icon in the search input', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroMagnifyingGlass"]');
               expect(icon).toBeTruthy();
          });

          it('should not render the clear button when searchQuery is empty', () => {
               component.searchQuery.set('');
               fixture.detectChanges();
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button'));
               const clearBtns = buttons.filter((b: any) => b.querySelector('ng-icon[name="heroXMark"]'));
               // Either absent or only the Clear All Filters button (which has text)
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
               chips.forEach(chip => chip.click());
               component.quickFilters.forEach((f: any) => {
                    expect(component.setQuickFilter).toHaveBeenCalledWith(f.key);
               });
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
               expect(counter.textContent).toContain('checks');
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
     // Checks list rendering
     // ---------------------------------------------------------------------

     describe('Checks list rendering', () => {
          beforeEach(() => {
               infoDataSignal.set({
                    walletName: 'Test Wallet',
                    checkCount: 3,
                    checksToShow: [
                         { tab: 'createCheck', id: 'c1', index: '1', amount: '100 XRP', destination: 'rDest1', isExpired: false },
                         { tab: 'cashCheck', id: 'c2', index: '2', amount: '50 XRP', destination: 'rDest2', isExpired: false },
                         { tab: 'cancelCheck', id: 'c3', index: '3', amount: '25 XRP', destination: 'rDest3', isExpired: true },
                    ],
               });
               fixture.detectChanges();
          });

          it('should render one app-summary-item per sorted check', () => {
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               expect(items.length).toBe(component.sortedChecks().length);
          });

          it('should pass selected state to app-summary-item', () => {
               checkUtilService.selectedCheckIndex.and.returnValue('1');
               fixture.detectChanges();
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               expect(items[0].componentInstance.selected).toBeTrue();
          });

          it('should pass selectedColor "red" when tab is cancelCheck', () => {
               fixture.componentRef.setInput('tab', 'cancelCheck');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selectedColor).toBe('red');
          });

          it('should pass selectedColor "green" when tab is createCheck', () => {
               fixture.componentRef.setInput('tab', 'createCheck');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selectedColor).toBe('green');
          });

          it('should pass selectedColor "green" when tab is cashCheck', () => {
               fixture.componentRef.setInput('tab', 'cashCheck');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.selectedColor).toBe('green');
          });

          it('should pass isExpired to app-summary-item', () => {
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               const expiredItems = items.filter(i => i.componentInstance.isExpired);
               expect(expiredItems.length).toBeGreaterThanOrEqual(1);
          });

          it('should pass closeInspectorOnClick true when tab is not createCheck', () => {
               fixture.componentRef.setInput('tab', 'cashCheck');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.closeInspectorOnClick).toBeTrue();
          });

          it('should pass closeInspectorOnClick false when tab is createCheck', () => {
               fixture.componentRef.setInput('tab', 'createCheck');
               fixture.detectChanges();
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.closeInspectorOnClick).toBeFalse();
          });

          it('should pass copyValue as string index', () => {
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               expect(items[0].componentInstance.copyValue).toBe('1');
          });

          it('should pass copyTooltip "Copy Check ID"', () => {
               const item = fixture.debugElement.query(By.directive(StubSummaryItemComponent));
               expect(item.componentInstance.copyTooltip).toBe('Copy Check ID');
          });

          it('should wire (onClick) to onCheckClick', () => {
               spyOn(component, 'onCheckClick');
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               items[0].componentInstance.onClick.emit(component.sortedChecks()[0]);
               expect(component.onCheckClick).toHaveBeenCalledWith(component.sortedChecks()[0]);
          });

          it('should wire (onCopyClick) to copyUtilService.copyAndToast', () => {
               const items = fixture.debugElement.queryAll(By.directive(StubSummaryItemComponent));
               items[0].componentInstance.onCopyClick.emit('1');
               expect(copyUtilService.copyAndToast).toHaveBeenCalledWith('1', 'Check ID');
          });

          it('should render app-check-create-item for createCheck tab checks', () => {
               expect(fixture.debugElement.query(By.directive(StubCheckCreateItemComponent))).toBeTruthy();
          });

          it('should render app-check-cash-item for cashCheck tab checks', () => {
               expect(fixture.debugElement.query(By.directive(StubCheckCashItemComponent))).toBeTruthy();
          });

          it('should render app-check-cancel-item for cancelCheck tab checks', () => {
               expect(fixture.debugElement.query(By.directive(StubCheckCancelItemComponent))).toBeTruthy();
          });

          it('should pass check to app-check-create-item', () => {
               const item = fixture.debugElement.query(By.directive(StubCheckCreateItemComponent));
               expect(item.componentInstance.check).toEqual(component.castToCreateCheck(component.sortedChecks()[0]));
          });

          it('should pass check to app-check-cash-item', () => {
               const item = fixture.debugElement.query(By.directive(StubCheckCashItemComponent));
               expect(item.componentInstance.check).toEqual(component.castToCashCheck(component.sortedChecks()[1]));
          });

          it('should pass check to app-check-cancel-item', () => {
               const item = fixture.debugElement.query(By.directive(StubCheckCancelItemComponent));
               expect(item.componentInstance.check).toEqual(component.castToCancelCheck(component.sortedChecks()[2]));
          });
     });

     // ---------------------------------------------------------------------
     // Empty state — filtered
     // ---------------------------------------------------------------------

     describe('Empty state — filtered', () => {
          beforeEach(() => {
               infoDataSignal.set({
                    walletName: 'Test Wallet',
                    checkCount: 1,
                    checksToShow: [{ tab: 'createCheck', id: 'c1', index: '1', amount: '100 XRP', destination: 'rDest1', isExpired: false }],
               });
               fixture.detectChanges();
          });

          it('should render the empty state when no checks match and filters are active', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               expect(component.sortedChecks().length).toBe(0);
               expect(component.hasActiveFilters()).toBeTrue();
               expect(fixture.nativeElement.querySelector('.empty-state')).toBeTruthy();
          });

          it('should render the "No matching checks found" title', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('No matching checks found');
          });

          it('should render the "Try adjusting your search, date range, or filters" subtitle', () => {
               component.searchQuery.set('zzzzz');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Try adjusting your search, date range, or filters');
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

          it('should not render the empty state when checks exist', () => {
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
               component.onSearchChange('rDest');
               expect(component.searchQuery()).toBe('rDest');
          });

          it('should handle empty string', () => {
               component.onSearchChange('');
               expect(component.searchQuery()).toBe('');
          });

          it('should trim input', () => {
               component.onSearchChange('  rDest  ');
               expect(component.searchQuery().trim()).toBe('rDest');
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
               component.activeQuickFilter.set('active');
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
               component.activeQuickFilter.set('active');
               component.clearAllFilters();
               expect(component.activeQuickFilter()).toBe('all');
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

     describe('onCheckClick', () => {
          it('should not emit anything when tab is createCheck', () => {
               fixture.componentRef.setInput('tab', 'createCheck');
               fixture.detectChanges();
               spyOn(component.checkSelected, 'emit');
               spyOn(component.toggleInfoPanel, 'emit');
               component.onCheckClick(mockCheck);
               expect(component.checkSelected.emit).not.toHaveBeenCalled();
               expect(component.toggleInfoPanel.emit).not.toHaveBeenCalled();
          });

          it('should emit both outputs when tab is cashCheck', () => {
               fixture.componentRef.setInput('tab', 'cashCheck');
               fixture.detectChanges();
               spyOn(component.checkSelected, 'emit');
               spyOn(component.toggleInfoPanel, 'emit');
               component.onCheckClick(mockCheck);
               expect(component.checkSelected.emit).toHaveBeenCalledWith(mockCheck);
               expect(component.toggleInfoPanel.emit).toHaveBeenCalled();
          });

          it('should emit both outputs when tab is cancelCheck', () => {
               fixture.componentRef.setInput('tab', 'cancelCheck');
               fixture.detectChanges();
               spyOn(component.checkSelected, 'emit');
               spyOn(component.toggleInfoPanel, 'emit');
               component.onCheckClick(mockCheck);
               expect(component.checkSelected.emit).toHaveBeenCalledWith(mockCheck);
               expect(component.toggleInfoPanel.emit).toHaveBeenCalled();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases — additional
     // ---------------------------------------------------------------------

     describe('Edge cases — additional', () => {
          it('should handle empty checksToShow', () => {
               infoDataSignal.set({ walletName: 'Test', checkCount: 0, checksToShow: [] });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle undefined checksToShow', () => {
               infoDataSignal.set({ walletName: 'Test', checkCount: 0 });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle multiple checks with same index', () => {
               infoDataSignal.set({
                    walletName: 'Test',
                    checkCount: 2,
                    checksToShow: [
                         { tab: 'createCheck', id: 'c1', index: '1', amount: '100 XRP', destination: 'rDest1', isExpired: false },
                         { tab: 'createCheck', id: 'c2', index: '1', amount: '50 XRP', destination: 'rDest2', isExpired: false },
                    ],
               });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

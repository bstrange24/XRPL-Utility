import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { EscrowFinishItemComponent } from './escrow-finish-item.component';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { EscrowTransactionViewModelService } from '../../../../services/escrow/escrow-transaction-view-model/escrow-transaction-view-model.service';
import { EscrowUtilService } from '../../../../services/escrow/escrow-util/escrow-util.service';
import { EscrowDisplayItem } from '../../constants/time-escrow.types';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import {
     heroExclamationTriangle,
     heroClock,
} from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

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

describe('EscrowFinishItemComponent', () => {
     let component: EscrowFinishItemComponent;
     let fixture: ComponentFixture<EscrowFinishItemComponent>;

     let copyUtilService: jasmine.SpyObj<CopyUtilService>;
     let txUiService: any;
     let escrowUtilService: jasmine.SpyObj<EscrowUtilService>;
     let escrowTransactionViewModelService: any;
     let utilsService: jasmine.SpyObj<UtilsService>;
     let xrplDateService: { isExpired: jasmine.Spy };

     const mockEscrow: EscrowDisplayItem & { tab: 'finishEscrow' } = {
          EscrowSequence: '123',
          amount: '100',
          sender: 'rSender123',
          finishAfter: 1735689600,
          cancelAfter: 1735603200,
          isExpired: false,
          display: '100 XRP from rSender',
          secondary: 'Created: 2024-01-01',
          id: '123',
          tab: 'finishEscrow',
     };

     beforeEach(async () => {
          copyUtilService = jasmine.createSpyObj('CopyUtilService', ['copy', 'copyAndToast']);
          txUiService = {
               explorerUrl: signal('https://testnet.xrpl.org/'),
               currentStep: signal('idle'),
               wantsOptions: signal(false),
          };
          escrowUtilService = jasmine.createSpyObj('EscrowUtilService', ['onEscrowSelected']);
          escrowTransactionViewModelService = {
               activeTab: signal('finishEscrow'),
               infoData: signal({ walletName: 'Test', escrowCount: 5 }),
          };
          utilsService = jasmine.createSpyObj('UtilsService', ['formatAmount', 'convertXRPLTime']);
          utilsService.convertXRPLTime.and.returnValue('Jan 1, 2025 00:00 UTC');
          xrplDateService = {
               isExpired: jasmine.createSpy('isExpired').and.returnValue(false),
          };

          await TestBed.configureTestingModule({
               imports: [EscrowFinishItemComponent, NgIcon],
               providers: [
                    { provide: CopyUtilService, useValue: copyUtilService },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: EscrowUtilService, useValue: escrowUtilService },
                    { provide: EscrowTransactionViewModelService, useValue: escrowTransactionViewModelService },
                    { provide: UtilsService, useValue: utilsService },
                    { provide: XrplDateService, useValue: xrplDateService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroExclamationTriangle, heroClock }),
               ],
          })
               .overrideComponent(EscrowFinishItemComponent, {
                    set: {
                         imports: [StubTooltipLinkComponent, StubSummaryKeyValueComponent, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(EscrowFinishItemComponent);
          component = fixture.componentInstance;
          component.escrow = mockEscrow;
          fixture.detectChanges();
     });

     afterEach(() => {
          escrowUtilService.onEscrowSelected.calls.reset();
          utilsService.convertXRPLTime.calls.reset();
          xrplDateService.isExpired.calls.reset();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should accept escrow input', () => {
               expect(component.escrow).toEqual(mockEscrow);
          });

          it('should accept escrow with finishEscrow tab', () => {
               const finishEscrowMock = { ...mockEscrow, tab: 'finishEscrow' as const };
               component.escrow = finishEscrowMock;
               fixture.detectChanges();
               expect(component.escrow.tab).toBe('finishEscrow');
          });

          it('should have all required properties', () => {
               const requiredProps = ['EscrowSequence', 'amount', 'sender', 'finishAfter', 'cancelAfter', 'isExpired', 'display', 'secondary', 'id', 'tab'];
               requiredProps.forEach(prop => {
                    expect(component.escrow[prop as keyof typeof component.escrow]).toBeDefined();
               });
          });

          it('should have escrowSelected output', () => {
               expect(component.escrowSelected).toBeDefined();
               expect(component.escrowSelected.emit).toBeDefined();
          });

          it('should emit escrowSelected when called', () => {
               spyOn(component.escrowSelected, 'emit');
               const testEscrow = { EscrowSequence: '123' };
               component.escrowSelected.emit(testEscrow);
               expect(component.escrowSelected.emit).toHaveBeenCalledWith(testEscrow);
          });

          it('should return explorerUrl from txUiService', () => {
               expect(component.explorerUrl()).toBe('https://testnet.xrpl.org/');
          });

          it('should emit escrowSelected with the escrow on click', () => {
               spyOn(component.escrowSelected, 'emit');
               component.onEscrowClick(mockEscrow);
               expect(component.escrowSelected.emit).toHaveBeenCalledWith(mockEscrow);
          });

          it('should handle null escrow on click', () => {
               spyOn(component.escrowSelected, 'emit');
               component.onEscrowClick(null);
               expect(component.escrowSelected.emit).toHaveBeenCalledWith(null);
          });

          it('should handle undefined escrow on click', () => {
               spyOn(component.escrowSelected, 'emit');
               component.onEscrowClick(undefined);
               expect(component.escrowSelected.emit).toHaveBeenCalledWith(undefined);
          });

          it('should call escrowUtilService.onEscrowSelected with the escrow', () => {
               component.selectEscrow(mockEscrow, 'list');
               expect(escrowUtilService.onEscrowSelected).toHaveBeenCalledWith(mockEscrow);
          });

          it('should handle null escrow in selectEscrow', () => {
               component.selectEscrow(null, 'list');
               expect(escrowUtilService.onEscrowSelected).toHaveBeenCalledWith(null);
          });

          it('should ignore the source parameter', () => {
               component.selectEscrow(mockEscrow, 'list');
               expect(escrowUtilService.onEscrowSelected).toHaveBeenCalledWith(mockEscrow);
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

          it('should have utilsService injected', () => {
               expect(component.utilsService).toBe(utilsService);
          });

          it('should have escrow data available for template', () => {
               expect(component.escrow.EscrowSequence).toBe('123');
               expect(component.escrow.amount).toBe('100');
               expect(component.escrow.sender).toBe('rSender123');
               expect(component.escrow.tab).toBe('finishEscrow');
          });

          it('should have explorerUrl available for template', () => {
               expect(component.explorerUrl).toBeDefined();
               expect(component.explorerUrl()).toBe('https://testnet.xrpl.org/');
          });

          it('should handle escrow with very large sequence number', () => {
               component.escrow = { ...mockEscrow, EscrowSequence: '99999999999999999999' };
               fixture.detectChanges();
               expect(component.escrow.EscrowSequence).toBe('99999999999999999999');
          });

          it('should handle escrow with zero amount', () => {
               component.escrow = { ...mockEscrow, amount: '0' };
               fixture.detectChanges();
               expect(component.escrow.amount).toBe('0');
          });

          it('should handle escrow with very large amount', () => {
               component.escrow = { ...mockEscrow, amount: '999999999999.999999' };
               fixture.detectChanges();
               expect(component.escrow.amount).toBe('999999999999.999999');
          });

          it('should handle escrow with missing sender', () => {
               component.escrow = { ...mockEscrow, sender: '' };
               fixture.detectChanges();
               expect(component.escrow.sender).toBe('');
          });

          it('should handle expired escrow', () => {
               component.escrow = { ...mockEscrow, isExpired: true };
               fixture.detectChanges();
               expect(component.escrow.isExpired).toBeTrue();
          });

          it('should handle non-expired escrow', () => {
               component.escrow = { ...mockEscrow, isExpired: false };
               fixture.detectChanges();
               expect(component.escrow.isExpired).toBeFalse();
          });

          it('should handle escrow with finishAfter timestamp', () => {
               const timestamp = 1735689600;
               component.escrow = { ...mockEscrow, finishAfter: timestamp };
               fixture.detectChanges();
               expect(component.escrow.finishAfter).toBe(timestamp);
          });

          it('should handle escrow with cancelAfter timestamp', () => {
               const timestamp = 1735603200;
               component.escrow = { ...mockEscrow, cancelAfter: timestamp };
               fixture.detectChanges();
               expect(component.escrow.cancelAfter).toBe(timestamp);
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the summary-item-content container', () => {
               expect(fixture.nativeElement.querySelector('.summary-item-content')).toBeTruthy();
          });

          it('should render the flex-1 min-w-0 content container', () => {
               expect(fixture.nativeElement.querySelector('.flex-1.min-w-0')).toBeTruthy();
          });

          it('should render the metadata container', () => {
               expect(fixture.nativeElement.querySelector('.mt-3.text-sm')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Status icon
     // ---------------------------------------------------------------------

     describe('Status icon', () => {
          it('should render heroClock icon when escrow is not expired', () => {
               component.escrow = { ...mockEscrow, isExpired: false };
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroClock"]');
               expect(icon).toBeTruthy();
          });

          it('should not render heroExclamationTriangle icon when escrow is not expired', () => {
               component.escrow = { ...mockEscrow, isExpired: false };
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]');
               expect(icon).toBeNull();
          });

          it('should render heroExclamationTriangle icon when escrow is expired', () => {
               component.escrow = { ...mockEscrow, isExpired: true };
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]');
               expect(icon).toBeTruthy();
          });

          it('should not render heroClock icon when escrow is expired', () => {
               component.escrow = { ...mockEscrow, isExpired: true };
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroClock"]');
               expect(icon).toBeNull();
          });

          it('should apply text-red-500 class to the expired icon', () => {
               component.escrow = { ...mockEscrow, isExpired: true };
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]');
               expect(icon.classList.contains('text-red-500')).toBeTrue();
          });

          it('should apply text-gray-400 class to the non-expired icon', () => {
               component.escrow = { ...mockEscrow, isExpired: false };
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroClock"]');
               expect(icon.classList.contains('text-gray-400')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Amount + Expired badge
     // ---------------------------------------------------------------------

     describe('Amount and expired badge', () => {
          it('should render the amount inside the tooltip link', () => {
               const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
               expect(link.nativeElement.textContent).toContain('100');
          });

          it('should pass explorer href to the tooltip link', () => {
               const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
               expect(link.componentInstance.href).toBe(
                    'https://testnet.xrpl.org/ledger/' + mockEscrow.EscrowSequence
               );
          });

          it('should pass tooltipText to the tooltip link', () => {
               const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
               expect(link.componentInstance.tooltipText).toBe('View Escrow on XRPL Explorer');
          });

          it('should not apply text-red-500 to the amount when not expired', () => {
               component.escrow = { ...mockEscrow, isExpired: false };
               fixture.detectChanges();
               const strong: HTMLElement = fixture.nativeElement.querySelector('strong');
               expect(strong.classList.contains('text-red-500')).toBeFalse();
          });

          it('should apply text-red-500 to the amount when expired', () => {
               component.escrow = { ...mockEscrow, isExpired: true };
               fixture.detectChanges();
               const strong: HTMLElement = fixture.nativeElement.querySelector('strong');
               expect(strong.classList.contains('text-red-500')).toBeTrue();
          });

          it('should not render the Expired badge when not expired', () => {
               component.escrow = { ...mockEscrow, isExpired: false };
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Expired');
          });

          it('should render the Expired badge when expired', () => {
               component.escrow = { ...mockEscrow, isExpired: true };
               fixture.detectChanges();
               const badge: HTMLElement = fixture.nativeElement.querySelector('.bg-red-100');
               expect(badge).toBeTruthy();
               expect(badge.textContent.trim()).toBe('Expired');
          });

          it('should apply red styling classes to the Expired badge', () => {
               component.escrow = { ...mockEscrow, isExpired: true };
               fixture.detectChanges();
               const badge: HTMLElement = fixture.nativeElement.querySelector('.bg-red-100');
               expect(badge.classList.contains('text-red-700')).toBeTrue();
               expect(badge.classList.contains('rounded-full')).toBeTrue();
          });

          it('should react to explorerUrl signal changes', () => {
               txUiService.explorerUrl.set('https://mainnet.xrpl.org/');
               fixture.detectChanges();
               const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
               expect(link.componentInstance.href).toBe(
                    'https://mainnet.xrpl.org/ledger/' + mockEscrow.EscrowSequence
               );
          });
     });

     // ---------------------------------------------------------------------
     // Metadata — Sequence
     // ---------------------------------------------------------------------

     describe('Sequence', () => {
          it('should render the Sequence key-value', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const seq = keyValues.find((kv) => kv.componentInstance.label === 'Sequence');
               expect(seq).toBeTruthy();
          });

          it('should render the EscrowSequence value', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const seq = keyValues.find((kv) => kv.componentInstance.label === 'Sequence');
               expect(seq!.nativeElement.textContent).toContain('123');
          });
     });

     // ---------------------------------------------------------------------
     // Metadata — MPT ID
     // ---------------------------------------------------------------------

     describe('MPT ID', () => {
          it('should not render the MPT ID key-value when mptIssuanceId is missing', () => {
               component.escrow = { ...mockEscrow, mptIssuanceId: undefined };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const mpt = keyValues.find((kv) => kv.componentInstance.label === 'MPT ID');
               expect(mpt).toBeUndefined();
          });

          it('should render the MPT ID key-value when mptIssuanceId is present', () => {
               component.escrow = { ...mockEscrow, mptIssuanceId: 'MPT123' };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const mpt = keyValues.find((kv) => kv.componentInstance.label === 'MPT ID');
               expect(mpt).toBeTruthy();
               expect(mpt!.nativeElement.textContent).toContain('MPT123');
          });
     });

     // ---------------------------------------------------------------------
     // Metadata — Escrow Creator
     // ---------------------------------------------------------------------

     describe('Escrow Creator', () => {
          it('should render the Escrow Creator key-value', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const creator = keyValues.find((kv) => kv.componentInstance.label === 'Escrow Creator');
               expect(creator).toBeTruthy();
          });

          it('should render getDisplayAddress(escrow.sender)', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const creator = keyValues.find((kv) => kv.componentInstance.label === 'Escrow Creator');
               expect(creator!.nativeElement.textContent).toContain(
                    component.getDisplayAddress(mockEscrow.sender)
               );
          });

          it('should update Escrow Creator when sender changes', () => {
               component.escrow = { ...mockEscrow, sender: 'rNewSender' };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const creator = keyValues.find((kv) => kv.componentInstance.label === 'Escrow Creator');
               expect(creator!.nativeElement.textContent).toContain(
                    component.getDisplayAddress('rNewSender')
               );
          });
     });

     // ---------------------------------------------------------------------
     // Metadata — Issuer
     // ---------------------------------------------------------------------

     describe('Issuer', () => {
          it('should not render the Issuer key-value when issuer is missing', () => {
               component.escrow = { ...mockEscrow, issuer: undefined };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const issuer = keyValues.find((kv) => kv.componentInstance.label === 'Issuer');
               expect(issuer).toBeUndefined();
          });

          it('should render the Issuer key-value when issuer is present', () => {
               component.escrow = { ...mockEscrow, issuer: 'rIssuer123' };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const issuer = keyValues.find((kv) => kv.componentInstance.label === 'Issuer');
               expect(issuer).toBeTruthy();
          });

          it('should render getDisplayAddress(escrow.issuer)', () => {
               component.escrow = { ...mockEscrow, issuer: 'rIssuer123' };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const issuer = keyValues.find((kv) => kv.componentInstance.label === 'Issuer');
               expect(issuer!.nativeElement.textContent).toContain(
                    component.getDisplayAddress('rIssuer123')
               );
          });
     });

     // ---------------------------------------------------------------------
     // Metadata — Finish time
     // ---------------------------------------------------------------------

     describe('Finish time', () => {
          it('should render the "Finishes at or after" key-value when not expired', () => {
               component.escrow = { ...mockEscrow, isExpired: false };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const finish = keyValues.find((kv) => kv.componentInstance.label === 'Finishes at or after');
               expect(finish).toBeTruthy();
          });

          it('should render the "Finished at" key-value when expired', () => {
               component.escrow = { ...mockEscrow, isExpired: true };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const finish = keyValues.find((kv) => kv.componentInstance.label === 'Finished at');
               expect(finish).toBeTruthy();
          });

          it('should call utilsService.convertXRPLTime with finishAfter', () => {
               component.escrow = { ...mockEscrow, finishAfter: 1735689600 };
               fixture.detectChanges();
               expect(utilsService.convertXRPLTime).toHaveBeenCalledWith(1735689600);
          });

          it('should display N/A when finishAfter is missing', () => {
               component.escrow = { ...mockEscrow, finishAfter: undefined };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const finish = keyValues.find((kv) =>
                    kv.componentInstance.label === 'Finishes at or after' ||
                    kv.componentInstance.label === 'Finished at'
               );
               expect(finish!.nativeElement.textContent).toContain('N/A');
          });

          it('should apply text-green-600 when finishAfter is not expired', () => {
               component.escrow = { ...mockEscrow, finishAfter: 1735689600 };
               xrplDateService.isExpired.and.returnValue(false);
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const finish = keyValues.find((kv) =>
                    kv.componentInstance.label === 'Finishes at or after' ||
                    kv.componentInstance.label === 'Finished at'
               );
               const span: HTMLElement = finish!.nativeElement.querySelector('span');
               expect(span.classList.contains('text-green-600')).toBeTrue();
               expect(span.classList.contains('text-red-600')).toBeFalse();
          });

          it('should apply text-red-600 when finishAfter is expired', () => {
               component.escrow = { ...mockEscrow, finishAfter: 1735689600 };
               xrplDateService.isExpired.and.returnValue(true);
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const finish = keyValues.find((kv) =>
                    kv.componentInstance.label === 'Finishes at or after' ||
                    kv.componentInstance.label === 'Finished at'
               );
               const span: HTMLElement = finish!.nativeElement.querySelector('span');
               expect(span.classList.contains('text-red-600')).toBeTrue();
               expect(span.classList.contains('text-green-600')).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Metadata — Cancel time
     // ---------------------------------------------------------------------

     describe('Cancel time', () => {
          it('should render the "Cancellable after" key-value', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const cancel = keyValues.find((kv) => kv.componentInstance.label === 'Cancellable after');
               expect(cancel).toBeTruthy();
          });

          it('should call utilsService.convertXRPLTime with cancelAfter', () => {
               component.escrow = { ...mockEscrow, cancelAfter: 1735603200 };
               fixture.detectChanges();
               expect(utilsService.convertXRPLTime).toHaveBeenCalledWith(1735603200);
          });

          it('should display N/A when cancelAfter is missing', () => {
               component.escrow = { ...mockEscrow, cancelAfter: undefined };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const cancel = keyValues.find((kv) => kv.componentInstance.label === 'Cancellable after');
               expect(cancel!.nativeElement.textContent).toContain('N/A');
          });

          it('should apply text-green-600 when cancelAfter is not expired', () => {
               component.escrow = { ...mockEscrow, cancelAfter: 1735603200 };
               xrplDateService.isExpired.and.returnValue(false);
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const cancel = keyValues.find((kv) => kv.componentInstance.label === 'Cancellable after');
               const span: HTMLElement = cancel!.nativeElement.querySelector('span');
               expect(span.classList.contains('text-green-600')).toBeTrue();
               expect(span.classList.contains('text-red-600')).toBeFalse();
          });

          it('should apply text-red-600 when cancelAfter is expired', () => {
               component.escrow = { ...mockEscrow, cancelAfter: 1735603200 };
               xrplDateService.isExpired.and.returnValue(true);
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const cancel = keyValues.find((kv) => kv.componentInstance.label === 'Cancellable after');
               const span: HTMLElement = cancel!.nativeElement.querySelector('span');
               expect(span.classList.contains('text-red-600')).toBeTrue();
               expect(span.classList.contains('text-green-600')).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // getDisplayAddress
     // ---------------------------------------------------------------------

     describe('getDisplayAddress', () => {
          it('should shorten long addresses', () => {
               const result = component.getDisplayAddress('rVeryLongAddress1234567890ABCDEF');
               expect(result.length).toBeLessThan('rVeryLongAddress1234567890ABCDEF'.length);
               expect(result).toContain('...');
          });

          it('should handle short addresses gracefully', () => {
               const result = component.getDisplayAddress('rShort');
               expect(result).toBeTruthy();
          });

          it('should handle empty string', () => {
               expect(() => component.getDisplayAddress('')).not.toThrow();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should update when escrow changes from non-expired to expired', () => {
               component.escrow = { ...mockEscrow, isExpired: false };
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroClock"]')).toBeTruthy();

               component.escrow = { ...mockEscrow, isExpired: true };
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });

          it('should update the amount when escrow.amount changes', () => {
               component.escrow = { ...mockEscrow, amount: '50' };
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('50');
          });

          it('should update Escrow Creator when sender changes', () => {
               component.escrow = { ...mockEscrow, sender: 'rNewSender' };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const creator = keyValues.find((kv) => kv.componentInstance.label === 'Escrow Creator');
               expect(creator!.nativeElement.textContent).toContain(
                    component.getDisplayAddress('rNewSender')
               );
          });

          it('should update Sequence when EscrowSequence changes', () => {
               component.escrow = { ...mockEscrow, EscrowSequence: '999' };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const seq = keyValues.find((kv) => kv.componentInstance.label === 'Sequence');
               expect(seq!.nativeElement.textContent).toContain('999');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle escrow with all optional fields present', () => {
               component.escrow = {
                    ...mockEscrow,
                    mptIssuanceId: 'MPT123',
                    issuer: 'rIssuer',
                    isExpired: true,
               };
               expect(() => fixture.detectChanges()).not.toThrow();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               expect(keyValues.length).toBeGreaterThanOrEqual(6);
          });

          it('should handle escrow with no optional fields', () => {
               component.escrow = { ...mockEscrow, mptIssuanceId: undefined, issuer: undefined };
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle finishAfter being 0', () => {
               component.escrow = { ...mockEscrow, finishAfter: 0 };
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle cancelAfter being 0', () => {
               component.escrow = { ...mockEscrow, cancelAfter: 0 };
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long sender address', () => {
               component.escrow = { ...mockEscrow, sender: 'r' + 'a'.repeat(100) };
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long issuer address', () => {
               component.escrow = { ...mockEscrow, issuer: 'r' + 'b'.repeat(100) };
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long EscrowSequence', () => {
               component.escrow = { ...mockEscrow, EscrowSequence: '9'.repeat(50) };
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle empty sender', () => {
               component.escrow = { ...mockEscrow, sender: '' };
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
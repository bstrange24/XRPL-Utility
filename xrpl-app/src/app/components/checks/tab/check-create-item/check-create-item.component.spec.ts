import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { CheckCreateItemComponent } from './check-create-item.component';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { CreateCheckItem } from '../../constants/checks.types';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroExclamationTriangle, heroClock } from '@ng-icons/heroicons/outline';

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

describe('CheckCreateItemComponent', () => {
     let component: CheckCreateItemComponent;
     let fixture: ComponentFixture<CheckCreateItemComponent>;
     let txUiService: { explorerUrl: any };
     let utilsService: { convertXRPLTime: jasmine.Spy };
     let copyUtilService: { copy: jasmine.Spy };

     const mockCheck: CreateCheckItem = {
          tab: 'createCheck',
          id: 'CREATEID001',
          index: 'CREATEID001',
          amount: '20 XRP',
          destination: 'rDEST789',
          isExpired: false,
     };

     beforeEach(async () => {
          txUiService = { explorerUrl: signal('https://testnet.xrpl.org/') };
          utilsService = {
               convertXRPLTime: jasmine.createSpy('convertXRPLTime').and.returnValue('Jan 1, 2025 00:00 UTC'),
          };
          copyUtilService = { copy: jasmine.createSpy('copy') };

          await TestBed.configureTestingModule({
               imports: [CheckCreateItemComponent, NgIcon],
               providers: [{ provide: TransactionUiService, useValue: txUiService }, { provide: UtilsService, useValue: utilsService }, { provide: CopyUtilService, useValue: copyUtilService }, { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }, provideIcons({ heroExclamationTriangle, heroClock })],
          })
               .overrideComponent(CheckCreateItemComponent, {
                    set: {
                         imports: [StubTooltipLinkComponent, StubSummaryKeyValueComponent, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(CheckCreateItemComponent);
          component = fixture.componentInstance;
          component.check = mockCheck;
          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should have the check input set', () => {
               expect(component.check).toEqual(mockCheck);
          });

          it('should reflect destination', () => {
               expect(component.check.destination).toBe('rDEST789');
          });

          it('should reflect isExpired false', () => {
               expect(component.check.isExpired).toBeFalse();
          });

          it('should detect expired check', () => {
               component.check = { ...mockCheck, isExpired: true };
               expect(component.check.isExpired).toBeTrue();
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
          it('should render heroClock icon when check is not expired', () => {
               component.check = { ...mockCheck, isExpired: false };
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroClock"]');
               expect(icon).toBeTruthy();
          });

          it('should not render heroExclamationTriangle icon when check is not expired', () => {
               component.check = { ...mockCheck, isExpired: false };
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]');
               expect(icon).toBeNull();
          });

          it('should render heroExclamationTriangle icon when check is expired', () => {
               component.check = { ...mockCheck, isExpired: true };
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]');
               expect(icon).toBeTruthy();
          });

          it('should not render heroClock icon when check is expired', () => {
               component.check = { ...mockCheck, isExpired: true };
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroClock"]');
               expect(icon).toBeNull();
          });

          it('should apply text-red-500 class to the expired icon', () => {
               component.check = { ...mockCheck, isExpired: true };
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]');
               expect(icon.classList.contains('text-red-500')).toBeTrue();
          });

          it('should apply text-gray-400 class to the non-expired icon', () => {
               component.check = { ...mockCheck, isExpired: false };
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
               expect(link.nativeElement.textContent).toContain('20 XRP');
          });

          it('should pass explorer href to the tooltip link', () => {
               const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
               expect(link.componentInstance.href).toBe('https://testnet.xrpl.org/entry/' + mockCheck.index);
          });

          it('should pass tooltipText to the tooltip link', () => {
               const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
               expect(link.componentInstance.tooltipText).toBe('View Check on XRPL Explorer');
          });

          it('should not apply text-red-500 to the amount when not expired', () => {
               component.check = { ...mockCheck, isExpired: false };
               fixture.detectChanges();
               const strong: HTMLElement = fixture.nativeElement.querySelector('strong');
               expect(strong.classList.contains('text-red-500')).toBeFalse();
          });

          it('should apply text-red-500 to the amount when expired', () => {
               component.check = { ...mockCheck, isExpired: true };
               fixture.detectChanges();
               const strong: HTMLElement = fixture.nativeElement.querySelector('strong');
               expect(strong.classList.contains('text-red-500')).toBeTrue();
          });

          it('should not render the Expired badge when not expired', () => {
               component.check = { ...mockCheck, isExpired: false };
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Expired');
          });

          it('should render the Expired badge when expired', () => {
               component.check = { ...mockCheck, isExpired: true };
               fixture.detectChanges();
               const badge: HTMLElement = fixture.nativeElement.querySelector('.bg-red-100');
               expect(badge).toBeTruthy();
               expect(badge.textContent.trim()).toBe('Expired');
          });

          it('should apply red styling classes to the Expired badge', () => {
               component.check = { ...mockCheck, isExpired: true };
               fixture.detectChanges();
               const badge: HTMLElement = fixture.nativeElement.querySelector('.bg-red-100');
               expect(badge.classList.contains('text-red-700')).toBeTrue();
               expect(badge.classList.contains('rounded-full')).toBeTrue();
          });

          it('should react to explorerUrl signal changes', () => {
               txUiService.explorerUrl.set('https://mainnet.xrpl.org/');
               fixture.detectChanges();
               const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
               expect(link.componentInstance.href).toBe('https://mainnet.xrpl.org/entry/' + mockCheck.index);
          });
     });

     // ---------------------------------------------------------------------
     // Metadata — Check ID
     // ---------------------------------------------------------------------

     describe('Check ID', () => {
          it('should render the Check ID key-value', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const checkId = keyValues.find(kv => kv.componentInstance.label === 'Check ID');
               expect(checkId).toBeTruthy();
          });

          it('should render the truncated check index', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const checkId = keyValues.find(kv => kv.componentInstance.label === 'Check ID');
               expect(checkId!.nativeElement.textContent).toContain('CREATEID001');
          });

          it('should truncate long check index with ellipsis', () => {
               const longIndex = 'A'.repeat(50);
               component.check = { ...mockCheck, index: longIndex };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const checkId = keyValues.find(kv => kv.componentInstance.label === 'Check ID');
               expect(checkId!.nativeElement.textContent).toContain('...');
               expect(checkId!.nativeElement.textContent).toContain('A'.repeat(15));
          });

          it('should show both the first 15 and last 15 characters', () => {
               const longIndex = 'A'.repeat(20) + 'B'.repeat(20);
               component.check = { ...mockCheck, index: longIndex };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const checkId = keyValues.find(kv => kv.componentInstance.label === 'Check ID');
               expect(checkId!.nativeElement.textContent).toContain('A'.repeat(15));
               expect(checkId!.nativeElement.textContent).toContain('B'.repeat(15));
          });
     });

     // ---------------------------------------------------------------------
     // Metadata — Recipient
     // ---------------------------------------------------------------------

     describe('Recipient', () => {
          it('should render the Recipient key-value', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const recipient = keyValues.find(kv => kv.componentInstance.label === 'Recipient');
               expect(recipient).toBeTruthy();
          });

          it('should render getDisplayAddress(check.destination)', () => {
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const recipient = keyValues.find(kv => kv.componentInstance.label === 'Recipient');
               expect(recipient!.nativeElement.textContent).toContain(component.getDisplayAddress(mockCheck.destination));
          });

          it('should update Recipient when destination changes', () => {
               component.check = { ...mockCheck, destination: 'rNewDest' };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const recipient = keyValues.find(kv => kv.componentInstance.label === 'Recipient');
               expect(recipient!.nativeElement.textContent).toContain(component.getDisplayAddress('rNewDest'));
          });
     });

     // ---------------------------------------------------------------------
     // Metadata — Issuer
     // ---------------------------------------------------------------------

     describe('Issuer', () => {
          it('should not render the Issuer key-value when issuer is missing', () => {
               component.check = { ...mockCheck, issuer: undefined };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const issuer = keyValues.find(kv => kv.componentInstance.label === 'Issuer');
               expect(issuer).toBeUndefined();
          });

          it('should render the Issuer key-value when issuer is present', () => {
               component.check = { ...mockCheck, issuer: 'rIssuer123' };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const issuer = keyValues.find(kv => kv.componentInstance.label === 'Issuer');
               expect(issuer).toBeTruthy();
          });

          it('should render getDisplayAddress(check.issuer)', () => {
               component.check = { ...mockCheck, issuer: 'rIssuer123' };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const issuer = keyValues.find(kv => kv.componentInstance.label === 'Issuer');
               expect(issuer!.nativeElement.textContent).toContain(component.getDisplayAddress('rIssuer123'));
          });
     });

     // ---------------------------------------------------------------------
     // Metadata — Destination Tag
     // ---------------------------------------------------------------------

     describe('Destination Tag', () => {
          it('should not render the Dest Tag key-value when destinationTag is missing', () => {
               component.check = { ...mockCheck, destinationTag: undefined };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const destTag = keyValues.find(kv => kv.componentInstance.label === 'Dest Tag');
               expect(destTag).toBeUndefined();
          });

          it('should render the Dest Tag key-value when destinationTag is present', () => {
               component.check = { ...mockCheck, destinationTag: 12345 };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const destTag = keyValues.find(kv => kv.componentInstance.label === 'Dest Tag');
               expect(destTag).toBeTruthy();
               expect(destTag!.nativeElement.textContent).toContain('12345');
          });

          it('should not render the Dest Tag key-value when destinationTag is 0', () => {
               component.check = { ...mockCheck, destinationTag: 0 };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const destTag = keyValues.find(kv => kv.componentInstance.label === 'Dest Tag');
               expect(destTag).toBeUndefined();
          });
     });

     // ---------------------------------------------------------------------
     // Metadata — Expiration
     // ---------------------------------------------------------------------

     describe('Expiration', () => {
          it('should not render the Expires/Expired key-value when expiration is missing', () => {
               component.check = { ...mockCheck, expiration: undefined };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const exp = keyValues.find(kv => kv.componentInstance.label === 'Expires' || kv.componentInstance.label === 'Expired');
               expect(exp).toBeUndefined();
          });

          it('should render the Expires key-value when not expired', () => {
               component.check = { ...mockCheck, expiration: 123456, isExpired: false };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const exp = keyValues.find(kv => kv.componentInstance.label === 'Expires');
               expect(exp).toBeTruthy();
          });

          it('should render the Expired key-value when expired', () => {
               component.check = { ...mockCheck, expiration: 123456, isExpired: true };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const exp = keyValues.find(kv => kv.componentInstance.label === 'Expired');
               expect(exp).toBeTruthy();
          });

          it('should call utilsService.convertXRPLTime with the expiration', () => {
               component.check = { ...mockCheck, expiration: 123456 };
               fixture.detectChanges();
               expect(utilsService.convertXRPLTime).toHaveBeenCalledWith(123456);
          });

          it('should display the converted time', () => {
               component.check = { ...mockCheck, expiration: 123456 };
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Jan 1, 2025 00:00 UTC');
          });

          it('should apply text-green-600 class when not expired', () => {
               component.check = { ...mockCheck, expiration: 123456, isExpired: false };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const exp = keyValues.find(kv => kv.componentInstance.label === 'Expires');
               const span: HTMLElement = exp!.nativeElement.querySelector('span');
               expect(span.classList.contains('text-green-600')).toBeTrue();
               expect(span.classList.contains('text-red-600')).toBeFalse();
          });

          it('should apply text-red-600 class when expired', () => {
               component.check = { ...mockCheck, expiration: 123456, isExpired: true };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const exp = keyValues.find(kv => kv.componentInstance.label === 'Expired');
               const span: HTMLElement = exp!.nativeElement.querySelector('span');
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
          it('should update when check input changes from non-expired to expired', () => {
               component.check = { ...mockCheck, isExpired: false };
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroClock"]')).toBeTruthy();

               component.check = { ...mockCheck, isExpired: true };
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });

          it('should update the amount when check.amount changes', () => {
               component.check = { ...mockCheck, amount: '50 XRP' };
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('50 XRP');
          });

          it('should update Recipient when destination changes', () => {
               component.check = { ...mockCheck, destination: 'rNewDest' };
               fixture.detectChanges();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               const recipient = keyValues.find(kv => kv.componentInstance.label === 'Recipient');
               expect(recipient!.nativeElement.textContent).toContain(component.getDisplayAddress('rNewDest'));
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle check with all optional fields present', () => {
               component.check = {
                    ...mockCheck,
                    issuer: 'rIssuer',
                    destinationTag: 12345,
                    expiration: 123456,
                    isExpired: true,
               };
               expect(() => fixture.detectChanges()).not.toThrow();
               const keyValues = fixture.debugElement.queryAll(By.directive(StubSummaryKeyValueComponent));
               expect(keyValues.length).toBeGreaterThanOrEqual(5);
          });

          it('should handle check with no optional fields', () => {
               component.check = { ...mockCheck };
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long index', () => {
               component.check = { ...mockCheck, index: 'A'.repeat(200) };
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle empty amount', () => {
               component.check = { ...mockCheck, amount: '' };
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle empty destination', () => {
               component.check = { ...mockCheck, destination: '' };
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

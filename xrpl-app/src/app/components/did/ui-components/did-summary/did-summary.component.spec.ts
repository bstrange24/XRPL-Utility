import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { DidSummaryComponent } from './did-summary.component';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroIdentification } from '@ng-icons/heroicons/outline';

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
     @Input() links: any;
     @Input() buttonLabel: any;
     @Input() emptyStateMessage: any;
     @Input() emptyStateSubMessage: any;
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

/* ==================== MOCK SERVICES ==================== */

class MockCopyUtil {
     copyAndToast = jasmine.createSpy('copyAndToast');
}

class MockTxUi {
     explorerUrl = signal('https://testnet.xrpl.org/');
}

class MockUtils {}

/* ==================== TEST SUITE ==================== */

describe('DidSummaryComponent', () => {
     let fixture: ComponentFixture<DidSummaryComponent>;
     let component: DidSummaryComponent;
     let copyUtil: MockCopyUtil;

     const mockDid = {
          index: 'ABCDEF1234567890ABCDEF1234567890',
          URI: '{"uri":"https://example.com"}',
          Data: '{"data":"value"}',
          DIDDocument: '{"id":"did:xrpl:123"}',
     };

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [DidSummaryComponent, NgIcon],
               providers: [{ provide: CopyUtilService, useClass: MockCopyUtil }, { provide: TransactionUiService, useClass: MockTxUi }, { provide: UtilsService, useClass: MockUtils }, { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }, provideIcons({ heroIdentification })],
          })
               .overrideComponent(DidSummaryComponent, {
                    set: {
                         imports: [StubSummaryContainerComponent, StubTooltipLinkComponent, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(DidSummaryComponent);
          component = fixture.componentInstance;
          copyUtil = TestBed.inject(CopyUtilService) as any;

          fixture.componentRef.setInput('infoPanelExpanded', true);
          fixture.componentRef.setInput('info', null);
          fixture.detectChanges();
     });

     afterEach(() => {
          copyUtil.copyAndToast.calls.reset();
     });

     function setInfo(data: any) {
          fixture.componentRef.setInput('info', data);
          fixture.detectChanges();
     }

     // ---------------------------------------------------------------------
     // Existing behavior (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should show empty state when no DID', () => {
               setInfo({
                    walletName: 'MyTestWallet',
                    mode: 'setDid',
                    didCount: 0,
                    existingDid: [],
               });
               const text = fixture.nativeElement.textContent;
               expect(text).toContain('No DID Found');
               expect(text).toContain("This wallet doesn't have a Decentralized Identifier yet.");
          });

          it('should show "has a DID" message for setDid mode', () => {
               setInfo({
                    walletName: 'MyTestWallet',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ index: 'DID123', URI: 'N/A', Data: 'N/A', DIDDocument: 'N/A' }],
               });
               const text = fixture.nativeElement.textContent;
               expect(text).toContain('Decentralized Identifier (DID)');
               expect(text).toContain('DID123');
          });

          it('should show DID details when expanded and has DID', () => {
               setInfo({
                    walletName: 'MyTestWallet',
                    mode: 'deleteDid',
                    didCount: 1,
                    existingDid: [mockDid],
               });
               const text = fixture.nativeElement.textContent;
               expect(text).toContain('DID Index');
               expect(text).toContain('URI');
               expect(text).toContain('Data');
               expect(text).toContain('DID Document');
          });

          it('should call copyAndToast on button clicks', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [mockDid],
               });
               const buttons = fixture.debugElement.queryAll(By.css('button.btn-ghost-small'));
               expect(buttons.length).toBeGreaterThan(0);

               buttons[0].nativeElement.click();
               expect(copyUtil.copyAndToast).toHaveBeenCalledWith(mockDid.index, 'DID index');
          });

          it('should handle prettyJson formatting', () => {
               const result = component.prettyJson('{"a":1,"b":2}');
               expect(result).toContain('"a": 1');
               expect(result).toContain('"b": 2');
          });

          it('should return N/A for invalid or missing JSON', () => {
               expect(component.prettyJson(undefined)).toBe('N/A');
               expect(component.prettyJson('N/A')).toBe('N/A');
               expect(component.prettyJson('not json')).toBe('not json');
          });

          it('should react to info changes', () => {
               setInfo({ walletName: 'Wallet A', mode: 'setDid', didCount: 0, existingDid: [] });
               expect(fixture.nativeElement.textContent).toContain('No DID Found');

               setInfo({ walletName: 'Wallet B', mode: 'deleteDid', didCount: 1, existingDid: [{ index: 'X' }] });
               expect(fixture.nativeElement.textContent).toContain('DID');
          });
     });

     // ---------------------------------------------------------------------
     // No-info state
     // ---------------------------------------------------------------------

     describe('No-info state', () => {
          it('should not render app-summary-container when info is null', () => {
               fixture.componentRef.setInput('info', null);
               fixture.detectChanges();
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeNull();
          });

          it('should not render app-summary-container when info is undefined', () => {
               fixture.componentRef.setInput('info', undefined);
               fixture.detectChanges();
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeNull();
          });

          it('should render nothing when info is null', () => {
               fixture.componentRef.setInput('info', null);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent.trim()).toBe('');
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          beforeEach(() => {
               setInfo({
                    walletName: 'Test Wallet',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [mockDid],
               });
          });

          it('should render app-summary-container when info exists', () => {
               expect(fixture.debugElement.query(By.directive(StubSummaryContainerComponent))).toBeTruthy();
          });

          it('should render the items-list container', () => {
               expect(fixture.nativeElement.querySelector('[items-list]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Summary container input bindings
     // ---------------------------------------------------------------------

     describe('Summary container input bindings', () => {
          beforeEach(() => {
               setInfo({
                    walletName: 'Test Wallet',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [mockDid],
               });
          });

          it('should pass walletName from data.walletName', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.walletName).toBe('Test Wallet');
          });

          it('should pass summaryText from getSummaryText()', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.summaryText).toBe(component.getSummaryText());
          });

          it('should pass itemCount from data.didCount', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.itemCount).toBe(1);
          });

          it('should pass links as null', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.links).toBeNull();
          });

          it('should pass buttonLabel "DID"', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.buttonLabel).toBe('DID');
          });

          it('should pass emptyStateMessage when didCount is 0', () => {
               setInfo({ walletName: 'Test', mode: 'setDid', didCount: 0, existingDid: [] });
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.emptyStateMessage).toBe('This wallet has no DID yet.');
          });

          it('should pass empty string emptyStateMessage when didCount > 0', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.emptyStateMessage).toBe('');
          });

          it('should pass emptyStateSubMessage when didCount is 0', () => {
               setInfo({ walletName: 'Test', mode: 'setDid', didCount: 0, existingDid: [] });
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.emptyStateSubMessage).toBe('Use the Set DID tab to create one.');
          });

          it('should pass empty string emptyStateSubMessage when didCount > 0', () => {
               const container = fixture.debugElement.query(By.directive(StubSummaryContainerComponent));
               expect(container.componentInstance.emptyStateSubMessage).toBe('');
          });
     });

     // ---------------------------------------------------------------------
     // Loading state
     // ---------------------------------------------------------------------

     describe('Loading state', () => {
          it('should render the loading indicator when loading is true', () => {
               setInfo({ walletName: 'Test', mode: 'setDid', didCount: 1, existingDid: [mockDid] });
               fixture.componentRef.setInput('loading', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Loading DID...');
          });

          it('should not render the DID content while loading', () => {
               setInfo({ walletName: 'Test', mode: 'setDid', didCount: 1, existingDid: [mockDid] });
               fixture.componentRef.setInput('loading', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Decentralized Identifier (DID)');
          });

          it('should not render the empty state while loading', () => {
               setInfo({ walletName: 'Test', mode: 'setDid', didCount: 0, existingDid: [] });
               fixture.componentRef.setInput('loading', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('No DID Found');
          });

          it('should show content once loading becomes false', () => {
               setInfo({ walletName: 'Test', mode: 'setDid', didCount: 1, existingDid: [mockDid] });
               fixture.componentRef.setInput('loading', true);
               fixture.detectChanges();
               fixture.componentRef.setInput('loading', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Decentralized Identifier (DID)');
          });
     });

     // ---------------------------------------------------------------------
     // DID content rendering
     // ---------------------------------------------------------------------

     describe('DID content rendering', () => {
          beforeEach(() => {
               setInfo({
                    walletName: 'Test Wallet',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [mockDid],
               });
          });

          it('should render the heroIdentification icon in the header', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroIdentification"]')).toBeTruthy();
          });

          it('should render the "Decentralized Identifier (DID)" heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Decentralized Identifier (DID)');
          });

          it('should render the DID Index label', () => {
               expect(fixture.nativeElement.textContent).toContain('DID Index');
          });

          it('should render the Copy Index button', () => {
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) => b.textContent?.includes('Copy Index'));
               expect(buttons.length).toBe(1);
          });

          it('should truncate the DID index with first 16 and last 16 chars', () => {
               expect(fixture.nativeElement.textContent).toContain('ABCDEF1234567890');
               expect(fixture.nativeElement.textContent).toContain('1234567890ABCDEF');
          });

          it('should render the tooltip link with explorer href', () => {
               const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
               expect(link.componentInstance.href).toBe('https://testnet.xrpl.org/entry/' + mockDid.index);
          });

          it('should pass tooltipText to the tooltip link', () => {
               const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
               expect(link.componentInstance.tooltipText).toBe('View on XRPL Explorer');
          });
     });

     // ---------------------------------------------------------------------
     // URI section
     // ---------------------------------------------------------------------

     describe('URI section', () => {
          it('should render the URI section when URI is present and not N/A', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, URI: '{"uri":"https://example.com"}' }],
               });
               expect(fixture.nativeElement.textContent).toContain('DID URI');
          });

          it('should not render the URI section when URI is N/A', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, URI: 'N/A' }],
               });
               expect(fixture.nativeElement.textContent).not.toContain('DID URI');
          });

          it('should not render the URI section when URI is missing', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, URI: undefined }],
               });
               expect(fixture.nativeElement.textContent).not.toContain('DID URI');
          });

          it('should render the Copy URI button when URI is present', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, URI: '{"uri":"https://example.com"}' }],
               });
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) => b.textContent?.includes('Copy URI'));
               expect(buttons.length).toBe(1);
          });

          it('should call copyField with "URI" when Copy URI is clicked', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, URI: '{"uri":"https://example.com"}' }],
               });
               spyOn(component, 'copyField');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('Copy URI')) as HTMLButtonElement;
               btn.click();
               expect(component.copyField).toHaveBeenCalledWith('URI');
          });

          it('should render the pretty-printed URI in a pre element', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, URI: '{"uri":"https://example.com"}' }],
               });
               const pre = fixture.nativeElement.querySelector('pre.input-mono');
               expect(pre).toBeTruthy();
               expect(pre.textContent).toContain('"uri": "https://example.com"');
          });
     });

     // ---------------------------------------------------------------------
     // Data section
     // ---------------------------------------------------------------------

     describe('Data section', () => {
          it('should render the Data section when Data is present and not N/A', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, Data: '{"data":"value"}' }],
               });
               expect(fixture.nativeElement.textContent).toContain('DID Data');
          });

          it('should not render the Data section when Data is N/A', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, Data: 'N/A' }],
               });
               expect(fixture.nativeElement.textContent).not.toContain('DID Data');
          });

          it('should not render the Data section when Data is missing', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, Data: undefined }],
               });
               expect(fixture.nativeElement.textContent).not.toContain('DID Data');
          });

          it('should render the Copy Data button when Data is present', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, Data: '{"data":"value"}' }],
               });
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) => b.textContent?.includes('Copy Data'));
               expect(buttons.length).toBe(1);
          });

          it('should call copyField with "Data" when Copy Data is clicked', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, Data: '{"data":"value"}' }],
               });
               spyOn(component, 'copyField');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('Copy Data')) as HTMLButtonElement;
               btn.click();
               expect(component.copyField).toHaveBeenCalledWith('Data');
          });

          it('should render the pretty-printed Data in a pre element', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, Data: '{"data":"value"}' }],
               });
               const pres = fixture.nativeElement.querySelectorAll('pre.input-mono');
               expect(pres.length).toBeGreaterThanOrEqual(1);
          });
     });

     // ---------------------------------------------------------------------
     // DID Document section
     // ---------------------------------------------------------------------

     describe('DID Document section', () => {
          it('should render the DID Document section when DIDDocument is present and not N/A', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, DIDDocument: '{"id":"did:xrpl:123"}' }],
               });
               expect(fixture.nativeElement.textContent).toContain('DID Document');
          });

          it('should not render the DID Document section when DIDDocument is N/A', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, DIDDocument: 'N/A' }],
               });
               const labels = Array.from(fixture.nativeElement.querySelectorAll('label.label-primary'));
               const docLabel = labels.find((l: any) => l.textContent.includes('DID Document'));
               expect(docLabel).toBeUndefined();
          });

          it('should not render the DID Document section when DIDDocument is missing', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, DIDDocument: undefined }],
               });
               const labels = Array.from(fixture.nativeElement.querySelectorAll('label.label-primary'));
               const docLabel = labels.find((l: any) => l.textContent.includes('DID Document'));
               expect(docLabel).toBeUndefined();
          });

          it('should render the Copy Document button when DIDDocument is present', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, DIDDocument: '{"id":"did:xrpl:123"}' }],
               });
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) => b.textContent?.includes('Copy Document'));
               expect(buttons.length).toBe(1);
          });

          it('should call copyField with "DIDDocument" when Copy Document is clicked', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, DIDDocument: '{"id":"did:xrpl:123"}' }],
               });
               spyOn(component, 'copyField');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('Copy Document')) as HTMLButtonElement;
               btn.click();
               expect(component.copyField).toHaveBeenCalledWith('DIDDocument');
          });

          it('should render the pretty-printed DIDDocument in a pre element', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ ...mockDid, DIDDocument: '{"id":"did:xrpl:123"}' }],
               });
               const pres = fixture.nativeElement.querySelectorAll('pre.input-mono');
               expect(pres.length).toBeGreaterThanOrEqual(1);
          });
     });

     // ---------------------------------------------------------------------
     // Empty state
     // ---------------------------------------------------------------------

     describe('Empty state', () => {
          beforeEach(() => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 0,
                    existingDid: [],
               });
          });

          it('should render the "No DID Found" heading', () => {
               expect(fixture.nativeElement.textContent).toContain('No DID Found');
          });

          it('should render the "No DID Found" sub-message', () => {
               expect(fixture.nativeElement.textContent).toContain("This wallet doesn't have a Decentralized Identifier yet.");
          });

          it('should render the heroIdentification icon in the empty state', () => {
               const icon = fixture.nativeElement.querySelector('.w-20.h-20 ng-icon[name="heroIdentification"]');
               expect(icon).toBeTruthy();
          });

          it('should not render the DID content when didCount is 0', () => {
               expect(fixture.nativeElement.textContent).not.toContain('DID Index');
          });

          it('should not render the loading indicator when not loading', () => {
               expect(fixture.nativeElement.textContent).not.toContain('Loading DID...');
          });
     });

     // ---------------------------------------------------------------------
     // copyField
     // ---------------------------------------------------------------------

     describe('copyField', () => {
          beforeEach(() => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [mockDid],
               });
          });

          it('should call copyAndToast with the index and "DID index"', () => {
               component.copyField('index');
               expect(copyUtil.copyAndToast).toHaveBeenCalledWith(mockDid.index, 'DID index');
          });

          it('should call copyAndToast with the URI and "DID URI"', () => {
               component.copyField('URI');
               expect(copyUtil.copyAndToast).toHaveBeenCalledWith(mockDid.URI, 'DID URI');
          });

          it('should call copyAndToast with the Data and "DID Data"', () => {
               component.copyField('Data');
               expect(copyUtil.copyAndToast).toHaveBeenCalledWith(mockDid.Data, 'DID Data');
          });

          it('should call copyAndToast with the DIDDocument and "DID Document"', () => {
               component.copyField('DIDDocument');
               expect(copyUtil.copyAndToast).toHaveBeenCalledWith(mockDid.DIDDocument, 'DID Document');
          });
     });

     // ---------------------------------------------------------------------
     // prettyJson — additional
     // ---------------------------------------------------------------------

     describe('prettyJson — additional', () => {
          it('should pretty-print a valid JSON object', () => {
               expect(component.prettyJson('{"a":1}')).toBe('{\n  "a": 1\n}');
          });

          it('should pretty-print a valid JSON array', () => {
               expect(component.prettyJson('[1,2,3]')).toBe('[\n  1,\n  2,\n  3\n]');
          });

          it('should return N/A for empty string', () => {
               expect(component.prettyJson('')).toBe('N/A');
          });

          it('should return N/A for null', () => {
               expect(component.prettyJson(null as any)).toBe('N/A');
          });

          it('should return the original string for non-JSON text', () => {
               expect(component.prettyJson('not json')).toBe('not json');
          });
     });

     // ---------------------------------------------------------------------
     // hasDid guard
     // ---------------------------------------------------------------------

     describe('hasDid guard', () => {
          it('should not render DID content when hasDid is false even with did present', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [mockDid],
               });
               spyOn(component, 'hasDid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('No DID Found');
          });

          it('should render DID content when hasDid is true and did is present', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [mockDid],
               });
               spyOn(component, 'hasDid').and.returnValue(true);
               spyOn(component, 'did').and.returnValue(mockDid);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('DID Index');
          });
     });

     // ---------------------------------------------------------------------
     // getSummaryText
     // ---------------------------------------------------------------------

     describe('getSummaryText', () => {
          it('should return a summary text when info is present', () => {
               setInfo({ walletName: 'Test', mode: 'setDid', didCount: 1, existingDid: [mockDid] });
               expect(component.getSummaryText()).toBeTruthy();
          });

          it('should return empty string when info is null', () => {
               fixture.componentRef.setInput('info', null);
               fixture.detectChanges();
               expect(component.getSummaryText()).toBe('');
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to loading signal changes', () => {
               setInfo({ walletName: 'Test', mode: 'setDid', didCount: 1, existingDid: [mockDid] });
               fixture.componentRef.setInput('loading', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Loading DID...');

               fixture.componentRef.setInput('loading', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Loading DID...');
          });

          it('should react to explorerUrl signal changes', () => {
               setInfo({ walletName: 'Test', mode: 'setDid', didCount: 1, existingDid: [mockDid] });
               const txUi = TestBed.inject(TransactionUiService) as any;
               txUi.explorerUrl.set('https://mainnet.xrpl.org/');
               fixture.detectChanges();
               const link = fixture.debugElement.query(By.directive(StubTooltipLinkComponent));
               expect(link.componentInstance.href).toBe('https://mainnet.xrpl.org/entry/' + mockDid.index);
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty existingDid array', () => {
               setInfo({ walletName: 'Test', mode: 'setDid', didCount: 0, existingDid: [] });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle undefined existingDid', () => {
               setInfo({ walletName: 'Test', mode: 'setDid', didCount: 0, existingDid: undefined });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle a DID with all fields N/A', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ index: 'X', URI: 'N/A', Data: 'N/A', DIDDocument: 'N/A' }],
               });
               expect(() => fixture.detectChanges()).not.toThrow();
               expect(fixture.nativeElement.textContent).toContain('DID Index');
               expect(fixture.nativeElement.textContent).not.toContain('DID URI');
               expect(fixture.nativeElement.textContent).not.toContain('DID Data');
               expect(fixture.nativeElement.textContent).not.toContain('DID Document');
          });

          it('should handle a very long index', () => {
               setInfo({
                    walletName: 'Test',
                    mode: 'setDid',
                    didCount: 1,
                    existingDid: [{ index: 'A'.repeat(100), URI: 'N/A', Data: 'N/A', DIDDocument: 'N/A' }],
               });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

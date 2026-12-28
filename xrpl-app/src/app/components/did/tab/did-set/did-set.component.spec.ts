import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { DidSetComponent } from './did-set.component';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroSparkles, heroClipboardDocumentList, heroTrash, heroInformationCircle, heroExclamationTriangle, heroCheck } from '@ng-icons/heroicons/outline';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-json-editor',
     standalone: true,
     template: '<div data-testid="json-editor" [attr.data-value]="value"></div>',
})
class StubJsonEditorComponent {
     @Input() value: any;
     @Output() valueChange = new EventEmitter<string>();
     format = jasmine.createSpy('format');
}

@Component({
     selector: 'app-field-helper',
     standalone: true,
     template: '<div data-testid="field-helper" [attr.data-title]="title" [attr.data-show]="show"></div>',
})
class StubFieldHelperComponent {
     @Input() title: any;
     @Input() items: any;
     @Input() show: any;
}

/* ==================== TEST SUITE ==================== */

describe('DidSetComponent', () => {
     let component: DidSetComponent;
     let fixture: ComponentFixture<DidSetComponent>;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [DidSetComponent, NgIcon],
               providers: [
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroSparkles,
                         heroClipboardDocumentList,
                         heroTrash,
                         heroInformationCircle,
                         heroExclamationTriangle,
                         heroCheck,
                    }),
               ],
          })
               .overrideComponent(DidSetComponent, {
                    set: {
                         imports: [StubJsonEditorComponent, StubFieldHelperComponent, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(DidSetComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Existing behavior (preserved)
     // ---------------------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the did-set-workflow container', () => {
               expect(fixture.nativeElement.querySelector('.did-set-workflow')).toBeTruthy();
          });

          it('should render three workflow-section containers', () => {
               const sections = fixture.nativeElement.querySelectorAll('.workflow-section');
               expect(sections.length).toBe(3);
          });

          it('should render three app-json-editor components', () => {
               const editors = fixture.debugElement.queryAll(By.directive(StubJsonEditorComponent));
               expect(editors.length).toBe(3);
          });

          it('should render three app-field-helper components', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers.length).toBe(3);
          });
     });

     // ---------------------------------------------------------------------
     // DID Document card
     // ---------------------------------------------------------------------

     describe('DID Document card', () => {
          it('should render the DID Document label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="didDocument"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('DID Document');
               expect(label.textContent).toContain('(Optional)');
          });

          it('should render the DID Document description', () => {
               expect(fixture.nativeElement.textContent).toContain('Main DID document containing context, id, verificationMethod, etc.');
          });

          it('should render the Load Example button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim().includes('Load Example')) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.querySelector('ng-icon[name="heroSparkles"]')).toBeTruthy();
          });

          it('should call didUtilService.loadExampleData when Load Example is clicked', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim().includes('Load Example')) as HTMLButtonElement;
               btn.click();
               expect(component.didUtilService.loadExampleData).toHaveBeenCalled();
          });

          it('should render the Format JSON button for DID Document', () => {
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) => b.textContent?.trim().includes('Format JSON'));
               expect(buttons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call didDocumentEditor.format() when Format JSON is clicked', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.getAttribute('title') === 'Format JSON' && b.textContent?.trim().includes('Format JSON')) as HTMLButtonElement;
               btn.click();
               expect(component.didDocumentEditor.format).toHaveBeenCalled();
          });

          it('should render the Clear DID Document button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim().includes('Clear DID Document')) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.querySelector('ng-icon[name="heroTrash"]')).toBeTruthy();
          });

          it('should call didUtilService.clearJsonField("document") when Clear DID Document is clicked', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim().includes('Clear DID Document')) as HTMLButtonElement;
               btn.click();
               expect(component.didUtilService.clearJsonField).toHaveBeenCalledWith('document');
          });

          it('should render the question-mark toggle button for DID Document', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroInformationCircle"]');
               expect(icons.length).toBeGreaterThanOrEqual(3);
          });

          it('should call toggleDidDocumentHelper when the DID Document toggle is clicked', () => {
               spyOn(component, 'toggleDidDocumentHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroInformationCircle"]'));
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleDidDocumentHelper).toHaveBeenCalled();
          });

          it('should pass didDocumentData to the DID Document json editor', () => {
               component.didStoreService.setField('didDocumentData', '{"id":"did:example:123"}');
               fixture.detectChanges();
               const editors = fixture.debugElement.queryAll(By.directive(StubJsonEditorComponent));
               expect(editors[0].componentInstance.value).toBe('{"id":"did:example:123"}');
          });

          it('should wire (valueChange) to didUtilService.onDidDocumentDataChange', () => {
               const editors = fixture.debugElement.queryAll(By.directive(StubJsonEditorComponent));
               editors[0].componentInstance.valueChange.emit('{"id":"new"}');
               expect(component.didUtilService.onDidDocumentDataChange).toHaveBeenCalledWith('{"id":"new"}');
          });

          it('should render the DID Document field-helper with correct title', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.title).toBe('DID Document');
          });

          it('should pass didDocumentHelperItems to the DID Document field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.items).toBe(component.didDocumentHelperItems);
          });

          it('should pass showDidDocumentHelper to the DID Document field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.show).toBe(component.showDidDocumentHelper());
          });

          it('should render the size indicator for DID Document', () => {
               expect(fixture.nativeElement.textContent).toContain('Size:');
               expect(fixture.nativeElement.textContent).toContain('/ 256 bytes');
          });
     });

     // ---------------------------------------------------------------------
     // URI Data card
     // ---------------------------------------------------------------------

     describe('URI Data card', () => {
          it('should render the URI Data label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="uriData"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('URI Data');
               expect(label.textContent).toContain('(Optional)');
          });

          it('should render the URI Data description', () => {
               expect(fixture.nativeElement.textContent).toContain('Additional URI-linked data for the DID.');
          });

          it('should render the Format JSON button for URI Data', () => {
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) => b.textContent?.trim().includes('Format JSON'));
               expect(buttons.length).toBeGreaterThanOrEqual(2);
          });

          it('should call uriEditor.format() when URI Data Format JSON is clicked', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.getAttribute('title') === 'Format JSON' && b.textContent?.trim().includes('Format JSON') && !b.textContent?.trim().includes('DID')) as HTMLButtonElement;
               // Find the URI Data format button by its position (second section)
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button'));
               const formatButtons = buttons.filter((b: any) => b.getAttribute('title') === 'Format JSON');
               // Second format button is URI Data
               (formatButtons[1] as HTMLButtonElement).click();
               expect(component.uriEditor.format).toHaveBeenCalled();
          });

          it('should render the Clear URI Data button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim().includes('Clear URI Data')) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.querySelector('ng-icon[name="heroTrash"]')).toBeTruthy();
          });

          it('should call didUtilService.clearJsonField("uri") when Clear URI Data is clicked', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim().includes('Clear URI Data')) as HTMLButtonElement;
               btn.click();
               expect(component.didUtilService.clearJsonField).toHaveBeenCalledWith('uri');
          });

          it('should call toggleUriDataHelper when the URI Data toggle is clicked', () => {
               spyOn(component, 'toggleUriDataHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroInformationCircle"]'));
               (toggles[1] as HTMLButtonElement).click();
               expect(component.toggleUriDataHelper).toHaveBeenCalled();
          });

          it('should pass uriData to the URI Data json editor', () => {
               component.didStoreService.setField('uriData', '{"uri":"https://example.com"}');
               fixture.detectChanges();
               const editors = fixture.debugElement.queryAll(By.directive(StubJsonEditorComponent));
               expect(editors[1].componentInstance.value).toBe('{"uri":"https://example.com"}');
          });

          it('should wire (valueChange) to didUtilService.onUriDataChange', () => {
               const editors = fixture.debugElement.queryAll(By.directive(StubJsonEditorComponent));
               editors[1].componentInstance.valueChange.emit('{"uri":"new"}');
               expect(component.didUtilService.onUriDataChange).toHaveBeenCalledWith('{"uri":"new"}');
          });

          it('should render the URI Data field-helper with correct title', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.title).toBe('URI Data');
          });

          it('should pass uriDataHelperItems to the URI Data field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.items).toBe(component.uriDataHelperItems);
          });

          it('should pass showUriDataHelper to the URI Data field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.show).toBe(component.showUriDataHelper());
          });
     });

     // ---------------------------------------------------------------------
     // DID Data card
     // ---------------------------------------------------------------------

     describe('DID Data card', () => {
          it('should render the DID Data label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="didData"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('DID Data');
               expect(label.textContent).toContain('(Optional)');
          });

          it('should render the DID Data description', () => {
               expect(fixture.nativeElement.textContent).toContain('Core DID data and custom properties.');
          });

          it('should render the Format JSON button for DID Data', () => {
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) => b.textContent?.trim().includes('Format JSON'));
               expect(buttons.length).toBeGreaterThanOrEqual(3);
          });

          it('should call didDataEditor.format() when DID Data Format JSON is clicked', () => {
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button'));
               const formatButtons = buttons.filter((b: any) => b.getAttribute('title') === 'Format JSON');
               (formatButtons[2] as HTMLButtonElement).click();
               expect(component.didDataEditor.format).toHaveBeenCalled();
          });

          it('should render the Clear DID Data button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim().includes('Clear DID Data')) as HTMLButtonElement;
               expect(btn).toBeTruthy();
          });

          it('should call didUtilService.clearJsonField("data") when Clear DID Data is clicked', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim().includes('Clear DID Data')) as HTMLButtonElement;
               btn.click();
               expect(component.didUtilService.clearJsonField).toHaveBeenCalledWith('data');
          });

          it('should call toggleDidDataHelper when the DID Data toggle is clicked', () => {
               spyOn(component, 'toggleDidDataHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroInformationCircle"]'));
               (toggles[2] as HTMLButtonElement).click();
               expect(component.toggleDidDataHelper).toHaveBeenCalled();
          });

          it('should render the W3C Spec link', () => {
               const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a[href="https://www.w3.org/TR/did-1.0/"]');
               expect(link).toBeTruthy();
               expect(link.target).toBe('_blank');
               expect(link.rel).toBe('noopener noreferrer');
               expect(link.textContent).toContain('W3C Spec');
          });

          it('should pass didData to the DID Data json editor', () => {
               component.didStoreService.setField('didData', '{"data":"value"}');
               fixture.detectChanges();
               const editors = fixture.debugElement.queryAll(By.directive(StubJsonEditorComponent));
               expect(editors[2].componentInstance.value).toBe('{"data":"value"}');
          });

          it('should wire (valueChange) to didUtilService.onDidDataChange', () => {
               const editors = fixture.debugElement.queryAll(By.directive(StubJsonEditorComponent));
               editors[2].componentInstance.valueChange.emit('{"data":"new"}');
               expect(component.didUtilService.onDidDataChange).toHaveBeenCalledWith('{"data":"new"}');
          });

          it('should render the DID Data field-helper with correct title', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[2].componentInstance.title).toBe('DID Data');
          });

          it('should pass didDataHelperItems to the DID Data field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[2].componentInstance.items).toBe(component.didDataHelperItems);
          });

          it('should pass showDidDataHelper to the DID Data field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[2].componentInstance.show).toBe(component.showDidDataHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Size validation - DID Document
     // ---------------------------------------------------------------------

     describe('Size validation - DID Document', () => {
          it('should show green "Valid JSON format" when size is within limits and data is valid', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(50));
               component.didStoreService.setField('didDocumentData', '{}');
               component.didStoreService.setField('didDocumentData', '{"id":"did:example:123"}');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid JSON format');
          });

          it('should show amber "JSON is empty" when size is within limits and data is empty', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(0));
               component.didStoreService.setField('didDocumentData', '{}');
               component.didStoreService.setField('didDocumentData', '');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('JSON is empty');
          });

          it('should show "Approaching limit..." when size > 200 and <= 256', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(220));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Approaching limit...');
               expect(fixture.nativeElement.querySelector('.did-limit-alert--warning')).toBeTruthy();
          });

          it('should show "Exceeded limit" when size > 256', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(300));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Exceeded limit – transaction would fail');
               expect(fixture.nativeElement.querySelector('.did-limit-alert--error')).toBeTruthy();
          });

          it('should show the document error message when didDocumentError is set', () => {
               component.didStoreService.setField('didDocumentData', '{invalid');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Invalid JSON syntax');
          });

          it('should prefer error message over valid/empty messages', () => {
               component.didStoreService.setField('didDocumentData', '{invalid');
               component.didStoreService.setField('didDocumentData', '{"id":"x"}');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Invalid JSON syntax');
               expect(fixture.nativeElement.textContent).not.toContain('Valid JSON format');
          });
     });

     // ---------------------------------------------------------------------
     // Size validation - URI Data
     // ---------------------------------------------------------------------

     describe('Size validation - URI Data', () => {
          it('should show green "Valid JSON format" when size is within limits and data is valid', () => {
               component.didStoreService.setField('uriData', 'x'.repeat(50));
               component.didStoreService.setField('uriData', '{}');
               component.didStoreService.setField('uriData', '{"uri":"https://example.com"}');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid JSON format');
          });

          it('should show amber "JSON is empty" when size is within limits and data is empty', () => {
               component.didStoreService.setField('uriData', 'x'.repeat(0));
               component.didStoreService.setField('uriData', '{}');
               component.didStoreService.setField('uriData', '');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('JSON is empty');
          });

          it('should show "Approaching limit..." when size > 200 and <= 256', () => {
               component.didStoreService.setField('uriData', 'x'.repeat(220));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Approaching limit...');
          });

          it('should show "Exceeded limit" when size > 256', () => {
               component.didStoreService.setField('uriData', 'x'.repeat(300));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Exceeded limit – transaction would fail');
          });

          it('should show the URI data error message when uriDataError is set', () => {
               component.didStoreService.setField('uriData', '{invalid');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('URI error');
          });
     });

     // ---------------------------------------------------------------------
     // Size validation - DID Data
     // ---------------------------------------------------------------------

     describe('Size validation - DID Data', () => {
          it('should show green "Valid JSON format" when size is within limits and data is valid', () => {
               component.didStoreService.setField('didData', 'x'.repeat(50));
               component.didStoreService.setField('didData', '{}');
               component.didStoreService.setField('didData', '{"data":"value"}');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid JSON format');
          });

          it('should show amber "JSON is empty" when size is within limits and data is empty', () => {
               component.didStoreService.setField('didData', 'x'.repeat(0));
               component.didStoreService.setField('didData', '{}');
               component.didStoreService.setField('didData', '');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('JSON is empty');
          });

          it('should show "Approaching limit..." when size > 200 and <= 256', () => {
               component.didStoreService.setField('didData', 'x'.repeat(220));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Approaching limit...');
          });

          it('should show "Exceeded limit" when size > 256', () => {
               component.didStoreService.setField('didData', 'x'.repeat(300));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Exceeded limit – transaction would fail');
          });

          it('should show the DID data error message when didDataError is set', () => {
               component.didStoreService.setField('didData', '{invalid');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('DID data error');
          });
     });

     // ---------------------------------------------------------------------
     // Warning styling
     // ---------------------------------------------------------------------

     describe('Warning styling', () => {
          it('should apply amber classes to the approaching-limit warning', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(220));
               fixture.detectChanges();
               const warning: HTMLElement = fixture.nativeElement.querySelector('.bg-amber-50');
               expect(warning).toBeTruthy();
               expect(warning.classList.contains('border-amber-200')).toBeTrue();
          });

          it('should apply red classes to the exceeded-limit warning', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(300));
               fixture.detectChanges();
               const warning: HTMLElement = fixture.nativeElement.querySelector('.bg-red-50');
               expect(warning).toBeTruthy();
               expect(warning.classList.contains('border-red-200')).toBeTrue();
          });

          it('should render the heroExclamationTriangle icon in the warning', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(300));
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('.bg-red-50 ng-icon[name="heroExclamationTriangle"]');
               expect(icon).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showDidDocumentHelper', () => {
               const before = component.showDidDocumentHelper();
               component.toggleDidDocumentHelper();
               expect(component.showDidDocumentHelper()).toBe(!before);
          });

          it('should toggle showUriDataHelper', () => {
               const before = component.showUriDataHelper();
               component.toggleUriDataHelper();
               expect(component.showUriDataHelper()).toBe(!before);
          });

          it('should toggle showDidDataHelper', () => {
               const before = component.showDidDataHelper();
               component.toggleDidDataHelper();
               expect(component.showDidDataHelper()).toBe(!before);
          });

          it('should toggle helpers independently', () => {
               const before2 = component.showUriDataHelper();
               component.toggleDidDocumentHelper();
               expect(component.showUriDataHelper()).toBe(before2);
          });

          it('should reflect showDidDocumentHelper in the field-helper after toggle', () => {
               component.toggleDidDocumentHelper();
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.show).toBe(component.showDidDocumentHelper());
          });

          it('should reflect showUriDataHelper in the field-helper after toggle', () => {
               component.toggleUriDataHelper();
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.show).toBe(component.showUriDataHelper());
          });

          it('should reflect showDidDataHelper in the field-helper after toggle', () => {
               component.toggleDidDataHelper();
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[2].componentInstance.show).toBe(component.showDidDataHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should update byte length display when signal changes', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(50));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Size: 50 / 256 bytes');

               component.didStoreService.setField('didDocumentData', 'x'.repeat(100));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Size: 100 / 256 bytes');
          });

          it('should switch from valid to approaching-limit when size increases', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(50));
               component.didStoreService.setField('didDocumentData', '{}');
               component.didStoreService.setField('didDocumentData', '{"id":"x"}');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid JSON format');

               component.didStoreService.setField('didDocumentData', 'x'.repeat(220));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Approaching limit...');
          });

          it('should switch from approaching-limit to exceeded-limit when size increases', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(220));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Approaching limit...');

               component.didStoreService.setField('didDocumentData', 'x'.repeat(300));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Exceeded limit – transaction would fail');
          });

          it('should react to didStoreService.didDocumentData changes', () => {
               component.didStoreService.setField('didDocumentData', '');
               component.didStoreService.setField('didDocumentData', '{}');
               component.didStoreService.setField('didDocumentData', 'x'.repeat(0));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('JSON is empty');

               component.didStoreService.setField('didDocumentData', '{"id":"x"}');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid JSON format');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle size of 256 (at limit, not exceeded)', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(256));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Exceeded limit');
               expect(fixture.nativeElement.textContent).toContain('Approaching limit...');
          });

          it('should handle size of 200 (not approaching)', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(200));
               component.didStoreService.setField('didDocumentData', '{}');
               component.didStoreService.setField('didDocumentData', '{"id":"x"}');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Approaching limit...');
               expect(fixture.nativeElement.textContent).toContain('Valid JSON format');
          });

          it('should handle size of 201 (approaching)', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(201));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Approaching limit...');
          });

          it('should handle size of 257 (exceeded)', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(257));
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Exceeded limit');
          });

          it('should handle size of 0 (empty)', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(0));
               component.didStoreService.setField('didDocumentData', '{}');
               component.didStoreService.setField('didDocumentData', '');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('JSON is empty');
          });

          it('should handle all three cards showing warnings simultaneously', () => {
               component.didStoreService.setField('didDocumentData', 'x'.repeat(300));
               component.didStoreService.setField('uriData', 'x'.repeat(300));
               component.didStoreService.setField('didData', 'x'.repeat(300));
               fixture.detectChanges();
               const exceededWarnings = fixture.nativeElement.querySelectorAll('.bg-red-50');
               expect(exceededWarnings.length).toBeGreaterThanOrEqual(3);
          });

          it('should handle all three cards showing errors simultaneously', () => {
               component.didStoreService.setField('didDocumentData', '{invalid');
               component.didStoreService.setField('uriData', '{invalid');
               component.didStoreService.setField('didData', '{invalid');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Doc error');
               expect(fixture.nativeElement.textContent).toContain('Uri error');
               expect(fixture.nativeElement.textContent).toContain('Data error');
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

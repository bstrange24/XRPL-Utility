import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { DidDeleteComponent } from './did-delete.component';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroCheckCircle, heroExclamationTriangle, heroClipboardDocumentList } from '@ng-icons/heroicons/outline';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';

describe('DidDeleteComponent', () => {
     let component: DidDeleteComponent;
     let fixture: ComponentFixture<DidDeleteComponent>;
     let copyUtilService: jasmine.SpyObj<CopyUtilService>;

     beforeEach(async () => {
          copyUtilService = jasmine.createSpyObj<CopyUtilService>('CopyUtilService', ['copyAndToast']);
          await TestBed.configureTestingModule({
               imports: [DidDeleteComponent, NgIcon],
               providers: [
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    { provide: CopyUtilService, useValue: copyUtilService },
                    provideIcons({ heroCheckCircle, heroExclamationTriangle, heroClipboardDocumentList }),
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(DidDeleteComponent);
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
     // hasNoExistingDid signal â€” default state
     // ---------------------------------------------------------------------

     describe('hasNoExistingDid signal', () => {
          it('should default to true', () => {
               expect(component.hasNoExistingDid()).toBeTrue();
          });

          it('should be settable to false', () => {
               component.didStoreService.setField('existingDid', [{}]);
               fixture.detectChanges();
               expect(component.hasNoExistingDid()).toBeFalse();
          });

          it('should be settable to true', () => {
               component.didStoreService.setField('existingDid', []);
               fixture.detectChanges();
               expect(component.hasNoExistingDid()).toBeTrue();
          });

          it('should be a computed signal', () => {
               expect(typeof component.hasNoExistingDid).toBe('function');
               expect(component.hasNoExistingDid()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Existing DID branch (hasNoExistingDid = false)
     // ---------------------------------------------------------------------

     describe('Existing DID branch (hasNoExistingDid = false)', () => {
          beforeEach(() => {
               component.didStoreService.setField('existingDid', [{
                    index: 'DIDINDEX',
                    URI: '{"ipfs":"//example"}',
                    Data: '{"name":"Example"}',
                    DIDDocument: '{"id":"did:xrpl:rExample"}',
               }]);
               fixture.detectChanges();
          });

          it('should render the alert-info container', () => {
               expect(fixture.nativeElement.querySelector('.alert-info')).toBeTruthy();
          });

          it('should not render the amber warning container', () => {
               expect(fixture.nativeElement.querySelector('.bg-amber-50')).toBeNull();
          });

          it('should render the heroCheckCircle icon', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroCheckCircle"]');
               expect(icon).toBeTruthy();
          });

          it('should not render the heroExclamationTriangle icon', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]');
               expect(icon).toBeNull();
          });

          it('should render the "DID existing for the selected account." text', () => {
               expect(fixture.nativeElement.textContent).toContain('DID existing for the selected account.');
          });

          it('should not render the "No DID existing" text', () => {
               expect(fixture.nativeElement.textContent).not.toContain('No DID existing for the selected account.');
          });

          it('should render the alert-content container', () => {
               expect(fixture.nativeElement.querySelector('.alert-content')).toBeTruthy();
          });

          it('should apply the alert-icon class to the icon', () => {
               const icon: HTMLElement = fixture.nativeElement.querySelector('ng-icon[name="heroCheckCircle"]');
               expect(icon.classList.contains('alert-icon')).toBeTrue();
          });

          it('should apply the flex-shrink-0 class to the icon', () => {
               const icon: HTMLElement = fixture.nativeElement.querySelector('ng-icon[name="heroCheckCircle"]');
               expect(icon.classList.contains('flex-shrink-0')).toBeTrue();
          });

          it('should render URI, Data, and DID Document details', () => {
               expect(fixture.nativeElement.querySelector('.did-delete-details')).toBeTruthy();
               const text = fixture.nativeElement.textContent;
               expect(text).toContain('DID URI');
               expect(text).toContain('DID Data');
               expect(text).toContain('DID Document');
          });

          it('should render right-aligned copy buttons with each DID detail label', () => {
               const headers = fixture.nativeElement.querySelectorAll('.did-delete-section-header');
               expect(headers.length).toBe(3);
               headers.forEach((header: HTMLElement) => {
                    expect(header.querySelector('label.label-primary')).toBeTruthy();
                    expect(header.querySelector('button.btn-utility-small')).toBeTruthy();
               });
          });

          it('should copy DID URI', () => {
               component.copyField('URI');
               expect(copyUtilService.copyAndToast).toHaveBeenCalledWith('{"ipfs":"//example"}', 'DID URI');
          });

          it('should copy DID Data', () => {
               component.copyField('Data');
               expect(copyUtilService.copyAndToast).toHaveBeenCalledWith('{"name":"Example"}', 'DID Data');
          });

          it('should copy DID Document', () => {
               component.copyField('DIDDocument');
               expect(copyUtilService.copyAndToast).toHaveBeenCalledWith('{"id":"did:xrpl:rExample"}', 'DID Document');
          });

          it('should pretty-print existing DID JSON fields', () => {
               expect(component.prettyJson('{"name":"Example"}')).toBe('{\n  "name": "Example"\n}');
               expect(component.prettyJson('plain-text')).toBe('plain-text');
               expect(component.prettyJson('N/A')).toBe('N/A');
          });
     });

     // ---------------------------------------------------------------------
     // No existing DID branch (hasNoExistingDid = true)
     // ---------------------------------------------------------------------

     describe('No existing DID branch (hasNoExistingDid = true)', () => {
          beforeEach(() => {
               component.didStoreService.setField('existingDid', []);
               fixture.detectChanges();
          });

          it('should render the amber warning container', () => {
               expect(fixture.nativeElement.querySelector('.bg-amber-50')).toBeTruthy();
          });

          it('should not render the alert-info container', () => {
               expect(fixture.nativeElement.querySelector('.alert-info')).toBeNull();
          });

          it('should render the heroExclamationTriangle icon', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]');
               expect(icon).toBeTruthy();
          });

          it('should not render the heroCheckCircle icon', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroCheckCircle"]');
               expect(icon).toBeNull();
          });

          it('should render the "No DID existing for the selected account." text', () => {
               expect(fixture.nativeElement.textContent).toContain('No DID existing for the selected account.');
          });

          it('should not render the "DID existing" text', () => {
               expect(fixture.nativeElement.textContent).not.toContain('DID existing for the selected account.');
          });

          it('should apply the amber border class', () => {
               const warning: HTMLElement = fixture.nativeElement.querySelector('.bg-amber-50');
               expect(warning.classList.contains('border-amber-200')).toBeTrue();
          });

          it('should apply the amber background class', () => {
               const warning: HTMLElement = fixture.nativeElement.querySelector('.bg-amber-50');
               expect(warning.classList.contains('bg-amber-50')).toBeTrue();
          });

          it('should apply the text-amber-600 class to the icon', () => {
               const icon: HTMLElement = fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]');
               expect(icon.classList.contains('text-amber-600')).toBeTrue();
          });

          it('should apply the text-amber-800 class to the text', () => {
               const text: HTMLElement = fixture.nativeElement.querySelector('.bg-amber-50 p');
               expect(text.classList.contains('text-amber-800')).toBeTrue();
          });

          it('should apply the rounded-xl class to the warning container', () => {
               const warning: HTMLElement = fixture.nativeElement.querySelector('.bg-amber-50');
               expect(warning.classList.contains('rounded-xl')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should switch from existing DID branch to no-DID branch', () => {
               component.didStoreService.setField('existingDid', [{}]);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.alert-info')).toBeTruthy();
               expect(fixture.nativeElement.querySelector('.bg-amber-50')).toBeNull();

               component.didStoreService.setField('existingDid', []);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.alert-info')).toBeNull();
               expect(fixture.nativeElement.querySelector('.bg-amber-50')).toBeTruthy();
          });

          it('should switch from no-DID branch to existing DID branch', () => {
               component.didStoreService.setField('existingDid', []);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.bg-amber-50')).toBeTruthy();

               component.didStoreService.setField('existingDid', [{}]);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.alert-info')).toBeTruthy();
               expect(fixture.nativeElement.querySelector('.bg-amber-50')).toBeNull();
          });

          it('should not render both branches simultaneously', () => {
               component.didStoreService.setField('existingDid', []);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.alert-info')).toBeNull();
               expect(fixture.nativeElement.querySelector('.bg-amber-50')).toBeTruthy();

               component.didStoreService.setField('existingDid', [{}]);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.alert-info')).toBeTruthy();
               expect(fixture.nativeElement.querySelector('.bg-amber-50')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should only render one branch at a time', () => {
               component.didStoreService.setField('existingDid', []);
               fixture.detectChanges();
               const amberCount = fixture.nativeElement.querySelectorAll('.bg-amber-50').length;
               const infoCount = fixture.nativeElement.querySelectorAll('.alert-info').length;
               expect(amberCount + infoCount).toBe(1);
          });

          it('should render exactly one ng-icon', () => {
               component.didStoreService.setField('existingDid', []);
               fixture.detectChanges();
               const icons = fixture.nativeElement.querySelectorAll('ng-icon');
               expect(icons.length).toBe(1);
          });

          it('should render a single p element inside the active branch', () => {
               component.didStoreService.setField('existingDid', []);
               fixture.detectChanges();
               const ps = fixture.nativeElement.querySelectorAll('p');
               expect(ps.length).toBe(1);
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle rapid signal toggles', () => {
               component.didStoreService.setField('existingDid', []);
               fixture.detectChanges();
               component.didStoreService.setField('existingDid', [{}]);
               fixture.detectChanges();
               component.didStoreService.setField('existingDid', []);
               fixture.detectChanges();
               component.didStoreService.setField('existingDid', [{}]);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.alert-info')).toBeTruthy();
          });

          it('should not throw when destroyed while showing existing DID branch', () => {
               component.didStoreService.setField('existingDid', [{}]);
               fixture.detectChanges();
               expect(() => fixture.destroy()).not.toThrow();
          });

          it('should not throw when destroyed while showing no-DID branch', () => {
               component.didStoreService.setField('existingDid', []);
               fixture.detectChanges();
               expect(() => fixture.destroy()).not.toThrow();
          });

          it('should react when existing DID state flips', () => {
               const before = component.hasNoExistingDid();
               component.didStoreService.setField('existingDid', before ? [{}] : []);
               expect(component.hasNoExistingDid()).toBe(!before);
          });
     });
});

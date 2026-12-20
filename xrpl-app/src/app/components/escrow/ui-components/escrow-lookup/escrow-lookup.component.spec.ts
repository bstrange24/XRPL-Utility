import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, Directive } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { EscrowLookupComponent } from './escrow-lookup.component';
import { EscrowStoreService } from '../../../../services/escrow/escrow-store/escrow-store.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroQuestionMarkCircle } from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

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

@Component({
     selector: 'app-input-icons',
     standalone: true,
     template: '<div data-testid="input-icons" [attr.data-valid]="isValid" [attr.data-invalid]="isInvalid" [attr.data-clear]="showClear"></div>',
})
class StubInputIconsComponent {
     @Input() isValid: any;
     @Input() isInvalid: any;
     @Input() showClear: any;
     @Output() clear = new EventEmitter<void>();
}

@Directive({
     selector: '[app-focus-border]',
     standalone: true,
})
class StubFocusBorderDirective {}

/* ==================== TEST SUITE ==================== */

describe('EscrowLookupComponent', () => {
     let component: EscrowLookupComponent;
     let fixture: ComponentFixture<EscrowLookupComponent>;
     let store: any;

     beforeEach(async () => {
          store = {
               lookupOwner: signal(''),
               lookupSequence: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          await TestBed.configureTestingModule({
               imports: [EscrowLookupComponent, FormsModule, NgIcon],
               providers: [
                    { provide: EscrowStoreService, useValue: store },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroQuestionMarkCircle }),
               ],
          })
               .overrideComponent(EscrowLookupComponent, {
                    set: {
                         imports: [
                              StubFieldHelperComponent,
                              StubInputIconsComponent,
                              StubFocusBorderDirective,
                              FormsModule,
                              NgIcon,
                         ],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(EscrowLookupComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should render the section heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.section-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('Look up another escrow');
          });

          it('should render the search lucide icon in the heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="search"]')).toBeTruthy();
          });

          it('should render the side-by-side-fields container', () => {
               expect(fixture.nativeElement.querySelector('.side-by-side-fields')).toBeTruthy();
          });

          it('should render the section-heading-icon-green class on the icon', () => {
               const icon: HTMLElement = fixture.nativeElement.querySelector(
                    '.section-heading lucide-icon[name="search"]'
               );
               expect(icon.classList.contains('section-heading-icon-green')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Lookup helper
     // ---------------------------------------------------------------------

     describe('Lookup helper', () => {
          it('should render the helper description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    "Any account can submit a finish or cancel transaction. Enter the escrow owner's address and creation sequence or ticket number."
               );
          });

          it('should render the question-mark toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               expect(toggles.length).toBeGreaterThanOrEqual(1);
          });

          it('should call toggleLookupHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleLookupHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleLookupHelper).toHaveBeenCalled();
          });

          it('should render the Escrow Lookup field-helper', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper).toBeTruthy();
               expect(helper.componentInstance.title).toBe('Escrow Lookup');
          });

          it('should pass lookupHelperItems to the field-helper items', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.items).toBe(component.lookupHelperItems);
          });

          it('should pass showLookupHelper to the field-helper show input', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showLookupHelper());
          });

          it('should toggle showLookupHelper', () => {
               const before = component.showLookupHelper();
               component.toggleLookupHelper();
               expect(component.showLookupHelper()).toBe(!before);
          });

          it('should toggle back to false on second call', () => {
               const before = component.showLookupHelper();
               component.toggleLookupHelper();
               component.toggleLookupHelper();
               expect(component.showLookupHelper()).toBe(before);
          });

          it('should reflect showLookupHelper in the field-helper after toggle', () => {
               component.toggleLookupHelper();
               fixture.detectChanges();
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showLookupHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Escrow owner input
     // ---------------------------------------------------------------------

     describe('Escrow owner input', () => {
          it('should render the Escrow owner label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector(
                    'label[for="lookupEscrowOwner"]'
               );
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Escrow owner');
          });

          it('should render the Escrow owner description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    "Enter the escrow owner's address."
               );
          });

          it('should render the owner input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowOwner');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('r...');
               expect(input.getAttribute('autocomplete')).toBe('off');
               expect(input.getAttribute('spellcheck')).toBe('false');
          });

          it('should reflect store.lookupOwner in the input value', () => {
               store.lookupOwner.set('rOwner123');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowOwner');
               expect(input.value).toBe('rOwner123');
          });

          it('should call onOwnerChange when the owner input changes', () => {
               spyOn(component, 'onOwnerChange');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowOwner');
               input.value = 'rNewOwner';
               input.dispatchEvent(new Event('input'));
               expect(component.onOwnerChange).toHaveBeenCalledWith('rNewOwner');
          });

          it('should render the owner input-icons', () => {
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons.length).toBeGreaterThanOrEqual(2);
          });

          it('should pass isValid to the owner input-icons when touched and valid', () => {
               component.ownerTouched.set(true);
               spyOn(component, 'isOwnerValid').and.returnValue(true);
               fixture.detectChanges();
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons[0].componentInstance.isValid).toBeTrue();
          });

          it('should pass isInvalid to the owner input-icons when touched and invalid', () => {
               component.ownerTouched.set(true);
               spyOn(component, 'isOwnerInvalid').and.returnValue(true);
               fixture.detectChanges();
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons[0].componentInstance.isInvalid).toBeTrue();
          });

          it('should pass showClear=true when lookupOwner has value', () => {
               store.lookupOwner.set('rOwner123');
               fixture.detectChanges();
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons[0].componentInstance.showClear).toBeTrue();
          });

          it('should pass showClear=false when lookupOwner is empty', () => {
               store.lookupOwner.set('');
               fixture.detectChanges();
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons[0].componentInstance.showClear).toBeFalse();
          });

          it('should call clearOwner when owner input-icons clear is emitted', () => {
               spyOn(component, 'clearOwner');
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               icons[0].componentInstance.clear.emit();
               expect(component.clearOwner).toHaveBeenCalled();
          });

          it('should set aria-invalid=true when touched and invalid', () => {
               component.ownerTouched.set(true);
               spyOn(component, 'isOwnerInvalid').and.returnValue(true);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowOwner');
               expect(input.getAttribute('aria-invalid')).toBe('true');
          });

          it('should set aria-invalid=false when not touched', () => {
               component.ownerTouched.set(false);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowOwner');
               expect(input.getAttribute('aria-invalid')).toBe('false');
          });
     });

     // ---------------------------------------------------------------------
     // Escrow sequence input
     // ---------------------------------------------------------------------

     describe('Escrow sequence input', () => {
          it('should render the Creation sequence or ticket label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector(
                    'label[for="lookupEscrowSequence"]'
               );
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Creation sequence or ticket');
          });

          it('should render the Creation sequence description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Enter the creation sequence or ticket number for the escrow.'
               );
          });

          it('should render the sequence input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowSequence');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('e.g. 12345');
               expect(input.getAttribute('inputmode')).toBe('numeric');
               expect(input.getAttribute('autocomplete')).toBe('off');
          });

          it('should reflect store.lookupSequence in the input value', () => {
               store.lookupSequence.set('12345');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowSequence');
               expect(input.value).toBe('12345');
          });

          it('should call onSequenceChange when the sequence input changes', () => {
               spyOn(component, 'onSequenceChange');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowSequence');
               input.value = '67890';
               input.dispatchEvent(new Event('input'));
               expect(component.onSequenceChange).toHaveBeenCalledWith('67890');
          });

          it('should pass isValid to the sequence input-icons when touched and valid', () => {
               component.sequenceTouched.set(true);
               spyOn(component, 'isSequenceValid').and.returnValue(true);
               fixture.detectChanges();
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons[1].componentInstance.isValid).toBeTrue();
          });

          it('should pass isInvalid to the sequence input-icons when touched and invalid', () => {
               component.sequenceTouched.set(true);
               spyOn(component, 'isSequenceInvalid').and.returnValue(true);
               fixture.detectChanges();
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons[1].componentInstance.isInvalid).toBeTrue();
          });

          it('should pass showClear=true when lookupSequence has value', () => {
               store.lookupSequence.set('12345');
               fixture.detectChanges();
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons[1].componentInstance.showClear).toBeTrue();
          });

          it('should pass showClear=false when lookupSequence is empty', () => {
               store.lookupSequence.set('');
               fixture.detectChanges();
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons[1].componentInstance.showClear).toBeFalse();
          });

          it('should call clearSequence when sequence input-icons clear is emitted', () => {
               spyOn(component, 'clearSequence');
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               icons[1].componentInstance.clear.emit();
               expect(component.clearSequence).toHaveBeenCalled();
          });

          it('should set aria-invalid=true when touched and invalid', () => {
               component.sequenceTouched.set(true);
               spyOn(component, 'isSequenceInvalid').and.returnValue(true);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowSequence');
               expect(input.getAttribute('aria-invalid')).toBe('true');
          });

          it('should set aria-invalid=false when not touched', () => {
               component.sequenceTouched.set(false);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowSequence');
               expect(input.getAttribute('aria-invalid')).toBe('false');
          });
     });

     // ---------------------------------------------------------------------
     // Look up escrow button
     // ---------------------------------------------------------------------

     describe('Look up escrow button', () => {
          it('should render the Look up escrow button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Look up escrow'
               ) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.classList.contains('btn-blue')).toBeTrue();
          });

          it('should call lookup when the button is clicked and not loading', () => {
               spyOn(component, 'lookup');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Look up escrow'
               ) as HTMLButtonElement;
               btn.click();
               expect(component.lookup).toHaveBeenCalled();
          });

          it('should not call lookup when the button is clicked and loading', () => {
               component.loading.set(true);
               fixture.detectChanges();
               spyOn(component, 'lookup');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Look up escrow'
               ) as HTMLButtonElement;
               btn.click();
               expect(component.lookup).not.toHaveBeenCalled();
          });

          it('should disable the button when loading', () => {
               component.loading.set(true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Look up escrow'
               ) as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should apply opacity-50 class when loading', () => {
               component.loading.set(true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Look up escrow'
               ) as HTMLButtonElement;
               expect(btn.classList.contains('opacity-50')).toBeTrue();
          });

          it('should set aria-disabled=true when loading', () => {
               component.loading.set(true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Look up escrow'
               ) as HTMLButtonElement;
               expect(btn.getAttribute('aria-disabled')).toBe('true');
          });

          it('should not apply opacity-50 class when not loading', () => {
               component.loading.set(false);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Look up escrow'
               ) as HTMLButtonElement;
               expect(btn.classList.contains('opacity-50')).toBeFalse();
          });

          it('should not disable the button when not loading', () => {
               component.loading.set(false);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Look up escrow'
               ) as HTMLButtonElement;
               expect(btn.disabled).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('onOwnerChange', () => {
          it('should update store.lookupOwner', () => {
               component.onOwnerChange('rNewOwner');
               expect(store.setField).toHaveBeenCalledWith('lookupOwner', 'rNewOwner');
          });

          it('should mark ownerTouched', () => {
               component.ownerTouched.set(false);
               component.onOwnerChange('rNewOwner');
               expect(component.ownerTouched()).toBeTrue();
          });

          it('should handle empty string', () => {
               component.onOwnerChange('');
               expect(store.setField).toHaveBeenCalledWith('lookupOwner', '');
          });
     });

     describe('onSequenceChange', () => {
          it('should update store.lookupSequence', () => {
               component.onSequenceChange('12345');
               expect(store.setField).toHaveBeenCalledWith('lookupSequence', '12345');
          });

          it('should mark sequenceTouched', () => {
               component.sequenceTouched.set(false);
               component.onSequenceChange('12345');
               expect(component.sequenceTouched()).toBeTrue();
          });

          it('should handle empty string', () => {
               component.onSequenceChange('');
               expect(store.setField).toHaveBeenCalledWith('lookupSequence', '');
          });
     });

     describe('clearOwner', () => {
          it('should set lookupOwner to empty string', () => {
               store.lookupOwner.set('rOwner123');
               component.clearOwner();
               expect(store.setField).toHaveBeenCalledWith('lookupOwner', '');
          });

          it('should reset ownerTouched to false', () => {
               component.ownerTouched.set(true);
               component.clearOwner();
               expect(component.ownerTouched()).toBeFalse();
          });
     });

     describe('clearSequence', () => {
          it('should set lookupSequence to empty string', () => {
               store.lookupSequence.set('12345');
               component.clearSequence();
               expect(store.setField).toHaveBeenCalledWith('lookupSequence', '');
          });

          it('should reset sequenceTouched to false', () => {
               component.sequenceTouched.set(true);
               component.clearSequence();
               expect(component.sequenceTouched()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Validation helpers
     // ---------------------------------------------------------------------

     describe('isOwnerValid / isOwnerInvalid', () => {
          it('should return true when owner is a valid XRP address', () => {
               store.lookupOwner.set('rValidAddress123');
               expect(component.isOwnerValid()).toBeTrue();
               expect(component.isOwnerInvalid()).toBeFalse();
          });

          it('should return false when owner is empty', () => {
               store.lookupOwner.set('');
               expect(component.isOwnerValid()).toBeFalse();
               expect(component.isOwnerInvalid()).toBeFalse();
          });

          it('should return true for isOwnerInvalid when owner is non-empty and invalid', () => {
               store.lookupOwner.set('not-an-address');
               expect(component.isOwnerInvalid()).toBeTrue();
               expect(component.isOwnerValid()).toBeFalse();
          });
     });

     describe('isSequenceValid / isSequenceInvalid', () => {
          it('should return true when sequence is a positive integer', () => {
               store.lookupSequence.set('12345');
               expect(component.isSequenceValid()).toBeTrue();
               expect(component.isSequenceInvalid()).toBeFalse();
          });

          it('should return false when sequence is empty', () => {
               store.lookupSequence.set('');
               expect(component.isSequenceValid()).toBeFalse();
               expect(component.isSequenceInvalid()).toBeFalse();
          });

          it('should return true for isSequenceInvalid when sequence is non-numeric', () => {
               store.lookupSequence.set('abc');
               expect(component.isSequenceInvalid()).toBeTrue();
               expect(component.isSequenceValid()).toBeFalse();
          });

          it('should return true for isSequenceInvalid when sequence is negative', () => {
               store.lookupSequence.set('-1');
               expect(component.isSequenceInvalid()).toBeTrue();
          });

          it('should return true for isSequenceInvalid when sequence is zero', () => {
               store.lookupSequence.set('0');
               expect(component.isSequenceInvalid()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to store.lookupOwner changes', () => {
               store.lookupOwner.set('rOwner123');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowOwner');
               expect(input.value).toBe('rOwner123');
          });

          it('should react to store.lookupSequence changes', () => {
               store.lookupSequence.set('12345');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowSequence');
               expect(input.value).toBe('12345');
          });

          it('should react to loading changes', () => {
               component.loading.set(true);
               fixture.detectChanges();
               let btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Look up escrow'
               ) as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();

               component.loading.set(false);
               fixture.detectChanges();
               btn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.trim() === 'Look up escrow'
               ) as HTMLButtonElement;
               expect(btn.disabled).toBeFalse();
          });

          it('should react to ownerTouched changes', () => {
               component.ownerTouched.set(false);
               fixture.detectChanges();
               let input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowOwner');
               expect(input.getAttribute('aria-invalid')).toBe('false');

               component.ownerTouched.set(true);
               spyOn(component, 'isOwnerInvalid').and.returnValue(true);
               fixture.detectChanges();
               input = fixture.nativeElement.querySelector('#lookupEscrowOwner');
               expect(input.getAttribute('aria-invalid')).toBe('true');
          });

          it('should react to sequenceTouched changes', () => {
               component.sequenceTouched.set(false);
               fixture.detectChanges();
               let input: HTMLInputElement = fixture.nativeElement.querySelector('#lookupEscrowSequence');
               expect(input.getAttribute('aria-invalid')).toBe('false');

               component.sequenceTouched.set(true);
               spyOn(component, 'isSequenceInvalid').and.returnValue(true);
               fixture.detectChanges();
               input = fixture.nativeElement.querySelector('#lookupEscrowSequence');
               expect(input.getAttribute('aria-invalid')).toBe('true');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty store values', () => {
               store.lookupOwner.set('');
               store.lookupSequence.set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long owner address', () => {
               store.lookupOwner.set('r' + 'a'.repeat(200));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long sequence', () => {
               store.lookupSequence.set('9'.repeat(50));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle rapid loading toggles', () => {
               component.loading.set(true);
               fixture.detectChanges();
               component.loading.set(false);
               fixture.detectChanges();
               component.loading.set(true);
               fixture.detectChanges();
               component.loading.set(false);
               fixture.detectChanges();
               expect(component.loading()).toBeFalse();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
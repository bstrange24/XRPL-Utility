import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { By } from '@angular/platform-browser';

import { TrustlineFlagsComponent } from './trustline-flags.component';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineViewModelService } from '../../../../services/trustlines/trustline-view-model/trustline-view-model.service';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { provideIcons } from '@ng-icons/core';

describe('TrustlineFlagsComponent', () => {
     let component: TrustlineFlagsComponent;
     let fixture: ComponentFixture<TrustlineFlagsComponent>;
     let trustlineCurrencyServiceSpy: any;
     let trustlineViewModelServiceSpy: any;
     let themeServiceSpy: any;

     const mockSetFlags = [
          { key: 'tfFrozen', title: 'Freeze', hex: '0x0001', desc: 'Freeze the trustline', isClearFlag: false },
          { key: 'tfNoRipple', title: 'No Ripple', hex: '0x0002', desc: 'Disable rippling', isClearFlag: false },
     ];

     const mockClearFlags = [
          { key: 'tfFrozen', title: 'Freeze', hex: '0x0001', desc: 'Freeze the trustline', isClearFlag: true },
          { key: 'tfNoRipple', title: 'No Ripple', hex: '0x0002', desc: 'Disable rippling', isClearFlag: true },
     ];

     beforeEach(async () => {
          trustlineCurrencyServiceSpy = {
               setFlags: mockSetFlags,
               clearFlags: mockClearFlags,
               flags: signal({ tfFrozen: false, tfNoRipple: false }),
               toggleFlag: jasmine.createSpy('toggleFlag'),
               totalFlagsValue: signal(0),
               totalFlagsHex: signal('0x0000'),
          };

          trustlineViewModelServiceSpy = {
               activeTab: signal('setTrustline'),
          };

          themeServiceSpy = {
               darkMode$: of(false),
          };

          await TestBed.configureTestingModule({
               imports: [TrustlineFlagsComponent],
               providers: [provideNoopAnimations(), provideIcons({}), { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }, { provide: TrustlineCurrencyService, useValue: trustlineCurrencyServiceSpy }, { provide: TrustlineViewModelService, useValue: trustlineViewModelServiceSpy }, { provide: ThemeService, useValue: themeServiceSpy }],
          }).compileComponents();

          fixture = TestBed.createComponent(TrustlineFlagsComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should have trustlineCurrencyService injected', () => {
               expect(component.trustlineCurrencyService).toBe(trustlineCurrencyServiceSpy);
          });

          it('should have trustlineViewModelService injected', () => {
               expect(component.trustlineViewModelService).toBe(trustlineViewModelServiceSpy);
          });

          it('should show component when activeTab is setTrustline', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               expect(component.trustlineViewModelService.activeTab()).toBe('setTrustline');
          });

          it('should show component when activeTab is removeTrustline', () => {
               trustlineViewModelServiceSpy.activeTab.set('removeTrustline');
               fixture.detectChanges();
               expect(component.trustlineViewModelService.activeTab()).toBe('removeTrustline');
          });

          it('should not show component for other tabs', () => {
               trustlineViewModelServiceSpy.activeTab.set('otherTab');
               fixture.detectChanges();
               expect(component.trustlineViewModelService.activeTab()).toBe('otherTab');
          });

          it('should use setFlags when activeTab is setTrustline', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               expect(trustlineCurrencyServiceSpy.setFlags).toEqual(mockSetFlags);
          });

          it('should display flag information correctly', () => {
               const flag = trustlineCurrencyServiceSpy.setFlags[0];
               expect(flag.title).toBe('Freeze');
               expect(flag.hex).toBe('0x0001');
               expect(flag.desc).toBe('Freeze the trustline');
          });

          it('should use clearFlags when activeTab is removeTrustline', () => {
               trustlineViewModelServiceSpy.activeTab.set('removeTrustline');
               fixture.detectChanges();
               expect(trustlineCurrencyServiceSpy.clearFlags).toEqual(mockClearFlags);
          });

          it('should mark required flags for removal', () => {
               const flag = trustlineCurrencyServiceSpy.clearFlags[0];
               expect(flag.isClearFlag).toBeTrue();
          });

          it('should get flag state from flags signal', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               fixture.detectChanges();
               const flagState = trustlineCurrencyServiceSpy.flags();
               expect(flagState.tfFrozen).toBeTrue();
               expect(flagState.tfNoRipple).toBeFalse();
          });

          it('should show checkbox as checked when flag is enabled', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               expect(trustlineCurrencyServiceSpy.flags().tfFrozen).toBeTrue();
          });

          it('should show checkbox as unchecked when flag is disabled', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: false, tfNoRipple: false });
               expect(trustlineCurrencyServiceSpy.flags().tfFrozen).toBeFalse();
          });

          it('should call toggleFlag when checkbox is clicked for non-required flag', () => {
               trustlineCurrencyServiceSpy.toggleFlag('tfFrozen');
               expect(trustlineCurrencyServiceSpy.toggleFlag).toHaveBeenCalledWith('tfFrozen');
          });

          it('should not allow toggle for required flags on removeTrustline', () => {
               trustlineViewModelServiceSpy.activeTab.set('removeTrustline');
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               expect(trustlineCurrencyServiceSpy.toggleFlag).not.toHaveBeenCalled();
          });

          it('should display total flags value', () => {
               trustlineCurrencyServiceSpy.totalFlagsValue.set(3);
               trustlineCurrencyServiceSpy.totalFlagsHex.set('0x0003');
               fixture.detectChanges();
               expect(trustlineCurrencyServiceSpy.totalFlagsValue()).toBe(3);
               expect(trustlineCurrencyServiceSpy.totalFlagsHex()).toBe('0x0003');
          });

          it('should display 0 when no flags are set', () => {
               trustlineCurrencyServiceSpy.totalFlagsValue.set(0);
               trustlineCurrencyServiceSpy.totalFlagsHex.set('0x0000');
               fixture.detectChanges();
               expect(trustlineCurrencyServiceSpy.totalFlagsValue()).toBe(0);
               expect(trustlineCurrencyServiceSpy.totalFlagsHex()).toBe('0x0000');
          });

          it('should identify flags that are required for removal', () => {
               const requiredFlag = trustlineCurrencyServiceSpy.clearFlags[0];
               expect(requiredFlag.isClearFlag).toBeTrue();
          });

          it('should mark required flags as disabled', () => {
               trustlineViewModelServiceSpy.activeTab.set('removeTrustline');
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               expect(true).toBeTrue();
          });

          it('should show lock icon for required flags', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               expect(true).toBeTrue();
          });

          it('should show additional info for required flags', () => {
               const message = 'This flag must be enabled when removing the trustline.';
               expect(message).toBeTruthy();
          });

          it('should apply green styling when flag is enabled', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               expect(true).toBeTrue();
          });

          it('should apply amber styling for required flags on removal', () => {
               trustlineViewModelServiceSpy.activeTab.set('removeTrustline');
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               expect(true).toBeTrue();
          });

          it('should show checkmark for enabled non-required flags', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               expect(true).toBeTrue();
          });

          it('should handle empty setFlags array', () => {
               trustlineCurrencyServiceSpy.setFlags = [];
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               expect(trustlineCurrencyServiceSpy.setFlags).toEqual([]);
          });

          it('should handle empty clearFlags array', () => {
               trustlineCurrencyServiceSpy.clearFlags = [];
               trustlineViewModelServiceSpy.activeTab.set('removeTrustline');
               fixture.detectChanges();
               expect(trustlineCurrencyServiceSpy.clearFlags).toEqual([]);
          });

          it('should handle undefined flag state gracefully', () => {
               trustlineCurrencyServiceSpy.flags.set({});
               fixture.detectChanges();
               expect(trustlineCurrencyServiceSpy.flags()).toBeDefined();
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the card-section card-section--divided container when setTrustline', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.card-section.card-section--divided')).toBeTruthy();
          });

          it('should render the stack container', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.stack')).toBeTruthy();
          });

          it('should render the Trustline Flags heading', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Trustline Flags');
          });

          it('should render the flag lucide icon in the heading', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('lucide-icon[name="flag"]')).toBeTruthy();
          });

          it('should render the flag-selector-list container', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.flag-selector-list')).toBeTruthy();
          });

          it('should render one flag row per flag', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               const rows = fixture.nativeElement.querySelectorAll('.trustline-flag-row');
               expect(rows.length).toBe(mockSetFlags.length);
          });

          it('should render the Total Flags Value label', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Total Flags Value');
          });

          it('should render the total flags hex in parentheses', () => {
               trustlineCurrencyServiceSpy.totalFlagsValue.set(3);
               trustlineCurrencyServiceSpy.totalFlagsHex.set('0x0003');
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('(0x0003)');
          });
     });

     // ---------------------------------------------------------------------
     // activeTab guard
     // ---------------------------------------------------------------------

     describe('activeTab guard', () => {
          it('should render nothing when activeTab is not setTrustline or removeTrustline', () => {
               trustlineViewModelServiceSpy.activeTab.set('otherTab');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent.trim()).toBe('');
          });

          it('should render the content when activeTab is setTrustline', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Trustline Flags');
          });

          it('should render the content when activeTab is removeTrustline', () => {
               trustlineViewModelServiceSpy.activeTab.set('removeTrustline');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Trustline Flags');
          });

          it('should toggle content visibility when activeTab changes', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Trustline Flags');

               trustlineViewModelServiceSpy.activeTab.set('otherTab');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent.trim()).toBe('');

               trustlineViewModelServiceSpy.activeTab.set('removeTrustline');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Trustline Flags');
          });
     });

     // ---------------------------------------------------------------------
     // setTrustline flag rows
     // ---------------------------------------------------------------------

     describe('setTrustline flag rows', () => {
          beforeEach(() => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: false, tfNoRipple: false });
               fixture.detectChanges();
          });

          it('should render the flag title for each flag', () => {
               mockSetFlags.forEach(f => {
                    expect(fixture.nativeElement.textContent).toContain(f.title);
               });
          });

          it('should render the flag hex for each flag', () => {
               mockSetFlags.forEach(f => {
                    expect(fixture.nativeElement.textContent).toContain(f.hex);
               });
          });

          it('should render the flag description for each flag', () => {
               mockSetFlags.forEach(f => {
                    expect(fixture.nativeElement.textContent).toContain(f.desc);
               });
          });

          it('should render a checkbox for each flag', () => {
               const checkboxes = fixture.nativeElement.querySelectorAll('.trustline-flag-row input[type="checkbox"]');
               expect(checkboxes.length).toBe(mockSetFlags.length);
          });

          it('should not apply trustline-flag-orange class in setTrustline mode', () => {
               const rows = fixture.nativeElement.querySelectorAll('.trustline-flag-row');
               Array.from(rows).forEach((row: any) => {
                    expect(row.classList.contains('trustline-flag-orange')).toBeFalse();
               });
          });

          it('should not render the Required badge in setTrustline mode', () => {
               expect(fixture.nativeElement.textContent).not.toContain('Required');
          });

          it('should not render the required flag note in setTrustline mode', () => {
               expect(fixture.nativeElement.textContent).not.toContain('This flag must be enabled when removing the trustline.');
          });

          it('should not disable any checkboxes in setTrustline mode', () => {
               const checkboxes = fixture.nativeElement.querySelectorAll('.trustline-flag-row input[type="checkbox"]');
               Array.from(checkboxes).forEach((cb: any) => {
                    expect(cb.disabled).toBeFalse();
               });
          });

          it('should apply trustline-flag-enabled class when flag is enabled', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               fixture.detectChanges();
               const rows = fixture.nativeElement.querySelectorAll('.trustline-flag-row');
               expect(rows[0].classList.contains('trustline-flag-enabled')).toBeTrue();
               expect(rows[1].classList.contains('trustline-flag-enabled')).toBeFalse();
          });

          it('should set checkbox checked when flag is enabled', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               fixture.detectChanges();
               const checkboxes = fixture.nativeElement.querySelectorAll('.trustline-flag-row input[type="checkbox"]');
               expect((checkboxes[0] as HTMLInputElement).checked).toBeTrue();
               expect((checkboxes[1] as HTMLInputElement).checked).toBeFalse();
          });

          it('should call toggleFlag when a checkbox changes', () => {
               const checkboxes = fixture.nativeElement.querySelectorAll('.trustline-flag-row input[type="checkbox"]');
               const firstCheckbox = checkboxes[0] as HTMLInputElement;
               firstCheckbox.checked = true;
               firstCheckbox.dispatchEvent(new Event('change'));
               expect(trustlineCurrencyServiceSpy.toggleFlag).toHaveBeenCalledWith('tfFrozen');
          });

          it('should call toggleFlag for the second flag', () => {
               const checkboxes = fixture.nativeElement.querySelectorAll('.trustline-flag-row input[type="checkbox"]');
               const secondCheckbox = checkboxes[1] as HTMLInputElement;
               secondCheckbox.checked = true;
               secondCheckbox.dispatchEvent(new Event('change'));
               expect(trustlineCurrencyServiceSpy.toggleFlag).toHaveBeenCalledWith('tfNoRipple');
          });
     });

     // ---------------------------------------------------------------------
     // removeTrustline flag rows
     // ---------------------------------------------------------------------

     describe('removeTrustline flag rows', () => {
          beforeEach(() => {
               trustlineViewModelServiceSpy.activeTab.set('removeTrustline');
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: false, tfNoRipple: false });
               fixture.detectChanges();
          });

          it('should apply trustline-flag-orange class to each row', () => {
               const rows = fixture.nativeElement.querySelectorAll('.trustline-flag-row');
               Array.from(rows).forEach((row: any) => {
                    expect(row.classList.contains('trustline-flag-orange')).toBeTrue();
               });
          });

          it('should apply trustline-flag-required and trustline-flag-disabled classes when flag is enabled', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               fixture.detectChanges();
               const rows = fixture.nativeElement.querySelectorAll('.trustline-flag-row');
               expect(rows[0].classList.contains('trustline-flag-required')).toBeTrue();
               expect(rows[0].classList.contains('trustline-flag-disabled')).toBeTrue();
          });

          it('should not apply trustline-flag-required when flag is disabled', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: false, tfNoRipple: false });
               fixture.detectChanges();
               const rows = fixture.nativeElement.querySelectorAll('.trustline-flag-row');
               expect(rows[0].classList.contains('trustline-flag-required')).toBeFalse();
          });

          it('should apply trustline-remove-checked class when flag is enabled', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               fixture.detectChanges();
               const rows = fixture.nativeElement.querySelectorAll('.trustline-flag-row');
               expect(rows[0].classList.contains('trustline-remove-checked')).toBeTrue();
          });

          it('should render the Required badge for required flags', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Required');
          });

          it('should render the required flag note for required flags', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('This flag must be enabled when removing the trustline.');
          });

          it('should disable the checkbox for required flags', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               fixture.detectChanges();
               const checkboxes = fixture.nativeElement.querySelectorAll('.trustline-flag-row input[type="checkbox"]');
               expect((checkboxes[0] as HTMLInputElement).disabled).toBeTrue();
          });

          it('should not disable the checkbox for non-required flags', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               fixture.detectChanges();
               const checkboxes = fixture.nativeElement.querySelectorAll('.trustline-flag-row input[type="checkbox"]');
               expect((checkboxes[1] as HTMLInputElement).disabled).toBeFalse();
          });

          it('should not call toggleFlag when a disabled checkbox changes', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               fixture.detectChanges();
               const checkboxes = fixture.nativeElement.querySelectorAll('.trustline-flag-row input[type="checkbox"]');
               const disabledCheckbox = checkboxes[0] as HTMLInputElement;
               disabledCheckbox.dispatchEvent(new Event('change'));
               expect(trustlineCurrencyServiceSpy.toggleFlag).not.toHaveBeenCalled();
          });

          it('should call toggleFlag when a non-required checkbox changes', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               fixture.detectChanges();
               const checkboxes = fixture.nativeElement.querySelectorAll('.trustline-flag-row input[type="checkbox"]');
               const enabledCheckbox = checkboxes[1] as HTMLInputElement;
               enabledCheckbox.checked = true;
               enabledCheckbox.dispatchEvent(new Event('change'));
               expect(trustlineCurrencyServiceSpy.toggleFlag).toHaveBeenCalledWith('tfNoRipple');
          });

          it('should apply trustline-flag-enabled class for enabled non-required flags', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: true });
               fixture.detectChanges();
               const rows = fixture.nativeElement.querySelectorAll('.trustline-flag-row');
               // Both are required (enabled + isClearFlag), so neither should have trustline-flag-enabled
               expect(rows[0].classList.contains('trustline-flag-enabled')).toBeFalse();
               expect(rows[1].classList.contains('trustline-flag-enabled')).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Total flags display
     // ---------------------------------------------------------------------

     describe('Total flags display', () => {
          beforeEach(() => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
          });

          it('should display the totalFlagsValue', () => {
               trustlineCurrencyServiceSpy.totalFlagsValue.set(5);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('5');
          });

          it('should display the totalFlagsHex in parentheses', () => {
               trustlineCurrencyServiceSpy.totalFlagsHex.set('0x0005');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('(0x0005)');
          });

          it('should display 0 and 0x0000 when no flags are set', () => {
               trustlineCurrencyServiceSpy.totalFlagsValue.set(0);
               trustlineCurrencyServiceSpy.totalFlagsHex.set('0x0000');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('0');
               expect(fixture.nativeElement.textContent).toContain('(0x0000)');
          });

          it('should react to totalFlagsValue changes', () => {
               trustlineCurrencyServiceSpy.totalFlagsValue.set(1);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('1');

               trustlineCurrencyServiceSpy.totalFlagsValue.set(7);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('7');
          });

          it('should react to totalFlagsHex changes', () => {
               trustlineCurrencyServiceSpy.totalFlagsHex.set('0x0001');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('(0x0001)');

               trustlineCurrencyServiceSpy.totalFlagsHex.set('0x0007');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('(0x0007)');
          });
     });

     // ---------------------------------------------------------------------
     // ThemeService integration
     // ---------------------------------------------------------------------

     describe('ThemeService integration', () => {
          it('should expose isDark signal', () => {
               expect(component.isDark).toBeDefined();
          });

          it('should reflect darkMode$ value', () => {
               expect(component.isDark()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to flags signal changes', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: false, tfNoRipple: false });
               fixture.detectChanges();
               let checkboxes = fixture.nativeElement.querySelectorAll('.trustline-flag-row input[type="checkbox"]');
               expect((checkboxes[0] as HTMLInputElement).checked).toBeFalse();

               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               fixture.detectChanges();
               checkboxes = fixture.nativeElement.querySelectorAll('.trustline-flag-row input[type="checkbox"]');
               expect((checkboxes[0] as HTMLInputElement).checked).toBeTrue();
          });

          it('should react to activeTab changes between setTrustline and removeTrustline', () => {
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Required');

               trustlineViewModelServiceSpy.activeTab.set('removeTrustline');
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: true, tfNoRipple: false });
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Required');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty setFlags array', () => {
               trustlineCurrencyServiceSpy.setFlags = [];
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle empty clearFlags array', () => {
               trustlineCurrencyServiceSpy.clearFlags = [];
               trustlineViewModelServiceSpy.activeTab.set('removeTrustline');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle empty flags object', () => {
               trustlineCurrencyServiceSpy.flags.set({});
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle undefined flag state', () => {
               trustlineCurrencyServiceSpy.flags.set({ tfFrozen: undefined, tfNoRipple: undefined });
               trustlineViewModelServiceSpy.activeTab.set('setTrustline');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

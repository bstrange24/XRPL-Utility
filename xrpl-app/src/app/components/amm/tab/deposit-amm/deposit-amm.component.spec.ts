import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { DepositAmmComponent } from './deposit-amm.component';
import { AmmStoreService } from '../../../../services/amm/amm-store/amm-store.service';
import { AmmUtilsService } from '../../../../services/amm/amm-utils/amm-utils.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroArrowsRightLeft, heroBanknotes, heroQuestionMarkCircle } from '@ng-icons/heroicons/outline';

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

/* ==================== MOCK SERVICES ==================== */

class MockAmmStore {
     lpTokenBalance = signal('0');
}

class MockAmmUtils {
     depositOptions = signal({
          bothPools: true,
          firstPoolOnly: false,
          secondPoolOnly: false,
     });
}

/* ==================== TEST SUITE ==================== */

describe('DepositAmmComponent', () => {
     let component: DepositAmmComponent;
     let fixture: ComponentFixture<DepositAmmComponent>;
     let store: MockAmmStore;
     let ammUtils: MockAmmUtils;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [DepositAmmComponent, FormsModule, NgIcon],
               providers: [{ provide: AmmStoreService, useClass: MockAmmStore }, { provide: AmmUtilsService, useClass: MockAmmUtils }, { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }, provideIcons({ heroArrowsRightLeft, heroBanknotes, heroQuestionMarkCircle })],
          })
               .overrideComponent(DepositAmmComponent, {
                    set: {
                         imports: [StubFieldHelperComponent, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(DepositAmmComponent);
          component = fixture.componentInstance;
          store = TestBed.inject(AmmStoreService) as any;
          ammUtils = TestBed.inject(AmmUtilsService) as any;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the stack container', () => {
               expect(fixture.nativeElement.querySelector('.stack')).toBeTruthy();
          });

          it('should render the side-by-side-fields container', () => {
               expect(fixture.nativeElement.querySelector('.side-by-side-fields')).toBeTruthy();
          });

          it('should render two stack containers (outer + inner)', () => {
               const stacks = fixture.nativeElement.querySelectorAll('.stack');
               expect(stacks.length).toBeGreaterThanOrEqual(2);
          });

          it('should render the field-label container', () => {
               expect(fixture.nativeElement.querySelector('.field-label')).toBeTruthy();
          });

          it('should render the Deposit Strategy label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="depositStrategy"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Deposit Strategy');
          });

          it('should render the deposit strategy description', () => {
               expect(fixture.nativeElement.textContent).toContain('Choose which side(s) of the pool to deposit into.');
          });
     });

     // ---------------------------------------------------------------------
     // LP Token Balance field
     // ---------------------------------------------------------------------

     describe('LP Token Balance field', () => {
          it('should render the LP Token Balance label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="lpTokenBalance"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('LP Token Balance');
          });

          it('should render the LP Token Balance description', () => {
               expect(fixture.nativeElement.textContent).toContain('Your current LP token balance in this pool');
          });

          it('should render the LP Token Balance helper toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               expect(buttons.length).toBeGreaterThanOrEqual(1);
               expect(buttons[0].querySelector('ng-icon[name="heroQuestionMarkCircle"]')).toBeTruthy();
          });

          it('should call toggleLpTokenBalanceHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleLpTokenBalanceHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               (buttons[0] as HTMLButtonElement).click();
               expect(component.toggleLpTokenBalanceHelper).toHaveBeenCalled();
          });

          it('should render the lpTokenBalance in the readonly input', () => {
               store.lpTokenBalance.set('123.45');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-disabled');
               expect(input.value).toBe('123.45');
               expect(input.readOnly).toBeTrue();
          });

          it('should fall back to "0" when lpTokenBalance is empty', () => {
               store.lpTokenBalance.set('');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-disabled');
               expect(input.value).toBe('0');
          });

          it('should pass title "LP Token Balance" to the field-helper', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.title).toBe('LP Token Balance');
          });

          it('should pass showLpTokenBalanceHelperItems to the field-helper items', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.items).toBe(component.showLpTokenBalanceHelperItems);
          });

          it('should pass showLpTokenBalanceHelper to the field-helper show input', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showLpTokenBalanceHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showLpTokenBalanceHelper', () => {
               const before = component.showLpTokenBalanceHelper();
               component.toggleLpTokenBalanceHelper();
               expect(component.showLpTokenBalanceHelper()).toBe(!before);
          });

          it('should toggle back to false on second call', () => {
               const before = component.showLpTokenBalanceHelper();
               component.toggleLpTokenBalanceHelper();
               component.toggleLpTokenBalanceHelper();
               expect(component.showLpTokenBalanceHelper()).toBe(before);
          });

          it('should reflect showLpTokenBalanceHelper in the field-helper show input after toggle', () => {
               component.toggleLpTokenBalanceHelper();
               fixture.detectChanges();
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showLpTokenBalanceHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Deposit strategy radio group
     // ---------------------------------------------------------------------

     describe('Deposit strategy radio group', () => {
          it('should render three deposit option cards', () => {
               const cards = fixture.nativeElement.querySelectorAll('.amm-deposit-option');
               expect(cards.length).toBe(3);
          });

          it('should render the Both Pools option label', () => {
               expect(fixture.nativeElement.textContent).toContain('Both Pools');
          });

          it('should render the Asset 1 Only option label', () => {
               expect(fixture.nativeElement.textContent).toContain('Asset 1 Only');
          });

          it('should render the Asset 2 Only option label', () => {
               expect(fixture.nativeElement.textContent).toContain('Asset 2 Only');
          });

          it('should render the Both Pools description', () => {
               expect(fixture.nativeElement.textContent).toContain('Deposit proportionally to both assets');
          });

          it('should render the Asset 1 Only description', () => {
               expect(fixture.nativeElement.textContent).toContain('Deposit only the first asset');
          });

          it('should render the Asset 2 Only description', () => {
               expect(fixture.nativeElement.textContent).toContain('Deposit only the second asset');
          });

          it('should render three radio inputs', () => {
               const radios = fixture.nativeElement.querySelectorAll('input[name="depositStrategy"]');
               expect(radios.length).toBe(3);
          });

          it('should render the bothPools radio input with value bothPools', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="depositStrategy"][value="bothPools"]');
               expect(input).toBeTruthy();
          });

          it('should render the firstPoolOnly radio input with value firstPoolOnly', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="depositStrategy"][value="firstPoolOnly"]');
               expect(input).toBeTruthy();
          });

          it('should render the secondPoolOnly radio input with value secondPoolOnly', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="depositStrategy"][value="secondPoolOnly"]');
               expect(input).toBeTruthy();
          });

          it('should check the bothPools radio when bothPools is selected', () => {
               ammUtils.depositOptions.set({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="bothPools"]');
               expect(input.checked).toBeTrue();
          });

          it('should check the firstPoolOnly radio when firstPoolOnly is selected', () => {
               ammUtils.depositOptions.set({
                    bothPools: false,
                    firstPoolOnly: true,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="firstPoolOnly"]');
               expect(input.checked).toBeTrue();
          });

          it('should check the secondPoolOnly radio when secondPoolOnly is selected', () => {
               ammUtils.depositOptions.set({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               });
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="secondPoolOnly"]');
               expect(input.checked).toBeTrue();
          });

          it('should call selectDepositOption("bothPools") when the bothPools radio changes', () => {
               spyOn(component, 'selectDepositOption');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="bothPools"]');
               input.checked = true;
               input.dispatchEvent(new Event('change'));
               expect(component.selectDepositOption).toHaveBeenCalledWith('bothPools');
          });

          it('should call selectDepositOption("firstPoolOnly") when the firstPoolOnly radio changes', () => {
               spyOn(component, 'selectDepositOption');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="firstPoolOnly"]');
               input.checked = true;
               input.dispatchEvent(new Event('change'));
               expect(component.selectDepositOption).toHaveBeenCalledWith('firstPoolOnly');
          });

          it('should call selectDepositOption("secondPoolOnly") when the secondPoolOnly radio changes', () => {
               spyOn(component, 'selectDepositOption');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="secondPoolOnly"]');
               input.checked = true;
               input.dispatchEvent(new Event('change'));
               expect(component.selectDepositOption).toHaveBeenCalledWith('secondPoolOnly');
          });

          it('should apply amm-deposit-selected class to bothPools card when bothPools is selected', () => {
               ammUtils.depositOptions.set({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('.amm-deposit-option');
               expect(cards[0].classList.contains('amm-deposit-selected')).toBeTrue();
               expect(cards[1].classList.contains('amm-deposit-selected')).toBeFalse();
               expect(cards[2].classList.contains('amm-deposit-selected')).toBeFalse();
          });

          it('should apply amm-deposit-selected class to firstPoolOnly card when firstPoolOnly is selected', () => {
               ammUtils.depositOptions.set({
                    bothPools: false,
                    firstPoolOnly: true,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('.amm-deposit-option');
               expect(cards[0].classList.contains('amm-deposit-selected')).toBeFalse();
               expect(cards[1].classList.contains('amm-deposit-selected')).toBeTrue();
               expect(cards[2].classList.contains('amm-deposit-selected')).toBeFalse();
          });

          it('should apply amm-deposit-selected class to secondPoolOnly card when secondPoolOnly is selected', () => {
               ammUtils.depositOptions.set({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               });
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('.amm-deposit-option');
               expect(cards[0].classList.contains('amm-deposit-selected')).toBeFalse();
               expect(cards[1].classList.contains('amm-deposit-selected')).toBeFalse();
               expect(cards[2].classList.contains('amm-deposit-selected')).toBeTrue();
          });

          it('should apply text-green-600 class to the Both Pools icon when bothPools is selected', () => {
               ammUtils.depositOptions.set({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroArrowsRightLeft"]');
               expect(icons[0].classList.contains('text-green-600')).toBeTrue();
          });

          it('should not apply text-green-600 class to the Both Pools icon when bothPools is not selected', () => {
               ammUtils.depositOptions.set({
                    bothPools: false,
                    firstPoolOnly: true,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroArrowsRightLeft"]');
               expect(icons[0].classList.contains('text-green-600')).toBeFalse();
          });

          it('should apply text-green-600 class to the Asset 1 Only icon when firstPoolOnly is selected', () => {
               ammUtils.depositOptions.set({
                    bothPools: false,
                    firstPoolOnly: true,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroBanknotes"]');
               expect(icons[0].classList.contains('text-green-600')).toBeTrue();
               expect(icons[1].classList.contains('text-green-600')).toBeFalse();
          });

          it('should apply text-green-600 class to the Asset 2 Only icon when secondPoolOnly is selected', () => {
               ammUtils.depositOptions.set({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               });
               fixture.detectChanges();
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroBanknotes"]');
               expect(icons[0].classList.contains('text-green-600')).toBeFalse();
               expect(icons[1].classList.contains('text-green-600')).toBeTrue();
          });

          it('should render the heroArrowsRightLeft icon for Both Pools', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroArrowsRightLeft"]');
               expect(icon).toBeTruthy();
          });

          it('should render two heroBanknotes icons for Asset 1 Only and Asset 2 Only', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroBanknotes"]');
               expect(icons.length).toBe(2);
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to lpTokenBalance changes', () => {
               store.lpTokenBalance.set('100');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('input.input-disabled') as HTMLInputElement).value).toBe('100');

               store.lpTokenBalance.set('200');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('input.input-disabled') as HTMLInputElement).value).toBe('200');
          });

          it('should react to depositOptions signal changes', () => {
               ammUtils.depositOptions.set({
                    bothPools: false,
                    firstPoolOnly: true,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               let cards = fixture.nativeElement.querySelectorAll('.amm-deposit-option');
               expect(cards[1].classList.contains('amm-deposit-selected')).toBeTrue();

               ammUtils.depositOptions.set({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               });
               fixture.detectChanges();
               cards = fixture.nativeElement.querySelectorAll('.amm-deposit-option');
               expect(cards[2].classList.contains('amm-deposit-selected')).toBeTrue();
          });

          it('should update radio checked states when depositOptions changes', () => {
               ammUtils.depositOptions.set({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               });
               fixture.detectChanges();
               const bothRadio: HTMLInputElement = fixture.nativeElement.querySelector('input[value="bothPools"]');
               const secondRadio: HTMLInputElement = fixture.nativeElement.querySelector('input[value="secondPoolOnly"]');
               expect(bothRadio.checked).toBeFalse();
               expect(secondRadio.checked).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should not throw when lpTokenBalance is empty', () => {
               store.lpTokenBalance.set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle decimal lpTokenBalance', () => {
               store.lpTokenBalance.set('0.0001');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('input.input-disabled') as HTMLInputElement).value).toBe('0.0001');
          });

          it('should handle very large lpTokenBalance', () => {
               store.lpTokenBalance.set('999999999999.99999999');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('input.input-disabled') as HTMLInputElement).value).toBe('999999999999.99999999');
          });

          it('should handle all deposit options false', () => {
               ammUtils.depositOptions.set({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('.amm-deposit-option');
               expect(cards[0].classList.contains('amm-deposit-selected')).toBeFalse();
               expect(cards[1].classList.contains('amm-deposit-selected')).toBeFalse();
               expect(cards[2].classList.contains('amm-deposit-selected')).toBeFalse();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

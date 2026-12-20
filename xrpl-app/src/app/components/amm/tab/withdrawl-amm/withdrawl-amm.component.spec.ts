import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { WithdrawlAmmComponent } from './withdrawl-amm.component';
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
     withdrawlLpTokenFromPoolField = signal('');
     setField = jasmine.createSpy('setField');
}

class MockAmmUtils {
     withdrawOptions = signal({
          bothPools: true,
          firstPoolOnly: false,
          secondPoolOnly: false,
     });
}

/* ==================== TEST SUITE ==================== */

describe('WithdrawlAmmComponent', () => {
     let component: WithdrawlAmmComponent;
     let fixture: ComponentFixture<WithdrawlAmmComponent>;
     let store: MockAmmStore;
     let ammUtils: MockAmmUtils;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [WithdrawlAmmComponent, FormsModule, NgIcon],
               providers: [{ provide: AmmStoreService, useClass: MockAmmStore }, { provide: AmmUtilsService, useClass: MockAmmUtils }, { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }, provideIcons({ heroArrowsRightLeft, heroBanknotes, heroQuestionMarkCircle })],
          })
               .overrideComponent(WithdrawlAmmComponent, {
                    set: {
                         imports: [StubFieldHelperComponent, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(WithdrawlAmmComponent);
          component = fixture.componentInstance;
          store = TestBed.inject(AmmStoreService) as any;
          ammUtils = TestBed.inject(AmmUtilsService) as any;
          fixture.detectChanges();
     });

     afterEach(() => {
          store.setField.calls.reset();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the outer stack container', () => {
               expect(fixture.nativeElement.querySelector('.stack')).toBeTruthy();
          });

          it('should render the side-by-side-fields container', () => {
               expect(fixture.nativeElement.querySelector('.side-by-side-fields')).toBeTruthy();
          });

          it('should render two stack containers', () => {
               const stacks = fixture.nativeElement.querySelectorAll('.stack');
               expect(stacks.length).toBeGreaterThanOrEqual(2);
          });

          it('should render two field-label containers', () => {
               const labels = fixture.nativeElement.querySelectorAll('.field-label');
               expect(labels.length).toBe(2);
          });

          it('should render the Withdrawal Strategy label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="lpWithdrawlStrategy"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Withdrawal Strategy');
          });

          it('should render the withdrawal strategy description', () => {
               expect(fixture.nativeElement.textContent).toContain('Choose which asset(s) to receive from the pool.');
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

          it('should pass title "LP Token Balance" to the first field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.title).toBe('LP Token Balance');
          });

          it('should pass showLpTokenBalanceHelperItems to the first field-helper items', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.items).toBe(component.showLpTokenBalanceHelperItems);
          });

          it('should pass showLpTokenBalanceHelper to the first field-helper show input', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.show).toBe(component.showLpTokenBalanceHelper());
          });
     });

     // ---------------------------------------------------------------------
     // LP Tokens to Withdraw field
     // ---------------------------------------------------------------------

     describe('LP Tokens to Withdraw field', () => {
          it('should render the LP Tokens to Withdraw label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="lpTokenToBurn"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('LP Tokens to Withdraw');
          });

          it('should render the LP Tokens to Withdraw description', () => {
               expect(fixture.nativeElement.textContent).toContain('Number of LP tokens to burn for withdrawal');
          });

          it('should render the LP Tokens to Withdraw helper toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               expect(buttons.length).toBeGreaterThanOrEqual(2);
               expect(buttons[1].querySelector('ng-icon[name="heroQuestionMarkCircle"]')).toBeTruthy();
          });

          it('should call toggleLpWithdrawHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleLpWithdrawHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               (buttons[1] as HTMLButtonElement).click();
               expect(component.toggleLpWithdrawHelper).toHaveBeenCalled();
          });

          it('should render the LP Tokens to Withdraw input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('Enter amount to withdraw');
               expect(input.getAttribute('inputmode')).toBe('decimal');
          });

          it('should bind withdrawlLpTokenFromPoolField to the input', () => {
               store.withdrawlLpTokenFromPoolField.set('42');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base');
               expect(input.value).toBe('42');
          });

          it('should call setField("withdrawlLpTokenFromPoolField", ...) on input change', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base');
               input.value = '10';
               input.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('withdrawlLpTokenFromPoolField', '10');
          });

          it('should not render the invalid withdraw error when value is valid', () => {
               store.withdrawlLpTokenFromPoolField.set('5');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('LP Tokens to Withdraw must be a positive number.');
          });

          it('should render the invalid withdraw error when value is invalid', () => {
               store.withdrawlLpTokenFromPoolField.set('-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('LP Tokens to Withdraw must be a positive number.');
          });

          it('should apply border-red-500 to the input when invalid', () => {
               store.withdrawlLpTokenFromPoolField.set('-1');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base');
               expect(input.classList.contains('border-red-500')).toBeTrue();
          });

          it('should not apply border-red-500 to the input when valid', () => {
               store.withdrawlLpTokenFromPoolField.set('5');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base');
               expect(input.classList.contains('border-red-500')).toBeFalse();
          });

          it('should pass title "LP Token Withdrawal" to the second field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.title).toBe('LP Token Withdrawal');
          });

          it('should pass showLpTokenBalanceHelperItems to the second field-helper items', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.items).toBe(component.showLpTokenBalanceHelperItems);
          });

          it('should pass showLpWithdrawHelper to the second field-helper show input', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.show).toBe(component.showLpWithdrawHelper());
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

          it('should toggle showLpWithdrawHelper', () => {
               const before = component.showLpWithdrawHelper();
               component.toggleLpWithdrawHelper();
               expect(component.showLpWithdrawHelper()).toBe(!before);
          });

          it('should toggle helpers independently', () => {
               const before2 = component.showLpWithdrawHelper();
               component.toggleLpTokenBalanceHelper();
               expect(component.showLpWithdrawHelper()).toBe(before2);
          });

          it('should reflect showLpTokenBalanceHelper in the field-helper after toggle', () => {
               component.toggleLpTokenBalanceHelper();
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.show).toBe(component.showLpTokenBalanceHelper());
          });

          it('should reflect showLpWithdrawHelper in the field-helper after toggle', () => {
               component.toggleLpWithdrawHelper();
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.show).toBe(component.showLpWithdrawHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Withdrawal strategy radio group
     // ---------------------------------------------------------------------

     describe('Withdrawal strategy radio group', () => {
          it('should render three withdrawal option cards', () => {
               const cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               expect(cards.length).toBe(3);
          });

          it('should render the Both Assets option label', () => {
               expect(fixture.nativeElement.textContent).toContain('Both Assets');
          });

          it('should render the Asset 1 Only option label', () => {
               expect(fixture.nativeElement.textContent).toContain('Asset 1 Only');
          });

          it('should render the Asset 2 Only option label', () => {
               expect(fixture.nativeElement.textContent).toContain('Asset 2 Only');
          });

          it('should render the Both Assets description', () => {
               expect(fixture.nativeElement.textContent).toContain('Receive proportionally from both assets');
          });

          it('should render the Asset 1 Only description', () => {
               expect(fixture.nativeElement.textContent).toContain('Receive only the first asset');
          });

          it('should render the Asset 2 Only description', () => {
               expect(fixture.nativeElement.textContent).toContain('Receive only the second asset');
          });

          it('should render three radio inputs', () => {
               const radios = fixture.nativeElement.querySelectorAll('input[name="withdrawStrategy"]');
               expect(radios.length).toBe(3);
          });

          it('should render the bothPools radio input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="withdrawStrategy"][value="bothPools"]');
               expect(input).toBeTruthy();
          });

          it('should render the firstPoolOnly radio input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="withdrawStrategy"][value="firstPoolOnly"]');
               expect(input).toBeTruthy();
          });

          it('should render the secondPoolOnly radio input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="withdrawStrategy"][value="secondPoolOnly"]');
               expect(input).toBeTruthy();
          });

          it('should check the bothPools radio when bothPools is selected', () => {
               ammUtils.withdrawOptions.set({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="bothPools"]');
               expect(input.checked).toBeTrue();
          });

          it('should check the firstPoolOnly radio when firstPoolOnly is selected', () => {
               ammUtils.withdrawOptions.set({
                    bothPools: false,
                    firstPoolOnly: true,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="firstPoolOnly"]');
               expect(input.checked).toBeTrue();
          });

          it('should check the secondPoolOnly radio when secondPoolOnly is selected', () => {
               ammUtils.withdrawOptions.set({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               });
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="secondPoolOnly"]');
               expect(input.checked).toBeTrue();
          });

          it('should call selectWithdrawOption("bothPools") when the bothPools radio changes', () => {
               spyOn(component, 'selectWithdrawOption');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="bothPools"]');
               input.checked = true;
               input.dispatchEvent(new Event('change'));
               expect(component.selectWithdrawOption).toHaveBeenCalledWith('bothPools');
          });

          it('should call selectWithdrawOption("firstPoolOnly") when the firstPoolOnly radio changes', () => {
               spyOn(component, 'selectWithdrawOption');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="firstPoolOnly"]');
               input.checked = true;
               input.dispatchEvent(new Event('change'));
               expect(component.selectWithdrawOption).toHaveBeenCalledWith('firstPoolOnly');
          });

          it('should call selectWithdrawOption("secondPoolOnly") when the secondPoolOnly radio changes', () => {
               spyOn(component, 'selectWithdrawOption');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="secondPoolOnly"]');
               input.checked = true;
               input.dispatchEvent(new Event('change'));
               expect(component.selectWithdrawOption).toHaveBeenCalledWith('secondPoolOnly');
          });

          it('should apply border-green-500 and bg-green-50 classes to the bothPools card when selected', () => {
               ammUtils.withdrawOptions.set({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               expect(cards[0].classList.contains('border-green-500')).toBeTrue();
               expect(cards[0].classList.contains('bg-green-50')).toBeTrue();
               expect(cards[1].classList.contains('border-green-500')).toBeFalse();
               expect(cards[2].classList.contains('border-green-500')).toBeFalse();
          });

          it('should apply border-green-500 and bg-green-50 classes to the firstPoolOnly card when selected', () => {
               ammUtils.withdrawOptions.set({
                    bothPools: false,
                    firstPoolOnly: true,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               expect(cards[0].classList.contains('border-green-500')).toBeFalse();
               expect(cards[1].classList.contains('border-green-500')).toBeTrue();
               expect(cards[1].classList.contains('bg-green-50')).toBeTrue();
               expect(cards[2].classList.contains('border-green-500')).toBeFalse();
          });

          it('should apply border-green-500 and bg-green-50 classes to the secondPoolOnly card when selected', () => {
               ammUtils.withdrawOptions.set({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               });
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               expect(cards[0].classList.contains('border-green-500')).toBeFalse();
               expect(cards[1].classList.contains('border-green-500')).toBeFalse();
               expect(cards[2].classList.contains('border-green-500')).toBeTrue();
               expect(cards[2].classList.contains('bg-green-50')).toBeTrue();
          });

          it('should apply border-green-500 to the radio ring when bothPools is selected', () => {
               ammUtils.withdrawOptions.set({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const rings = fixture.nativeElement.querySelectorAll('.border-green-500');
               expect(rings.length).toBeGreaterThanOrEqual(1);
          });

          it('should apply scale-100 to the radio dot when bothPools is selected', () => {
               ammUtils.withdrawOptions.set({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelectorAll('.scale-100').length).toBeGreaterThanOrEqual(1);
          });

          it('should apply scale-0 to the radio dot when bothPools is not selected', () => {
               ammUtils.withdrawOptions.set({
                    bothPools: false,
                    firstPoolOnly: true,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelectorAll('.scale-0').length).toBeGreaterThanOrEqual(1);
          });

          it('should apply text-green-600 class to the Both Assets icon when bothPools is selected', () => {
               ammUtils.withdrawOptions.set({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroArrowsRightLeft"]');
               expect(icons[0].classList.contains('text-green-600')).toBeTrue();
          });

          it('should apply text-green-600 class to the Asset 1 Only icon when firstPoolOnly is selected', () => {
               ammUtils.withdrawOptions.set({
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
               ammUtils.withdrawOptions.set({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               });
               fixture.detectChanges();
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroBanknotes"]');
               expect(icons[0].classList.contains('text-green-600')).toBeFalse();
               expect(icons[1].classList.contains('text-green-600')).toBeTrue();
          });

          it('should render the heroArrowsRightLeft icon for Both Assets', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroArrowsRightLeft"]');
               expect(icon).toBeTruthy();
          });

          it('should render two heroBanknotes icons for Asset 1 Only and Asset 2 Only', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroBanknotes"]');
               expect(icons.length).toBe(2);
          });
     });

     // ---------------------------------------------------------------------
     // isInvalidWithdrawAmount
     // ---------------------------------------------------------------------

     describe('isInvalidWithdrawAmount', () => {
          it('should treat empty string as invalid', () => {
               store.withdrawlLpTokenFromPoolField.set('');
               expect(component.isInvalidWithdrawAmount()).toBeTrue();
          });

          it('should treat non-numeric string as invalid', () => {
               store.withdrawlLpTokenFromPoolField.set('abc');
               expect(component.isInvalidWithdrawAmount()).toBeTrue();
          });

          it('should treat negative number as invalid', () => {
               store.withdrawlLpTokenFromPoolField.set('-1');
               expect(component.isInvalidWithdrawAmount()).toBeTrue();
          });

          it('should treat zero as invalid', () => {
               store.withdrawlLpTokenFromPoolField.set('0');
               expect(component.isInvalidWithdrawAmount()).toBeTrue();
          });

          it('should treat positive number as valid', () => {
               store.withdrawlLpTokenFromPoolField.set('5');
               expect(component.isInvalidWithdrawAmount()).toBeFalse();
          });

          it('should treat positive decimal as valid', () => {
               store.withdrawlLpTokenFromPoolField.set('0.25');
               expect(component.isInvalidWithdrawAmount()).toBeFalse();
          });

          it('should treat whitespace-only input as invalid', () => {
               store.withdrawlLpTokenFromPoolField.set('   ');
               expect(component.isInvalidWithdrawAmount()).toBeTrue();
          });

          it('should treat "Infinity" as invalid', () => {
               store.withdrawlLpTokenFromPoolField.set('Infinity');
               expect(component.isInvalidWithdrawAmount()).toBeTrue();
          });

          it('should treat "NaN" as invalid', () => {
               store.withdrawlLpTokenFromPoolField.set('NaN');
               expect(component.isInvalidWithdrawAmount()).toBeTrue();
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

          it('should react to withdrawlLpTokenFromPoolField changes', () => {
               store.withdrawlLpTokenFromPoolField.set('10');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('input.input-base') as HTMLInputElement).value).toBe('10');

               store.withdrawlLpTokenFromPoolField.set('20');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('input.input-base') as HTMLInputElement).value).toBe('20');
          });

          it('should react to withdrawOptions signal changes', () => {
               ammUtils.withdrawOptions.set({
                    bothPools: false,
                    firstPoolOnly: true,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               let cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               expect(cards[1].classList.contains('border-green-500')).toBeTrue();

               ammUtils.withdrawOptions.set({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               });
               fixture.detectChanges();
               cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               expect(cards[2].classList.contains('border-green-500')).toBeTrue();
          });

          it('should update radio checked states when withdrawOptions changes', () => {
               ammUtils.withdrawOptions.set({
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
          it('should not throw when lpTokenBalance and withdraw field are empty', () => {
               store.lpTokenBalance.set('');
               store.withdrawlLpTokenFromPoolField.set('');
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

          it('should handle all withdraw options false', () => {
               ammUtils.withdrawOptions.set({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
               fixture.detectChanges();
               const cards = fixture.nativeElement.querySelectorAll('label.group.relative');
               expect(cards[0].classList.contains('border-green-500')).toBeFalse();
               expect(cards[1].classList.contains('border-green-500')).toBeFalse();
               expect(cards[2].classList.contains('border-green-500')).toBeFalse();
          });

          it('should render the invalid withdraw error when the value is invalid and the valid error hidden when valid', () => {
               store.withdrawlLpTokenFromPoolField.set('-5');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('LP Tokens to Withdraw must be a positive number.');

               store.withdrawlLpTokenFromPoolField.set('5');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('LP Tokens to Withdraw must be a positive number.');
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

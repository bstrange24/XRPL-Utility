import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { AmmAmountFieldsComponent } from './amm-amount-fields.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { AmmTransactionViewModelService } from '../../../../services/amm/amm-transaction-view-model/amm-transaction-view-model.service';
import { AmmStoreService } from '../../../../services/amm/amm-store/amm-store.service';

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

class MockAmmViewModel {
     activeTab = signal<'addLiquidity' | 'swapViaAMM' | 'removeLiquidity'>('addLiquidity');
}

class MockAmmStore {
     weWantAmount = signal('');
     weSpendAmount = signal('');
     setField = jasmine.createSpy('setField');
}

/* ==================== TEST SUITE ==================== */

describe('AmmAmountFieldsComponent', () => {
     let component: AmmAmountFieldsComponent;
     let fixture: ComponentFixture<AmmAmountFieldsComponent>;
     let viewModel: MockAmmViewModel;
     let store: MockAmmStore;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [AmmAmountFieldsComponent, FormsModule, NgIcon],
               providers: [
                    { provide: AmmTransactionViewModelService, useClass: MockAmmViewModel },
                    { provide: AmmStoreService, useClass: MockAmmStore },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
               ],
          })
               .overrideComponent(AmmAmountFieldsComponent, {
                    set: {
                         imports: [StubFieldHelperComponent, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(AmmAmountFieldsComponent);
          component = fixture.componentInstance;
          viewModel = TestBed.inject(AmmTransactionViewModelService) as any;
          store = TestBed.inject(AmmStoreService) as any;
          fixture.detectChanges();
     });

     afterEach(() => {
          store.setField.calls.reset();
     });

     function setActiveTab(tab: 'addLiquidity' | 'swapViaAMM' | 'removeLiquidity') {
          viewModel.activeTab.set(tab);
          fixture.detectChanges();
     }

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the side-by-side-fields container', () => {
               expect(fixture.nativeElement.querySelector('.side-by-side-fields')).toBeTruthy();
          });

          it('should render two section headings', () => {
               const headings = fixture.nativeElement.querySelectorAll('.amm-mobile-side-heading');
               expect(headings.length).toBe(2);
               expect(headings[0].textContent.trim()).toBe('Asset 1');
               expect(headings[1].textContent.trim()).toBe('Asset 2');
          });

          it('should render the section-heading class on both headings', () => {
               const headings = fixture.nativeElement.querySelectorAll('.section-heading');
               expect(headings.length).toBe(2);
          });

          it('should render two field-label containers', () => {
               const labels = fixture.nativeElement.querySelectorAll('.field-label');
               expect(labels.length).toBe(2);
          });

          it('should render both text-secondary descriptions', () => {
               const descs = fixture.nativeElement.querySelectorAll('.text-secondary');
               expect(descs.length).toBe(2);
          });

          it('should render both input fields', () => {
               const inputs = fixture.nativeElement.querySelectorAll('input.input-base');
               expect(inputs.length).toBe(2);
          });
     });

     // ---------------------------------------------------------------------
     // Asset 1 field — addLiquidity (non-swap) mode
     // ---------------------------------------------------------------------

     describe('Asset 1 — addLiquidity mode', () => {
          beforeEach(() => {
               setActiveTab('addLiquidity');
          });

          it('should label the field "Asset 1 Amount"', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="amountAsset1"]');
               expect(label.textContent.trim()).toBe('Asset 1 Amount');
          });

          it('should render the non-swap description', () => {
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[0];
               expect(desc.textContent).toContain('Amount of Asset 1 to use in the pool.');
          });

          it('should not render the swap-specific description', () => {
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[0];
               expect(desc.textContent).not.toContain('Desired token amount to receive');
          });

          it('should render the amountAsset1 input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset1');
               expect(input).toBeTruthy();
               expect(input.type).toBe('text');
               expect(input.getAttribute('inputmode')).toBe('decimal');
          });

          it('should reflect store.weWantAmount in the input value', () => {
               store.weWantAmount.set('12.5');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset1');
               expect(input.value).toBe('12.5');
          });

          it('should call setField("weWantAmount", ...) on input change', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset1');
               input.value = '42';
               input.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('weWantAmount', '42');
          });

          it('should render the asset 1 helper toggle button', () => {
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="button"]');
               expect(btn).toBeTruthy();
               expect(btn.querySelector('ng-icon[name="heroQuestionMarkCircle"]')).toBeTruthy();
          });

          it('should call toggleAsset1AmountHelper when the asset 1 toggle is clicked', () => {
               spyOn(component, 'toggleAsset1AmountHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               (buttons[0] as HTMLButtonElement).click();
               expect(component.toggleAsset1AmountHelper).toHaveBeenCalled();
          });

          it('should render the asset 1 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers.length).toBeGreaterThanOrEqual(1);
          });

          it('should pass showAmount1HelperItems to the asset 1 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.items).toEqual(component.showAmount1HelperItems);
          });

          it('should pass showAmount1Helper to the asset 1 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.show).toBe(component.showAmount1Helper());
          });

          it('should not render the invalid amount error when weWantAmount is valid', () => {
               store.weWantAmount.set('5');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Asset 1 / target amount must be a positive number.');
          });

          it('should render the invalid amount error when weWantAmount is invalid', () => {
               store.weWantAmount.set('-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Asset 1 / target amount must be a positive number.');
          });

          it('should apply border-red-500 class to the input when invalid', () => {
               store.weWantAmount.set('-1');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset1');
               expect(input.classList.contains('border-red-500')).toBeTrue();
          });

          it('should not apply border-red-500 class when valid', () => {
               store.weWantAmount.set('5');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset1');
               expect(input.classList.contains('border-red-500')).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Asset 1 field — swapViaAMM mode
     // ---------------------------------------------------------------------

     describe('Asset 1 — swapViaAMM mode', () => {
          beforeEach(() => {
               setActiveTab('swapViaAMM');
          });

          it('should label the field "Target Token Amount"', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="amountAsset1"]');
               expect(label.textContent.trim()).toBe('Target Token Amount');
          });

          it('should render the swap-specific description', () => {
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[0];
               expect(desc.textContent).toContain('Desired token amount to receive');
               expect(desc.textContent).toContain('5% slippage');
          });

          it('should not render the non-swap description', () => {
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[0];
               expect(desc.textContent).not.toContain('Amount of Asset 1 to use in the pool.');
          });

          it('should still bind the input to weWantAmount', () => {
               store.weWantAmount.set('7.5');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset1');
               expect(input.value).toBe('7.5');
          });

          it('should still call setField("weWantAmount", ...) on input change', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset1');
               input.value = '99';
               input.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('weWantAmount', '99');
          });

          it('should still show the invalid amount error when invalid', () => {
               store.weWantAmount.set('0');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Asset 1 / target amount must be a positive number.');
          });
     });

     // ---------------------------------------------------------------------
     // Asset 2 field — addLiquidity (non-swap) mode
     // ---------------------------------------------------------------------

     describe('Asset 2 — addLiquidity mode', () => {
          beforeEach(() => {
               setActiveTab('addLiquidity');
          });

          it('should label the field "Asset 2 Amount"', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="amountAsset2"]');
               expect(label.textContent.trim()).toBe('Asset 2 Amount');
          });

          it('should render the non-swap description', () => {
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[1];
               expect(desc.textContent).toContain('Amount of Asset 2 to use in the pool.');
          });

          it('should not render the swap-specific description', () => {
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[1];
               expect(desc.textContent).not.toContain('Maximum XRP the payment may spend');
          });

          it('should render the amountAsset2 input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset2');
               expect(input).toBeTruthy();
               expect(input.type).toBe('text');
               expect(input.getAttribute('inputmode')).toBe('decimal');
          });

          it('should reflect store.weSpendAmount in the input value', () => {
               store.weSpendAmount.set('3.25');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset2');
               expect(input.value).toBe('3.25');
          });

          it('should call setField("weSpendAmount", ...) on input change', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset2');
               input.value = '11';
               input.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('weSpendAmount', '11');
          });

          it('should call toggleAsset2AmountHelper when the asset 2 toggle is clicked', () => {
               spyOn(component, 'toggleAsset2AmountHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               (buttons[1] as HTMLButtonElement).click();
               expect(component.toggleAsset2AmountHelper).toHaveBeenCalled();
          });

          it('should render the asset 2 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers.length).toBeGreaterThanOrEqual(2);
          });

          it('should pass showAmount2HelperItems to the asset 2 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.items).toEqual(component.showAmount2HelperItems);
          });

          it('should pass showAmount2Helper to the asset 2 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.show).toBe(component.showAmount2Helper());
          });

          it('should not render the invalid amount error when weSpendAmount is valid', () => {
               store.weSpendAmount.set('5');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Asset 2 / spend amount must be a positive number.');
          });

          it('should render the invalid amount error when weSpendAmount is invalid', () => {
               store.weSpendAmount.set('-5');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Asset 2 / spend amount must be a positive number.');
          });

          it('should apply border-red-500 class to the input when invalid', () => {
               store.weSpendAmount.set('-5');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset2');
               expect(input.classList.contains('border-red-500')).toBeTrue();
          });

          it('should not apply border-red-500 class when valid', () => {
               store.weSpendAmount.set('5');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset2');
               expect(input.classList.contains('border-red-500')).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Asset 2 field — swapViaAMM mode
     // ---------------------------------------------------------------------

     describe('Asset 2 — swapViaAMM mode', () => {
          beforeEach(() => {
               setActiveTab('swapViaAMM');
          });

          it('should label the field "Maximum XRP to Spend"', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="amountAsset2"]');
               expect(label.textContent.trim()).toBe('Maximum XRP to Spend');
          });

          it('should render the swap-specific description', () => {
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[1];
               expect(desc.textContent).toContain('Maximum XRP the payment may spend');
          });

          it('should not render the non-swap description', () => {
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[1];
               expect(desc.textContent).not.toContain('Amount of Asset 2 to use in the pool.');
          });

          it('should still bind the input to weSpendAmount', () => {
               store.weSpendAmount.set('1.5');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset2');
               expect(input.value).toBe('1.5');
          });

          it('should still call setField("weSpendAmount", ...) on input change', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset2');
               input.value = '8';
               input.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('weSpendAmount', '8');
          });

          it('should still show the invalid amount error when invalid', () => {
               store.weSpendAmount.set('0');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Asset 2 / spend amount must be a positive number.');
          });
     });

     // ---------------------------------------------------------------------
     // removeLiquidity mode (falls into the "else" branch — same as addLiquidity)
     // ---------------------------------------------------------------------

     describe('removeLiquidity mode', () => {
          beforeEach(() => {
               setActiveTab('removeLiquidity');
          });

          it('should label Asset 1 as "Asset 1 Amount"', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="amountAsset1"]');
               expect(label.textContent.trim()).toBe('Asset 1 Amount');
          });

          it('should label Asset 2 as "Asset 2 Amount"', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="amountAsset2"]');
               expect(label.textContent.trim()).toBe('Asset 2 Amount');
          });

          it('should render the non-swap descriptions for both fields', () => {
               const descs = fixture.nativeElement.querySelectorAll('.text-secondary');
               expect(descs[0].textContent).toContain('Amount of Asset 1 to use in the pool.');
               expect(descs[1].textContent).toContain('Amount of Asset 2 to use in the pool.');
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showAmount1Helper when toggleAsset1AmountHelper is called', () => {
               const before = component.showAmount1Helper();
               component.toggleAsset1AmountHelper();
               expect(component.showAmount1Helper()).toBe(!before);
          });

          it('should toggle showAmount2Helper when toggleAsset2AmountHelper is called', () => {
               const before = component.showAmount2Helper();
               component.toggleAsset2AmountHelper();
               expect(component.showAmount2Helper()).toBe(!before);
          });

          it('should reflect showAmount1Helper in the asset 1 field-helper show input', () => {
               component.toggleAsset1AmountHelper();
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.show).toBe(component.showAmount1Helper());
          });

          it('should reflect showAmount2Helper in the asset 2 field-helper show input', () => {
               component.toggleAsset2AmountHelper();
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.show).toBe(component.showAmount2Helper());
          });

          it('should toggle independently (asset 1 does not affect asset 2)', () => {
               const before2 = component.showAmount2Helper();
               component.toggleAsset1AmountHelper();
               expect(component.showAmount2Helper()).toBe(before2);
          });
     });

     // ---------------------------------------------------------------------
     // isInvalidAmount
     // ---------------------------------------------------------------------

     describe('isInvalidAmount', () => {
          it('should treat an empty string as invalid', () => {
               expect(component.isInvalidAmount('')).toBeTrue();
          });

          it('should treat a non-numeric string as invalid', () => {
               expect(component.isInvalidAmount('abc')).toBeTrue();
          });

          it('should treat a negative number as invalid', () => {
               expect(component.isInvalidAmount('-1')).toBeTrue();
          });

          it('should treat zero as invalid', () => {
               expect(component.isInvalidAmount('0')).toBeTrue();
          });

          it('should treat a positive number string as valid', () => {
               expect(component.isInvalidAmount('5')).toBeFalse();
          });

          it('should treat a positive decimal string as valid', () => {
               expect(component.isInvalidAmount('0.25')).toBeFalse();
          });

          it('should treat a large positive number as valid', () => {
               expect(component.isInvalidAmount('1000000')).toBeFalse();
          });

          it('should treat whitespace-only input as invalid', () => {
               expect(component.isInvalidAmount('   ')).toBeTrue();
          });

          it('should treat null as invalid', () => {
               expect(component.isInvalidAmount(null as any)).toBeTrue();
          });

          it('should treat undefined as invalid', () => {
               expect(component.isInvalidAmount(undefined as any)).toBeTrue();
          });

          it('should treat "Infinity" as invalid', () => {
               expect(component.isInvalidAmount('Infinity')).toBeTrue();
          });

          it('should treat "NaN" as invalid', () => {
               expect(component.isInvalidAmount('NaN')).toBeTrue();
          });

          it('should treat a number type as valid when positive', () => {
               expect(component.isInvalidAmount(5 as any)).toBeFalse();
          });

          it('should treat a number type as invalid when negative', () => {
               expect(component.isInvalidAmount(-5 as any)).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should update labels when activeTab switches between swap and non-swap', () => {
               setActiveTab('addLiquidity');
               expect(fixture.nativeElement.querySelector('label[for="amountAsset1"]').textContent.trim()).toBe('Asset 1 Amount');

               setActiveTab('swapViaAMM');
               expect(fixture.nativeElement.querySelector('label[for="amountAsset1"]').textContent.trim()).toBe('Target Token Amount');

               setActiveTab('addLiquidity');
               expect(fixture.nativeElement.querySelector('label[for="amountAsset1"]').textContent.trim()).toBe('Asset 1 Amount');
          });

          it('should update descriptions when activeTab switches', () => {
               setActiveTab('swapViaAMM');
               let desc = fixture.nativeElement.querySelectorAll('.text-secondary')[0] as HTMLElement;
               expect(desc.textContent).toContain('Desired token amount to receive');

               setActiveTab('addLiquidity');
               desc = fixture.nativeElement.querySelectorAll('.text-secondary')[0] as HTMLElement;
               expect(desc.textContent).toContain('Amount of Asset 1 to use in the pool.');
          });

          it('should update the asset 1 input value when weWantAmount changes', () => {
               setActiveTab('addLiquidity');
               store.weWantAmount.set('10');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('#amountAsset1') as HTMLInputElement).value).toBe('10');

               store.weWantAmount.set('20');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('#amountAsset1') as HTMLInputElement).value).toBe('20');
          });

          it('should update the asset 2 input value when weSpendAmount changes', () => {
               setActiveTab('addLiquidity');
               store.weSpendAmount.set('3');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('#amountAsset2') as HTMLInputElement).value).toBe('3');

               store.weSpendAmount.set('4');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('#amountAsset2') as HTMLInputElement).value).toBe('4');
          });

          it('should toggle the error message visibility when the signal changes', () => {
               store.weWantAmount.set('-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Asset 1 / target amount must be a positive number.');

               store.weWantAmount.set('1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Asset 1 / target amount must be a positive number.');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should not throw when both amounts are empty', () => {
               store.weWantAmount.set('');
               store.weSpendAmount.set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should render both error messages simultaneously when both are invalid', () => {
               store.weWantAmount.set('-1');
               store.weSpendAmount.set('-2');
               fixture.detectChanges();
               const text = fixture.nativeElement.textContent;
               expect(text).toContain('Asset 1 / target amount must be a positive number.');
               expect(text).toContain('Asset 2 / spend amount must be a positive number.');
          });

          it('should render neither error message when both are valid', () => {
               store.weWantAmount.set('1');
               store.weSpendAmount.set('2');
               fixture.detectChanges();
               const text = fixture.nativeElement.textContent;
               expect(text).not.toContain('Asset 1 / target amount must be a positive number.');
               expect(text).not.toContain('Asset 2 / spend amount must be a positive number.');
          });

          it('should handle decimal values correctly in inputs', () => {
               store.weWantAmount.set('0.0001');
               store.weSpendAmount.set('1234.5678');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('#amountAsset1') as HTMLInputElement).value).toBe('0.0001');
               expect((fixture.nativeElement.querySelector('#amountAsset2') as HTMLInputElement).value).toBe('1234.5678');
          });

          it('should call setField only once per input event', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#amountAsset1');
               input.value = '1';
               input.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledTimes(1);
          });

          it('should preserve input binding when the other field changes', () => {
               store.weWantAmount.set('5');
               store.weSpendAmount.set('10');
               fixture.detectChanges();

               store.weSpendAmount.set('20');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('#amountAsset1') as HTMLInputElement).value).toBe('5');
               expect((fixture.nativeElement.querySelector('#amountAsset2') as HTMLInputElement).value).toBe('20');
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

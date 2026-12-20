import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { AmmBalanceFieldsComponent } from './amm-balance-fields.component';
import { AmmTransactionViewModelService } from '../../../../services/amm/amm-transaction-view-model/amm-transaction-view-model.service';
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

/* ==================== MOCK SERVICES ==================== */

class MockAmmViewModel {
     pool1Currency = signal('');
     pool2Currency = signal('');
     asset1UserBalance = signal('0');
     asset2UserBalance = signal('0');
}

/* ==================== TEST SUITE ==================== */

describe('AmmBalanceFieldsComponent', () => {
     let component: AmmBalanceFieldsComponent;
     let fixture: ComponentFixture<AmmBalanceFieldsComponent>;
     let viewModel: MockAmmViewModel;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [AmmBalanceFieldsComponent, NgIcon],
               providers: [{ provide: AmmTransactionViewModelService, useClass: MockAmmViewModel }, { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }, provideIcons({ heroQuestionMarkCircle })],
          })
               .overrideComponent(AmmBalanceFieldsComponent, {
                    set: {
                         imports: [StubFieldHelperComponent, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(AmmBalanceFieldsComponent);
          component = fixture.componentInstance;
          viewModel = TestBed.inject(AmmTransactionViewModelService) as any;
          fixture.detectChanges();
     });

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

          it('should render two amm-mobile-side-heading elements', () => {
               const headings = fixture.nativeElement.querySelectorAll('.amm-mobile-side-heading');
               expect(headings.length).toBe(2);
               expect(headings[0].textContent.trim()).toBe('Asset 1');
               expect(headings[1].textContent.trim()).toBe('Asset 2');
          });

          it('should render the section-heading class on both headings', () => {
               const headings = fixture.nativeElement.querySelectorAll('.section-heading');
               expect(headings.length).toBe(2);
          });

          it('should render the amm-asset1-balance section', () => {
               expect(fixture.nativeElement.querySelector('.amm-asset1-balance')).toBeTruthy();
          });

          it('should render the amm-asset2-balance section', () => {
               expect(fixture.nativeElement.querySelector('.amm-asset2-balance')).toBeTruthy();
          });

          it('should render two field-label containers', () => {
               const labels = fixture.nativeElement.querySelectorAll('.field-label');
               expect(labels.length).toBe(2);
          });

          it('should render two text-secondary descriptions', () => {
               const descs = fixture.nativeElement.querySelectorAll('.text-secondary');
               expect(descs.length).toBe(2);
          });

          it('should render two readonly input-disabled fields', () => {
               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect(inputs.length).toBe(2);
               expect((inputs[0] as HTMLInputElement).readOnly).toBeTrue();
               expect((inputs[1] as HTMLInputElement).readOnly).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Asset 1 balance field
     // ---------------------------------------------------------------------

     describe('Asset 1 balance field', () => {
          it('should render the Asset 1 Balance label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="balanceAsset1"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Asset 1 Balance');
          });

          it('should render the balance description with pool1Currency when set', () => {
               viewModel.pool1Currency.set('USD');
               fixture.detectChanges();
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[0];
               expect(desc.textContent).toContain('Your available balance of USD');
          });

          it('should fall back to "Asset 1" when pool1Currency is empty', () => {
               viewModel.pool1Currency.set('');
               fixture.detectChanges();
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[0];
               expect(desc.textContent).toContain('Your available balance of Asset 1');
          });

          it('should render the asset 1 helper toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               expect(buttons.length).toBeGreaterThanOrEqual(1);
               expect(buttons[0].querySelector('ng-icon[name="heroQuestionMarkCircle"]')).toBeTruthy();
          });

          it('should call toggleAsset1TotalBalanceHelper when the asset 1 toggle is clicked', () => {
               spyOn(component, 'toggleAsset1TotalBalanceHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               (buttons[0] as HTMLButtonElement).click();
               expect(component.toggleAsset1TotalBalanceHelper).toHaveBeenCalled();
          });

          it('should render the asset1UserBalance in the readonly input', () => {
               viewModel.asset1UserBalance.set('123.45');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelectorAll('input.input-disabled')[0];
               expect(input.value).toBe('123.45');
          });

          it('should fall back to "0" when asset1UserBalance is empty', () => {
               viewModel.asset1UserBalance.set('');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelectorAll('input.input-disabled')[0];
               expect(input.value).toBe('0');
          });

          it('should pass title "Asset 1 Balance" to the asset 1 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.title).toBe('Asset 1 Balance');
          });

          it('should pass showAsset1TotalBalanceHelperItems to the asset 1 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.items).toEqual(component.showAsset1TotalBalanceHelperItems);
          });

          it('should pass showAsset1TotalBalanceHelper to the asset 1 field-helper show input', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.show).toBe(component.showAsset1TotalBalanceHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Asset 2 balance field
     // ---------------------------------------------------------------------

     describe('Asset 2 balance field', () => {
          it('should render the Asset 2 Balance label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="balanceAsset2"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Asset 2 Balance');
          });

          it('should render the balance description with pool2Currency when set', () => {
               viewModel.pool2Currency.set('XRP');
               fixture.detectChanges();
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[1];
               expect(desc.textContent).toContain('Your available balance of XRP');
          });

          it('should fall back to "Asset 2" when pool2Currency is empty', () => {
               viewModel.pool2Currency.set('');
               fixture.detectChanges();
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[1];
               expect(desc.textContent).toContain('Your available balance of Asset 2');
          });

          it('should render the asset 2 helper toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               expect(buttons.length).toBeGreaterThanOrEqual(2);
               expect(buttons[1].querySelector('ng-icon[name="heroQuestionMarkCircle"]')).toBeTruthy();
          });

          it('should call toggleAsset2TotalBalanceHelper when the asset 2 toggle is clicked', () => {
               spyOn(component, 'toggleAsset2TotalBalanceHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               (buttons[1] as HTMLButtonElement).click();
               expect(component.toggleAsset2TotalBalanceHelper).toHaveBeenCalled();
          });

          it('should render the asset2UserBalance in the readonly input', () => {
               viewModel.asset2UserBalance.set('999.99');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelectorAll('input.input-disabled')[1];
               expect(input.value).toBe('999.99');
          });

          it('should fall back to "0" when asset2UserBalance is empty', () => {
               viewModel.asset2UserBalance.set('');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelectorAll('input.input-disabled')[1];
               expect(input.value).toBe('0');
          });

          it('should pass title "Asset 2 Balance" to the asset 2 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.title).toBe('Asset 2 Balance');
          });

          it('should pass showAsset2TotalBalanceHelperItems to the asset 2 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.items).toEqual(component.showAsset2TotalBalanceHelperItems);
          });

          it('should pass showAsset2TotalBalanceHelper to the asset 2 field-helper show input', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.show).toBe(component.showAsset2TotalBalanceHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showAsset1TotalBalanceHelper', () => {
               const before = component.showAsset1TotalBalanceHelper();
               component.toggleAsset1TotalBalanceHelper();
               expect(component.showAsset1TotalBalanceHelper()).toBe(!before);
          });

          it('should toggle showAsset2TotalBalanceHelper', () => {
               const before = component.showAsset2TotalBalanceHelper();
               component.toggleAsset2TotalBalanceHelper();
               expect(component.showAsset2TotalBalanceHelper()).toBe(!before);
          });

          it('should toggle helpers independently (asset 1 does not affect asset 2)', () => {
               const before2 = component.showAsset2TotalBalanceHelper();
               component.toggleAsset1TotalBalanceHelper();
               expect(component.showAsset2TotalBalanceHelper()).toBe(before2);
          });

          it('should reflect showAsset1TotalBalanceHelper in the field-helper show input after toggle', () => {
               component.toggleAsset1TotalBalanceHelper();
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.show).toBe(component.showAsset1TotalBalanceHelper());
          });

          it('should reflect showAsset2TotalBalanceHelper in the field-helper show input after toggle', () => {
               component.toggleAsset2TotalBalanceHelper();
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.show).toBe(component.showAsset2TotalBalanceHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Field helpers
     // ---------------------------------------------------------------------

     describe('Field helpers', () => {
          it('should render two field-helper components', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers.length).toBe(2);
          });

          it('should pass the asset 1 helper items from the component', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.items).toBe(component.showAsset1TotalBalanceHelperItems);
          });

          it('should pass the asset 2 helper items from the component', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.items).toBe(component.showAsset2TotalBalanceHelperItems);
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to pool1Currency changes', () => {
               viewModel.pool1Currency.set('EUR');
               fixture.detectChanges();
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[0];
               expect(desc.textContent).toContain('Your available balance of EUR');

               viewModel.pool1Currency.set('USD');
               fixture.detectChanges();
               expect(desc.textContent).toContain('Your available balance of USD');
          });

          it('should react to pool2Currency changes', () => {
               viewModel.pool2Currency.set('XRP');
               fixture.detectChanges();
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[1];
               expect(desc.textContent).toContain('Your available balance of XRP');

               viewModel.pool2Currency.set('BTC');
               fixture.detectChanges();
               expect(desc.textContent).toContain('Your available balance of BTC');
          });

          it('should react to asset1UserBalance changes', () => {
               viewModel.asset1UserBalance.set('100');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelectorAll('input.input-disabled')[0] as HTMLInputElement).value).toBe('100');

               viewModel.asset1UserBalance.set('200');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelectorAll('input.input-disabled')[0] as HTMLInputElement).value).toBe('200');
          });

          it('should react to asset2UserBalance changes', () => {
               viewModel.asset2UserBalance.set('50');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelectorAll('input.input-disabled')[1] as HTMLInputElement).value).toBe('50');

               viewModel.asset2UserBalance.set('75');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelectorAll('input.input-disabled')[1] as HTMLInputElement).value).toBe('75');
          });

          it('should fall back to "0" and default labels when all signals are empty', () => {
               viewModel.pool1Currency.set('');
               viewModel.pool2Currency.set('');
               viewModel.asset1UserBalance.set('');
               viewModel.asset2UserBalance.set('');
               fixture.detectChanges();

               const descs = fixture.nativeElement.querySelectorAll('.text-secondary');
               expect(descs[0].textContent).toContain('Your available balance of Asset 1');
               expect(descs[1].textContent).toContain('Your available balance of Asset 2');

               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect((inputs[0] as HTMLInputElement).value).toBe('0');
               expect((inputs[1] as HTMLInputElement).value).toBe('0');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should not throw when all signals are empty', () => {
               viewModel.pool1Currency.set('');
               viewModel.pool2Currency.set('');
               viewModel.asset1UserBalance.set('');
               viewModel.asset2UserBalance.set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very large balances', () => {
               viewModel.asset1UserBalance.set('999999999999.99999999');
               viewModel.asset2UserBalance.set('888888888888.88888888');
               fixture.detectChanges();
               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect((inputs[0] as HTMLInputElement).value).toBe('999999999999.99999999');
               expect((inputs[1] as HTMLInputElement).value).toBe('888888888888.88888888');
          });

          it('should handle decimal balances', () => {
               viewModel.asset1UserBalance.set('0.0001');
               viewModel.asset2UserBalance.set('1234.5678');
               fixture.detectChanges();
               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect((inputs[0] as HTMLInputElement).value).toBe('0.0001');
               expect((inputs[1] as HTMLInputElement).value).toBe('1234.5678');
          });

          it('should handle currency codes with special characters', () => {
               viewModel.pool1Currency.set('USD.rIssuer');
               viewModel.pool2Currency.set('XRP');
               fixture.detectChanges();
               const descs = fixture.nativeElement.querySelectorAll('.text-secondary');
               expect(descs[0].textContent).toContain('Your available balance of USD.rIssuer');
               expect(descs[1].textContent).toContain('Your available balance of XRP');
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

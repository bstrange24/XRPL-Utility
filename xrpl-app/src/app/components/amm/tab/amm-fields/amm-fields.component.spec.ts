import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { AmmFieldsComponent } from './amm-fields.component';
import { AmmStoreService } from '../../../../services/amm/amm-store/amm-store.service';
import { AmmTransactionViewModelService } from '../../../../services/amm/amm-transaction-view-model/amm-transaction-view-model.service';
import { AmmUtilsService } from '../../../../services/amm/amm-utils/amm-utils.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroArrowDownCircle, heroArrowUpCircle, heroQuestionMarkCircle } from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

@Component({
     selector: 'amm-asset-issuer-fields',
     standalone: true,
     template: '<div data-testid="amm-asset-issuer-fields"></div>',
})
class StubAmmAssetIssuerFieldsComponent {
     @Input() resetTrigger: any;
     @Output() pool1CurrencySelected = new EventEmitter<any>();
     @Output() pool1IssuerSelected = new EventEmitter<any>();
     @Output() pool2CurrencySelected = new EventEmitter<any>();
     @Output() pool2IssuerSelected = new EventEmitter<any>();
     @Output() pool1CurrencyValid = new EventEmitter<boolean>();
     @Output() pool1IssuerValid = new EventEmitter<boolean>();
     @Output() pool2CurrencyValid = new EventEmitter<boolean>();
     @Output() poolInteractedChange = new EventEmitter<boolean>();
}

@Component({ selector: 'token-balance-fields', standalone: true, template: '<div data-testid="token-balance-fields"></div>' })
class StubTokenBalanceFieldsComponent {}

@Component({ selector: 'amm-amount-fields', standalone: true, template: '<div data-testid="amm-amount-fields"></div>' })
class StubAmmAmountFieldsComponent {}

@Component({ selector: 'deposit-amm', standalone: true, template: '<div data-testid="deposit-amm"></div>' })
class StubDepositAmmComponent {}

@Component({ selector: 'withdrawl-amm', standalone: true, template: '<div data-testid="withdrawl-amm"></div>' })
class StubWithdrawlAmmComponent {}

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: '<div data-testid="select-dropdown" [attr.data-placeholder]="placeholder"></div>',
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() searchQueryInput: any;
     @Input() validateXrpAddress: any;
     @Input() validateOn: any;
     @Input() closeWhenInvalid: any;
     @Input() showClearButton: any;
     @Input() clearOnEscape: any;
     @Input() placeholder: any;
     @Output() searchQueryChange = new EventEmitter<string>();
     @Output() valueChange = new EventEmitter<any>();
     @Output() isValid = new EventEmitter<boolean>();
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

/* ==================== MOCK STORE ==================== */

class MockAmmStore {
     weWantAmount = signal('');
     weSpendAmount = signal('');
     ammAction = signal<'deposit' | 'withdraw'>('deposit');
     bidMinimum = signal('');
     bidMaximum = signal('');
     setMaximumLowestBid = signal(0);
     assetPool1Balance = signal('0');
     assetPool2Balance = signal('0');
     tradingFeeField = signal('');
     lpTokenBalance = signal('0');
     withdrawlLpTokenFromPoolField = signal('');
     holderField = signal('');
     authorizedAccounts = signal<string[]>([]);
     weWantCurrency = signal('USD');
     weWantIssuer = signal('');
     currentTimeInterval = signal(0);
     auctionSlotPrice = signal(0);
     setField = jasmine.createSpy('setField');
}

class MockAmmViewModel {
     pool1CurrencyItems = signal<any[]>([]);
     pool2CurrencyItems = signal<any[]>([]);
     pool1IssuerItems = signal<any[]>([]);
     pool2IssuerItems = signal<any[]>([]);
     selectedPool1CurrencyItem = signal<any>(null);
     selectedPool2CurrencyItem = signal<any>(null);
     selectedPool1IssuerItem = signal<any>(null);
     selectedPool2IssuerItem = signal<any>(null);
     asset1UserBalance = signal('0');
     asset2UserBalance = signal('0');
     assetPool1Balance = signal('0');
     assetPool2Balance = signal('0');
}

/* ==================== TEST SUITE ==================== */

describe('AmmFieldsComponent', () => {
     let fixture: ComponentFixture<AmmFieldsComponent>;
     let component: AmmFieldsComponent;
     let store: MockAmmStore;
     let viewModel: MockAmmViewModel;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [AmmFieldsComponent, FormsModule, NgIcon],
               providers: [
                    { provide: AmmStoreService, useClass: MockAmmStore },
                    { provide: AmmTransactionViewModelService, useClass: MockAmmViewModel },
                    { provide: AmmUtilsService, useValue: { depositOptions: signal({ bothPools: true, firstPoolOnly: false, secondPoolOnly: false }), withdrawOptions: signal({ bothPools: true, firstPoolOnly: false, secondPoolOnly: false }), clearInputFields: jasmine.createSpy('clearInputFields') } },
                    { provide: TransactionUiService, useValue: { clearAllFields: jasmine.createSpy('clearAllFields') } },
                    { provide: UtilsService, useValue: { encodeIfNeeded: jasmine.createSpy('encodeIfNeeded') } },
                    { provide: WalletManagerService, useValue: {} },
                    { provide: ConnectionGuardService, useValue: {} },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroArrowDownCircle, heroArrowUpCircle, heroQuestionMarkCircle }),
               ],
          })
               .overrideComponent(AmmFieldsComponent, {
                    set: {
                         imports: [StubAmmAssetIssuerFieldsComponent, StubTokenBalanceFieldsComponent, StubAmmAmountFieldsComponent, StubDepositAmmComponent, StubWithdrawlAmmComponent, StubSelectSearchDropdownComponent, StubFieldHelperComponent, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(AmmFieldsComponent);
          component = fixture.componentInstance;
          store = TestBed.inject(AmmStoreService) as any;
          viewModel = TestBed.inject(AmmTransactionViewModelService) as any;

          fixture.componentRef.setInput('tab', 'createAMM');
          fixture.componentRef.setInput('resetTrigger', 0);
          fixture.componentRef.setInput('destinationItems', []);
          fixture.componentRef.setInput('selectedDestinationItem', null);
          fixture.componentRef.setInput('destinationSearchQuery', '');
          fixture.detectChanges();
     });

     afterEach(() => {
          store.setField.calls.reset();
     });

     function setTab(tab: string) {
          fixture.componentRef.setInput('tab', tab);
          fixture.detectChanges();
     }

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Class logic (preserved)', () => {
          it('should emit currency selection for pool1', () => {
               spyOn(component.pool1CurrencySelected, 'emit');
               component.pool1CurrencySelected.emit({ id: 'XRP' } as any);
               expect(component.pool1CurrencySelected.emit).toHaveBeenCalledWith(jasmine.objectContaining({ id: 'XRP' }));
          });

          it('should emit issuer selection for pool2', () => {
               spyOn(component.pool2IssuerSelected, 'emit');
               component.pool2IssuerSelected.emit({ id: 'rTest' } as any);
               expect(component.pool2IssuerSelected.emit).toHaveBeenCalledWith(jasmine.objectContaining({ id: 'rTest' }));
          });

          it('should update destination search query', () => {
               spyOn(component.destinationSearchQueryChange, 'emit');
               component.destinationSearchQueryChange.emit('rABC');
               expect(component.destinationSearchQueryChange.emit).toHaveBeenCalledWith('rABC');
          });

          it('should emit deposit option change', () => {
               spyOn(component.depositOptionChange, 'emit');
               component.depositOptionChange.emit('bothPools');
               expect(component.depositOptionChange.emit).toHaveBeenCalledWith('bothPools');
          });

          it('should emit withdraw option change', () => {
               spyOn(component.withdrawOptionChange, 'emit');
               component.withdrawOptionChange.emit('firstPoolOnly');
               expect(component.withdrawOptionChange.emit).toHaveBeenCalledWith('firstPoolOnly');
          });

          it('should add inline currency and issuer validation errors after pool interaction', () => {
               component.onPool1CurrencySelected(null);
               component.onPool1IssuerValidationChange(false);

               expect(component.ammValidationErrors()).toContain('No matching currency code found.');
               expect(component.ammValidationErrors()).toContain('Issuer address is invalid.');
          });

          it('should require Asset 2 to remain XRP', () => {
               component.onPool2CurrencySelected({ id: 'USD', display: 'USD' } as any);
               expect(component.ammValidationErrors()).toContain('Asset 2 must be XRP.');
          });

          it('should mark pool validation after currency search interaction', () => {
               component.onPool1CurrencyValidationChange(false);
               expect(component.poolInteracted()).toBeTrue();
               expect(component.ammValidationErrors()).toContain('No matching currency code found.');
          });

          it('should clear pool validation state when resetTrigger changes', () => {
               component.onPool1CurrencyValidationChange(false);
               component.onPool1IssuerValidationChange(false);

               fixture.componentRef.setInput('resetTrigger', 1);
               fixture.detectChanges();

               expect(component.poolInteracted()).toBeFalse();
               expect(component.isPool1CurrencyValid()).toBeTrue();
               expect(component.isPool1IssuerValid()).toBeTrue();
          });

          it('should add authorized account rows up to the maximum of four', () => {
               spyOn(component.authorizedAccountsChange, 'emit');

               component.addAuthorizedAccount();
               component.addAuthorizedAccount();
               component.addAuthorizedAccount();
               component.addAuthorizedAccount();
               component.addAuthorizedAccount();

               expect(component.authorizedAccounts()).toEqual(['', '', '', '']);
               expect(store.setField).toHaveBeenCalledWith('authorizedAccounts', ['', '', '', '']);
               expect(component.authorizedAccountsChange.emit).toHaveBeenCalled();
          });

          it('should remove an authorized account row', () => {
               spyOn(component.authorizedAccountsChange, 'emit');
               component.authorizedAccounts.set(['rOne', 'rTwo']);

               component.removeAuthorizedAccount(0);

               expect(component.authorizedAccounts()).toEqual(['rTwo']);
               expect(store.setField).toHaveBeenCalledWith('authorizedAccounts', ['rTwo']);
               expect(component.authorizedAccountsChange.emit).toHaveBeenCalledWith(['rTwo']);
          });
     });

     // ---------------------------------------------------------------------
     // Structural — card-stack
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the card-stack container', () => {
               expect(fixture.nativeElement.querySelector('.card-stack')).toBeTruthy();
          });

          it('should render card-stack--flush and card-stack--divided classes', () => {
               const stack: HTMLElement = fixture.nativeElement.querySelector('.card-stack');
               expect(stack.classList.contains('card-stack--flush')).toBeTrue();
               expect(stack.classList.contains('card-stack--divided')).toBeTrue();
          });

          it('should render the card-section--divided container', () => {
               expect(fixture.nativeElement.querySelector('.card-section--divided')).toBeTruthy();
          });

          it('should render the stack container', () => {
               expect(fixture.nativeElement.querySelector('.stack')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Action radio group (depositToAMM tab)
     // ---------------------------------------------------------------------

     describe('Action radio group — depositToAMM tab', () => {
          beforeEach(() => {
               setTab('depositToAMM');
          });

          it('should render the Action label with required asterisk', () => {
               expect(fixture.nativeElement.textContent).toContain('Action');
               const label: HTMLElement = fixture.nativeElement.querySelector('.label-primary');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the action description', () => {
               expect(fixture.nativeElement.textContent).toContain('Select whether to deposit or withdraw assets from the AMM.');
          });

          it('should render the deposit radio input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="ammAction"][value="deposit"]');
               expect(input).toBeTruthy();
               expect(input.type).toBe('radio');
          });

          it('should render the withdraw radio input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="ammAction"][value="withdraw"]');
               expect(input).toBeTruthy();
          });

          it('should check the deposit radio when ammAction is deposit', () => {
               store.ammAction.set('deposit');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="deposit"]');
               expect(input.checked).toBeTrue();
          });

          it('should check the withdraw radio when ammAction is withdraw', () => {
               store.ammAction.set('withdraw');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="withdraw"]');
               expect(input.checked).toBeTrue();
          });

          it('should render the heroArrowDownCircle icon for deposit', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroArrowDownCircle"]');
               expect(icon).toBeTruthy();
          });

          it('should render the heroArrowUpCircle icon for withdraw', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroArrowUpCircle"]');
               expect(icon).toBeTruthy();
          });

          it('should render the Deposit label text', () => {
               expect(fixture.nativeElement.textContent).toContain('Deposit');
          });

          it('should render the Withdraw label text', () => {
               expect(fixture.nativeElement.textContent).toContain('Withdraw');
          });

          it('should call setField("ammAction", "deposit") when deposit changes', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="deposit"]');
               input.checked = true;
               input.dispatchEvent(new Event('change'));
               expect(store.setField).toHaveBeenCalledWith('ammAction', 'deposit');
          });

          it('should call setField("ammAction", "withdraw") when withdraw changes', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[value="withdraw"]');
               input.checked = true;
               input.dispatchEvent(new Event('change'));
               expect(store.setField).toHaveBeenCalledWith('ammAction', 'withdraw');
          });

          it('should apply border-green-500 to the deposit radio ring when deposit is selected', () => {
               store.ammAction.set('deposit');
               fixture.detectChanges();
               const rings = fixture.nativeElement.querySelectorAll('.border-green-500');
               expect(rings.length).toBeGreaterThanOrEqual(1);
          });

          it('should apply border-blue-500 to the withdraw radio ring when withdraw is selected', () => {
               store.ammAction.set('withdraw');
               fixture.detectChanges();
               const rings = fixture.nativeElement.querySelectorAll('.border-blue-500');
               expect(rings.length).toBeGreaterThanOrEqual(1);
          });

          it('should apply scale-100 to the deposit dot when deposit is selected', () => {
               store.ammAction.set('deposit');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelectorAll('.scale-100').length).toBeGreaterThanOrEqual(1);
          });

          it('should apply scale-0 to the deposit dot when deposit is not selected', () => {
               store.ammAction.set('withdraw');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelectorAll('.scale-0').length).toBeGreaterThanOrEqual(1);
          });

          it('should apply scale-100 to the withdraw dot when withdraw is selected', () => {
               store.ammAction.set('withdraw');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelectorAll('.scale-100').length).toBeGreaterThanOrEqual(1);
          });

          it('should apply scale-0 to the withdraw dot when withdraw is not selected', () => {
               store.ammAction.set('deposit');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelectorAll('.scale-0').length).toBeGreaterThanOrEqual(1);
          });

          it('should not render the action radio group when tab is not depositToAMM', () => {
               setTab('createAMM');
               expect(fixture.nativeElement.querySelector('input[name="ammAction"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Pool assets section visibility
     // ---------------------------------------------------------------------

     describe('Pool assets section visibility', () => {
          const tabsWithAssets = ['createAMM', 'depositToAMM', 'withdrawalFromAMM', 'clawbackFromAMM', 'swapViaAMM', 'deleteAMM', 'voteAMM', 'bidAMM'];

          tabsWithAssets.forEach(tab => {
               it(`should render amm-asset-issuer-fields when tab is ${tab}`, () => {
                    setTab(tab);
                    expect(fixture.nativeElement.querySelector('[data-testid="amm-asset-issuer-fields"]')).toBeTruthy();
               });
          });

          it('should not render amm-asset-issuer-fields when tab is not in the list', () => {
               setTab('unknownTab');
               expect(fixture.nativeElement.querySelector('[data-testid="amm-asset-issuer-fields"]')).toBeNull();
          });

          it('should pass resetTrigger to amm-asset-issuer-fields', () => {
               fixture.componentRef.setInput('resetTrigger', 5);
               fixture.detectChanges();
               const child = fixture.debugElement.query(By.directive(StubAmmAssetIssuerFieldsComponent));
               expect(child.componentInstance.resetTrigger).toBe(5);
          });

          it('should wire (pool1CurrencySelected) from amm-asset-issuer-fields', () => {
               spyOn(component, 'onPool1CurrencySelected');
               const child = fixture.debugElement.query(By.directive(StubAmmAssetIssuerFieldsComponent));
               child.componentInstance.pool1CurrencySelected.emit({ id: 'USD' });
               expect(component.onPool1CurrencySelected).toHaveBeenCalledWith({ id: 'USD' });
          });

          it('should wire (pool1IssuerSelected) from amm-asset-issuer-fields', () => {
               spyOn(component, 'onPool1IssuerSelected');
               const child = fixture.debugElement.query(By.directive(StubAmmAssetIssuerFieldsComponent));
               child.componentInstance.pool1IssuerSelected.emit({ id: 'rIssuer' });
               expect(component.onPool1IssuerSelected).toHaveBeenCalledWith({ id: 'rIssuer' });
          });

          it('should wire (pool2CurrencySelected) from amm-asset-issuer-fields', () => {
               spyOn(component, 'onPool2CurrencySelected');
               const child = fixture.debugElement.query(By.directive(StubAmmAssetIssuerFieldsComponent));
               child.componentInstance.pool2CurrencySelected.emit({ id: 'XRP' });
               expect(component.onPool2CurrencySelected).toHaveBeenCalledWith({ id: 'XRP' });
          });

          it('should wire (pool2IssuerSelected) from amm-asset-issuer-fields', () => {
               spyOn(component, 'onPool2IssuerSelected');
               const child = fixture.debugElement.query(By.directive(StubAmmAssetIssuerFieldsComponent));
               child.componentInstance.pool2IssuerSelected.emit({ id: 'rIssuer' });
               expect(component.onPool2IssuerSelected).toHaveBeenCalledWith({ id: 'rIssuer' });
          });

          it('should wire (pool1CurrencyValid) from amm-asset-issuer-fields', () => {
               spyOn(component, 'onPool1CurrencyValidationChange');
               const child = fixture.debugElement.query(By.directive(StubAmmAssetIssuerFieldsComponent));
               child.componentInstance.pool1CurrencyValid.emit(true);
               expect(component.onPool1CurrencyValidationChange).toHaveBeenCalledWith(true);
          });

          it('should wire (pool1IssuerValid) from amm-asset-issuer-fields', () => {
               spyOn(component, 'onPool1IssuerValidationChange');
               const child = fixture.debugElement.query(By.directive(StubAmmAssetIssuerFieldsComponent));
               child.componentInstance.pool1IssuerValid.emit(false);
               expect(component.onPool1IssuerValidationChange).toHaveBeenCalledWith(false);
          });

          it('should wire (pool2CurrencyValid) from amm-asset-issuer-fields', () => {
               spyOn(component, 'onPool2CurrencyValidationChange');
               const child = fixture.debugElement.query(By.directive(StubAmmAssetIssuerFieldsComponent));
               child.componentInstance.pool2CurrencyValid.emit(true);
               expect(component.onPool2CurrencyValidationChange).toHaveBeenCalledWith(true);
          });

          it('should wire (poolInteractedChange) from amm-asset-issuer-fields', () => {
               const child = fixture.debugElement.query(By.directive(StubAmmAssetIssuerFieldsComponent));
               child.componentInstance.poolInteractedChange.emit(true);
               expect(component.poolInteracted()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Token balance / amount fields visibility
     // ---------------------------------------------------------------------

     describe('Token balance fields visibility', () => {
          it('should render token-balance-fields for createAMM', () => {
               setTab('createAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="token-balance-fields"]')).toBeTruthy();
          });

          it('should render token-balance-fields for depositToAMM', () => {
               setTab('depositToAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="token-balance-fields"]')).toBeTruthy();
          });

          it('should render token-balance-fields for withdrawalFromAMM', () => {
               setTab('withdrawalFromAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="token-balance-fields"]')).toBeTruthy();
          });

          it('should render token-balance-fields for clawbackFromAMM', () => {
               setTab('clawbackFromAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="token-balance-fields"]')).toBeTruthy();
          });

          it('should render token-balance-fields for swapViaAMM', () => {
               setTab('swapViaAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="token-balance-fields"]')).toBeTruthy();
          });

          it('should render token-balance-fields for deleteAMM', () => {
               setTab('deleteAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="token-balance-fields"]')).toBeTruthy();
          });

          it('should not render token-balance-fields for voteAMM', () => {
               setTab('voteAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="token-balance-fields"]')).toBeNull();
          });

          it('should not render token-balance-fields for bidAMM', () => {
               setTab('bidAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="token-balance-fields"]')).toBeNull();
          });
     });

     describe('Amount fields visibility', () => {
          it('should render amm-amount-fields for createAMM', () => {
               setTab('createAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="amm-amount-fields"]')).toBeTruthy();
          });

          it('should render amm-amount-fields for depositToAMM', () => {
               setTab('depositToAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="amm-amount-fields"]')).toBeTruthy();
          });

          it('should render amm-amount-fields for withdrawalFromAMM', () => {
               setTab('withdrawalFromAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="amm-amount-fields"]')).toBeTruthy();
          });

          it('should not render amm-amount-fields for deleteAMM', () => {
               setTab('deleteAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="amm-amount-fields"]')).toBeNull();
          });

          it('should not render amm-amount-fields for clawbackFromAMM', () => {
               setTab('clawbackFromAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="amm-amount-fields"]')).toBeNull();
          });

          it('should not render amm-amount-fields for voteAMM', () => {
               setTab('voteAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="amm-amount-fields"]')).toBeNull();
          });

          it('should not render amm-amount-fields for bidAMM', () => {
               setTab('bidAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="amm-amount-fields"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Create AMM / Vote AMM trading fee
     // ---------------------------------------------------------------------

     describe('Trading fee field — createAMM and voteAMM', () => {
          it('should render the Trading Fee label for createAMM', () => {
               setTab('createAMM');
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="ammTradingFee"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Trading Fee (%)');
          });

          it('should render the Trading Fee description', () => {
               setTab('createAMM');
               expect(fixture.nativeElement.textContent).toContain('Fee charged on every swap (0% – 1%).');
          });

          it('should render the Trading Fee input with placeholder', () => {
               setTab('createAMM');
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const feeInput = Array.from(inputs).find(i => i.placeholder === 'e.g. 0.3');
               expect(feeInput).toBeTruthy();
          });

          it('should bind tradingFeeField to the fee input', () => {
               store.tradingFeeField.set('0.25');
               setTab('createAMM');
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const feeInput = Array.from(inputs).find(i => i.placeholder === 'e.g. 0.3');
               expect(feeInput!.value).toBe('0.25');
          });

          it('should call setField("tradingFeeField", ...) on fee input change', () => {
               setTab('createAMM');
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const feeInput = Array.from(inputs).find(i => i.placeholder === 'e.g. 0.3')!;
               feeInput.value = '0.5';
               feeInput.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('tradingFeeField', '0.5');
          });

          it('should render the trading fee helper toggle button', () => {
               setTab('createAMM');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               expect(toggles.length).toBeGreaterThanOrEqual(1);
          });

          it('should call toggleTradingFeeHelper when the trading fee toggle is clicked', () => {
               setTab('createAMM');
               spyOn(component, 'toggleTradingFeeHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleTradingFeeHelper).toHaveBeenCalled();
          });

          it('should not render the invalid trading fee error when value is valid', () => {
               store.tradingFeeField.set('0.5');
               setTab('createAMM');
               expect(fixture.nativeElement.textContent).not.toContain('Trading Fee must be a number between 0 and 1.');
          });

          it('should render the invalid trading fee error when value is invalid', () => {
               store.tradingFeeField.set('2');
               setTab('createAMM');
               expect(fixture.nativeElement.textContent).toContain('Trading Fee must be a number between 0 and 1.');
          });

          it('should apply border-red-500 to the fee input when invalid', () => {
               store.tradingFeeField.set('2');
               setTab('createAMM');
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const feeInput = Array.from(inputs).find(i => i.placeholder === 'e.g. 0.3')!;
               expect(feeInput.classList.contains('border-red-500')).toBeTrue();
          });

          it('should not apply border-red-500 to the fee input when valid', () => {
               store.tradingFeeField.set('0.5');
               setTab('createAMM');
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const feeInput = Array.from(inputs).find(i => i.placeholder === 'e.g. 0.3')!;
               expect(feeInput.classList.contains('border-red-500')).toBeFalse();
          });

          it('should render the Trading Fee field for voteAMM too', () => {
               setTab('voteAMM');
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="ammTradingFee"]');
               expect(label).toBeTruthy();
          });

          it('should not render the Trading Fee field for other tabs', () => {
               setTab('depositToAMM');
               expect(fixture.nativeElement.querySelector('label[for="ammTradingFee"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // LP Token Balance (createAMM)
     // ---------------------------------------------------------------------

     describe('LP Token Balance — createAMM', () => {
          it('should render the LP Token Balance label', () => {
               setTab('createAMM');
               const labels = Array.from(fixture.nativeElement.querySelectorAll('label.label-primary'));
               const lpLabel = labels.find((l: any) => l.textContent.trim() === 'LP Token Balance');
               expect(lpLabel).toBeTruthy();
          });

          it('should render the LP Token Balance readonly input with store value', () => {
               store.lpTokenBalance.set('150.5');
               setTab('createAMM');
               const readonlyInputs = Array.from(fixture.nativeElement.querySelectorAll('input.input-disabled')) as HTMLInputElement[];
               const lpInput = readonlyInputs.find(i => i.value === '150.5');
               expect(lpInput).toBeTruthy();
          });

          it('should fall back to "0" for LP Token Balance when store value is empty', () => {
               store.lpTokenBalance.set('');
               setTab('createAMM');
               const readonlyInputs = Array.from(fixture.nativeElement.querySelectorAll('input.input-disabled')) as HTMLInputElement[];
               const lpInput = readonlyInputs.find(i => i.value === '0');
               expect(lpInput).toBeTruthy();
          });

          it('should call toggleLpTokenBalanceHelper when the LP toggle is clicked', () => {
               setTab('createAMM');
               spyOn(component, 'toggleLpTokenBalanceHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               // Second toggle belongs to LP Token Balance
               (toggles[1] as HTMLButtonElement).click();
               expect(component.toggleLpTokenBalanceHelper).toHaveBeenCalled();
          });

          it('should not render LP Token Balance for voteAMM', () => {
               setTab('voteAMM');
               const labels = Array.from(fixture.nativeElement.querySelectorAll('label.label-primary'));
               const lpLabel = labels.find((l: any) => l.textContent.trim() === 'LP Token Balance');
               expect(lpLabel).toBeUndefined();
          });
     });

     // ---------------------------------------------------------------------
     // Bid AMM fields
     // ---------------------------------------------------------------------

     describe('Bid AMM fields', () => {
          beforeEach(() => {
               setTab('bidAMM');
          });

          it('should render the Bid Minimum label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="bidMinimum"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Bid Minimum');
          });

          it('should render the Bid Maximum label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="bidMaximum"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Bid Maximum');
          });

          it('should render the Maximum Lowest Bid label', () => {
               expect(fixture.nativeElement.textContent).toContain('Maximum Lowest Bid');
          });

          it('should render the Current Time Interval label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="currentTimeInterval"]');
               expect(label).toBeTruthy();
          });

          it('should render the Auction Slot Price label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="auctionSlotPrice"]');
               expect(label).toBeTruthy();
          });

          it('should render the Authorized Accounts label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="ammAuthAccounts"]');
               expect(label).toBeTruthy();
          });

          it('should render the Bid Minimum input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const bidMinInput = Array.from(inputs).find(i => i.placeholder === 'e.g. 0.3');
               expect(bidMinInput).toBeTruthy();
          });

          it('should render the Bid Maximum input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const bidMaxInput = Array.from(inputs).find(i => i.placeholder === 'e.g. 1.0');
               expect(bidMaxInput).toBeTruthy();
          });

          it('should bind bidMinimum to the Bid Minimum input', () => {
               store.bidMinimum.set('0.5');
               fixture.detectChanges();
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const bidMinInput = Array.from(inputs).find(i => i.placeholder === 'e.g. 0.3');
               expect(bidMinInput!.value).toBe('0.5');
          });

          it('should bind bidMaximum to the Bid Maximum input', () => {
               store.bidMaximum.set('2.5');
               fixture.detectChanges();
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const bidMaxInput = Array.from(inputs).find(i => i.placeholder === 'e.g. 1.0');
               expect(bidMaxInput!.value).toBe('2.5');
          });

          it('should call setField("bidMinimum", ...) on Bid Minimum input change', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const bidMinInput = Array.from(inputs).find(i => i.placeholder === 'e.g. 0.3')!;
               bidMinInput.value = '1';
               bidMinInput.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('bidMinimum', '1');
          });

          it('should call setField("bidMaximum", ...) on Bid Maximum input change', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const bidMaxInput = Array.from(inputs).find(i => i.placeholder === 'e.g. 1.0')!;
               bidMaxInput.value = '3';
               bidMaxInput.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('bidMaximum', '3');
          });

          it('should render the invalid Bid Minimum error when invalid', () => {
               store.bidMinimum.set('-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Bid Minimum must be a positive number.');
          });

          it('should render the invalid Bid Maximum error when invalid', () => {
               store.bidMaximum.set('0');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Bid Maximum must be a positive number.');
          });

          it('should apply border-red-500 to the Bid Minimum input when invalid', () => {
               store.bidMinimum.set('-1');
               fixture.detectChanges();
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const bidMinInput = Array.from(inputs).find(i => i.placeholder === 'e.g. 0.3')!;
               expect(bidMinInput.classList.contains('border-red-500')).toBeTrue();
          });

          it('should apply border-red-500 to the Bid Maximum input when invalid', () => {
               store.bidMaximum.set('0');
               fixture.detectChanges();
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const bidMaxInput = Array.from(inputs).find(i => i.placeholder === 'e.g. 1.0')!;
               expect(bidMaxInput.classList.contains('border-red-500')).toBeTrue();
          });

          it('should call toggleBidMinimumHelper when the Bid Minimum toggle is clicked', () => {
               spyOn(component, 'toggleBidMinimumHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleBidMinimumHelper).toHaveBeenCalled();
          });

          it('should call toggleBidMaximumHelper when the Bid Maximum toggle is clicked', () => {
               spyOn(component, 'toggleBidMaximumHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[1] as HTMLButtonElement).click();
               expect(component.toggleBidMaximumHelper).toHaveBeenCalled();
          });

          it('should call toggleMaximumLowestBidHelper when the Maximum Lowest Bid toggle is clicked', () => {
               spyOn(component, 'toggleMaximumLowestBidHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[2] as HTMLButtonElement).click();
               expect(component.toggleMaximumLowestBidHelper).toHaveBeenCalled();
          });

          it('should call toggleCurrentTimeIntervalHelper when the Current Time Interval toggle is clicked', () => {
               spyOn(component, 'toggleCurrentTimeIntervalHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[3] as HTMLButtonElement).click();
               expect(component.toggleCurrentTimeIntervalHelper).toHaveBeenCalled();
          });

          it('should call toggleAuctionSlotPriceHelper when the Auction Slot Price toggle is clicked', () => {
               spyOn(component, 'toggleAuctionSlotPriceHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[4] as HTMLButtonElement).click();
               expect(component.toggleAuctionSlotPriceHelper).toHaveBeenCalled();
          });

          it('should call toggleAuthorizedAccountsHelper when the Authorized Accounts toggle is clicked', () => {
               spyOn(component, 'toggleAuthorizedAccountsHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[5] as HTMLButtonElement).click();
               expect(component.toggleAuthorizedAccountsHelper).toHaveBeenCalled();
          });

          it('should render the Maximum Lowest Bid readonly input with store value', () => {
               store.setMaximumLowestBid.set(12.34);
               fixture.detectChanges();
               const readonlyInputs = Array.from(fixture.nativeElement.querySelectorAll('input.input-disabled')) as HTMLInputElement[];
               expect(readonlyInputs.some(i => i.value === '12.34')).toBeTrue();
          });

          it('should render the Current Time Interval readonly input with store value', () => {
               store.currentTimeInterval.set(5);
               fixture.detectChanges();
               const readonlyInputs = Array.from(fixture.nativeElement.querySelectorAll('input.input-disabled')) as HTMLInputElement[];
               expect(readonlyInputs.some(i => i.value === '5')).toBeTrue();
          });

          it('should render the Auction Slot Price readonly input with store value', () => {
               store.auctionSlotPrice.set(99);
               fixture.detectChanges();
               const readonlyInputs = Array.from(fixture.nativeElement.querySelectorAll('input.input-disabled')) as HTMLInputElement[];
               expect(readonlyInputs.some(i => i.value === '99')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Authorized Accounts
     // ---------------------------------------------------------------------

     describe('Authorized Accounts — bidAMM', () => {
          beforeEach(() => {
               setTab('bidAMM');
          });

          it('should render the empty authorized accounts input when no accounts exist', () => {
               store.authorizedAccounts.set([]);
               fixture.detectChanges();
               const inputs = fixture.nativeElement.querySelectorAll('.authorized-accounts-list input.input-base');
               expect(inputs.length).toBe(1);
          });

          it('should render the authorized account input placeholder when empty', () => {
               store.authorizedAccounts.set([]);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('.authorized-accounts-list input.input-base');
               expect(input.placeholder).toBe('rAuthorizedAddress...');
          });

          it('should render one input per authorized account row', () => {
               store.authorizedAccounts.set(['rOne', 'rTwo', 'rThree']);
               fixture.detectChanges();
               const rows = fixture.nativeElement.querySelectorAll('.authorized-account-row');
               expect(rows.length).toBe(3);
          });

          it('should render the remove button for each row', () => {
               store.authorizedAccounts.set(['rOne', 'rTwo']);
               fixture.detectChanges();
               const removeButtons = fixture.nativeElement.querySelectorAll('.authorized-account-remove');
               expect(removeButtons.length).toBe(2);
          });

          it('should render the trash-2 lucide icon in the remove button', () => {
               store.authorizedAccounts.set(['rOne']);
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('.authorized-account-remove lucide-icon[name="trash-2"]');
               expect(icon).toBeTruthy();
          });

          it('should call removeAuthorizedAccount when the remove button is clicked', () => {
               store.authorizedAccounts.set(['rOne', 'rTwo']);
               fixture.detectChanges();
               spyOn(component, 'removeAuthorizedAccount');
               const removeBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.authorized-account-remove');
               removeBtn.click();
               expect(component.removeAuthorizedAccount).toHaveBeenCalledWith(0);
          });

          it('should render the Add account button when under the maximum', () => {
               store.authorizedAccounts.set(['rOne']);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.authorized-account-add')).toBeTruthy();
          });

          it('should render the plus lucide icon in the Add account button', () => {
               store.authorizedAccounts.set(['rOne']);
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('.authorized-account-add lucide-icon[name="plus"]');
               expect(icon).toBeTruthy();
          });

          it('should call addAuthorizedAccount when the Add account button is clicked', () => {
               store.authorizedAccounts.set(['rOne']);
               fixture.detectChanges();
               spyOn(component, 'addAuthorizedAccount');
               const addBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.authorized-account-add');
               addBtn.click();
               expect(component.addAuthorizedAccount).toHaveBeenCalled();
          });

          it('should not render the Add account button when at the maximum', () => {
               store.authorizedAccounts.set(['r1', 'r2', 'r3', 'r4']);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.authorized-account-add')).toBeNull();
          });

          it('should render the invalid authorized account error when invalid', () => {
               store.authorizedAccounts.set(['not-valid']);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Authorized Account 1 must be a valid XRP address.');
          });

          it('should not render the invalid authorized account error when valid', () => {
               store.authorizedAccounts.set(['rValidAddress123']);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Authorized Account 1 must be a valid XRP address.');
          });

          it('should apply border-red-500 to the input when invalid', () => {
               store.authorizedAccounts.set(['not-valid']);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('.authorized-account-row input.input-base');
               expect(input.classList.contains('border-red-500')).toBeTrue();
          });

          it('should not apply border-red-500 to the input when valid', () => {
               store.authorizedAccounts.set(['rValidAddress123']);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('.authorized-account-row input.input-base');
               expect(input.classList.contains('border-red-500')).toBeFalse();
          });

          it('should call onAuthorizedAccountChange when an authorized account input changes', () => {
               store.authorizedAccounts.set(['rOne']);
               fixture.detectChanges();
               spyOn(component, 'onAuthorizedAccountChange');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('.authorized-account-row input.input-base');
               input.value = 'rNew';
               input.dispatchEvent(new Event('input'));
               expect(component.onAuthorizedAccountChange).toHaveBeenCalledWith(0, 'rNew');
          });

          it('should call onAuthorizedAccountChange when the empty input changes', () => {
               store.authorizedAccounts.set([]);
               fixture.detectChanges();
               spyOn(component, 'onAuthorizedAccountChange');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('.authorized-accounts-list input.input-base');
               input.value = 'rFirst';
               input.dispatchEvent(new Event('input'));
               expect(component.onAuthorizedAccountChange).toHaveBeenCalledWith(0, 'rFirst');
          });

          it('should render aria-label for each authorized account input', () => {
               store.authorizedAccounts.set(['rOne', 'rTwo']);
               fixture.detectChanges();
               const inputs = Array.from(fixture.nativeElement.querySelectorAll('.authorized-account-row input.input-base')) as HTMLInputElement[];
               expect(inputs[0].getAttribute('aria-label')).toBe('Authorized account 1');
               expect(inputs[1].getAttribute('aria-label')).toBe('Authorized account 2');
          });

          it('should render aria-label for each remove button', () => {
               store.authorizedAccounts.set(['rOne', 'rTwo']);
               fixture.detectChanges();
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('.authorized-account-remove')) as HTMLButtonElement[];
               expect(buttons[0].getAttribute('aria-label')).toBe('Remove authorized account 1');
               expect(buttons[1].getAttribute('aria-label')).toBe('Remove authorized account 2');
          });
     });

     // ---------------------------------------------------------------------
     // Deposit / Withdraw options
     // ---------------------------------------------------------------------

     describe('Deposit / Withdraw options — depositToAMM', () => {
          it('should render deposit-amm when ammAction is deposit', () => {
               store.ammAction.set('deposit');
               setTab('depositToAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="deposit-amm"]')).toBeTruthy();
               expect(fixture.nativeElement.querySelector('[data-testid="withdrawl-amm"]')).toBeNull();
          });

          it('should render withdrawl-amm when ammAction is withdraw', () => {
               store.ammAction.set('withdraw');
               setTab('depositToAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="withdrawl-amm"]')).toBeTruthy();
               expect(fixture.nativeElement.querySelector('[data-testid="deposit-amm"]')).toBeNull();
          });

          it('should switch between deposit-amm and withdrawl-amm when ammAction changes', () => {
               store.ammAction.set('deposit');
               setTab('depositToAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="deposit-amm"]')).toBeTruthy();

               store.ammAction.set('withdraw');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="withdrawl-amm"]')).toBeTruthy();
          });

          it('should not render deposit-amm or withdrawl-amm for other tabs', () => {
               setTab('createAMM');
               expect(fixture.nativeElement.querySelector('[data-testid="deposit-amm"]')).toBeNull();
               expect(fixture.nativeElement.querySelector('[data-testid="withdrawl-amm"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Clawback
     // ---------------------------------------------------------------------

     describe('Clawback — clawbackFromAMM', () => {
          beforeEach(() => {
               setTab('clawbackFromAMM');
          });

          it('should render the Maximum Token Amount label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="clawbackAmount"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Maximum Token Amount (optional)');
          });

          it('should render the Holder Address label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="lpTokenClawbackHolder"]');
               expect(label).toBeTruthy();
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the clawback amount input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#clawbackAmount');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('Enter maximum token amount');
          });

          it('should bind withdrawlLpTokenFromPoolField to the clawback amount input', () => {
               store.withdrawlLpTokenFromPoolField.set('5');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#clawbackAmount');
               expect(input.value).toBe('5');
          });

          it('should call setField("withdrawlLpTokenFromPoolField", ...) on clawback amount change', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#clawbackAmount');
               input.value = '10';
               input.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('withdrawlLpTokenFromPoolField', '10');
          });

          it('should render the invalid clawback amount error when invalid', () => {
               store.withdrawlLpTokenFromPoolField.set('-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Maximum Token Amount must be a positive number.');
          });

          it('should not render the invalid clawback amount error when valid', () => {
               store.withdrawlLpTokenFromPoolField.set('5');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Maximum Token Amount must be a positive number.');
          });

          it('should apply border-red-500 to the clawback amount input when invalid', () => {
               store.withdrawlLpTokenFromPoolField.set('-1');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#clawbackAmount');
               expect(input.classList.contains('border-red-500')).toBeTrue();
          });

          it('should not apply border-red-500 to the clawback amount input when valid', () => {
               store.withdrawlLpTokenFromPoolField.set('5');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#clawbackAmount');
               expect(input.classList.contains('border-red-500')).toBeFalse();
          });

          it('should call toggleClawbackAmountHelper when the clawback amount toggle is clicked', () => {
               spyOn(component, 'toggleClawbackAmountHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleClawbackAmountHelper).toHaveBeenCalled();
          });

          it('should call toggleClawbackHolderHelper when the clawback holder toggle is clicked', () => {
               spyOn(component, 'toggleClawbackHolderHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[1] as HTMLButtonElement).click();
               expect(component.toggleClawbackHolderHelper).toHaveBeenCalled();
          });

          it('should render the holder address select-search-dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown).toBeTruthy();
          });

          it('should pass destinationItems to the holder dropdown', () => {
               const items = [{ id: 'rHolder', display: 'Holder' }];
               fixture.componentRef.setInput('destinationItems', items);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual(items);
          });

          it('should pass selectedDestinationItem to the holder dropdown', () => {
               const selected = { id: 'rHolder', display: 'Holder' };
               fixture.componentRef.setInput('selectedDestinationItem', selected);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(selected);
          });

          it('should pass destinationSearchQuery to the holder dropdown', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'rHold');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.searchQueryInput).toBe('rHold');
          });

          it('should pass validateXrpAddress=true to the holder dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.validateXrpAddress).toBeTrue();
          });

          it('should pass validateOn=blur to the holder dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.validateOn).toBe('blur');
          });

          it('should pass closeWhenInvalid=true to the holder dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.closeWhenInvalid).toBeTrue();
          });

          it('should pass placeholder "Enter or select holder address" to the holder dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.placeholder).toBe('Enter or select holder address');
          });

          it('should wire (searchQueryChange) from the holder dropdown', () => {
               spyOn(component.destinationSearchQueryChange, 'emit');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.searchQueryChange.emit('rHold');
               expect(component.destinationSearchQueryChange.emit).toHaveBeenCalledWith('rHold');
          });

          it('should wire (valueChange) from the holder dropdown', () => {
               spyOn(component.destinationValueChange, 'emit');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit({ id: 'rHolder' });
               expect(component.destinationValueChange.emit).toHaveBeenCalledWith({ id: 'rHolder' });
          });

          it('should wire (isValid) from the holder dropdown to onDestinationValidationChange', () => {
               spyOn(component, 'onDestinationValidationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onDestinationValidationChange).toHaveBeenCalledWith(true);
          });
     });

     // ---------------------------------------------------------------------
     // Swap Destination
     // ---------------------------------------------------------------------

     describe('Swap destination — swapViaAMM', () => {
          beforeEach(() => {
               setTab('swapViaAMM');
          });

          it('should render the Destination Account label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="swapDestinationAccount"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Destination Account (optional)');
          });

          it('should render the destination description', () => {
               expect(fixture.nativeElement.textContent).toContain('Choose another account to receive the tokens');
          });

          it('should call toggleSwapDestinationHelper when the swap destination toggle is clicked', () => {
               spyOn(component, 'toggleSwapDestinationHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleSwapDestinationHelper).toHaveBeenCalled();
          });

          it('should render the swap destination select-search-dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown).toBeTruthy();
          });

          it('should pass destinationItems to the swap dropdown', () => {
               const items = [{ id: 'rDest', display: 'Dest' }];
               fixture.componentRef.setInput('destinationItems', items);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual(items);
          });

          it('should pass selectedDestinationItem to the swap dropdown', () => {
               const selected = { id: 'rDest', display: 'Dest' };
               fixture.componentRef.setInput('selectedDestinationItem', selected);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(selected);
          });

          it('should pass destinationSearchQuery to the swap dropdown', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'rDest');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.searchQueryInput).toBe('rDest');
          });

          it('should pass validateXrpAddress=true to the swap dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.validateXrpAddress).toBeTrue();
          });

          it('should pass validateOn=blur to the swap dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.validateOn).toBe('blur');
          });

          it('should pass closeWhenInvalid=true to the swap dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.closeWhenInvalid).toBeTrue();
          });

          it('should pass placeholder "Enter or select destination address" to the swap dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.placeholder).toBe('Enter or select destination address');
          });

          it('should wire (searchQueryChange) from the swap dropdown', () => {
               spyOn(component.destinationSearchQueryChange, 'emit');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.searchQueryChange.emit('rDest');
               expect(component.destinationSearchQueryChange.emit).toHaveBeenCalledWith('rDest');
          });

          it('should wire (valueChange) from the swap dropdown', () => {
               spyOn(component.destinationValueChange, 'emit');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit({ id: 'rDest' });
               expect(component.destinationValueChange.emit).toHaveBeenCalledWith({ id: 'rDest' });
          });

          it('should wire (isValid) from the swap dropdown to onDestinationValidationChange', () => {
               spyOn(component, 'onDestinationValidationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onDestinationValidationChange).toHaveBeenCalledWith(true);
          });
     });

     // ---------------------------------------------------------------------
     // isInvalidTradingFee
     // ---------------------------------------------------------------------

     describe('isInvalidTradingFee', () => {
          it('should treat empty string as invalid', () => {
               expect(component.isInvalidTradingFee('')).toBeTrue();
          });

          it('should treat non-numeric string as invalid', () => {
               expect(component.isInvalidTradingFee('abc')).toBeTrue();
          });

          it('should treat negative number as invalid', () => {
               expect(component.isInvalidTradingFee('-0.1')).toBeTrue();
          });

          it('should treat zero as valid (0% is allowed)', () => {
               expect(component.isInvalidTradingFee('0')).toBeFalse();
          });

          it('should treat 1 as valid (1% is allowed)', () => {
               expect(component.isInvalidTradingFee('1')).toBeFalse();
          });

          it('should treat > 1 as invalid', () => {
               expect(component.isInvalidTradingFee('1.5')).toBeTrue();
          });

          it('should treat a value between 0 and 1 as valid', () => {
               expect(component.isInvalidTradingFee('0.3')).toBeFalse();
          });

          it('should treat whitespace-only input as invalid', () => {
               expect(component.isInvalidTradingFee('   ')).toBeTrue();
          });

          it('should treat null as invalid', () => {
               expect(component.isInvalidTradingFee(null as any)).toBeTrue();
          });

          it('should treat undefined as invalid', () => {
               expect(component.isInvalidTradingFee(undefined as any)).toBeTrue();
          });

          it('should treat "Infinity" as invalid', () => {
               expect(component.isInvalidTradingFee('Infinity')).toBeTrue();
          });

          it('should treat "NaN" as invalid', () => {
               expect(component.isInvalidTradingFee('NaN')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // isInvalidPositiveAmount
     // ---------------------------------------------------------------------

     describe('isInvalidPositiveAmount', () => {
          it('should treat empty string as invalid', () => {
               expect(component.isInvalidPositiveAmount('')).toBeTrue();
          });

          it('should treat non-numeric string as invalid', () => {
               expect(component.isInvalidPositiveAmount('abc')).toBeTrue();
          });

          it('should treat negative number as invalid', () => {
               expect(component.isInvalidPositiveAmount('-1')).toBeTrue();
          });

          it('should treat zero as invalid', () => {
               expect(component.isInvalidPositiveAmount('0')).toBeTrue();
          });

          it('should treat positive number as valid', () => {
               expect(component.isInvalidPositiveAmount('5')).toBeFalse();
          });

          it('should treat positive decimal as valid', () => {
               expect(component.isInvalidPositiveAmount('0.25')).toBeFalse();
          });

          it('should treat whitespace-only input as invalid', () => {
               expect(component.isInvalidPositiveAmount('   ')).toBeTrue();
          });

          it('should treat null as invalid', () => {
               expect(component.isInvalidPositiveAmount(null as any)).toBeTrue();
          });

          it('should treat undefined as invalid', () => {
               expect(component.isInvalidPositiveAmount(undefined as any)).toBeTrue();
          });

          it('should treat "Infinity" as invalid', () => {
               expect(component.isInvalidPositiveAmount('Infinity')).toBeTrue();
          });

          it('should treat "NaN" as invalid', () => {
               expect(component.isInvalidPositiveAmount('NaN')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // isAuthorizedAccountValid
     // ---------------------------------------------------------------------

     describe('isAuthorizedAccountValid', () => {
          it('should treat empty string as invalid', () => {
               expect(component.isAuthorizedAccountValid('')).toBeFalse();
          });

          it('should treat non-XRP address as invalid', () => {
               expect(component.isAuthorizedAccountValid('not-an-address')).toBeFalse();
          });

          it('should treat a valid XRP address as valid', () => {
               expect(component.isAuthorizedAccountValid('rValidAddress123')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // onAuthorizedAccountChange
     // ---------------------------------------------------------------------

     describe('onAuthorizedAccountChange', () => {
          it('should update the authorized account at the given index', () => {
               store.authorizedAccounts.set(['rOne', 'rTwo']);
               component.onAuthorizedAccountChange(0, 'rUpdated');
               expect(component.authorizedAccounts()[0]).toBe('rUpdated');
          });

          it('should emit authorizedAccountsChange', () => {
               store.authorizedAccounts.set(['rOne']);
               spyOn(component.authorizedAccountsChange, 'emit');
               component.onAuthorizedAccountChange(0, 'rUpdated');
               expect(component.authorizedAccountsChange.emit).toHaveBeenCalledWith(['rUpdated']);
          });

          it('should call store.setField with updated accounts', () => {
               store.authorizedAccounts.set(['rOne']);
               component.onAuthorizedAccountChange(0, 'rUpdated');
               expect(store.setField).toHaveBeenCalledWith('authorizedAccounts', ['rUpdated']);
          });

          it('should create the array when no accounts exist', () => {
               store.authorizedAccounts.set([]);
               component.onAuthorizedAccountChange(0, 'rFirst');
               expect(component.authorizedAccounts()).toEqual(['rFirst']);
          });
     });

     // ---------------------------------------------------------------------
     // onDestinationValidationChange
     // ---------------------------------------------------------------------

     describe('onDestinationValidationChange', () => {
          it('should update destinationValid signal', () => {
               component.onDestinationValidationChange(true);
               expect(component.destinationValid()).toBeTrue();

               component.onDestinationValidationChange(false);
               expect(component.destinationValid()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling (all toggle* methods)
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showTradingFeeHelper', () => {
               const before = component.showTradingFeeHelper();
               component.toggleTradingFeeHelper();
               expect(component.showTradingFeeHelper()).toBe(!before);
          });

          it('should toggle showLpTokenBalanceHelper', () => {
               const before = component.showLpTokenBalanceHelper();
               component.toggleLpTokenBalanceHelper();
               expect(component.showLpTokenBalanceHelper()).toBe(!before);
          });

          it('should toggle bidMinimumHelper', () => {
               const before = component.bidMinimumHelper();
               component.toggleBidMinimumHelper();
               expect(component.bidMinimumHelper()).toBe(!before);
          });

          it('should toggle bidMaximumHelper', () => {
               const before = component.bidMaximumHelper();
               component.toggleBidMaximumHelper();
               expect(component.bidMaximumHelper()).toBe(!before);
          });

          it('should toggle maximumLowestBidHelper', () => {
               const before = component.maximumLowestBidHelper();
               component.toggleMaximumLowestBidHelper();
               expect(component.maximumLowestBidHelper()).toBe(!before);
          });

          it('should toggle showCurrentTimeIntervalHelper', () => {
               const before = component.showCurrentTimeIntervalHelper();
               component.toggleCurrentTimeIntervalHelper();
               expect(component.showCurrentTimeIntervalHelper()).toBe(!before);
          });

          it('should toggle showAuctionSlotPriceHelper', () => {
               const before = component.showAuctionSlotPriceHelper();
               component.toggleAuctionSlotPriceHelper();
               expect(component.showAuctionSlotPriceHelper()).toBe(!before);
          });

          it('should toggle authorizedAccountsHelper', () => {
               const before = component.authorizedAccountsHelper();
               component.toggleAuthorizedAccountsHelper();
               expect(component.authorizedAccountsHelper()).toBe(!before);
          });

          it('should toggle showClawbackAmountHelper', () => {
               const before = component.showClawbackAmountHelper();
               component.toggleClawbackAmountHelper();
               expect(component.showClawbackAmountHelper()).toBe(!before);
          });

          it('should toggle showClawbackHolderHelper', () => {
               const before = component.showClawbackHolderHelper();
               component.toggleClawbackHolderHelper();
               expect(component.showClawbackHolderHelper()).toBe(!before);
          });

          it('should toggle showSwapDestinationHelper', () => {
               const before = component.showSwapDestinationHelper();
               component.toggleSwapDestinationHelper();
               expect(component.showSwapDestinationHelper()).toBe(!before);
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should not throw when all signals are empty', () => {
               store.weWantAmount.set('');
               store.weSpendAmount.set('');
               store.tradingFeeField.set('');
               store.bidMinimum.set('');
               store.bidMaximum.set('');
               store.lpTokenBalance.set('');
               store.withdrawlLpTokenFromPoolField.set('');
               store.authorizedAccounts.set([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should render all authorized account rows up to max', () => {
               store.authorizedAccounts.set(['r1', 'r2', 'r3', 'r4']);
               setTab('bidAMM');
               const rows = fixture.nativeElement.querySelectorAll('.authorized-account-row');
               expect(rows.length).toBe(4);
          });

          it('should handle empty authorized accounts list', () => {
               store.authorizedAccounts.set([]);
               setTab('bidAMM');
               const rows = fixture.nativeElement.querySelectorAll('.authorized-account-row');
               expect(rows.length).toBe(0);
          });

          it('should handle very long authorized account list beyond max', () => {
               store.authorizedAccounts.set(['r1', 'r2', 'r3', 'r4', 'r5']);
               setTab('bidAMM');
               const rows = fixture.nativeElement.querySelectorAll('.authorized-account-row');
               expect(rows.length).toBe(5);
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

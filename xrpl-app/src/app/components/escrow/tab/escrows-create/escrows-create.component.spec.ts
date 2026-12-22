import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, Directive } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { EscrowsCreateComponent } from './escrows-create.component';
import { EscrowStoreService } from '../../../../services/escrow/escrow-store/escrow-store.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TransactionDropdownService } from '../../../../services/transaction-dropdown/transaction-dropdown.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { EscrowTransactionViewModelService } from '../../../../services/escrow/escrow-transaction-view-model/escrow-transaction-view-model.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import {
     heroQuestionMarkCircle,
     heroExclamationTriangle,
     heroClipboardDocumentList,
} from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: `
          <div data-testid="select-dropdown"
               [attr.data-placeholder]="placeholder"
               [attr.data-empty]="emptyMessage"
               [attr.data-required]="required"
               [attr.data-validate]="validateOn"
               [attr.data-xrp]="validateXrpAddress"
               [attr.data-clear]="showClearButton"
               [attr.data-escape]="clearOnEscape"
               [attr.data-close]="closeWhenInvalid"
               [attr.data-inline]="showInlineErrorMessage"
               [attr.data-short]="showShortAddress"
               [attr.data-disable-current]="disableCurrentAccount"></div>
     `,
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() searchQueryInput: any;
     @Input() required: any;
     @Input() showInlineErrorMessage: any;
     @Input() showShortAddress: any;
     @Input() validateXrpAddress: any;
     @Input() validateOn: any;
     @Input() showClearButton: any;
     @Input() clearOnEscape: any;
     @Input() closeWhenInvalid: any;
     @Input() disableCurrentAccount: any;
     @Input() placeholder: any;
     @Input() emptyMessage: any;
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

@Component({
     selector: 'app-xrpl-expiration-input',
     standalone: true,
     template: '<div data-testid="expiration-input" [attr.data-label]="label" [attr.data-type]="expirationType" [attr.data-error]="showError"></div>',
})
class StubXrplExpirationInputComponent {
     @Input() expirationSignal: any;
     @Input() setExpiration: any;
     @Input() enableSignal: any;
     @Input() setEnable: any;
     @Input() optionsEnabledSignal: any;
     @Input() resetWhenOptionsDisabled: any;
     @Input() showError: any;
     @Input() errorMessage: any;
     @Input() expirationType: any;
     @Input() label: any;
     @Input() hint: any;
}

@Directive({
     selector: '[app-focus-border]',
     standalone: true,
})
class StubFocusBorderDirective {}

/* ==================== TEST SUITE ==================== */

describe('EscrowsCreateComponent', () => {
     let component: EscrowsCreateComponent;
     let fixture: ComponentFixture<EscrowsCreateComponent>;

     let escrowStoreService: any;
     let currencyStoreService: any;
     let trustlineCurrencyService: any;
     let mptStoreService: any;
     let txUiService: any;
     let transactionDropdownService: any;
     let mptUtilService: any;
     let utilsService: any;
     let viewModel: any;
     let trustlineUtilService: any;
     let xrplTxOptionsStore: any;
     let copyUtilService: jasmine.SpyObj<CopyUtilService>;

     const mockCurrencyItems = [
          { id: 'XRP', display: 'XRP' },
          { id: 'USD', display: 'USD' },
          { id: 'MPT', display: 'MPT Token' },
     ];

     const mockIssuerItems = [
          { id: 'rIssuer1', display: 'Issuer 1' },
          { id: 'rIssuer2', display: 'Issuer 2' },
     ];

     const mockMptItems = [
          { id: 'mpt1', display: 'MPT Token 1', secondary: 'Token 1' },
          { id: 'mpt2', display: 'MPT Token 2', secondary: 'Token 2' },
     ];

     const mockDestinationItems = [
          { id: 'rDest1', display: 'Destination 1' },
          { id: 'rDest2', display: 'Destination 2' },
     ];

     beforeEach(async () => {
          escrowStoreService = {
               setField: jasmine.createSpy('setField'),
               destination: signal(''),
               amount: signal(''),
               enableEscrowFinishAfterExpirationDate: signal(false),
               escrowFinishAfterExpirationDate: signal(''),
               enableEscrowCancelAfterExpirationDate: signal(false),
               escrowCancelAfterExpirationDate: signal(''),
               condition: signal(''),
               fulfillment: signal(''),
          };

          currencyStoreService = {
               currency: signal('XRP'),
               issuer: signal(''),
               balance: signal('0'),
          };

          trustlineCurrencyService = {
               selectCurrency: jasmine.createSpy('selectCurrency'),
               selectIssuer: jasmine.createSpy('selectIssuer'),
               currencyItems: jasmine.createSpy('currencyItems').and.returnValue(mockCurrencyItems),
               issuerItems: jasmine.createSpy('issuerItems').and.returnValue(mockIssuerItems),
               refreshCurrentBalance: jasmine.createSpy('refreshCurrentBalance').and.resolveTo(),
          };

          mptStoreService = {
               existingMpts: signal([]),
               mptIssuanceId: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          txUiService = {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
          };

          transactionDropdownService = {};

          mptUtilService = {
               computeMptItems: jasmine.createSpy('computeMptItems').and.returnValue(mockMptItems),
               computeSelectedMptItem: jasmine.createSpy('computeSelectedMptItem').and.returnValue(mockMptItems[0]),
          };

          utilsService = {
               formatAmount: jasmine.createSpy('formatAmount').and.callFake((val: any) => val),
               preventNegative: jasmine.createSpy('preventNegative'),
          };

          viewModel = {
               refreshMpts: jasmine.createSpy('refreshMpts').and.resolveTo(),
               destinationItems: jasmine.createSpy('destinationItems').and.returnValue(mockDestinationItems),
               selectedDestinationItem: jasmine.createSpy('selectedDestinationItem').and.returnValue(mockDestinationItems[0]),
               destinationSearchQuery: signal(''),
               selectedDestinationAddress: signal(''),
          };

          trustlineUtilService = {
               loadTrustlines: jasmine.createSpy('loadTrustlines').and.resolveTo(),
          };

          xrplTxOptionsStore = {};

          copyUtilService = jasmine.createSpyObj('CopyUtilService', ['copyAndToast']);

          await TestBed.configureTestingModule({
               imports: [EscrowsCreateComponent, FormsModule, NgIcon],
               providers: [
                    { provide: EscrowStoreService, useValue: escrowStoreService },
                    { provide: CurrencyStoreService, useValue: currencyStoreService },
                    { provide: TrustlineCurrencyService, useValue: trustlineCurrencyService },
                    { provide: MptStoreService, useValue: mptStoreService },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: TransactionDropdownService, useValue: transactionDropdownService },
                    { provide: MptUtilService, useValue: mptUtilService },
                    { provide: UtilsService, useValue: utilsService },
                    { provide: EscrowTransactionViewModelService, useValue: viewModel },
                    { provide: TrustlineUtilService, useValue: trustlineUtilService },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStore },
                    { provide: CopyUtilService, useValue: copyUtilService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroQuestionMarkCircle,
                         heroExclamationTriangle,
                         heroClipboardDocumentList,
                    }),
               ],
          })
               .overrideComponent(EscrowsCreateComponent, {
                    set: {
                         imports: [
                              StubSelectSearchDropdownComponent,
                              StubFieldHelperComponent,
                              StubInputIconsComponent,
                              StubXrplExpirationInputComponent,
                              StubFocusBorderDirective,
                              FormsModule,
                              NgIcon,
                         ],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(EscrowsCreateComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          escrowStoreService.setField.calls.reset();
          trustlineCurrencyService.selectCurrency.calls.reset();
          trustlineCurrencyService.selectIssuer.calls.reset();
          trustlineUtilService.loadTrustlines.calls.reset();
          trustlineCurrencyService.refreshCurrentBalance.calls.reset();
          viewModel.refreshMpts.calls.reset();
          copyUtilService.copyAndToast.calls.reset();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should have isConditional input defaulting to false', () => {
               expect(component.isConditional).toBeFalse();
          });

          it('should accept isConditional input as true', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               expect(component.isConditional).toBeTrue();
          });

          it('should select XRP when item is null', async () => {
               await component.onCurrencySelected(null);
               expect(trustlineCurrencyService.selectCurrency).toHaveBeenCalledWith('XRP', false);
               expect(trustlineUtilService.loadTrustlines).toHaveBeenCalledWith(false);
               expect(trustlineCurrencyService.refreshCurrentBalance).not.toHaveBeenCalled();
          });

          it('should select USD currency and load trustlines', async () => {
               const item = { id: 'USD', display: 'USD' } as SelectItem;
               await component.onCurrencySelected(item);
               expect(trustlineCurrencyService.selectCurrency).toHaveBeenCalledWith('USD', false);
               expect(trustlineUtilService.loadTrustlines).toHaveBeenCalledWith(false);
               expect(trustlineCurrencyService.refreshCurrentBalance).not.toHaveBeenCalled();
               expect(viewModel.refreshMpts).not.toHaveBeenCalled();
          });

          it('should handle MPT currency selection', async () => {
               const item = { id: 'MPT', display: 'MPT Token' } as SelectItem;
               await component.onCurrencySelected(item);
               expect(trustlineCurrencyService.selectCurrency).toHaveBeenCalledWith('MPT', false);
               expect(viewModel.refreshMpts).toHaveBeenCalled();
               expect(trustlineUtilService.loadTrustlines).not.toHaveBeenCalled();
          });

          it('should select issuer and load trustlines when currency exists', async () => {
               currencyStoreService.currency.set('USD');
               const item = { id: 'rIssuer1', display: 'Issuer 1' } as SelectItem;
               await component.onIssuerSelected(item);
               expect(trustlineCurrencyService.selectIssuer).toHaveBeenCalledWith('rIssuer1', false);
               expect(trustlineUtilService.loadTrustlines).toHaveBeenCalledWith(false);
          });

          it('should handle null item in onIssuerSelected', async () => {
               await component.onIssuerSelected(null);
               expect(trustlineCurrencyService.selectIssuer).toHaveBeenCalledWith('', false);
          });

          it('should not load trustlines when currency is not selected', async () => {
               currencyStoreService.currency.set('');
               const item = { id: 'rIssuer1', display: 'Issuer 1' } as SelectItem;
               await component.onIssuerSelected(item);
               expect(trustlineUtilService.loadTrustlines).not.toHaveBeenCalled();
          });

          it('should return currency items from service', () => {
               const items = component.currencyItems();
               expect(items.length).toBe(3);
               expect(items[0].id).toBe('XRP');
               expect(items[1].id).toBe('USD');
               expect(items[2].id).toBe('MPT');
          });

          it('should return selected currency item when currency exists', () => {
               currencyStoreService.currency.set('USD');
               const result = component.selectedCurrencyItem();
               expect(result?.id).toBe('USD');
          });

          it('should return null when no currency selected', () => {
               currencyStoreService.currency.set('');
               expect(component.selectedCurrencyItem()).toBeNull();
          });

          it('should return issuer items from service', () => {
               const items = component.issuerItems();
               expect(items.length).toBe(2);
          });

          it('should return selected issuer item when issuer exists', () => {
               currencyStoreService.issuer.set('rIssuer2');
               const result = component.selectedIssuerItem();
               expect(result?.id).toBe('rIssuer2');
          });

          it('should return null when no issuer selected', () => {
               currencyStoreService.issuer.set('');
               expect(component.selectedIssuerItem()).toBeNull();
          });

          it('should return MPT items when existingMpts exists', () => {
               const mockMpts = [{ id: 'mpt1' }, { id: 'mpt2' }];
               mptStoreService.existingMpts = signal(mockMpts);
               const items = component.mptItems();
               expect(mptUtilService.computeMptItems).toHaveBeenCalledWith(mockMpts);
               expect(items.length).toBe(2);
          });

          it('should handle undefined existingMpts', () => {
               mptStoreService.existingMpts = signal(undefined);
               component.mptItems();
               expect(mptUtilService.computeMptItems).toHaveBeenCalledWith([]);
          });

          it('should return selected MPT item', () => {
               mptStoreService.mptIssuanceId.set('mpt1');
               const result = component.selectedMptItem();
               expect(mptUtilService.computeSelectedMptItem).toHaveBeenCalledWith(mockMptItems, 'mpt1');
          });

          it('should return destinationItems from viewModel', () => {
               const items = component.destinationItems();
               expect(items.length).toBe(2);
          });

          it('should return selectedDestinationItem from viewModel', () => {
               const item = component.selectedDestinationItem();
               expect(item?.id).toBe('rDest1');
          });

          it('should return destinationSearchQuery from viewModel', () => {
               viewModel.destinationSearchQuery.set('test query');
               expect(component.destinationSearchQuery()).toBe('test query');
          });

          it('should update destinationSearchQuery in viewModel', () => {
               component.handleSearchQueryChange('new search');
               expect(viewModel.destinationSearchQuery()).toBe('new search');
          });

          it('should update selectedDestinationAddress and store destination', () => {
               const item = { id: 'rDest123', display: 'Destination' } as SelectItem;
               component.handleDestinationChange(item);
               expect(viewModel.selectedDestinationAddress()).toBe('rDest123');
               expect(escrowStoreService.setField).toHaveBeenCalledWith('destination', 'rDest123');
          });

          it('should handle null item in handleDestinationChange', () => {
               component.handleDestinationChange(null);
               expect(viewModel.selectedDestinationAddress()).toBe('');
               expect(escrowStoreService.setField).toHaveBeenCalledWith('destination', '');
          });

          it('should set mptIssuanceId when item is provided', () => {
               const item = { id: 'mpt123', display: 'MPT Token' };
               component.selectedMPT(item);
               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'mpt123');
          });

          it('should clear mptIssuanceId when item is null', () => {
               component.selectedMPT(null);
               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
          });

          it('blocks escrow creation when the selected MPT was issued by the current account', () => {
               currencyStoreService.currency.set('MPT');
               mptStoreService.mptIssuanceId.set('mpt123');
               mptStoreService.existingMpts.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'mpt123', Issuer: 'rIssuer' }]);
               fixture.componentRef.setInput('currentAddress', 'rIssuer');
               escrowStoreService.amount.set('10');
               viewModel.selectedDestinationAddress.set('rDestination');
               component.onDestinationValidationChange(true);
               fixture.detectChanges();
               expect(component.isSelectedMptIssuer()).toBeTrue();
               expect(component.canCreateEscrow()).toBeFalse();
               expect(component.validationErrorMessages()).toContain('An MPT issuer cannot create an escrow for its own MPT.');
          });

          it('allows escrow creation for an MPT issued by another account', () => {
               currencyStoreService.currency.set('MPT');
               mptStoreService.mptIssuanceId.set('mpt123');
               mptStoreService.existingMpts.set([{ LedgerEntryType: 'MPToken', mpt_issuance_id: 'mpt123', Issuer: 'rIssuer', Account: 'rHolder' }]);
               fixture.componentRef.setInput('currentAddress', 'rHolder');
               fixture.detectChanges();
               expect(component.isSelectedMptIssuer()).toBeFalse();
               expect(component.validationErrorMessages()).not.toContain('An MPT issuer cannot create an escrow for its own MPT.');
          });

          it('should call select on input in onFocus', () => {
               const mockInput = { select: jasmine.createSpy('select') } as any;
               component.onFocus({ target: mockInput } as Event);
               expect(mockInput.select).toHaveBeenCalled();
          });

          it('should handle input without select method in onFocus', () => {
               const mockInput = {} as any;
               expect(() => component.onFocus({ target: mockInput } as Event)).not.toThrow();
          });

          it('toggleEscrowFinishAfterExpiration should set field', () => {
               component.toggleEscrowFinishAfterExpiration(true);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('enableEscrowFinishAfterExpirationDate', true);
          });

          it('toggleEscrowCancelAfterExpiration should set field', () => {
               component.toggleEscrowCancelAfterExpiration(true);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('enableEscrowCancelAfterExpirationDate', true);
          });

          it('should have escrowStoreService injected', () => {
               expect(component.escrowStoreService).toBe(escrowStoreService);
          });

          it('should have currencyStoreService injected', () => {
               expect(component.currencyStoreService).toBe(currencyStoreService);
          });

          it('should have trustlineCurrencyService injected', () => {
               expect(component.trustlineCurrencyService).toBe(trustlineCurrencyService);
          });

          it('should have mptStoreService injected', () => {
               expect(component.mptStoreService).toBe(mptStoreService);
          });

          it('should have viewModel injected', () => {
               expect(component.viewModel).toBe(viewModel);
          });

          it('should handle missing currency items gracefully', () => {
               trustlineCurrencyService.currencyItems.and.returnValue([]);
               expect(component.currencyItems()).toEqual([]);
          });

          it('should handle missing issuer items gracefully', () => {
               trustlineCurrencyService.issuerItems.and.returnValue([]);
               expect(component.issuerItems()).toEqual([]);
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the card-stack container', () => {
               expect(fixture.nativeElement.querySelector('.card-stack')).toBeTruthy();
          });

          it('should render the card-stack--flush and card-stack--divided classes', () => {
               const stack: HTMLElement = fixture.nativeElement.querySelector('.card-stack');
               expect(stack.classList.contains('card-stack--flush')).toBeTrue();
               expect(stack.classList.contains('card-stack--divided')).toBeTrue();
          });

          it('should render the card-section--divided container', () => {
               expect(fixture.nativeElement.querySelector('.card-section--divided')).toBeTruthy();
          });

          it('should render the Escrow Details heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.section-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('Escrow Details');
          });

          it('should render the lock lucide icon in the heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="lock"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Currency Code field
     // ---------------------------------------------------------------------

     describe('Currency Code field', () => {
          it('should render the Currency Code label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="escrowCurrencyCode"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Currency Code');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the currency code description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'Issued asset combined with the issuer to uniquely define a token.'
               );
          });

          it('should render the currency code helper toggle', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroQuestionMarkCircle"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call toggleCurrencyCodeHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleCurrencyCodeHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleCurrencyCodeHelper).toHaveBeenCalled();
          });

          it('should render the currency dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdowns.length).toBeGreaterThanOrEqual(1);
          });

          it('should pass currencyItems to the currency dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.items).toEqual(mockCurrencyItems);
          });

          it('should pass selectedCurrencyItem to the currency dropdown', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.value).toEqual(mockCurrencyItems[1]);
          });

          it('should pass required=true to the currency dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.required).toBeTrue();
          });

          it('should pass showInlineErrorMessage=false to the currency dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.showInlineErrorMessage).toBeFalse();
          });

          it('should pass showShortAddress=false to the currency dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.showShortAddress).toBeFalse();
          });

          it('should pass validateOn=realtime to the currency dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.validateOn).toBe('realtime');
          });

          it('should pass placeholder to the currency dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.placeholder).toBe('Search currency code...');
          });

          it('should pass emptyMessage to the currency dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.emptyMessage).toBe('No currencies available');
          });

          it('should wire (valueChange) to onCurrencySelected', () => {
               spyOn(component, 'onCurrencySelected');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               dropdown.componentInstance.valueChange.emit({ id: 'USD', display: 'USD' });
               expect(component.onCurrencySelected).toHaveBeenCalledWith({ id: 'USD', display: 'USD' });
          });

          it('should wire (isValid) to onCurrencyValidationChange', () => {
               spyOn(component, 'onCurrencyValidationChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onCurrencyValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the currency error when isCurrencyValid is false', () => {
               component.isCurrencyValid.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('No matching currency code found.');
          });

          it('should not render the currency error when isCurrencyValid is true', () => {
               component.isCurrencyValid.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('No matching currency code found.');
          });

          it('should render the Currency Code field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const currencyHelper = helpers.find((h) => h.componentInstance.title === 'Currency Code');
               expect(currencyHelper).toBeTruthy();
          });

          it('should pass escrowCurrencyCodeHelperItems to the Currency Code field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const currencyHelper = helpers.find((h) => h.componentInstance.title === 'Currency Code');
               expect(currencyHelper!.componentInstance.items).toBe(component.escrowCurrencyCodeHelperItems);
          });

          it('should pass showEscrowCurrencyCodeHelper to the Currency Code field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const currencyHelper = helpers.find((h) => h.componentInstance.title === 'Currency Code');
               expect(currencyHelper!.componentInstance.show).toBe(component.showEscrowCurrencyCodeHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Amount field
     // ---------------------------------------------------------------------

     describe('Amount field', () => {
          it('should render the XRP Amount label when currency is XRP', () => {
               currencyStoreService.currency.set('XRP');
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="xrpAmount"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('XRP Amount');
          });

          it('should render the Currency Amount label when currency is not XRP', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="xrpAmount"]');
               expect(label.textContent).toContain('Currency Amount');
          });

          it('should render the required asterisk on the amount label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="xrpAmount"]');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the XRP description when currency is XRP', () => {
               currencyStoreService.currency.set('XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'Amount of XRP to deduct from the sender balance.'
               );
          });

          it('should render the currency description when currency is set', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'Amount of USD to deduct from the sender balance.'
               );
          });

          it('should render the fallback description when currency is empty', () => {
               currencyStoreService.currency.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'Amount of the selected issued currency to deduct from the sender balance.'
               );
          });

          it('should call toggleAmountHelper when the amount toggle is clicked', () => {
               spyOn(component, 'toggleAmountHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[1] as HTMLButtonElement).click();
               expect(component.toggleAmountHelper).toHaveBeenCalled();
          });

          it('should render the amount input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('e.g. 10.5');
               expect(input.getAttribute('inputmode')).toBe('decimal');
          });

          it('should call utilsService.preventNegative on keydown', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new KeyboardEvent('keydown', { key: '-' }));
               expect(component.utilsService.preventNegative).toHaveBeenCalled();
          });

          it('should call isFocused.set(true) on focus', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new FocusEvent('focus'));
               expect(component.isFocused()).toBeTrue();
          });

          it('should render the app-input-icons', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="input-icons"]')).toBeTruthy();
          });

          it('should call setCreateField("amount", "") when input-icons clear is emitted', () => {
               spyOn(component, 'setCreateField');
               const icons = fixture.debugElement.query(By.directive(StubInputIconsComponent));
               icons.componentInstance.clear.emit();
               expect(component.setCreateField).toHaveBeenCalledWith('amount', '');
          });

          it('should render the Escrow Amount field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const amountHelper = helpers.find((h) => h.componentInstance.title === 'Escrow Amount');
               expect(amountHelper).toBeTruthy();
          });

          it('should pass escrowAmountHelperItems to the Escrow Amount field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const amountHelper = helpers.find((h) => h.componentInstance.title === 'Escrow Amount');
               expect(amountHelper!.componentInstance.items).toBe(component.escrowAmountHelperItems);
          });

          it('should pass showEscrowAmountHelper to the Escrow Amount field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const amountHelper = helpers.find((h) => h.componentInstance.title === 'Escrow Amount');
               expect(amountHelper!.componentInstance.show).toBe(component.showEscrowAmountHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Issuer + Currency Balance (conditional on non-XRP, non-MPT)
     // ---------------------------------------------------------------------

     describe('Issuer and Currency Balance section', () => {
          it('should not render the issuer section when currency is XRP', () => {
               currencyStoreService.currency.set('XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowCurrencyIssuer"]')).toBeNull();
          });

          it('should not render the issuer section when currency is MPT', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowCurrencyIssuer"]')).toBeNull();
          });

          it('should render the issuer section when currency is USD', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowCurrencyIssuer"]')).toBeTruthy();
          });

          it('should render the Issuer label with required asterisk', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="escrowCurrencyIssuer"]');
               expect(label.textContent).toContain('Issuer');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the Issuer description', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'The XRPL account that issues and controls this currency.'
               );
          });

          it('should call toggleIssuerHelper when the issuer toggle is clicked', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               spyOn(component, 'toggleIssuerHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[2] as HTMLButtonElement).click();
               expect(component.toggleIssuerHelper).toHaveBeenCalled();
          });

          it('should render the issuer dropdown when currency is USD', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdowns.length).toBeGreaterThanOrEqual(2);
          });

          it('should pass issuerItems to the issuer dropdown', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.items).toEqual(mockIssuerItems);
          });

          it('should wire (valueChange) to onIssuerSelected', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               spyOn(component, 'onIssuerSelected');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               dropdown.componentInstance.valueChange.emit({ id: 'rIssuer1', display: 'rIssuer1' });
               expect(component.onIssuerSelected).toHaveBeenCalledWith({ id: 'rIssuer1', display: 'rIssuer1' });
          });

          it('should wire (isValid) to onIssuerValidationChange', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               spyOn(component, 'onIssuerValidationChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onIssuerValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the issuer error when isIssuerValid is false', () => {
               currencyStoreService.currency.set('USD');
               component.isIssuerValid.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Issuer address is invalid.');
          });

          it('should render the Issuer field-helper', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const issuerHelper = helpers.find((h) => h.componentInstance.title === 'Issuer');
               expect(issuerHelper).toBeTruthy();
          });

          it('should render the Currency Balance label', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="escrowCurrencyBalance"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Currency Balance');
          });

          it('should render the Currency Balance description', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'Total currency balance held by this account.'
               );
          });

          it('should call toggleCurrencyBalanceHelper when the balance toggle is clicked', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               spyOn(component, 'toggleCurrencyBalanceHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[3] as HTMLButtonElement).click();
               expect(component.toggleCurrencyBalanceHelper).toHaveBeenCalled();
          });

          it('should render the readonly currency balance input', () => {
               currencyStoreService.currency.set('USD');
               currencyStoreService.balance.set('1234.56');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-disabled');
               expect(input).toBeTruthy();
               expect(input.value).toBe('1234.56');
               expect(input.readOnly).toBeTrue();
          });

          it('should render the Currency Balance field-helper', () => {
               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const balanceHelper = helpers.find((h) => h.componentInstance.title === 'Currency Balance');
               expect(balanceHelper).toBeTruthy();
          });

          it('should react to currency signal changes', () => {
               currencyStoreService.currency.set('XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowCurrencyIssuer"]')).toBeNull();

               currencyStoreService.currency.set('USD');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowCurrencyIssuer"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // MPT section
     // ---------------------------------------------------------------------

     describe('MPT section', () => {
          it('should not render the MPT section when currency is not MPT', () => {
               currencyStoreService.currency.set('XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="selectMpt"]')).toBeNull();
          });

          it('should render the MPT section when currency is MPT', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="selectMpt"]')).toBeTruthy();
          });

          it('should render the Select MPT label with required asterisk', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectMpt"]');
               expect(label.textContent).toContain('Select MPT');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the Select MPT description', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'MPT this account holds that can be sent to another account.'
               );
          });

          it('should call toggleMptHelper when the MPT toggle is clicked', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               spyOn(component, 'toggleMptHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[2] as HTMLButtonElement).click();
               expect(component.toggleMptHelper).toHaveBeenCalled();
          });

          it('should render the MPT dropdown', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdowns.length).toBeGreaterThanOrEqual(2);
          });

          it('should pass mptItems to the MPT dropdown', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.items).toEqual(mockMptItems);
          });

          it('should wire (searchQueryChange) to onMptSearchChange', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               spyOn(component, 'onMptSearchChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               dropdown.componentInstance.searchQueryChange.emit('mpt');
               expect(component.onMptSearchChange).toHaveBeenCalledWith('mpt');
          });

          it('should wire (valueChange) to selectedMPT', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               spyOn(component, 'selectedMPT');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               dropdown.componentInstance.valueChange.emit({ id: 'mpt1' });
               expect(component.selectedMPT).toHaveBeenCalledWith({ id: 'mpt1' });
          });

          it('should wire (isValid) to onMptValidationChange', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               spyOn(component, 'onMptValidationChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onMptValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the MPT error when mptInteracted and !isMptValid and no issuance id', () => {
               currencyStoreService.currency.set('MPT');
               component.mptInteracted.set(true);
               component.isMptValid.set(false);
               mptStoreService.mptIssuanceId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('No matching MPT found.');
          });

          it('should render the MPT Issuance ID label', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="mptIssuanceID"]')).toBeTruthy();
          });

          it('should render the MPT Issuance ID input', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input.input-disabled')).toBeTruthy();
          });

          it('should call toggleMptIssuanceIdHelper when the MPT Issuance ID toggle is clicked', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               spyOn(component, 'toggleMptIssuanceIdHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[3] as HTMLButtonElement).click();
               expect(component.toggleMptIssuanceIdHelper).toHaveBeenCalled();
          });

          it('should render the MPT field-helper', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const mptHelper = helpers.find((h) => h.componentInstance.title === 'MPT');
               expect(mptHelper).toBeTruthy();
          });

          it('should render the MPT Issuance ID field-helper', () => {
               currencyStoreService.currency.set('MPT');
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const mptIdHelper = helpers.find((h) => h.componentInstance.title === 'MPT Issuance ID');
               expect(mptIdHelper).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Destination field
     // ---------------------------------------------------------------------

     describe('Destination field', () => {
          it('should render the Destination label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="destination"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Destination');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the destination description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'The unique address of the account receiving the XRP, IOU, or MPT escrow.'
               );
          });

          it('should call toggleDestinationHelper when the destination toggle is clicked', () => {
               spyOn(component, 'toggleDestinationHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[toggles.length - 1] as HTMLButtonElement).click();
               expect(component.toggleDestinationHelper).toHaveBeenCalled();
          });

          it('should render the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown).toBeTruthy();
          });

          it('should pass destinationItems to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.items).toEqual(mockDestinationItems);
          });

          it('should pass selectedDestinationItem to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.value).toEqual(mockDestinationItems[0]);
          });

          it('should pass destinationSearchQuery to the destination dropdown', () => {
               viewModel.destinationSearchQuery.set('rDest');
               fixture.detectChanges();
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.searchQueryInput).toBe('rDest');
          });

          it('should pass validateXrpAddress=true to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.validateXrpAddress).toBeTrue();
          });

          it('should pass required=true to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.required).toBeTrue();
          });

          it('should pass showInlineErrorMessage=false to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.showInlineErrorMessage).toBeFalse();
          });

          it('should pass disableCurrentAccount=true to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.disableCurrentAccount).toBeTrue();
          });

          it('should pass showClearButton=true to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.showClearButton).toBeTrue();
          });

          it('should pass clearOnEscape=true to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.clearOnEscape).toBeTrue();
          });

          it('should pass validateOn=blur to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.validateOn).toBe('blur');
          });

          it('should pass closeWhenInvalid=true to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.closeWhenInvalid).toBeTrue();
          });

          it('should pass placeholder to the destination dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               expect(destinationDropdown.componentInstance.placeholder).toBe(
                    'Enter or select destination address'
               );
          });

          it('should wire (searchQueryChange) to handleSearchQueryChange', () => {
               spyOn(component, 'handleSearchQueryChange');
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               destinationDropdown.componentInstance.searchQueryChange.emit('rDest');
               expect(component.handleSearchQueryChange).toHaveBeenCalledWith('rDest');
          });

          it('should wire (valueChange) to handleDestinationChange', () => {
               spyOn(component, 'handleDestinationChange');
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               destinationDropdown.componentInstance.valueChange.emit({ id: 'rDest1', display: 'rDest1' });
               expect(component.handleDestinationChange).toHaveBeenCalledWith({ id: 'rDest1', display: 'rDest1' });
          });

          it('should wire (isValid) to onDestinationValidationChange', () => {
               spyOn(component, 'onDestinationValidationChange');
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               const destinationDropdown = dropdowns[dropdowns.length - 1];
               destinationDropdown.componentInstance.isValid.emit(true);
               expect(component.onDestinationValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the destination error when destinationInteracted and !isDestinationValid', () => {
               component.destinationInteracted.set(true);
               component.isDestinationValid.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Destination address is invalid.');
          });

          it('should not render the destination error when valid', () => {
               component.destinationInteracted.set(true);
               component.isDestinationValid.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Destination address is invalid.');
          });

          it('should render the same-address warning when lastIntendedDestination equals currentAddress', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rSame');
               fixture.componentRef.setInput('currentAddress', 'rSame');
               fixture.detectChanges();
               const warning: HTMLElement = fixture.nativeElement.querySelector('.same-addrress-as-selected-account');
               expect(warning).toBeTruthy();
               expect(warning.textContent).toContain('currently active wallet');
               expect(warning.textContent).toContain('cannot send XRP to yourself');
          });

          it('should render the heroExclamationTriangle icon in the same-address warning', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rSame');
               fixture.componentRef.setInput('currentAddress', 'rSame');
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector(
                    '.same-addrress-as-selected-account ng-icon[name="heroExclamationTriangle"]'
               );
               expect(icon).toBeTruthy();
          });

          it('should not render the same-address warning when addresses differ', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rOther');
               fixture.componentRef.setInput('currentAddress', 'rSame');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.same-addrress-as-selected-account')).toBeNull();
          });

          it('should render the Destination field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const destHelper = helpers.find((h) => h.componentInstance.title === 'Destination');
               expect(destHelper).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Condition & Fulfillment (conditional escrow only)
     // ---------------------------------------------------------------------

     describe('Condition & Fulfillment section', () => {
          it('should not render the condition section when isConditional is false', () => {
               fixture.componentRef.setInput('isConditional', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowCondition"]')).toBeNull();
               expect(fixture.nativeElement.querySelector('label[for="escrowFulfillment"]')).toBeNull();
          });

          it('should render the condition section when isConditional is true', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowCondition"]')).toBeTruthy();
          });

          it('should render the fulfillment section when isConditional is true', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowFulfillment"]')).toBeTruthy();
          });

          it('should render the Condition label', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Condition *');
          });

          it('should render the condition description', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'PREIMAGE-SHA-256 crypto-condition of the created escrow.'
               );
          });

          it('should call toggleConditionHelper when the condition toggle is clicked', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               spyOn(component, 'toggleConditionHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[toggles.length - 2] as HTMLButtonElement).click();
               expect(component.toggleConditionHelper).toHaveBeenCalled();
          });

          it('should render the Copy Condition button', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               const btns = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) =>
                    b.textContent?.includes('Copy Condition')
               );
               expect(btns.length).toBeGreaterThanOrEqual(1);
          });

          it('should call copyUtilService.copyAndToast when Copy Condition is clicked', () => {
               fixture.componentRef.setInput('isConditional', true);
               escrowStoreService.condition.set('CONDITION123');
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.includes('Copy Condition')
               ) as HTMLButtonElement;
               btn.click();
               expect(copyUtilService.copyAndToast).toHaveBeenCalledWith('CONDITION123', 'Condition');
          });

          it('should render the condition input with placeholder', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll(
                    'input.input-base-with-validation'
               );
               const conditionInput = Array.from(inputs).find((i) =>
                    i.placeholder.includes('PREIMAGE-SHA-256 crypto-condition')
               );
               expect(conditionInput).toBeTruthy();
          });

          it('should render the condition error when hasInvalidCondition and condition is set', () => {
               fixture.componentRef.setInput('isConditional', true);
               escrowStoreService.condition.set('invalid');
               spyOn(component.escrowValidatorService, 'hasInvalidCondition').and.returnValue(true);
               spyOn(component.escrowValidatorService, 'getConditionErrorMessage').and.returnValue('Invalid condition format. Must be a valid PREIMAGE-SHA-256 crypto-condition hex string.');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Invalid condition');
          });

          it('should render the Condition field-helper', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const condHelper = helpers.find((h) => h.componentInstance.title === 'Condition');
               expect(condHelper).toBeTruthy();
          });

          it('should render the Fulfillment label', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Fulfillment (Optional for creation)');
          });

          it('should render the fulfillment description', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain(
                    'PREIMAGE-SHA-256 crypto-condition fulfillment.'
               );
          });

          it('should call toggleFulfillmentHelper when the fulfillment toggle is clicked', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               spyOn(component, 'toggleFulfillmentHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[toggles.length - 1] as HTMLButtonElement).click();
               expect(component.toggleFulfillmentHelper).toHaveBeenCalled();
          });

          it('should render the Copy Fulfillment button', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               const btns = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) =>
                    b.textContent?.includes('Copy Fulfillment')
               );
               expect(btns.length).toBeGreaterThanOrEqual(1);
          });

          it('should call copyUtilService.copyAndToast when Copy Fulfillment is clicked', () => {
               fixture.componentRef.setInput('isConditional', true);
               escrowStoreService.fulfillment.set('FULFILLMENT123');
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
                    b.textContent?.includes('Copy Fulfillment')
               ) as HTMLButtonElement;
               btn.click();
               expect(copyUtilService.copyAndToast).toHaveBeenCalledWith('FULFILLMENT123', 'Fulfillment');
          });

          it('should render the fulfillment input with placeholder', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll(
                    'input.input-base-with-validation'
               );
               const fulfillmentInput = Array.from(inputs).find((i) =>
                    i.placeholder.includes('PREIMAGE-SHA-256 fulfillment')
               );
               expect(fulfillmentInput).toBeTruthy();
          });

          it('should render the condition/fulfillment pair error when hasInvalidConditionFulfillmentPair', () => {
               fixture.componentRef.setInput('isConditional', true);
               spyOn(component.escrowValidatorService, 'hasInvalidConditionFulfillmentPair').and.returnValue(true);
               spyOn(component.escrowValidatorService, 'getConditionFulfillmentPairErrorMessage').and.returnValue('Fulfillment requires a condition to be set.');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Fulfillment requires a condition to be set.');
          });

          it('should render the Fulfillment field-helper', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const fulfillHelper = helpers.find((h) => h.componentInstance.title === 'Fulfillment');
               expect(fulfillHelper).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Time Settings section
     // ---------------------------------------------------------------------

     describe('Time Settings section', () => {
          it('should render the Finish After expiration input', () => {
               const inputs = fixture.debugElement.queryAll(By.directive(StubXrplExpirationInputComponent));
               const finishInput = inputs.find((i) => i.componentInstance.expirationType === 'finish');
               expect(finishInput).toBeTruthy();
          });

          it('should pass label "Set Escrow Finish After Time" to the finish input', () => {
               const inputs = fixture.debugElement.queryAll(By.directive(StubXrplExpirationInputComponent));
               const finishInput = inputs.find((i) => i.componentInstance.expirationType === 'finish');
               expect(finishInput!.componentInstance.label).toBe('Set Escrow Finish After Time');
          });

          it('should pass hint to the finish input', () => {
               const inputs = fixture.debugElement.queryAll(By.directive(StubXrplExpirationInputComponent));
               const finishInput = inputs.find((i) => i.componentInstance.expirationType === 'finish');
               expect(finishInput!.componentInstance.hint).toBe(
                    'The time when the escrowed value can be released to the recipient.'
               );
          });

          it('should render the Cancel After expiration input', () => {
               const inputs = fixture.debugElement.queryAll(By.directive(StubXrplExpirationInputComponent));
               const cancelInput = inputs.find((i) => i.componentInstance.expirationType === 'cancel');
               expect(cancelInput).toBeTruthy();
          });

          it('should pass label "Set Escrow Cancel After Time" to the cancel input', () => {
               const inputs = fixture.debugElement.queryAll(By.directive(StubXrplExpirationInputComponent));
               const cancelInput = inputs.find((i) => i.componentInstance.expirationType === 'cancel');
               expect(cancelInput!.componentInstance.label).toBe('Set Escrow Cancel After Time');
          });

          it('should pass hint to the cancel input', () => {
               const inputs = fixture.debugElement.queryAll(By.directive(StubXrplExpirationInputComponent));
               const cancelInput = inputs.find((i) => i.componentInstance.expirationType === 'cancel');
               expect(cancelInput!.componentInstance.hint).toBe(
                    'The time after which the escrow can be cancelled.'
               );
          });

          it('should pass resetWhenOptionsDisabled=false to the finish input', () => {
               const inputs = fixture.debugElement.queryAll(By.directive(StubXrplExpirationInputComponent));
               const finishInput = inputs.find((i) => i.componentInstance.expirationType === 'finish');
               expect(finishInput!.componentInstance.resetWhenOptionsDisabled).toBeFalse();
          });

          it('should pass resetWhenOptionsDisabled=false to the cancel input', () => {
               const inputs = fixture.debugElement.queryAll(By.directive(StubXrplExpirationInputComponent));
               const cancelInput = inputs.find((i) => i.componentInstance.expirationType === 'cancel');
               expect(cancelInput!.componentInstance.resetWhenOptionsDisabled).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle currency signal being empty', () => {
               currencyStoreService.currency.set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle issuer signal being empty', () => {
               currencyStoreService.issuer.set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle destinationItems being empty', () => {
               viewModel.destinationItems.and.returnValue([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedDestinationItem', () => {
               viewModel.selectedDestinationItem.and.returnValue(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
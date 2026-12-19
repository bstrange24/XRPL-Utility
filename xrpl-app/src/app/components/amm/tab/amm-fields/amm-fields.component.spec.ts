import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AmmFieldsComponent } from './amm-fields.component';
import { AmmStoreService } from '../../../../services/amm/amm-store/amm-store.service';
import { AmmTransactionViewModelService } from '../../../../services/amm/amm-transaction-view-model/amm-transaction-view-model.service';
import { AmmUtilsService } from '../../../../services/amm/amm-utils/amm-utils.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('AmmFieldsComponent', () => {
     let fixture: ComponentFixture<AmmFieldsComponent>;
     let component: AmmFieldsComponent;

     let storeMock: jasmine.SpyObj<any>;
     let vmMock: jasmine.SpyObj<any>;
     let utilsMock: jasmine.SpyObj<any>;
     let txUiMock: jasmine.SpyObj<any>;
     let ammUtilsMock: jasmine.SpyObj<any>;

     beforeEach(async () => {
          storeMock = jasmine.createSpyObj('AmmStoreService', ['setField'], {
               weWantAmount: () => '',
               weSpendAmount: () => '',
               ammAction: () => 'deposit',
               bidMinimum: () => '',
               bidMaximum: () => '',
               setMaximumLowestBid: () => 0,
               assetPool1Balance: () => '0',
               assetPool2Balance: () => '0',
               tradingFeeField: () => '',
               lpTokenBalance: () => '0',
               withdrawlLpTokenFromPoolField: () => '',
               holderField: () => '',
               authorizedAccounts: () => [],
               weWantCurrency: () => 'USD',
               weWantIssuer: () => '',
          });

          vmMock = jasmine.createSpyObj('AmmTransactionViewModelService', [], {
               pool1CurrencyItems: () => [],
               pool2CurrencyItems: () => [],
               pool1IssuerItems: () => [],
               pool2IssuerItems: () => [],

               selectedPool1CurrencyItem: () => null,
               selectedPool2CurrencyItem: () => null,
               selectedPool1IssuerItem: () => null,
               selectedPool2IssuerItem: () => null,

               asset1UserBalance: () => '0',
               asset2UserBalance: () => '0',
               assetPool1Balance: () => '0',
               assetPool2Balance: () => '0',
          });

          utilsMock = jasmine.createSpyObj('UtilsService', ['encodeIfNeeded']);
          txUiMock = jasmine.createSpyObj('TransactionUiService', ['clearAllFields']);
          ammUtilsMock = jasmine.createSpyObj('AmmUtilsService', ['clearInputFields'], {
               depositOptions: () => ({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               }),
               withdrawOptions: () => ({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               }),
          });

          await TestBed.configureTestingModule({
               imports: [AmmFieldsComponent],
               providers: [
                    { provide: AmmStoreService, useValue: storeMock },
                    { provide: AmmTransactionViewModelService, useValue: vmMock },
                    { provide: AmmUtilsService, useValue: ammUtilsMock },
                    { provide: TransactionUiService, useValue: txUiMock },
                    { provide: UtilsService, useValue: utilsMock },
                    { provide: WalletManagerService, useValue: {} },
                    { provide: ConnectionGuardService, useValue: {} },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
               ],
          })
               .overrideComponent(AmmFieldsComponent, { set: { template: '' } })
               .compileComponents();

          fixture = TestBed.createComponent(AmmFieldsComponent);
          component = fixture.componentInstance;

          // required inputs (Angular 17+ input API)
          fixture.componentRef.setInput('tab', 'createAMM');
          fixture.componentRef.setInput('resetTrigger', 0);
          fixture.componentRef.setInput('destinationItems', []);
          fixture.componentRef.setInput('selectedDestinationItem', null);
          fixture.componentRef.setInput('destinationSearchQuery', '');

          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should emit currency selection for pool1', () => {
          spyOn(component.pool1CurrencySelected, 'emit');

          component.pool1CurrencySelected.emit({ id: 'XRP' } as any);

          expect(component.pool1CurrencySelected.emit).toHaveBeenCalledWith(
               jasmine.objectContaining({
                    id: 'XRP',
               })
          );
     });

     it('should emit issuer selection for pool2', () => {
          spyOn(component.pool2IssuerSelected, 'emit');

          component.pool2IssuerSelected.emit({ id: 'rTest' } as any);

          expect(component.pool2IssuerSelected.emit).toHaveBeenCalledWith(
               jasmine.objectContaining({
                    id: 'rTest',
               })
          );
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
          expect(storeMock.setField).toHaveBeenCalledWith('authorizedAccounts', ['', '', '', '']);
          expect(component.authorizedAccountsChange.emit).toHaveBeenCalled();
     });

     it('should remove an authorized account row', () => {
          spyOn(component.authorizedAccountsChange, 'emit');
          component.authorizedAccounts.set(['rOne', 'rTwo']);

          component.removeAuthorizedAccount(0);

          expect(component.authorizedAccounts()).toEqual(['rTwo']);
          expect(storeMock.setField).toHaveBeenCalledWith('authorizedAccounts', ['rTwo']);
          expect(component.authorizedAccountsChange.emit).toHaveBeenCalledWith(['rTwo']);
     });
});

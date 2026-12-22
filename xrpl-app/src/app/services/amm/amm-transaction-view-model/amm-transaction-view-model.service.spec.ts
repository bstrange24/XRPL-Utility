import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AmmTransactionViewModelService } from './amm-transaction-view-model.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { XrplCacheService } from '../../xrpl-cache/xrpl-cache.service';
import { AmmStoreService } from '../amm-store/amm-store.service';
import { OfferCurrencyService } from '../../offer/offer-currency/offer-currency.service';

describe('AmmTransactionViewModelService', () => {
     let service: AmmTransactionViewModelService;
     let offerCurrencyServiceMock: any;

     const mockIssuers = [
          { address: 'rIssuer1', name: 'Issuer One' },
          { address: 'rIssuer2', name: 'Issuer Two' },
     ];

     const mockAvailableCurrencies = ['USD', 'EUR', 'XRP'];

     beforeEach(() => {
          offerCurrencyServiceMock = {
               getAvailableCurrencies: jasmine.createSpy('getAvailableCurrencies').and.callFake((includeXrp = false) => (includeXrp ? mockAvailableCurrencies : mockAvailableCurrencies.filter(c => c !== 'XRP'))),
               getIssuersForCurrency: jasmine.createSpy('getIssuersForCurrency').and.returnValue(mockIssuers),
               weWant: {
                    currency: signal(''),
                    issuers: signal([]),
                    balance: signal('0'),
               },
               weSpend: {
                    currency: signal('XRP'),
                    issuers: signal([]),
                    balance: signal('0'),
               },
          };

          TestBed.configureTestingModule({
               providers: [AmmTransactionViewModelService, { provide: XrplCacheService, useValue: {} }, { provide: UtilsService, useValue: {} }, { provide: WalletManagerService, useValue: {} }, { provide: TransactionUiService, useValue: {} }, { provide: AmmStoreService, useValue: {} }, { provide: OfferCurrencyService, useValue: offerCurrencyServiceMock }],
          });

          service = TestBed.inject(AmmTransactionViewModelService);
     });

     it('should create', () => {
          expect(service).toBeTruthy();
     });

     describe('activeTab', () => {
          it('should default to createAMM', () => {
               expect(service.activeTab()).toBe('createAMM');
          });

          it('should be settable', () => {
               service.activeTab.set('depositToAMM');
               expect(service.activeTab()).toBe('depositToAMM');
          });
     });

     describe('pool signals', () => {
          it('should have correct defaults and be settable', () => {
               expect(service.pool1Currency()).toBe('');
               expect(service.pool1Issuer()).toBe('');
               expect(service.pool2Currency()).toBe('XRP');
               expect(service.pool2Issuer()).toBe('');

               service.pool1Currency.set('USD');
               service.pool1Issuer.set('rIssuer1');
               service.pool2Currency.set('EUR');
               service.pool2Issuer.set('rIssuer2');

               expect(service.pool1Currency()).toBe('USD');
               expect(service.pool1Issuer()).toBe('rIssuer1');
               expect(service.pool2Currency()).toBe('EUR');
               expect(service.pool2Issuer()).toBe('rIssuer2');
          });
     });

     describe('asset balances', () => {
          it('should reflect weWant and weSpend balances', () => {
               offerCurrencyServiceMock.weWant.balance.set('100');
               offerCurrencyServiceMock.weSpend.balance.set('200');

               expect(service.asset1UserBalance()).toBe('100');
               expect(service.asset2UserBalance()).toBe('200');
          });
     });

     describe('pool1CurrencyItems', () => {
          it('should map available currencies (excluding XRP by default)', () => {
               const items = service.pool1CurrencyItems();
               expect(items.length).toBe(2);
               expect(items.map(i => i.id)).toEqual(['USD', 'EUR']);
          });

          it('should show "No issuers" when count is 0', () => {
               offerCurrencyServiceMock.getIssuersForCurrency.and.returnValue([]);
               const items = service.pool1CurrencyItems();
               expect(items[0].secondary).toBe('No issuers');
          });

          it('should show singular "issuer" when count is 1', () => {
               offerCurrencyServiceMock.getIssuersForCurrency.and.returnValue([{ address: 'r1', name: 'One' }]);
               const items = service.pool1CurrencyItems();
               expect(items[0].secondary).toBe('1 issuer');
          });

          it('should show plural "issuers" when count > 1', () => {
               offerCurrencyServiceMock.getIssuersForCurrency.and.returnValue(mockIssuers);
               const items = service.pool1CurrencyItems();
               expect(items[0].secondary).toBe('2 issuers');
          });
     });

     describe('selectedPool1CurrencyItem', () => {
          it('should return null when nothing is selected', () => {
               service.pool1Currency.set('');
               expect(service.selectedPool1CurrencyItem()).toBeNull();
          });

          it('should return the matching item', () => {
               service.pool1Currency.set('USD');
               expect(service.selectedPool1CurrencyItem()?.id).toBe('USD');
          });
     });

     describe('pool1IssuerItems', () => {
          it('should map issuers and format secondary address', () => {
               offerCurrencyServiceMock.weWant.issuers.set(mockIssuers);
               const items = service.pool1IssuerItems();
               expect(items.length).toBe(2);
               expect(items[0].display).toBe('Issuer One');
               expect(items[0].secondary).toContain('...');
          });

          it('should fall back to "Issuer N" when name is missing', () => {
               offerCurrencyServiceMock.weWant.issuers.set([{ address: 'rNoName', name: '' }]);
               const items = service.pool1IssuerItems();
               expect(items[0].display).toBe('Issuer 1');
          });

          it('should return empty array when issuers is null/undefined', () => {
               offerCurrencyServiceMock.weWant.issuers.set(null as any);
               expect(service.pool1IssuerItems()).toEqual([]);

               offerCurrencyServiceMock.weWant.issuers.set(undefined as any);
               expect(service.pool1IssuerItems()).toEqual([]);
          });
     });

     describe('selectedPool1IssuerItem', () => {
          it('should return null when nothing is selected', () => {
               service.pool1Issuer.set('');
               expect(service.selectedPool1IssuerItem()).toBeNull();
          });

          it('should return the matching issuer', () => {
               offerCurrencyServiceMock.weWant.issuers.set(mockIssuers);
               service.pool1Issuer.set('rIssuer1');
               expect(service.selectedPool1IssuerItem()?.id).toBe('rIssuer1');
          });
     });

     describe('pool2CurrencyItems & selectedPool2CurrencyItem', () => {
          it('should always return the single XRP item', () => {
               const items = service.pool2CurrencyItems();
               expect(items.length).toBe(1);
               expect(items[0].id).toBe('XRP');
               expect(items[0].secondary).toBe('Native currency');

               expect(service.selectedPool2CurrencyItem()?.id).toBe('XRP');
          });
     });

     describe('pool2IssuerItems', () => {
          it('should map issuers', () => {
               offerCurrencyServiceMock.weSpend.issuers.set(mockIssuers);
               const items = service.pool2IssuerItems();
               expect(items.length).toBe(2);
               expect(items[0].id).toBe('rIssuer1');
          });

          it('should fall back to "Issuer N" when name is missing', () => {
               offerCurrencyServiceMock.weSpend.issuers.set([{ address: 'rNoName', name: null as any }]);
               const items = service.pool2IssuerItems();
               expect(items[0].display).toBe('Issuer 1');
          });

          it('should return empty array when issuers is null/undefined', () => {
               offerCurrencyServiceMock.weSpend.issuers.set(null as any);
               expect(service.pool2IssuerItems()).toEqual([]);
          });
     });

     describe('selectedPool2IssuerItem', () => {
          it('should return null when nothing is selected', () => {
               service.pool2Issuer.set('');
               expect(service.selectedPool2IssuerItem()).toBeNull();
          });

          it('should return the matching issuer', () => {
               offerCurrencyServiceMock.weSpend.issuers.set(mockIssuers);
               service.pool2Issuer.set('rIssuer1');
               expect(service.selectedPool2IssuerItem()?.id).toBe('rIssuer1');
          });
     });

     describe('issuer trigger signals', () => {
          it('should be updatable', () => {
               const initial1 = service.pool1IssuersTrigger();
               service.pool1IssuersTrigger.update(n => n + 1);
               expect(service.pool1IssuersTrigger()).toBe(initial1 + 1);

               const initial2 = service.pool2IssuersTrigger();
               service.pool2IssuersTrigger.update(n => n + 1);
               expect(service.pool2IssuersTrigger()).toBe(initial2 + 1);
          });
     });
});

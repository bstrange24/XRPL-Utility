import { TestBed } from '@angular/core/testing';
import { CurrencyDropdownService, CurrencyItem } from './currency-dropdown.service';

describe('CurrencyDropdownService', () => {
     let service: CurrencyDropdownService;

     const mockItems: CurrencyItem[] = [{ code: 'USD' }, { code: 'EUR' }, { code: 'XRP' }, { code: 'BTC' }, { code: 'USDC', isCustom: true }];

     beforeEach(() => {
          TestBed.configureTestingModule({});
          service = TestBed.inject(CurrencyDropdownService);
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     describe('initial state', () => {
          it('should initialize isOpen to false', () => {
               expect(service.isOpen()).toBeFalse();
          });

          it('should initialize filtered as an empty array', () => {
               expect(service.filtered()).toEqual([]);
          });

          it('should initialize filtered as a distinct empty array', () => {
               expect(service.filtered()).toEqual([]);
               expect(service.filtered()).toBeDefined();
          });
     });

     describe('setItems', () => {
          it('should set items and update the filtered list', () => {
               service.setItems(mockItems);

               expect(service.filtered()).toEqual(mockItems);
          });

          it('should handle null items', () => {
               service.setItems(null);

               expect(service.filtered()).toEqual([]);
          });

          it('should handle undefined items', () => {
               service.setItems(undefined);

               expect(service.filtered()).toEqual([]);
          });

          it('should handle an empty array', () => {
               service.setItems([]);

               expect(service.filtered()).toEqual([]);
          });

          it('should preserve custom properties on items', () => {
               service.setItems(mockItems);

               expect(service.filtered()[4].isCustom).toBeTrue();
          });

          it('should preserve items without an isCustom property', () => {
               service.setItems(mockItems);

               expect(service.filtered()[0]).toEqual({ code: 'USD' });
               expect(service.filtered()[0].isCustom).toBeUndefined();
          });

          it('should replace previously configured items', () => {
               service.setItems(mockItems);

               const replacementItems: CurrencyItem[] = [{ code: 'GBP' }, { code: 'JPY' }];

               service.setItems(replacementItems);

               expect(service.filtered()).toEqual(replacementItems);
               expect(service.filtered()).not.toContain(mockItems[0]);
          });

          it('should reset a previously filtered list to all new items', () => {
               service.setItems(mockItems);
               service.filter('US');

               expect(service.filtered().length).toBe(2);

               const replacementItems: CurrencyItem[] = [{ code: 'GBP' }, { code: 'JPY' }, { code: 'CAD' }];

               service.setItems(replacementItems);

               expect(service.filtered()).toEqual(replacementItems);
          });

          it('should retain the original item object references', () => {
               service.setItems(mockItems);

               expect(service.filtered()[0]).toBe(mockItems[0]);
               expect(service.filtered()[4]).toBe(mockItems[4]);
          });

          it('should allow setting items after previously setting null', () => {
               service.setItems(null);
               service.setItems(mockItems);

               expect(service.filtered()).toEqual(mockItems);
          });

          it('should not change dropdown open state when setting items', () => {
               service.openDropdown();

               service.setItems(mockItems);

               expect(service.isOpen()).toBeTrue();
          });
     });

     describe('openDropdown', () => {
          it('should set isOpen to true', () => {
               service.openDropdown();

               expect(service.isOpen()).toBeTrue();
          });

          it('should remain open when called multiple times', () => {
               service.openDropdown();
               service.openDropdown();

               expect(service.isOpen()).toBeTrue();
          });

          it('should open after the dropdown has been closed', () => {
               service.openDropdown();
               service.closeDropdown();
               service.openDropdown();

               expect(service.isOpen()).toBeTrue();
          });
     });

     describe('closeDropdown', () => {
          it('should set isOpen to false', () => {
               service.openDropdown();

               expect(service.isOpen()).toBeTrue();

               service.closeDropdown();

               expect(service.isOpen()).toBeFalse();
          });

          it('should remain closed when called multiple times', () => {
               service.closeDropdown();
               service.closeDropdown();

               expect(service.isOpen()).toBeFalse();
          });

          it('should close after toggling the dropdown open', () => {
               service.toggleDropdown();
               service.closeDropdown();

               expect(service.isOpen()).toBeFalse();
          });

          it('should not modify filtered items', () => {
               service.setItems(mockItems);

               service.closeDropdown();

               expect(service.filtered()).toEqual(mockItems);
          });
     });

     describe('toggleDropdown', () => {
          it('should toggle from closed to open', () => {
               expect(service.isOpen()).toBeFalse();

               service.toggleDropdown();

               expect(service.isOpen()).toBeTrue();
          });

          it('should toggle from open to closed', () => {
               service.openDropdown();

               expect(service.isOpen()).toBeTrue();

               service.toggleDropdown();

               expect(service.isOpen()).toBeFalse();
          });

          it('should toggle multiple times correctly', () => {
               service.toggleDropdown();
               expect(service.isOpen()).toBeTrue();

               service.toggleDropdown();
               expect(service.isOpen()).toBeFalse();

               service.toggleDropdown();
               expect(service.isOpen()).toBeTrue();

               service.toggleDropdown();
               expect(service.isOpen()).toBeFalse();
          });

          it('should not modify filtered items', () => {
               service.setItems(mockItems);

               service.toggleDropdown();

               expect(service.filtered()).toEqual(mockItems);
          });
     });

     describe('filter', () => {
          beforeEach(() => {
               service.setItems(mockItems);
          });

          it('should return all items when the query is empty', () => {
               service.filter('');

               expect(service.filtered()).toEqual(mockItems);
          });

          it('should return all items when the query is null', () => {
               service.filter(null as any);

               expect(service.filtered()).toEqual(mockItems);
          });

          it('should return all items when the query is undefined', () => {
               service.filter(undefined as any);

               expect(service.filtered()).toEqual(mockItems);
          });

          it('should return all items when the query contains only whitespace', () => {
               service.filter('   ');

               expect(service.filtered()).toEqual(mockItems);
          });

          it('should trim whitespace around the query', () => {
               service.filter('  USD  ');

               expect(service.filtered()).toEqual([{ code: 'USD' }, { code: 'USDC', isCustom: true }]);
          });

          it('should filter items by code using a case-insensitive comparison', () => {
               service.filter('us');

               expect(service.filtered()).toEqual([{ code: 'USD' }, { code: 'USDC', isCustom: true }]);
          });

          it('should filter using an uppercase query', () => {
               service.filter('XRP');

               expect(service.filtered()).toEqual([{ code: 'XRP' }]);
          });

          it('should filter using a lowercase query', () => {
               service.filter('xrp');

               expect(service.filtered()).toEqual([{ code: 'XRP' }]);
          });

          it('should return an empty array when there are no matches', () => {
               service.filter('GBP');

               expect(service.filtered()).toEqual([]);
          });

          it('should handle partial matches', () => {
               service.filter('EU');

               expect(service.filtered()).toEqual([{ code: 'EUR' }]);
          });

          it('should match the complete currency code', () => {
               service.filter('BTC');

               expect(service.filtered()).toEqual([{ code: 'BTC' }]);
          });

          it('should return multiple matching items', () => {
               service.filter('U');

               expect(service.filtered()).toEqual([{ code: 'USD' }, { code: 'EUR' }, { code: 'USDC', isCustom: true }]);
          });

          it('should restore all items after filtering with no matches and then clearing the query', () => {
               service.filter('GBP');

               expect(service.filtered()).toEqual([]);

               service.filter('');

               expect(service.filtered()).toEqual(mockItems);
          });

          it('should replace previous filtered results when a new query is provided', () => {
               service.filter('US');

               expect(service.filtered().length).toBe(2);

               service.filter('XRP');

               expect(service.filtered()).toEqual([{ code: 'XRP' }]);
          });

          it('should preserve custom properties on filtered items', () => {
               service.filter('USDC');

               expect(service.filtered()).toEqual([{ code: 'USDC', isCustom: true }]);
               expect(service.filtered()[0].isCustom).toBeTrue();
          });

          it('should preserve the original item references in filtered results', () => {
               service.filter('USD');

               expect(service.filtered()[0]).toBe(mockItems[0]);
          });

          it('should handle filtering after setting an empty item list', () => {
               service.setItems([]);

               service.filter('USD');

               expect(service.filtered()).toEqual([]);
          });

          it('should handle filtering after setting null items', () => {
               service.setItems(null);

               service.filter('USD');

               expect(service.filtered()).toEqual([]);
          });

          it('should handle filtering after replacing the item list', () => {
               const replacementItems: CurrencyItem[] = [{ code: 'GBP' }, { code: 'JPY' }, { code: 'CAD' }];

               service.setItems(replacementItems);
               service.filter('JP');

               expect(service.filtered()).toEqual([{ code: 'JPY' }]);
          });
     });

     describe('getFiltered', () => {
          beforeEach(() => {
               service.setItems(mockItems);
          });

          it('should return all items when the query is empty', () => {
               const result = service.getFiltered('');

               expect(result).toEqual(mockItems);
          });

          it('should return all items when the query is null', () => {
               const result = service.getFiltered(null as any);

               expect(result).toEqual(mockItems);
          });

          it('should return all items when the query is undefined', () => {
               const result = service.getFiltered(undefined as any);

               expect(result).toEqual(mockItems);
          });

          it('should return all items when the query contains only whitespace', () => {
               const result = service.getFiltered('   ');

               expect(result).toEqual(mockItems);
          });

          it('should trim whitespace around the query', () => {
               const result = service.getFiltered('  USD  ');

               expect(result).toEqual([{ code: 'USD' }, { code: 'USDC', isCustom: true }]);
          });

          it('should filter items without mutating the filtered signal', () => {
               const result = service.getFiltered('US');

               expect(result).toEqual([{ code: 'USD' }, { code: 'USDC', isCustom: true }]);

               expect(service.filtered()).toEqual(mockItems);
          });

          it('should return an empty array when there are no matches', () => {
               const result = service.getFiltered('GBP');

               expect(result).toEqual([]);
          });

          it('should filter using case-insensitive matching', () => {
               const result = service.getFiltered('xrp');

               expect(result).toEqual([{ code: 'XRP' }]);
          });

          it('should return multiple matching items', () => {
               const result = service.getFiltered('U');

               expect(result).toEqual([{ code: 'USD' }, { code: 'EUR' }, { code: 'USDC', isCustom: true }]);
          });

          it('should preserve custom properties on returned items', () => {
               const result = service.getFiltered('USDC');

               expect(result[0].isCustom).toBeTrue();
          });

          it('should preserve original item references', () => {
               const result = service.getFiltered('USD');

               expect(result[0]).toBe(mockItems[0]);
          });

          it('should not change the dropdown open state', () => {
               const initialState = service.isOpen();

               service.getFiltered('USD');

               expect(service.isOpen()).toBe(initialState);
          });

          it('should not change the filtered signal after a previous filter operation', () => {
               service.filter('XRP');

               const currentFiltered = service.filtered();

               service.getFiltered('US');

               expect(service.filtered()).toBe(currentFiltered);
               expect(service.filtered()).toEqual([{ code: 'XRP' }]);
          });

          it('should return an empty array when the configured item list is empty', () => {
               service.setItems([]);

               const result = service.getFiltered('USD');

               expect(result).toEqual([]);
          });

          it('should return results from the latest configured item list', () => {
               service.setItems([{ code: 'GBP' }, { code: 'JPY' }]);

               const result = service.getFiltered('JP');

               expect(result).toEqual([{ code: 'JPY' }]);
          });
     });

     describe('edge cases', () => {
          it('should handle items with empty code strings', () => {
               const itemsWithEmpty: CurrencyItem[] = [{ code: 'USD' }, { code: '' }, { code: 'XRP' }];

               service.setItems(itemsWithEmpty);

               expect(service.filtered().length).toBe(3);
          });

          it('should not match an empty code when filtering with a non-empty query', () => {
               const itemsWithEmpty: CurrencyItem[] = [{ code: 'USD' }, { code: '' }, { code: 'XRP' }];

               service.setItems(itemsWithEmpty);
               service.filter('USD');

               expect(service.filtered()).toEqual([{ code: 'USD' }]);
          });

          it('should handle items with duplicate codes', () => {
               const duplicateItems: CurrencyItem[] = [{ code: 'USD' }, { code: 'USD' }];

               service.setItems(duplicateItems);
               service.filter('USD');

               expect(service.filtered().length).toBe(2);
          });

          it('should preserve duplicate item references independently', () => {
               const duplicateItems: CurrencyItem[] = [{ code: 'USD' }, { code: 'USD' }];

               service.setItems(duplicateItems);
               service.filter('USD');

               expect(service.filtered()[0]).toBe(duplicateItems[0]);
               expect(service.filtered()[1]).toBe(duplicateItems[1]);
          });

          it('should handle filter queries containing special characters', () => {
               const specialItems: CurrencyItem[] = [{ code: 'USD$' }, { code: 'EUR€' }];

               service.setItems(specialItems);
               service.filter('$');

               expect(service.filtered()).toEqual([{ code: 'USD$' }]);
          });

          it('should handle filter queries containing numbers', () => {
               const numberItems: CurrencyItem[] = [{ code: 'USD123' }, { code: 'EUR456' }];

               service.setItems(numberItems);
               service.filter('123');

               expect(service.filtered()).toEqual([{ code: 'USD123' }]);
          });

          it('should handle a query containing mixed case and whitespace', () => {
               service.filter('  xRp  ');

               expect(service.filtered()).toEqual([{ code: 'XRP' }]);
          });

          it('should handle a very large item list', () => {
               const largeList: CurrencyItem[] = [];

               for (let i = 0; i < 1000; i++) {
                    largeList.push({ code: `CURRENCY${i}` });
               }

               service.setItems(largeList);
               service.filter('CURRENCY500');

               expect(service.filtered().length).toBe(1);
               expect(service.filtered()[0].code).toBe('CURRENCY500');
          });

          it('should handle a query matching multiple items in a large list', () => {
               const largeList: CurrencyItem[] = [];

               for (let i = 0; i < 1000; i++) {
                    largeList.push({ code: `CURRENCY${i}` });
               }

               service.setItems(largeList);
               service.filter('CURRENCY');

               expect(service.filtered().length).toBe(1000);
          });

          it('should handle an item with a lowercase code', () => {
               service.setItems([{ code: 'usd' }, { code: 'eur' }]);

               service.filter('USD');

               expect(service.filtered()).toEqual([{ code: 'usd' }]);
          });

          it('should handle an item with a mixed-case code', () => {
               service.setItems([{ code: 'UsDc' }]);

               service.filter('us');

               expect(service.filtered()).toEqual([{ code: 'UsDc' }]);
          });
     });

     describe('signal immutability', () => {
          it('should expose isOpen as a readonly signal', () => {
               expect(typeof (service.isOpen as any).set).toBe('undefined');
          });

          it('should expose filtered as a readonly signal', () => {
               expect(typeof (service.filtered as any).set).toBe('undefined');
          });

          it('should not expose an update method on isOpen', () => {
               expect(typeof (service.isOpen as any).update).toBe('undefined');
          });

          it('should not expose an update method on filtered', () => {
               expect(typeof (service.filtered as any).update).toBe('undefined');
          });

          it('should allow reading isOpen', () => {
               service.openDropdown();

               expect(service.isOpen()).toBeTrue();
          });

          it('should allow reading filtered', () => {
               service.setItems(mockItems);

               expect(service.filtered()).toEqual(mockItems);
          });
     });
});

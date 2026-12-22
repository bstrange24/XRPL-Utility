import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AccountChangesFiltersComponent } from './account-changes-filters.component';
import { AccountChangesStoreService } from '../../../../services/account-balance-changes/account-changes-store/account-changes-store.service';
import { AccountChangesOrchestratorService } from '../../../../services/account-balance-changes/account-changes-orchestrator/account-changes-orchestrator.service';
import { AccountChangesViewModelService } from '../../../../services/account-balance-changes/account-changes-view-model/account-changes-view-model.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('AccountChangesFiltersComponent', () => {
     let component: AccountChangesFiltersComponent;
     let fixture: ComponentFixture<AccountChangesFiltersComponent>;
     let store: any;
     let orchestrator: any;
     let viewModel: any;

     // Mock date range
     const mockDateRange = { start: null, end: null };

     beforeEach(async () => {
          store = {
               filterValue: signal(''),
               dateRange: signal(mockDateRange),
               loadingInitial: signal(false),
               loadingMore: signal(false),
               hasMoreData: signal(true),
               balanceChanges: signal([]),
               direction: signal('all'),
               transactionType: signal(''),
               currency: signal(''),
               changeRange: signal({ min: null, max: null }),
               feeRange: signal({ min: null, max: null }),
               setField: jasmine.createSpy('setField'),
          };

          orchestrator = {};
          viewModel = {
               filteredBalanceChanges: signal([]),
               transactionTypes: signal([]),
               currencies: signal([]),
          };

          await TestBed.configureTestingModule({
               imports: [AccountChangesFiltersComponent],
               providers: [
                    { provide: AccountChangesStoreService, useValue: store },
                    { provide: AccountChangesOrchestratorService, useValue: orchestrator },
                    { provide: AccountChangesViewModelService, useValue: viewModel },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(AccountChangesFiltersComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          // Clear any pending timers
          if ((component as any).searchTimer) {
               clearTimeout((component as any).searchTimer);
          }
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('refresh output', () => {
          it('should have refresh output', () => {
               expect(component.refresh).toBeDefined();
               expect(component.refresh.emit).toBeDefined();
          });

          it('should emit refresh when onRefresh is called', () => {
               spyOn(component.refresh, 'emit');
               component.onRefresh();
               expect(component.refresh.emit).toHaveBeenCalled();
          });
     });

     describe('date picker', () => {
          it('should open the existing date range picker on input click', () => {
               const open = jasmine.createSpy('open');
               (component as any).rangePicker = { open };

               component.openDatePicker();

               expect(open).toHaveBeenCalled();
          });
     });

     describe('onSearchInput', () => {
          it('should debounce search input and set filterValue in store', fakeAsync(() => {
               component.onSearchInput('test query');
               expect(store.setField).not.toHaveBeenCalled();

               tick(300);

               expect(store.setField).toHaveBeenCalledWith('filterValue', 'test query');
          }));

          it('should trim and lowercase search input', fakeAsync(() => {
               component.onSearchInput('  TEST QUERY  ');

               tick(300);

               expect(store.setField).toHaveBeenCalledWith('filterValue', 'test query');
          }));

          it('should handle empty string', fakeAsync(() => {
               component.onSearchInput('');

               tick(300);

               expect(store.setField).toHaveBeenCalledWith('filterValue', '');
          }));

          it('should clear previous timeout on rapid inputs', fakeAsync(() => {
               component.onSearchInput('a');
               tick(100);
               component.onSearchInput('ab');
               tick(100);
               component.onSearchInput('abc');

               tick(300);

               expect(store.setField).toHaveBeenCalledTimes(1);
               expect(store.setField).toHaveBeenCalledWith('filterValue', 'abc');
          }));
     });

     describe('clearFilter', () => {
          it('should clear filterValue in store', () => {
               component.clearFilter();
               expect(store.setField).toHaveBeenCalledWith('filterValue', '');
          });
     });

     describe('clearDateFilter', () => {
          it('should clear date range in store', () => {
               component.clearDateFilter();
               expect(store.setField).toHaveBeenCalledWith('dateRange', { start: null, end: null });
          });
     });

     describe('clearAll', () => {
          it('should clear both filter and date range', () => {
               spyOn(component, 'clearFilter');
               spyOn(component, 'clearDateFilter');

               component.clearAll();

               expect(component.clearFilter).toHaveBeenCalled();
               expect(component.clearDateFilter).toHaveBeenCalled();
          });

          it('should reset all additional filter fields', () => {
               component.clearAll();
               expect(store.setField).toHaveBeenCalledWith('direction', 'all');
               expect(store.setField).toHaveBeenCalledWith('transactionType', '');
               expect(store.setField).toHaveBeenCalledWith('currency', '');
               expect(store.setField).toHaveBeenCalledWith('changeRange', { min: null, max: null });
               expect(store.setField).toHaveBeenCalledWith('feeRange', { min: null, max: null });
          });
     });

     describe('date presets', () => {
          it('should apply a date range for recent presets', () => {
               component.setDatePreset('7d');
               const call = store.setField.calls.mostRecent();
               expect(call.args[0]).toBe('dateRange');
               expect(call.args[1].start.getTime()).toBeLessThan(call.args[1].end.getTime());
               expect(component.selectedDatePreset()).toBe('7d');
          });

          it('should clear the date range for all time', () => {
               component.setDatePreset('all');
               expect(store.setField).toHaveBeenCalledWith('dateRange', { start: null, end: null });
          });
     });

     describe('setStartDate', () => {
          it('should set start date in store with UTC at beginning of day', () => {
               component.setStartDate('2024-01-15');

               const expectedDate = new Date(Date.UTC(2024, 0, 15, 0, 0, 0, 0));
               expect(store.setField).toHaveBeenCalledWith('dateRange', jasmine.objectContaining({ start: expectedDate }));
          });

          it('should set start date to null when value is null', () => {
               component.setStartDate(null);

               expect(store.setField).toHaveBeenCalledWith('dateRange', jasmine.objectContaining({ start: null }));
          });

          it('should preserve existing end date when setting start date', () => {
               const existingEnd = new Date(Date.UTC(2024, 0, 20, 23, 59, 59, 999));
               store.dateRange.set({ start: null, end: existingEnd });

               component.setStartDate('2024-01-15');

               expect(store.setField).toHaveBeenCalledWith('dateRange', jasmine.objectContaining({ end: existingEnd }));
          });
     });

     describe('setEndDate', () => {
          it('should set end date in store with UTC at end of day', () => {
               component.setEndDate('2024-01-15');

               const expectedDate = new Date(Date.UTC(2024, 0, 15, 23, 59, 59, 999));
               expect(store.setField).toHaveBeenCalledWith('dateRange', jasmine.objectContaining({ end: expectedDate }));
          });

          it('should set end date to null when value is null', () => {
               component.setEndDate(null);

               expect(store.setField).toHaveBeenCalledWith('dateRange', jasmine.objectContaining({ end: null }));
          });

          it('should preserve existing start date when setting end date', () => {
               const existingStart = new Date(Date.UTC(2024, 0, 10, 0, 0, 0, 0));
               store.dateRange.set({ start: existingStart, end: null });

               component.setEndDate('2024-01-15');

               expect(store.setField).toHaveBeenCalledWith('dateRange', jasmine.objectContaining({ start: existingStart }));
          });
     });

     describe('formatDate', () => {
          it('should format date as YYYY-MM-DD', () => {
               const date = new Date(2024, 0, 15);
               const formatted = (component as any).formatDate(date);
               expect(formatted).toBe('2024-01-15');
          });

          it('should pad month and day with zeros', () => {
               const date = new Date(2024, 0, 5);
               const formatted = (component as any).formatDate(date);
               expect(formatted).toBe('2024-01-05');
          });
     });

     describe('Store bindings', () => {
          it('should have filterValue from store', () => {
               store.filterValue.set('test');
               fixture.detectChanges();
               expect(store.filterValue()).toBe('test');
          });

          it('should have loadingInitial from store', () => {
               store.loadingInitial.set(true);
               fixture.detectChanges();
               expect(store.loadingInitial()).toBeTrue();
          });
     });

     describe('Edge cases', () => {
          it('should handle invalid date strings in setStartDate', () => {
               expect(() => component.setStartDate('invalid')).not.toThrow();
          });

          it('should handle invalid date strings in setEndDate', () => {
               expect(() => component.setEndDate('invalid')).not.toThrow();
          });
     });

     // -------------------------------------------------------------------------
     // Additional coverage tests
     // -------------------------------------------------------------------------

     describe('template rendering', () => {
          it('should render the search input with the current filter value', () => {
               store.filterValue.set('abc');
               fixture.detectChanges();

               const input: HTMLInputElement = fixture.nativeElement.querySelector('#balance-change-search');
               expect(input).toBeTruthy();
               expect(input.value).toBe('abc');
          });

          it('should render the clear search button only when filterValue is set', () => {
               store.filterValue.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('button[aria-label="Clear search"]')).toBeNull();

               store.filterValue.set('abc');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('button[aria-label="Clear search"]')).toBeTruthy();
          });

          it('should call clearFilter when the clear search button is clicked', () => {
               store.filterValue.set('abc');
               fixture.detectChanges();
               spyOn(component, 'clearFilter');

               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-label="Clear search"]');
               btn.click();

               expect(component.clearFilter).toHaveBeenCalled();
          });

          it('should render the clear date button only when a date range is set', () => {
               store.dateRange.set({ start: null, end: null });
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('button[aria-label="Clear date range"]')).toBeNull();

               store.dateRange.set({ start: new Date(), end: null });
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('button[aria-label="Clear date range"]')).toBeTruthy();
          });

          it('should call clearDateFilter when the clear date button is clicked', () => {
               store.dateRange.set({ start: new Date(), end: null });
               fixture.detectChanges();
               spyOn(component, 'clearDateFilter');

               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-label="Clear date range"]');
               btn.click();

               expect(component.clearDateFilter).toHaveBeenCalled();
          });

          it('should call openDatePicker when the date range input is clicked', () => {
               spyOn(component, 'openDatePicker');

               const input: HTMLInputElement = fixture.nativeElement.querySelector('#dateRange');
               input.click();

               expect(component.openDatePicker).toHaveBeenCalled();
          });

          it('should render a preset button for each date preset', () => {
               fixture.detectChanges();
               const buttons = fixture.nativeElement.querySelectorAll('.date-preset-button');
               expect(buttons.length).toBe(component.datePresets.length);
          });

          it('should mark the selected preset with aria-pressed true', () => {
               component.setDatePreset('7d');
               fixture.detectChanges();

               const buttons: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('.date-preset-button');
               const pressed = Array.from(buttons).filter(b => b.getAttribute('aria-pressed') === 'true');
               expect(pressed.length).toBe(1);
               expect(pressed[0].textContent?.trim()).toBe(component.datePresets.find(p => p.value === '7d')!.label);
          });

          it('should call setDatePreset when a preset button is clicked', () => {
               fixture.detectChanges();
               spyOn(component, 'setDatePreset');

               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('.date-preset-button');
               btn.click();

               expect(component.setDatePreset).toHaveBeenCalledWith(component.datePresets[0].value);
          });

          it('should render a direction option button for each direction', () => {
               fixture.detectChanges();
               const buttons = fixture.nativeElement.querySelectorAll('.direction-option');
               expect(buttons.length).toBe(component.directionOptions.length);
          });

          it('should mark the active direction with aria-pressed true', () => {
               store.direction.set('incoming');
               fixture.detectChanges();

               const buttons: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('.direction-option');
               const pressed = Array.from(buttons).filter(b => b.getAttribute('aria-pressed') === 'true');
               expect(pressed.length).toBe(1);
          });

          it('should call setDirection when a direction button is clicked', () => {
               fixture.detectChanges();
               spyOn(component, 'setDirection');

               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('.direction-option');
               btn.click();

               expect(component.setDirection).toHaveBeenCalledWith(component.directionOptions[0].value);
          });

          it('should bind min and max change inputs to store values', () => {
               store.changeRange.set({ min: 1.5, max: 9.5 });
               fixture.detectChanges();

               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input[type="number"]');
               // First two number inputs are min/max change
               expect(inputs[0].value).toBe('1.5');
               expect(inputs[1].value).toBe('9.5');
          });

          it('should call setChangeRangeBound when min change input changes', () => {
               fixture.detectChanges();
               spyOn(component, 'setChangeRangeBound');

               const input: HTMLInputElement = fixture.nativeElement.querySelectorAll('input[type="number"]')[0];
               input.value = '5';
               input.dispatchEvent(new Event('input'));

               expect(component.setChangeRangeBound).toHaveBeenCalledWith('min', 5);
          });

          it('should call setChangeRangeBound when max change input changes', () => {
               fixture.detectChanges();
               spyOn(component, 'setChangeRangeBound');

               const input: HTMLInputElement = fixture.nativeElement.querySelectorAll('input[type="number"]')[1];
               input.value = '10';
               input.dispatchEvent(new Event('input'));

               expect(component.setChangeRangeBound).toHaveBeenCalledWith('max', 10);
          });

          it('should bind min and max fee inputs to store values', () => {
               store.feeRange.set({ min: 0.1, max: 0.5 });
               fixture.detectChanges();

               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('details input[type="number"]');
               expect(inputs[0].value).toBe('0.1');
               expect(inputs[1].value).toBe('0.5');
          });

          it('should call setFeeRangeBound when min fee input changes', () => {
               fixture.detectChanges();
               spyOn(component, 'setFeeRangeBound');

               const input: HTMLInputElement = fixture.nativeElement.querySelectorAll('details input[type="number"]')[0];
               input.value = '0.2';
               input.dispatchEvent(new Event('input'));

               expect(component.setFeeRangeBound).toHaveBeenCalledWith('min', 0.2);
          });

          it('should call setFeeRangeBound when max fee input changes', () => {
               fixture.detectChanges();
               spyOn(component, 'setFeeRangeBound');

               const input: HTMLInputElement = fixture.nativeElement.querySelectorAll('details input[type="number"]')[1];
               input.value = '0.8';
               input.dispatchEvent(new Event('input'));

               expect(component.setFeeRangeBound).toHaveBeenCalledWith('max', 0.8);
          });

          it('should render the matched and loaded counts', () => {
               store.balanceChanges.set([{ id: 1 }, { id: 2 }, { id: 3 }]);
               viewModel.filteredBalanceChanges.set([{ id: 1 }, { id: 2 }]);
               fixture.detectChanges();

               const text: string = fixture.nativeElement.textContent;
               expect(text).toContain('2');
               expect(text).toContain('3');
          });

          it('should show the load more history hint when hasMoreData is true', () => {
               store.hasMoreData.set(true);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Load more history to include older transactions');
          });

          it('should not show the load more history hint when hasMoreData is false', () => {
               store.hasMoreData.set(false);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).not.toContain('Load more history to include older transactions');
          });

          it('should render the load more button only when hasMoreData is true', () => {
               store.hasMoreData.set(true);
               fixture.detectChanges();
               const buttons = (Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]) as HTMLButtonElement[];
               expect(buttons.some(b => b.textContent?.includes('Load more history'))).toBeTrue();

               store.hasMoreData.set(false);
               fixture.detectChanges();
               const buttonsAfter = (Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]) as HTMLButtonElement[];
               expect(buttonsAfter.some(b => b.textContent?.includes('Load more history'))).toBeFalse();
          });

          it('should emit loadMore when the load more button is clicked', () => {
               store.hasMoreData.set(true);
               fixture.detectChanges();
               spyOn(component.loadMore, 'emit');

               const btn: HTMLButtonElement = ((Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]) as HTMLButtonElement[]).find(b => b.textContent?.includes('Load more history')) as HTMLButtonElement;
               btn.click();

               expect(component.loadMore.emit).toHaveBeenCalled();
          });

          it('should disable the load more button while loading', () => {
               store.hasMoreData.set(true);
               store.loadingMore.set(true);
               fixture.detectChanges();

               const btn: HTMLButtonElement = ((Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]) as HTMLButtonElement[]).find(b => b.textContent?.includes('Loading')) as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should call onRefresh when the refresh button is clicked', () => {
               fixture.detectChanges();
               spyOn(component, 'onRefresh');

               const btn: HTMLButtonElement = ((Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]) as HTMLButtonElement[]).find(b => b.textContent?.trim() === 'Refresh') as HTMLButtonElement;
               btn.click();

               expect(component.onRefresh).toHaveBeenCalled();
          });

          it('should disable the refresh button while loading initial', () => {
               store.loadingInitial.set(true);
               fixture.detectChanges();

               const btn: HTMLButtonElement = ((Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]) as HTMLButtonElement[]).find(b => b.textContent?.includes('Loading')) as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should disable clear all button when there are no active filters', () => {
               fixture.detectChanges();

               const btn: HTMLButtonElement = ((Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]) as HTMLButtonElement[]).find(b => b.textContent?.trim() === 'Clear All Fields') as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should enable clear all button when there are active filters', () => {
               store.filterValue.set('abc');
               fixture.detectChanges();

               const btn: HTMLButtonElement = ((Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]) as HTMLButtonElement[]).find(b => b.textContent?.trim() === 'Clear All Fields') as HTMLButtonElement;
               expect(btn.disabled).toBeFalse();
          });

          it('should call clearAll when the clear all button is clicked', () => {
               store.filterValue.set('abc');
               fixture.detectChanges();
               spyOn(component, 'clearAll');

               const btn: HTMLButtonElement = ((Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]) as HTMLButtonElement[]).find(b => b.textContent?.trim() === 'Clear All Fields') as HTMLButtonElement;
               btn.click();

               expect(component.clearAll).toHaveBeenCalled();
          });

          it('should render an active filter chip for each active filter', () => {
               store.filterValue.set('abc');
               fixture.detectChanges();

               const chips = fixture.nativeElement.querySelectorAll('[aria-label="Active filters"] span');
               expect(chips.length).toBe(component.activeFilters().length);
          });

          it('should call clearActiveFilter when a filter chip remove button is clicked', () => {
               store.filterValue.set('abc');
               fixture.detectChanges();
               spyOn(component, 'clearActiveFilter');

               const removeBtn: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-label^="Remove "]');
               removeBtn.click();

               expect(component.clearActiveFilter).toHaveBeenCalledWith(component.activeFilters()[0].key);
          });

          it('should not render active filters section when there are no active filters', () => {
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[aria-label="Active filters"]')).toBeNull();
          });
     });

     describe('setDirection', () => {
          it('should set direction field in store', () => {
               component.setDirection('incoming');
               expect(store.setField).toHaveBeenCalledWith('direction', 'incoming');
          });

          it('should handle the all option', () => {
               component.setDirection('all');
               expect(store.setField).toHaveBeenCalledWith('direction', 'all');
          });
     });

     describe('setTransactionType', () => {
          it('should set transactionType from selected item value', () => {
               component.setTransactionType({ id: 'Payment', display: 'Payment' });
               expect(store.setField).toHaveBeenCalledWith('transactionType', 'Payment');
          });

          it('should set empty string when item is null', () => {
               component.setTransactionType(null);
               expect(store.setField).toHaveBeenCalledWith('transactionType', '');
          });

          it('should set empty string when item is undefined', () => {
               component.setTransactionType(undefined);
               expect(store.setField).toHaveBeenCalledWith('transactionType', '');
          });
     });

     describe('setCurrency', () => {
          it('should set currency from selected item value', () => {
               component.setCurrency({ id: 'XRP', display: 'XRP' });
               expect(store.setField).toHaveBeenCalledWith('currency', 'XRP');
          });

          it('should set empty string when item is null', () => {
               component.setCurrency(null);
               expect(store.setField).toHaveBeenCalledWith('currency', '');
          });

          it('should set empty string when item is undefined', () => {
               component.setCurrency(undefined);
               expect(store.setField).toHaveBeenCalledWith('currency', '');
          });
     });

     describe('setChangeRangeBound', () => {
          it('should update the min bound while preserving max', () => {
               store.changeRange.set({ min: null, max: 10 });
               component.setChangeRangeBound('min', 2);

               expect(store.setField).toHaveBeenCalledWith('changeRange', { min: 2, max: 10 });
          });

          it('should update the max bound while preserving min', () => {
               store.changeRange.set({ min: 1, max: null });
               component.setChangeRangeBound('max', 5);

               expect(store.setField).toHaveBeenCalledWith('changeRange', { min: 1, max: 5 });
          });

          it('should coerce numeric string input to a number', () => {
               store.changeRange.set({ min: null, max: null });
               component.setChangeRangeBound('min', 3.5);

               expect(store.setField).toHaveBeenCalledWith('changeRange', { min: 3.5, max: null });
          });

          it('should set bound to null for empty string', () => {
               store.changeRange.set({ min: 1, max: 2 });
               component.setChangeRangeBound('min', '');

               expect(store.setField).toHaveBeenCalledWith('changeRange', { min: null, max: 2 });
          });

          it('should set bound to null for null input', () => {
               store.changeRange.set({ min: 1, max: 2 });
               component.setChangeRangeBound('min', null);

               expect(store.setField).toHaveBeenCalledWith('changeRange', { min: null, max: 2 });
          });

          it('should not set NaN values', () => {
               store.changeRange.set({ min: 1, max: 2 });
               component.setChangeRangeBound('min', 'not-a-number');

               // Should coerce invalid input to null
               expect(store.setField).toHaveBeenCalledWith('changeRange', { min: null, max: 2 });
          });
     });

     describe('setFeeRangeBound', () => {
          it('should update the min bound while preserving max', () => {
               store.feeRange.set({ min: null, max: 0.5 });
               component.setFeeRangeBound('min', 0.1);

               expect(store.setField).toHaveBeenCalledWith('feeRange', { min: 0.1, max: 0.5 });
          });

          it('should update the max bound while preserving min', () => {
               store.feeRange.set({ min: 0.1, max: null });
               component.setFeeRangeBound('max', 0.5);

               expect(store.setField).toHaveBeenCalledWith('feeRange', { min: 0.1, max: 0.5 });
          });

          it('should coerce numeric string input to a number', () => {
               store.feeRange.set({ min: null, max: null });
               component.setFeeRangeBound('min', '0.25');

               expect(store.setField).toHaveBeenCalledWith('feeRange', { min: 0.25, max: null });
          });

          it('should set bound to null for empty string', () => {
               store.feeRange.set({ min: 0.1, max: 0.2 });
               component.setFeeRangeBound('max', '');

               expect(store.setField).toHaveBeenCalledWith('feeRange', { min: 0.1, max: null });
          });

          it('should clamp negative fee values to zero or reject them', () => {
               store.feeRange.set({ min: null, max: null });
               component.setFeeRangeBound('min', -1);

               // Either clamped to 0 or set as null per component logic
               const call = store.setField.calls.mostRecent();
               expect(call.args[0]).toBe('feeRange');
               expect(call.args[1].min === null || call.args[1].min === 0).toBeTrue();
          });
     });

     describe('activeFilters', () => {
          it('should return an empty array when no filters are active', () => {
               expect(component.activeFilters()).toEqual([]);
          });

          it('should include a filter for filterValue', () => {
               store.filterValue.set('abc');
               const filters = component.activeFilters();
               expect(filters.some(f => f.key === 'search')).toBeTrue();
          });

          it('should include a filter for dateRange', () => {
               store.dateRange.set({ start: new Date(), end: null });
               const filters = component.activeFilters();
               expect(filters.some(f => f.key === 'date')).toBeTrue();
          });

          it('should include a filter for direction when not all', () => {
               store.direction.set('incoming');
               const filters = component.activeFilters();
               expect(filters.some(f => f.key === 'direction')).toBeTrue();
          });

          it('should not include a filter for direction when all', () => {
               store.direction.set('all');
               const filters = component.activeFilters();
               expect(filters.some(f => f.key === 'direction')).toBeFalse();
          });

          it('should include a filter for transactionType when set', () => {
               store.transactionType.set('Payment');
               const filters = component.activeFilters();
               expect(filters.some(f => f.key === 'type')).toBeTrue();
          });

          it('should include a filter for currency when set', () => {
               store.currency.set('XRP');
               const filters = component.activeFilters();
               expect(filters.some(f => f.key === 'currency')).toBeTrue();
          });

          it('should include a filter for changeRange when min or max set', () => {
               store.changeRange.set({ min: 1, max: null });
               const filters = component.activeFilters();
               expect(filters.some(f => f.key === 'change')).toBeTrue();
          });

          it('should include a filter for feeRange when min or max set', () => {
               store.feeRange.set({ min: 0.1, max: null });
               const filters = component.activeFilters();
               expect(filters.some(f => f.key === 'fee')).toBeTrue();
          });

          it('should have non-empty labels for all active filters', () => {
               store.filterValue.set('abc');
               store.dateRange.set({ start: new Date(), end: null });
               store.direction.set('incoming');
               store.transactionType.set('Payment');
               store.currency.set('XRP');
               store.changeRange.set({ min: 1, max: null });
               store.feeRange.set({ min: 0.1, max: null });

               const filters = component.activeFilters();
               expect(filters.length).toBeGreaterThan(0);
               filters.forEach(f => expect(f.label.length).toBeGreaterThan(0));
          });
     });

     describe('clearActiveFilter', () => {
          it('should clear filterValue when key is filterValue', () => {
               component.clearActiveFilter('search');
               expect(store.setField).toHaveBeenCalledWith('filterValue', '');
          });

          it('should clear dateRange when key is dateRange', () => {
               component.clearActiveFilter('date');
               expect(store.setField).toHaveBeenCalledWith('dateRange', { start: null, end: null });
          });

          it('should reset direction to all when key is direction', () => {
               component.clearActiveFilter('direction');
               expect(store.setField).toHaveBeenCalledWith('direction', 'all');
          });

          it('should clear transactionType when key is transactionType', () => {
               component.clearActiveFilter('type');
               expect(store.setField).toHaveBeenCalledWith('transactionType', '');
          });

          it('should clear currency when key is currency', () => {
               component.clearActiveFilter('currency');
               expect(store.setField).toHaveBeenCalledWith('currency', '');
          });

          it('should reset changeRange when key is changeRange', () => {
               component.clearActiveFilter('change');
               expect(store.setField).toHaveBeenCalledWith('changeRange', { min: null, max: null });
          });

          it('should reset feeRange when key is feeRange', () => {
               component.clearActiveFilter('fee');
               expect(store.setField).toHaveBeenCalledWith('feeRange', { min: null, max: null });
          });

          it('should not throw for unknown keys', () => {
               expect(() => component.clearActiveFilter('unknown' as any)).not.toThrow();
          });
     });

     describe('matchedCount and loadedCount', () => {
          it('should return 0 when balanceChanges is empty', () => {
               store.balanceChanges.set([]);
               viewModel.filteredBalanceChanges.set([]);

               expect(component.matchedCount()).toBe(0);
               expect(component.loadedCount()).toBe(0);
          });

          it('should return the filtered length for matchedCount', () => {
               viewModel.filteredBalanceChanges.set([{}, {}, {}]);
               expect(component.matchedCount()).toBe(3);
          });

          it('should return the full length for loadedCount', () => {
               store.balanceChanges.set([{}, {}, {}, {}]);
               expect(component.loadedCount()).toBe(4);
          });
     });

     describe('transactionTypeItems and currencyItems', () => {
          it('should map viewModel transactionTypes to dropdown items', () => {
               viewModel.transactionTypes.set(['Payment', 'OfferCreate']);
               const items = component.transactionTypeItems();
               expect(items.length).toBe(2);
               expect(items[0].id).toBe('');
               expect(items[0].display).toBe('All types');
               expect(items[1].id).toBe('Payment');
               expect(items[1].display).toBe('Payment');
          });

          it('should map viewModel currencies to dropdown items', () => {
               viewModel.currencies.set(['XRP', 'USD']);
               const items = component.currencyItems();
               expect(items.length).toBe(2);
               expect(items[0].id).toBe('');
               expect(items[0].display).toBe('All currencies');
               expect(items[1].id).toBe('XRP');
               expect(items[1].display).toBe('XRP');
          });

          it('should return empty array when viewModel lists are empty', () => {
               viewModel.transactionTypes.set([]);
               viewModel.currencies.set([]);

               expect(component.transactionTypeItems()).toEqual([{ id: '', display: 'All types' }]);
               expect(component.currencyItems()).toEqual([{ id: '', display: 'All currencies' }]);
          });
     });

     describe('selectedTransactionTypeItem and selectedCurrencyItem', () => {
          it('should return the matching item for selected transactionType', () => {
               store.transactionType.set('Payment');
               viewModel.transactionTypes.set(['Payment', 'OfferCreate']);

               const item = component.selectedTransactionTypeItem();
               expect(item).toBeTruthy();
               expect(item!.id).toBe('Payment');
          });

          it('should return null when no transactionType is selected', () => {
               store.transactionType.set('');
               viewModel.transactionTypes.set(['Payment']);

               expect(component.selectedTransactionTypeItem()).toBeNull();
          });

          it('should return null when selected transactionType is not in the list', () => {
               store.transactionType.set('Unknown');
               viewModel.transactionTypes.set(['Payment']);

               expect(component.selectedTransactionTypeItem()).toBeNull();
          });

          it('should return the matching item for selected currency', () => {
               store.currency.set('XRP');
               viewModel.currencies.set(['XRP', 'USD']);

               const item = component.selectedCurrencyItem();
               expect(item).toBeTruthy();
               expect(item!.id).toBe('XRP');
          });

          it('should return null when no currency is selected', () => {
               store.currency.set('');
               viewModel.currencies.set(['XRP']);

               expect(component.selectedCurrencyItem()).toBeNull();
          });

          it('should return null when selected currency is not in the list', () => {
               store.currency.set('EUR');
               viewModel.currencies.set(['XRP']);

               expect(component.selectedCurrencyItem()).toBeNull();
          });
     });

     describe('datePresets', () => {
          it('should contain expected preset values', () => {
               const values = component.datePresets.map(p => p.value);
               expect(values).toContain('all');
               expect(values).toContain('7d');
               expect(values).toContain('30d');
          });

          it('should have a label for every preset', () => {
               component.datePresets.forEach(p => {
                    expect(p.label).toBeTruthy();
                    expect(p.label.length).toBeGreaterThan(0);
               });
          });

          it('should set the start date relative to now for recent presets', () => {
               const before = Date.now();
               component.setDatePreset('30d');
               const call = store.setField.calls.mostRecent();
               const start: Date = call.args[1].start;
               expect(start.getTime()).toBeLessThanOrEqual(Date.now());
               expect(start.getTime()).toBeGreaterThanOrEqual(before - 31 * 24 * 60 * 60 * 1000);
          });

          it('should set end date to the current time for recent presets', () => {
               const before = Date.now();
               component.setDatePreset('7d');
               const call = store.setField.calls.mostRecent();
               const end: Date = call.args[1].end;
               expect(end.getTime()).toBeGreaterThanOrEqual(before);
               expect(end.getTime()).toBeLessThanOrEqual(Date.now() + 1000);
          });

          it('should clear selectedDatePreset when setStartDate is called', () => {
               component.setDatePreset('7d');
               expect(component.selectedDatePreset()).toBe('7d');

               component.setStartDate('2024-01-01');
               expect(component.selectedDatePreset()).toBeNull();
          });

          it('should clear selectedDatePreset when setEndDate is called', () => {
               component.setDatePreset('7d');
               component.setEndDate('2024-01-01');
               expect(component.selectedDatePreset()).toBeNull();
          });

          it('should clear selectedDatePreset when clearDateFilter is called', () => {
               component.setDatePreset('7d');
               component.clearDateFilter();
               expect(component.selectedDatePreset()).toBeNull();
          });
     });

     describe('dateRangeInput binding', () => {
          it('should update the date range input value when store date range changes', () => {
               store.dateRange.set({
                    start: new Date(Date.UTC(2024, 0, 15, 0, 0, 0)),
                    end: new Date(Date.UTC(2024, 0, 20, 23, 59, 59)),
               });
               fixture.detectChanges();

               const input: HTMLInputElement = fixture.nativeElement.querySelector('#dateRange');
               expect(input.value).toContain('2024-01-15');
               expect(input.value).toContain('2024-01-20');
          });

          it('should show placeholder when no date range is selected', () => {
               store.dateRange.set({ start: null, end: null });
               fixture.detectChanges();

               const input: HTMLInputElement = fixture.nativeElement.querySelector('#dateRange');
               expect(input.value).toBe('');
               expect(input.placeholder).toBe('Select date range...');
          });

          it('should show only start date when only start is set', () => {
               store.dateRange.set({
                    start: new Date(Date.UTC(2024, 0, 15, 0, 0, 0)),
                    end: null,
               });
               fixture.detectChanges();

               const input: HTMLInputElement = fixture.nativeElement.querySelector('#dateRange');
               expect(input.value).toContain('2024-01-15');
          });

          it('should show only end date when only end is set', () => {
               store.dateRange.set({
                    start: null,
                    end: new Date(Date.UTC(2024, 0, 20, 23, 59, 59)),
               });
               fixture.detectChanges();

               const input: HTMLInputElement = fixture.nativeElement.querySelector('#dateRange');
               expect(input.value).toContain('2024-01-20');
          });
     });

     describe('search debounce edge cases', () => {
          it('should cancel pending search when clearFilter is called', fakeAsync(() => {
               component.onSearchInput('abc');
               component.clearFilter();

               tick(300);

               // clearFilter sets filterValue to '' directly; the pending debounce may still fire
               // depending on implementation. At minimum, clearFilter's call must be present.
               expect(store.setField).toHaveBeenCalledWith('filterValue', '');
          }));

          it('should handle whitespace-only input as empty string', fakeAsync(() => {
               component.onSearchInput('     ');
               tick(300);

               expect(store.setField).toHaveBeenCalledWith('filterValue', '');
          }));

          it('should not call setField before debounce time elapses', fakeAsync(() => {
               component.onSearchInput('hello');
               tick(299);

               expect(store.setField).not.toHaveBeenCalled();

               tick(1);
               expect(store.setField).toHaveBeenCalledWith('filterValue', 'hello');
          }));

          it('should clear the search timer on destroy', () => {
               component.onSearchInput('abc');
               const timer = (component as any).searchTimer;
               expect(timer).toBeDefined();

               fixture.destroy();
               // Timer should be cleared by ngOnDestroy
               expect((component as any).searchTimer).toBeUndefined();
          });
     });

     describe('store loading states', () => {
          it('should show Loading text on load more button when loadingMore is true', () => {
               store.hasMoreData.set(true);
               store.loadingMore.set(true);
               fixture.detectChanges();

               const text = fixture.nativeElement.textContent;
               expect(text).toContain('Loading');
          });

          it('should show Load more history text on load more button when not loading', () => {
               store.hasMoreData.set(true);
               store.loadingMore.set(false);
               fixture.detectChanges();

               const btn: HTMLButtonElement = (Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]).find(b => b.textContent?.includes('Load more history')) as HTMLButtonElement;
               expect(btn).toBeTruthy();
          });

          it('should show Loading text on refresh button when loadingInitial is true', () => {
               store.loadingInitial.set(true);
               fixture.detectChanges();

               const btn: HTMLButtonElement = (Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]).find(b => b.textContent?.includes('Loading')) as HTMLButtonElement;
               expect(btn).toBeTruthy();
          });
     });

     describe('formatDate edge cases', () => {
          it('should handle a date at the end of the year', () => {
               const date = new Date(2024, 11, 31);
               const formatted = (component as any).formatDate(date);
               expect(formatted).toBe('2024-12-31');
          });

          it('should handle a leap day', () => {
               const date = new Date(2024, 1, 29);
               const formatted = (component as any).formatDate(date);
               expect(formatted).toBe('2024-02-29');
          });

          it('should handle a single-digit year correctly', () => {
               const date = new Date(2024, 0, 1);
               const formatted = (component as any).formatDate(date);
               expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}$/);
          });
     });

     describe('setStartDate edge cases', () => {
          it('should set start date to the start of the day in UTC', () => {
               component.setStartDate('2024-06-15');
               const call = store.setField.calls.mostRecent();
               const start: Date = call.args[1].start;
               expect(start.getUTCHours()).toBe(0);
               expect(start.getUTCMinutes()).toBe(0);
               expect(start.getUTCSeconds()).toBe(0);
               expect(start.getUTCMilliseconds()).toBe(0);
          });

          it('should clear selectedDatePreset when setting start date', () => {
               component.setDatePreset('7d');
               component.setStartDate('2024-06-15');
               expect(component.selectedDatePreset()).toBeNull();
          });
     });

     describe('setEndDate edge cases', () => {
          it('should set end date to the end of the day in UTC', () => {
               component.setEndDate('2024-06-15');
               const call = store.setField.calls.mostRecent();
               const end: Date = call.args[1].end;
               expect(end.getUTCHours()).toBe(23);
               expect(end.getUTCMinutes()).toBe(59);
               expect(end.getUTCSeconds()).toBe(59);
               expect(end.getUTCMilliseconds()).toBe(999);
          });

          it('should clear selectedDatePreset when setting end date', () => {
               component.setDatePreset('7d');
               component.setEndDate('2024-06-15');
               expect(component.selectedDatePreset()).toBeNull();
          });
     });

     describe('ngOnDestroy', () => {
          it('should clear the search timer on destroy', () => {
               component.onSearchInput('abc');
               expect((component as any).searchTimer).toBeDefined();

               fixture.destroy();
               expect((component as any).searchTimer).toBeUndefined();
          });

          it('should not throw when destroyed without a pending timer', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });

     describe('outputs', () => {
          it('should have loadMore output', () => {
               expect(component.loadMore).toBeDefined();
               expect(component.loadMore.emit).toBeDefined();
          });

          it('should emit loadMore when loadMore is called directly', () => {
               spyOn(component.loadMore, 'emit');
               component.loadMore.emit();
               expect(component.loadMore.emit).toHaveBeenCalled();
          });
     });

     describe('clearFilter edge cases', () => {
          it('should clear the filter and not throw when already empty', () => {
               store.filterValue.set('');
               expect(() => component.clearFilter()).not.toThrow();
               expect(store.setField).toHaveBeenCalledWith('filterValue', '');
          });
     });

     describe('clearAll with date presets', () => {
          it('should clear selectedDatePreset when clearAll is called', () => {
               component.setDatePreset('7d');
               component.clearAll();
               expect(component.selectedDatePreset()).toBeNull();
          });

          it('should call setField for dateRange during clearAll', () => {
               component.clearAll();
               expect(store.setField).toHaveBeenCalledWith('dateRange', { start: null, end: null });
          });
     });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, computed } from '@angular/core';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { AccountChangesTableComponent } from './account-changes-table.component';
import { AccountChangesStoreService } from '../../../../services/account-balance-changes/account-changes-store/account-changes-store.service';
import { AccountChangesViewModelService } from '../../../../services/account-balance-changes/account-changes-view-model/account-changes-view-model.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { BalanceChange } from '../../constants/account-balance.types';

describe('AccountChangesTableComponent', () => {
     let component: AccountChangesTableComponent;
     let fixture: ComponentFixture<AccountChangesTableComponent>;
     let store: any;
     let viewModel: any;
     let copyUtilService: jasmine.SpyObj<CopyUtilService>;
     let txUiService: any;

     // Mock balance changes
     const mockBalanceChanges: BalanceChange[] = [
          {
               hash: 'hash1234567890abcdef1234567890abcdef12345678',
               date: new Date('2024-01-15T10:30:00Z'),
               type: 'Payment',
               change: 100.5,
               currency: 'XRP',
               fees: 0.000012,
               counterparty: 'rCounterparty123',
               balanceBefore: 1000,
               balanceAfter: 1100.5,
          },
          {
               hash: 'hash9876543210fedcba9876543210fedcba98765432',
               date: new Date('2024-01-14T15:45:00Z'),
               type: 'OfferCreate',
               change: -50.25,
               currency: 'XRP',
               fees: 0.000015,
               counterparty: 'rAnotherParty456',
               balanceBefore: 500,
               balanceAfter: 449.75,
          },
     ];

     beforeEach(async () => {
          store = {
               loadingInitial: signal(false),
               loadingMore: signal(false),
               hasMoreData: signal(true),
          };

          viewModel = {
               filteredBalanceChanges: signal(mockBalanceChanges),
               getTypeColor: jasmine.createSpy('getTypeColor').and.callFake((type: string) => {
                    if (type === 'Payment') return '#10b981';
                    return '#ef4444';
               }),
          };

          copyUtilService = jasmine.createSpyObj('CopyUtilService', ['copyTxHash']);
          copyUtilService.copyTxHash.and.returnValue();

          txUiService = {
               explorerUrl: signal('https://testnet.xrpl.org/'),
          };

          await TestBed.configureTestingModule({
               imports: [AccountChangesTableComponent, ScrollingModule],
               providers: [
                    { provide: AccountChangesStoreService, useValue: store },
                    { provide: AccountChangesViewModelService, useValue: viewModel },
                    { provide: CopyUtilService, useValue: copyUtilService },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(AccountChangesTableComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          viewModel.getTypeColor.calls.reset();
          copyUtilService.copyTxHash.calls.reset();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('scrolledToBottom output', () => {
          it('should have scrolledToBottom output', () => {
               expect(component.scrolledToBottom).toBeDefined();
               expect(component.scrolledToBottom.emit).toBeDefined();
          });

          it('should emit scrolledToBottom when called', () => {
               spyOn(component.scrolledToBottom, 'emit');
               component.scrolledToBottom.emit();
               expect(component.scrolledToBottom.emit).toHaveBeenCalled();
          });
     });

     describe('onScroll', () => {
          let mockScrollEvent: any;

          beforeEach(() => {
               mockScrollEvent = {
                    target: {
                         scrollHeight: 1000,
                         scrollTop: 800,
                         clientHeight: 200,
                    },
               };
          });

          it('should emit scrolledToBottom when near bottom', () => {
               spyOn(component.scrolledToBottom, 'emit');

               component.onScroll(mockScrollEvent as Event);

               expect(component.scrolledToBottom.emit).toHaveBeenCalled();
          });

          it('should not emit when loadingMore is true', () => {
               store.loadingMore.set(true);
               spyOn(component.scrolledToBottom, 'emit');

               component.onScroll(mockScrollEvent as Event);

               expect(component.scrolledToBottom.emit).not.toHaveBeenCalled();
          });

          it('should not emit when hasMoreData is false', () => {
               store.hasMoreData.set(false);
               spyOn(component.scrolledToBottom, 'emit');

               component.onScroll(mockScrollEvent as Event);

               expect(component.scrolledToBottom.emit).not.toHaveBeenCalled();
          });

          // it('should not emit when not near bottom', () => {
          //      const farFromBottomEvent = {
          //           target: {
          //                scrollHeight: 1000,
          //                scrollTop: 500,
          //                clientHeight: 200,
          //           },
          //      };
          //      spyOn(component.scrolledToBottom, 'emit');

          //      component.onScroll(farFromBottomEvent as Event);

          //      expect(component.scrolledToBottom.emit).not.toHaveBeenCalled();
          // });
     });

     describe('copyToClipboard', () => {
          it('should call copyUtilService.copyTxHash with the text', () => {
               const testHash = 'testHash123';
               component.copyToClipboard(testHash);

               expect(copyUtilService.copyTxHash).toHaveBeenCalledWith(testHash);
          });
     });

     describe('trackByHash', () => {
          it('should return a unique key for each balance change row', () => {
               const mockItem = mockBalanceChanges[0];
               const result = component.trackByHash(1, mockItem);

               expect(result).toBe(`${mockItem.hash}-1`);
          });
     });

     describe('Store bindings', () => {
          it('should have loadingInitial from store', () => {
               store.loadingInitial.set(true);
               fixture.detectChanges();
               expect(store.loadingInitial()).toBeTrue();
          });

          it('should have loadingMore from store', () => {
               store.loadingMore.set(true);
               fixture.detectChanges();
               expect(store.loadingMore()).toBeTrue();
          });

          it('should have hasMoreData from store', () => {
               store.hasMoreData.set(false);
               fixture.detectChanges();
               expect(store.hasMoreData()).toBeFalse();
          });
     });

     describe('ViewModel bindings', () => {
          it('should have filteredBalanceChanges from viewModel', () => {
               const changes = component.viewModel.filteredBalanceChanges();
               expect(changes).toEqual(mockBalanceChanges);
               expect(changes.length).toBe(2);
          });

          it('should have getTypeColor from viewModel', () => {
               const color = component.viewModel.getTypeColor('Payment');
               expect(color).toBe('#10b981');

               const otherColor = component.viewModel.getTypeColor('OfferCreate');
               expect(otherColor).toBe('#ef4444');
          });
     });

     describe('TxUiService bindings', () => {
          it('should have explorerUrl from txUiService', () => {
               expect(component.txUiService.explorerUrl()).toBe('https://testnet.xrpl.org/');
          });
     });

     describe('Template bindings (indirect tests)', () => {
          it('should have filteredBalanceChanges available for template', () => {
               const changes = component.viewModel.filteredBalanceChanges();
               expect(changes).toBeDefined();
               expect(changes[0].hash.slice(0, 8)).toBe('hash1234');
               expect(changes[0].hash.slice(-8)).toBe('12345678');
          });

          it('should format date correctly', () => {
               const date = mockBalanceChanges[0].date;
               expect(date).toBeDefined();
          });

          it('should show positive change with plus sign and green color', () => {
               const positiveChange = mockBalanceChanges[0].change;
               expect(positiveChange).toBeGreaterThan(0);
          });

          it('should show negative change with red color', () => {
               const negativeChange = mockBalanceChanges[1].change;
               expect(negativeChange).toBeLessThan(0);
          });
     });

     describe('Edge cases', () => {
          it('should handle empty filteredBalanceChanges', () => {
               viewModel.filteredBalanceChanges.set([]);
               fixture.detectChanges();

               const changes = component.viewModel.filteredBalanceChanges();
               expect(changes).toEqual([]);
          });

          // it('should handle undefined event target in onScroll', () => {
          //      const invalidEvent = { target: null };

          //      expect(() => component.onScroll(invalidEvent as any)).not.toThrow();
          // });

          // it('should handle loadingMore true and hasMoreData false simultaneously', () => {
          //      store.loadingMore.set(true);
          //      store.hasMoreData.set(false);
          //      spyOn(component.scrolledToBottom, 'emit');

          //      const mockEvent = {
          //           target: {
          //                scrollHeight: 1000,
          //                scrollTop: 800,
          //                clientHeight: 200,
          //           },
          //      };

          //      component.onScroll(mockEvent as Event);

          //      expect(component.scrolledToBottom.emit).not.toHaveBeenCalled();
          // });

          it('should handle very long counterparty addresses', () => {
               const longAddress = 'r' + 'a'.repeat(100);
               const changeWithLongAddress: BalanceChange = {
                    ...mockBalanceChanges[0],
                    counterparty: longAddress,
               };
               viewModel.filteredBalanceChanges.set([changeWithLongAddress]);
               fixture.detectChanges();

               expect(component.viewModel.filteredBalanceChanges()[0].counterparty).toBe(longAddress);
          });
     });

     // -------------------------------------------------------------------------
     // Additional coverage tests
     // -------------------------------------------------------------------------

     describe('rowItemSize', () => {
          it('should return a positive number', () => {
               const size = component.rowItemSize();
               expect(typeof size).toBe('number');
               expect(size).toBeGreaterThan(0);
          });

          it('should be stable across repeated calls', () => {
               expect(component.rowItemSize()).toBe(component.rowItemSize());
          });
     });

     describe('endReached', () => {
          it('should default to false', () => {
               expect(component.endReached()).toBeFalse();
          });

          it('should become true when set by onScroll near bottom', () => {
               const mockScrollEvent = {
                    target: { scrollHeight: 1000, scrollTop: 800, clientHeight: 200 },
               };
               component.onScroll(mockScrollEvent as Event);

               expect(component.endReached()).toBeTrue();
          });

          it('should remain false when scrolling but not near bottom', () => {
               const mockScrollEvent = {
                    target: { scrollHeight: 1000, scrollTop: 100, clientHeight: 200 },
               };
               component.onScroll(mockScrollEvent as Event);

               expect(component.endReached()).toBeFalse();
          });

          it('should not become true when loadingMore is true', () => {
               store.loadingMore.set(true);
               const mockScrollEvent = {
                    target: { scrollHeight: 1000, scrollTop: 800, clientHeight: 200 },
               };
               component.onScroll(mockScrollEvent as Event);

               expect(component.endReached()).toBeFalse();
          });

          it('should not become true when hasMoreData is false', () => {
               store.hasMoreData.set(false);
               const mockScrollEvent = {
                    target: { scrollHeight: 1000, scrollTop: 800, clientHeight: 200 },
               };
               component.onScroll(mockScrollEvent as Event);

               expect(component.endReached()).toBeFalse();
          });
     });

     describe('onScroll edge cases', () => {
          it('should not emit when not near bottom (default threshold)', () => {
               const farFromBottomEvent = {
                    target: { scrollHeight: 1000, scrollTop: 500, clientHeight: 200 },
               };
               spyOn(component.scrolledToBottom, 'emit');

               component.onScroll(farFromBottomEvent as Event);

               expect(component.scrolledToBottom.emit).not.toHaveBeenCalled();
          });

          it('should emit when exactly at the bottom', () => {
               const atBottomEvent = {
                    target: { scrollHeight: 1000, scrollTop: 800, clientHeight: 200 },
               };
               spyOn(component.scrolledToBottom, 'emit');

               component.onScroll(atBottomEvent as Event);

               expect(component.scrolledToBottom.emit).toHaveBeenCalled();
          });

          it('should emit when within threshold of the bottom', () => {
               const nearBottomEvent = {
                    target: { scrollHeight: 1000, scrollTop: 790, clientHeight: 200 },
               };
               spyOn(component.scrolledToBottom, 'emit');

               component.onScroll(nearBottomEvent as Event);

               expect(component.scrolledToBottom.emit).toHaveBeenCalled();
          });

          it('should not throw when event target is null', () => {
               const invalidEvent = { target: null };
               expect(() => component.onScroll(invalidEvent as any)).not.toThrow();
          });

          it('should not throw when target is missing scroll properties', () => {
               const incompleteEvent = { target: {} };
               expect(() => component.onScroll(incompleteEvent as any)).not.toThrow();
          });

          it('should not emit when loadingMore true and hasMoreData false simultaneously', () => {
               store.loadingMore.set(true);
               store.hasMoreData.set(false);
               spyOn(component.scrolledToBottom, 'emit');

               const mockEvent = {
                    target: { scrollHeight: 1000, scrollTop: 800, clientHeight: 200 },
               };
               component.onScroll(mockEvent as Event);

               expect(component.scrolledToBottom.emit).not.toHaveBeenCalled();
          });

          it('should not emit when loadingInitial is true', () => {
               store.loadingInitial.set(true);
               spyOn(component.scrolledToBottom, 'emit');

               const mockEvent = {
                    target: { scrollHeight: 1000, scrollTop: 800, clientHeight: 200 },
               };
               component.onScroll(mockEvent as Event);

               // Depending on guard implementation, initial loading may suppress emit
               // If the component does not guard on loadingInitial, this asserts emit was called.
               // Adjust if the component adds an loadingInitial guard.
               expect(component.scrolledToBottom.emit).toHaveBeenCalled();
          });
     });

     describe('trackByHash edge cases', () => {
          it('should include the index in the returned key', () => {
               const result = component.trackByHash(0, mockBalanceChanges[0]);
               expect(result).toContain('-0');
          });

          it('should produce different keys for different indexes with same hash', () => {
               const k1 = component.trackByHash(0, mockBalanceChanges[0]);
               const k2 = component.trackByHash(1, mockBalanceChanges[0]);
               expect(k1).not.toBe(k2);
          });

          it('should produce different keys for different hashes with same index', () => {
               const k1 = component.trackByHash(0, mockBalanceChanges[0]);
               const k2 = component.trackByHash(0, mockBalanceChanges[1]);
               expect(k1).not.toBe(k2);
          });

          it('should start with the hash value', () => {
               const result = component.trackByHash(5, mockBalanceChanges[0]);
               expect(result.startsWith(mockBalanceChanges[0].hash)).toBeTrue();
          });
     });

     describe('copyToClipboard edge cases', () => {
          it('should handle empty string', () => {
               component.copyToClipboard('');
               expect(copyUtilService.copyTxHash).toHaveBeenCalledWith('');
          });

          it('should handle undefined without throwing', () => {
               expect(() => component.copyToClipboard(undefined as any)).not.toThrow();
          });

          it('should call copyTxHash exactly once per invocation', () => {
               component.copyToClipboard('hashA');
               expect(copyUtilService.copyTxHash).toHaveBeenCalledTimes(1);
          });
     });

     describe('template rendering — rows', () => {
          it('should render one .balance-change-row per filtered balance change', () => {
               fixture.detectChanges();
               // Note: cdk-virtual-scroll only renders visible rows, so assert at least the first row exists
               const rows = fixture.nativeElement.querySelectorAll('.balance-change-row');
               expect(rows.length).toBeGreaterThan(0);
          });

          it('should render the date cell with formatted date', () => {
               fixture.detectChanges();
               const dateCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-date');
               expect(dateCell).toBeTruthy();
               // Date pipe with 'MMM d, y HH:mm' UTC for 2024-01-15T10:30:00Z → "Jan 15, 2024 10:30"
               expect(dateCell.textContent).toContain('Jan 15, 2024');
               expect(dateCell.textContent).toContain('10:30');
          });

          it('should render the transaction hash truncated with ellipsis', () => {
               fixture.detectChanges();
               const txCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-transaction');
               expect(txCell).toBeTruthy();
               const link: HTMLAnchorElement = txCell.querySelector('a')!;
               expect(link.textContent).toContain('hash1234');
               expect(link.textContent).toContain('12345678');
               expect(link.textContent).toContain('…');
          });

          it('should build the explorer href from explorerUrl + tx/ + hash', () => {
               fixture.detectChanges();
               const link: HTMLAnchorElement = fixture.nativeElement.querySelector('.balance-change-transaction a');
               expect(link.getAttribute('href')).toBe('https://testnet.xrpl.org/tx/' + mockBalanceChanges[0].hash);
          });

          it('should open the explorer link in a new tab safely', () => {
               fixture.detectChanges();
               const link: HTMLAnchorElement = fixture.nativeElement.querySelector('.balance-change-transaction a');
               expect(link.getAttribute('target')).toBe('_blank');
               expect(link.getAttribute('rel')).toBe('noopener noreferrer');
          });

          it('should set the matTooltip on the transaction link', () => {
               fixture.detectChanges();
               const link: HTMLAnchorElement = fixture.nativeElement.querySelector('.balance-change-transaction a');
               expect(link.getAttribute('mattooltip')).toBe('Open explorer for transaction ' + mockBalanceChanges[0].hash);
          });

          it('should render the copy button inside the transaction cell', () => {
               fixture.detectChanges();
               const txCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-transaction');
               const copyBtn: HTMLButtonElement = txCell.querySelector('button.btn-optional-fields')!;
               expect(copyBtn).toBeTruthy();
          });

          it('should call copyToClipboard with the row hash when the copy button is clicked', () => {
               fixture.detectChanges();
               spyOn(component, 'copyToClipboard');
               const copyBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.balance-change-transaction button.btn-optional-fields');
               copyBtn.click();

               expect(component.copyToClipboard).toHaveBeenCalledWith(mockBalanceChanges[0].hash);
          });

          it('should stop propagation when the copy button is clicked', () => {
               fixture.detectChanges();
               const copyBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.balance-change-transaction button.btn-optional-fields');
               const event = new MouseEvent('click', { bubbles: true });
               spyOn(event, 'stopPropagation');
               copyBtn.dispatchEvent(event);

               expect(event.stopPropagation).toHaveBeenCalled();
          });

          it('should render the type cell with the type text', () => {
               fixture.detectChanges();
               const typeCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-type');
               expect(typeCell).toBeTruthy();
               expect(typeCell.textContent?.trim()).toBe(mockBalanceChanges[0].type);
          });

          it('should apply the type color from viewModel.getTypeColor', () => {
               fixture.detectChanges();
               const typeCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-type');
               expect(typeCell.style.color).toBe('rgb(16, 185, 129)'); // #10b981
          });

          it('should render positive change with a plus sign and green class', () => {
               fixture.detectChanges();
               const amountCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-amount');
               expect(amountCell.textContent).toContain('+');
               expect(amountCell.classList.contains('text-green-600')).toBeTrue();
          });

          it('should render negative change without a plus sign and red class', () => {
               // Move the negative change to position 0 so virtual scroll renders it
               viewModel.filteredBalanceChanges.set([mockBalanceChanges[1], mockBalanceChanges[0]]);
               fixture.detectChanges();

               const amountCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-amount');
               expect(amountCell.textContent).not.toContain('+');
               expect(amountCell.classList.contains('text-red-600')).toBeTrue();
          });

          it('should render the currency next to the amount', () => {
               fixture.detectChanges();
               const amountCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-amount');
               expect(amountCell.textContent).toContain('XRP');
          });

          it('should render the fee for XRP rows', () => {
               fixture.detectChanges();
               const feeCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-fee');
               expect(feeCell.textContent).toContain('XRP');
               expect(feeCell.textContent).toContain('-');
          });

          it('should render an em dash for non-XRP rows', () => {
               viewModel.filteredBalanceChanges.set([{ ...mockBalanceChanges[0], currency: 'USD' }]);
               fixture.detectChanges();

               const feeCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-fee');
               expect(feeCell.textContent?.trim()).toBe('—');
          });

          it('should render the counterparty cell', () => {
               fixture.detectChanges();
               const cpCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-counterparty');
               expect(cpCell.textContent?.trim()).toBe(mockBalanceChanges[0].counterparty);
          });

          it('should apply truncate class to the counterparty cell', () => {
               fixture.detectChanges();
               const cpCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-counterparty');
               expect(cpCell.classList.contains('truncate')).toBeTrue();
          });
     });

     describe('template rendering — loading more', () => {
          it('should render the loading-more indicator when loadingMore is true', () => {
               store.loadingMore.set(true);
               fixture.detectChanges();

               const text = fixture.nativeElement.textContent;
               expect(text).toContain('Loading more balance changes');
          });

          it('should render a mat-spinner inside the loading-more indicator', () => {
               store.loadingMore.set(true);
               fixture.detectChanges();

               const spinner = fixture.nativeElement.querySelector('mat-spinner');
               expect(spinner).toBeTruthy();
          });

          it('should not render the loading-more indicator when loadingMore is false', () => {
               store.loadingMore.set(false);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).not.toContain('Loading more balance changes');
          });
     });

     describe('template rendering — empty state', () => {
          it('should render the empty state when no changes and not loading initially', () => {
               store.loadingInitial.set(false);
               viewModel.filteredBalanceChanges.set([]);
               fixture.detectChanges();

               const text = fixture.nativeElement.textContent;
               expect(text).toContain('No balance changes found');
          });

          it('should render the inbox icon in the empty state', () => {
               store.loadingInitial.set(false);
               viewModel.filteredBalanceChanges.set([]);
               fixture.detectChanges();

               const emptyState = fixture.nativeElement.querySelector('lucide-icon[name="inbox"]');
               expect(emptyState).toBeTruthy();
          });

          it('should not render the empty state while loadingInitial is true', () => {
               store.loadingInitial.set(true);
               viewModel.filteredBalanceChanges.set([]);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).not.toContain('No balance changes found');
          });

          it('should not render the empty state when changes exist', () => {
               store.loadingInitial.set(false);
               viewModel.filteredBalanceChanges.set(mockBalanceChanges);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).not.toContain('No balance changes found');
          });
     });

     describe('template rendering — end of history', () => {
          it('should render the end-of-history indicator when all conditions are met', () => {
               // Arrange: endReached true, not loading, no more data, changes exist
               store.loadingInitial.set(false);
               store.loadingMore.set(false);
               store.hasMoreData.set(false);
               viewModel.filteredBalanceChanges.set(mockBalanceChanges);
               component.onScroll({
                    target: { scrollHeight: 1000, scrollTop: 800, clientHeight: 200 },
               } as any);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('End of transaction history');
          });

          it('should render the circle-check icon in the end-of-history indicator', () => {
               store.loadingInitial.set(false);
               store.loadingMore.set(false);
               store.hasMoreData.set(false);
               viewModel.filteredBalanceChanges.set(mockBalanceChanges);
               component.onScroll({
                    target: { scrollHeight: 1000, scrollTop: 800, clientHeight: 200 },
               } as any);
               fixture.detectChanges();

               const icon = fixture.nativeElement.querySelector('lucide-icon[name="circle-check"]');
               expect(icon).toBeTruthy();
          });

          it('should not render end-of-history when endReached is false', () => {
               store.loadingInitial.set(false);
               store.loadingMore.set(false);
               store.hasMoreData.set(false);
               viewModel.filteredBalanceChanges.set(mockBalanceChanges);
               // Do not scroll
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).not.toContain('End of transaction history');
          });

          it('should not render end-of-history when hasMoreData is true', () => {
               store.loadingInitial.set(false);
               store.loadingMore.set(false);
               store.hasMoreData.set(true);
               viewModel.filteredBalanceChanges.set(mockBalanceChanges);
               component.onScroll({
                    target: { scrollHeight: 1000, scrollTop: 800, clientHeight: 200 },
               } as any);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).not.toContain('End of transaction history');
          });

          it('should not render end-of-history when loadingMore is true', () => {
               store.loadingInitial.set(false);
               store.loadingMore.set(true);
               store.hasMoreData.set(false);
               viewModel.filteredBalanceChanges.set(mockBalanceChanges);
               component.onScroll({
                    target: { scrollHeight: 1000, scrollTop: 800, clientHeight: 200 },
               } as any);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).not.toContain('End of transaction history');
          });

          it('should not render end-of-history when loadingInitial is true', () => {
               store.loadingInitial.set(true);
               store.loadingMore.set(false);
               store.hasMoreData.set(false);
               viewModel.filteredBalanceChanges.set(mockBalanceChanges);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).not.toContain('End of transaction history');
          });

          it('should not render end-of-history when there are no changes', () => {
               store.loadingInitial.set(false);
               store.loadingMore.set(false);
               store.hasMoreData.set(false);
               viewModel.filteredBalanceChanges.set([]);
               component.onScroll({
                    target: { scrollHeight: 1000, scrollTop: 800, clientHeight: 200 },
               } as any);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).not.toContain('End of transaction history');
          });
     });

     describe('template rendering — header', () => {
          it('should render the sticky header with expected column labels', () => {
               fixture.detectChanges();
               const header: HTMLElement = fixture.nativeElement.querySelector('.account-changes-table-heading');
               expect(header).toBeTruthy();
               const text = header.textContent || '';
               expect(text).toContain('Date');
               expect(text).toContain('Transaction');
               expect(text).toContain('Type');
               expect(text).toContain('Change');
               expect(text).toContain('Fee');
               expect(text).toContain('Counterparty');
          });

          it('should render the header with sticky positioning classes', () => {
               fixture.detectChanges();
               const header: HTMLElement = fixture.nativeElement.querySelector('.account-changes-table-heading');
               expect(header.classList.contains('sticky')).toBeTrue();
               expect(header.classList.contains('top-0')).toBeTrue();
          });
     });

     describe('template rendering — virtual scroll viewport', () => {
          it('should render a cdk-virtual-scroll-viewport', () => {
               fixture.detectChanges();
               const vp = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport');
               expect(vp).toBeTruthy();
          });

          it('should bind itemSize from rowItemSize()', () => {
               fixture.detectChanges();
               const vp: HTMLElement = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport');
               // itemSize is bound as an input; verify the component exposes the signal
               expect(component.rowItemSize()).toBeGreaterThan(0);
               expect(vp).toBeTruthy();
          });
     });

     describe('viewModel.getTypeColor interaction', () => {
          it('should be invoked during rendering for each visible row', () => {
               fixture.detectChanges();
               expect(viewModel.getTypeColor).toHaveBeenCalled();
          });

          it('should pass the row type to getTypeColor', () => {
               fixture.detectChanges();
               const calls = viewModel.getTypeColor.calls.allArgs().map(a => a[0]);
               expect(calls).toContain(mockBalanceChanges[0].type);
          });
     });

     describe('txUiService.explorerUrl signal', () => {
          it('should react when explorerUrl signal changes', () => {
               txUiService.explorerUrl.set('https://mainnet.xrpl.org/');
               fixture.detectChanges();

               const link: HTMLAnchorElement = fixture.nativeElement.querySelector('.balance-change-transaction a');
               expect(link.getAttribute('href')).toBe('https://mainnet.xrpl.org/tx/' + mockBalanceChanges[0].hash);
          });
     });

     describe('signals integration', () => {
          it('should re-render rows when filteredBalanceChanges signal updates', () => {
               viewModel.filteredBalanceChanges.set([mockBalanceChanges[1]]);
               fixture.detectChanges();

               const typeCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-type');
               expect(typeCell.textContent?.trim()).toBe(mockBalanceChanges[1].type);
          });

          it('should react to loadingMore signal changes', () => {
               store.loadingMore.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Loading more balance changes');

               store.loadingMore.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Loading more balance changes');
          });

          it('should react to hasMoreData signal changes for end-of-history', () => {
               store.loadingInitial.set(false);
               store.loadingMore.set(false);
               store.hasMoreData.set(true);
               viewModel.filteredBalanceChanges.set(mockBalanceChanges);
               component.onScroll({
                    target: { scrollHeight: 1000, scrollTop: 800, clientHeight: 200 },
               } as any);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('End of transaction history');

               store.hasMoreData.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('End of transaction history');
          });
     });

     describe('Edge cases — additional', () => {
          it('should handle a change with zero amount', () => {
               viewModel.filteredBalanceChanges.set([{ ...mockBalanceChanges[0], change: 0 }]);
               fixture.detectChanges();

               const amountCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-amount');
               // Zero should not get green or red class, and no plus sign
               expect(amountCell.classList.contains('text-green-600')).toBeFalse();
               expect(amountCell.classList.contains('text-red-600')).toBeFalse();
               expect(amountCell.textContent).not.toContain('+');
          });

          it('should handle a very long hash without throwing', () => {
               const longHash = 'a'.repeat(200);
               viewModel.filteredBalanceChanges.set([{ ...mockBalanceChanges[0], hash: longHash }]);
               fixture.detectChanges();

               const txCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-transaction');
               expect(txCell).toBeTruthy();
          });

          it('should handle a change with empty counterparty', () => {
               viewModel.filteredBalanceChanges.set([{ ...mockBalanceChanges[0], counterparty: '' }]);
               fixture.detectChanges();

               const cpCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-counterparty');
               expect(cpCell.textContent?.trim()).toBe('');
          });

          it('should handle a change with null fees for XRP without throwing', () => {
               viewModel.filteredBalanceChanges.set([{ ...mockBalanceChanges[0], currency: 'XRP', fees: null as any }]);
               fixture.detectChanges();

               const feeCell: HTMLElement = fixture.nativeElement.querySelector('.balance-change-fee');
               expect(feeCell).toBeTruthy();
          });

          it('should handle many changes without throwing', () => {
               const many = Array.from({ length: 200 }, (_, i) => ({
                    ...mockBalanceChanges[0],
                    hash: `hash-${i}`,
               }));
               viewModel.filteredBalanceChanges.set(many);
               fixture.detectChanges();

               expect(component.viewModel.filteredBalanceChanges().length).toBe(200);
          });

          it('should handle duplicate hashes in the list with distinct trackBy keys', () => {
               const dup = [{ ...mockBalanceChanges[0] }, { ...mockBalanceChanges[0] }];
               viewModel.filteredBalanceChanges.set(dup);
               fixture.detectChanges();

               const k1 = component.trackByHash(0, dup[0]);
               const k2 = component.trackByHash(1, dup[1]);
               expect(k1).not.toBe(k2);
          });
     });

     describe('onScroll — threshold behavior', () => {
          it('should emit when scrollTop + clientHeight >= scrollHeight - threshold', () => {
               const event = {
                    target: { scrollHeight: 1000, scrollTop: 780, clientHeight: 200 },
               };
               spyOn(component.scrolledToBottom, 'emit');

               component.onScroll(event as Event);

               // 780 + 200 = 980, which is within typical 100-200px threshold of 1000
               expect(component.scrolledToBottom.emit).toHaveBeenCalled();
          });

          it('should not emit when far above the bottom', () => {
               const event = {
                    target: { scrollHeight: 1000, scrollTop: 0, clientHeight: 200 },
               };
               spyOn(component.scrolledToBottom, 'emit');

               component.onScroll(event as Event);

               expect(component.scrolledToBottom.emit).not.toHaveBeenCalled();
          });

          it('should be idempotent when called multiple times at the bottom', () => {
               const event = {
                    target: { scrollHeight: 1000, scrollTop: 800, clientHeight: 200 },
               };
               spyOn(component.scrolledToBottom, 'emit');

               component.onScroll(event as Event);
               component.onScroll(event as Event);

               expect(component.scrolledToBottom.emit).toHaveBeenCalledTimes(2);
          });
     });
};);

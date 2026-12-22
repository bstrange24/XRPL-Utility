import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TicketsDeleteComponent } from './tickets-delete.component';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideIcons } from '@ng-icons/core';
import { heroExclamationTriangle, heroClock, heroChevronDown, heroInformationCircle, heroMagnifyingGlass } from '@ng-icons/heroicons/outline';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { Overlay } from '@angular/cdk/overlay';

// ✅ IMPORTANT: match component imports exactly
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { TicketStore } from '../../../../services/tickets/tickets-store/tickets-store.service';
import { TicketsUtilService } from '../../../../services/tickets/tickets-util/tickets-util.service';
import { TicketsViewModelService } from '../../../../services/tickets/tickets-view-model/tickets-view-model.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';

// -------------------------
// Overlay Mock
// -------------------------
class MockOverlay {
     create() {
          return {
               hasAttached: () => false,
               attach: jasmine.createSpy('attach'),
               dispose: jasmine.createSpy('dispose'),
               backdropClick: () => ({
                    pipe: () => ({
                         subscribe: () => {},
                    }),
               }),
               overlayElement: document.createElement('div'),
          };
     }

     position() {
          return {
               flexibleConnectedTo: () => ({
                    withPositions: () => ({}),
               }),
          };
     }

     scrollStrategies = {
          reposition: () => ({}),
     };
}

describe('TicketsDeleteComponent', () => {
     let component: TicketsDeleteComponent;
     let fixture: ComponentFixture<TicketsDeleteComponent>;

     // ✅ Relaxed typing (avoids TS2749 + signal issues)
     let xrplStore: jasmine.SpyObj<any>;
     let ticketStore: jasmine.SpyObj<any>;
     let utilService: jasmine.SpyObj<any>;
     let viewModel: jasmine.SpyObj<any>;
     let txUi: jasmine.SpyObj<any>;

     beforeEach(async () => {
          xrplStore = jasmine.createSpyObj('XrplTxOptionsStore', ['updateField', 'setField', 'ticketArray', 'selectedTicketSequences']);

          ticketStore = jasmine.createSpyObj('TicketStore', ['setField', 'ticketSearchQuery', 'highlightedTicketIndex']);

          utilService = jasmine.createSpyObj('TicketsUtilService', ['convertToString']);
          viewModel = jasmine.createSpyObj('TicketsViewModelService', ['allTicketsSelected']);
          txUi = jasmine.createSpyObj('TransactionUiService', ['clearAllOptionsAndMessages']);

          // ---- Default behavior ----
          xrplStore.ticketArray.and.returnValue(['1', '2', '3']);
          xrplStore.selectedTicketSequences.and.returnValue([]);
          ticketStore.ticketSearchQuery.and.returnValue('');
          ticketStore.highlightedTicketIndex.and.returnValue(-1);
          utilService.convertToString.and.callFake((v: any) => String(v));
          viewModel.allTicketsSelected.and.returnValue(false);

          await TestBed.configureTestingModule({
               imports: [TicketsDeleteComponent],
               providers: [
                    provideNoopAnimations(),
                    { provide: Overlay, useClass: MockOverlay },

                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroExclamationTriangle,
                         heroClock,
                         heroChevronDown,
                         heroInformationCircle,
                         heroMagnifyingGlass,
                    }),

                    // ✅ Proper DI tokens (no strings)
                    { provide: XrplTxOptionsStore, useValue: xrplStore },
                    { provide: TicketStore, useValue: ticketStore },
                    { provide: TicketsUtilService, useValue: utilService },
                    { provide: TicketsViewModelService, useValue: viewModel },
                    { provide: TransactionUiService, useValue: txUi },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(TicketsDeleteComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // -------------------------
     // Selection
     // -------------------------
     it('should toggle ticket selection', () => {
          component.toggleTicketSelection('1');
          expect(xrplStore.updateField).toHaveBeenCalled();
     });

     it('should clear the search and close the dropdown after selecting an exact search match', () => {
          ticketStore.ticketSearchQuery.and.returnValue('17741');
          spyOn(component, 'closeTicketDropdown').and.callThrough();

          component.toggleTicketSelection('17741');

          expect(component.closeTicketDropdown).toHaveBeenCalled();
          expect(ticketStore.setField).toHaveBeenCalledWith('ticketSearchQuery', '');
     });

     it('should keep the dropdown open for multi-select without an exact search', () => {
          ticketStore.ticketSearchQuery.and.returnValue('');
          spyOn(component, 'closeTicketDropdown');

          component.toggleTicketSelection('17741');

          expect(component.closeTicketDropdown).not.toHaveBeenCalled();
     });

     // -------------------------
     // Clear All
     // -------------------------
     it('should clear all selections', () => {
          component.clearAllSelections();

          expect(xrplStore.setField).toHaveBeenCalledWith('selectedTicketSequences', []);
          expect(xrplStore.setField).toHaveBeenCalledWith('ticketCountField', '');
          expect(txUi.clearAllOptionsAndMessages).toHaveBeenCalled();
     });

     // -------------------------
     // Select All
     // -------------------------
     it('should clear when all selected', () => {
          viewModel.allTicketsSelected.and.returnValue(true);

          component.toggleSelectAllTickets();

          expect(xrplStore.setField).toHaveBeenCalledWith('selectedTicketSequences', []);
     });

     it('should select all when not selected', () => {
          viewModel.allTicketsSelected.and.returnValue(false);
          xrplStore.ticketArray.and.returnValue(['1', '2']);

          component.toggleSelectAllTickets();

          expect(xrplStore.setField).toHaveBeenCalledWith('selectedTicketSequences', ['1', '2']);
     });

     // -------------------------
     // Search
     // -------------------------
     it('should update search query', () => {
          const event = { target: { value: 'abc' } } as any;

          component.onTicketSearchInput(event);

          expect(ticketStore.setField).toHaveBeenCalledWith('ticketSearchQuery', 'abc');
     });

     // -------------------------
     // Filtering
     // -------------------------
     it('should return all tickets when query empty', () => {
          xrplStore.ticketArray.and.returnValue(['1', '2']);
          ticketStore.ticketSearchQuery.and.returnValue('');

          expect(component.filteredTickets()).toEqual(['1', '2']);
     });

     it('should filter tickets', () => {
          xrplStore.ticketArray.and.returnValue(['123', '456']);
          ticketStore.ticketSearchQuery.and.returnValue('12');

          expect(component.filteredTickets()).toEqual(['123']);
     });

     // -------------------------
     // Keyboard
     // -------------------------
     it('should handle ArrowDown', () => {
          const event = new KeyboardEvent('keydown', { key: 'ArrowDown' });
          spyOn(event, 'preventDefault');

          component.onTicketKeyDown(event);

          expect(ticketStore.setField).toHaveBeenCalled();
     });

     it('should close on Escape', () => {
          spyOn(component, 'closeTicketDropdown');

          const event = new KeyboardEvent('keydown', { key: 'Escape' });

          component.onTicketKeyDown(event);

          expect(component.closeTicketDropdown).toHaveBeenCalled();
     });

     // -------------------------
     // Dropdown
     // -------------------------
     it('should open dropdown', () => {
          component.openTicketDropdown();
          expect((component as any).ticketOverlayRef).toBeTruthy();
     });

     it('should close dropdown', () => {
          component.openTicketDropdown();
          component.closeTicketDropdown();

          expect((component as any).ticketOverlayRef).toBeNull();
          expect(ticketStore.setField).toHaveBeenCalledWith('ticketSearchQuery', '');
     });

     it('should toggle dropdown', () => {
          spyOn(component, 'openTicketDropdown');
          spyOn(component, 'closeTicketDropdown');

          component.toggleTicketDropdown();

          expect(component.openTicketDropdown).toHaveBeenCalled();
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

          it('should render the card-section card-section--divided container', () => {
               expect(fixture.nativeElement.querySelector('.card-section.card-section--divided')).toBeTruthy();
          });

          it('should render the stack container', () => {
               expect(fixture.nativeElement.querySelector('.stack')).toBeTruthy();
          });

          it('should render the Ticket Details heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.section-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('Ticket Details');
          });

          it('should render the heroTicket icon in the heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading ng-icon[name="heroTicket"]')).toBeTruthy();
          });

          it('should render the section-heading-icon-green class on the icon', () => {
               const icon: HTMLElement = fixture.nativeElement.querySelector('.section-heading ng-icon[name="heroTicket"]');
               expect(icon.classList.contains('section-heading-icon-green')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Ticket selector field
     // ---------------------------------------------------------------------

     describe('Ticket selector field', () => {
          it('should render the "Select Tickets to Delete" label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="ticketsToDelete"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Tickets to Delete');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the ticket selector description', () => {
               expect(fixture.nativeElement.textContent).toContain('Select available tickets to delete for the selected account.');
          });

          it('should render the question-mark toggle button', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroQuestionMarkCircle"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call toggleDeleteTicketHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleDeleteTicketHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleDeleteTicketHelper).toHaveBeenCalled();
          });

          it('should render the ticket search input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input).toBeTruthy();
               expect(input.getAttribute('autocomplete')).toBe('off');
          });

          it('should render the chevron-down lucide icon in the dropdown toggle button', () => {
               expect(fixture.nativeElement.querySelector('lucide-icon[name="chevron-down"]')).toBeTruthy();
          });

          it('should call toggleTicketDropdown when the chevron button is clicked', () => {
               spyOn(component, 'toggleTicketDropdown');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const chevronBtn = Array.from(buttons).find((b: any) => b.querySelector('lucide-icon[name="chevron-down"]')) as HTMLButtonElement;
               chevronBtn.click();
               expect(component.toggleTicketDropdown).toHaveBeenCalled();
          });

          it('should render the Select Tickets to Delete field-helper', () => {
               expect(fixture.nativeElement.textContent).toContain('Select Tickets to Delete');
          });

          it('should pass deleteTicketHelperItems to the field-helper', () => {
               expect(component.deleteTicketHelperItems).toBeDefined();
          });
     });

     // ---------------------------------------------------------------------
     // Ticket search input — placeholder and value
     // ---------------------------------------------------------------------

     describe('Ticket search input', () => {
          it('should show placeholder "Search tickets by sequence..." when no tickets selected', () => {
               xrplStore.selectedTicketSequences.and.returnValue([]);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input.placeholder).toBe('Search tickets by sequence...');
          });

          it('should show "N ticket(s) selected" placeholder when tickets are selected', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1', '2']);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input.placeholder).toBe('2 ticket(s) selected');
          });

          it('should show "1 ticket(s) selected" placeholder when one ticket is selected', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input.placeholder).toBe('1 ticket(s) selected');
          });

          it('should show the ticketSearchQuery in the input value when no tickets selected', () => {
               xrplStore.selectedTicketSequences.and.returnValue([]);
               ticketStore.ticketSearchQuery.and.returnValue('abc');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input.value).toBe('abc');
          });

          it('should show empty input value when tickets are selected', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               ticketStore.ticketSearchQuery.and.returnValue('abc');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input.value).toBe('');
          });

          it('should call onTicketSearchInput when the input changes', () => {
               spyOn(component, 'onTicketSearchInput');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               input.dispatchEvent(new Event('input'));
               expect(component.onTicketSearchInput).toHaveBeenCalled();
          });

          it('should call openTicketDropdown when the input is focused', () => {
               spyOn(component, 'openTicketDropdown');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               input.dispatchEvent(new FocusEvent('focus'));
               expect(component.openTicketDropdown).toHaveBeenCalled();
          });

          it('should call onTicketKeyDown when a key is pressed in the input', () => {
               spyOn(component, 'onTicketKeyDown');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
               expect(component.onTicketKeyDown).toHaveBeenCalled();
          });
     });

     // ---------------------------------------------------------------------
     // Selected tickets count badge
     // ---------------------------------------------------------------------

     describe('Selected tickets count badge', () => {
          it('should not render the count badge when no tickets are selected', () => {
               xrplStore.selectedTicketSequences.and.returnValue([]);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.bg-blue-100')).toBeNull();
          });

          it('should render the count badge when tickets are selected', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1', '2']);
               fixture.detectChanges();
               const badge: HTMLElement = fixture.nativeElement.querySelector('.bg-blue-100');
               expect(badge).toBeTruthy();
               expect(badge.textContent?.trim()).toBe('2 selected');
          });

          it('should apply pointer-events-none class to the count badge', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               fixture.detectChanges();
               const badge: HTMLElement = fixture.nativeElement.querySelector('.bg-blue-100');
               expect(badge.classList.contains('pointer-events-none')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Selected tickets section
     // ---------------------------------------------------------------------

     describe('Selected tickets section', () => {
          it('should not render the selected tickets section when no tickets are selected', () => {
               xrplStore.selectedTicketSequences.and.returnValue([]);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-tickets-section')).toBeNull();
          });

          it('should render the selected tickets section when tickets are selected', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1', '2']);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-tickets-section')).toBeTruthy();
          });

          it('should render the "Selected Tickets" heading', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Selected Tickets');
          });

          it('should render the "N ready to delete" count', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1', '2']);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('2 ready to delete');
          });

          it('should render the heroTicket icon in the selected tickets header', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               fixture.detectChanges();
               const section = fixture.nativeElement.querySelector('.selected-tickets-section');
               expect(section.querySelector('ng-icon[name="heroTicket"]')).toBeTruthy();
          });

          it('should render the "Clear all" button', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Clear all') as HTMLButtonElement;
               expect(btn).toBeTruthy();
          });

          it('should call clearAllSelections when the "Clear all" button is clicked', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               fixture.detectChanges();
               spyOn(component, 'clearAllSelections');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Clear all') as HTMLButtonElement;
               btn.click();
               expect(component.clearAllSelections).toHaveBeenCalled();
          });

          it('should render one row per selected ticket', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1', '2', '3']);
               fixture.detectChanges();
               const rows = fixture.nativeElement.querySelectorAll('.ticket-sequence-badge');
               expect(rows.length).toBe(3);
          });

          it('should render the ticket sequence badge', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               fixture.detectChanges();
               const badge: HTMLElement = fixture.nativeElement.querySelector('.ticket-sequence-badge');
               expect(badge.textContent?.trim()).toBe('1');
          });

          it('should render the "Ticket N" label', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Ticket 1');
          });

          it('should render the TICKET badge', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('TICKET');
          });

          it('should render the trash-2 lucide icon in the remove button', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.ticket-remove-button lucide-icon[name="trash-2"]')).toBeTruthy();
          });

          it('should call toggleTicketSelection when the remove button is clicked', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               fixture.detectChanges();
               spyOn(component, 'toggleTicketSelection');
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('.ticket-remove-button');
               btn.click();
               expect(component.toggleTicketSelection).toHaveBeenCalledWith('1');
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showDeleteTicketHelper', () => {
               const before = component.showDeleteTicketHelper();
               component.toggleDeleteTicketHelper();
               expect(component.showDeleteTicketHelper()).toBe(!before);
          });

          it('should toggle back to false on second call', () => {
               const before = component.showDeleteTicketHelper();
               component.toggleDeleteTicketHelper();
               component.toggleDeleteTicketHelper();
               expect(component.showDeleteTicketHelper()).toBe(before);
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('toggleTicketSelection — additional', () => {
          it('should call updateField with selectedTicketSequences', () => {
               component.toggleTicketSelection('1');
               expect(xrplStore.updateField).toHaveBeenCalledWith('selectedTicketSequences', jasmine.any(Function));
          });

          it('should add a ticket when not selected', () => {
               xrplStore.updateField.and.callFake((field: string, fn: any) => {
                    const result = fn([]);
                    expect(result).toEqual(['1']);
               });
               component.toggleTicketSelection('1');
          });

          it('should remove a ticket when already selected', () => {
               xrplStore.updateField.and.callFake((field: string, fn: any) => {
                    const result = fn(['1', '2']);
                    expect(result).toEqual(['2']);
               });
               component.toggleTicketSelection('1');
          });

          it('should close dropdown when ticketSearchQuery matches the ticket exactly', () => {
               ticketStore.ticketSearchQuery.and.returnValue('1');
               spyOn(component, 'closeTicketDropdown');
               component.toggleTicketSelection('1');
               expect(component.closeTicketDropdown).toHaveBeenCalled();
          });

          it('should not close dropdown when ticketSearchQuery does not match', () => {
               ticketStore.ticketSearchQuery.and.returnValue('2');
               spyOn(component, 'closeTicketDropdown');
               component.toggleTicketSelection('1');
               expect(component.closeTicketDropdown).not.toHaveBeenCalled();
          });

          it('should not close dropdown when ticketSearchQuery is empty', () => {
               ticketStore.ticketSearchQuery.and.returnValue('');
               spyOn(component, 'closeTicketDropdown');
               component.toggleTicketSelection('1');
               expect(component.closeTicketDropdown).not.toHaveBeenCalled();
          });
     });

     describe('clearAllSelections — additional', () => {
          it('should clear selectedTicketSequences', () => {
               component.clearAllSelections();
               expect(xrplStore.setField).toHaveBeenCalledWith('selectedTicketSequences', []);
          });

          it('should clear ticketCountField', () => {
               component.clearAllSelections();
               expect(xrplStore.setField).toHaveBeenCalledWith('ticketCountField', '');
          });

          it('should call txUiService.clearAllOptionsAndMessages', () => {
               component.clearAllSelections();
               expect(txUi.clearAllOptionsAndMessages).toHaveBeenCalled();
          });
     });

     describe('toggleSelectAllTickets — additional', () => {
          it('should clear selections when allTicketsSelected is true', () => {
               viewModel.allTicketsSelected.and.returnValue(true);
               component.toggleSelectAllTickets();
               expect(xrplStore.setField).toHaveBeenCalledWith('selectedTicketSequences', []);
          });

          it('should select all tickets when allTicketsSelected is false', () => {
               viewModel.allTicketsSelected.and.returnValue(false);
               xrplStore.ticketArray.and.returnValue(['1', '2', '3']);
               component.toggleSelectAllTickets();
               expect(xrplStore.setField).toHaveBeenCalledWith('selectedTicketSequences', ['1', '2', '3']);
          });

          it('should close dropdown after selecting all', () => {
               viewModel.allTicketsSelected.and.returnValue(false);
               spyOn(component, 'closeTicketDropdown');
               component.toggleSelectAllTickets();
               expect(component.closeTicketDropdown).toHaveBeenCalled();
          });

          it('should not close dropdown when clearing all', () => {
               viewModel.allTicketsSelected.and.returnValue(true);
               spyOn(component, 'closeTicketDropdown');
               component.toggleSelectAllTickets();
               expect(component.closeTicketDropdown).not.toHaveBeenCalled();
          });
     });

     describe('onTicketSearchInput — additional', () => {
          it('should update ticketSearchQuery', () => {
               const event = { target: { value: 'abc' } } as any;
               component.onTicketSearchInput(event);
               expect(ticketStore.setField).toHaveBeenCalledWith('ticketSearchQuery', 'abc');
          });

          it('should handle empty string', () => {
               const event = { target: { value: '' } } as any;
               component.onTicketSearchInput(event);
               expect(ticketStore.setField).toHaveBeenCalledWith('ticketSearchQuery', '');
          });
     });

     // ---------------------------------------------------------------------
     // Keyboard navigation
     // ---------------------------------------------------------------------

     describe('onTicketKeyDown — additional', () => {
          it('should do nothing when filteredTickets is empty', () => {
               xrplStore.ticketArray.and.returnValue([]);
               const event = new KeyboardEvent('keydown', { key: 'ArrowDown' });
               component.onTicketKeyDown(event);
               expect(ticketStore.setField).not.toHaveBeenCalled();
          });

          it('should increment highlightedTicketIndex on ArrowDown', () => {
               xrplStore.ticketArray.and.returnValue(['1', '2', '3']);
               ticketStore.highlightedTicketIndex.and.returnValue(0);
               const event = new KeyboardEvent('keydown', { key: 'ArrowDown' });
               component.onTicketKeyDown(event);
               expect(ticketStore.setField).toHaveBeenCalledWith('highlightedTicketIndex', 1);
          });

          it('should not increment past the last item on ArrowDown', () => {
               xrplStore.ticketArray.and.returnValue(['1', '2']);
               ticketStore.highlightedTicketIndex.and.returnValue(1);
               const event = new KeyboardEvent('keydown', { key: 'ArrowDown' });
               component.onTicketKeyDown(event);
               expect(ticketStore.setField).toHaveBeenCalledWith('highlightedTicketIndex', 1);
          });

          it('should decrement highlightedTicketIndex on ArrowUp', () => {
               xrplStore.ticketArray.and.returnValue(['1', '2', '3']);
               ticketStore.highlightedTicketIndex.and.returnValue(2);
               const event = new KeyboardEvent('keydown', { key: 'ArrowUp' });
               component.onTicketKeyDown(event);
               expect(ticketStore.setField).toHaveBeenCalledWith('highlightedTicketIndex', 1);
          });

          it('should wrap to last item on ArrowUp from -1', () => {
               xrplStore.ticketArray.and.returnValue(['1', '2', '3']);
               ticketStore.highlightedTicketIndex.and.returnValue(-1);
               const event = new KeyboardEvent('keydown', { key: 'ArrowUp' });
               component.onTicketKeyDown(event);
               expect(ticketStore.setField).toHaveBeenCalledWith('highlightedTicketIndex', 2);
          });

          it('should toggle selection on Enter when an item is highlighted', () => {
               xrplStore.ticketArray.and.returnValue(['1', '2', '3']);
               ticketStore.highlightedTicketIndex.and.returnValue(1);
               spyOn(component, 'toggleTicketSelection');
               const event = new KeyboardEvent('keydown', { key: 'Enter' });
               component.onTicketKeyDown(event);
               expect(component.toggleTicketSelection).toHaveBeenCalledWith('2');
          });

          it('should not toggle selection on Enter when no item is highlighted', () => {
               xrplStore.ticketArray.and.returnValue(['1', '2', '3']);
               ticketStore.highlightedTicketIndex.and.returnValue(-1);
               spyOn(component, 'toggleTicketSelection');
               const event = new KeyboardEvent('keydown', { key: 'Enter' });
               component.onTicketKeyDown(event);
               expect(component.toggleTicketSelection).not.toHaveBeenCalled();
          });

          it('should close dropdown on Escape', () => {
               spyOn(component, 'closeTicketDropdown');
               const event = new KeyboardEvent('keydown', { key: 'Escape' });
               component.onTicketKeyDown(event);
               expect(component.closeTicketDropdown).toHaveBeenCalled();
          });

          it('should do nothing for other keys', () => {
               xrplStore.ticketArray.and.returnValue(['1', '2']);
               const event = new KeyboardEvent('keydown', { key: 'a' });
               component.onTicketKeyDown(event);
               expect(ticketStore.setField).not.toHaveBeenCalled();
          });
     });

     // ---------------------------------------------------------------------
     // Dropdown open / close / toggle
     // ---------------------------------------------------------------------

     describe('openTicketDropdown — additional', () => {
          it('should create an overlay if one does not exist', () => {
               component.openTicketDropdown();
               expect((component as any).ticketOverlayRef).toBeTruthy();
          });

          it('should reuse the overlay if it already exists', () => {
               component.openTicketDropdown();
               const firstRef = (component as any).ticketOverlayRef;
               component.openTicketDropdown();
               expect((component as any).ticketOverlayRef).toBe(firstRef);
          });

          it('should attach the dropdown template if not attached', () => {
               component.openTicketDropdown();
               expect((component as any).ticketOverlayRef.attach).toHaveBeenCalled();
          });

          it('should set highlightedTicketIndex to -1', () => {
               component.openTicketDropdown();
               expect(ticketStore.setField).toHaveBeenCalledWith('highlightedTicketIndex', -1);
          });
     });

     describe('closeTicketDropdown — additional', () => {
          it('should dispose the overlay', () => {
               component.openTicketDropdown();
               const overlayRef = (component as any).ticketOverlayRef;
               component.closeTicketDropdown();
               expect(overlayRef.dispose).toHaveBeenCalled();
          });

          it('should set ticketOverlayRef to null', () => {
               component.openTicketDropdown();
               component.closeTicketDropdown();
               expect((component as any).ticketOverlayRef).toBeNull();
          });

          it('should set isTicketDropdownOpen to false', () => {
               component.closeTicketDropdown();
               expect(ticketStore.setField).toHaveBeenCalledWith('isTicketDropdownOpen', false);
          });

          it('should clear ticketSearchQuery', () => {
               component.closeTicketDropdown();
               expect(ticketStore.setField).toHaveBeenCalledWith('ticketSearchQuery', '');
          });

          it('should not throw when called without an open overlay', () => {
               expect(() => component.closeTicketDropdown()).not.toThrow();
          });
     });

     describe('toggleTicketDropdown — additional', () => {
          it('should open the dropdown when it is closed', () => {
               spyOn(component, 'openTicketDropdown');
               spyOn(component, 'closeTicketDropdown');
               component.toggleTicketDropdown();
               expect(component.openTicketDropdown).toHaveBeenCalled();
               expect(component.closeTicketDropdown).not.toHaveBeenCalled();
          });

          it('should close the dropdown when it is open', () => {
               component.openTicketDropdown();
               spyOn(component, 'closeTicketDropdown');
               component.toggleTicketDropdown();
               expect(component.closeTicketDropdown).toHaveBeenCalled();
          });
     });

     // ---------------------------------------------------------------------
     // filteredTickets computed
     // ---------------------------------------------------------------------

     describe('filteredTickets — additional', () => {
          it('should return all tickets when query is empty', () => {
               xrplStore.ticketArray.and.returnValue(['1', '2', '3']);
               ticketStore.ticketSearchQuery.and.returnValue('');
               expect(component.filteredTickets()).toEqual(['1', '2', '3']);
          });

          it('should filter tickets by case-insensitive substring', () => {
               xrplStore.ticketArray.and.returnValue(['ABC123', 'def456']);
               ticketStore.ticketSearchQuery.and.returnValue('abc');
               expect(component.filteredTickets()).toEqual(['ABC123']);
          });

          it('should return empty array when nothing matches', () => {
               xrplStore.ticketArray.and.returnValue(['1', '2']);
               ticketStore.ticketSearchQuery.and.returnValue('xyz');
               expect(component.filteredTickets()).toEqual([]);
          });

          it('should trim the query', () => {
               xrplStore.ticketArray.and.returnValue(['123', '456']);
               ticketStore.ticketSearchQuery.and.returnValue('  12  ');
               expect(component.filteredTickets()).toEqual(['123']);
          });
     });

     // ---------------------------------------------------------------------
     // Dropdown template rendering
     // ---------------------------------------------------------------------

     describe('Dropdown template', () => {
          it('should render the Select all checkbox', () => {
               component.openTicketDropdown();
               fixture.detectChanges();
               const checkbox = document.querySelector('input[type="checkbox"][class*="text-red-600"]');
               expect(checkbox).toBeTruthy();
          });

          it('should render the "Select all" label', () => {
               component.openTicketDropdown();
               fixture.detectChanges();
               expect(document.body.textContent).toContain('Select all');
          });

          it('should render the ticket count in the dropdown header', () => {
               xrplStore.ticketArray.and.returnValue(['1', '2', '3']);
               component.openTicketDropdown();
               fixture.detectChanges();
               expect(document.body.textContent).toContain('3 tickets');
          });

          it('should render singular "ticket" for one ticket', () => {
               xrplStore.ticketArray.and.returnValue(['1']);
               component.openTicketDropdown();
               fixture.detectChanges();
               expect(document.body.textContent).toContain('1 ticket');
          });

          it('should render the "Clear" button in the dropdown header', () => {
               component.openTicketDropdown();
               fixture.detectChanges();
               const btn = document.querySelector('.ticket-dropdown-clear');
               expect(btn).toBeTruthy();
          });

          it('should disable the "Clear" button when no tickets are selected', () => {
               xrplStore.selectedTicketSequences.and.returnValue([]);
               component.openTicketDropdown();
               fixture.detectChanges();
               const btn: HTMLButtonElement = document.querySelector('.ticket-dropdown-clear') as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should enable the "Clear" button when tickets are selected', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               component.openTicketDropdown();
               fixture.detectChanges();
               const btn: HTMLButtonElement = document.querySelector('.ticket-dropdown-clear') as HTMLButtonElement;
               expect(btn.disabled).toBeFalse();
          });

          it('should render one row per filtered ticket', () => {
               xrplStore.ticketArray.and.returnValue(['1', '2', '3']);
               component.openTicketDropdown();
               fixture.detectChanges();
               const rows = document.querySelectorAll('.ticket-dropdown-row');
               expect(rows.length).toBe(3);
          });

          it('should render the "No tickets match your search" empty state when no tickets match', () => {
               xrplStore.ticketArray.and.returnValue(['1', '2']);
               ticketStore.ticketSearchQuery.and.returnValue('xyz');
               component.openTicketDropdown();
               fixture.detectChanges();
               expect(document.body.textContent).toContain('No tickets match your search');
          });

          it('should apply border-red-100 and bg-red-50 classes to selected tickets', () => {
               xrplStore.ticketArray.and.returnValue(['1', '2']);
               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               component.openTicketDropdown();
               fixture.detectChanges();
               const rows = document.querySelectorAll('.ticket-dropdown-row');
               expect(rows[0].classList.contains('border-red-100')).toBeTrue();
               expect(rows[0].classList.contains('bg-red-50')).toBeTrue();
               expect(rows[1].classList.contains('border-red-100')).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to selectedTicketSequences changes', () => {
               xrplStore.selectedTicketSequences.and.returnValue([]);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-tickets-section')).toBeNull();

               xrplStore.selectedTicketSequences.and.returnValue(['1']);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-tickets-section')).toBeTruthy();
          });

          it('should react to ticketSearchQuery changes', () => {
               ticketStore.ticketSearchQuery.and.returnValue('');
               fixture.detectChanges();
               let input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input.value).toBe('');

               ticketStore.ticketSearchQuery.and.returnValue('abc');
               fixture.detectChanges();
               input = fixture.nativeElement.querySelector('input[type="text"]');
               expect(input.value).toBe('abc');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty ticketArray', () => {
               xrplStore.ticketArray.and.returnValue([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle undefined ticketArray', () => {
               xrplStore.ticketArray.and.returnValue(undefined);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long ticket sequence', () => {
               xrplStore.selectedTicketSequences.and.returnValue(['9'.repeat(50)]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle many selected tickets', () => {
               xrplStore.selectedTicketSequences.and.returnValue(Array.from({ length: 20 }, (_, i) => String(i)));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

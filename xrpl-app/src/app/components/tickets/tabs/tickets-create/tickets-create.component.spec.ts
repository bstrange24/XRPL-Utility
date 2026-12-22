import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { NO_ERRORS_SCHEMA } from '@angular/core';

import { TicketsCreateComponent } from './tickets-create.component';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';

import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('TicketsCreateComponent', () => {
     let component: TicketsCreateComponent;
     let fixture: ComponentFixture<TicketsCreateComponent>;

     let ticketCountField: ReturnType<typeof signal<string>>;
     let xrplTxOptionsStoreMock: jasmine.SpyObj<any>;
     let amountValidatorServiceMock: jasmine.SpyObj<AmountValidatorService>;
     let utilsServiceMock: jasmine.SpyObj<UtilsService>;

     beforeEach(async () => {
          ticketCountField = signal('');

          xrplTxOptionsStoreMock = jasmine.createSpyObj<any>('XrplTxOptionsStore', ['setField']);

          Object.defineProperty(xrplTxOptionsStoreMock, 'ticketCountField', {
               value: ticketCountField,
               writable: true,
          });

          xrplTxOptionsStoreMock.setField.and.callFake((field: string, value: any) => {
               if (field === 'ticketCountField') {
                    ticketCountField.set(value);
               }
          });

          amountValidatorServiceMock = jasmine.createSpyObj<AmountValidatorService>('AmountValidatorService', ['isTicketCreateAmountValid', 'isTicketCreateAmountInvalid', 'onAmountInput', 'onAmountBlur']);

          amountValidatorServiceMock.isTicketCreateAmountValid.and.returnValue(false);
          amountValidatorServiceMock.isTicketCreateAmountInvalid.and.returnValue(false);

          utilsServiceMock = jasmine.createSpyObj<UtilsService>('UtilsService', ['preventNegative']);

          await TestBed.configureTestingModule({
               imports: [TicketsCreateComponent],
               providers: [
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStoreMock },
                    { provide: AmountValidatorService, useValue: amountValidatorServiceMock },
                    { provide: UtilsService, useValue: utilsServiceMock },
                    {
                         provide: LUCIDE_ICONS,
                         useValue: new LucideIconProvider(icons),
                         multi: true,
                    },
               ],
               schemas: [NO_ERRORS_SCHEMA],
          })
               .overrideComponent(TicketsCreateComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(TicketsCreateComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     // -------------------------------------------------------
     // Creation and dependencies
     // -------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should inject the required services', () => {
          expect(component.xrplTxOptionsStore).toBe(xrplTxOptionsStoreMock);
          expect(component.amountValidatorService).toBe(amountValidatorServiceMock);
          expect(component.utilsService).toBe(utilsServiceMock);
     });

     it('should initialize with an empty ticket count', () => {
          expect(component.xrplTxOptionsStore.ticketCountField()).toBe('');
          expect(component.canCreateTicket()).toBeFalse();
          expect(component.hasValidationErrors()).toBeFalse();
          expect(component.validationErrorMessages()).toEqual([]);
     });

     // -------------------------------------------------------
     // Ticket count validation
     // -------------------------------------------------------

     it('should allow a valid positive whole-number ticket count', () => {
          ticketCountField.set('5');

          expect(component.canCreateTicket()).toBeTrue();
          expect(component.validationErrorMessages()).toEqual([]);
          expect(component.hasValidationErrors()).toBeFalse();
     });

     it('should allow the minimum ticket count of 1', () => {
          ticketCountField.set('1');

          expect(component.canCreateTicket()).toBeTrue();
          expect(component.validationErrorMessages()).toEqual([]);
     });

     it('should allow the maximum ticket count of 250', () => {
          ticketCountField.set('250');

          expect(component.canCreateTicket()).toBeTrue();
          expect(component.validationErrorMessages()).toEqual([]);
     });

     it('should reject an empty ticket count', () => {
          ticketCountField.set('');

          expect(component.canCreateTicket()).toBeFalse();
          expect(component.validationErrorMessages()).toEqual([]);
          expect(component.hasValidationErrors()).toBeFalse();
     });

     it('should reject a whitespace-only ticket count', () => {
          ticketCountField.set('   ');

          expect(component.canCreateTicket()).toBeFalse();
          expect(component.validationErrorMessages()).toEqual([]);
     });

     it('should trim whitespace before validating the ticket count', () => {
          ticketCountField.set(' 5 ');

          expect(component.canCreateTicket()).toBeTrue();
          expect(component.validationErrorMessages()).toEqual([]);
     });

     it('should reject decimal ticket counts', () => {
          ticketCountField.set('5.5');

          expect(component.canCreateTicket()).toBeFalse();
          expect(component.validationErrorMessages()).toEqual(['Ticket count must be a valid whole number.']);
          expect(component.hasValidationErrors()).toBeTrue();
     });

     it('should reject non-numeric ticket counts', () => {
          ticketCountField.set('abc');

          expect(component.canCreateTicket()).toBeFalse();
          expect(component.validationErrorMessages()).toEqual(['Ticket count must be a valid whole number.']);
     });

     it('should reject ticket counts containing non-numeric characters', () => {
          ticketCountField.set('10abc');

          expect(component.canCreateTicket()).toBeFalse();
          expect(component.validationErrorMessages()).toEqual(['Ticket count must be a valid whole number.']);
     });

     it('should reject zero tickets', () => {
          ticketCountField.set('0');

          expect(component.canCreateTicket()).toBeFalse();
          expect(component.validationErrorMessages()).toEqual(['Ticket count must be greater than 0.']);
     });

     it('should reject negative ticket counts', () => {
          ticketCountField.set('-5');

          expect(component.canCreateTicket()).toBeFalse();
          expect(component.validationErrorMessages()).toEqual(['Ticket count must be greater than 0.']);
     });

     it('should reject ticket counts greater than 250', () => {
          ticketCountField.set('251');

          expect(component.canCreateTicket()).toBeFalse();
          expect(component.validationErrorMessages()).toEqual(['Maximum 250 tickets can be created at once.']);
          expect(component.hasValidationErrors()).toBeTrue();
     });

     it('should reject a very large ticket count', () => {
          ticketCountField.set('1000');

          expect(component.canCreateTicket()).toBeFalse();
          expect(component.validationErrorMessages()).toEqual(['Maximum 250 tickets can be created at once.']);
     });

     it('should validate updated ticket counts reactively', () => {
          ticketCountField.set('5');
          expect(component.canCreateTicket()).toBeTrue();

          ticketCountField.set('300');
          expect(component.canCreateTicket()).toBeFalse();

          ticketCountField.set('10');
          expect(component.canCreateTicket()).toBeTrue();
     });

     // -------------------------------------------------------
     // Validation state
     // -------------------------------------------------------

     it('should report whether validation errors exist', () => {
          ticketCountField.set('5');
          expect(component.hasValidationErrors()).toBeFalse();

          ticketCountField.set('0');
          expect(component.hasValidationErrors()).toBeTrue();

          ticketCountField.set('250');
          expect(component.hasValidationErrors()).toBeFalse();
     });

     it('should return no validation errors when the ticket count is empty', () => {
          ticketCountField.set('');

          expect(component.validationErrorMessages()).toEqual([]);
     });

     // -------------------------------------------------------
     // Options validation
     // -------------------------------------------------------

     it('should accept options validation updates without throwing', () => {
          expect(() => {
               component.onOptionsValidationChange({
                    hasError: true,
                    message: 'Invalid transaction options',
                    errors: ['Invalid memo'],
               });
          }).not.toThrow();
     });

     it('should not add options errors to ticket count validation messages', () => {
          ticketCountField.set('5');

          component.onOptionsValidationChange({
               hasError: true,
               message: 'Invalid transaction options',
               errors: ['Invalid memo'],
          });

          expect(component.validationErrorMessages()).toEqual([]);
          expect(component.canCreateTicket()).toBeTrue();
     });

     // -------------------------------------------------------
     // Helper visibility
     // -------------------------------------------------------

     it('should initialize the ticket count helper as hidden', () => {
          expect(component.showTicketCountHelper()).toBeFalse();
     });

     it('should show the ticket count helper when toggled', () => {
          component.toggleTicketCountHelper();

          expect(component.showTicketCountHelper()).toBeTrue();
     });

     it('should hide the ticket count helper when toggled twice', () => {
          component.toggleTicketCountHelper();
          component.toggleTicketCountHelper();

          expect(component.showTicketCountHelper()).toBeFalse();
     });

     // -------------------------------------------------------
     // Keyboard input
     // -------------------------------------------------------

     it('should allow digit key presses', () => {
          for (const key of ['0', '1', '5', '9']) {
               const event = new KeyboardEvent('keypress', {
                    key,
                    cancelable: true,
               });

               component.onTicketCountKeyPress(event);

               expect(event.defaultPrevented).toBeFalse();
          }
     });

     it('should prevent non-digit key presses', () => {
          for (const key of ['.', '-', '+', 'a', ' ', 'Enter']) {
               const event = new KeyboardEvent('keypress', {
                    key,
                    cancelable: true,
               });

               component.onTicketCountKeyPress(event);

               expect(event.defaultPrevented).toBeTrue();
          }
     });

     it('should prevent multi-character key values', () => {
          const event = new KeyboardEvent('keypress', {
               key: 'ArrowLeft',
               cancelable: true,
          });

          component.onTicketCountKeyPress(event);

          expect(event.defaultPrevented).toBeTrue();
     });

     // -------------------------------------------------------
     // Output emissions
     // -------------------------------------------------------

     it('should emit canCreateTicketChange when the ticket count changes', () => {
          const emitSpy = spyOn(component.canCreateTicketChange, 'emit');

          ticketCountField.set('5');
          fixture.detectChanges();

          expect(emitSpy).toHaveBeenCalledWith(true);

          ticketCountField.set('0');
          fixture.detectChanges();

          expect(emitSpy).toHaveBeenCalledWith(false);
     });

     it('should emit validationChange when the ticket count changes', () => {
          const emitSpy = spyOn(component.validationChange, 'emit');

          ticketCountField.set('5');
          fixture.detectChanges();

          expect(emitSpy).toHaveBeenCalledWith([]);

          ticketCountField.set('0');
          fixture.detectChanges();

          expect(emitSpy).toHaveBeenCalledWith(['Ticket count must be greater than 0.']);
     });

     it('should emit the current validation state when options validation changes', () => {
          const canCreateSpy = spyOn(component.canCreateTicketChange, 'emit');
          const validationSpy = spyOn(component.validationChange, 'emit');

          ticketCountField.set('10');
          component.onOptionsValidationChange({
               hasError: true,
               message: 'Options error',
               errors: ['Invalid option'],
          });

          fixture.detectChanges();

          expect(canCreateSpy).toHaveBeenCalledWith(true);
          expect(validationSpy).toHaveBeenCalledWith([]);
     });

     // -------------------------------------------------------
     // Helper configuration
     // -------------------------------------------------------

     it('should expose the ticket count helper items', () => {
          expect(component.ticketCountHelperItems).toBeDefined();
          expect(Array.isArray(component.ticketCountHelperItems)).toBeTrue();
     });
});

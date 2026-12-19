import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TicketsCreateComponent } from './tickets-create.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('TicketsCreateComponent', () => {
  let component: TicketsCreateComponent;
  let fixture: ComponentFixture<TicketsCreateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TicketsCreateComponent],
      providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TicketsCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should prevent non-digit Ticket count key presses', () => {
    const event = new KeyboardEvent('keypress', { key: '.', cancelable: true });
    component.onTicketCountKeyPress(event);
    expect(event.defaultPrevented).toBeTrue();
  });

  it('should allow digit Ticket count key presses', () => {
    const event = new KeyboardEvent('keypress', { key: '7', cancelable: true });
    component.onTicketCountKeyPress(event);
    expect(event.defaultPrevented).toBeFalse();
  });

  it('should only consider whole-number Ticket counts valid', () => {
    component.xrplTxOptionsStore.setField('ticketCountField', '5');
    expect(component.canCreateTicket()).toBeTrue();

    component.xrplTxOptionsStore.setField('ticketCountField', '5.5');
    expect(component.canCreateTicket()).toBeFalse();
  });
});

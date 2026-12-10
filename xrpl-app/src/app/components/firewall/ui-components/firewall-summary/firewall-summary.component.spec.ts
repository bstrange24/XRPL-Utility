import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FirewallSummaryComponent } from './firewall-summary.component';

describe('FirewallSummaryComponent', () => {
  let component: FirewallSummaryComponent;
  let fixture: ComponentFixture<FirewallSummaryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FirewallSummaryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FirewallSummaryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

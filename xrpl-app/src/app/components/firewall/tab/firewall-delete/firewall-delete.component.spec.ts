import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FirewallDeleteComponent } from './firewall-delete.component';

describe('FirewallDeleteComponent', () => {
  let component: FirewallDeleteComponent;
  let fixture: ComponentFixture<FirewallDeleteComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FirewallDeleteComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FirewallDeleteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

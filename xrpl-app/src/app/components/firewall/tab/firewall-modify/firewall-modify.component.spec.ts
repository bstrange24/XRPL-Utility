import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FirewallModifyComponent } from './firewall-modify.component';

describe('FirewallModifyComponent', () => {
  let component: FirewallModifyComponent;
  let fixture: ComponentFixture<FirewallModifyComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FirewallModifyComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FirewallModifyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

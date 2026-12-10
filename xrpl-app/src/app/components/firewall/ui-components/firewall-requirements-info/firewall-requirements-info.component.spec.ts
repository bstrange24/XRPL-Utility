import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FirewallRequirementsInfoComponent } from './firewall-requirements-info.component';

describe('FirewallRequirementsInfoComponent', () => {
  let component: FirewallRequirementsInfoComponent;
  let fixture: ComponentFixture<FirewallRequirementsInfoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FirewallRequirementsInfoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FirewallRequirementsInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

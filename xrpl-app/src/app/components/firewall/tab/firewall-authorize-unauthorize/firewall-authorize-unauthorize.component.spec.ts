import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FirewallAuthorizeUnauthorizeComponent } from './firewall-authorize-unauthorize.component';

describe('FirewallAuthorizeUnauthorizeComponent', () => {
  let component: FirewallAuthorizeUnauthorizeComponent;
  let fixture: ComponentFixture<FirewallAuthorizeUnauthorizeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FirewallAuthorizeUnauthorizeComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FirewallAuthorizeUnauthorizeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LendingBrokerCoverClawbackComponent } from './lending-broker-cover-clawback.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LendingBrokerCoverClawbackComponent', () => {
  let component: LendingBrokerCoverClawbackComponent;
  let fixture: ComponentFixture<LendingBrokerCoverClawbackComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LendingBrokerCoverClawbackComponent],
      providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LendingBrokerCoverClawbackComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

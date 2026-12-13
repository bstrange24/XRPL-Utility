import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LendingBrokerModifyComponent } from './lending-broker-modify.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LendingBrokerModifyComponent', () => {
  let component: LendingBrokerModifyComponent;
  let fixture: ComponentFixture<LendingBrokerModifyComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LendingBrokerModifyComponent],
      providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LendingBrokerModifyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

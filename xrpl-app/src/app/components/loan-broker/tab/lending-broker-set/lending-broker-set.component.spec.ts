import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LendingBrokerSetComponent } from './lending-broker-set.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LendingBrokerSetComponent', () => {
  let component: LendingBrokerSetComponent;
  let fixture: ComponentFixture<LendingBrokerSetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LendingBrokerSetComponent],
      providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LendingBrokerSetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

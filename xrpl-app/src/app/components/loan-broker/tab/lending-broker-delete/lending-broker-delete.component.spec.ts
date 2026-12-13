import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LendingBrokerDeleteComponent } from './lending-broker-delete.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LendingBrokerDeleteComponent', () => {
  let component: LendingBrokerDeleteComponent;
  let fixture: ComponentFixture<LendingBrokerDeleteComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LendingBrokerDeleteComponent],
      providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LendingBrokerDeleteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

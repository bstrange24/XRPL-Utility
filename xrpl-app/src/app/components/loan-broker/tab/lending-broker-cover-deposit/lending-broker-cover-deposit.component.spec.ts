import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LendingBrokerCoverDepositComponent } from './lending-broker-cover-deposit.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LendingBrokerCoverDepositComponent', () => {
  let component: LendingBrokerCoverDepositComponent;
  let fixture: ComponentFixture<LendingBrokerCoverDepositComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LendingBrokerCoverDepositComponent],
      providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LendingBrokerCoverDepositComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should compare cover balance with the calculated amount rather than the percentage', () => {
    spyOn(component, 'getSelectedBroker').and.returnValue({
      VaultID: 'vault-1',
      DebtTotal: '100000000',
      CoverRateMinimum: 10,
      CoverAvailable: '0',
    } as any);
    spyOn(component, 'isSelectedBrokerXrp').and.returnValue(true);

    expect(component.selectedBrokerCoverMinimum()).toBe('0.01%');
    expect(component.selectedBrokerMinimumCoverRequired()).toBe('0.01');
    expect(component.isBelowMinimumCover()).toBeTrue();
  });

  it('should not show minimum-cover warning when the required amount is zero', () => {
    spyOn(component, 'getSelectedBroker').and.returnValue({
      VaultID: 'vault-1',
      DebtTotal: '0',
      CoverRateMinimum: 10,
      CoverAvailable: '0',
    } as any);
    spyOn(component, 'isSelectedBrokerXrp').and.returnValue(true);

    expect(component.isBelowMinimumCover()).toBeFalse();
  });

  it('should clear touched validation state after a successful deposit', () => {
    component.depositAmount = '1000';
    component.onBrokerSelected({
      id: 'broker-1',
      display: 'Broker',
    });

    expect(component.validationErrorMessages()).not.toEqual([]);
    component.resetValidationState();

    expect(component.validationErrorMessages()).toEqual([]);
  });
});

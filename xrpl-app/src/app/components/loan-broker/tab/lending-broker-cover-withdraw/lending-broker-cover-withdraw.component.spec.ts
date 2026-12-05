import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LendingBrokerCoverWithdrawComponent } from './lending-broker-cover-withdraw.component';

describe('LendingBrokerCoverWithdrawComponent', () => {
  let component: LendingBrokerCoverWithdrawComponent;
  let fixture: ComponentFixture<LendingBrokerCoverWithdrawComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LendingBrokerCoverWithdrawComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LendingBrokerCoverWithdrawComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not compare a stale withdrawal amount after the broker is cleared', () => {
    component.withdrawAmount = '1000';
    component.loanBrokerStoreService.setField('selectedBrokerId', null);

    expect(component.isAmountExceedsBalance()).toBeFalse();
  });

  it('should clear withdrawal validation state after success', () => {
    component.withdrawAmount = '100';
    component.resetValidationState();

    expect(component.validationErrorMessages()).toEqual([]);
  });

  it('should default the destination to the currently selected wallet', () => {
    fixture.componentRef.setInput('currentAddress', 'rSelectedWallet');
    fixture.detectChanges();

    expect(component.loanBrokerViewModelService.selectedDestinationAddress()).toBe('rSelectedWallet');
    expect(component.isDestinationCurrentWallet()).toBeTrue();
  });

  it('should update the default destination when the selected wallet changes', () => {
    fixture.componentRef.setInput('currentAddress', 'rWalletOne');
    fixture.detectChanges();
    expect(component.loanBrokerViewModelService.selectedDestinationAddress()).toBe('rWalletOne');

    fixture.componentRef.setInput('currentAddress', 'rWalletTwo');
    fixture.detectChanges();
    expect(component.loanBrokerViewModelService.selectedDestinationAddress()).toBe('rWalletTwo');
  });
});

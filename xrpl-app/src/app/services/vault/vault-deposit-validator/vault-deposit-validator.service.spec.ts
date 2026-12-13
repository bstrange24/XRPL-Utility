import { TestBed } from '@angular/core/testing';

import { VaultDepositValidatorService } from './vault-deposit-validator.service';
import { AmountValidatorService } from '../../shared/validators/amount-validator/amount-validator.service';

describe('VaultDepositValidatorService', () => {
  let service: VaultDepositValidatorService;
  let amountValidator: jasmine.SpyObj<AmountValidatorService>;

  beforeEach(() => {
    amountValidator = jasmine.createSpyObj('AmountValidatorService', ['isVaultAmountInvalid']);
    amountValidator.isVaultAmountInvalid.and.returnValue(false);
    TestBed.configureTestingModule({
      providers: [
        VaultDepositValidatorService,
        {
          provide: AmountValidatorService,
          useValue: amountValidator,
        },
      ],
    });
    service = TestBed.inject(VaultDepositValidatorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should validate deposit and withdraw prerequisites', () => {
    expect(service.canDepositWithdraw()).toBeFalse();
    service.setAction('deposit');
    expect(service.canDepositWithdraw()).toBeFalse();
    service.setVaultId('vault-1');
    service.setAmount('10');
    service.setHolder('rHolder');
    service.setAvailableSpace('100');
    expect(service.canDepositWithdraw()).toBeTrue();

    service.setAction('withdraw');
    service.setDestination('rDestination');
    service.setDestinationValidation(true);
    service.setAvailableBalance('100');
    expect(service.canDepositWithdraw()).toBeTrue();
  });

  it('should reject invalid amounts and action-specific constraints', () => {
    service.setAction('deposit');
    service.setVaultId('vault-1');
    service.setAmount('101');
    service.setHolder('');
    service.setAvailableSpace('100');
    expect(service.canDepositWithdraw()).toBeFalse();

    service.setAmount('');
    expect(service.canDepositWithdraw()).toBeFalse();
    expect(service.getAmountErrorMessage()).toBe('Please enter an amount.');

    service.setAmount('-1');
    expect(service.getAmountErrorMessage()).toBe('Amount must be greater than 0.');

    service.setAction('withdraw');
    service.setAmount('101');
    service.setAvailableBalance('100');
    service.setDestination('');
    service.setDestinationValidation(false);
    expect(service.canDepositWithdraw()).toBeFalse();
    expect(service.getDestinationErrorMessage()).toBe('Please enter a destination address.');
  });

  it('should report holder and vault errors', () => {
    service.setAction('deposit');
    expect(service.getHolderErrorMessage()).toBe('Please select a holder account.');
    expect(service.getVaultErrorMessage()).toBe('Please select a vault.');
    expect(service.getAllValidationErrors()).toContain('Please select a vault.');
  });

  it('should report valid destination and reset all fields', () => {
    service.setAction('withdraw');
    service.setDestination('rDestination');
    service.setDestinationValidation(false);
    expect(service.getDestinationErrorMessage()).toBe('Please enter a valid destination address.');
    service.setDestinationValidation(true);
    expect(service.getDestinationErrorMessage()).toBe('');

    service.reset();
    expect(service.action).toBeNull();
    expect(service.vaultId).toBeNull();
    expect(service.amount).toBe('');
  });

  it('should expose all setter getters and max amount', () => {
    service.setMaxAmount('250');
    service.setHolder('rHolder');
    service.setDestination('rDestination');
    service.setDestinationValidation(true);
    service.setAvailableBalance('100');
    service.setAvailableSpace('200');
    expect(service.holder).toBe('rHolder');
    expect(service.destination).toBe('rDestination');
    expect(service.isDestinationValid).toBeTrue();
  });

  it('should reject invalid amount format and exceed available limits', () => {
    service.setAction('deposit');
    service.setVaultId('vault-1');
    service.setAmount('10');
    service.setHolder('rHolder');
    service.setAvailableSpace('5');
    expect(service.getAmountErrorMessage()).toBe('Amount exceeds available space of 5.');

    service.setAction('withdraw');
    service.setAvailableBalance('5');
    expect(service.getAmountErrorMessage()).toBe('Amount exceeds available balance of 5.');
  });

  it('should return invalid amount format from the amount validator', () => {
    amountValidator.isVaultAmountInvalid.and.returnValue(true);
    service.setAction('deposit');
    service.setAmount('10');
    expect(service.getAmountErrorMessage()).toBe('Invalid amount format. Please enter a valid number.');
  });

  it('should collect only applicable validation errors', () => {
    service.setAction('withdraw');
    service.setDestination('rDestination');
    service.setDestinationValidation(false);
    const errors = service.getAllValidationErrors();
    expect(errors).toContain('Please select a vault.');
    expect(errors).toContain('Please enter a valid destination address.');
  });
});

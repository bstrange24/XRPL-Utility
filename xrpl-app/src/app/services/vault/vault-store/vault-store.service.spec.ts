import { TestBed } from '@angular/core/testing';

import { VaultStoreService } from './vault-store.service';

describe('VaultStoreService', () => {
  let service: InstanceType<typeof VaultStoreService>;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(VaultStoreService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should set and update primitive fields', () => {
    service.setField('amount', '10');
    service.updateField('amount', current => current + '.5');
    expect(service.amount()).toBe('10.5');
  });

  it('should set and reset the first-come-first-serve strategy', () => {
    service.setEnableVaultStrategyFirstComeFirstServe(false);
    expect(service.vaultStrategyFirstComeFirstServe()).toBeFalse();
  });

  it('should reset all state', () => {
    service.setField('vaultMetaData', 'data');
    service.setField('existingVaults', [{ id: 'vault-1' }]);
    service.setField('manuallyFetchedVault', { id: 'vault-1' });
    service.resetAll();
    expect(service.vaultMetaData()).toBe('');
    expect(service.existingVaults()).toEqual([]);
    expect(service.manuallyFetchedVault()).toBeNull();
  });

  it('should reset vault id selection and vault fields', () => {
    service.setField('amount', '50');
    service.resetVaultIdSelection();
    expect(service.amount()).toBe('');

    service.setField('vaultMetaData', 'data');
    service.setField('vaultKind', 'closed');
    service.setField('tfVaultPrivate', true);
    service.resetVaultFields();
    expect(service.vaultMetaData()).toBe('');
    expect(service.vaultKind()).toBe('open');
    expect(service.tfVaultPrivate()).toBeFalse();
  });

  it('should return a full snapshot', () => {
    service.setField('selectedVaultId', 'vault-1');
    const snapshot = service.getAll();
    expect(snapshot.selectedVaultId).toBe('vault-1');
    expect(typeof snapshot).toBe('object');
  });
});

import { TestBed } from '@angular/core/testing';

import { VaultCacheService } from './vault-cache.service';

describe('VaultCacheService', () => {
  let service: VaultCacheService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(VaultCacheService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should store, retrieve, list, and remove cached vaults', () => {
    service.setWalletAddress('rWallet');
    service.setVault('vault-1', { index: 'vault-1' });
    expect(service.getVault('vault-1')).toEqual({ index: 'vault-1' });
    expect(service.hasVault('vault-1')).toBeTrue();
    expect(service.getAllVaults()).toEqual([{ index: 'vault-1' }]);
    expect(service.size()).toBe(1);
    service.updateVault('vault-1', { index: 'vault-1', updated: true });
    expect(service.getVault('vault-1').updated).toBeTrue();
    service.removeVault('vault-1');
    expect(service.hasVault('vault-1')).toBeFalse();
  });

  it('should clear cache when the wallet changes', () => {
    service.setWalletAddress('rWallet1');
    service.setVault('vault-1', { index: 'vault-1' });
    service.setWalletAddress('rWallet2');
    expect(service.size()).toBe(0);
  });

  it('should ignore empty cache writes and clear all entries', () => {
    service.setVault('', { index: 'ignored' });
    service.setVault('vault-1', null);
    expect(service.size()).toBe(0);
    service.setVault('vault-1', { index: 'vault-1' });
    service.clear();
    expect(service.size()).toBe(0);
  });

  it('should refresh a vault and handle missing or failed refreshes', async () => {
    const util = {
      getVaultById: jasmine.createSpy('getVaultById')
        .and.resolveTo({ index: 'vault-1', Owner: 'rOwner' }),
    } as any;
    const refreshed = await service.refreshVault({} as any, 'vault-1', util);
    expect(refreshed?.index).toBe('vault-1');
    expect(service.getVault('vault-1')?.Owner).toBe('rOwner');

    util.getVaultById.and.resolveTo(null);
    expect(await service.refreshVault({} as any, 'missing', util)).toBeNull();

    util.getVaultById.and.rejectWith(new Error('network'));
    expect(await service.refreshVault({} as any, 'missing', util)).toBeNull();
  });
});

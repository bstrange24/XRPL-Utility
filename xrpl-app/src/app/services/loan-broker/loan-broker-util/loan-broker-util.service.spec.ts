import { TestBed } from '@angular/core/testing';
import * as xrpl from 'xrpl';
import { XrplCacheService } from '../../xrpl-cache/xrpl-cache.service';
import { LoanBrokerUtilService } from './loan-broker-util.service';

describe('LoanBrokerUtilService', () => {
  let service: LoanBrokerUtilService;
  let xrplCache: jasmine.SpyObj<XrplCacheService>;

  beforeEach(() => {
    xrplCache = jasmine.createSpyObj<XrplCacheService>('XrplCacheService', ['getBrokerInfo']);
    TestBed.configureTestingModule({
      providers: [{ provide: XrplCacheService, useValue: xrplCache }],
    });
    service = TestBed.inject(LoanBrokerUtilService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should use the ledger owner rather than the broker pseudo-account', async () => {
    xrplCache.getBrokerInfo.and.resolveTo({
      result: {
        node: {
          LedgerEntryType: 'LoanBroker',
          Account: 'rBrokerPseudoAccount',
          Owner: 'rBrokerOwner',
          VaultID: 'vault-id',
        },
      },
    } as any);

    const broker = await service.getBrokerByIdFromLedger({} as xrpl.Client, 'broker-id');

    expect(broker?.owner).toBe('rBrokerOwner');
    expect(broker?.Account).toBe('rBrokerPseudoAccount');
    expect(broker?.id).toBe('broker-id');
  });

  it('should reject a ledger entry that is not a loan broker', async () => {
    xrplCache.getBrokerInfo.and.resolveTo({
      result: { node: { LedgerEntryType: 'Vault' } },
    } as any);

    const broker = await service.getBrokerByIdFromLedger({} as xrpl.Client, 'not-a-broker');

    expect(broker).toBeNull();
  });
});

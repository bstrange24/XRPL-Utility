import { TestBed } from '@angular/core/testing';

import { MptValidatorService } from './mpt-validator.service';

describe('MptValidatorService', () => {
  let service: MptValidatorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MptValidatorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should reject confidential balance and transfer fee together', () => {
    service.mptStoreService.setField('tokenCount', 100);
    service.mptStoreService.setField('assetScale', 0);
    service.mptStoreService.setField('transferFee', 500);
    service.mptUtil.flags.update(flags => ({
      ...flags,
      canTransfer: true,
      canHoldConfidentialBalance: true,
    }));

    expect(service.canCreateMpt()).toBeFalse();
    expect(service.getAllValidationErrors()).toContain(
      'MPTokenIssuanceCreate: TransferFee cannot be provided together with tfMPTCanHoldConfidentialBalance'
    );
  });
});

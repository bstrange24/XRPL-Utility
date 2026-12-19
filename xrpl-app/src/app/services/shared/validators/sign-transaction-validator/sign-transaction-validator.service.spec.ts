import { TestBed } from '@angular/core/testing';

import { SignTransactionValidatorService } from './sign-transaction-validator.service';

describe('SignTransactionValidatorService', () => {
  let service: SignTransactionValidatorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SignTransactionValidatorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should validate required transaction JSON fields', () => {
    expect(service.transactionJsonIsValid('{"TransactionType":"Payment","Account":"rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh"}')).toBeTrue();
    expect(service.transactionJsonIsValid('{"TransactionType":"Payment"}')).toBeFalse();
    expect(service.transactionJsonIsValid('not-json')).toBeFalse();
  });

  it('should reject malformed hex blobs and blobs that cannot be decoded', () => {
    expect(service.isValidBlob('not-hex')).toBeFalse();
    expect(service.blobDecodes('not-hex')).toBeFalse();
  });

  it('should mark signed blobs that do not match JSON', () => {
    expect(service.signedBlobMatchesJson('not-hex', '{"TransactionType":"Payment","Account":"rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh"}')).toBeFalse();
  });
});

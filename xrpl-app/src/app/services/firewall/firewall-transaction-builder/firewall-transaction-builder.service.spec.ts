import { TestBed } from '@angular/core/testing';

import { FirewallTransactionBuilderService } from './firewall-transaction-builder.service';

describe('FirewallTransactionBuilderService', () => {
  let service: FirewallTransactionBuilderService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FirewallTransactionBuilderService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

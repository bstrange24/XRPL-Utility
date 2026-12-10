import { TestBed } from '@angular/core/testing';

import { FirewallTransactionOrchestratorService } from './firewall-transaction-orchestrator.service';

describe('FirewallTransactionOrchestratorService', () => {
  let service: FirewallTransactionOrchestratorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FirewallTransactionOrchestratorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

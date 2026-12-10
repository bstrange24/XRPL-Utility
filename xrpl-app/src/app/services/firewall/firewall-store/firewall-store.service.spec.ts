import { TestBed } from '@angular/core/testing';

import { FirewallStoreService } from './firewall-store.service';

describe('FirewallStoreService', () => {
  let service: FirewallStoreService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FirewallStoreService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

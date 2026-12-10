import { TestBed } from '@angular/core/testing';

import { FirewallUtilService } from './firewall-util.service';

describe('FirewallUtilService', () => {
  let service: FirewallUtilService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FirewallUtilService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

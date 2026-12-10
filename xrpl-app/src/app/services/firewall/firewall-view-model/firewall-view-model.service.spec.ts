import { TestBed } from '@angular/core/testing';

import { FirewallViewModelService } from './firewall-view-model.service';

describe('FirewallViewModelService', () => {
  let service: FirewallViewModelService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FirewallViewModelService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

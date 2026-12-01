import { TestBed } from '@angular/core/testing';

import { VaultUtilService } from './vault-util.service';

describe('VaultUtilService', () => {
     let service: VaultUtilService;

     beforeEach(() => {
          TestBed.configureTestingModule({});
          service = TestBed.inject(VaultUtilService);
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     it('should preserve MPT amounts in vault summaries', () => {
          const asset = { mpt_issuance_id: '003242FC59F3707C3749F18AA7B586FDBFA30FF03CADF81E' };
          const result = service.formatVaultAmount(asset, '456120000');

          expect(result).toContain('456120000 MPT');
     });

     it('should display the vault total instead of its unlimited maximum', async () => {
          const vaults = await service.getExistingVaults(
               {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'Vault',
                                   index: 'vault-id',
                                   Owner: 'rOwner',
                                   Asset: { mpt_issuance_id: 'mpt-issuance-id' },
                                   AssetsMaximum: '0',
                                   AssetsAvailable: '4000000',
                                   AssetsTotal: '5000000',
                              },
                         ],
                    },
               } as any,
               'rOwner',
               'createVault'
          );

          expect(vaults[0].amount).toBe('5000000');
          expect(vaults[0].amountDisplay).toBe('5000000 MPT');
          expect(vaults[0].AssetsMaximum).toBe('0');
     });

     it('should display XRP vault totals in XRP rather than drops', async () => {
          const vaults = await service.getExistingVaults(
               {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'Vault',
                                   index: 'vault-id',
                                   Owner: 'rOwner',
                                   Asset: { currency: 'XRP' },
                                   AssetsMaximum: '0',
                                   AssetsTotal: '2500000',
                              },
                         ],
                    },
               } as any,
               'rOwner',
               'createVault'
          );

          expect(vaults[0].amountDisplay).toBe('2.5 XRP');
     });
});

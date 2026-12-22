import { TestBed } from '@angular/core/testing';

import { MptAuthorizedStorageService, AuthorizedHoldersData } from './mpt-authorized-storage.service';

describe('MptAuthorizedStorageService', () => {
     let service: MptAuthorizedStorageService;
     const STORAGE_KEY = 'mpt_authorized_holders';

     beforeEach(() => {
          localStorage.clear();
          TestBed.configureTestingModule({});
          service = TestBed.inject(MptAuthorizedStorageService);
     });

     afterEach(() => {
          localStorage.clear();
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     // -------------------------
     // saveAuthorizedHolders / loadAuthorizedHolders
     // -------------------------

     describe('saveAuthorizedHolders / loadAuthorizedHolders', () => {
          it('should save and load the full data map', () => {
               const data: AuthorizedHoldersData = {
                    'issuance-1': { holders: ['rHolder1', 'rHolder2'], lastUpdated: 1000 },
                    'issuance-2': { holders: ['rHolder3'], lastUpdated: 2000 },
               };

               service.saveAuthorizedHolders(data);
               const loaded = service.loadAuthorizedHolders();

               expect(loaded).toEqual(data);
          });

          it('should persist data under the correct localStorage key', () => {
               const data: AuthorizedHoldersData = {
                    'issuance-1': { holders: ['rHolder1'], lastUpdated: 1000 },
               };

               service.saveAuthorizedHolders(data);

               const raw = localStorage.getItem(STORAGE_KEY);
               expect(raw).toBe(JSON.stringify(data));
          });

          it('should return an empty object when localStorage has no data', () => {
               expect(service.loadAuthorizedHolders()).toEqual({});
          });

          it('should return an empty object when stored JSON is malformed', () => {
               spyOn(console, 'error');
               localStorage.setItem(STORAGE_KEY, '{not valid json');

               const loaded = service.loadAuthorizedHolders();

               expect(loaded).toEqual({});
               expect(console.error).toHaveBeenCalled();
          });

          it('should not throw when localStorage.setItem throws during save', () => {
               spyOn(console, 'error');
               spyOn(localStorage, 'setItem').and.throwError('QuotaExceededError');

               expect(() => service.saveAuthorizedHolders({ 'issuance-1': { holders: [], lastUpdated: 0 } })).not.toThrow();
               expect(console.error).toHaveBeenCalled();
          });

          it('should not throw when localStorage.getItem throws during load', () => {
               spyOn(console, 'error');
               spyOn(localStorage, 'getItem').and.throwError('SecurityError');

               const loaded = service.loadAuthorizedHolders();

               expect(loaded).toEqual({});
               expect(console.error).toHaveBeenCalled();
          });
     });

     // -------------------------
     // saveHoldersForIssuance / getHoldersForIssuance
     // -------------------------

     describe('saveHoldersForIssuance / getHoldersForIssuance', () => {
          it('should save holders for a new issuance and retrieve them', () => {
               service.saveHoldersForIssuance('issuance-1', ['rHolder1', 'rHolder2']);

               expect(service.getHoldersForIssuance('issuance-1')).toEqual(['rHolder1', 'rHolder2']);
          });

          it('should set lastUpdated to approximately now', () => {
               const before = Date.now();
               service.saveHoldersForIssuance('issuance-1', ['rHolder1']);
               const after = Date.now();

               const stored = service.loadAuthorizedHolders()['issuance-1'];
               expect(stored.lastUpdated).toBeGreaterThanOrEqual(before);
               expect(stored.lastUpdated).toBeLessThanOrEqual(after);
          });

          it('should overwrite holders for an existing issuance', () => {
               service.saveHoldersForIssuance('issuance-1', ['rHolder1']);
               service.saveHoldersForIssuance('issuance-1', ['rHolder2', 'rHolder3']);

               expect(service.getHoldersForIssuance('issuance-1')).toEqual(['rHolder2', 'rHolder3']);
          });

          it('should preserve holders for other issuances when saving', () => {
               service.saveHoldersForIssuance('issuance-1', ['rHolder1']);
               service.saveHoldersForIssuance('issuance-2', ['rHolder2']);

               expect(service.getHoldersForIssuance('issuance-1')).toEqual(['rHolder1']);
               expect(service.getHoldersForIssuance('issuance-2')).toEqual(['rHolder2']);
          });

          it('should return an empty array for an unknown issuance', () => {
               expect(service.getHoldersForIssuance('does-not-exist')).toEqual([]);
          });

          it('should return an empty array when storage is empty', () => {
               expect(service.getHoldersForIssuance('issuance-1')).toEqual([]);
          });

          it('should allow saving an empty holders array', () => {
               service.saveHoldersForIssuance('issuance-1', []);

               expect(service.getHoldersForIssuance('issuance-1')).toEqual([]);
               expect(service.loadAuthorizedHolders()['issuance-1']).toBeDefined();
          });
     });

     // -------------------------
     // removeIssuance
     // -------------------------

     describe('removeIssuance', () => {
          it('should remove holders for a specific issuance', () => {
               service.saveHoldersForIssuance('issuance-1', ['rHolder1']);
               service.saveHoldersForIssuance('issuance-2', ['rHolder2']);

               service.removeIssuance('issuance-1');

               expect(service.getHoldersForIssuance('issuance-1')).toEqual([]);
               expect(service.getHoldersForIssuance('issuance-2')).toEqual(['rHolder2']);
          });

          it('should not throw when removing a non-existent issuance', () => {
               expect(() => service.removeIssuance('does-not-exist')).not.toThrow();
          });

          it('should leave the data map empty when removing the last issuance', () => {
               service.saveHoldersForIssuance('issuance-1', ['rHolder1']);
               service.removeIssuance('issuance-1');

               expect(service.loadAuthorizedHolders()).toEqual({});
          });
     });

     // -------------------------
     // clearAll
     // -------------------------

     describe('clearAll', () => {
          it('should remove the storage key entirely', () => {
               service.saveHoldersForIssuance('issuance-1', ['rHolder1']);
               expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();

               service.clearAll();

               expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
               expect(service.loadAuthorizedHolders()).toEqual({});
          });

          it('should not throw when storage is already empty', () => {
               expect(() => service.clearAll()).not.toThrow();
          });
     });

     // -------------------------
     // isStale
     // -------------------------

     describe('isStale', () => {
          it('should return true when the issuance is not stored', () => {
               expect(service.isStale('unknown-issuance')).toBeTrue();
          });

          it('should return false when the issuance was just saved', () => {
               service.saveHoldersForIssuance('issuance-1', ['rHolder1']);

               expect(service.isStale('issuance-1')).toBeFalse();
          });

          it('should return true when data is older than the default 7 days', () => {
               const eightDaysAgo = Date.now() - 8 * 24 * 60 * 60 * 1000;
               service.saveAuthorizedHolders({
                    'issuance-1': { holders: ['rHolder1'], lastUpdated: eightDaysAgo },
               });

               expect(service.isStale('issuance-1')).toBeTrue();
          });

          it('should return false when data is within the default 7 days', () => {
               const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;
               service.saveAuthorizedHolders({
                    'issuance-1': { holders: ['rHolder1'], lastUpdated: threeDaysAgo },
               });

               expect(service.isStale('issuance-1')).toBeFalse();
          });

          it('should respect a custom maxAgeDays', () => {
               const twoDaysAgo = Date.now() - 2 * 24 * 60 * 60 * 1000;
               service.saveAuthorizedHolders({
                    'issuance-1': { holders: ['rHolder1'], lastUpdated: twoDaysAgo },
               });

               expect(service.isStale('issuance-1', 1)).toBeTrue();
               expect(service.isStale('issuance-1', 3)).toBeFalse();
          });

          it('should treat a lastUpdated of 0 (epoch) as stale', () => {
               service.saveAuthorizedHolders({
                    'issuance-1': { holders: ['rHolder1'], lastUpdated: 0 },
               });

               expect(service.isStale('issuance-1')).toBeTrue();
          });

          it('should return false for data exactly at the maxAgeDays boundary', () => {
               const exactlySevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
               service.saveAuthorizedHolders({
                    'issuance-1': { holders: ['rHolder1'], lastUpdated: exactlySevenDaysAgo },
               });

               expect(service.isStale('issuance-1', 7)).toBeFalse();
          });

          it('should return true for data just past the maxAgeDays boundary', () => {
               const justOverSevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000 - 1000;
               service.saveAuthorizedHolders({
                    'issuance-1': { holders: ['rHolder1'], lastUpdated: justOverSevenDaysAgo },
               });

               expect(service.isStale('issuance-1', 7)).toBeTrue();
          });
     });

     // -------------------------
     // end-to-end round trip
     // -------------------------

     describe('round-trip persistence', () => {
          it('should persist across service re-instantiation', () => {
               service.saveHoldersForIssuance('issuance-1', ['rHolder1', 'rHolder2']);
               service.saveHoldersForIssuance('issuance-2', ['rHolder3']);

               TestBed.resetTestingModule();
               TestBed.configureTestingModule({});
               const freshService = TestBed.inject(MptAuthorizedStorageService);

               expect(freshService.getHoldersForIssuance('issuance-1')).toEqual(['rHolder1', 'rHolder2']);
               expect(freshService.getHoldersForIssuance('issuance-2')).toEqual(['rHolder3']);
          });

          it('should survive a save → load → save cycle without data loss', () => {
               service.saveHoldersForIssuance('issuance-1', ['rHolder1']);
               const loaded = service.loadAuthorizedHolders();
               service.saveAuthorizedHolders(loaded);

               expect(service.getHoldersForIssuance('issuance-1')).toEqual(['rHolder1']);
          });
     });
});

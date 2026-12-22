import { TestBed } from '@angular/core/testing';
import { MptStoreService, MptState } from './mpt-store.service';
import { MptAuthorizedStorageService } from '../mpt-authorized-storage/mpt-authorized-storage.service';
import { signal } from '@angular/core';

describe('MptStoreService', () => {
     let store: any;
     let storageServiceMock: any;

     const STORAGE_KEY = 'mpt_authorized_holders';

     const XLS89_TEMPLATE_MARKER = '"t": "TBILL"';

     beforeEach(() => {
          localStorage.clear();

          storageServiceMock = {
               loadAuthorizedHolders: jasmine.createSpy('loadAuthorizedHolders').and.returnValue({}),
               saveAuthorizedHolders: jasmine.createSpy('saveAuthorizedHolders'),
               saveHoldersForIssuance: jasmine.createSpy('saveHoldersForIssuance'),
               getHoldersForIssuance: jasmine.createSpy('getHoldersForIssuance').and.returnValue([]),
               removeIssuance: jasmine.createSpy('removeIssuance'),
               clearAll: jasmine.createSpy('clearAll'),
               isStale: jasmine.createSpy('isStale').and.returnValue(false),
          };

          TestBed.configureTestingModule({
               providers: [{ provide: MptAuthorizedStorageService, useValue: storageServiceMock }],
          });
          store = TestBed.inject(MptStoreService);
     });

     afterEach(() => {
          localStorage.clear();
     });

     const getState = (): MptState => store.getAll();

     it('should be created', () => {
          expect(store).toBeTruthy();
     });

     // -------------------------
     // initial state
     // -------------------------

     describe('initial state', () => {
          it('should initialize with default state', () => {
               const state = getState();

               expect(state.mptIssuanceId).toBe('');
               expect(state.metaData).toContain(XLS89_TEMPLATE_MARKER);
               expect(state.updateMetadataEnabled).toBeFalse();
               expect(state.updateTransferFeeEnabled).toBeFalse();
               expect(state.updateCapabilityFlags).toBe(0);
               expect(state.immutableFlags).toBe(0);
               expect(state.issuerEncryptionKey).toBe('');
               expect(state.auditorEncryptionKey).toBe('');
               expect(state.authAction).toBe('authorize');
               expect(state.lockAction).toBe('unlock');
               expect(state.metadataError).toBe('');
               expect(state.tokenCount).toBe(0);
               expect(state.assetScale).toBe(0);
               expect(state.transferFee).toBe(0);
               expect(state.isMptFlagModeEnabled).toBeFalse();
               expect(state.isAuthorized).toBeFalse();
               expect(state.isUnauthorized).toBeFalse();
               expect(state.holderAccount).toBe('');
               expect(state.destination).toBe('');
               expect(state.delegatorAddress).toBe('');
               expect(state.amount).toBe('');
               expect(state.mptIdSearchQuery).toBe('');
               expect(state.outstandingMpts).toBe('');
               expect(state.outstandingMptsCollapsed).toBeFalse();
               expect(state.deliverMinAmount).toBe('');
               expect(state.useDeliverMin).toBeFalse();
               expect(state.isCheckOwner).toBeFalse();
               expect(state.isCollapsed).toBeFalse();
               expect(state.existingMpts).toEqual([]);
               expect(state.isMptEnabled).toBeFalse();
               expect(state.authorizedHolders).toEqual({});
               expect(state.assetScaleCache instanceof Map).toBeTrue();
               expect(state.assetScaleCache.size).toBe(0);
          });

          it('should expose the XLS-89 template via XLS89_TEMPLATE', () => {
               const state = getState();
               expect(state.XLS89_TEMPLATE).toContain(XLS89_TEMPLATE_MARKER);
               expect(state.metaData).toBe(state.XLS89_TEMPLATE);
          });
     });

     // -------------------------
     // setField / updateField
     // -------------------------

     describe('setField', () => {
          it('should set string fields correctly', () => {
               store.setField('mptIssuanceId', 'MPT-1');
               store.setField('amount', '100');

               const state = getState();
               expect(state.mptIssuanceId).toBe('MPT-1');
               expect(state.amount).toBe('100');
          });

          it('should set boolean fields correctly', () => {
               store.setField('isMptFlagModeEnabled', true);
               store.setField('isAuthorized', true);
               store.setField('useDeliverMin', true);

               const state = getState();
               expect(state.isMptFlagModeEnabled).toBeTrue();
               expect(state.isAuthorized).toBeTrue();
               expect(state.useDeliverMin).toBeTrue();
          });

          it('should set number fields correctly', () => {
               store.setField('tokenCount', 42);
               store.setField('assetScale', 6);
               store.setField('transferFee', 25);

               const state = getState();
               expect(state.tokenCount).toBe(42);
               expect(state.assetScale).toBe(6);
               expect(state.transferFee).toBe(25);
          });

          it('should set array and object fields correctly', () => {
               store.setField('existingMpts', [{ id: 'a' }] as any);
               store.setField('authorizedHolders', { 'iss-1': ['rHolder'] });

               const state = getState();
               expect(state.existingMpts).toEqual([{ id: 'a' }] as any);
               expect(state.authorizedHolders).toEqual({ 'iss-1': ['rHolder'] });
          });
     });

     describe('updateField', () => {
          it('should update number field via updater', () => {
               store.setField('tokenCount', 10);
               store.updateField('tokenCount', (v: number) => v + 5);

               expect(getState().tokenCount).toBe(15);
          });

          it('should update string field via updater', () => {
               store.setField('amount', '100');
               store.updateField('amount', (v: string) => v + '0');

               expect(getState().amount).toBe('1000');
          });

          it('should not mutate unrelated fields on update', () => {
               store.setField('mptIssuanceId', 'A');
               store.setField('tokenCount', 1);

               store.updateField('tokenCount', (v: number) => v + 1);

               const state = getState();
               expect(state.tokenCount).toBe(2);
               expect(state.mptIssuanceId).toBe('A');
          });

          it('should handle updater returning the same value', () => {
               store.setField('tokenCount', 5);
               store.updateField('tokenCount', (v: number) => v);

               expect(getState().tokenCount).toBe(5);
          });
     });

     // -------------------------
     // resetAll
     // -------------------------

     describe('resetAll', () => {
          it('should reset all fields to initial state', () => {
               store.setField('mptIssuanceId', 'X');
               store.setField('amount', '999');
               store.setField('tokenCount', 50);
               store.setField('destination', 'rDest');
               store.setField('isMptEnabled', true);

               store.resetAll();

               const state = getState();
               expect(state.mptIssuanceId).toBe('');
               expect(state.amount).toBe('');
               expect(state.tokenCount).toBe(0);
               expect(state.destination).toBe('');
               expect(state.isMptEnabled).toBeFalse();
          });

          it('should clear localStorage via storageService.clearAll', () => {
               store.resetAll();

               expect(storageServiceMock.clearAll).toHaveBeenCalled();
          });

          it('should return a fresh Map instance for assetScaleCache after resetAll (structuredClone)', () => {
               const before = store.assetScaleCache();
               store.resetAll();
               const after = store.assetScaleCache();

               expect(after instanceof Map).toBeTrue();
               expect(after).not.toBe(before);
          });

          it('should return a fresh array reference for existingMpts after resetAll', () => {
               store.setField('existingMpts', [{ id: 'x' }] as any);
               const before = store.existingMpts();

               store.resetAll();
               const after = store.existingMpts();

               expect(after).toEqual([]);
               expect(after).not.toBe(before);
          });
     });

     // -------------------------
     // resetChannelIdSelection
     // -------------------------

     describe('resetChannelIdSelection', () => {
          it('should reset only mptIssuanceId and amount', () => {
               store.setField('mptIssuanceId', 'ABC');
               store.setField('amount', '123');
               store.setField('destination', 'rDest');
               store.setField('tokenCount', 7);

               store.resetChannelIdSelection();

               const state = getState();
               expect(state.mptIssuanceId).toBe('');
               expect(state.amount).toBe('');
               expect(state.destination).toBe('rDest');
               expect(state.tokenCount).toBe(7);
          });
     });

     // -------------------------
     // resetMptFields
     // -------------------------

     describe('resetMptFields', () => {
          it('should reset all MPT form fields', () => {
               store.setField('destination', 'dest');
               store.setField('mptIdSearchQuery', 'query');
               store.setField('outstandingMpts', 'data');
               store.setField('outstandingMptsCollapsed', true);
               store.setField('deliverMinAmount', '50');
               store.setField('useDeliverMin', true);
               store.setField('isCheckOwner', true);
               store.setField('isCollapsed', true);
               store.setField('amount', '999');
               store.setField('metadataError', 'bad');
               store.setField('isMptFlagModeEnabled', true);
               store.setField('isAuthorized', true);
               store.setField('isUnauthorized', true);
               store.setField('holderAccount', 'rHolder');
               store.setField('isMptEnabled', true);
               store.setField('delegatorAddress', 'rDelegator');
               store.setField('metaData', 'custom');
               store.setField('updateMetadataEnabled', true);
               store.setField('updateTransferFeeEnabled', true);
               store.setField('updateCapabilityFlags', 5);
               store.setField('immutableFlags', 3);
               store.setField('issuerEncryptionKey', 'issuerKey');
               store.setField('auditorEncryptionKey', 'auditorKey');
               store.setField('tokenCount', 42);
               store.setField('assetScale', 6);
               store.setField('transferFee', 25);

               store.resetMptFields();

               const state = getState();
               expect(state.destination).toBe('');
               expect(state.mptIdSearchQuery).toBe('');
               expect(state.outstandingMpts).toBe('');
               expect(state.outstandingMptsCollapsed).toBeFalse();
               expect(state.deliverMinAmount).toBe('');
               expect(state.useDeliverMin).toBeFalse();
               expect(state.isCheckOwner).toBeFalse();
               expect(state.isCollapsed).toBeFalse();
               expect(state.amount).toBe('');
               expect(state.metadataError).toBe('');
               expect(state.isMptFlagModeEnabled).toBeFalse();
               expect(state.isAuthorized).toBeFalse();
               expect(state.isUnauthorized).toBeFalse();
               expect(state.holderAccount).toBe('');
               expect(state.isMptEnabled).toBeFalse();
               expect(state.delegatorAddress).toBe('');
               expect(state.metaData).toContain(XLS89_TEMPLATE_MARKER);
               expect(state.updateMetadataEnabled).toBeFalse();
               expect(state.updateTransferFeeEnabled).toBeFalse();
               expect(state.updateCapabilityFlags).toBe(0);
               expect(state.immutableFlags).toBe(0);
               expect(state.issuerEncryptionKey).toBe('');
               expect(state.auditorEncryptionKey).toBe('');
               expect(state.tokenCount).toBeNull();
               expect(state.assetScale).toBeNull();
               expect(state.transferFee).toBeNull();
          });

          it('should reset mptIssuanceId and amount', () => {
               store.setField('mptIssuanceId', 'ABC');
               store.setField('amount', '123');

               store.resetMptFields();

               const state = getState();
               expect(state.mptIssuanceId).toBe('');
               expect(state.amount).toBe('');
          });

          it('should NOT touch existingMpts', () => {
               const mpts = [{ id: 'existing' }] as any;
               store.setField('existingMpts', mpts);

               store.resetMptFields();

               expect(store.existingMpts()).toBe(mpts);
          });

          it('should NOT touch authorizedHolders', () => {
               store.setField('authorizedHolders', { 'iss-1': ['rHolder'] });

               store.resetMptFields();

               expect(store.authorizedHolders()).toEqual({ 'iss-1': ['rHolder'] });
          });

          it('should NOT touch assetScaleCache', () => {
               store.assetScaleCache().set('key', 8);

               store.resetMptFields();

               expect(store.assetScaleCache().get('key')).toBe(8);
          });

          it('should reset tokenCount/assetScale/transferFee to null (not 0) — documents the cast', () => {
               store.setField('tokenCount', 42);
               store.setField('assetScale', 6);
               store.setField('transferFee', 25);

               store.resetMptFields();

               const state = getState();
               expect(state.tokenCount).toBeNull();
               expect(state.assetScale).toBeNull();
               expect(state.transferFee).toBeNull();
          });
     });

     // -------------------------
     // getAll snapshot
     // -------------------------

     describe('getAll', () => {
          it('should return a snapshot containing all MptState keys', () => {
               const snapshot = getState();

               const expectedKeys: (keyof MptState)[] = [
                    'mptIssuanceId',
                    'metaData',
                    'updateMetadataEnabled',
                    'updateTransferFeeEnabled',
                    'updateCapabilityFlags',
                    'immutableFlags',
                    'issuerEncryptionKey',
                    'auditorEncryptionKey',
                    'authAction',
                    'lockAction',
                    'metadataError',
                    'tokenCount',
                    'assetScale',
                    'isMptFlagModeEnabled',
                    'transferFee',
                    'isAuthorized',
                    'isUnauthorized',
                    'holderAccount',
                    'destination',
                    'delegatorAddress',
                    'amount',
                    'mptIdSearchQuery',
                    'XLS89_TEMPLATE',
                    'outstandingMpts',
                    'outstandingMptsCollapsed',
                    'deliverMinAmount',
                    'isMptEnabled',
                    'useDeliverMin',
                    'isCheckOwner',
                    'isCollapsed',
                    'existingMpts',
                    'authorizedHolders',
                    'assetScaleCache',
               ];

               for (const key of expectedKeys) {
                    expect(snapshot[key]).toBeDefined();
               }
          });

          it('should return the current field values', () => {
               store.setField('mptIssuanceId', 'snap-test');

               const snapshot = store.getAll();

               expect(snapshot.mptIssuanceId).toBe('snap-test');
               expect(snapshot).toEqual(
                    jasmine.objectContaining({
                         mptIssuanceId: 'snap-test',
                    })
               );
          });

          it('should not include store methods in the snapshot', () => {
               const snapshot = store.getAll() as any;

               expect(snapshot.setField).toBeUndefined();
               expect(snapshot.updateField).toBeUndefined();
               expect(snapshot.resetAll).toBeUndefined();
               expect(snapshot.resetMptFields).toBeUndefined();
               expect(snapshot.setAuthorizedHolders).toBeUndefined();
          });
     });

     // -------------------------
     // assetScaleCache
     // -------------------------

     describe('assetScaleCache', () => {
          it('should be a Map instance', () => {
               expect(getState().assetScaleCache instanceof Map).toBeTrue();
          });

          it('should support set/get operations on the Map', () => {
               const state = getState();
               state.assetScaleCache.set('token1', 8);

               expect(state.assetScaleCache.get('token1')).toBe(8);
          });
     });

     // -------------------------
     // authorized holders persistence
     // -------------------------

     describe('authorized holders persistence', () => {
          it('should load persisted authorized holders on store initialization', () => {
               storageServiceMock.loadAuthorizedHolders.and.returnValue({
                    'iss-1': { holders: ['rHolder1', 'rHolder2'], lastUpdated: 1000 },
                    'iss-2': { holders: ['rHolder3'], lastUpdated: 2000 },
               });

               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [{ provide: MptAuthorizedStorageService, useValue: storageServiceMock }],
               });
               const freshStore = TestBed.inject(MptStoreService);

               expect(freshStore.authorizedHolders()).toEqual({
                    'iss-1': ['rHolder1', 'rHolder2'],
                    'iss-2': ['rHolder3'],
               });
          });

          it('should NOT patch state when persisted data is empty', () => {
               storageServiceMock.loadAuthorizedHolders.and.returnValue({});

               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [{ provide: MptAuthorizedStorageService, useValue: storageServiceMock }],
               });
               const freshStore = TestBed.inject(MptStoreService);

               expect(freshStore.authorizedHolders()).toEqual({});
          });

          it('should flatten persisted holders data to Record<string, string[]>', () => {
               storageServiceMock.loadAuthorizedHolders.and.returnValue({
                    'iss-1': { holders: ['a', 'b'], lastUpdated: 999 },
               });

               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [{ provide: MptAuthorizedStorageService, useValue: storageServiceMock }],
               });
               const freshStore = TestBed.inject(MptStoreService);

               expect(freshStore.authorizedHolders()['iss-1']).toEqual(['a', 'b']);
               expect((freshStore.authorizedHolders() as any)['iss-1'].lastUpdated).toBeUndefined();
          });
     });

     // -------------------------
     // setAuthorizedHolders / getAuthorizedHolders / clearAuthorizedHolders
     // -------------------------

     describe('setAuthorizedHolders', () => {
          it('should update runtime state and persist to localStorage', () => {
               store.setAuthorizedHolders('iss-1', ['rHolder1', 'rHolder2']);

               expect(store.authorizedHolders()).toEqual({ 'iss-1': ['rHolder1', 'rHolder2'] });
               expect(storageServiceMock.saveHoldersForIssuance).toHaveBeenCalledWith('iss-1', ['rHolder1', 'rHolder2']);
          });

          it('should preserve existing entries for other issuances', () => {
               store.setAuthorizedHolders('iss-1', ['rHolder1']);
               store.setAuthorizedHolders('iss-2', ['rHolder2']);

               expect(store.authorizedHolders()).toEqual({
                    'iss-1': ['rHolder1'],
                    'iss-2': ['rHolder2'],
               });
          });

          it('should overwrite holders for an existing issuance', () => {
               store.setAuthorizedHolders('iss-1', ['rHolder1']);
               store.setAuthorizedHolders('iss-1', ['rHolder2']);

               expect(store.authorizedHolders()['iss-1']).toEqual(['rHolder2']);
          });
     });

     describe('getAuthorizedHolders', () => {
          it('should return holders for a known issuance', () => {
               store.setAuthorizedHolders('iss-1', ['rHolder1', 'rHolder2']);

               expect(store.getAuthorizedHolders('iss-1')).toEqual(['rHolder1', 'rHolder2']);
          });

          it('should return an empty array for an unknown issuance', () => {
               expect(store.getAuthorizedHolders('unknown')).toEqual([]);
          });

          it('should return an empty array when no holders exist', () => {
               expect(store.getAuthorizedHolders('iss-1')).toEqual([]);
          });
     });

     describe('clearAuthorizedHolders', () => {
          it('should remove holders for a specific issuance and call storageService.removeIssuance', () => {
               store.setAuthorizedHolders('iss-1', ['rHolder1']);
               store.setAuthorizedHolders('iss-2', ['rHolder2']);

               store.clearAuthorizedHolders('iss-1');

               expect(store.authorizedHolders()).toEqual({ 'iss-2': ['rHolder2'] });
               expect(storageServiceMock.removeIssuance).toHaveBeenCalledWith('iss-1');
          });

          it('should not throw when clearing a non-existent issuance', () => {
               expect(() => store.clearAuthorizedHolders('unknown')).not.toThrow();
               expect(storageServiceMock.removeIssuance).toHaveBeenCalledWith('unknown');
          });
     });

     describe('clearAllAuthorizedHolders', () => {
          it('should reset authorizedHolders to {} and call storageService.clearAll', () => {
               store.setAuthorizedHolders('iss-1', ['rHolder1']);
               store.setAuthorizedHolders('iss-2', ['rHolder2']);

               store.clearAllAuthorizedHolders();

               expect(store.authorizedHolders()).toEqual({});
               expect(storageServiceMock.clearAll).toHaveBeenCalled();
          });
     });

     describe('syncFromLocalStorage', () => {
          it('should reload persisted holders into the store', () => {
               storageServiceMock.loadAuthorizedHolders.and.returnValue({
                    'iss-1': { holders: ['rHolder1'], lastUpdated: 1000 },
               });

               store.syncFromLocalStorage();

               expect(store.authorizedHolders()).toEqual({ 'iss-1': ['rHolder1'] });
          });

          it('should not wipe existing holders when persisted data is empty', () => {
               store.setAuthorizedHolders('iss-1', ['rHolder1']);
               storageServiceMock.loadAuthorizedHolders.and.returnValue({});

               store.syncFromLocalStorage();

               expect(store.authorizedHolders()).toEqual({ 'iss-1': ['rHolder1'] });
          });
     });

     describe('isAuthorizedHoldersStale', () => {
          it('should delegate to storageService.isStale with default maxAge', () => {
               storageServiceMock.isStale.and.returnValue(true);

               const result = store.isAuthorizedHoldersStale('iss-1');

               expect(result).toBeTrue();
               expect(storageServiceMock.isStale).toHaveBeenCalledWith('iss-1', 7);
          });

          it('should delegate to storageService.isStale with custom maxAge', () => {
               storageServiceMock.isStale.and.returnValue(false);

               const result = store.isAuthorizedHoldersStale('iss-1', 30);

               expect(result).toBeFalse();
               expect(storageServiceMock.isStale).toHaveBeenCalledWith('iss-1', 30);
          });
     });

     describe('getIssuancesWithAuthorizedHolders', () => {
          it('should return the list of issuance IDs with holders', () => {
               store.setAuthorizedHolders('iss-1', ['rHolder1']);
               store.setAuthorizedHolders('iss-2', ['rHolder2']);

               expect(store.getIssuancesWithAuthorizedHolders()).toEqual(['iss-1', 'iss-2']);
          });

          it('should return an empty array when no holders exist', () => {
               expect(store.getIssuancesWithAuthorizedHolders()).toEqual([]);
          });
     });

     describe('getTotalAuthorizedHoldersCount', () => {
          it('should sum holders across all issuances', () => {
               store.setAuthorizedHolders('iss-1', ['rHolder1', 'rHolder2']);
               store.setAuthorizedHolders('iss-2', ['rHolder3']);

               expect(store.getTotalAuthorizedHoldersCount()).toBe(3);
          });

          it('should return 0 when no holders exist', () => {
               expect(store.getTotalAuthorizedHoldersCount()).toBe(0);
          });
     });
});

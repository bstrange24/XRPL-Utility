import { TestBed } from '@angular/core/testing';
import { DidStoreService, DidState } from './did-store.service';

describe('DidStoreService (signalStore)', () => {
     let store: InstanceType<typeof DidStoreService>;

     beforeEach(() => {
          TestBed.configureTestingModule({});
          store = TestBed.inject(DidStoreService);
     });

     afterEach(() => {
          store.resetAll();
     });

     it('should create', () => {
          expect(store).toBeTruthy();
     });

     // -------------------------
     // initial state
     // -------------------------

     it('should initialize with default state', () => {
          const state = store.getAll();

          expect(state.didData).toBe('');
          expect(state.uriData).toBe('');
          expect(state.didDocumentData).toBe('');
          expect(state.createdDids).toBeFalse();
          expect(state.existingDid).toEqual([]);
          expect(state.regularKeySigningEnabled).toBeFalse();
          expect(state.didFieldsDirty).toBeFalse();
     });

     // -------------------------
     // setField
     // -------------------------

     it('should set a field using setField', () => {
          store.setField('didData', 'did:example:123');
          expect(store.getAll().didData).toBe('did:example:123');
     });

     it('should set boolean fields using setField', () => {
          store.setField('createdDids', true);
          store.setField('regularKeySigningEnabled', true);
          store.setField('didFieldsDirty', true);

          const state = store.getAll();
          expect(state.createdDids).toBeTrue();
          expect(state.regularKeySigningEnabled).toBeTrue();
          expect(state.didFieldsDirty).toBeTrue();
     });

     it('should set array fields using setField', () => {
          const existing = [{ did: 'did:example:1' }, { did: 'did:example:2' }];
          store.setField('existingDid', existing);
          expect(store.getAll().existingDid).toEqual(existing);
     });

     // -------------------------
     // updateField
     // -------------------------

     it('should update a field using updateField (append to array)', () => {
          store.setField('existingDid', ['a', 'b']);
          store.updateField('existingDid', current => [...current, 'c']);
          expect(store.getAll().existingDid).toEqual(['a', 'b', 'c']);
     });

     it('should update a string field using updateField', () => {
          store.setField('uriData', 'initial-uri');
          store.updateField('uriData', current => current + '-updated');
          expect(store.getAll().uriData).toBe('initial-uri-updated');
     });

     it('should update a boolean field using updateField', () => {
          store.setField('didFieldsDirty', false);
          store.updateField('didFieldsDirty', current => !current);
          expect(store.getAll().didFieldsDirty).toBeTrue();
     });

     it('should not mutate unrelated fields when updating one field', () => {
          store.setField('uriData', 'initial-uri');
          store.updateField('uriData', current => current + '-updated');

          const state = store.getAll();
          expect(state.uriData).toBe('initial-uri-updated');
          expect(state.didData).toBe('');
     });

     it('should not break when updater returns the same value', () => {
          store.setField('didData', 'same');
          store.updateField('didData', current => current);
          expect(store.getAll().didData).toBe('same');
     });

     it('should handle empty array updater', () => {
          store.setField('existingDid', []);
          store.updateField('existingDid', current => [...current, 'first']);
          expect(store.getAll().existingDid).toEqual(['first']);
     });

     // -------------------------
     // resetAll
     // -------------------------

     it('should reset all fields using resetAll', () => {
          store.setField('didData', 'temp');
          store.setField('uriData', 'uri');
          store.setField('didDocumentData', 'doc');
          store.setField('createdDids', true);
          store.setField('existingDid', [{ did: 'x' }]);
          store.setField('regularKeySigningEnabled', true);
          store.setField('didFieldsDirty', true);

          store.resetAll();

          const state = store.getAll();
          expect(state.didData).toBe('');
          expect(state.uriData).toBe('');
          expect(state.didDocumentData).toBe('');
          expect(state.createdDids).toBeFalse();
          expect(state.existingDid).toEqual([]);
          expect(state.regularKeySigningEnabled).toBeFalse();
          expect(state.didFieldsDirty).toBeFalse();
     });

     it('should return a fresh array reference after resetAll (structuredClone)', () => {
          store.setField('existingDid', [{ did: 'x' }]);
          const beforeReset = store.getAll().existingDid;

          store.resetAll();
          const afterReset = store.getAll().existingDid;

          expect(afterReset).toEqual([]);
          expect(afterReset).not.toBe(beforeReset);
     });

     it('should allow setting fields again after resetAll', () => {
          store.setField('didData', 'temp');
          store.resetAll();
          store.setField('didData', 'after-reset');
          expect(store.getAll().didData).toBe('after-reset');
     });

     // -------------------------
     // clearDidFields
     // -------------------------

     it('should clear DID-related fields only', () => {
          store.setField('didData', 'abc');
          store.setField('uriData', 'uri');
          store.setField('didDocumentData', 'doc');
          store.setField('createdDids', true);

          store.clearDidFields();

          const state = store.getAll();
          expect(state.didData).toBe('');
          expect(state.uriData).toBe('');
          expect(state.didDocumentData).toBe('');
          expect(state.didFieldsDirty).toBeTrue();

          // untouched fields should remain
          expect(state.createdDids).toBeTrue();
     });

     it('should not touch existingDid, regularKeySigningEnabled, or createdDids in clearDidFields', () => {
          const existing = [{ did: 'did:example:1' }];
          store.setField('existingDid', existing);
          store.setField('regularKeySigningEnabled', true);
          store.setField('createdDids', true);

          store.clearDidFields();

          const state = store.getAll();
          expect(state.existingDid).toEqual(existing);
          expect(state.regularKeySigningEnabled).toBeTrue();
          expect(state.createdDids).toBeTrue();
     });

     it('should set didFieldsDirty to true even if fields were already empty', () => {
          store.clearDidFields();
          expect(store.getAll().didFieldsDirty).toBeTrue();
     });

     it('should be idempotent when called multiple times', () => {
          store.setField('didData', 'abc');
          store.clearDidFields();
          store.clearDidFields();

          const state = store.getAll();
          expect(state.didData).toBe('');
          expect(state.uriData).toBe('');
          expect(state.didDocumentData).toBe('');
          expect(state.didFieldsDirty).toBeTrue();
     });

     // -------------------------
     // getAll snapshot integrity
     // -------------------------

     it('should return full snapshot using getAll', () => {
          store.setField('didData', 'did:test');
          store.setField('regularKeySigningEnabled', true);

          const snapshot = store.getAll();

          expect(snapshot).toEqual(
               jasmine.objectContaining({
                    didData: 'did:test',
                    regularKeySigningEnabled: true,
               })
          );
     });

     it('should include all DidState keys in getAll snapshot', () => {
          const snapshot = store.getAll();
          const expectedKeys: (keyof DidState)[] = ['didData', 'uriData', 'didDocumentData', 'createdDids', 'existingDid', 'regularKeySigningEnabled', 'didFieldsDirty'];

          for (const key of expectedKeys) {
               expect(snapshot[key]).toBeDefined();
          }
     });

     it('should not include store methods in getAll snapshot', () => {
          const snapshot = store.getAll() as any;

          expect(snapshot.setField).toBeUndefined();
          expect(snapshot.updateField).toBeUndefined();
          expect(snapshot.resetAll).toBeUndefined();
          expect(snapshot.clearDidFields).toBeUndefined();
     });
});

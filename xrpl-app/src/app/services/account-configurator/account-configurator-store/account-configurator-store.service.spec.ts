import { TestBed } from '@angular/core/testing';
import { AccountConfiguratorStoreService } from './account-configurator-store.service';
import { UiSignerEntry } from '../../../models/interface-items.model';

describe('AccountConfiguratorStoreService', () => {
     let store: InstanceType<typeof AccountConfiguratorStoreService>;

     const mockSigner: UiSignerEntry = {
          Account: 'rSigner1',
          seed: 'sSeed1',
          SignerWeight: 2,
     };

     const mockSigner2: UiSignerEntry = {
          Account: 'rSigner2',
          seed: 'sSeed2',
          SignerWeight: 3,
     };

     const mockDepositAuthEntry: UiSignerEntry = {
          Account: 'rDepositAuth1',
          seed: '',
          SignerWeight: 1,
     };

     beforeEach(() => {
          TestBed.configureTestingModule({});
          store = TestBed.inject(AccountConfiguratorStoreService);
     });

     afterEach(() => {
          store.resetAll();
     });

     it('should be created', () => {
          expect(store).toBeTruthy();
     });

     describe('initial state', () => {
          it('should have correct default values', () => {
               expect(store.txOptions()).toBeNull();
               expect(store.account()).toBeNull();
               expect(store.accountInfo()).toBe('');
               expect(store.configurationType()).toBeNull();
               expect(store.memoField()).toBe('');
               expect(store.isMemoEnabled()).toBeFalse();
               expect(store.isSimulateEnabled()).toBeFalse();
               expect(store.useMultiSign()).toBeFalse();
               expect(store.multiSignAddress()).toBe('');
               expect(store.multiSignSeeds()).toBe('');
               expect(store.multiSigningEnabled()).toBeFalse();
               expect(store.hasSignerList()).toBeFalse();
               expect(store.signerQuorum()).toBe(1);
               expect(store.signers().length).toBe(1);
               expect(store.signers()[0].Account).toBe('');
               expect(store.depositAuthAddresses().length).toBe(1);
               expect(store.depositAuthAddresses()[0].Account).toBe('');
          });
     });

     describe('setField', () => {
          it('should update string, boolean, and number fields', () => {
               store.setField('memoField', 'test memo');
               store.setField('isMemoEnabled', true);
               store.setField('isSimulateEnabled', true);
               store.setField('useMultiSign', true);
               store.setField('multiSignAddress', 'rMultiSign');
               store.setField('signerQuorum', 5);
               store.setField('tickSize', '10');
               store.setField('transferRate', '0.5');

               expect(store.memoField()).toBe('test memo');
               expect(store.isMemoEnabled()).toBeTrue();
               expect(store.isSimulateEnabled()).toBeTrue();
               expect(store.useMultiSign()).toBeTrue();
               expect(store.multiSignAddress()).toBe('rMultiSign');
               expect(store.signerQuorum()).toBe(5);
               expect(store.tickSize()).toBe('10');
               expect(store.transferRate()).toBe('0.5');
          });
     });

     describe('updateField', () => {
          it('should update numeric field with updater', () => {
               store.setField('signerQuorum', 1);
               store.updateField('signerQuorum', (current: number) => current + 1);
               expect(store.signerQuorum()).toBe(2);
          });

          it('should update string field with updater', () => {
               store.setField('memoField', 'hello');
               store.updateField('memoField', (current: string) => current + ' world');
               expect(store.memoField()).toBe('hello world');
          });
     });

     describe('getAll', () => {
          it('should return a snapshot of the current state', () => {
               store.setField('memoField', 'test');
               store.setField('isMemoEnabled', true);
               store.setField('signerQuorum', 3);

               const state = store.getAll();
               expect(state.memoField).toBe('test');
               expect(state.isMemoEnabled).toBeTrue();
               expect(state.signerQuorum).toBe(3);
          });

          it('should return a new object each time', () => {
               const state1 = store.getAll();
               const state2 = store.getAll();
               expect(state1).not.toBe(state2);
               expect(state1).toEqual(state2);
          });
     });

     describe('resetAll', () => {
          beforeEach(() => {
               store.setField('memoField', 'test');
               store.setField('isMemoEnabled', true);
               store.setField('signerQuorum', 5);
               store.addSigner(mockSigner);
               store.addDepositAuthAddress(mockDepositAuthEntry);
          });

          it('should restore initial state', () => {
               store.resetAll();
               expect(store.memoField()).toBe('');
               expect(store.isMemoEnabled()).toBeFalse();
               expect(store.signerQuorum()).toBe(1);
               expect(store.signers().length).toBe(1);
               expect(store.signers()[0].Account).toBe('');
               expect(store.depositAuthAddresses().length).toBe(1);
               expect(store.depositAuthAddresses()[0].Account).toBe('');
          });
     });

     describe('signers', () => {
          it('should add a signer', () => {
               store.addSigner(mockSigner);
               expect(store.signers().length).toBe(2);
               expect(store.signers()[1]).toEqual(mockSigner);
          });

          it('should add multiple signers', () => {
               store.addSigner(mockSigner);
               store.addSigner(mockSigner2);
               expect(store.signers().length).toBe(3);
          });

          it('should remove a signer by index', () => {
               store.addSigner(mockSigner);
               store.addSigner(mockSigner2);
               store.removeSigner(1);
               expect(store.signers().length).toBe(2);
               expect(store.signers()[1]).toEqual(mockSigner2);
          });

          it('should clear signers back to a single empty entry', () => {
               store.addSigner(mockSigner);
               store.addSigner(mockSigner2);
               store.clearSigners();
               expect(store.signers().length).toBe(1);
               expect(store.signers()[0].Account).toBe('');
               expect(store.signers()[0].seed).toBe('');
               expect(store.signers()[0].SignerWeight).toBe(1);
          });

          it('should update a signer field', () => {
               store.addSigner(mockSigner);
               store.updateSigner(1, 'Account', 'rNewSigner');
               store.updateSigner(1, 'seed', 'sNewSeed');
               store.updateSigner(1, 'SignerWeight', 5);

               expect(store.signers()[1].Account).toBe('rNewSigner');
               expect(store.signers()[1].seed).toBe('sNewSeed');
               expect(store.signers()[1].SignerWeight).toBe(5);
          });
     });

     describe('depositAuthAddresses', () => {
          it('should add a deposit auth address', () => {
               store.addDepositAuthAddress(mockDepositAuthEntry);
               expect(store.depositAuthAddresses().length).toBe(2);
               expect(store.depositAuthAddresses()[1]).toEqual(mockDepositAuthEntry);
          });

          it('should remove a deposit auth address by index', () => {
               store.addDepositAuthAddress(mockDepositAuthEntry);
               store.removeDepositAuthAddress(1);
               expect(store.depositAuthAddresses().length).toBe(1);
          });

          it('should clear deposit auth addresses back to a single empty entry', () => {
               store.addDepositAuthAddress(mockDepositAuthEntry);
               store.clearDepositAuthAddresses();
               expect(store.depositAuthAddresses().length).toBe(1);
               expect(store.depositAuthAddresses()[0].Account).toBe('');
          });

          it('should clear a specific deposit auth address (account field)', () => {
               store.addDepositAuthAddress(mockDepositAuthEntry);
               store.clearDepositAuthAddress(1);
               const entry = store.depositAuthAddresses()[1] as any;
               expect(entry.account).toBe('');
          });

          it('should update a deposit auth address account field', () => {
               store.addDepositAuthAddress(mockDepositAuthEntry);
               store.updateDepositAuthAddress(1, 'account', 'rNewAddress');
               const entry = store.depositAuthAddresses()[1] as any;
               expect(entry.account).toBe('rNewAddress');
          });

          it('should update the default empty entry at index 0', () => {
               store.updateDepositAuthAddress(0, 'account', 'rDefaultUpdated');
               const entry = store.depositAuthAddresses()[0] as any;
               expect(entry.account).toBe('rDefaultUpdated');
          });
     });

     describe('edge cases', () => {
          it('should handle removing the last signer', () => {
               store.clearSigners();
               store.removeSigner(0);
               expect(store.signers().length).toBe(0);
          });

          it('should not throw when updating an out-of-range signer index', () => {
               expect(() => store.updateSigner(99, 'Account', 'rInvalid')).not.toThrow();
          });

          it('should not throw when updating an out-of-range deposit auth index', () => {
               expect(() => store.updateDepositAuthAddress(99, 'account', 'rInvalid')).not.toThrow();
          });

          it('should not throw when clearing an out-of-range deposit auth index', () => {
               expect(() => store.clearDepositAuthAddress(99)).not.toThrow();
          });

          it('should allow adding an empty signer', () => {
               const empty: UiSignerEntry = { Account: '', seed: '', SignerWeight: 0 };
               store.addSigner(empty);
               expect(store.signers().length).toBe(2);
               expect(store.signers()[1].Account).toBe('');
          });
     });
});

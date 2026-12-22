import * as xrpl from 'xrpl';
import { MptConfidentialKeyStoreService } from './mpt-confidential-key-store.service';

describe('MptConfidentialKeyStoreService', () => {
     let service: MptConfidentialKeyStoreService;

     const validPrivateKey = 'A'.repeat(64);
     const validPublicKey = `03${'B'.repeat(64)}`;

     const createKeypair = (privateKey = validPrivateKey, publicKey = validPublicKey): xrpl.ConfidentialKeypair => ({
          privateKey,
          publicKey,
     });

     beforeEach(() => {
          service = new MptConfidentialKeyStoreService();
     });

     describe('generate', () => {
          it('generates and stores a keypair', () => {
               const keypair = service.generate('holder', 'rHolder', 'A1');

               expect(keypair).toBeDefined();
               expect(keypair.privateKey).toMatch(/^[A-Fa-f0-9]{64}$/);
               expect(keypair.publicKey).toMatch(/^0[23][A-Fa-f0-9]{64}$/);
               expect(service.get('holder', 'rHolder', 'A1')).toEqual(keypair);
          });

          it('increments revision when generating a keypair', () => {
               const initialRevision = service.revision();

               service.generate('holder', 'rHolder', 'A1');

               expect(service.revision()).toBe(initialRevision + 1);
          });

          it('generates separate keypairs for different roles', () => {
               const holderKeypair = service.generate('holder', 'rAccount', 'A1');
               const issuerKeypair = service.generate('issuer', 'rAccount', 'A1');
               const auditorKeypair = service.generate('auditor', 'rAccount', 'A1');

               expect(service.get('holder', 'rAccount', 'A1')).toEqual(holderKeypair);
               expect(service.get('issuer', 'rAccount', 'A1')).toEqual(issuerKeypair);
               expect(service.get('auditor', 'rAccount', 'A1')).toEqual(auditorKeypair);

               expect(holderKeypair).not.toEqual(issuerKeypair);
               expect(issuerKeypair).not.toEqual(auditorKeypair);
          });

          it('generates separate keypairs for different accounts', () => {
               const firstKeypair = service.generate('holder', 'rFirst', 'A1');
               const secondKeypair = service.generate('holder', 'rSecond', 'A1');

               expect(service.get('holder', 'rFirst', 'A1')).toEqual(firstKeypair);
               expect(service.get('holder', 'rSecond', 'A1')).toEqual(secondKeypair);
          });

          it('generates separate keypairs for different issuances', () => {
               const firstKeypair = service.generate('holder', 'rHolder', 'A1');
               const secondKeypair = service.generate('holder', 'rHolder', 'A2');

               expect(service.get('holder', 'rHolder', 'A1')).toEqual(firstKeypair);
               expect(service.get('holder', 'rHolder', 'A2')).toEqual(secondKeypair);
          });
     });

     describe('set', () => {
          it('stores a valid keypair', () => {
               const keypair = createKeypair();

               service.set('holder', 'rHolder', 'A1', keypair);

               expect(service.get('holder', 'rHolder', 'A1')).toEqual(keypair);
          });

          it('increments revision when storing a keypair', () => {
               const initialRevision = service.revision();

               service.set('holder', 'rHolder', 'A1', createKeypair());

               expect(service.revision()).toBe(initialRevision + 1);
          });

          it('increments revision when replacing an existing keypair', () => {
               service.set('holder', 'rHolder', 'A1', createKeypair());

               const initialRevision = service.revision();
               const replacement = createKeypair('C'.repeat(64), `02${'D'.repeat(64)}`);

               service.set('holder', 'rHolder', 'A1', replacement);

               expect(service.revision()).toBe(initialRevision + 1);
               expect(service.get('holder', 'rHolder', 'A1')).toEqual(replacement);
          });

          it('stores a copy of the supplied keypair', () => {
               const keypair = createKeypair();

               service.set('holder', 'rHolder', 'A1', keypair);

               expect(service.get('holder', 'rHolder', 'A1')).not.toBe(keypair);
               expect(service.get('holder', 'rHolder', 'A1')).toEqual(keypair);
          });

          it('does not change the stored keypair when the original object is modified', () => {
               const keypair = createKeypair();

               service.set('holder', 'rHolder', 'A1', keypair);

               keypair.privateKey = 'C'.repeat(64);
               keypair.publicKey = `02${'D'.repeat(64)}`;

               expect(service.get('holder', 'rHolder', 'A1')).toEqual({
                    privateKey: validPrivateKey,
                    publicKey: validPublicKey,
               });
          });

          it('rejects a private key shorter than 64 characters', () => {
               expect(() => service.set('holder', 'rHolder', 'A1', createKeypair('A'.repeat(63)))).toThrowError(/Private key must be exactly 64 hexadecimal characters/);
          });

          it('rejects a private key longer than 64 characters', () => {
               expect(() => service.set('holder', 'rHolder', 'A1', createKeypair('A'.repeat(65)))).toThrowError(/Private key must be exactly 64 hexadecimal characters/);
          });

          it('rejects a private key containing non-hexadecimal characters', () => {
               expect(() => service.set('holder', 'rHolder', 'A1', createKeypair('G'.repeat(64)))).toThrowError(/Private key must be exactly 64 hexadecimal characters/);
          });

          it('rejects a private key with a 0x prefix', () => {
               expect(() => service.set('holder', 'rHolder', 'A1', createKeypair(`0x${'A'.repeat(64)}`))).toThrowError(/Private key must be exactly 64 hexadecimal characters/);
          });

          it('rejects a public key shorter than 66 characters', () => {
               expect(() => service.set('holder', 'rHolder', 'A1', createKeypair(validPrivateKey, `03${'B'.repeat(63)}`))).toThrowError(/Public key must be a compressed 33-byte key/);
          });

          it('rejects a public key longer than 66 characters', () => {
               expect(() => service.set('holder', 'rHolder', 'A1', createKeypair(validPrivateKey, `03${'B'.repeat(65)}`))).toThrowError(/Public key must be a compressed 33-byte key/);
          });

          it('rejects a public key with an invalid prefix', () => {
               expect(() => service.set('holder', 'rHolder', 'A1', createKeypair(validPrivateKey, `04${'B'.repeat(64)}`))).toThrowError(/Public key must be a compressed 33-byte key/);
          });

          it('rejects a public key containing non-hexadecimal characters', () => {
               expect(() => service.set('holder', 'rHolder', 'A1', createKeypair(validPrivateKey, `03${'G'.repeat(64)}`))).toThrowError(/Public key must be a compressed 33-byte key/);
          });

          it('does not increment revision when validation fails', () => {
               const initialRevision = service.revision();

               expect(() => service.set('holder', 'rHolder', 'A1', createKeypair('invalid'))).toThrow();

               expect(service.revision()).toBe(initialRevision);
          });
     });

     describe('import', () => {
          it('imports a valid matching keypair and normalizes keys to uppercase', async () => {
               const cryptoMock = {
                    generateBlindingFactor: jasmine.createSpy('generateBlindingFactor').and.resolveTo('blinding-factor'),
                    encryptAmount: jasmine.createSpy('encryptAmount').and.resolveTo('ciphertext'),
                    decryptAmount: jasmine.createSpy('decryptAmount').and.resolveTo(0n),
               };

               spyOn(xrpl, 'loadMptCrypto').and.resolveTo(cryptoMock as any);

               const keypair = createKeypair('a'.repeat(64), `03${'b'.repeat(64)}`);

               const initialRevision = service.revision();

               await service.import('holder', 'rHolder', 'A1', keypair);

               expect(xrpl.loadMptCrypto).toHaveBeenCalled();
               expect(cryptoMock.generateBlindingFactor).toHaveBeenCalled();
               expect(cryptoMock.encryptAmount).toHaveBeenCalledWith(0n, `03${'B'.repeat(64)}`, 'blinding-factor');
               expect(cryptoMock.decryptAmount).toHaveBeenCalledWith('ciphertext', 'A'.repeat(64), 0n);

               expect(service.get('holder', 'rHolder', 'A1')).toEqual({
                    privateKey: 'A'.repeat(64),
                    publicKey: `03${'B'.repeat(64)}`,
               });

               expect(service.revision()).toBe(initialRevision + 1);
          });

          it('imports an already uppercase keypair', async () => {
               const cryptoMock = {
                    generateBlindingFactor: jasmine.createSpy('generateBlindingFactor').and.resolveTo('factor'),
                    encryptAmount: jasmine.createSpy('encryptAmount').and.resolveTo('ciphertext'),
                    decryptAmount: jasmine.createSpy('decryptAmount').and.resolveTo(0n),
               };

               spyOn(xrpl, 'loadMptCrypto').and.resolveTo(cryptoMock as any);

               const keypair = createKeypair();

               await service.import('issuer', 'rIssuer', 'B1', keypair);

               expect(service.get('issuer', 'rIssuer', 'B1')).toEqual(keypair);
          });

          it('rejects an imported private key with invalid formatting', async () => {
               const loadCryptoSpy = spyOn(xrpl, 'loadMptCrypto');

               await expectAsync(service.import('holder', 'rHolder', 'A1', createKeypair('not-hex'))).toBeRejectedWithError(/Private key must be exactly 64 hexadecimal characters/);

               expect(loadCryptoSpy).not.toHaveBeenCalled();
          });

          it('rejects an imported public key with invalid formatting', async () => {
               const loadCryptoSpy = spyOn(xrpl, 'loadMptCrypto');

               await expectAsync(service.import('holder', 'rHolder', 'A1', createKeypair(validPrivateKey, 'not-hex'))).toBeRejectedWithError(/Public key must be a compressed 33-byte key/);

               expect(loadCryptoSpy).not.toHaveBeenCalled();
          });

          it('rejects when loading MPT crypto fails', async () => {
               spyOn(xrpl, 'loadMptCrypto').and.rejectWith(new Error('Crypto unavailable'));

               await expectAsync(service.import('holder', 'rHolder', 'A1', createKeypair())).toBeRejectedWithError('Crypto unavailable');

               expect(service.get('holder', 'rHolder', 'A1')).toBeNull();
               expect(service.revision()).toBe(0);
          });

          it('rejects when generating the blinding factor fails', async () => {
               const cryptoMock = {
                    generateBlindingFactor: jasmine.createSpy('generateBlindingFactor').and.rejectWith(new Error('Blinding factor failed')),
                    encryptAmount: jasmine.createSpy('encryptAmount'),
                    decryptAmount: jasmine.createSpy('decryptAmount'),
               };

               spyOn(xrpl, 'loadMptCrypto').and.resolveTo(cryptoMock as any);

               await expectAsync(service.import('holder', 'rHolder', 'A1', createKeypair())).toBeRejectedWithError('Blinding factor failed');

               expect(cryptoMock.encryptAmount).not.toHaveBeenCalled();
               expect(cryptoMock.decryptAmount).not.toHaveBeenCalled();
               expect(service.get('holder', 'rHolder', 'A1')).toBeNull();
          });

          it('rejects when encryption fails', async () => {
               const cryptoMock = {
                    generateBlindingFactor: jasmine.createSpy('generateBlindingFactor').and.resolveTo('factor'),
                    encryptAmount: jasmine.createSpy('encryptAmount').and.rejectWith(new Error('Encryption failed')),
                    decryptAmount: jasmine.createSpy('decryptAmount'),
               };

               spyOn(xrpl, 'loadMptCrypto').and.resolveTo(cryptoMock as any);

               await expectAsync(service.import('holder', 'rHolder', 'A1', createKeypair())).toBeRejectedWithError('Encryption failed');

               expect(cryptoMock.decryptAmount).not.toHaveBeenCalled();
               expect(service.get('holder', 'rHolder', 'A1')).toBeNull();
          });

          it('rejects when decryption fails', async () => {
               const cryptoMock = {
                    generateBlindingFactor: jasmine.createSpy('generateBlindingFactor').and.resolveTo('factor'),
                    encryptAmount: jasmine.createSpy('encryptAmount').and.resolveTo('ciphertext'),
                    decryptAmount: jasmine.createSpy('decryptAmount').and.rejectWith(new Error('Decryption failed')),
               };

               spyOn(xrpl, 'loadMptCrypto').and.resolveTo(cryptoMock as any);

               await expectAsync(service.import('holder', 'rHolder', 'A1', createKeypair())).toBeRejectedWithError('Decryption failed');

               expect(service.get('holder', 'rHolder', 'A1')).toBeNull();
          });

          it('rejects when the imported public and private keys do not match', async () => {
               const cryptoMock = {
                    generateBlindingFactor: jasmine.createSpy('generateBlindingFactor').and.resolveTo('factor'),
                    encryptAmount: jasmine.createSpy('encryptAmount').and.resolveTo('ciphertext'),
                    decryptAmount: jasmine.createSpy('decryptAmount').and.resolveTo(1n),
               };

               spyOn(xrpl, 'loadMptCrypto').and.resolveTo(cryptoMock as any);

               await expectAsync(service.import('holder', 'rHolder', 'A1', createKeypair())).toBeRejectedWithError('The imported confidential public and private keys do not match.');

               expect(service.get('holder', 'rHolder', 'A1')).toBeNull();
               expect(service.revision()).toBe(0);
          });

          it('does not overwrite an existing keypair when an import fails', async () => {
               const existingKeypair = createKeypair();
               service.set('holder', 'rHolder', 'A1', existingKeypair);

               const initialRevision = service.revision();

               const cryptoMock = {
                    generateBlindingFactor: jasmine.createSpy('generateBlindingFactor').and.resolveTo('factor'),
                    encryptAmount: jasmine.createSpy('encryptAmount').and.resolveTo('ciphertext'),
                    decryptAmount: jasmine.createSpy('decryptAmount').and.resolveTo(1n),
               };

               spyOn(xrpl, 'loadMptCrypto').and.resolveTo(cryptoMock as any);

               await expectAsync(service.import('holder', 'rHolder', 'A1', createKeypair('C'.repeat(64), `02${'D'.repeat(64)}`))).toBeRejected();

               expect(service.get('holder', 'rHolder', 'A1')).toEqual(existingKeypair);
               expect(service.revision()).toBe(initialRevision);
          });
     });

     describe('get', () => {
          it('returns null when no keypair exists', () => {
               expect(service.get('holder', 'rHolder', 'A1')).toBeNull();
          });

          it('returns the stored keypair', () => {
               const keypair = createKeypair();

               service.set('holder', 'rHolder', 'A1', keypair);

               expect(service.get('holder', 'rHolder', 'A1')).toEqual(keypair);
          });

          it('uses case-insensitive issuance IDs', () => {
               const keypair = createKeypair();

               service.set('holder', 'rHolder', 'a1', keypair);

               expect(service.get('holder', 'rHolder', 'A1')).toEqual(keypair);
               expect(service.get('holder', 'rHolder', 'a1')).toEqual(keypair);
          });

          it('keeps account matching case-sensitive', () => {
               service.set('holder', 'rHolder', 'A1', createKeypair());

               expect(service.get('holder', 'rholder', 'A1')).toBeNull();
          });

          it('keeps role matching distinct', () => {
               service.set('holder', 'rHolder', 'A1', createKeypair());

               expect(service.get('issuer', 'rHolder', 'A1')).toBeNull();
               expect(service.get('auditor', 'rHolder', 'A1')).toBeNull();
          });

          it('tracks the revision signal when read', () => {
               service.set('holder', 'rHolder', 'A1', createKeypair());

               const initialRevision = service.revision();

               service.get('holder', 'rHolder', 'A1');

               expect(service.revision()).toBe(initialRevision);
          });
     });

     describe('clear', () => {
          it('removes an existing keypair', () => {
               service.set('holder', 'rHolder', 'A1', createKeypair());

               service.clear('holder', 'rHolder', 'A1');

               expect(service.get('holder', 'rHolder', 'A1')).toBeNull();
          });

          it('increments revision when an existing keypair is removed', () => {
               service.set('holder', 'rHolder', 'A1', createKeypair());

               const initialRevision = service.revision();

               service.clear('holder', 'rHolder', 'A1');

               expect(service.revision()).toBe(initialRevision + 1);
          });

          it('does not increment revision when clearing a nonexistent keypair', () => {
               const initialRevision = service.revision();

               service.clear('holder', 'rHolder', 'A1');

               expect(service.revision()).toBe(initialRevision);
          });

          it('does not remove keypairs belonging to another role', () => {
               const holderKeypair = createKeypair();
               const issuerKeypair = createKeypair('C'.repeat(64), `02${'D'.repeat(64)}`);

               service.set('holder', 'rHolder', 'A1', holderKeypair);
               service.set('issuer', 'rHolder', 'A1', issuerKeypair);

               service.clear('holder', 'rHolder', 'A1');

               expect(service.get('holder', 'rHolder', 'A1')).toBeNull();
               expect(service.get('issuer', 'rHolder', 'A1')).toEqual(issuerKeypair);
          });

          it('does not remove keypairs belonging to another account', () => {
               const firstKeypair = createKeypair();
               const secondKeypair = createKeypair('C'.repeat(64), `02${'D'.repeat(64)}`);

               service.set('holder', 'rFirst', 'A1', firstKeypair);
               service.set('holder', 'rSecond', 'A1', secondKeypair);

               service.clear('holder', 'rFirst', 'A1');

               expect(service.get('holder', 'rFirst', 'A1')).toBeNull();
               expect(service.get('holder', 'rSecond', 'A1')).toEqual(secondKeypair);
          });

          it('does not remove keypairs belonging to another issuance', () => {
               const firstKeypair = createKeypair();
               const secondKeypair = createKeypair('C'.repeat(64), `02${'D'.repeat(64)}`);

               service.set('holder', 'rHolder', 'A1', firstKeypair);
               service.set('holder', 'rHolder', 'A2', secondKeypair);

               service.clear('holder', 'rHolder', 'A1');

               expect(service.get('holder', 'rHolder', 'A1')).toBeNull();
               expect(service.get('holder', 'rHolder', 'A2')).toEqual(secondKeypair);
          });

          it('matches issuance IDs case-insensitively when clearing', () => {
               service.set('holder', 'rHolder', 'a1', createKeypair());

               service.clear('holder', 'rHolder', 'A1');

               expect(service.get('holder', 'rHolder', 'a1')).toBeNull();
          });
     });

     describe('revision', () => {
          it('starts at zero', () => {
               expect(service.revision()).toBe(0);
          });

          it('increments once for each successful set operation', () => {
               service.set('holder', 'rHolder', 'A1', createKeypair());
               service.set('issuer', 'rIssuer', 'A1', createKeypair());
               service.set('auditor', 'rAuditor', 'A1', createKeypair());

               expect(service.revision()).toBe(3);
          });

          it('increments once for each successful clear operation', () => {
               service.set('holder', 'rHolder', 'A1', createKeypair());
               service.set('issuer', 'rIssuer', 'A1', createKeypair());

               service.clear('holder', 'rHolder', 'A1');
               service.clear('issuer', 'rIssuer', 'A1');

               expect(service.revision()).toBe(4);
          });
     });
});

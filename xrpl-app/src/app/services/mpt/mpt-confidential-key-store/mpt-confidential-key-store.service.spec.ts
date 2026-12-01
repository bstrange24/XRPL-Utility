import { MptConfidentialKeyStoreService } from './mpt-confidential-key-store.service';

describe('MptConfidentialKeyStoreService', () => {
     let service: MptConfidentialKeyStoreService;

     beforeEach(() => {
          service = new MptConfidentialKeyStoreService();
     });

     it('keeps generated keys isolated by role, account, and issuance', () => {
          const holderKeypair = service.generate('holder', 'rHolder', 'A1');
          const issuerKeypair = service.generate('issuer', 'rIssuer', 'A1');

          expect(service.get('holder', 'rHolder', 'A1')).toEqual(holderKeypair);
          expect(service.get('issuer', 'rHolder', 'A1')).toBeNull();
          expect(service.get('issuer', 'rIssuer', 'A1')).toEqual(issuerKeypair);

          service.clear('holder', 'rHolder', 'A1');
          expect(service.get('holder', 'rHolder', 'A1')).toBeNull();
          expect(service.get('issuer', 'rIssuer', 'A1')).toEqual(issuerKeypair);
     });

     it('reports malformed imported private keys without exposing key material', async () => {
          await expectAsync(service.import('holder', 'rHolder', 'A1', { privateKey: 'not-hex', publicKey: '03' + 'A'.repeat(64) }))
               .toBeRejectedWithError(/Private key must be exactly 64 hexadecimal characters/);
     });

     it('reports malformed imported public keys without exposing key material', async () => {
          await expectAsync(service.import('holder', 'rHolder', 'A1', { privateKey: 'A'.repeat(64), publicKey: 'not-hex' }))
               .toBeRejectedWithError(/Public key must be a compressed 33-byte key/);
     });
});

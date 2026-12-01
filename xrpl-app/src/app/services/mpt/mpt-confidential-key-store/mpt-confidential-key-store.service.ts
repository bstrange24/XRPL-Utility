import { Injectable, signal } from '@angular/core';
import * as xrpl from 'xrpl';

export type ConfidentialMptKeyRole = 'holder' | 'issuer' | 'auditor';

@Injectable({ providedIn: 'root' })
export class MptConfidentialKeyStoreService {
     private readonly keypairs = new Map<string, xrpl.ConfidentialKeypair>();
     readonly revision = signal(0);

     generate(role: ConfidentialMptKeyRole, account: string, issuanceId: string): xrpl.ConfidentialKeypair {
          const keypair = xrpl.deriveConfidentialKeypair();
          this.set(role, account, issuanceId, keypair);
          return keypair;
     }

     set(role: ConfidentialMptKeyRole, account: string, issuanceId: string, keypair: xrpl.ConfidentialKeypair): void {
          this.validateKeypairFormat(keypair);
          this.keypairs.set(this.key(role, account, issuanceId), { ...keypair });
          this.revision.update(value => value + 1);
     }

     async import(role: ConfidentialMptKeyRole, account: string, issuanceId: string, keypair: xrpl.ConfidentialKeypair): Promise<void> {
          this.validateKeypairFormat(keypair);

          const crypto = await xrpl.loadMptCrypto();
          const normalized = {
               privateKey: keypair.privateKey.toUpperCase(),
               publicKey: keypair.publicKey.toUpperCase(),
          };
          const blindingFactor = await crypto.generateBlindingFactor();
          const ciphertext = await crypto.encryptAmount(0n, normalized.publicKey, blindingFactor);
          const decrypted = await crypto.decryptAmount(ciphertext, normalized.privateKey, 0n);
          if (decrypted !== 0n) throw new Error('The imported confidential public and private keys do not match.');

          this.set(role, account, issuanceId, normalized);
     }

     get(role: ConfidentialMptKeyRole, account: string, issuanceId: string): xrpl.ConfidentialKeypair | null {
          this.revision();
          return this.keypairs.get(this.key(role, account, issuanceId)) ?? null;
     }

     clear(role: ConfidentialMptKeyRole, account: string, issuanceId: string): void {
          if (this.keypairs.delete(this.key(role, account, issuanceId))) {
               this.revision.update(value => value + 1);
          }
     }

     private validateKeypairFormat(keypair: xrpl.ConfidentialKeypair): void {
          if (!/^[A-Fa-f0-9]{64}$/.test(keypair.privateKey)) {
               throw new Error('Private key must be exactly 64 hexadecimal characters (32 bytes), without a 0x prefix.');
          }
          if (!/^0[23][A-Fa-f0-9]{64}$/.test(keypair.publicKey)) {
               throw new Error('Public key must be a compressed 33-byte key: 66 hexadecimal characters starting with 02 or 03.');
          }
     }

     private key(role: ConfidentialMptKeyRole, account: string, issuanceId: string): string {
          return `${role}:${account}:${issuanceId.toUpperCase()}`;
     }
}

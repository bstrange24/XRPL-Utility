import { computed, inject, Injectable } from '@angular/core';
import { SignTransationStoreService } from '../../../sign-transactions/sign-transaction-store/sign-transation-store.service';
import { ToastService } from '../../../utils/toast/toast.service';
import { AppConstants } from '../../../../core/app.constants';
import * as xrpl from 'xrpl';

@Injectable({
     providedIn: 'root',
})
export class SignTransactionValidatorService {
     public readonly signTransationStoreService = inject(SignTransationStoreService);
     public readonly toastService = inject(ToastService);

     isValidBlob(blob: string): boolean {
          if (!blob) return false;
          const trimmed = blob.trim();
          return /^[0-9a-fA-F]+$/.test(trimmed) && trimmed.length >= 64 && trimmed.length < 100000;
     }

     blobDecodes(blob: string): boolean {
          if (!this.isValidBlob(blob)) return false;
          try {
               xrpl.decode(blob.trim());
               return true;
          } catch {
               return false;
          }
     }

     transactionJsonIsValid(txJson: string): boolean {
          if (!txJson?.trim()) return false;
          try {
               const tx = JSON.parse(txJson);
               if (!tx || typeof tx !== 'object' || Array.isArray(tx)) return false;
               if (typeof tx.TransactionType !== 'string' || !tx.TransactionType.trim()) return false;
               if (typeof tx.Account !== 'string' || !xrpl.isValidAddress(tx.Account)) return false;
               if (tx.Sequence !== undefined && (!Number.isInteger(tx.Sequence) || tx.Sequence < 0)) return false;
               if (tx.TicketSequence !== undefined && (!Number.isInteger(tx.TicketSequence) || tx.TicketSequence < 1)) return false;
               if (tx.LastLedgerSequence !== undefined && (!Number.isInteger(tx.LastLedgerSequence) || tx.LastLedgerSequence < 1)) return false;
               return true;
          } catch {
               return false;
          }
     }

     signedBlobMatchesJson(blob: string, txJson: string): boolean {
          if (!this.blobDecodes(blob) || !txJson?.trim()) return false;
          try {
               const signed = xrpl.decode(blob.trim()) as Record<string, unknown>;
               const unsigned = JSON.parse(txJson) as Record<string, unknown>;
               for (const field of ['TxnSignature', 'Signers', 'SigningPubKey', 'hash', 'date', 'Fee', 'Sequence', 'TicketSequence', 'LastLedgerSequence']) {
                    delete signed[field];
                    delete unsigned[field];
               }

               if (signed['Flags'] === 0 && unsigned['Flags'] === undefined) {
                    delete signed['Flags'];
               }

               if (unsigned['TransactionType'] === 'Payment' && typeof unsigned['Amount'] === 'string' && /^-?\d+(?:\.\d+)?$/.test(unsigned['Amount'])) {
                    try {
                         unsigned['Amount'] = xrpl.xrpToDrops(unsigned['Amount']);
                    } catch {
                         // Leave the original value for comparison if XRPL conversion fails.
                    }
               }

               const normalize = (value: unknown): unknown => {
                    if (Array.isArray(value)) return value.map(normalize);
                    if (value && typeof value === 'object') {
                         const result: Record<string, unknown> = {};
                         Object.keys(value as Record<string, unknown>).sort().forEach(key => {
                              result[key] = normalize((value as Record<string, unknown>)[key]);
                         });
                         return result;
                    }
                    return value;
               };

               return JSON.stringify(normalize(signed)) === JSON.stringify(normalize(unsigned));
          } catch {
               return false;
          }
     }

     validateBlob() {
          const blob = this.signTransationStoreService.outputField();
          if (!blob) {
               this.toastService.warn('No signed transaction blob to validate', AppConstants.TOAST.WARN);
               return;
          }

          // Basic validation for XRPL transaction blob
          const trimmed = blob.trim();
          if (trimmed.length === 0) {
               this.toastService.error('Blob is empty', AppConstants.TOAST.ERROR);
          } else if (!/^[0-9a-fA-F]+$/.test(trimmed)) {
               this.toastService.warn('Blob contains non-hex characters. This may not be a valid XRPL transaction blob.', AppConstants.TOAST.WARN);
          } else if (trimmed.length < 64) {
               this.toastService.warn('Blob seems too short for a valid XRPL transaction', AppConstants.TOAST.WARN);
          } else {
               this.toastService.success('Blob format looks valid', AppConstants.TOAST.SUCCESS);
          }
     }

     jsonIsValid = computed(() => {
          const txJson = this.signTransationStoreService.txJson();
          const error = this.signTransationStoreService.jsonEditorError();

          if (!txJson.trim()) return false;
          return (!error || error.trim().length === 0) && this.transactionJsonIsValid(txJson);
     });
}

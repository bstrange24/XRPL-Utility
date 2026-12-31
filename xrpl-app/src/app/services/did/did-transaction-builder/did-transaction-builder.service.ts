import { inject, Injectable } from '@angular/core';
import { AppConstants } from '../../../core/app.constants';
import { PrepareTxEnvironmentResult } from '../../transaction-environment/tx-environment.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import * as xrpl from 'xrpl';
import didSchema from '../../../components/did/did-schema.json';
import { DidUtilService } from '../did-util/did-util.service';

@Injectable({
     providedIn: 'root',
})
export class DidTransactionBuilderService {
     public readonly utilsService = inject(UtilsService);
     public readonly didUtilService = inject(DidUtilService);

     buildDidSetTransaction(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult, did: any): xrpl.DIDSet {
          const tx: xrpl.DIDSet = {
               TransactionType: 'DIDSet',
               Account: wallet.classicAddress,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };

          if (did.didDocumentData?.trim()) tx.DIDDocument = this.didUtilService.jsonToHex(did.didDocumentData.trim());
          if (did.uriData?.trim()) tx.URI = this.didUtilService.jsonToHex(did.uriData.trim());
          if (did.didData?.trim()) {
               const result = this.didUtilService.validateAndConvertDidJson(did.didData.trim(), didSchema);
               if (!result.success) throw new Error(result.errors ?? 'Invalid DID data');
               tx.Data = result.hexData;
          }

          // On an existing DID, a field left out of DIDSet keeps its old value.
          // Send an empty string for a field the user cleared so the ledger removes it.
          const existing = Array.isArray(did.existingDid) ? did.existingDid[0] : undefined;
          if (existing) {
               const hadValue = (value: any) => !!value && value !== 'N/A';
               if (!did.didDocumentData?.trim() && hadValue(existing.DIDDocument)) tx.DIDDocument = '';
               if (!did.uriData?.trim() && hadValue(existing.URI)) tx.URI = '';
               if (!did.didData?.trim() && hadValue(existing.Data)) tx.Data = '';
          }

          return tx;
     }

     buildDidDeleteTransaction(wallet: xrpl.Wallet, env: PrepareTxEnvironmentResult): xrpl.DIDDelete {
          const tx: xrpl.DIDDelete = {
               TransactionType: 'DIDDelete',
               Account: wallet.classicAddress,
               Fee: env.fee,
               LastLedgerSequence: env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
          };
          return tx;
     }
}

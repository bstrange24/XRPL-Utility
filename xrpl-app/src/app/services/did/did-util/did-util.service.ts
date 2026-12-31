import { computed, inject, Injectable } from '@angular/core';
import * as xrpl from 'xrpl';
import { UtilsService } from '../../utils/util-service/utils.service';
import { CopyUtilService } from '../../utils/copy-util/copy-util.service';
import { DownloadUtilService } from '../../utils/download-util/download-util.service';
import { ToastService } from '../../utils/toast/toast.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { PerformanceBaseComponent } from '../../../components/shared/performance-base/performance-base.component';
import { DidStoreService } from '../did-store/did-store.service';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { DidValidationResult } from '../../../components/did/constants/did.types';
import { LogServiceService } from '../../shared/log-service/log-service.service';

const didValidatorCache = new WeakMap<object, (data: unknown) => boolean>();

@Injectable({
     providedIn: 'root',
})
export class DidUtilService extends PerformanceBaseComponent {
     public readonly utilsService = inject(UtilsService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly copyUtilService = inject(CopyUtilService);
     public readonly toastService = inject(ToastService);
     public readonly didStoreService = inject(DidStoreService);
     public readonly logService = inject(LogServiceService);

     constructor() {
          super();
     }

     getExistingDid(checkObjects: xrpl.AccountObjectsResponse) {
          const accountObjects = checkObjects?.result?.account_objects ?? [];
          const mapped = accountObjects
               .filter((obj: any) => obj.LedgerEntryType === 'DID')
               .map((obj: any) => {
                    return {
                         index: obj.index,
                         DIDDocument: obj.DIDDocument ? Buffer.from(obj.DIDDocument, 'hex').toString('utf8') : 'N/A',
                         Data: obj.Data ? Buffer.from(obj.Data, 'hex').toString('utf8') : 'N/A',
                         URI: obj.URI ? Buffer.from(obj.URI, 'hex').toString('utf8') : 'N/A',
                    };
               })
               .sort((a, b) => a.index.localeCompare(b.index));
          this.didStoreService.setField('existingDid', mapped);

          if (!(this.didStoreService as any).didFieldsDirty?.()) {
               if (mapped.length === 0) {
                    this.didStoreService.setField('didDocumentData', '');
                    this.didStoreService.setField('uriData', '');
                    this.didStoreService.setField('didData', '');
               }
               if (mapped.length === 1) {
               this.didStoreService.setField('didDocumentData', mapped[0].DIDDocument === 'N/A' ? '' : this.prettyJson(mapped[0].DIDDocument));
               this.didStoreService.setField('uriData', mapped[0].URI === 'N/A' ? '' : this.prettyJson(mapped[0].URI));
               this.didStoreService.setField('didData', mapped[0].Data === 'N/A' ? '' : this.prettyJson(mapped[0].Data));
               }
          }
          this.logService.logObjects('existingDid', mapped);
     }

     private prettyJson(value: string): string {
          try {
               return JSON.stringify(JSON.parse(value), null, 2);
          } catch {
               return value;
          }
     }

     onDidDataChange(newValue: string) {
          this.didStoreService.setField('didData', newValue);
          this.didStoreService.setField('didFieldsDirty', true);
     }

     onUriDataChange(newValue: string) {
          this.didStoreService.setField('uriData', newValue);
          this.didStoreService.setField('didFieldsDirty', true);
     }

     onDidDocumentDataChange(newValue: string) {
          this.didStoreService.setField('didDocumentData', newValue);
          this.didStoreService.setField('didFieldsDirty', true);
     }

     clearJsonField(field: 'document' | 'uri' | 'data') {
          if (field === 'document') this.didStoreService.setField('didDocumentData', '');
          if (field === 'uri') this.didStoreService.setField('uriData', '');
          if (field === 'data') this.didStoreService.setField('didData', '');
          this.didStoreService.setField('didFieldsDirty', true);
     }

     loadExampleData() {
          const address = this.walletManagerService.getSelectedWallet?.()?.classicAddress
               || this.walletManagerService.walletVm?.()?.address
               || 'rExampleAccount';
          const didId = `did:xrpl:${address}`;

          this.didStoreService.setField(
               'didDocumentData',
               JSON.stringify(
                    {
                         '@context': 'https://www.w3.org/ns/did/v1',
                         id: didId,
                         authentication: [`${didId}#key-1`],
                    },
                    undefined,
                    2
               )
          );
          this.didStoreService.setField('uriData', JSON.stringify({ ipfs: '//bafybeiexamplehash' }, undefined, 2));
          this.didStoreService.setField(
               'didData',
               JSON.stringify(
                    {
                         '@context': 'https://www.w3.org/ns/did/v1',
                         id: didId,
                         authentication: [`${didId}#key-1`],
                    },
                    undefined,
                    2
               )
          );
          this.didStoreService.setField('didFieldsDirty', true);
     }

     private buildTxLabel(defaultText: string) {
          return computed(() => {
               const step = this.txUiService.currentStep();
               if (step === 'idle') return defaultText;
               return this.txUiService.stepMessage();
          });
     }

     readonly setDidButtonLabel = this.buildTxLabel('Set DID');
     readonly deleteDidButtonLabel = this.buildTxLabel('Delete DID');

     validateAndConvertDidJson(didJsonString: string, didSchema: object): DidValidationResult {
          const ajv = new Ajv({ allErrors: true });
          addFormats(ajv);
          let validate = didValidatorCache.get(didSchema) as any;
          if (!validate) {
               validate = ajv.compile(didSchema);
               didValidatorCache.set(didSchema, validate);
          }

          try {
               const parsed = JSON.parse(didJsonString);

               // Handle array of documents or single document
               if (Array.isArray(parsed)) {
                    for (let i = 0; i < parsed.length; i++) {
                         const doc = parsed[i];
                         const valid = validate(doc);
                         if (!valid) {
                              console.error(`Document ${i} invalid:`, validate.errors);
                              return { success: false, errors: `Document ${i} invalid: ${JSON.stringify(validate.errors)}` };
                         }
                    }
               } else {
                    const valid = validate(parsed);
                    if (!valid) {
                         console.error('DID JSON invalid:', validate.errors);
                         return { success: false, errors: `DID JSON invalid: ${JSON.stringify(validate.errors)}` };
                    }
               }

               // Convert JSON to hex
               const didDataHex = this.jsonToHex(parsed as object);
               return { success: true, hexData: didDataHex };
          } catch (e: any) {
               console.error('Invalid JSON:', e.message);
               return { success: false, errors: `Invalid JSON: ${e.message}` };
          }
     }

     jsonToHex(obj: string | object): string {
          const str = typeof obj === 'string' ? obj : JSON.stringify(obj);
          return Buffer.from(str, 'utf8').toString('hex');
     }

     validateDidSetFields(did: { didDocumentData?: string; uriData?: string; didData?: string }, didSchema: object): DidValidationResult {
          const fields = [did.didDocumentData, did.uriData, did.didData];
          const present = fields.some(value => !!value?.trim());
          if (!present) return { success: false, errors: 'Enter at least one DID field.' };

          // The URI field holds arbitrary text, so only the DID Document must be a JSON object.
          for (const [value, name] of [
               [did.didDocumentData, 'DID Document'],
          ] as const) {
               if (!value?.trim()) continue;
               if (new TextEncoder().encode(value).length > 256) {
                    return { success: false, errors: `${name} exceeds the 256-byte limit.` };
               }
               try {
                    const parsed = JSON.parse(value);
                    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
                         return { success: false, errors: `${name} must be a JSON object.` };
                    }
               } catch (error: any) {
                    return { success: false, errors: `Invalid JSON in ${name}: ${error.message}` };
               }
          }

          if (did.uriData?.trim() && new TextEncoder().encode(did.uriData).length > 256) {
               return { success: false, errors: 'URI exceeds the 256-byte limit.' };
          }

          if (did.didData?.trim()) {
               if (new TextEncoder().encode(did.didData).length > 256) {
                    return { success: false, errors: 'DID Data exceeds the 256-byte limit.' };
               }
               return this.validateAndConvertDidJson(did.didData, didSchema);
          }

          return { success: true };
     }

     hexTojson(obj: string | object): string {
          const str = typeof obj === 'string' ? obj : JSON.stringify(obj);
          return Buffer.from(str, 'hex').toString('utf8');
     }
}

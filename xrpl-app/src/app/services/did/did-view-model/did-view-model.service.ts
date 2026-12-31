import { computed, inject, Injectable, signal } from '@angular/core';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { DidStoreService } from '../did-store/did-store.service';
import didSchema from '../../../components/did/did-schema.json';
import { UtilsService } from '../../utils/util-service/utils.service';
import { JsonEditorComponent } from '../../../components/shared/json-editor/json-editor.component';
import { DidInfoData, DidTab } from '../../../components/did/constants/did.types';
import { DidUtilService } from '../did-util/did-util.service';

@Injectable({ providedIn: 'root' })
export class DidViewModelService {
     activeTab = signal<DidTab>('setDid');

     private readonly didDataEditor = signal<JsonEditorComponent | null>(null);
     private readonly didDocumentEditor = signal<JsonEditorComponent | null>(null);
     private readonly uriDataEditor = signal<JsonEditorComponent | null>(null);

     public readonly didStore = inject(DidStoreService);
     public readonly walletManager = inject(WalletManagerService);
     public readonly utilsService = inject(UtilsService);
     public readonly didUtilService = inject(DidUtilService);
     public readonly didStoreService = inject(DidStoreService);

     constructor() {}

     // Current wallet
     currentWallet = computed(() => this.walletManager.walletVm());

     // Info data for template
     infoData = computed<DidInfoData | null>(() => {
          const wallet = this.currentWallet();
          if (!wallet?.address) return null;

          const dids = this.didStore.existingDid();
          return {
               walletName: wallet.name || 'Selected wallet',
               mode: this.activeTab(),
               didCount: dids.length,
               existingDid: dids,
          };
     });

     // Button labels and classes
     actionButtonLabel = computed(() => {
          switch (this.activeTab()) {
               case 'setDid':
                    return 'Set DID';
               case 'deleteDid':
                    return 'Delete DID';
          }
     });

     actionButtonClass = computed(() => {
          switch (this.activeTab()) {
               case 'setDid':
                    return 'btn-primary-blue';
               case 'deleteDid':
                    return 'btn-primary-red';
          }
     });

     // Byte length computations
     didDataByteLength = computed(() => {
          const meta = this.didStore.didData().trim();
          if (!meta) return 0;
          return new TextEncoder().encode(meta).length;
     });

     uriDataByteLength = computed(() => {
          const meta = this.didStore.uriData().trim();
          if (!meta) return 0;
          return new TextEncoder().encode(meta).length;
     });

     didDocumentDataByteLength = computed(() => {
          const meta = this.didStore.didDocumentData().trim();
          if (!meta) return 0;
          return new TextEncoder().encode(meta).length;
     });

     // Validation flags
     didDataIsValid = computed(() => {
          return this.didDataByteLength() <= 256;
     });

     uriDataIsValid = computed(() => {
          return this.uriDataByteLength() <= 256;
     });

     didDocumentDataIsValid = computed(() => {
          return this.didDocumentDataByteLength() <= 256;
     });

     hasDidDataJsonError = computed(() => {
          const editor = this.didDataEditor();
          if (!editor) return false;
          const error = editor.jsonError();
          return !!error && error.trim().length > 0;
     });

     hasDidDocumentJsonError = computed(() => {
          const editor = this.didDocumentEditor();
          if (!editor) return false;
          const error = editor.jsonError();
          return !!error && error.trim().length > 0;
     });

     hasUriDataJsonError = computed(() => {
          const editor = this.uriDataEditor();
          if (!editor) return false;
          const error = editor.jsonError();
          return !!error && error.trim().length > 0;
     });

     hasJsonSyntaxError = computed(() => {
          return this.hasDidDataJsonError() || this.hasDidDocumentJsonError() || this.hasUriDataJsonError();
     });

     validDidSchema = computed(() => {
          const didData = this.didStore.didData();
          if (!didData.trim() || this.hasDidDataJsonError()) return false;

          const result = this.didUtilService.validateAndConvertDidJson(didData, didSchema);
          return result.success;
     });

     fieldValidation = computed(() => {
          const didDocument = this.didStore.didDocumentData();
          const uri = this.didStore.uriData();
          const didData = this.didStore.didData();

          const parseObject = (value: string): { valid: boolean; byteLength: number } => {
               const byteLength = value.trim() ? new TextEncoder().encode(value).length : 0;
               if (!value.trim()) return { valid: false, byteLength };
               try {
                    const parsed = JSON.parse(value);
                    return { valid: typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed), byteLength };
               } catch {
                    return { valid: false, byteLength };
               }
          };

          // The DID URI field holds arbitrary text, such as https://example.com/did.json, so plain text is valid.
          const parseUri = (value: string): { valid: boolean; byteLength: number } => {
               const byteLength = value.trim() ? new TextEncoder().encode(value).length : 0;
               return { valid: byteLength > 0, byteLength };
          };

          return {
               didDocument: parseObject(didDocument),
               uri: parseUri(uri),
               didData: parseObject(didData),
               didDataSchemaValid: this.validDidSchema(),
               syntaxValid: !this.hasJsonSyntaxError(),
          };
     });

     isDidDataValid = computed(() => {
          return this.didDataIsValid() && !this.hasDidDataJsonError() && this.validDidSchema();
     });

     isDidDocumentValid = computed(() => {
          return this.didDocumentDataIsValid() && !this.hasDidDocumentJsonError();
     });

     isUriDataValid = computed(() => {
          return this.uriDataIsValid() && !this.hasUriDataJsonError();
     });

     allFieldsValid = computed(() => {
          const validation = this.fieldValidation();
          const values = [validation.didDocument, validation.uri, validation.didData];
          if (!values.some(value => value.byteLength > 0)) return false;
          // The URI editor reports plain-text URIs as invalid JSON, so only the document and data editors block submission.
          if (this.hasDidDataJsonError() || this.hasDidDocumentJsonError()) return false;
          if (values.some(value => value.byteLength > 256)) return false;

          const didDocumentPresent = validation.didDocument.byteLength > 0;
          const uriPresent = validation.uri.byteLength > 0;
          const didDataPresent = validation.didData.byteLength > 0;

          if (didDocumentPresent && !validation.didDocument.valid) return false;
          if (uriPresent && !validation.uri.valid) return false;
          if (didDataPresent && (!validation.didData.valid || !validation.didDataSchemaValid)) return false;

          return true;
     });

     setDidDataEditor(editor: JsonEditorComponent) {
          this.didDataEditor.set(editor);
     }

     setDidDocumentEditor(editor: JsonEditorComponent) {
          this.didDocumentEditor.set(editor);
     }

     setUriDataEditor(editor: JsonEditorComponent) {
          this.uriDataEditor.set(editor);
     }

     getJsonObjectError = (value: string | null | undefined, fieldName: string = 'Data'): string => {
          if (!value || value.trim() === '') return '';

          try {
               const parsed = JSON.parse(value);

               if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
                    return `${fieldName} must be a valid JSON object (not an array or primitive value).`;
               }

               return ''; // valid
          } catch (error: any) {
               console.error(`JSON syntax error in ${fieldName}:`, error);
               return `Invalid JSON format in ${fieldName}. Please check your syntax.`;
          }
     };
}

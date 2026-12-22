import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import * as xrpl from 'xrpl';

import { MptConfidentialComponent } from './mpt-confidential.component';
import { MptConfidentialKeyStoreService } from '../../../../services/mpt/mpt-confidential-key-store/mpt-confidential-key-store.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptTransactionViewModelService } from '../../../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';

describe('MptConfidentialComponent', () => {
     let component: MptConfidentialComponent;
     let fixture: ComponentFixture<MptConfidentialComponent>;

     let mptStoreService: jasmine.SpyObj<any>;
     let keyStore: jasmine.SpyObj<MptConfidentialKeyStoreService>;
     let walletManager: jasmine.SpyObj<WalletManagerService>;
     let copyUtil: jasmine.SpyObj<CopyUtilService>;
     let txEnvironment: jasmine.SpyObj<TxEnvironmentService>;

     let issuanceIdSignal: ReturnType<typeof signal<string>>;
     let existingMptsSignal: ReturnType<typeof signal<any[]>>;
     let keyStoreRevision: ReturnType<typeof signal<number>>;

     const walletAddress = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe';
     const issuerAddress = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
     const destinationAddress = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe';

     const issuanceId = 'A'.repeat(48);
     const publicKey = `02${'A'.repeat(64)}`;
     const privateKey = 'B'.repeat(64);

     const mockIssuance = {
          mpt_issuance_id: issuanceId,
          id: issuanceId,
          Issuer: issuerAddress,
          AssetScale: 2,
          Flags: 0x80,
          IssuerEncryptionKey: publicKey,
          HolderEncryptionKey: undefined,
          TransferFee: 0,
          MPTAmount: '100000',
     };

     const mockMptItem = {
          id: issuanceId,
          display: 'Confidential MPT',
          secondary: issuanceId,
     } as SelectItem;

     const mockHolderKeypair = {
          publicKey,
          privateKey,
     };

     const mockIssuerKeypair = {
          publicKey,
          privateKey,
     };

     beforeEach(async () => {
          issuanceIdSignal = signal(issuanceId);
          existingMptsSignal = signal<any[]>([{ ...mockIssuance }]);
          keyStoreRevision = signal(0);

          mptStoreService = jasmine.createSpyObj<any>('MptStoreService', ['setField']);

          (mptStoreService as any).mptIssuanceId = issuanceIdSignal;
          (mptStoreService as any).existingMpts = existingMptsSignal;

          mptStoreService.setField.and.callFake((field: string, value: any) => {
               if (field === 'mptIssuanceId') {
                    issuanceIdSignal.set(value);
               }
          });

          keyStore = jasmine.createSpyObj<MptConfidentialKeyStoreService>('MptConfidentialKeyStoreService', ['get', 'generate', 'import']);

          (keyStore as any).revision = keyStoreRevision;

          keyStore.get.and.returnValue(null);
          keyStore.generate.and.returnValue(mockHolderKeypair as any);
          keyStore.import.and.returnValue(Promise.resolve());

          walletManager = jasmine.createSpyObj<WalletManagerService>('WalletManagerService', ['getSelectedWallet']);

          walletManager.getSelectedWallet.and.returnValue({
               classicAddress: walletAddress,
          } as any);

          copyUtil = jasmine.createSpyObj<CopyUtilService>('CopyUtilService', ['copyAndToast']);

          txEnvironment = jasmine.createSpyObj<TxEnvironmentService>('TxEnvironmentService', ['getValidatedEnvironment']);

          const viewModelMock = {
               mptItems: () => [mockMptItem],
          };

          await TestBed.configureTestingModule({
               imports: [MptConfidentialComponent],
               providers: [
                    { provide: MptStoreService, useValue: mptStoreService },
                    { provide: MptConfidentialKeyStoreService, useValue: keyStore },
                    { provide: MptTransactionViewModelService, useValue: viewModelMock },
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: CopyUtilService, useValue: copyUtil },
                    { provide: TxEnvironmentService, useValue: txEnvironment },
               ],
          })
               .overrideComponent(MptConfidentialComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(MptConfidentialComponent);
          component = fixture.componentInstance;

          fixture.detectChanges();
     });

     // ---------------------------------------------------------
     // Component creation and initial state
     // ---------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should initialize with the convert operation', () => {
          expect(component.operation()).toBe('convert');
     });

     it('should initialize amount and destination as empty strings', () => {
          expect(component.amount()).toBe('');
          expect(component.destination()).toBe('');
     });

     it('should initialize confidential balances as empty strings', () => {
          expect(component.balance()).toBe('');
          expect(component.inboxBalance()).toBe('');
          expect(component.balanceError()).toBe('');
     });

     it('should initialize the destination helper as hidden', () => {
          expect(component.showMptDestinationHelper()).toBeFalse();
     });

     it('should expose all five operation options', () => {
          expect(component.operationOptions.length).toBe(5);
          expect(component.operationOptions.map(item => item.operation)).toEqual(['convert', 'send', 'mergeInbox', 'convertBack', 'clawback']);
     });

     it('should return the selected operation item', () => {
          expect(component.selectedOperationItem()?.operation).toBe('convert');
     });

     // ---------------------------------------------------------
     // Operation selection
     // ---------------------------------------------------------

     it('should change the operation when a valid operation is selected', () => {
          component.onOperationSelection({
               id: 'send',
               display: 'Send confidential balance',
          } as SelectItem);

          expect(component.operation()).toBe('send');
     });

     it('should change the operation to mergeInbox', () => {
          component.onOperationSelection({
               id: 'mergeInbox',
               display: 'Merge confidential inbox',
          } as SelectItem);

          expect(component.operation()).toBe('mergeInbox');
     });

     it('should change the operation to convertBack', () => {
          component.onOperationSelection({
               id: 'convertBack',
               display: 'Convert confidential balance to public',
          } as SelectItem);

          expect(component.operation()).toBe('convertBack');
     });

     it('should change the operation to clawback', () => {
          component.onOperationSelection({
               id: 'clawback',
               display: 'Issuer confidential clawback',
          } as SelectItem);

          expect(component.operation()).toBe('clawback');
     });

     it('should ignore an invalid operation selection', () => {
          component.onOperationSelection({
               id: 'invalid-operation',
               display: 'Invalid',
          } as SelectItem);

          expect(component.operation()).toBe('convert');
     });

     it('should ignore a null operation selection', () => {
          component.onOperationSelection(null);

          expect(component.operation()).toBe('convert');
     });

     // ---------------------------------------------------------
     // MPT selection
     // ---------------------------------------------------------

     it('should update the selected MPT issuance', () => {
          component.onMptSelection(mockMptItem);

          expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', issuanceId);
     });

     it('should clear the selected MPT issuance when selection is null', () => {
          component.onMptSelection(null);

          expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', '');
     });

     it('should clear the MPT search query when an MPT is selected', () => {
          component.mptSearchQuery.set('previous search');

          component.onMptSelection(mockMptItem);

          expect(component.mptSearchQuery()).toBe('');
     });

     it('should clear destination state when an MPT is selected', () => {
          component.destination.set(destinationAddress);

          const destinationChangeSpy = spyOn(component.destinationChange, 'emit');
          const searchQueryChangeSpy = spyOn(component.searchQueryChange, 'emit');
          const selectedAddressSpy = spyOn(component.selectedDestinationAddress, 'emit');

          component.onMptSelection(mockMptItem);

          expect(component.destination()).toBe('');
          expect(destinationChangeSpy).toHaveBeenCalledWith(null);
          expect(searchQueryChangeSpy).toHaveBeenCalledWith('');
          expect(selectedAddressSpy).toHaveBeenCalledWith('');
     });

     it('should clear generated keypair values when an MPT is selected', () => {
          component.generatedPrivateKey.set(privateKey);
          component.generatedPublicKey.set(publicKey);
          component.generatedIssuerPrivateKey.set(privateKey);

          component.onMptSelection(mockMptItem);

          expect(component.generatedPrivateKey()).toBe('');
          expect(component.generatedPublicKey()).toBe('');
          expect(component.generatedIssuerPrivateKey()).toBe('');
     });

     it('should clear imported private key inputs when an MPT is selected', () => {
          component.holderPrivateKeyInput.set(privateKey);
          component.issuerPrivateKeyInput.set(privateKey);

          component.onMptSelection(mockMptItem);

          expect(component.holderPrivateKeyInput()).toBe('');
          expect(component.issuerPrivateKeyInput()).toBe('');
     });

     it('should populate the holder public key from the selected issuance', () => {
          existingMptsSignal.set([
               {
                    ...mockIssuance,
                    HolderEncryptionKey: publicKey,
               },
          ]);

          component.onMptSelection(mockMptItem);

          expect(component.holderPublicKeyInput()).toBe(publicKey);
     });

     it('should populate the issuer public key from the selected issuance', () => {
          component.onMptSelection(mockMptItem);

          expect(component.issuerPublicKeyInput()).toBe(publicKey);
     });

     it('should clear key import errors when an MPT is selected', () => {
          component.keyImportError.set('Previous error');

          component.onMptSelection(mockMptItem);

          expect(component.keyImportError()).toBe('');
     });

     it('should clear balances and balance errors when an MPT is selected', () => {
          component.balance.set('100');
          component.inboxBalance.set('50');
          component.balanceError.set('Previous error');

          component.onMptSelection(mockMptItem);

          expect(component.balance()).toBe('');
          expect(component.inboxBalance()).toBe('');
          expect(component.balanceError()).toBe('');
     });

     it('should update the MPT search query', () => {
          component.onMptSearchQueryChange('search text');

          expect(component.mptSearchQuery()).toBe('search text');
     });

     // ---------------------------------------------------------
     // Destination handling
     // ---------------------------------------------------------

     it('should update the destination search query', () => {
          const searchSpy = spyOn(component.searchQueryChange, 'emit');
          const addressSpy = spyOn(component.selectedDestinationAddress, 'emit');

          component.onDestinationSearchQueryChange(destinationAddress);

          expect(component.destination()).toBe(destinationAddress);
          expect(searchSpy).toHaveBeenCalledWith(destinationAddress);
          expect(addressSpy).toHaveBeenCalledWith(destinationAddress);
     });

     it('should not overwrite the destination for an empty search query', () => {
          component.destination.set(destinationAddress);

          const searchSpy = spyOn(component.searchQueryChange, 'emit');
          const addressSpy = spyOn(component.selectedDestinationAddress, 'emit');

          component.onDestinationSearchQueryChange('');

          expect(component.destination()).toBe(destinationAddress);
          expect(searchSpy).toHaveBeenCalledWith('');
          expect(addressSpy).not.toHaveBeenCalled();
     });

     it('should not overwrite the destination for a whitespace search query', () => {
          component.destination.set(destinationAddress);

          component.onDestinationSearchQueryChange('   ');

          expect(component.destination()).toBe(destinationAddress);
     });

     it('should update the destination when a destination item is selected', () => {
          const item = {
               id: destinationAddress,
               display: destinationAddress,
          } as SelectItem;

          component.onDestinationChange(item);

          expect(component.destination()).toBe(destinationAddress);
     });

     it('should emit the selected destination item', () => {
          const item = {
               id: destinationAddress,
               display: destinationAddress,
          } as SelectItem;

          const destinationSpy = spyOn(component.destinationChange, 'emit');

          component.onDestinationChange(item);

          expect(destinationSpy).toHaveBeenCalledWith(item);
     });

     it('should emit the selected destination address', () => {
          const item = {
               id: destinationAddress,
               display: destinationAddress,
          } as SelectItem;

          const addressSpy = spyOn(component.selectedDestinationAddress, 'emit');

          component.onDestinationChange(item);

          expect(addressSpy).toHaveBeenCalledWith(destinationAddress);
     });

     it('should clear the destination when a null item is selected', () => {
          component.destination.set(destinationAddress);

          const destinationSpy = spyOn(component.destinationChange, 'emit');
          const addressSpy = spyOn(component.selectedDestinationAddress, 'emit');

          component.onDestinationChange(null);

          expect(component.destination()).toBe('');
          expect(destinationSpy).toHaveBeenCalledWith(null);
          expect(addressSpy).toHaveBeenCalledWith('');
     });

     it('should toggle the destination helper on', () => {
          component.toggleDestinationHelper();

          expect(component.showMptDestinationHelper()).toBeTrue();
     });

     it('should toggle the destination helper off', () => {
          component.showMptDestinationHelper.set(true);

          component.toggleDestinationHelper();

          expect(component.showMptDestinationHelper()).toBeFalse();
     });

     // ---------------------------------------------------------
     // Key validation
     // ---------------------------------------------------------

     it('should accept a valid holder public key', () => {
          component.holderPublicKeyInput.set(publicKey);

          expect(component.holderPublicKeyError()).toBe('');
     });

     it('should reject an invalid holder public key', () => {
          component.holderPublicKeyInput.set('INVALID');

          expect(component.holderPublicKeyError()).toContain('Holder public key must be a valid 33-byte compressed public key');
     });

     it('should accept an empty holder public key', () => {
          component.holderPublicKeyInput.set('');

          expect(component.holderPublicKeyError()).toBe('');
     });

     it('should trim whitespace when validating the holder public key', () => {
          component.holderPublicKeyInput.set(` ${publicKey} `);

          expect(component.holderPublicKeyError()).toBe('');
     });

     it('should accept a valid holder private key', () => {
          component.holderPrivateKeyInput.set(privateKey);

          expect(component.holderPrivateKeyError()).toBe('');
     });

     it('should reject an invalid holder private key', () => {
          component.holderPrivateKeyInput.set('INVALID');

          expect(component.holderPrivateKeyError()).toContain('Holder private key must be 32 bytes');
     });

     it('should accept an empty holder private key', () => {
          component.holderPrivateKeyInput.set('');

          expect(component.holderPrivateKeyError()).toBe('');
     });

     it('should accept a valid issuer public key', () => {
          component.issuerPublicKeyInput.set(publicKey);

          expect(component.issuerPublicKeyError()).toBe('');
     });

     it('should reject an invalid issuer public key', () => {
          component.issuerPublicKeyInput.set('INVALID');

          expect(component.issuerPublicKeyError()).toContain('Issuer public key must be a valid 33-byte compressed public key');
     });

     it('should accept an empty issuer public key', () => {
          component.issuerPublicKeyInput.set('');

          expect(component.issuerPublicKeyError()).toBe('');
     });

     it('should accept a valid issuer private key', () => {
          component.issuerPrivateKeyInput.set(privateKey);

          expect(component.issuerPrivateKeyError()).toBe('');
     });

     it('should reject an invalid issuer private key', () => {
          component.issuerPrivateKeyInput.set('INVALID');

          expect(component.issuerPrivateKeyError()).toContain('Issuer private key must be 32 bytes');
     });

     it('should accept an empty issuer private key', () => {
          component.issuerPrivateKeyInput.set('');

          expect(component.issuerPrivateKeyError()).toBe('');
     });

     // ---------------------------------------------------------
     // Amount validation
     // ---------------------------------------------------------

     it('should return no amount error when the amount is empty', () => {
          component.amount.set('');

          expect(component.amountError()).toBe('');
     });

     it('should reject an amount with invalid characters', () => {
          component.amount.set('abc');

          expect(component.amountError()).toBe('Enter a positive amount using the MPT decimal scale.');
     });

     it('should reject an amount with a leading zero', () => {
          component.amount.set('01.25');

          expect(component.amountError()).toBe('Enter a positive amount using the MPT decimal scale.');
     });

     it('should reject an amount with too many decimal places', () => {
          component.amount.set('1.234');

          expect(component.amountError()).toBe('Amount supports at most 2 decimal places.');
     });

     it('should reject an amount of zero', () => {
          component.amount.set('0');

          expect(component.amountError()).toBe('Amount must be greater than zero.');
     });

     it('should reject an amount greater than the uint64 limit', () => {
          component.amount.set('18446744073709551616');

          expect(component.amountError()).toBe('Amount exceeds the confidential MPT uint64 limit.');
     });

     it('should accept a valid amount within the MPT asset scale', () => {
          component.amount.set('1.25');

          expect(component.amountError()).toBe('');
     });

     it('should reject an amount exceeding the public balance for convert', () => {
          component.amount.set('1000.01');

          expect(component.amountError()).toContain('Amount exceeds available balance');
     });

     it('should reject an amount exceeding the confidential balance for send', () => {
          component.operation.set('send');
          component.balance.set('10.00');
          component.amount.set('10.01');

          expect(component.amountError()).toContain('Amount exceeds available balance');
     });

     it('should reject an amount exceeding the confidential balance for convertBack', () => {
          component.operation.set('convertBack');
          component.balance.set('10.00');
          component.amount.set('10.01');

          expect(component.amountError()).toContain('Amount exceeds available balance');
     });

     it('should not apply amount validation to mergeInbox', () => {
          component.operation.set('mergeInbox');
          component.amount.set('invalid');

          expect(component.amountError()).toBe('');
     });

     it('should not apply amount validation to clawback', () => {
          component.operation.set('clawback');
          component.amount.set('invalid');

          expect(component.amountError()).toBe('');
     });

     it('should reject an invalid asset scale', () => {
          existingMptsSignal.set([
               {
                    ...mockIssuance,
                    AssetScale: 16,
               },
          ]);

          component.amount.set('1');

          expect(component.amountError()).toBe('The selected MPT has an invalid asset scale.');
     });

     // ---------------------------------------------------------
     // Selected issuance
     // ---------------------------------------------------------

     it('should return the selected issuance by mpt_issuance_id', () => {
          expect(component.selectedIssuance()?.mpt_issuance_id).toBe(issuanceId);
     });

     it('should find the selected issuance using its id property', () => {
          existingMptsSignal.set([
               {
                    ...mockIssuance,
                    mpt_issuance_id: undefined,
                    id: issuanceId,
               },
          ]);

          expect(component.selectedIssuance()?.id).toBe(issuanceId);
     });

     it('should return undefined when the selected issuance is not found', () => {
          issuanceIdSignal.set('UNKNOWN');

          expect(component.selectedIssuance()).toBeUndefined();
     });

     // ---------------------------------------------------------
     // Holder keypair generation
     // ---------------------------------------------------------

     it('should generate a holder keypair', () => {
          component.generateHolderKeypair();

          expect(keyStore.generate).toHaveBeenCalledWith('holder', walletAddress, issuanceId);

          expect(component.generatedPrivateKey()).toBe(privateKey);
          expect(component.generatedPublicKey()).toBe(publicKey);
          expect(component.holderPublicKeyInput()).toBe(publicKey);
          expect(component.keyImportError()).toBe('');
     });

     it('should not generate a holder keypair without a selected wallet', () => {
          walletManager.getSelectedWallet.and.returnValue(null);

          component.generateHolderKeypair();

          expect(keyStore.generate).not.toHaveBeenCalled();
          expect(component.keyImportError()).toBe('Select a wallet and MPT issuance before generating a holder keypair.');
     });

     it('should not generate a holder keypair without an issuance ID', () => {
          issuanceIdSignal.set('');

          component.generateHolderKeypair();

          expect(keyStore.generate).not.toHaveBeenCalled();
          expect(component.keyImportError()).toBe('Select a wallet and MPT issuance before generating a holder keypair.');
     });

     it('should not generate a new holder keypair when a holder key is already registered', () => {
          existingMptsSignal.set([
               {
                    ...mockIssuance,
                    HolderEncryptionKey: publicKey,
               },
          ]);

          component.generateHolderKeypair();

          expect(keyStore.generate).not.toHaveBeenCalled();
          expect(component.keyImportError()).toBe('A holder key is already registered for this issuance. Import the matching keypair instead of generating a new one.');
     });

     it('should handle holder keypair generation errors', () => {
          keyStore.generate.and.throwError('Generation failed');

          component.generateHolderKeypair();

          expect(component.keyImportError()).toBe('Generation failed');
     });

     it('should handle non-Error holder keypair generation failures', () => {
          keyStore.generate.and.callFake(() => {
               throw 'Unexpected error';
          });

          component.generateHolderKeypair();

          expect(component.keyImportError()).toBe('Unable to generate confidential holder keypair.');
     });

     // ---------------------------------------------------------
     // Holder keypair import
     // ---------------------------------------------------------

     it('should import a holder keypair', async () => {
          component.holderPublicKeyInput.set(publicKey);
          component.holderPrivateKeyInput.set(privateKey);

          await component.importHolderKeypair();

          expect(keyStore.import).toHaveBeenCalledWith('holder', walletAddress, issuanceId, {
               publicKey,
               privateKey,
          });

          expect(component.generatedPrivateKey()).toBe(privateKey);
          expect(component.generatedPublicKey()).toBe(publicKey);
          expect(component.keyImportError()).toBe('');
     });

     it('should not import a holder keypair without a wallet', async () => {
          walletManager.getSelectedWallet.and.returnValue(null);

          await component.importHolderKeypair();

          expect(keyStore.import).not.toHaveBeenCalled();
     });

     it('should not import a holder keypair without an issuance ID', async () => {
          issuanceIdSignal.set('');

          await component.importHolderKeypair();

          expect(keyStore.import).not.toHaveBeenCalled();
     });

     it('should handle holder keypair import errors', async () => {
          keyStore.import.and.returnValue(Promise.reject(new Error('Import failed')));

          await component.importHolderKeypair();

          expect(component.keyImportError()).toBe('Import failed');
     });

     it('should handle non-Error holder keypair import failures', async () => {
          keyStore.import.and.returnValue(Promise.reject('Unexpected error'));

          await component.importHolderKeypair();

          expect(component.keyImportError()).toBe('Unable to import confidential holder keypair.');
     });

     // ---------------------------------------------------------
     // Issuer keypair import
     // ---------------------------------------------------------

     it('should import an issuer keypair', async () => {
          walletManager.getSelectedWallet.and.returnValue({
               classicAddress: issuerAddress,
          } as any);

          component.issuerPublicKeyInput.set(publicKey);
          component.issuerPrivateKeyInput.set(privateKey);

          await component.importIssuerKeypair();

          expect(keyStore.import).toHaveBeenCalledWith('issuer', issuerAddress, issuanceId, {
               publicKey,
               privateKey,
          });

          expect(component.generatedIssuerPrivateKey()).toBe(privateKey);
          expect(component.keyImportError()).toBe('');
     });

     it('should not import an issuer keypair without a wallet', async () => {
          walletManager.getSelectedWallet.and.returnValue(null);

          await component.importIssuerKeypair();

          expect(keyStore.import).not.toHaveBeenCalled();
          expect(component.keyImportError()).toBe('Select a wallet and MPT issuance before importing the issuer keypair.');
     });

     it('should not import an issuer keypair without an issuance ID', async () => {
          issuanceIdSignal.set('');

          await component.importIssuerKeypair();

          expect(keyStore.import).not.toHaveBeenCalled();
          expect(component.keyImportError()).toBe('Select a wallet and MPT issuance before importing the issuer keypair.');
     });

     it('should handle issuer keypair import errors', async () => {
          walletManager.getSelectedWallet.and.returnValue({
               classicAddress: issuerAddress,
          } as any);

          keyStore.import.and.returnValue(Promise.reject(new Error('Issuer import failed')));

          await component.importIssuerKeypair();

          expect(component.keyImportError()).toBe('Issuer import failed');
     });

     it('should handle non-Error issuer keypair import failures', async () => {
          walletManager.getSelectedWallet.and.returnValue({
               classicAddress: issuerAddress,
          } as any);

          keyStore.import.and.returnValue(Promise.reject('Unexpected error'));

          await component.importIssuerKeypair();

          expect(component.keyImportError()).toBe('Unable to import confidential issuer keypair.');
     });

     // ---------------------------------------------------------
     // Copy keypair values
     // ---------------------------------------------------------

     it('should copy the holder private key', () => {
          component.generatedPrivateKey.set(privateKey);

          component.copyHolderPrivateKey();

          expect(copyUtil.copyAndToast).toHaveBeenCalledWith(privateKey, 'Holder confidential private key');
     });

     it('should not copy an empty holder private key', () => {
          component.generatedPrivateKey.set('');

          component.copyHolderPrivateKey();

          expect(copyUtil.copyAndToast).not.toHaveBeenCalled();
     });

     it('should copy the holder public key', () => {
          component.generatedPublicKey.set(publicKey);

          component.copyHolderPublicKey();

          expect(copyUtil.copyAndToast).toHaveBeenCalledWith(publicKey, 'Holder confidential public key');
     });

     it('should not copy an empty holder public key', () => {
          component.generatedPublicKey.set('');

          component.copyHolderPublicKey();

          expect(copyUtil.copyAndToast).not.toHaveBeenCalled();
     });

     it('should copy the issuer private key', () => {
          component.generatedIssuerPrivateKey.set(privateKey);

          component.copyIssuerPrivateKey();

          expect(copyUtil.copyAndToast).toHaveBeenCalledWith(privateKey, 'Issuer confidential private key');
     });

     it('should not copy an empty issuer private key', () => {
          component.generatedIssuerPrivateKey.set('');

          component.copyIssuerPrivateKey();

          expect(copyUtil.copyAndToast).not.toHaveBeenCalled();
     });

     // ---------------------------------------------------------
     // Confidential balance refresh
     // ---------------------------------------------------------

     it('should require a holder keypair before refreshing the balance', async () => {
          keyStore.get.and.returnValue(null);

          await component.refreshBalance();

          expect(component.balanceError()).toBe('Import the holder private key to view the confidential balance.');
          expect(component.balance()).toBe('');
          expect(component.inboxBalance()).toBe('');
          expect(txEnvironment.getValidatedEnvironment).not.toHaveBeenCalled();
     });

     it('should retrieve and decrypt confidential balances', async () => {
          keyStore.get.and.returnValue(mockHolderKeypair as any);

          const decryptAmountSpy = jasmine.createSpy().and.returnValues(Promise.resolve(125n), Promise.resolve(50n));

          const client = {};

          txEnvironment.getValidatedEnvironment.and.returnValue(Promise.resolve({ client } as any));

          spyOn(xrpl, 'fetchMPToken').and.returnValue(
               Promise.resolve({
                    HolderEncryptionKey: publicKey,
                    ConfidentialBalanceSpending: 'encrypted-spending',
                    ConfidentialBalanceInbox: 'encrypted-inbox',
               } as any)
          );

          spyOn(xrpl, 'fetchMPTokenIssuance').and.returnValue(
               Promise.resolve({
                    ConfidentialOutstandingAmount: '100000',
               } as any)
          );

          spyOn(xrpl, 'loadMptCrypto').and.returnValue(
               Promise.resolve({
                    decryptAmount: decryptAmountSpy,
               } as any)
          );

          await component.refreshBalance();

          expect(txEnvironment.getValidatedEnvironment).toHaveBeenCalledWith(true);
          expect(component.balance()).toBe('1.25');
          expect(component.inboxBalance()).toBe('0.5');
          expect(component.balanceError()).toBe('');
          expect(decryptAmountSpy).toHaveBeenCalledTimes(2);
     });

     it('should handle a confidential balance without an asset scale', async () => {
          existingMptsSignal.set([
               {
                    ...mockIssuance,
                    AssetScale: 0,
               },
          ]);

          keyStore.get.and.returnValue(mockHolderKeypair as any);

          txEnvironment.getValidatedEnvironment.and.returnValue(Promise.resolve({ client: {} } as any));

          spyOn(xrpl, 'fetchMPToken').and.returnValue(
               Promise.resolve({
                    HolderEncryptionKey: publicKey,
                    ConfidentialBalanceSpending: null,
                    ConfidentialBalanceInbox: null,
               } as any)
          );

          spyOn(xrpl, 'fetchMPTokenIssuance').and.returnValue(
               Promise.resolve({
                    ConfidentialOutstandingAmount: '100000',
               } as any)
          );

          spyOn(xrpl, 'loadMptCrypto').and.returnValue(
               Promise.resolve({
                    decryptAmount: jasmine.createSpy().and.returnValue(Promise.resolve(0n)),
               } as any)
          );

          await component.refreshBalance();

          expect(component.balance()).toBe('0');
          expect(component.inboxBalance()).toBe('0');
          expect(component.balanceError()).toBe('');
     });

     it('should handle an unavailable XRPL environment', async () => {
          keyStore.get.and.returnValue(mockHolderKeypair as any);

          txEnvironment.getValidatedEnvironment.and.returnValue(Promise.resolve(null as any));

          await component.refreshBalance();

          expect(component.balance()).toBe('');
          expect(component.inboxBalance()).toBe('');
          expect(component.balanceError()).toBe('Unable to connect to the XRPL.');
     });

     it('should handle a holder key mismatch during balance refresh', async () => {
          keyStore.get.and.returnValue(mockHolderKeypair as any);

          txEnvironment.getValidatedEnvironment.and.returnValue(Promise.resolve({ client: {} } as any));

          spyOn(xrpl, 'fetchMPToken').and.returnValue(
               Promise.resolve({
                    HolderEncryptionKey: `03${'C'.repeat(64)}`,
               } as any)
          );

          await component.refreshBalance();

          expect(component.balance()).toBe('');
          expect(component.inboxBalance()).toBe('');
          expect(component.balanceError()).toBe('The stored holder keypair does not match the key registered on the ledger.');
     });

     it('should handle errors while refreshing confidential balances', async () => {
          keyStore.get.and.returnValue(mockHolderKeypair as any);

          txEnvironment.getValidatedEnvironment.and.returnValue(Promise.reject(new Error('Network error')));

          await component.refreshBalance();

          expect(component.balance()).toBe('');
          expect(component.inboxBalance()).toBe('');
          expect(component.balanceError()).toBe('Network error');
     });

     it('should handle non-Error balance refresh failures', async () => {
          keyStore.get.and.returnValue(mockHolderKeypair as any);

          txEnvironment.getValidatedEnvironment.and.returnValue(Promise.reject('Unexpected error'));

          await component.refreshBalance();

          expect(component.balanceError()).toBe('Unable to load confidential balance.');
     });

     // ---------------------------------------------------------
     // Validation
     // ---------------------------------------------------------

     it('should report when the selected MPT is not found in the search results', () => {
          component.onMptSearchQueryChange('not-found');

          expect(component.validationErrors()).toContain('Selected MPT not found among available MPT issuances or holdings.');
     });

     it('should not report an MPT search error when the issuance ID matches', () => {
          component.onMptSearchQueryChange(issuanceId);

          expect(component.validationErrors()).not.toContain('Selected MPT not found among available MPT issuances or holdings.');
     });

     it('should report when confidential-balance capability is not enabled', () => {
          existingMptsSignal.set([
               {
                    ...mockIssuance,
                    Flags: 0,
               },
          ]);

          expect(component.validationErrors()).toContain('Confidential-balance capability is not enabled. Enable it on the Update tab before using confidential operations.');
     });

     it('should report when the issuer encryption key is not registered', () => {
          existingMptsSignal.set([
               {
                    ...mockIssuance,
                    IssuerEncryptionKey: undefined,
               },
          ]);

          expect(component.validationErrors()).toContain('IssuerEncryptionKey is not registered. Use the Update tab to register an issuer key before using confidential operations.');
     });

     it('should report when the MPT has a transfer fee', () => {
          existingMptsSignal.set([
               {
                    ...mockIssuance,
                    TransferFee: 100,
               },
          ]);

          expect(component.validationErrors()).toContain('Confidential MPT operations require TransferFee to be 0.');
     });

     it('should report when a send destination is invalid', () => {
          component.operation.set('send');
          component.destination.set('invalid-address');

          expect(component.validationErrors()).toContain('Enter a valid recipient address.');
     });

     it('should report when a clawback holder address is invalid', () => {
          component.operation.set('clawback');
          component.destination.set('invalid-address');

          expect(component.validationErrors()).toContain('Enter a valid holder address.');
     });

     it('should report when sending confidential MPT to the current wallet', () => {
          component.operation.set('send');
          component.destination.set(walletAddress);

          expect(component.validationErrors()).toContain('You cannot send confidential MPT to yourself.');
     });

     it('should report when the issuer attempts to hold its own confidential balance', () => {
          walletManager.getSelectedWallet.and.returnValue({
               classicAddress: issuerAddress,
          } as any);

          expect(component.validationErrors()).toContain('The issuer cannot hold confidential balances for its own issuance.');
     });

     it('should report when a non-issuer attempts a confidential clawback', () => {
          component.operation.set('clawback');

          expect(component.validationErrors()).toContain('Only the issuing account can confidentially claw back balances.');
     });

     it('should require a holder keypair for confidential holder operations', () => {
          keyStore.get.and.returnValue(null);

          expect(component.validationErrors()).toContain('Generate or import a holder keypair for this issuance.');
     });

     it('should require importing the registered holder keypair when one exists', () => {
          existingMptsSignal.set([
               {
                    ...mockIssuance,
                    HolderEncryptionKey: publicKey,
               },
          ]);

          keyStore.get.and.returnValue(null);

          expect(component.validationErrors()).toContain('Import the holder keypair matching the encryption key already registered for this issuance.');
     });

     it('should report when the stored holder keypair does not match the registered key', () => {
          existingMptsSignal.set([
               {
                    ...mockIssuance,
                    HolderEncryptionKey: `03${'C'.repeat(64)}`,
               },
          ]);

          keyStore.get.and.returnValue(mockHolderKeypair as any);

          expect(component.validationErrors()).toContain('The stored holder keypair does not match the key registered on the ledger.');
     });

     it('should require an issuer keypair for clawback', () => {
          walletManager.getSelectedWallet.and.returnValue({
               classicAddress: issuerAddress,
          } as any);

          keyStore.get.and.returnValue(null);

          component.operation.set('clawback');

          expect(component.validationErrors()).toContain('Import the issuer keypair matching IssuerEncryptionKey before clawing back.');
     });

     it('should report when the stored issuer keypair does not match the registered key', () => {
          walletManager.getSelectedWallet.and.returnValue({
               classicAddress: issuerAddress,
          } as any);

          keyStore.get.and.returnValue({
               publicKey: `03${'C'.repeat(64)}`,
               privateKey,
          } as any);

          component.operation.set('clawback');

          expect(component.validationErrors()).toContain('The stored issuer keypair does not match IssuerEncryptionKey registered on the ledger.');
     });

     it('should return destinationError for an invalid recipient', () => {
          component.operation.set('send');
          component.destination.set('invalid-address');

          expect(component.destinationError()).toBe('Enter a valid recipient address.');
     });

     it('should return destinationError when sending to the current wallet', () => {
          component.operation.set('send');
          component.destination.set(walletAddress);

          expect(component.destinationError()).toBe('You cannot send confidential MPT to yourself.');
     });

     it('should return an empty destinationError when no destination is entered', () => {
          component.operation.set('send');
          component.destination.set('');

          expect(component.destinationError()).toBe('');
     });

     it('should calculate canSubmit from validation errors', () => {
          expect(component.canSubmit()).toBeFalse();
          expect(component.validationErrors().length).toBeGreaterThan(0);
     });

     // ---------------------------------------------------------
     // Output effects
     // ---------------------------------------------------------

     it('should emit validation errors when validation state changes', () => {
          const emitSpy = spyOn(component.validationErrorsChange, 'emit');

          component.onMptSearchQueryChange('not-found');
          fixture.detectChanges();

          expect(emitSpy).toHaveBeenCalledWith(jasmine.arrayContaining(['Selected MPT not found among available MPT issuances or holdings.']));
     });

     it('should emit canSubmit changes', () => {
          const emitSpy = spyOn(component.canSubmitChange, 'emit');

          component.amount.set('invalid');
          fixture.detectChanges();

          expect(emitSpy).toHaveBeenCalledWith(false);
     });

     // ---------------------------------------------------------
     // Submit
     // ---------------------------------------------------------

     it('should not submit when validation errors exist', () => {
          const requestSpy = spyOn(component.request, 'emit');

          component.submit();

          expect(requestSpy).not.toHaveBeenCalled();
     });

     it('should emit a confidential MPT request when validation succeeds', () => {
          keyStore.get.and.returnValue(mockHolderKeypair as any);

          component.amount.set('1.25');

          const requestSpy = spyOn(component.request, 'emit');

          component.submit();

          expect(requestSpy).toHaveBeenCalledWith({
               operation: 'convert',
               issuanceId,
               amount: '1.25',
               destination: '',
          });
     });

     it('should trim the amount and destination before submitting', () => {
          keyStore.get.and.returnValue(mockHolderKeypair as any);

          component.amount.set(' 1.25 ');
          component.operation.set('send');
          component.destination.set(` ${destinationAddress} `);

          const requestSpy = spyOn(component.request, 'emit');

          component.submit();

          expect(requestSpy).toHaveBeenCalledWith({
               operation: 'send',
               issuanceId,
               amount: '1.25',
               destination: destinationAddress,
          });
     });
});

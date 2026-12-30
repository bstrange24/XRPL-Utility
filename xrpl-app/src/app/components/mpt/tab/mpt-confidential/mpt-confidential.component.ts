import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import * as xrpl from 'xrpl';
import { MptConfidentialKeyStoreService } from '../../../../services/mpt/mpt-confidential-key-store/mpt-confidential-key-store.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptTransactionViewModelService } from '../../../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';
import { SelectItem, SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { NgIcon } from '@ng-icons/core';
import { AppConstants } from '../../../../core/app.constants';
import { LucideAngularModule } from 'lucide-angular';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TransactionOptionsSectionComponent } from '../../../shared/transaction-options-section/transaction-options-section.component';
import { FieldHelpComponent } from '../../../shared/field-help/field-help.component';

export type ConfidentialMptOperation = 'convert' | 'send' | 'mergeInbox' | 'convertBack' | 'clawback';

export interface ConfidentialMptRequest {
     operation: ConfidentialMptOperation;
     issuanceId: string;
     amount: string;
     destination: string;
}

@Component({
     selector: 'app-mpt-confidential',
     standalone: true,
     imports: [CommonModule, FormsModule, SelectSearchDropdownComponent, FocusBorderDirective, FieldHelperComponent, FieldHelpComponent, NgIcon, LucideAngularModule, InputIconsComponent, TransactionOptionsSectionComponent],
     styleUrls: ['./mpt-confidential.component.css'],
     templateUrl: './mpt-confidential.component.html',
})
export class MptConfidentialComponent {
     readonly mptStoreService = inject(MptStoreService);
     readonly viewModel = inject(MptTransactionViewModelService);
     readonly keyStore = inject(MptConfidentialKeyStoreService);
     private readonly walletManager = inject(WalletManagerService);
     private readonly copyUtil = inject(CopyUtilService);
     public readonly txUiService = inject(TransactionUiService);
     private readonly optionsErrors = signal<string[]>([]);

     onOptionsValidationChange(validation: { hasError: boolean; message: string; errors: string[] }) {
          this.optionsErrors.set(validation.errors || []);
     }
     private readonly txEnvironment = inject(TxEnvironmentService);

     readonly operation = signal<ConfidentialMptOperation>('convert');
     readonly operationOptions: Array<SelectItem & { operation: ConfidentialMptOperation }> = [
          { id: 'convert', operation: 'convert', display: 'Convert public balance to confidential' },
          { id: 'send', operation: 'send', display: 'Send confidential balance' },
          { id: 'mergeInbox', operation: 'mergeInbox', display: 'Merge confidential inbox' },
          { id: 'convertBack', operation: 'convertBack', display: 'Convert confidential balance to public' },
          { id: 'clawback', operation: 'clawback', display: 'Issuer confidential clawback (full balance)' },
     ];
     readonly selectedOperationItem = computed(() => this.operationOptions.find(item => item.operation === this.operation()) || null);
     readonly amount = signal('');
     readonly destination = signal('');
     readonly holderPrivateKeyInput = signal('');
     readonly holderPublicKeyInput = signal('');
     readonly issuerPrivateKeyInput = signal('');
     readonly issuerPublicKeyInput = signal('');
     readonly generatedPrivateKey = signal('');
     readonly generatedPublicKey = signal('');
     readonly generatedIssuerPrivateKey = signal('');
     readonly keyImportError = signal('');
     readonly balance = signal('');
     readonly inboxBalance = signal('');
     readonly balanceError = signal('');
     readonly mptSearchQuery = signal('');
     readonly holderPublicKeyError = computed(() => {
          const key = this.holderPublicKeyInput().trim();
          return key && !/^0[23][A-Fa-f0-9]{64}$/.test(key) ? 'Holder public key must be a valid 33-byte compressed public key (66 hex characters).' : '';
     });
     readonly holderPrivateKeyError = computed(() => {
          const key = this.holderPrivateKeyInput().trim();
          return key && !/^[A-Fa-f0-9]{64}$/.test(key) ? 'Holder private key must be 32 bytes (64 hex characters).' : '';
     });
     readonly issuerPublicKeyError = computed(() => {
          const key = this.issuerPublicKeyInput().trim();
          return key && !/^0[23][A-Fa-f0-9]{64}$/.test(key) ? 'Issuer public key must be a valid 33-byte compressed public key (66 hex characters).' : '';
     });
     readonly issuerPrivateKeyError = computed(() => {
          const key = this.issuerPrivateKeyInput().trim();
          return key && !/^[A-Fa-f0-9]{64}$/.test(key) ? 'Issuer private key must be 32 bytes (64 hex characters).' : '';
     });
     readonly amountError = computed(() => {
          const op = this.operation();
          if (op !== 'convert' && op !== 'send' && op !== 'convertBack') return '';

          const raw = this.amount().trim();
          if (!raw) return '';

          const match = /^(0|[1-9]\d*)(?:\.(\d+))?$/.exec(raw);
          if (!match) return 'Enter a positive amount using the MPT decimal scale.';

          const issuance = this.selectedIssuance();
          const scale = Number(issuance?.AssetScale ?? 0);
          if (!Number.isInteger(scale) || scale < 0 || scale > 15) {
               return 'The selected MPT has an invalid asset scale.';
          }

          const fraction = match[2] || '';
          if (fraction.length > scale) return `Amount supports at most ${scale} decimal places.`;

          const baseUnits = BigInt(match[1] + fraction.slice(0, scale).padEnd(scale, '0'));
          if (baseUnits <= 0n) return 'Amount must be greater than zero.';
          if (baseUnits > (1n << 64n) - 1n) return 'Amount exceeds the confidential MPT uint64 limit.';

          if ((op === 'send' || op === 'convertBack') && this.balance().trim()) {
               const available = this.parseFormattedBalance(this.balance(), scale);
               if (baseUnits > available) return `Amount exceeds available balance (${available.toString()} base units).`;
          }

          if (op === 'convert' && issuance) {
               const rawPublic = issuance.MPTAmount || issuance.OutstandingAmount || issuance.amount || '0';
               if (/^\d+$/.test(rawPublic.trim())) {
                    const availablePublic = BigInt(rawPublic.trim());
                    if (baseUnits > availablePublic) return `Amount exceeds available balance (${availablePublic.toString()} base units).`;
               }
          }

          return '';
     });

     private parseFormattedBalance(value: string, scale: number): bigint {
          const match = /^(0|[1-9]\d*)(?:\.(\d+))?$/.exec(value.trim());
          if (!match) return 0n;
          const fraction = (match[2] || '').slice(0, scale).padEnd(scale, '0');
          return BigInt(match[1] + fraction);
     }
     readonly request = output<ConfidentialMptRequest>();
     readonly canSubmitChange = output<boolean>();
     readonly validationErrorsChange = output<string[]>();
     readonly destinationItems = input<SelectItem[]>([]);
     readonly selectedDestinationItem = input<SelectItem | null>(null);
     readonly destinationSearchQuery = input<string>();
     readonly currentAddress = input<string>('');
     readonly lastIntendedDestination = input<string>('');
     readonly searchQueryChange = output<string>();
     readonly destinationChange = output<SelectItem | null>();
     readonly selectedDestinationAddress = output<string>();
     readonly showMptDestinationHelper = signal(false);
     readonly mptDestinationHelperItems = AppConstants.MPT_DESTINATION_SEND_HELPER_ITEMS;

     constructor() {
          effect(() => {
               this.validationErrorsChange.emit(this.validationErrors());
          });
          effect(() => this.canSubmitChange.emit(this.canSubmit()));
          effect(() => {
               const item = this.selectedDestinationItem();
               const query = this.destinationSearchQuery();
               this.destination.set(item?.id || query || '');
          });
     }

     readonly selectedIssuance = computed(() => {
          this.keyStore.revision();
          const id = this.mptStoreService.mptIssuanceId();
          return this.mptStoreService.existingMpts().find(item => (item.mpt_issuance_id || item.id) === id);
     });

     readonly validationErrors = computed(() => {
          const errors: string[] = [];
          const issuance = this.selectedIssuance();
          const searchQuery = this.mptSearchQuery().trim();
          if (searchQuery) {
               const matches = this.viewModel.mptItems().some(item =>
                    item.id === searchQuery || item.display.toLowerCase().includes(searchQuery.toLowerCase()) || item.secondary.toLowerCase().includes(searchQuery.toLowerCase())
               );
               if (!matches) errors.push('Selected MPT not found among available MPT issuances or holdings.');
          }
          const id = this.mptStoreService.mptIssuanceId();
          const wallet = this.walletManager.getSelectedWallet();
          const address = wallet?.classicAddress || '';
          const op = this.operation();

          if (issuance && (Number(issuance.Flags) & 0x80) === 0) {
               errors.push('Confidential-balance capability is not enabled. Enable it on the Update tab before using confidential operations.');
          }
          if (issuance && !issuance.IssuerEncryptionKey) {
               errors.push('IssuerEncryptionKey is not registered. Use the Update tab to register an issuer key before using confidential operations.');
          }
          if (issuance && Number(issuance.TransferFee ?? 0) !== 0) {
               errors.push('Confidential MPT operations require TransferFee to be 0.');
          }
          if (op === 'convert' || op === 'send' || op === 'convertBack') {
               const amountError = this.amountError();
               if (amountError) errors.push(amountError);
          }
          if ((op === 'send' || op === 'clawback') && !xrpl.isValidAddress(this.destination().trim())) {
               errors.push(op === 'send' ? 'Enter a valid recipient address.' : 'Enter a valid holder address.');
          }
          if (op === 'send' && this.destination().trim() === address) {
               errors.push('You cannot send confidential MPT to yourself.');
          }
          if (this.holderPublicKeyError()) errors.push(this.holderPublicKeyError());
          if (this.holderPrivateKeyError()) errors.push(this.holderPrivateKeyError());
          if (this.issuerPublicKeyError()) errors.push(this.issuerPublicKeyError());
          if (this.issuerPrivateKeyError()) errors.push(this.issuerPrivateKeyError());
          if (issuance?.Issuer === address && op !== 'clawback') {
               errors.push('The issuer cannot hold confidential balances for its own issuance.');
          }
          if (op === 'clawback' && issuance?.Issuer !== address) {
               errors.push('Only the issuing account can confidentially claw back balances.');
          }
          if (op === 'convert' || op === 'send' || op === 'convertBack') {
               const holderKeypair = this.keyStore.get('holder', address, id);
               const registeredHolderKey = issuance?.HolderEncryptionKey;
               if (!holderKeypair) {
                    errors.push(registeredHolderKey ? 'Import the holder keypair matching the encryption key already registered for this issuance.' : 'Generate or import a holder keypair for this issuance.');
               } else if (registeredHolderKey && holderKeypair.publicKey.toUpperCase() !== registeredHolderKey.toUpperCase()) {
                    errors.push('The stored holder keypair does not match the key registered on the ledger.');
               }
          }
          if (op === 'clawback') {
               const issuerKeypair = this.keyStore.get('issuer', address, id);
               if (!issuerKeypair) {
                    errors.push('Import the issuer keypair matching IssuerEncryptionKey before clawing back.');
               } else if (issuance?.IssuerEncryptionKey && issuerKeypair.publicKey.toUpperCase() !== issuance.IssuerEncryptionKey.toUpperCase()) {
                    errors.push('The stored issuer keypair does not match IssuerEncryptionKey registered on the ledger.');
               }
          }
          if (this.txUiService.wantsOptions() && op === 'send') {
               errors.push(...this.optionsErrors());
          }
          return errors;
     });

     readonly canSubmit = computed(() => this.validationErrors().length === 0);
     readonly destinationError = computed(() => this.validationErrors().find(error => this.destination().trim().length > 0 && (error === 'Enter a valid recipient address.' || error === 'Enter a valid holder address.' || error === 'You cannot send confidential MPT to yourself.')) ?? '');

     onMptSearchQueryChange(query: string): void {
          this.mptSearchQuery.set(query);
     }

     onMptSelection(item: SelectItem | null): void {
          this.mptSearchQuery.set('');
          this.mptStoreService.setField('mptIssuanceId', item?.id || '');
          this.destination.set('');
          this.destinationChange.emit(null);
          this.searchQueryChange.emit('');
          this.selectedDestinationAddress.emit('');
          this.generatedPrivateKey.set('');
          this.generatedPublicKey.set('');
          this.generatedIssuerPrivateKey.set('');
          this.holderPrivateKeyInput.set('');
          this.issuerPrivateKeyInput.set('');
          this.holderPublicKeyInput.set(this.selectedIssuance()?.HolderEncryptionKey || '');
          this.issuerPublicKeyInput.set(this.selectedIssuance()?.IssuerEncryptionKey || '');
          this.keyImportError.set('');
          this.balance.set('');
          this.inboxBalance.set('');
          this.balanceError.set('');
     }

     onOperationSelection(item: SelectItem | null): void {
          const selected = this.operationOptions.find(option => option.id === item?.id);
          if (selected) this.operation.set(selected.operation);
     }

     onDestinationSearchQueryChange(query: string): void {
          if (query.trim()) {
               this.destination.set(query);
          }
          this.searchQueryChange.emit(query);
          if (query.trim()) {
               this.selectedDestinationAddress.emit(query);
          }
     }

     onDestinationChange(item: SelectItem | null): void {
          const address = item?.id || '';
          this.destination.set(address);
          this.destinationChange.emit(item);
          this.selectedDestinationAddress.emit(address);
     }

     toggleDestinationHelper(): void {
          this.showMptDestinationHelper.set(!this.showMptDestinationHelper());
     }

     generateHolderKeypair(): void {
          const address = this.walletManager.getSelectedWallet()?.classicAddress || '';
          const issuanceId = this.mptStoreService.mptIssuanceId();
          if (!address || !issuanceId) {
               this.keyImportError.set('Select a wallet and MPT issuance before generating a holder keypair.');
               return;
          }
          if (this.selectedIssuance()?.HolderEncryptionKey) {
               this.keyImportError.set('A holder key is already registered for this issuance. Import the matching keypair instead of generating a new one.');
               return;
          }
          try {
               const keypair = this.keyStore.generate('holder', address, issuanceId);
               this.generatedPrivateKey.set(keypair.privateKey);
               this.generatedPublicKey.set(keypair.publicKey);
               this.holderPublicKeyInput.set(keypair.publicKey);
               this.keyImportError.set('');
          } catch (error) {
               this.keyImportError.set(error instanceof Error ? error.message : 'Unable to generate confidential holder keypair.');
          }
     }

     async importHolderKeypair(): Promise<void> {
          const address = this.walletManager.getSelectedWallet()?.classicAddress || '';
          const issuanceId = this.mptStoreService.mptIssuanceId();
          if (!address || !issuanceId) return;

          try {
               await this.keyStore.import('holder', address, issuanceId, {
                    publicKey: this.holderPublicKeyInput().trim(),
                    privateKey: this.holderPrivateKeyInput().trim(),
               });
               this.generatedPrivateKey.set(this.holderPrivateKeyInput().trim().toUpperCase());
               this.generatedPublicKey.set(this.holderPublicKeyInput().trim().toUpperCase());
               this.keyImportError.set('');
          } catch (error) {
               this.keyImportError.set(error instanceof Error ? error.message : 'Unable to import confidential holder keypair.');
          }
     }

     async importIssuerKeypair(): Promise<void> {
          const wallet = this.walletManager.getSelectedWallet();
          const address = wallet?.classicAddress || '';
          const issuanceId = this.mptStoreService.mptIssuanceId();
          if (!address || !issuanceId) {
               this.keyImportError.set('Select a wallet and MPT issuance before importing the issuer keypair.');
               return;
          }

          try {
               await this.keyStore.import('issuer', address, issuanceId, {
                    publicKey: this.issuerPublicKeyInput().trim(),
                    privateKey: this.issuerPrivateKeyInput().trim(),
               });
               this.generatedIssuerPrivateKey.set(this.issuerPrivateKeyInput().trim().toUpperCase());
               this.keyImportError.set('');
          } catch (error) {
               this.keyImportError.set(error instanceof Error ? error.message : 'Unable to import confidential issuer keypair.');
          }
     }

     copyHolderPrivateKey(): void {
          if (this.generatedPrivateKey()) this.copyUtil.copyAndToast(this.generatedPrivateKey(), 'Holder confidential private key');
     }

     copyHolderPublicKey(): void {
          if (this.generatedPublicKey()) this.copyUtil.copyAndToast(this.generatedPublicKey(), 'Holder confidential public key');
     }

     copyIssuerPrivateKey(): void {
          if (this.generatedIssuerPrivateKey()) this.copyUtil.copyAndToast(this.generatedIssuerPrivateKey(), 'Issuer confidential private key');
     }

     async refreshBalance(): Promise<void> {
          const wallet = this.walletManager.getSelectedWallet();
          const issuanceId = this.mptStoreService.mptIssuanceId();
          const address = wallet?.classicAddress || '';
          const keypair = this.keyStore.get('holder', address, issuanceId);
          if (!keypair) {
               this.balanceError.set('Import the holder private key to view the confidential balance.');
               this.balance.set('');
               this.inboxBalance.set('');
               return;
          }

          try {
               const env = await this.txEnvironment.getValidatedEnvironment(true);
               if (!env?.client) throw new Error('Unable to connect to the XRPL.');
               const token = await xrpl.fetchMPToken(env.client, address, issuanceId);
               if (token.HolderEncryptionKey && token.HolderEncryptionKey.toUpperCase() !== keypair.publicKey.toUpperCase()) {
                    throw new Error('The stored holder keypair does not match the key registered on the ledger.');
               }
               const issuance = await xrpl.fetchMPTokenIssuance(env.client, issuanceId);
               const crypto = await xrpl.loadMptCrypto();
               const balanceBound = BigInt(issuance.ConfidentialOutstandingAmount ?? 0);
               const [spendingAmount, inboxAmount] = await Promise.all([token.ConfidentialBalanceSpending == null ? Promise.resolve(0n) : crypto.decryptAmount(token.ConfidentialBalanceSpending, keypair.privateKey, balanceBound), token.ConfidentialBalanceInbox == null ? Promise.resolve(0n) : crypto.decryptAmount(token.ConfidentialBalanceInbox, keypair.privateKey, balanceBound)]);
               const assetScale = Number(this.selectedIssuance()?.AssetScale ?? 0);
               this.balance.set(this.formatAmount(spendingAmount, assetScale));
               this.inboxBalance.set(this.formatAmount(inboxAmount, assetScale));
               this.balanceError.set('');
          } catch (error) {
               this.balance.set('');
               this.inboxBalance.set('');
               this.balanceError.set(error instanceof Error ? error.message : 'Unable to load confidential balance.');
          }
     }

     private formatAmount(amount: bigint, scale: number): string {
          if (!scale) return amount.toString();
          const padded = amount.toString().padStart(scale + 1, '0');
          const whole = padded.slice(0, -scale);
          const fraction = padded.slice(-scale).replace(/0+$/, '');
          return fraction ? `${whole}.${fraction}` : whole;
     }

     submit(): void {
          if (!this.canSubmit()) return;
          this.request.emit({
               operation: this.operation(),
               issuanceId: this.mptStoreService.mptIssuanceId(),
               amount: this.amount().trim(),
               destination: this.destination().trim(),
          });
     }
}

import { Injectable, signal, inject } from '@angular/core';
import { XrplTransactionService } from '../xrpl-transactions/xrpl-transaction.service';
import { UtilsService } from '../utils/util-service/utils.service';
import { StorageService } from '../shared/local-storage/storage.service';
import { TransactionUiService } from '../transaction-ui/transaction-ui.service';
import { DownloadUtilService } from '../utils/download-util/download-util.service';
import { CopyUtilService } from '../utils/copy-util/copy-util.service';
import { WalletManagerService } from '../wallets/manager/wallet-manager.service';
import { ToastService } from '../utils/toast/toast.service';
import * as xrpl from 'xrpl';
import { TrustlineCurrencyService } from '../trustlines/trustline-currency/trustline-currency.service';
import { PerformanceBaseComponent } from '../../components/shared/performance-base/performance-base.component';
import { AccountConfiguratorStoreService } from '../account-configurator/account-configurator-store/account-configurator-store.service';
import { XrplTxOptionsStore } from '../../components/shared/stores/xrpl-tx-options.store';
import { CreateNftStoreService } from '../nft/nft-store/nft-store.service';

@Injectable({
     providedIn: 'root',
})
export class AcccountDataService extends PerformanceBaseComponent {
     public readonly utilsService = inject(UtilsService);
     private readonly storageService = inject(StorageService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly copyUtilService = inject(CopyUtilService);
     public readonly toastService = inject(ToastService);
     public readonly trustlineCurrency = inject(TrustlineCurrencyService);
     public readonly xrplTransactions = inject(XrplTransactionService);
     public readonly accountConfiguratorStoreService = inject(AccountConfiguratorStoreService);
     public readonly createNftStoreService = inject(CreateNftStoreService);
     public readonly xrplTxOptionsStore = inject(XrplTxOptionsStore);

     hasSignerList = signal<boolean>(false);

     refreshUiState(wallet: xrpl.Wallet, accountInfo: any, accountObjects: any): void {
          this.xrplTxOptionsStore.setField('ticketArray', accountObjects ? this.utilsService.getAccountTickets(accountObjects) : []);
          const store = this.accountConfiguratorStoreService;

          const { signerAccounts, signerQuorum } = accountObjects
               ? this.utilsService.checkForSignerAccounts(accountObjects)
               : { signerAccounts: [], signerQuorum: 1 };
          const hasSignerList = signerAccounts?.length > 0;
          store.setField('signerQuorum', signerQuorum);

          store.setField('multiSigningEnabled', hasSignerList);
          if (hasSignerList) {
               this.setupMultiSignersConfiguration(wallet, signerAccounts);
          } else {
               this.clearMultiSignersConfiguration();
          }

          this.setRegularKeyProperties(accountInfo);
     }

     public refreshUiStateAccountConfigure(wallet: xrpl.Wallet, env: any): void {
          this.setRegularKeyProperties(env.accountInfo);
          this.setDepositAuth(env);
          this.setNfTokenMinter(env);
          this.refreshUiAccountMetaData(env.accountInfo?.result?.account_data);
     }

     private setNfTokenMinter(env: any) {
          const nftTokenMinter = env.accountInfo?.result?.account_data.NFTokenMinter;
          this.setNfTokenMinterProperties(nftTokenMinter);
     }

     private setDepositAuth(env: any) {
          const preAuthAccounts = this.findDepositPreauthObjects(env.accountObjects);
          const authorizedCredentials = this.findDepositPreauthCredentials(env.accountObjects);
          const authorizedCredentialGroups = this.findDepositPreauthCredentialGroups(env.accountObjects);
          const hasPreAuthAccounts = preAuthAccounts?.length > 0 || authorizedCredentials.length > 0;
          this.accountConfiguratorStoreService.setField('authorizeCredentials', authorizedCredentials);
          this.accountConfiguratorStoreService.setField('authorizeCredentialDrafts', []);
          this.accountConfiguratorStoreService.setField('authorizeCredentialGroups', authorizedCredentialGroups);
          this.setDepositAuthProperties(hasPreAuthAccounts, preAuthAccounts, authorizedCredentials.length > 0);
     }

     setRegularKeyProperties(accountInfo: any) {
          const accountData = accountInfo?.result?.account_data;
          if (!accountData) {
               this.accountConfiguratorStoreService.setField('regularKeySigningEnabled', false);
               this.accountConfiguratorStoreService.setField('regularKeyAddress', '');
               this.accountConfiguratorStoreService.setField('regularKeySeed', '');
               return;
          }
          const hasRegularKey = !!accountData.RegularKey;
          const store = this.accountConfiguratorStoreService;
          store.setField('regularKeySigningEnabled', hasRegularKey);
          const rkProps = this.utilsService.setRegularKeyProperties(accountData.RegularKey, accountData.Account) || { regularKeyAddress: '', regularKeySeed: '' };
          store.setField('regularKeyAddress', rkProps.regularKeyAddress);
          store.setField('regularKeySeed', rkProps.regularKeySeed);
     }

     public setupMultiSignersConfiguration(wallet: xrpl.Wallet, signerAccounts: string[] = []): void {
          const storedEntries = this.storageService.get(`${wallet.classicAddress}signerEntries`) || [];
          const signerEntries = signerAccounts.length
               ? signerAccounts.map(value => {
                      const [Account, weight] = value.split('~');
                      const stored = storedEntries.find((entry: { Account: string }) => entry.Account === Account);
                      return {
                           Account,
                           seed: stored?.seed || '',
                           SignerWeight: Number(weight) || stored?.SignerWeight || 1,
                      };
                 })
               : storedEntries;
          const store = this.accountConfiguratorStoreService;
          store.setField('signers', signerEntries);
          store.setField('multiSignAddress', signerEntries.map((e: { Account: any }) => e.Account).join(',\n'));
          store.setField('multiSignSeeds', signerEntries.map((e: { seed: any }) => e.seed).join(',\n'));
     }

     public clearMultiSignersConfiguration(): void {
          const store = this.accountConfiguratorStoreService;
          store.setField('signerQuorum', 1);
          store.setField('signers', [{ Account: '', seed: '', SignerWeight: 1 }]);
          store.setField('multiSignAddress', 'No Multi-Sign address configured for account');
          store.setField('multiSignSeeds', '');
          this.storageService.removeValue('signerEntries');
     }

     findDepositPreauthObjects(accountObjects: xrpl.AccountObjectsResponse) {
          const depositPreauthAccounts: string[] = [];
          if (accountObjects.result && Array.isArray(accountObjects.result.account_objects)) {
               accountObjects.result.account_objects.forEach(obj => {
                    if (obj.LedgerEntryType === 'DepositPreauth' && obj.Authorize) {
                         depositPreauthAccounts.push(obj.Authorize);
                    }
               });
          }
          return depositPreauthAccounts;
     }

     findDepositPreauthCredentials(accountObjects: xrpl.AccountObjectsResponse): xrpl.AuthorizeCredential[] {
          const credentials: xrpl.AuthorizeCredential[] = [];
          const seen = new Set<string>();
          const subjectsByKey = new Map<string, string[]>();
          accountObjects.result?.account_objects?.forEach(obj => {
               if (obj.LedgerEntryType !== 'Credential') return;
               const issuer = (obj as any).Issuer?.trim();
               const credentialType = (obj as any).CredentialType?.trim();
               const subject = (obj as any).Subject?.trim();
               if (!issuer || !credentialType || !subject) return;
               const key = `${issuer}|${credentialType.toUpperCase()}`;
               const subjects = subjectsByKey.get(key) ?? [];
               if (!subjects.includes(subject)) subjects.push(subject);
               subjectsByKey.set(key, subjects);
          });
          if (accountObjects.result && Array.isArray(accountObjects.result.account_objects)) {
               accountObjects.result.account_objects.forEach(obj => {
                    if (obj.LedgerEntryType !== 'DepositPreauth') return;
                    const authorized = (obj as any).AuthorizeCredentials as xrpl.AuthorizeCredential[] | undefined;
                    authorized?.forEach(credential => {
                         const issuer = credential?.Credential?.Issuer?.trim();
                         const credentialType = credential?.Credential?.CredentialType?.trim();
                         if (!issuer || !credentialType) return;
                         const key = `${issuer}|${credentialType.toUpperCase()}`;
                         if (seen.has(key)) return;
                         seen.add(key);
                        const subjects = subjectsByKey.get(key) ?? [];
                        credentials.push({
                              Credential: {
                                   Issuer: issuer,
                                   CredentialType: credentialType,
                              },
                             ...(subjects.length > 0 ? { Subjects: subjects } : {}),
                        } as xrpl.AuthorizeCredential);
                    });
               });
          }
          return credentials;
     }

      findDepositPreauthCredentialGroups(accountObjects: xrpl.AccountObjectsResponse): xrpl.AuthorizeCredential[][] {
           const groups: xrpl.AuthorizeCredential[][] = [];
           if (!accountObjects.result || !Array.isArray(accountObjects.result.account_objects)) return groups;

           accountObjects.result.account_objects.forEach(obj => {
                if (obj.LedgerEntryType !== 'DepositPreauth') return;
                const authorized = (obj as any).AuthorizeCredentials as xrpl.AuthorizeCredential[] | undefined;
                if (!authorized?.length) return;

                const normalized = authorized
                     .map(credential => ({
                          Credential: {
                               Issuer: credential?.Credential?.Issuer?.trim(),
                               CredentialType: credential?.Credential?.CredentialType?.trim(),
                          },
                     }))
                     .filter(credential => credential.Credential.Issuer && credential.Credential.CredentialType);
                if (normalized.length > 0) groups.push(normalized as xrpl.AuthorizeCredential[]);
           });
           return groups;
      }

     setDepositAuthProperties(hasPreAuthAccounts: boolean, preAuthAccounts: string[], hasAuthorizedCredentials = false): void {
          const store = this.accountConfiguratorStoreService;
          store.setField('existingDepositAuthAddresses', hasPreAuthAccounts ? [...preAuthAccounts] : []);
          if (hasPreAuthAccounts) {
               store.setField(
                    'depositAuthAddresses',
                    preAuthAccounts.length > 0
                         ? preAuthAccounts.map(a => ({ account: a }))
                         : hasAuthorizedCredentials
                              ? [{ account: '' }]
                              : []
               );
               store.setField('isdepositAuthAddress', true);
               store.setField('depositAuthEnabled', true);
               return;
          }

          store.setField('depositAuthAddresses', [{ account: '' }]);
          store.setField('isdepositAuthAddress', false);
          store.setField('depositAuthEnabled', false);
          this.storageService.removeValue('depositAuthEntries');
     }

     setNfTokenMinterProperties(nftTokenMinter: string | undefined): void {
          const store = this.accountConfiguratorStoreService;
          const nftStore = this.createNftStoreService;
          if (nftTokenMinter) {
               store.setField('isAuthorizedNFTokenMinter', false);
               store.setField('isNFTokenMinterEnabled', true);
               store.setField('nfTokenMinterAddress', nftTokenMinter);
               nftStore.setField('nfTokenMinterAddress', nftTokenMinter);
          } else {
               store.setField('isAuthorizedNFTokenMinter', false);
               store.setField('isNFTokenMinterEnabled', false);
               store.setField('nfTokenMinterAddress', '');
          }
     }

     refreshUiAccountMetaData(accountData: any): void {
          this.clearUiIAccountMetaData();
          const { TickSize, TransferRate, Domain, MessageKey } = accountData;
          const hasMetaData = TickSize || TransferRate || Domain || MessageKey;
          const store = this.accountConfiguratorStoreService;
          if (hasMetaData) {
               store.setField('isUpdateMetaData', true);
               this.refreshUiIAccountMetaData(accountData);
          } else {
               store.setField('isUpdateMetaData', false);
          }
     }

     async refreshUiIAccountMetaData(accountInfo: any) {
          const { TickSize, TransferRate, Domain, MessageKey } = accountInfo;
          const store = this.accountConfiguratorStoreService;
          store.setField('tickSize', TickSize || '');
          store.setField('transferRate', TransferRate ? ((TransferRate / 1_000_000_000 - 1) * 100).toFixed(3) : '');
          store.setField('domain', Domain ? this.utilsService.decodeHex(Domain) : '');
          store.setField('isMessageKey', !!MessageKey);
     }

     clearUiIAccountMetaData() {
          const store = this.accountConfiguratorStoreService;
          store.setField('tickSize', '');
          store.setField('transferRate', '');
          store.setField('domain', '');
          store.setField('isMessageKey', false);
     }
}

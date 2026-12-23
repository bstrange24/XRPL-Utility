import { computed, inject, Injectable } from '@angular/core';
import { PerformanceBaseComponent } from '../../../components/shared/performance-base/performance-base.component';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import * as xrpl from 'xrpl';
import { AppConstants } from '../../../core/app.constants';
import { ToastService } from '../../utils/toast/toast.service';
import { PrepareTxEnvironmentResult } from '../../transaction-environment/tx-environment.service';
import { XRPL_ACCOUNT_FLAGS_CONFIG } from '../../../components/account-configurator/constants/account-configurator.flags';
import { ACCOUNT_CONFIG_TAB_META, ACCOUNT_CONFIG_TABS } from '../../../components/account-configurator/constants/account-configurator.ui';
import { AccountConfig, XrplAccountFlags } from '../../../components/account-configurator/constants/account-configurator.types';
import { AccountConfiguratorStoreService } from '../account-configurator-store/account-configurator-store.service';
import { StorageService } from '../../shared/local-storage/storage.service';
import { AccountConfiguratorOrchestratorService } from '../account-configurator-orchestrator/account-configurator-orchestrator.service';

@Injectable({
     providedIn: 'root',
})
export class AccountConfiguratorUtilService extends PerformanceBaseComponent {
     public readonly txUiService = inject(TransactionUiService);
     public readonly utilsService = inject(UtilsService);
     public readonly toastService = inject(ToastService);
     public readonly accountConfiguratorStoreService = inject(AccountConfiguratorStoreService);
     public readonly storageService = inject(StorageService);
     public readonly accountConfiguratorOrchestratorService = inject(AccountConfiguratorOrchestratorService);

     constructor() {
          super();
     }

     readonly modifyAccountFlagsSpecificKeys = [] as const;
     readonly modifyNftMinterSpecificKeys = ['nfTokenMinterAddress'] as const;
     readonly updateMetaDataSpecificKeys = ['tickSize', 'transferRate', 'domain', 'isMessageKey'] as const;
     readonly modifyRegularKeySpecificKeys = ['regularKeyAddress', 'regularKeySeed'] as const;
     readonly modifyMultiSignSpecificKeys = ['signerQuorum'] as const;
     readonly modifyDepositAuthSpecificKeys = [] as const;
     readonly accountFlagsConfig = XRPL_ACCOUNT_FLAGS_CONFIG;
     accountConfigTabs = ACCOUNT_CONFIG_TABS;
     accountConfigTabsMeta = ACCOUNT_CONFIG_TAB_META;

     readonly FLAG_VALUES = xrpl.AccountSetAsfFlags;
     flags: XrplAccountFlags = {
          asfRequireDest: false,
          asfRequireAuth: false,
          asfDisallowXRP: false,
          asfDisableMaster: false,
          asfNoFreeze: false,
          asfGlobalFreeze: false,
          asfDefaultRipple: false,
          asfDepositAuth: false,
          asfAuthorizedNFTokenMinter: false,
          asfDisallowIncomingNFTokenOffer: false,
          asfDisallowIncomingCheck: false,
          asfDisallowIncomingPayChan: false,
          asfDisallowIncomingTrustline: false,
          asfAllowTrustLineClawback: false,
          asfAllowTrustLineLocking: false,
     };

     onConfigurationChange() {
          this.resetFlags();

          const type = this.accountConfiguratorStoreService.configurationType() || '';
          const configActions: Record<string, () => void> = {
               holder: () => this.setHolder(),
               exchanger: () => this.setExchanger(),
               issuer: () => this.setIssuer(),
          };

          configActions[type]?.();
          this.updateFlagTotal();

          console.log('Configuration changed to:', this.accountConfiguratorStoreService.configurationType());
     }

     private buildTxLabel(defaultText: string) {
          return computed(() => {
               const step = this.txUiService.currentStep();
               if (step === 'idle') return defaultText;
               if (step === 'waiting_validation') return defaultText;
               return this.txUiService.stepMessage();
          });
     }

     readonly setMultiSignButtonLabel = this.buildTxLabel('Set Multi-Sign');
     readonly removeMultiSignButtonLabel = this.buildTxLabel('Remove Multi-Sign');
     readonly setRegularKeyButtonLabel = this.buildTxLabel('Set Regular Key');
     readonly removeRegularKeyButtonLabel = this.buildTxLabel('Remove Regular Key');
     readonly modifyAccountMetaDataButtonLabel = this.buildTxLabel('Modify Account Meta Data');
     readonly setDepositAuthButtonLabel = this.buildTxLabel('Set Deposit Authorization');
     readonly removeDepositAuthButtonLabel = this.buildTxLabel('Remove Deposit Authorization');
     readonly modifyAccountFlagsButtonLabel = this.buildTxLabel('Modify Account Flags');
     readonly setNftMinterButtonLabel = this.buildTxLabel('Set NFT Minter');
     readonly removeNftMinterButtonLabel = this.buildTxLabel('Remove NFT Minter');

     setAccountFlags(currentTab: string, accountInfo: xrpl.AccountInfoResponse) {
          if (currentTab === 'modifyAccountFlags') {
               AppConstants.FLAGS.forEach(flag => {
                    const flagKey = AppConstants.FLAGMAP[flag.name as keyof typeof AppConstants.FLAGMAP];
                    if (flagKey) {
                         const isEnabled = !!accountInfo.result.account_flags?.[flagKey as keyof typeof accountInfo.result.account_flags];
                         const flagName = flag.name as keyof XrplAccountFlags;
                         this.flags[flagName] = isEnabled;
                    }
               });
               this.updateFlagTotal();
          }
     }

     actionHandlers: Record<string, (config: AccountConfig, enabled: string) => Promise<any>> = {
          modifyAccountFlags: config => this.handleModifyAccountFlags(config),
          modifyDepositAuth: (config, enabled) => this.handleModifyDepositAuth(config, enabled),
          modifyMetaData: (config, enabled) => this.handleModifyMetaData(config, enabled),
          modifyMultiSigners: (config, enabled) => this.handleModifyMultiSigners(config, enabled),
          modifyRegularKey: (config, enabled) => this.handleModifyRegularKey(config, enabled),
     };

     async handleModifyAccountFlags(config: AccountConfig) {
          const { setFlags, clearFlags } = this.getFlagUpdates(config.preFetchedEnv?.accountInfo.result.account_flags);

          if (setFlags.length === 0 && clearFlags.length === 0) {
               this.toastService.info('No flag changes detected', AppConstants.TOAST.INFO);
               return;
          }

          const operations: Array<{
               operation: 'SetFlag' | 'ClearFlag';
               flagValue: number;
               flagName: string;
          }> = [];

          setFlags.forEach(f => {
               operations.push({
                    operation: 'SetFlag',
                    flagValue: f,
                    flagName: this.getFlagName(f),
               });
          });

          clearFlags.forEach(f => {
               operations.push({
                    operation: 'ClearFlag',
                    flagValue: f,
                    flagName: this.getFlagName(f),
               });
          });
          config.setFlags = setFlags;
          config.clearFlags = clearFlags;
          config.operations = operations;

          try {
               return await this.accountConfiguratorOrchestratorService.executeAccountSetFlagsTx('modifyAccountFlags', config);
          } catch (error: any) {
               throw new Error(error.message || 'Transaction failed');
          }
     }

     getFlagUpdates(currentFlags: any) {
          const setFlags: number[] = [];
          const clearFlags: number[] = [];

          AppConstants.FLAGS.forEach(flag => {
               const key = flag.name as keyof XrplAccountFlags;

               const desired = this.flags[key]; // ✅ SOURCE OF TRUTH
               const actual = !!currentFlags[flag.xrplName];

               if (desired && !actual) setFlags.push(flag.value);
               if (!desired && actual) clearFlags.push(flag.value);
          });

          return { setFlags, clearFlags };
     }

     getFlagUpdates1(currentFlags: any) {
          const setFlags: any[] = [];
          const clearFlags: any[] = [];

          AppConstants.FLAGS.forEach(flag => {
               const checkbox = document.getElementById(flag.name) as HTMLInputElement;
               if (!checkbox || !flag.xrplName) return;

               const desired = checkbox.checked;
               const actual = !!currentFlags[flag.xrplName];

               if (desired && !actual) setFlags.push(flag.value);
               if (!desired && actual) clearFlags.push(flag.value);
          });

          return { setFlags, clearFlags };
     }

     getFlagName(value: number): string {
          const appFlag = AppConstants.FLAGS.find(f => f.value === value)?.label;
          if (appFlag) return appFlag;

          const rippleFlags = this.decodeRippleStateFlags(value);
          if (rippleFlags.length > 0) return rippleFlags.join(', ');

          return `${value}`;
     }

     getFlagName1(value: string): string {
          // 1. Try AppConstants.FLAGS
          // const appFlag = AppConstants.FLAGS.find(f => f.value.toString() === value)?.name;
          const appFlag = AppConstants.FLAGS.find(f => f.value === Number(value))?.label;
          if (appFlag) {
               return appFlag;
          }

          // 2. Try decodeRippleStateFlags
          const rippleFlags = this.decodeRippleStateFlags(Number(value));
          if (rippleFlags.length > 0) {
               return rippleFlags.join(', ');
          }

          // 3. Fallback: return raw value
          return `${value}`;
     }

     decodeRippleStateFlags(flagValue: any) {
          const TRUSTLINE_FLAGS = {
               lsfAMMNode: 0x01000000, // 16777216
               lsfLowReserve: 0x00020000, // 65536
               lsfHighReserve: 0x00040000, // 131072
               lsfLowAuth: 0x00010000, // 262144
               lsfHighAuth: 0x00020000, // 524288
               lsfLowNoRipple: 0x00100000, // 1048576
               lsfHighNoRipple: 0x00200000, // 2097152
               lsfLowFreeze: 0x00400000, // 4194304
               lsfHighFreeze: 0x00800000, // 8388608
               lsfLowDeepFreeze: 0x02000000, // 33554432
               lsfHighDeepFreeze: 0x04000000, // 67108864
          };

          const results = [];

          for (const [name, bit] of Object.entries(TRUSTLINE_FLAGS)) {
               if ((flagValue & bit) !== 0) {
                    results.push(name);
               }
          }

          return results.length > 0 ? results : ['No Flags Set'];
     }

     async handleModifyDepositAuth(config: AccountConfig, enabled: string) {
          const entries = this.createDepsoitAuthEntries();
          const formatted = this.formatDepositAuthEntries(entries);
          const credentialAction = enabled === 'CY' || enabled === 'CN';
          const includeCredentialOptions = credentialAction;
          const draftGetter = (this.accountConfiguratorStoreService as any).authorizeCredentialDrafts;
          const authorizeCredentials = includeCredentialOptions
               ? (typeof draftGetter === 'function' ? draftGetter() : [])
               : [];
          const unauthorizeCredentials = includeCredentialOptions
               ? this.accountConfiguratorStoreService.unauthorizeCredentials()
               : [];
          const groupsGetter = (this.accountConfiguratorStoreService as any).authorizeCredentialGroups;
          const authorizeCredentialGroups = typeof groupsGetter === 'function'
               ? groupsGetter() as xrpl.AuthorizeCredential[][] 
               : [];
          let unauthorizeCredentialSets: xrpl.AuthorizeCredential[][] = [];
          let reauthorizeCredentials: xrpl.AuthorizeCredential[] = [];

          if (enabled === 'CN') {
               const groupsGetter = (this.accountConfiguratorStoreService as any).authorizeCredentialGroups;
               const groups = typeof groupsGetter === 'function'
                    ? groupsGetter() as xrpl.AuthorizeCredential[][] 
                    : [];
               const selectedKeys = new Set(
                    unauthorizeCredentials.map((credential: xrpl.AuthorizeCredential) =>
                         `${credential.Credential.Issuer}|${credential.Credential.CredentialType}`.toUpperCase()
                    )
               );

               groups.forEach(group => {
                    const selectedInGroup = group.filter(credential =>
                         selectedKeys.has(`${credential.Credential.Issuer}|${credential.Credential.CredentialType}`.toUpperCase())
                    );
                    if (selectedInGroup.length === 0) return;

                    unauthorizeCredentialSets.push(group);
                    group.forEach(credential => {
                         const key = `${credential.Credential.Issuer}|${credential.Credential.CredentialType}`.toUpperCase();
                         if (!selectedKeys.has(key) && !reauthorizeCredentials.some(item =>
                              `${item.Credential.Issuer}|${item.Credential.CredentialType}`.toUpperCase() === key
                         )) {
                              reauthorizeCredentials.push(credential);
                         }
                    });
               });
               if (unauthorizeCredentialSets.length === 0) {
                    unauthorizeCredentialSets = [unauthorizeCredentials];
               }
          }

          const credentialAuthorizeFlag = enabled === 'CY' ? 'Y' : enabled === 'CN' ? 'N' : enabled;
          const hasCredentialSelection = credentialAuthorizeFlag === 'Y'
              ? authorizeCredentials.length > 0
              : unauthorizeCredentials.length > 0;

          if (!credentialAction && !formatted.length) {
               throw new Error('Deposit Auth address list is empty.');
          }
          if (credentialAction && !hasCredentialSelection) {
               throw new Error('At least one credential must be provided.');
          }

          config.depsositAuthEntries = entries;
          config.formattedDepsositAuthEntries = formatted;
          config.authorizeFlag = credentialAuthorizeFlag;
          const uniqueAuthorizeCredentials = new Map<string, xrpl.AuthorizeCredential>();
          authorizeCredentials.forEach((credential: any) => {
               const resolvedCredential: xrpl.AuthorizeCredential = {
                    Credential: {
                         Issuer: credential.ResolvedIssuer || credential.Credential.Issuer,
                         CredentialType: credential.ResolvedCredentialType || credential.Credential.CredentialType,
                    },
               };
               const key = `${resolvedCredential.Credential.Issuer}|${resolvedCredential.Credential.CredentialType}`.toUpperCase();
               uniqueAuthorizeCredentials.set(key, resolvedCredential);
          });
          config.authorizeCredentials = [...uniqueAuthorizeCredentials.values()];
          const authorizeCredentialSets: xrpl.AuthorizeCredential[][] = [];
          const existingCredentialItems = (this.accountConfiguratorStoreService as any).authorizeCredentials?.() as (xrpl.AuthorizeCredential & { Subjects?: string[] })[] | undefined;
          authorizeCredentials.forEach((draft: any) => {
               const subject = draft?.Subject?.trim();
               if (!subject) return;
               const setByKey = new Map<string, xrpl.AuthorizeCredential>();

               (existingCredentialItems ?? []).forEach(existing => {
                    const existingSubjects = (existing as any).Subjects as string[] | undefined;
                    if (existingSubjects?.some(value => value.toUpperCase() === subject.toUpperCase())) {
                         setByKey.set(
                              `${existing.Credential.Issuer}|${existing.Credential.CredentialType}`.toUpperCase(),
                              existing
                         );
                    }
               });

               authorizeCredentials
                    .filter((item: any) => item?.Subject?.trim()?.toUpperCase() === subject.toUpperCase())
                    .forEach((item: any) => {
                         const credential: xrpl.AuthorizeCredential = {
                              Credential: {
                                   Issuer: item.ResolvedIssuer || item.Credential.Issuer,
                                   CredentialType: item.ResolvedCredentialType || item.Credential.CredentialType,
                              },
                         };
                         setByKey.set(
                              `${credential.Credential.Issuer}|${credential.Credential.CredentialType}`.toUpperCase(),
                              credential
                         );
                    });

               const set = [...setByKey.values()];
               const setKey = set
                    .map(credential => `${credential.Credential.Issuer}|${credential.Credential.CredentialType}`.toUpperCase())
                    .sort()
                    .join(',');
               if (set.length > 0 && !authorizeCredentialSets.some(existingSet =>
                    existingSet
                         .map(credential => `${credential.Credential.Issuer}|${credential.Credential.CredentialType}`.toUpperCase())
                         .sort()
                         .join(',') === setKey
               )) {
                    authorizeCredentialSets.push(set);
               }
          });
          config.authorizeCredentialSets = authorizeCredentialSets;
          config.unauthorizeCredentials = unauthorizeCredentials;
          config.unauthorizeCredentialSets = unauthorizeCredentialSets;
          config.reauthorizeCredentials = reauthorizeCredentials;
          config.authorizeCredentialGroups = authorizeCredentialGroups;
          config.includeCredentialOptions = includeCredentialOptions;

          try {
               return await this.accountConfiguratorOrchestratorService.executeDepositAuthTx('modifyDepositAuth', config);
          } catch (error: any) {
               console.error('Error modifying depist auth', error);
               throw new Error(error.message || 'Transaction failed');
          }
     }

     private async handleModifyMetaData(config: AccountConfig, enabled: string): Promise<{ success: boolean; error?: string } | null> {
          try {
               // Enable or disable NFT minter
               if (enabled === 'Y' || enabled === 'N') {
                    if (config.account?.delegatorAddress?.trim()) {
                         throw new Error('NFT minter cannot be changed through a delegation.');
                    }
                    config.enableNftMinter = enabled;
                    return await this.accountConfiguratorOrchestratorService.executeModifyAccountTx('modifyMetaData', config);
               }

               // Otherwise update metadata fields
               return await this.accountConfiguratorOrchestratorService.executeModifyAccountTx('updateMetaData', config);
          } catch (error: any) {
               console.error('Error modifying metadata', error);
               throw new Error(error.message || 'Transaction failed');
          }
     }

     async handleModifyMultiSigners(config: AccountConfig, enabled: string) {
          const signerEntries = this.createSignerEntries();
          const formatted = this.formatSignerEntries(signerEntries);

          if (!formatted.length) {
               throw new Error('Multi Signer list is empty.');
          }

          config.account.signerEntries = signerEntries;
          config.account.formattedSignerEntries = formatted;
          config.account.enableMultiSignFlag = enabled;
          console.log('config: ', config.account);

          try {
               return await this.accountConfiguratorOrchestratorService.executeModifyAccountTx('modifyMultiSigners', config);
          } catch (error: any) {
               console.error('Error modifying multi sign', error);
               throw new Error(error.message || 'Transaction failed');
          }
     }

     private async handleModifyRegularKey(config: AccountConfig, enabled: string): Promise<{ success: boolean; error?: string } | null> {
          try {
               config.enableRegularKeyFlag = enabled;
               console.error('config.enableRegularKeyFlag: ', config.enableRegularKeyFlag);

               return await this.accountConfiguratorOrchestratorService.executeModifyAccountTx('modifyRegularKey', config);
          } catch (error: any) {
               console.error('Error modifying regular key', error);
               throw new Error(error.message || 'Transaction failed');
          }
     }

     handlePostSuccess(tab: string, config: AccountConfig, envRef: any) {
          const store = this.accountConfiguratorStoreService;
          const walletAddress = envRef.wallet.classicAddress;
          switch (tab) {
               case 'modifyMultiSigners':
                    if (config.account.enableMultiSignFlag === 'Y') {
                         const entries = config.account.signerEntries || [];
                         this.storageService.set(`${walletAddress}signerEntries`, entries);

                         store.setField('signers', entries);
                         store.setField('multiSignAddress', entries.map((e: { Account: any }) => e.Account).join(',\n'));
                         store.setField('multiSignSeeds', entries.map((e: { seed: any }) => e.seed || '').join(',\n'));
                         store.setField('multiSigningEnabled', true);
                         store.setField('signerQuorum', config.account.signerQuorum || 1);
                    } else {
                         this.storageService.removeValue(`${walletAddress}signerEntries`);
                         store.setField('signers', [{ Account: '', seed: '', SignerWeight: 1 }]);
                         store.setField('multiSignAddress', '');
                         store.setField('multiSignSeeds', '');
                         store.setField('multiSigningEnabled', false);
                         store.setField('signerQuorum', 1);
                    }
                    break;
               case 'modifyRegularKey': {
                    const regularKey = walletAddress + 'regularKey';
                    const regularKeySeed = walletAddress + 'regularKeySeed';

                    if (config.enableRegularKeyFlag === 'Y') {
                         this.storageService.set(regularKey, config.regularKeyAddress);
                         this.storageService.set(regularKeySeed, config.regularKeySeed);
                    } else {
                         store.setField('regularKeyAddress', '');
                         store.setField('regularKeySeed', '');

                         this.storageService.removeValue(regularKey);
                         this.storageService.removeValue(regularKeySeed);
                    }
                    break;
               }
          }
     }

     validateQuorum() {
          const totalWeight = this.accountConfiguratorStoreService.signers().reduce((sum: any, s: { SignerWeight: any }) => sum + (s.SignerWeight || 0), 0);
          const quorum = this.accountConfiguratorStoreService.signerQuorum();
          if (quorum > totalWeight) {
               const store = this.accountConfiguratorStoreService;
               store.setField('signerQuorum', Math.floor(quorum));
          }
     }

     validateQuorum1() {
          const totalWeight = this.accountConfiguratorStoreService.signers().reduce((sum: any, s: { SignerWeight: any }) => sum + (s.SignerWeight || 0), 0);
          if (this.accountConfiguratorStoreService.signerQuorum() > totalWeight) {
               const store = this.accountConfiguratorStoreService;
               store.setField('signerQuorum', Math.floor(totalWeight));
          }
     }

     addSigner() {
          const store = this.accountConfiguratorStoreService;
          store.addSigner({
               Account: '',
               seed: '',
               SignerWeight: 1,
          });
     }

     removeSigner(index: number) {
          const store = this.accountConfiguratorStoreService;
          store.removeSigner(index);
     }

     addDepositAuthAddresses() {
          const store = this.accountConfiguratorStoreService;
          store.addDepositAuthAddress({
               Account: '',
               SignerWeight: 1,
          });
     }

     removeDepositAuthAddresses(index: number) {
          const store = this.accountConfiguratorStoreService;
          store.removeDepositAuthAddress(index);
     }

     onNoFreezeChange() {
          if (this.flags.asfNoFreeze) {
               alert('Prevent Freezing Trust Lines (No Freeze) cannot be unset!');
          }
     }

     onClawbackChange() {
          if (this.flags.asfAllowTrustLineClawback) {
               alert('Trust Line Clawback cannot be unset!');
          }
     }

     hasFieldsToUpdate(env: PrepareTxEnvironmentResult): boolean {
          return !!(this.accountConfiguratorStoreService.tickSize() || this.accountConfiguratorStoreService.transferRate() || (this.accountConfiguratorStoreService.isMessageKey() && env.wallet.publicKey) || (this.accountConfiguratorStoreService.domain() && this.accountConfiguratorStoreService.domain().trim() !== ''));
     }

     formatSignerEntries(signerEntries: { Account: string; SignerWeight: number; seed: string }[]) {
          return signerEntries.map(entry => ({
               SignerEntry: {
                    Account: entry.Account,
                    SignerWeight: entry.SignerWeight,
               },
          }));
     }

     formatDepositAuthEntries(signerEntries: { Account: string }[]) {
          return signerEntries.map(entry => ({
               SignerEntry: {
                    Account: entry.Account,
               },
          }));
     }

     createSignerEntries() {
          return this.accountConfiguratorStoreService
               .signers()
               .filter((s: { Account: any; SignerWeight: number }) => s.Account && s.SignerWeight > 0)
               .map((s: { Account: any; SignerWeight: any; seed: any }) => ({
                    Account: s.Account,
                    SignerWeight: Number(s.SignerWeight),
                    seed: s.seed,
               }));
     }

     createDepsoitAuthEntries() {
          return this.accountConfiguratorStoreService
               .depositAuthAddresses()
               .filter((s: { account: any }) => s.account)
               .map((s: { account: any }) => ({
                    Account: s.account,
               }));
     }

     clearUiIAccountMetaData() {
          const store = this.accountConfiguratorStoreService;
          store.setField('tickSize', '');
          store.setField('transferRate', '');
          store.setField('domain', '');
          store.setField('isMessageKey', false);
     }

     toggleMessageKey() {
          const store = this.accountConfiguratorStoreService;
          if (this.accountConfiguratorStoreService.isMessageKey()) {
               store.setField('isMessageKey', false);
          } else {
               store.setField('isMessageKey', true);
          }
     }

     resetFlags() {
          Object.keys(this.flags).forEach(key => (this.flags[key as keyof XrplAccountFlags] = false));

          ['domainField', 'transferRateField', 'tickSizeField'].forEach(id => {
               const elem = document.getElementById(id) as HTMLInputElement | null;
               if (elem) elem.value = '';
          });
     }

     setHolder() {
          // Update flags for Holder configuration
          this.flags.asfRequireDest = false;
          this.flags.asfRequireAuth = false;
          this.flags.asfDisallowXRP = false;
          this.flags.asfDisableMaster = false;
          this.flags.asfNoFreeze = false;
          this.flags.asfGlobalFreeze = false;
          this.flags.asfDefaultRipple = false;
          this.flags.asfDepositAuth = false;
          this.flags.asfAllowTrustLineClawback = false;
          this.flags.asfDisallowIncomingNFTokenOffer = false;
          this.flags.asfDisallowIncomingCheck = false;
          this.flags.asfDisallowIncomingPayChan = false;
          this.flags.asfDisallowIncomingTrustline = false;
     }

     setExchanger() {
          // Update flags for Exchanger configuration
          this.flags.asfRequireDest = true;
          this.flags.asfRequireAuth = false;
          this.flags.asfDisallowXRP = false;
          this.flags.asfDisableMaster = false;
          this.flags.asfNoFreeze = false;
          this.flags.asfGlobalFreeze = false;
          this.flags.asfDefaultRipple = true;
          this.flags.asfDepositAuth = false;
          this.flags.asfAuthorizedNFTokenMinter = false;
          this.flags.asfDisallowIncomingNFTokenOffer = true;
          this.flags.asfDisallowIncomingCheck = false;
          this.flags.asfDisallowIncomingPayChan = true;
          this.flags.asfDisallowIncomingTrustline = false;
          this.flags.asfAllowTrustLineClawback = false;
          this.flags.asfAllowTrustLineLocking = false;
     }

     setIssuer() {
          // Update flags for Issuer configuration
          this.flags.asfRequireDest = false;
          this.flags.asfRequireAuth = false;
          this.flags.asfDisallowXRP = false;
          this.flags.asfDisableMaster = false;
          this.flags.asfNoFreeze = false;
          this.flags.asfGlobalFreeze = false;
          this.flags.asfDefaultRipple = true;
          this.flags.asfDepositAuth = false;
          this.flags.asfAuthorizedNFTokenMinter = false;
          this.flags.asfDisallowIncomingNFTokenOffer = true;
          this.flags.asfDisallowIncomingCheck = true;
          this.flags.asfDisallowIncomingPayChan = true;
          this.flags.asfDisallowIncomingTrustline = false;
          this.flags.asfAllowTrustLineClawback = true;
          this.flags.asfAllowTrustLineLocking = true;
     }

     getFlagNames(results: any): string {
          return results
               .map((r: any) =>
                    r.flagName
                         .replace(/^asf/, '')
                         .replaceAll(/([A-Z])/g, ' $1')
                         .replaceAll(/\bN F T\b/g, 'NFT')
                         .replaceAll(/\bI O U\b/g, 'IOU')
                         .replaceAll(/\bX R P\b/g, 'XRP')
                         .trim()
               )
               .join(' - ');
     }

     toggleFlag(key: 'asfRequireDest' | 'asfRequireAuth' | 'asfDisallowXRP' | 'asfDisableMaster' | 'asfNoFreeze' | 'asfGlobalFreeze' | 'asfDefaultRipple' | 'asfDepositAuth' | 'asfAuthorizedNFTokenMinter' | 'asfDisallowIncomingNFTokenOffer' | 'asfDisallowIncomingCheck' | 'asfDisallowIncomingPayChan' | 'asfDisallowIncomingTrustline' | 'asfAllowTrustLineClawback' | 'asfAllowTrustLineLocking') {
          this.flags[key] = !this.flags[key];
          this.updateFlagTotal();
     }

     updateFlagTotal() {
          let sum = 0;
          (Object.keys(this.flags) as (keyof typeof this.flags)[]).forEach(key => {
               if (this.flags[key]) {
                    sum |= 1 << this.FLAG_VALUES[key];
               }
          });

          this.accountConfiguratorStoreService.setField('totalFlagsValue', sum);
          this.accountConfiguratorStoreService.setField('totalFlagsHex', '0x' + sum.toString(16).toUpperCase().padStart(8, '0'));
     }

     preventNegative(event: KeyboardEvent): void {
          if (event.key === '-' || event.key === 'e') {
               event.preventDefault();
          }
     }
}

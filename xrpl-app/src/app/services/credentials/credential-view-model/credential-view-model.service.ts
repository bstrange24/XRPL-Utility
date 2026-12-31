import { computed, inject, Injectable, signal } from '@angular/core';
import { CredentialStore } from '../credential-store/credential-store.service';
import { CredentialUtilService } from '../credential-util/credential-util.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { CredentialActionTypes, CredentialItem, CredentialItemVm } from '../../../components/credentials/constants/credential.types';

@Injectable({
     providedIn: 'root',
})
export class CredentialViewModelService {
     private readonly credentialStore = inject(CredentialStore);
     private readonly credentialUtilService = inject(CredentialUtilService);
     private readonly walletManager = inject(WalletManagerService);
     public readonly txUiService = inject(TransactionUiService);
     readonly activeTab = signal<CredentialActionTypes>('createCredential');

     readonly issuedByMe = computed(() => this.credentialStore.existingCredentials());
     readonly issuedToMe = computed(() => this.credentialStore.subjectCredentials());
     readonly pendingIssued = computed(() => this.issuedByMe().filter((c: CredentialItem) => !this.credentialUtilService.isCredentialAccepted(c)));
     readonly acceptedIssued = computed(() => this.issuedByMe().filter((c: CredentialItem) => this.credentialUtilService.isCredentialAccepted(c)));
     readonly pendingToAccept = computed(() => this.issuedToMe().filter((c: CredentialItem) => !this.credentialUtilService.isCredentialAccepted(c)));
     readonly acceptedByMe = computed(() => this.issuedToMe().filter((c: CredentialItem) => this.credentialUtilService.isCredentialAccepted(c)));

     /** All credentials for the selected wallet, independent of the last operation tab. */
     readonly workspaceCredentials = computed<CredentialItemVm[]>(() => {
          const wallet = this.walletManager.getSelectedWallet();
          if (!wallet) return [];
          const loadedAddress = this.credentialStore.loadedAddress();
          const selectedAddress = wallet.classicAddress || wallet.address;
          if (loadedAddress && selectedAddress && loadedAddress !== selectedAddress) return [];

          const walletAddress = wallet.classicAddress || wallet.address;
          const normalize = (c: CredentialItem): CredentialItemVm => ({
               ...c,
               accepted: this.credentialUtilService.isCredentialAccepted(c),
               issuedByMe: c.Issuer === walletAddress,
               selectable: true,
               expired: this.credentialUtilService.isCredentialExpired(c),
          });
          const issued = (this.credentialStore.existingCredentials() ?? []).map(c => normalize(c));
          const received = (this.credentialStore.subjectCredentials() ?? []).map(c => normalize(c));
          const seen = new Set<string>();
          const list: CredentialItemVm[] = [];
          for (const credential of [...issued, ...received]) {
               const key = credential.index;
               if (key && seen.has(key)) continue;
               if (key) seen.add(key);
               list.push(credential);
          }
          return list;
     });

     /** Fully reactive credential VM */
     readonly credentialVm = computed<{ list: CredentialItemVm[]; dropdown: { id: string; display: string; secondary: string; issuer: string; subject: string; expiration: string; pending: boolean; status: 'Accepted' | 'Pending' | 'Expired'; detailFields: { label: string; value: string }[] }[]; stats: any; hasCredentials: boolean }>(() => {
          const wallet = this.walletManager.getSelectedWallet();
          const tab = this.activeTab();

          if (!wallet) return { list: [], dropdown: [], stats: {}, hasCredentials: false };

          const issued = this.credentialStore.existingCredentials() ?? [];
          const received = this.credentialStore.subjectCredentials() ?? [];
          const walletAddress = wallet.address;

          // FIXED: Normalize with actual wallet verification
          const normalize = (c: CredentialItem): CredentialItemVm => ({
               ...c,
               accepted: this.credentialUtilService.isCredentialAccepted(c),
               issuedByMe: c.Issuer === walletAddress, // Actual verification against wallet
               // Verification is a ledger lookup that any account can perform, including the subject.
               selectable: tab !== 'createCredential',
               expired: this.credentialUtilService.isCredentialExpired(c), // Use util method
          });

          const allIssued = issued.map(c => normalize(c));
          const allReceived = received.map(c => normalize(c));

          const pendingIssued = allIssued.filter(c => !c.accepted);
          const acceptedIssued = allIssued.filter(c => c.accepted);
          const pendingReceived = allReceived.filter(c => !c.accepted);
          const acceptedReceived = allReceived.filter(c => c.accepted);

          let list: CredentialItemVm[] = [];
          switch (tab) {
               case 'createCredential':
                    list = [...pendingIssued, ...acceptedIssued];
                    break;
               case 'deleteCredential': {
                    // The issuer or the subject can delete a credential, so include credentials issued to this wallet.
                    const seen = new Set<string>();
                    list = [...pendingIssued, ...acceptedIssued, ...pendingReceived, ...acceptedReceived].filter(c => {
                         if (c.index && seen.has(c.index)) return false;
                         if (c.index) seen.add(c.index);
                         return true;
                    });
                    break;
               }
               case 'acceptCredential':
                    list = pendingReceived;
                    break;
               case 'verifyCredential':
                    list = [...pendingIssued, ...acceptedIssued, ...pendingReceived, ...acceptedReceived];
                    break;
          }

          const dropdown = list.map(c => {
               const status: 'Accepted' | 'Pending' | 'Expired' = c.expired ? 'Expired' : c.accepted ? 'Accepted' : 'Pending';
               const subject = c.Subject ? `${c.Subject.slice(0, 8)}...${c.Subject.slice(-6)}` : 'Unknown';
               const issuer = c.Issuer ? `${c.Issuer.slice(0, 8)}...${c.Issuer.slice(-6)}` : 'Unknown';

               return {
                    id: c.index,
                    display: c.CredentialType || 'Unknown',
                    secondary: `Status: ${status} | Issuer: ${issuer} | Subject: ${subject} | Expires: ${c.Expiration || 'N/A'} | ID: ${c.index.slice(0, 12)}...`,
                    issuer,
                    subject,
                    expiration: c.Expiration || 'N/A',
                    pending: status === 'Pending',
                    status,
                    detailFields: [
                         { label: 'Credential ID', value: c.index },
                         { label: 'Credential Issuer', value: c.Issuer || 'Unknown' },
                         { label: 'Credential Subject', value: c.Subject || 'Unknown' },
                    ],
               };
          });

          return {
               list,
               dropdown,
               stats: {
                    issued: issued.length,
                    received: received.length,
                    pendingIssued: pendingIssued.length,
                    acceptedIssued: acceptedIssued.length,
                    pendingReceived: pendingReceived.length,
                    acceptedReceived: acceptedReceived.length,
               },
               hasCredentials: list.length > 0,
          };
     });

     readonly selectedCredentialIsExpired = computed<boolean>(() => {
          const selectedId = this.credentialStore.credentialID();
          if (!selectedId) return false;

          const credsVm = this.credentialVm();
          const selectedCred = credsVm.list.find(c => c.index === selectedId);

          return selectedCred?.expired ?? false;
     });

     /** Main VM for templates */
     readonly vm = computed(() => {
          const tab = this.activeTab();
          const wallet = this.walletManager.getSelectedWallet();
          const creds = this.credentialVm();

          const selectedId = this.credentialStore.credentialID();
          const selectedCredentialItem = selectedId ? (creds.dropdown.find((i: { id: string }) => i.id === selectedId) ?? null) : null;

          return {
               tab,
               wallet,
               walletName: wallet?.name || 'Selected wallet',
               address: wallet?.address ?? '',
               selectedCredentialItem,
               summaryMessage: this.summaryMessage(tab),
               actionButtonLabel: this.actionButtonLabel(tab),
               actionButtonClass: this.actionButtonClass(tab),
               hasCredentials: creds.hasCredentials,
          };
     });

     readonly credentialStats = computed(() => {
          const issuedByMe = this.issuedByMe();
          const issuedToMe = this.issuedToMe();

          const pendingIssued = this.pendingIssued();
          const acceptedIssued = this.acceptedIssued();

          const pendingToAccept = this.pendingToAccept();
          const acceptedByMe = this.acceptedByMe();

          return {
               issuedByMe,
               issuedToMe,
               pendingIssued,
               acceptedIssued,
               pendingToAccept,
               acceptedByMe,

               counts: {
                    issued: issuedByMe.length,
                    received: issuedToMe.length,
                    pendingIssued: pendingIssued.length,
                    acceptedIssued: acceptedIssued.length,
                    pendingToAccept: pendingToAccept.length,
                    acceptedByMe: acceptedByMe.length,
               },
          };
     });

     readonly createCredentialButtonLabel = this.buildTxLabel('Create Credential');
     readonly acceptCredentialsButtonLabel = this.buildTxLabel('Accept Credential');
     readonly deleteCredentialsButtonLabel = this.buildTxLabel('Delete Credential');
     readonly verifyCredentialLabel = this.buildTxLabel('Verify Credential');

     private buildTxLabel(defaultText: string) {
          return computed(() => {
               const step = this.txUiService.currentStep();
               if (step === 'idle') return defaultText;
               // if (step === 'waiting_validation') return 'Waiting for ledger validation...';
               return this.txUiService.stepMessage();
          });
     }

     actionButtonLabel(tab: CredentialActionTypes) {
          switch (tab) {
               case 'createCredential':
                    return this.createCredentialButtonLabel();
               case 'acceptCredential':
                    return this.acceptCredentialsButtonLabel();
               case 'deleteCredential':
                    return this.deleteCredentialsButtonLabel();
               case 'verifyCredential':
                    return this.verifyCredentialLabel();
          }
     }

     actionButtonClass(tab: CredentialActionTypes) {
          switch (tab) {
               case 'createCredential':
                    return 'btn-primary';
               case 'acceptCredential':
                    return 'btn-purple';
               case 'deleteCredential':
                    return 'btn-primary-red';
               case 'verifyCredential':
                    return 'btn-amber';
          }
     }

     credentialsToShow(tab: CredentialActionTypes) {
          const s = this.credentialStats();

          switch (tab) {
               case 'createCredential':
                    return [...s.pendingIssued, ...s.acceptedIssued];
               case 'acceptCredential':
                    return s.pendingToAccept.length ? s.pendingToAccept : s.acceptedByMe;
               case 'deleteCredential':
                    return s.issuedByMe;
               case 'verifyCredential':
                    return [...s.pendingToAccept, ...s.acceptedByMe, ...s.pendingIssued, ...s.acceptedIssued];
          }
     }

     summaryMessage(tab: CredentialActionTypes) {
          const s = this.credentialStats();

          switch (tab) {
               case 'createCredential':
                    if (s.counts.issued === 0) return ' has not issued any credentials yet.';
                    return ` has issued <strong>${s.counts.issued}</strong> credential${s.counts.issued === 1 ? '' : 's'}.`;
               case 'acceptCredential':
                    if (s.counts.pendingToAccept === 0) return ' has no pending credentials to accept.';
                    return ` has <strong>${s.counts.pendingToAccept}</strong> credential${s.counts.pendingToAccept === 1 ? '' : 's'} pending acceptance.`;
               case 'deleteCredential':
                    if (s.counts.issued === 0) return ' has no credentials to delete.';
                    return ` has <strong>${s.counts.issued}</strong> issued credential${s.counts.issued === 1 ? '' : 's'} that can be deleted.`;
               case 'verifyCredential': {
                    const total = s.counts.issued + s.counts.received;
                    if (total === 0) return ' is not involved in any credentials.';
                    return ` is involved in <strong>${total}</strong> credential${total === 1 ? '' : 's'} — Received: ${s.counts.received} • Issued: ${s.counts.issued}`;
               }
          }
     }
}

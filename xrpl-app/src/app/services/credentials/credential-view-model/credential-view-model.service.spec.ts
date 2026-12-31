import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { CredentialViewModelService } from './credential-view-model.service';
import { CredentialStore } from '../credential-store/credential-store.service';
import { CredentialUtilService } from '../credential-util/credential-util.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { CredentialActionTypes, CredentialItem } from '../../../components/credentials/constants/credential.types';

describe('CredentialViewModelService', () => {
     let service: CredentialViewModelService;
     let credentialStoreMock: any;
     let credentialUtilServiceMock: any;
     let walletManagerMock: any;
     let txUiServiceMock: any;

     const mockWallet = {
          address: 'rTestWallet',
          name: 'Test Wallet',
     };

     const mockIssuedCredentials: CredentialItem[] = [
          {
               index: 'cred1',
               CredentialType: 'KYC-LEVEL-1',
               Expiration: 'N/A',
               Issuer: 'rTestWallet',
               Subject: 'rSubject123456789',
               URI: '',
               Flags: 0,
          },
          {
               index: 'cred2',
               CredentialType: 'AML',
               Expiration: '2027-01-01',
               Issuer: 'rTestWallet',
               Subject: 'rSubject2',
               URI: '',
               Flags: 65536,
          },
     ];

     const mockReceivedCredentials: CredentialItem[] = [
          {
               index: 'cred3',
               CredentialType: 'KYC-LEVEL-2',
               Expiration: 'N/A',
               Issuer: 'rOtherIssuer123456789',
               Subject: 'rTestWallet',
               URI: '',
               Flags: 0,
          },
          {
               index: 'cred4',
               CredentialType: 'Security Clearance',
               Expiration: '2027-01-01',
               Issuer: 'rOtherIssuer123456789',
               Subject: 'rTestWallet',
               URI: '',
               Flags: 65536,
          },
     ];

     beforeEach(() => {
          credentialStoreMock = {
               existingCredentials: signal([...mockIssuedCredentials]),
               subjectCredentials: signal([...mockReceivedCredentials]),
               credentialID: signal(''),
          };

          credentialUtilServiceMock = {
               isCredentialExpired: jasmine.createSpy('isCredentialExpired').and.returnValue(false),
               isCredentialAccepted: jasmine.createSpy('isCredentialAccepted').and.callFake((cred: CredentialItem) => {
                    return cred.Flags === 65536;
               }),
          };

          walletManagerMock = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue(mockWallet),
          };

          txUiServiceMock = {
               currentStep: signal('idle'),
               stepMessage: signal(''),
          };

          TestBed.configureTestingModule({
               providers: [CredentialViewModelService, { provide: CredentialStore, useValue: credentialStoreMock }, { provide: CredentialUtilService, useValue: credentialUtilServiceMock }, { provide: WalletManagerService, useValue: walletManagerMock }, { provide: TransactionUiService, useValue: txUiServiceMock }],
          });

          service = TestBed.inject(CredentialViewModelService);
     });

     it('should create', () => {
          expect(service).toBeTruthy();
     });

     describe('activeTab', () => {
          it('should default to createCredential', () => {
               expect(service.activeTab()).toBe('createCredential');
          });

          it('should be settable', () => {
               service.activeTab.set('acceptCredential');
               expect(service.activeTab()).toBe('acceptCredential');
          });
     });

     describe('issuedByMe and issuedToMe', () => {
          it('should return existing credentials', () => {
               expect(service.issuedByMe()).toEqual(mockIssuedCredentials);
          });

          it('should return subject credentials', () => {
               expect(service.issuedToMe()).toEqual(mockReceivedCredentials);
          });

          it('should react to credential store updates', () => {
               const updated = [{ ...mockIssuedCredentials[0], index: 'updated' }];
               credentialStoreMock.existingCredentials.set(updated);

               expect(service.issuedByMe()).toEqual(updated);
          });
     });

     describe('credential acceptance computed signals', () => {
          it('should return non-accepted issued credentials', () => {
               expect(service.pendingIssued().map((c: any) => c.index)).toEqual(['cred1']);
          });

          it('should return accepted issued credentials', () => {
               expect(service.acceptedIssued().map((c: any) => c.index)).toEqual(['cred2']);
          });

          it('should return non-accepted received credentials', () => {
               expect(service.pendingToAccept().map((c: any) => c.index)).toEqual(['cred3']);
          });

          it('should return accepted received credentials', () => {
               expect(service.acceptedByMe().map((c: any) => c.index)).toEqual(['cred4']);
          });

          it('should react to updated credential acceptance status', () => {
               credentialStoreMock.existingCredentials.set([
                    { ...mockIssuedCredentials[0], Flags: 65536 },
                    { ...mockIssuedCredentials[1], Flags: 0 },
               ]);

               expect(service.pendingIssued().map((c: any) => c.index)).toEqual(['cred2']);
               expect(service.acceptedIssued().map((c: any) => c.index)).toEqual(['cred1']);
          });
     });

     describe('credentialVm', () => {
          it('should return an empty VM when no wallet is selected', () => {
               walletManagerMock.getSelectedWallet.and.returnValue(null);

               expect(service.credentialVm()).toEqual({
                    list: [],
                    dropdown: [],
                    stats: {},
                    hasCredentials: false,
               });
          });

          it('should use empty arrays when credential store values are nullish', () => {
               credentialStoreMock.existingCredentials.set(null);
               credentialStoreMock.subjectCredentials.set(null);

               const vm = service.credentialVm();

               expect(vm.list).toEqual([]);
               expect(vm.dropdown).toEqual([]);
               expect(vm.hasCredentials).toBeFalse();
               expect(vm.stats.issued).toBe(0);
               expect(vm.stats.received).toBe(0);
          });

          it('should include pending and accepted issued credentials on create tab', () => {
               service.activeTab.set('createCredential');

               const vm = service.credentialVm();

               expect(vm.list.map(c => c.index)).toEqual(['cred1', 'cred2']);
               expect(vm.dropdown.length).toBe(2);
               expect(vm.hasCredentials).toBeTrue();
          });

          it('should include only pending received credentials on accept tab', () => {
               service.activeTab.set('acceptCredential');

               const vm = service.credentialVm();

               expect(vm.list.map(c => c.index)).toEqual(['cred3']);
               expect(vm.dropdown.length).toBe(1);
               expect(vm.dropdown[0].status).toBe('Pending');
          });

          it('should exclude accepted credentials from accept tab', () => {
               service.activeTab.set('acceptCredential');

               const vm = service.credentialVm();

               expect(vm.list.some(c => c.index === 'cred4')).toBeFalse();
               expect(vm.dropdown.every(item => item.status === 'Pending')).toBeTrue();
          });

          it('should include issued and received credentials on delete tab', () => {
               service.activeTab.set('deleteCredential');

               const vm = service.credentialVm();

               // The subject can delete a credential it received, so received credentials are listed too.
               expect(vm.list.map(c => c.index)).toEqual(['cred1', 'cred2', 'cred3', 'cred4']);
          });

          it('should include all issued and received credentials on verify tab', () => {
               service.activeTab.set('verifyCredential');

               const vm = service.credentialVm();

               expect(vm.list.map(c => c.index)).toEqual(['cred1', 'cred2', 'cred3', 'cred4']);
               expect(vm.dropdown.length).toBe(4);
          });

          it('should mark credentials issued by the selected wallet', () => {
               service.activeTab.set('verifyCredential');

               const vm = service.credentialVm();

               expect(vm.list[0].issuedByMe).toBeTrue();
               expect(vm.list[2].issuedByMe).toBeFalse();
          });

          it('should set selectable according to the active tab', () => {
               service.activeTab.set('createCredential');

               expect(service.credentialVm().list.every(c => c.selectable === false)).toBeTrue();

               service.activeTab.set('deleteCredential');

               expect(service.credentialVm().list.every(c => c.selectable === true)).toBeTrue();

               service.activeTab.set('acceptCredential');

               expect(service.credentialVm().list.every(c => c.selectable === true)).toBeTrue();
          });

          it('should allow credentials issued by or issued to the wallet to be selectable on verify tab', () => {
               service.activeTab.set('verifyCredential');

               const vm = service.credentialVm();

               const issued = vm.list.filter(c => c.Issuer === mockWallet.address);
               const received = vm.list.filter(c => c.Issuer !== mockWallet.address);

               expect(issued.every(c => c.selectable)).toBeTrue();
               expect(received.every(c => c.selectable)).toBeTrue();
          });

          it('should normalize accepted and expired credential status', () => {
               credentialUtilServiceMock.isCredentialExpired.and.callFake((cred: any) => cred.index === 'cred1');

               service.activeTab.set('verifyCredential');

               const vm = service.credentialVm();

               const expired = vm.list.find(c => c.index === 'cred1');
               const accepted = vm.list.find(c => c.index === 'cred2');

               expect(expired?.expired).toBeTrue();
               expect(accepted?.accepted).toBeTrue();
               expect(accepted?.expired).toBeFalse();
          });

          it('should prioritize Expired status over Accepted status', () => {
               credentialUtilServiceMock.isCredentialExpired.and.returnValue(true);

               service.activeTab.set('verifyCredential');

               const vm = service.credentialVm();

               expect(vm.dropdown.every(item => item.status === 'Expired')).toBeTrue();
               expect(vm.dropdown.every(item => item.pending === false)).toBeTrue();
          });

          it('should generate Accepted dropdown status', () => {
               service.activeTab.set('createCredential');

               const vm = service.credentialVm();
               const accepted = vm.dropdown.find(item => item.id === 'cred2');

               expect(accepted?.status).toBe('Accepted');
               expect(accepted?.pending).toBeFalse();
          });

          it('should generate Pending dropdown status', () => {
               service.activeTab.set('createCredential');

               const vm = service.credentialVm();
               const pending = vm.dropdown.find(item => item.id === 'cred1');

               expect(pending?.status).toBe('Pending');
               expect(pending?.pending).toBeTrue();
          });

          it('should generate shortened issuer and subject values', () => {
               service.activeTab.set('verifyCredential');

               const item = service.credentialVm().dropdown.find(c => c.id === 'cred3');

               expect(item?.issuer).toBe('rOtherIs...456789');
               expect(item?.subject).toBe('rTestWal...Wallet');
          });

          it('should use Unknown for missing issuer and subject', () => {
               credentialStoreMock.existingCredentials.set([
                    {
                         index: 'missing-fields',
                         CredentialType: '',
                         Expiration: '',
                         Issuer: '',
                         Subject: '',
                         URI: '',
                         Flags: 0,
                    },
               ]);

               service.activeTab.set('createCredential');

               const item = service.credentialVm().dropdown[0];

               expect(item.display).toBe('Unknown');
               expect(item.issuer).toBe('Unknown');
               expect(item.subject).toBe('Unknown');
               expect(item.expiration).toBe('N/A');
               expect(item.status).toBe('Pending');
          });

          it('should use Unknown when credential type is missing', () => {
               credentialStoreMock.existingCredentials.set([
                    {
                         ...mockIssuedCredentials[0],
                         CredentialType: undefined,
                    },
               ]);

               service.activeTab.set('createCredential');

               expect(service.credentialVm().dropdown[0].display).toBe('Unknown');
          });

          it('should include credential details in dropdown entries', () => {
               service.activeTab.set('createCredential');

               const item = service.credentialVm().dropdown[0];

               expect(item.detailFields).toEqual([
                    { label: 'Credential ID', value: 'cred1' },
                    { label: 'Credential Issuer', value: 'rTestWallet' },
                    { label: 'Credential Subject', value: 'rSubject123456789' },
               ]);
          });

          it('should use Unknown in detail fields for missing issuer and subject', () => {
               credentialStoreMock.existingCredentials.set([
                    {
                         ...mockIssuedCredentials[0],
                         Issuer: '',
                         Subject: '',
                    },
               ]);

               service.activeTab.set('createCredential');

               expect(service.credentialVm().dropdown[0].detailFields).toEqual([
                    { label: 'Credential ID', value: 'cred1' },
                    { label: 'Credential Issuer', value: 'Unknown' },
                    { label: 'Credential Subject', value: 'Unknown' },
               ]);
          });

          it('should use N/A when expiration is missing', () => {
               credentialStoreMock.existingCredentials.set([
                    {
                         ...mockIssuedCredentials[0],
                         Expiration: '',
                    },
               ]);

               service.activeTab.set('createCredential');

               const item = service.credentialVm().dropdown[0];

               expect(item.expiration).toBe('N/A');
               expect(item.secondary).toContain('Expires: N/A');
          });

          it('should include credential ID prefix in dropdown secondary text', () => {
               service.activeTab.set('createCredential');

               expect(service.credentialVm().dropdown[0].secondary).toContain('ID: cred1...');
          });

          it('should return empty list when no credentials match the selected tab', () => {
               credentialStoreMock.existingCredentials.set([]);
               credentialStoreMock.subjectCredentials.set([]);

               service.activeTab.set('acceptCredential');

               const vm = service.credentialVm();

               expect(vm.list).toEqual([]);
               expect(vm.dropdown).toEqual([]);
               expect(vm.hasCredentials).toBeFalse();
          });

          it('should call credential utility methods for issued and received credentials', () => {
               service.activeTab.set('verifyCredential');

               service.credentialVm();

               expect(credentialUtilServiceMock.isCredentialAccepted).toHaveBeenCalled();
               expect(credentialUtilServiceMock.isCredentialExpired).toHaveBeenCalled();
          });
     });

     describe('selectedCredentialIsExpired', () => {
          it('should return false when no credential is selected', () => {
               credentialStoreMock.credentialID.set('');

               expect(service.selectedCredentialIsExpired()).toBeFalse();
          });

          it('should return false when selected credential is not found', () => {
               credentialStoreMock.credentialID.set('missing');

               expect(service.selectedCredentialIsExpired()).toBeFalse();
          });

          it('should return false for a non-expired selected credential', () => {
               credentialStoreMock.credentialID.set('cred1');

               expect(service.selectedCredentialIsExpired()).toBeFalse();
          });

          it('should return true for an expired selected credential', () => {
               credentialUtilServiceMock.isCredentialExpired.and.callFake((cred: any) => cred.index === 'cred1');
               credentialStoreMock.credentialID.set('cred1');

               expect(service.selectedCredentialIsExpired()).toBeTrue();
          });

          it('should react when selected credential changes', () => {
               credentialUtilServiceMock.isCredentialExpired.and.callFake((cred: any) => cred.index === 'cred1');

               credentialStoreMock.credentialID.set('cred2');
               expect(service.selectedCredentialIsExpired()).toBeFalse();

               credentialStoreMock.credentialID.set('cred1');
               expect(service.selectedCredentialIsExpired()).toBeTrue();
          });
     });

     describe('vm', () => {
          it('should return the default VM data', () => {
               const vm = service.vm();

               expect(vm.tab).toBe('createCredential');
               expect(vm.wallet).toBe(mockWallet as any);
               expect(vm.walletName).toBe('Test Wallet');
               expect(vm.address).toBe('rTestWallet');
               expect(vm.selectedCredentialItem).toBeNull();
               expect(vm.hasCredentials).toBeTrue();
          });

          it('should use Selected wallet when wallet name is missing', () => {
               walletManagerMock.getSelectedWallet.and.returnValue({
                    address: 'rTestWallet',
               } as any);

               expect(service.vm().walletName).toBe('Selected wallet');
          });

          it('should use empty address when wallet address is missing', () => {
               walletManagerMock.getSelectedWallet.and.returnValue({
                    name: 'Wallet Without Address',
               });

               expect(service.vm().address).toBe('');
          });

          it('should return null selectedCredentialItem when selected ID is not in dropdown', () => {
               credentialStoreMock.credentialID.set('missing');

               expect(service.vm().selectedCredentialItem).toBeNull();
          });

          it('should return selected credential dropdown item', () => {
               credentialStoreMock.credentialID.set('cred1');

               const selected = service.vm().selectedCredentialItem;

               expect(selected).not.toBeNull();
               expect(selected?.id).toBe('cred1');
               expect(selected?.display).toBe('KYC-LEVEL-1');
          });

          it('should update VM when active tab changes', () => {
               service.activeTab.set('acceptCredential');

               expect(service.vm().tab).toBe('acceptCredential');
               expect(service.vm().actionButtonLabel).toBe('Accept Credential');
               expect(service.vm().actionButtonClass).toBe('btn-purple');
          });

          it('should update VM when selected credential changes', () => {
               credentialStoreMock.credentialID.set('cred1');

               expect(service.vm().selectedCredentialItem?.id).toBe('cred1');

               credentialStoreMock.credentialID.set('cred2');

               expect(service.vm().selectedCredentialItem?.id).toBe('cred2');
          });
     });

     describe('credentialStats', () => {
          it('should return all credential collections and counts', () => {
               const stats = service.credentialStats();

               expect(stats.issuedByMe).toEqual(mockIssuedCredentials);
               expect(stats.issuedToMe).toEqual(mockReceivedCredentials);
               expect(stats.pendingIssued.map((c: any) => c.index)).toEqual(['cred1']);
               expect(stats.acceptedIssued.map((c: any) => c.index)).toEqual(['cred2']);
               expect(stats.pendingToAccept.map((c: any) => c.index)).toEqual(['cred3']);
               expect(stats.acceptedByMe.map((c: any) => c.index)).toEqual(['cred4']);

               expect(stats.counts).toEqual({
                    issued: 2,
                    received: 2,
                    pendingIssued: 1,
                    acceptedIssued: 1,
                    pendingToAccept: 1,
                    acceptedByMe: 1,
               });
          });

          it('should return zero counts when there are no credentials', () => {
               credentialStoreMock.existingCredentials.set([]);
               credentialStoreMock.subjectCredentials.set([]);

               expect(service.credentialStats().counts).toEqual({
                    issued: 0,
                    received: 0,
                    pendingIssued: 0,
                    acceptedIssued: 0,
                    pendingToAccept: 0,
                    acceptedByMe: 0,
               });
          });
     });

     describe('transaction button labels', () => {
          it('should return default create label when idle', () => {
               expect(service.createCredentialButtonLabel()).toBe('Create Credential');
          });

          it('should return default accept label when idle', () => {
               expect(service.acceptCredentialsButtonLabel()).toBe('Accept Credential');
          });

          it('should return default delete label when idle', () => {
               expect(service.deleteCredentialsButtonLabel()).toBe('Delete Credential');
          });

          it('should return default verify label when idle', () => {
               expect(service.verifyCredentialLabel()).toBe('Verify Credential');
          });

          it('should return transaction step message when not idle', () => {
               txUiServiceMock.currentStep.set('preparing');
               txUiServiceMock.stepMessage.set('Preparing transaction...');

               expect(service.createCredentialButtonLabel()).toBe('Preparing transaction...');
               expect(service.acceptCredentialsButtonLabel()).toBe('Preparing transaction...');
               expect(service.deleteCredentialsButtonLabel()).toBe('Preparing transaction...');
               expect(service.verifyCredentialLabel()).toBe('Preparing transaction...');
          });

          it('should react to transaction step message changes', () => {
               txUiServiceMock.currentStep.set('signing');
               txUiServiceMock.stepMessage.set('Waiting for signature');

               expect(service.createCredentialButtonLabel()).toBe('Waiting for signature');

               txUiServiceMock.stepMessage.set('Submitting transaction');

               expect(service.createCredentialButtonLabel()).toBe('Submitting transaction');
          });
     });

     describe('actionButtonLabel', () => {
          it('should return Create Credential for create tab', () => {
               expect(service.actionButtonLabel('createCredential')).toBe('Create Credential');
          });

          it('should return Accept Credential for accept tab', () => {
               expect(service.actionButtonLabel('acceptCredential')).toBe('Accept Credential');
          });

          it('should return Delete Credential for delete tab', () => {
               expect(service.actionButtonLabel('deleteCredential')).toBe('Delete Credential');
          });

          it('should return Verify Credential for verify tab', () => {
               expect(service.actionButtonLabel('verifyCredential')).toBe('Verify Credential');
          });

          it('should return transaction step message for each tab when active', () => {
               txUiServiceMock.currentStep.set('submitting');
               txUiServiceMock.stepMessage.set('Submitting...');

               const tabs: CredentialActionTypes[] = ['createCredential', 'acceptCredential', 'deleteCredential', 'verifyCredential'];

               tabs.forEach(tab => {
                    expect(service.actionButtonLabel(tab)).toBe('Submitting...');
               });
          });
     });

     describe('actionButtonClass', () => {
          it('should return btn-primary for createCredential', () => {
               expect(service.actionButtonClass('createCredential')).toBe('btn-primary');
          });

          it('should return btn-purple for acceptCredential', () => {
               expect(service.actionButtonClass('acceptCredential')).toBe('btn-purple');
          });

          it('should return btn-primary-red for deleteCredential', () => {
               expect(service.actionButtonClass('deleteCredential')).toBe('btn-primary-red');
          });

          it('should return btn-amber for verifyCredential', () => {
               expect(service.actionButtonClass('verifyCredential')).toBe('btn-amber');
          });
     });

     describe('credentialsToShow', () => {
          it('should return pending and accepted issued credentials for create tab', () => {
               expect(service.credentialsToShow('createCredential').map((c: any) => c.index)).toEqual(['cred1', 'cred2']);
          });

          it('should return pending received credentials for accept tab when available', () => {
               expect(service.credentialsToShow('acceptCredential').map((c: any) => c.index)).toEqual(['cred3']);
          });

          it('should return accepted received credentials for accept tab when no pending credentials exist', () => {
               credentialStoreMock.subjectCredentials.set([{ ...mockReceivedCredentials[1] }]);

               expect(service.credentialsToShow('acceptCredential').map((c: any) => c.index)).toEqual(['cred4']);
          });

          it('should return all issued credentials for delete tab', () => {
               expect(service.credentialsToShow('deleteCredential').map((c: any) => c.index)).toEqual(['cred1', 'cred2']);
          });

          it('should return all received and issued credentials for verify tab', () => {
               expect(service.credentialsToShow('verifyCredential').map((c: any) => c.index)).toEqual(['cred3', 'cred4', 'cred1', 'cred2']);
          });

          it('should return an empty array for create tab when no credentials exist', () => {
               credentialStoreMock.existingCredentials.set([]);

               expect(service.credentialsToShow('createCredential')).toEqual([]);
          });

          it('should return accepted received credentials when all received credentials are accepted', () => {
               credentialStoreMock.subjectCredentials.set([{ ...mockReceivedCredentials[1] }]);

               const result = service.credentialsToShow('acceptCredential');

               expect(result.length).toBe(1);
               expect(result[0].index).toBe('cred4');
          });
     });

     describe('summaryMessage', () => {
          it('should return create message when credentials have been issued', () => {
               expect(service.summaryMessage('createCredential')).toBe(' has issued <strong>2</strong> credentials.');
          });

          it('should use singular create message for one issued credential', () => {
               credentialStoreMock.existingCredentials.set([mockIssuedCredentials[0]]);

               expect(service.summaryMessage('createCredential')).toBe(' has issued <strong>1</strong> credential.');
          });

          it('should return empty create message when no credentials have been issued', () => {
               credentialStoreMock.existingCredentials.set([]);

               expect(service.summaryMessage('createCredential')).toBe(' has not issued any credentials yet.');
          });

          it('should return accept message when pending credentials exist', () => {
               expect(service.summaryMessage('acceptCredential')).toBe(' has <strong>1</strong> credential pending acceptance.');
          });

          it('should use plural accept message for multiple pending credentials', () => {
               credentialStoreMock.subjectCredentials.set([
                    { ...mockReceivedCredentials[0], index: 'cred3' },
                    { ...mockReceivedCredentials[0], index: 'cred5' },
               ]);

               expect(service.summaryMessage('acceptCredential')).toBe(' has <strong>2</strong> credentials pending acceptance.');
          });

          it('should return empty accept message when no pending credentials exist', () => {
               credentialStoreMock.subjectCredentials.set([{ ...mockReceivedCredentials[1] }]);

               expect(service.summaryMessage('acceptCredential')).toBe(' has no pending credentials to accept.');
          });

          it('should return delete message when issued credentials exist', () => {
               expect(service.summaryMessage('deleteCredential')).toBe(' has <strong>2</strong> issued credentials that can be deleted.');
          });

          it('should use singular delete message for one issued credential', () => {
               credentialStoreMock.existingCredentials.set([mockIssuedCredentials[0]]);

               expect(service.summaryMessage('deleteCredential')).toBe(' has <strong>1</strong> issued credential that can be deleted.');
          });

          it('should return empty delete message when no credentials exist', () => {
               credentialStoreMock.existingCredentials.set([]);

               expect(service.summaryMessage('deleteCredential')).toBe(' has no credentials to delete.');
          });

          it('should return verify message when issued and received credentials exist', () => {
               expect(service.summaryMessage('verifyCredential')).toBe(' is involved in <strong>4</strong> credentials — Received: 2 • Issued: 2');
          });

          it('should use singular verify message for one total credential', () => {
               credentialStoreMock.existingCredentials.set([mockIssuedCredentials[0]]);
               credentialStoreMock.subjectCredentials.set([]);

               expect(service.summaryMessage('verifyCredential')).toBe(' is involved in <strong>1</strong> credential — Received: 0 • Issued: 1');
          });

          it('should return empty verify message when no credentials exist', () => {
               credentialStoreMock.existingCredentials.set([]);
               credentialStoreMock.subjectCredentials.set([]);

               expect(service.summaryMessage('verifyCredential')).toBe(' is not involved in any credentials.');
          });
     });
});

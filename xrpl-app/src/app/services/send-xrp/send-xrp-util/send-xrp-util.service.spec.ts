import { TestBed } from '@angular/core/testing';

import { SendXrpUtilService } from './send-xrp-util.service';
import { signal } from '@angular/core';
import { UtilsService } from '../../utils/util-service/utils.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { DownloadUtilService } from '../../utils/download-util/download-util.service';
import { CopyUtilService } from '../../utils/copy-util/copy-util.service';
import { ToastService } from '../../utils/toast/toast.service';
import { DidStoreService } from '../../did/did-store/did-store.service';
import { XrplTxOptionsStore } from '../../../components/shared/stores/xrpl-tx-options.store';
import { PermissionedDomainStoreService } from '../../permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { AccountConfiguratorStoreService } from '../../account-configurator/account-configurator-store/account-configurator-store.service';

describe('SendXrpUtilService', () => {
  let service: SendXrpUtilService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        SendXrpUtilService,
        { provide: UtilsService, useValue: {} },
        { provide: WalletManagerService, useValue: {} },
        { provide: TransactionUiService, useValue: { currentStep: signal('idle'), stepMessage: signal('Working'), disableAdditionalFields: jasmine.createSpy() } },
        { provide: DownloadUtilService, useValue: {} },
        { provide: CopyUtilService, useValue: {} },
        { provide: ToastService, useValue: {} },
        { provide: DidStoreService, useValue: {} },
        { provide: XrplTxOptionsStore, useValue: { setField: jasmine.createSpy() } },
        { provide: PermissionedDomainStoreService, useValue: { setField: jasmine.createSpy() } },
        { provide: AccountConfiguratorStoreService, useValue: { setField: jasmine.createSpy() } },
      ],
    });
    service = TestBed.inject(SendXrpUtilService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('uses the default and in-progress button labels', () => {
    const txUi = TestBed.inject(TransactionUiService) as any;
    expect(service.sendButtonLabel()).toBe('Send XRP');
    txUi.currentStep.set('in_progress');
    expect(service.sendButtonLabel()).toBe('Working');
  });

  it('clears optional and account fields', () => {
    const txUi = TestBed.inject(TransactionUiService) as any;
    const options = TestBed.inject(XrplTxOptionsStore) as any;
    const domains = TestBed.inject(PermissionedDomainStoreService) as any;
    const account = TestBed.inject(AccountConfiguratorStoreService) as any;

    service.clearInputFields();

    expect(txUi.disableAdditionalFields).toHaveBeenCalled();
    expect(options.setField).toHaveBeenCalledWith('isSimulateEnabled', false);
    expect(options.setField).toHaveBeenCalledWith('destinationTag', '');
    expect(options.setField).toHaveBeenCalledWith('sourceTag', '');
    expect(options.setField).toHaveBeenCalledWith('invoiceId', '');
    expect(domains.setField).toHaveBeenCalledWith('domainId', '');
    expect(account.setField).toHaveBeenCalledWith('amount', '');
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AmmAssetIssuerFieldsComponent } from './amm-asset-issuer-fields.component';
import { AmmStoreService } from '../../../../services/amm/amm-store/amm-store.service';
import { AmmTransactionViewModelService } from '../../../../services/amm/amm-transaction-view-model/amm-transaction-view-model.service';
import { AmmUtilsService } from '../../../../services/amm/amm-utils/amm-utils.service';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { signal } from '@angular/core';

describe('AmmAssetIssuerFieldsComponent', () => {
  let component: AmmAssetIssuerFieldsComponent;
  let fixture: ComponentFixture<AmmAssetIssuerFieldsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AmmAssetIssuerFieldsComponent],
      providers: [
        { provide: AmmStoreService, useValue: { weWantAmount: signal(''), weSpendAmount: signal(''), setField: jasmine.createSpy('setField') } },
        { provide: AmmTransactionViewModelService, useValue: {
          pool1CurrencyItems: signal([]), pool2CurrencyItems: signal([]),
          pool1IssuerItems: signal([]), pool2IssuerItems: signal([]),
          selectedPool1CurrencyItem: signal(null), selectedPool2CurrencyItem: signal(null),
          selectedPool1IssuerItem: signal(null), selectedPool2IssuerItem: signal(null),
          pool1Currency: signal(''), asset1UserBalance: signal('0'), asset2UserBalance: signal('0'),
        } },
        { provide: AmmUtilsService, useValue: {} },
        { provide: ConnectionGuardService, useValue: {} },
        { provide: TransactionUiService, useValue: {} },
        { provide: UtilsService, useValue: {} },
        { provide: WalletManagerService, useValue: {} },
      ]
    })
    .overrideComponent(AmmAssetIssuerFieldsComponent, { set: { template: '' } })
    .compileComponents();

    fixture = TestBed.createComponent(AmmAssetIssuerFieldsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

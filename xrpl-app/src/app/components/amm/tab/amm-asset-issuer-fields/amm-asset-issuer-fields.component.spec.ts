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
          activeTab: signal('createAMM'),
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

  it('should mark pool interaction and reject a cleared currency', () => {
    spyOn(component.pool1CurrencyValid, 'emit');
    spyOn(component.pool1CurrencySelected, 'emit');

    component.onPool1CurrencySelected(null);

    expect(component.poolInteracted()).toBeTrue();
    expect(component.isPool1CurrencyValid()).toBeFalse();
    expect(component.pool1CurrencyValid.emit).toHaveBeenCalledWith(false);
    expect(component.pool1CurrencySelected.emit).toHaveBeenCalledWith(null);
  });

  it('should mark currency search as interaction', () => {
    component.onPool1CurrencySearchChange('ZZZ');

    expect(component.poolInteracted()).toBeTrue();
  });

  it('should clear issuer when an invalid issuer address is typed', () => {
    component.onPool1IssuerSearchChange('not-an-address');

    expect(component.poolInteracted()).toBeTrue();
    expect(component.isPool1IssuerValid()).toBeFalse();
  });

  it('should validate an issuer address selection', () => {
    spyOn(component.pool1IssuerValid, 'emit');
    spyOn(component.pool1IssuerSelected, 'emit');
    const issuer = { id: 'rIssuerAddress', display: 'Issuer' };

    component.onPool1IssuerSelected(issuer);

    expect(component.isPool1IssuerValid()).toBeTrue();
    expect(component.pool1IssuerValid.emit).toHaveBeenCalledWith(true);
    expect(component.pool1IssuerSelected.emit).toHaveBeenCalledWith(issuer);
  });
});

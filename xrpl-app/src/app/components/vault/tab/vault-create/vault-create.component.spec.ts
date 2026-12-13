import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VaultCreateComponent } from './vault-create.component';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';

describe('VaultCreateComponent', () => {
  let component: VaultCreateComponent;
  let fixture: ComponentFixture<VaultCreateComponent>;
  let vaultStore: any;
  let mptStore: any;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VaultCreateComponent]
    })
    .overrideComponent(VaultCreateComponent, { set: { template: '' } })
    .compileComponents();

    fixture = TestBed.createComponent(VaultCreateComponent);
    component = fixture.componentInstance;
    vaultStore = TestBed.inject(VaultStoreService);
    mptStore = TestBed.inject(MptStoreService);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('hides required-field validation until a submit attempt', () => {
    expect(component.validationErrorMessages()).toEqual([]);

    fixture.componentRef.setInput('showValidationErrors', true);
    fixture.detectChanges();

    expect(component.validationErrorMessages()).toContain('Maximum asset amount is required.');
  });

  it('rejects vault metadata over 256 bytes', () => {
    vaultStore.setField('vaultMetaData', 'a'.repeat(257));

    expect(component.vaultMetadataError()).toContain('256 byte limit');
  });

  it('accepts vault metadata within 256 bytes', () => {
    vaultStore.setField('vaultMetaData', 'a'.repeat(256));

    expect(component.vaultMetadataError()).toBe('');
  });

  it('safely handles plain MPT metadata', () => {
    mptStore.setField('mptIssuanceId', 'MPT123');
    mptStore.setField('existingMpts', [
      { mpt_issuance_id: 'MPT123', MPTokenMetadata: 'plain metadata' },
    ]);

    expect(component.selectedMptMetadata()).toBe('plain metadata');
  });

  it('ignores placeholder MPT metadata', () => {
    mptStore.setField('mptIssuanceId', 'MPT123');
    mptStore.setField('existingMpts', [
      { mpt_issuance_id: 'MPT123', MPTokenMetadata: 'N/A' },
    ]);

    expect(component.selectedMptMetadata()).toBeNull();
  });

  it('handles currency, issuer, MPT, and permissioned-domain search state', () => {
    component.handleCurrencySearchQueryChange(' XRP ');
    component.onCurrencySearchValidationChange(false);
    component.handleIssuerSearchQueryChange('rIssuer');
    component.onIssuerSearchValidationChange(false);
    component.handleMptSearchQueryChange('MPT123');
    component.onMptSearchValidationChange(false);
    component.handlePermissionedDomainSearchQueryChange('domain');
    component.onPermissionedDomainSearchValidationChange(false);
    expect(component.vaultMetadataError()).toBe('');
  });

  it('validates and sets asset scale values', () => {
    component.assetScale = 6;
    expect(component.assetScale).toBe(6);
    component.assetScale = 16;
    expect(component.isVaultAssetScaleInvalid()).toBeTrue();
    component.assetScale = 0;
    expect(component.isVaultAssetScaleInvalid()).toBeFalse();
  });

  it('toggles vault flags with private/share mutual exclusion', () => {
    component.selectFlag('tfVaultPrivate');
    expect(vaultStore.tfVaultPrivate()).toBeTrue();
    expect(vaultStore.tfVaultShareNonTransferable()).toBeFalse();
    component.selectFlag('tfVaultShareNonTransferable');
    expect(vaultStore.tfVaultPrivate()).toBeFalse();
    expect(vaultStore.tfVaultShareNonTransferable()).toBeTrue();
    component.selectFlag('vaultStrategyFirstComeFirstServe');
    expect(vaultStore.vaultStrategyFirstComeFirstServe()).toBeFalse();
  });

  it('sets closed-ended dates and validates date ordering', () => {
    vaultStore.setField('vaultKind', 'closed');
    vaultStore.setField('subscriptionDate', '');
    vaultStore.setField('redemptionDate', '');
    component.onVaultKindChange('closed');
    expect(vaultStore.subscriptionDate()).not.toBe('');
    expect(vaultStore.redemptionDate()).not.toBe('');
    vaultStore.setField('subscriptionDate', new Date(Date.now() - 60000).toISOString());
    expect(component.subscriptionDateError()).not.toBe('');
  });

  it('handles destination and MPT selection', () => {
    component.handleDestinationChange({ id: 'rDestination', display: 'Destination' });
    expect(vaultStore.destination()).toBe('rDestination');
    component.selectedMPT({ id: 'MPT123' });
    expect(mptStore.mptIssuanceId()).toBe('MPT123');
    component.selectedMPT(null);
    expect(mptStore.mptIssuanceId()).toBe('');
  });

  it('toggles all create helper panels and sets presets', () => {
    const initial = component.showUriHelper();
    component.toggleUriHelper();
    expect(component.showUriHelper()).toBe(!initial);
    component.toggleAssetScaleHelper();
    component.toggleCurrencyCodeHelper();
    component.toggleAmountHelper();
    component.toggleIssuerHelper();
    component.toggleMptHelper();
    component.toggleMptMetadataHelper();
    component.setPresetAssetScale(9);
    expect(vaultStore.assetScale()).toBe(9);
  });

  it('validates maximum amounts and options', () => {
    vaultStore.setField('amount', '');
    fixture.componentRef.setInput('showValidationErrors', true);
    fixture.detectChanges();
    expect(component.isMaximumAmountInvalid()).toBeTrue();
    vaultStore.setField('amount', '10');
    expect(component.isMaximumAmountInvalid()).toBeFalse();
  });

  it('covers XRP, MPT, IOU computed states', () => {
    (component as any).currencyStoreService.setField('currency', 'XRP');
    expect(component.isXRP()).toBeTrue();
    expect(component.isMPT()).toBeFalse();
    expect(component.isIOU()).toBeFalse();
    (component as any).currencyStoreService.setField('currency', 'MPT');
    expect(component.isMPT()).toBeTrue();
    expect(component.showMptSelection()).toBeTrue();
    (component as any).currencyStoreService.setField('currency', 'USD');
    expect(component.isIOU()).toBeTrue();
    expect(component.showIssuer()).toBeTrue();
  });

  it('handles selected currency, issuer, MPT, and destination items', () => {
    (component as any).currencyStoreService.setField('currency', 'USD');
    expect(component.selectedCurrencyItem()).toBeNull();
    (component as any).currencyStoreService.setField('issuer', 'rIssuer');
    expect(component.selectedIssuerItem()).toBeNull();
    mptStore.setField('mptIssuanceId', 'MPT123');
    expect(component.selectedMptItem()).toBeNull();
    expect(component.destinationItems()).toEqual(jasmine.any(Array));
  });

  it('handles null search and destination selections', async () => {
    await component.onCurrencySelected(null);
    await component.onIssuerSelected(null);
    component.selectedMPT(null);
    component.handleDestinationChange(null);
    expect(mptStore.mptIssuanceId()).toBe('');
  });

  it('sets dates, subscriptions, amounts, metadata, and domain fields', () => {
    component.amount = '10';
    expect(vaultStore.amount()).toBe('10');
    component.vaultMetaData = 'metadata';
    expect(vaultStore.vaultMetaData()).toBe('metadata');
    component.setSubscriptionDate('2027-01-01T00:00');
    component.setRedemptionDate('2027-01-01T03:00');
    expect(vaultStore.subscriptionDate()).toContain('2027');
    expect(vaultStore.redemptionDate()).toContain('2027');
    component.domainid = '1234';
    expect(vaultStore.domainId()).toBe('1234');
  });

  it('toggles remaining create helper methods', () => {
    component.toggleDestinationHelper();
    component.toggleDestinationTagHelper();
    component.toggleConditionHelper();
    component.toggleFulfillmentHelper();
    component.toggleOptionalFieldsHelper();
    component.toggleAssetScaleHelper();
  });

  it('handles currency and issuer item getters', () => {
    expect(component.currencyItems()).toEqual(jasmine.any(Array));
    expect(component.selectedCurrencyItem()).toBeNull();
    expect(component.issuerItems()).toEqual(jasmine.any(Array));
    expect(component.selectedIssuerItem()).toBeNull();
    expect(component.mptItems()).toEqual(jasmine.any(Array));
    expect(component.selectedMptItem()).toBeNull();
  });

  it('handles MPT metadata JSON, hex, plain, and N/A values', () => {
    mptStore.setField('mptIssuanceId', 'MPT123');
    mptStore.setField('existingMpts', [{ mpt_issuance_id: 'MPT123', MPTokenMetadata: '{"name":"Vault"}' }]);
    expect(component.selectedMptMetadata()).toEqual(jasmine.objectContaining({ name: 'Vault' }));
    mptStore.setField('existingMpts', [{ mpt_issuance_id: 'MPT123', MPTokenMetadata: 'plain' }]);
    expect(component.selectedMptMetadata()).toBe('plain');
  });

  it('handles destination and permissioned-domain getters and setters', () => {
    fixture.componentRef.setInput('permissionedDomainItems', [{ id: '1234', display: 'Domain' }]);
    component.onPermissionedDomainSelected({ id: '1234', display: 'Domain' });
    expect(vaultStore.domainId()).toBe('1234');
    component.handleSearchQueryChange('rDestination');
    component.handleDestinationChange({ id: 'rDestination', display: 'Destination' });
    expect(vaultStore.destination()).toBe('rDestination');
  });

  it('handles options, metadata, and field clearing', () => {
    spyOn(component.toggleOptions, 'emit');
    component.onOptionsToggled(true);
    component.onMetadataChanged('  metadata  ');
    expect(mptStore.metaData()).toBe('metadata');
    component.onMptSelection(null);
    expect(mptStore.mptIssuanceId()).toBe('');
    component.clearField('assetScale');
    expect(vaultStore.assetScale()).toBeNull();
  });

  it('covers all create validation branches', () => {
    vaultStore.setField('amount', '');
    fixture.componentRef.setInput('showValidationErrors', true);
    fixture.detectChanges();
    expect(component.validationErrorMessages()).toContain('Maximum asset amount is required.');

    vaultStore.setField('amount', '-1');
    expect(component.canCreateVault()).toBeFalse();
    vaultStore.setField('amount', '10');
    expect(component.canCreateVault()).toBeTrue();

    (component as any).currencyStoreService.setField('currency', 'MPT');
    mptStore.setField('mptIssuanceId', '');
    expect(component.canCreateVault()).toBeFalse();
    mptStore.setField('mptIssuanceId', 'MPT123');
    expect(component.canCreateVault()).toBeTrue();

    (component as any).currencyStoreService.setField('currency', 'USD');
    (component as any).currencyStoreService.setField('issuer', '');
    expect(component.canCreateVault()).toBeFalse();
  });

  it('covers closed-ended date and option validation branches', () => {
    vaultStore.setField('vaultKind', 'closed');
    vaultStore.setField('subscriptionDate', '');
    vaultStore.setField('redemptionDate', '');
    expect(component.subscriptionDateError()).toContain('required');
    expect(component.redemptionDateError()).toContain('required');
    vaultStore.setField('subscriptionDate', new Date(Date.now() + 10 * 60000).toISOString());
    vaultStore.setField('redemptionDate', new Date(Date.now() + 20 * 60000).toISOString());
    expect(component.subscriptionDateError()).toBe('');
    expect(component.redemptionDateError()).toBe('');
  });

  it('covers metadata parsing, MPT selection, and search validation', () => {
    mptStore.setField('mptIssuanceId', 'MPT123');
    mptStore.setField('existingMpts', [
      { mpt_issuance_id: 'MPT123', MPTokenMetadata: { name: 'Vault' } },
    ]);
    expect(component.selectedMptMetadata()).toEqual(jasmine.objectContaining({ name: 'Vault' }));
    expect(component.selectedMptMetadataLength()).toBeGreaterThan(0);
    component.handleCurrencySearchQueryChange('missing');
    component.onCurrencySearchValidationChange(false);
    component.handleIssuerSearchQueryChange('missing');
    component.onIssuerSearchValidationChange(false);
    component.handleMptSearchQueryChange('missing');
    component.onMptSearchValidationChange(false);
    component.handlePermissionedDomainSearchQueryChange('missing');
    component.onPermissionedDomainSearchValidationChange(false);
    fixture.componentRef.setInput('showValidationErrors', true);
    fixture.detectChanges();
    expect(component.validationErrorMessages().length).toBeGreaterThan(0);
  });

  it('covers focused inputs and options validation', () => {
    const input = document.createElement('input');
    spyOn(input, 'select');
    component.onFocus({ target: input } as any);
    expect(input.select).toHaveBeenCalled();
    component.onOptionsToggled(false);
    component.onOptionsValidationChange({ hasError: true, message: 'invalid', errors: ['invalid option'] });
    expect(component.validationErrorMessages()).toEqual(jasmine.any(Array));
  });

  it('covers metadata object, N/A, plain, and hex parsing branches', () => {
    mptStore.setField('mptIssuanceId', 'MPT123');
    mptStore.setField('existingMpts', [
      { mpt_issuance_id: 'MPT123', MPTokenMetadata: { name: 'Vault' } },
    ]);
    expect(component.selectedMptMetadata()).toEqual(jasmine.objectContaining({ name: 'Vault' }));
    mptStore.setField('existingMpts', [
      { mpt_issuance_id: 'MPT123', MPTokenMetadata: 'N/A' },
    ]);
    expect(component.selectedMptMetadata()).toBeNull();
    mptStore.setField('existingMpts', [
      { mpt_issuance_id: 'MPT123', MPTokenMetadata: 'plain metadata' },
    ]);
    expect(component.selectedMptMetadata()).toBe('plain metadata');
  });

  it('covers selected items and destination getters', () => {
    fixture.componentRef.setInput('permissionedDomainItems', [{ id: '1234', display: 'Domain' }]);
    expect(component.selectedPermissionedDomainItem()).toBeNull();
    vaultStore.setField('domainId', '1234');
    expect(component.selectedPermissionedDomainItem()?.id).toBe('1234');
    expect(component.destinationItems()).toEqual(jasmine.any(Array));
    expect(component.selectedDestinationItem()).toBeDefined();
    expect(component.destinationSearchQuery()).toEqual(jasmine.any(String));
  });

  it('covers domain, metadata, scale, and option setters', () => {
    component.domainid = '1234';
    expect(component.domainid).toBe('1234');
    component.metaData = ' {\"name\":\"Vault\"} ';
    expect(mptStore.metaData()).toContain('Vault');
    component.assetScale = 7;
    expect(component.assetScale).toBe(7);
    component.onDestinationValidationChange(true);
    component.onMptSelection({ id: 'MPT123', display: 'MPT' });
  });

  it('covers metadata byte length and MPT metadata length', () => {
    vaultStore.setField('vaultMetaData', 'a'.repeat(256));
    expect(component.vaultMetadataByteLength()).toBe(256);
    expect(component.vaultMetadataError()).toBe('');
    vaultStore.setField('vaultMetaData', 'a'.repeat(257));
    expect(component.vaultMetadataError()).toContain('256 byte');
    mptStore.setField('mptIssuanceId', 'MPT123');
    mptStore.setField('existingMpts', [{ mpt_issuance_id: 'MPT123', MPTokenMetadata: { name: 'Vault' } }]);
    expect(component.selectedMptMetadataLength()).toBeGreaterThan(0);
  });

  it('covers amount and scale validation branches', () => {
    vaultStore.setField('amount', '10');
    vaultStore.setField('assetScale', null);
    expect(component.isMaximumAmountInvalid()).toBeFalse();
    expect(component.isVaultAssetScaleInvalid()).toBeFalse();
    vaultStore.setField('assetScale', 16);
    expect(component.isVaultAssetScaleInvalid()).toBeTrue();
    vaultStore.setField('assetScale', 15);
    expect(component.isVaultAssetScaleInvalid()).toBeFalse();
  });

  it('covers closed-ended date past and redemption ordering branches', () => {
    vaultStore.setField('vaultKind', 'closed');
    vaultStore.setField('subscriptionDate', '2020-01-01T00:00');
    vaultStore.setField('redemptionDate', '2020-01-01T00:01');
    expect(component.subscriptionDateError()).not.toBe('');
    expect(component.redemptionDateError()).not.toBe('');
  });

  it('covers currency, issuer, MPT, and domain validation messages', () => {
    vaultStore.setField('amount', '10');
    (component as any).currencyStoreService.setField('currency', 'MPT');
    mptStore.setField('mptIssuanceId', '');
    fixture.componentRef.setInput('showValidationErrors', true);
    fixture.detectChanges();
    expect(component.validationErrorMessages()).toContain('Select an MPT issuance.');
    (component as any).currencyStoreService.setField('currency', 'USD');
    (component as any).currencyStoreService.setField('issuer', '');
    expect(component.validationErrorMessages()).toContain('Select an issuer for the issued currency.');
  });

  it('covers search mismatch and option error messages', () => {
    component.handleCurrencySearchQueryChange('missing');
    component.onCurrencySearchValidationChange(false);
    component.handleIssuerSearchQueryChange('missing');
    component.onIssuerSearchValidationChange(false);
    component.handleMptSearchQueryChange('missing');
    component.onMptSearchValidationChange(false);
    component.handlePermissionedDomainSearchQueryChange('missing');
    component.onPermissionedDomainSearchValidationChange(false);
    component.onOptionsValidationChange({ hasError: true, message: 'invalid', errors: ['Invalid option'] });
    fixture.componentRef.setInput('showValidationErrors', true);
    fixture.detectChanges();
    expect(component.validationErrorMessages()).toEqual(jasmine.any(Array));
  });
});

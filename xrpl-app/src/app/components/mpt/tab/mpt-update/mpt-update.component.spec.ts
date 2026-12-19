import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Gem, LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import * as xrpl from 'xrpl';

import { MptUpdateComponent } from './mpt-update.component';

describe('MptUpdateComponent', () => {
  let component: MptUpdateComponent;
  let fixture: ComponentFixture<MptUpdateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MptUpdateComponent],
      providers: [
        { provide: LUCIDE_ICONS, useValue: new LucideIconProvider({ ...icons, Gem }), multi: true }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MptUpdateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads existing capability and immutable flags without adding them to pending update flags', () => {
    component.mptStoreService.setField('existingMpts', [{
      LedgerEntryType: 'MPTokenIssuance',
      mpt_issuance_id: 'MPT123',
      Flags: 0x00000002 | 0x00000040 | 0x00000080,
      ImmutableFlags: 0x00000004 | 0x00020000
    }]);

    component.onMptSelection({ id: 'MPT123', display: 'MPT', secondary: '' });

    expect(component.isExistingCapability(0x00000004)).toBeTrue();
    expect(component.isExistingCapability(0x00000080)).toBeTrue();
    expect(component.isExistingCapability(0x00000100)).toBeTrue();
    expect(component.isExistingCapability(0x00000008)).toBeFalse();
    expect(component.isExistingImmutable(0x00000004)).toBeTrue();
    expect(component.isExistingImmutable(0x00020000)).toBeTrue();
    expect(component.mptStoreService.updateCapabilityFlags()).toBe(0);
    expect(component.mptStoreService.immutableFlags()).toBe(0);
  });

  it('allows newly selected flags to remain pending for submission', () => {
    component.mptStoreService.setField('existingMpts', [{
      LedgerEntryType: 'MPTokenIssuance',
      mpt_issuance_id: 'MPT123',
      Flags: 0,
      ImmutableFlags: 0
    }]);
    component.onMptSelection({ id: 'MPT123', display: 'MPT', secondary: '' });

    component.toggleCapability(0x00000008);
    component.toggleImmutable(0x00020000);

    expect(component.hasCapability(0x00000008)).toBeTrue();
    expect(component.hasImmutable(0x00020000)).toBeTrue();
    expect(component.mptStoreService.updateCapabilityFlags()).toBe(0x00000008);
    expect(component.mptStoreService.immutableFlags()).toBe(0x00020000);
  });

  it('loads existing JSON metadata into the update editor', () => {
    component.mptStoreService.setField('existingMpts', [{
      LedgerEntryType: 'MPTokenIssuance',
      mpt_issuance_id: 'MPT123',
      MPTokenMetadata: '{"t":"TBILL","n":"T-Bill Yield Token"}',
      Flags: 0,
      ImmutableFlags: 0
    }]);

    component.onMptSelection({ id: 'MPT123', display: 'MPT', secondary: '' });

    expect(component.mptStoreService.metaData()).toBe(JSON.stringify({
      t: 'TBILL',
      n: 'T-Bill Yield Token'
    }, null, 2));
    expect(component.updateMetadataEnabled).toBeFalse();
  });

  it('decodes hexadecimal metadata into the update editor', () => {
    const metadata = '{"t":"TBILL","n":"T-Bill Yield Token"}';
    component.mptStoreService.setField('existingMpts', [{
      LedgerEntryType: 'MPTokenIssuance',
      mpt_issuance_id: 'MPT123',
      MPTokenMetadata: xrpl.convertStringToHex(metadata),
      Flags: 0,
      ImmutableFlags: 0
    }]);

    component.onMptSelection({ id: 'MPT123', display: 'MPT', secondary: '' });

    expect(component.mptStoreService.metaData()).toBe(JSON.stringify({
      t: 'TBILL',
      n: 'T-Bill Yield Token'
    }, null, 2));
  });

  it('loads the existing TransferFee when an MPT is selected', () => {
    component.mptStoreService.setField('existingMpts', [{
      LedgerEntryType: 'MPTokenIssuance',
      mpt_issuance_id: 'MPT123',
      TransferFee: 500,
      Flags: 0,
      ImmutableFlags: 0
    }]);

    component.onMptSelection({ id: 'MPT123', display: 'MPT', secondary: '' });

    expect(component.mptStoreService.transferFee()).toBe(500);
    expect(component.updateTransferFeeEnabled).toBeFalse();
  });
});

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
});

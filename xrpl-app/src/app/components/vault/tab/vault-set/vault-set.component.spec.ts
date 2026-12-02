import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VaultSetComponent } from './vault-set.component';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';

describe('VaultSetComponent', () => {
  let component: VaultSetComponent;
  let fixture: ComponentFixture<VaultSetComponent>;
  let vaultStore: any;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VaultSetComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VaultSetComponent);
    component = fixture.componentInstance;
    vaultStore = TestBed.inject(VaultStoreService);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should report when vault metadata exceeds 256 bytes', () => {
    vaultStore.setField('vaultMetaData', 'a'.repeat(257));

    expect(component.vaultMetadataError()).toContain('256 byte limit');
  });

  it('should accept vault metadata within 256 bytes', () => {
    vaultStore.setField('vaultMetaData', 'a'.repeat(256));

    expect(component.vaultMetadataError()).toBe('');
  });
});

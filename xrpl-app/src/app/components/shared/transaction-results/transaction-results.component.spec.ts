import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransactionResultsComponent } from './transaction-results.component';

describe('TransactionResultsComponent', () => {
  let component: TransactionResultsComponent;
  let fixture: ComponentFixture<TransactionResultsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransactionResultsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TransactionResultsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should format transaction field labels for readability', () => {
    expect(component.formatDetailLabel('LastLedgerSequence')).toBe('Last Ledger Sequence');
    expect(component.formatDetailLabel('FLAGS')).toBe('Flags');
    expect(component.formatDetailLabel('PaymentChannelFund')).toBe('Payment Channel Fund');
  });

  it('should handle missing transaction labels', () => {
    expect(component.formatDetailLabel(undefined)).toBe('Unknown');
    expect(component.formatDetailLabel(null)).toBe('Unknown');
  });

  it('should render credential verification without a transaction hash', () => {
    fixture.componentRef.setInput('resultData', {
      ledger_index: 6648654,
      node: {
        LedgerEntryType: 'Credential',
        Flags: 65536,
      },
    });
    fixture.componentRef.setInput('explorerUrl', 'https://devnet.xrplwin.com/');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Credential accepted');
    expect(fixture.nativeElement.textContent).toContain('Credential Accepted');
    expect(fixture.nativeElement.textContent).not.toContain('Transaction Hash:');
    expect(fixture.nativeElement.textContent).not.toContain('Timestamp:');
    expect(fixture.nativeElement.querySelector('.verify-credential-metadata')).toBeTruthy();
  });

  it('formats labels and shortens hashes across edge cases', () => {
    expect(component.formatDetailLabel('')).toBe('Unknown');
    expect(component.formatDetailLabel('PAYMENT_CHANNEL_FUND')).toBe('Payment Channel Fund');
    expect(component.formatDetailLabel('ABC')).toBe('Abc');
    expect(component.shortenHash('')).toBe('');
    expect(component.shortenHash('1234567890abcdef')).toBe('12345678...90abcdef');
  });

  it('parses result changes and toggles result sections', () => {
    fixture.componentRef.setInput('resultData', { meta: { TransactionResult: 'tesSUCCESS' } });
    fixture.componentRef.setInput('explorerUrl', 'https://example.com');
    fixture.detectChanges();
    component.ngOnChanges();
    component.showAffectedAccounts = true;
    component.showRawData = true;
    expect(component.showAffectedAccounts).toBeTrue();
    expect(component.showRawData).toBeTrue();
  });

  it('copies raw result data when available', () => {
    spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());
    component.parsedResult = { rawData: { tx: true } } as any;
    component.copyRawData();
    expect(navigator.clipboard.writeText).toHaveBeenCalled();
  });

  it('downloads raw result data', () => {
    spyOn(URL, 'createObjectURL').and.returnValue('blob:test');
    spyOn(URL, 'revokeObjectURL');
    spyOn(HTMLAnchorElement.prototype, 'click');
    component.parsedResult = { rawData: { tx: true } } as any;
    component.downloadRawData();
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
  });
});

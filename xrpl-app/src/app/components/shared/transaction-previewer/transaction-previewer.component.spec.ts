import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransactionPreviewerComponent } from './transaction-previewer.component';
import { TransactionPreviewParserService } from '../../../services/transaction-preview-parser/transaction-preview-parser.service';
import { ToastService } from '../../../services/utils/toast/toast.service';
import { ThemeService } from '../../../services/utils/theme/theme.service';
import { of } from 'rxjs';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { provideIcons } from '@ng-icons/core';
import { heroInformationCircle } from '@ng-icons/heroicons/outline';

describe('TransactionPreviewerComponent', () => {
  let component: TransactionPreviewerComponent;
  let fixture: ComponentFixture<TransactionPreviewerComponent>;
  let parser: jasmine.SpyObj<TransactionPreviewParserService>;
  let toast: jasmine.SpyObj<ToastService>;

  beforeEach(async () => {
    parser = jasmine.createSpyObj('TransactionPreviewParserService', ['parse']);
    parser.parse.and.returnValue({
      rawData: { TransactionType: 'Payment' },
      transactionType: 'Payment',
      summary: { title: 'Payment', description: 'Test payment' },
      keyDetails: [],
      estimatedImpact: { networkFee: '10 drops', sequence: 1 },
    });
    toast = jasmine.createSpyObj('ToastService', ['success']);

    await TestBed.configureTestingModule({
      imports: [TransactionPreviewerComponent],
      providers: [
        provideNoopAnimations(),
        provideIcons({ heroInformationCircle }),
        { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
        { provide: TransactionPreviewParserService, useValue: parser },
        { provide: ToastService, useValue: toast },
        { provide: ThemeService, useValue: { darkMode$: of(false) } },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(TransactionPreviewerComponent);
    component = fixture.componentInstance;
    component.transactionData = { TransactionType: 'Payment' };
    component.accountInfo = { result: { account_data: {} } };
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should return transaction icons and a fallback', () => {
    expect(component.getIconForType('Payment')).toBe('💸');
    expect(component.getIconForType('Unknown')).toBe('📄');
  });

  it('should parse on init and changes', () => {
    component.ngOnInit();
    component.ngOnChanges();
    expect(parser.parse).toHaveBeenCalled();
  });

  it('should copy raw data', () => {
    spyOn(navigator.clipboard, 'writeText').and.resolveTo();
    component.copyRawData();
    expect(navigator.clipboard.writeText).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalled();
  });

  it('should download raw data', () => {
    spyOn(URL, 'createObjectURL').and.returnValue('blob:test');
    spyOn(URL, 'revokeObjectURL');
    spyOn(HTMLAnchorElement.prototype, 'click');

    component.downloadRawData();
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalled();
  });

  it('should not copy or download without parsed data', () => {
    component.parsedPreview = null;
    expect(() => component.copyRawData()).not.toThrow();
    expect(() => component.downloadRawData()).not.toThrow();
  });
});

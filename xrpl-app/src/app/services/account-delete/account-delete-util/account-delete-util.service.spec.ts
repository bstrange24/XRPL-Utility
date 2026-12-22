import { TestBed } from '@angular/core/testing';
import { AccountDeleteUtilService } from './account-delete-util.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { ToastService } from '../../utils/toast/toast.service';

// Mock Performance API (required by PerformanceBaseComponent)
beforeAll(() => {
     const mockPerformance = {
          mark: jasmine.createSpy('mark'),
          measure: jasmine.createSpy('measure'),
          clearMarks: jasmine.createSpy('clearMarks'),
          clearMeasures: jasmine.createSpy('clearMeasures'),
          getEntriesByName: jasmine.createSpy('getEntriesByName').and.returnValue([{ duration: 123.45 } as PerformanceEntry]),
     };
     Object.defineProperty(window, 'performance', {
          value: mockPerformance,
          configurable: true,
          writable: true,
     });
});

describe('AccountDeleteUtilService', () => {
     let service: AccountDeleteUtilService;

     beforeEach(() => {
          TestBed.configureTestingModule({
               providers: [AccountDeleteUtilService, { provide: TransactionUiService, useValue: {} }, { provide: ToastService, useValue: {} }],
          });

          service = TestBed.inject(AccountDeleteUtilService);
     });

     it('should create the service', () => {
          expect(service).toBeTruthy();
     });

     it('should expose deleteAccountSpecificKeys', () => {
          expect(service.deleteAccountSpecificKeys).toEqual(['destinationTagField']);
     });

     describe('stripHtml', () => {
          it('should strip simple HTML tags', () => {
               const input = '<div>Hello</div>';
               expect(service.stripHtml(input)).toBe('Hello');
          });

          it('should strip nested HTML tags', () => {
               const input = '<div><p>Hello <b>World</b></p></div>';
               expect(service.stripHtml(input)).toBe('Hello World');
          });

          it('should strip self-closing and malformed tags', () => {
               const input = '<br/>Hello<img src="x"/>';
               expect(service.stripHtml(input)).toBe('Hello');
          });

          it('should handle plain text with no HTML', () => {
               const input = 'Plain text only';
               expect(service.stripHtml(input)).toBe('Plain text only');
          });

          it('should handle an empty string', () => {
               expect(service.stripHtml('')).toBe('');
          });

          it('should remove angle-bracket-like HTML fragments', () => {
               const input = 'Hello <invalid> world </invalid>';
               expect(service.stripHtml(input)).toBe('Hello  world ');
          });

          it('should preserve whitespace after stripping', () => {
               const input = '<p>Hello</p>   <span>World</span>';
               expect(service.stripHtml(input)).toBe('Hello   World');
          });

          it('should handle multiple consecutive tags', () => {
               const input = '<b><i><u>text</u></i></b>';
               expect(service.stripHtml(input)).toBe('text');
          });

          it('should handle tags with attributes', () => {
               const input = '<a href="https://example.com" class="link">Click</a>';
               expect(service.stripHtml(input)).toBe('Click');
          });
     });
});

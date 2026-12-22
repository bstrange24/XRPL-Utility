import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import * as xrpl from 'xrpl';

import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroChevronDown, heroArrowUp, heroArrowDown, heroClipboardDocumentList } from '@ng-icons/heroicons/outline';
import { createBatchTransaction } from './batch-transactions.utils';
import { BatchTransactionsComponent } from './batch-transactions.component';
import { WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-json-editor',
     standalone: true,
     template: '<div data-testid="json-editor" [attr.data-value]="value"></div>',
})
class StubJsonEditorComponent {
     @Input() value: any;
     @Output() valueChange = new EventEmitter<string>();
}

/* ==================== MOCK SERVICES ==================== */

class MockWalletManager {
     private _wallet: any = { name: 'Test Wallet', classicAddress: 'rTestWallet' };
     getSelectedWallet = jasmine.createSpy('getSelectedWallet').and.callFake(() => this._wallet);
     setWallet(w: any) {
          this._wallet = w;
     }
}

class MockCopyUtil {
     copySignTx = jasmine.createSpy('copySignTx');
}

/* ==================== TEST SUITE ==================== */

describe('BatchBuilderComponent', () => {
     let component: BatchTransactionsComponent;
     let fixture: ComponentFixture<BatchTransactionsComponent>;
     let walletManager: MockWalletManager;
     let copyUtil: MockCopyUtil;

     beforeEach(async () => {
          walletManager = new MockWalletManager();
          copyUtil = new MockCopyUtil();

          await TestBed.configureTestingModule({
               imports: [BatchTransactionsComponent, FormsModule, NgIcon],
               providers: [
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: CopyUtilService, useValue: copyUtil },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroChevronDown,
                         heroArrowUp,
                         heroArrowDown,
                         heroClipboardDocumentList,
                    }),
               ],
          })
               .overrideComponent(BatchTransactionsComponent, {
                    set: {
                         imports: [StubJsonEditorComponent, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(BatchTransactionsComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          copyUtil.copySignTx.calls.reset();
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the outer section', () => {
               expect(fixture.nativeElement.querySelector('section')).toBeTruthy();
          });

          it('should render the Build a Batch heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Build a Batch');
          });

          it('should render the description paragraph', () => {
               expect(fixture.nativeElement.textContent).toContain('Add 2Ã¢â‚¬â€œ8 transactions from the selected wallet');
          });

          it('should render the XRPL Batch documentation link', () => {
               const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a[href="https://xrpl.org/docs/concepts/transactions/batch-transactions"]');
               expect(link).toBeTruthy();
               expect(link.target).toBe('_blank');
               expect(link.rel).toBe('noopener noreferrer');
          });
     });

     // ---------------------------------------------------------------------
     // Signing wallet display
     // ---------------------------------------------------------------------

     describe('Signing wallet display', () => {
          it('should render the Signing wallet label', () => {
               expect(fixture.nativeElement.textContent).toContain('Signing wallet');
          });

          it('should show the wallet name and classicAddress when a wallet is selected', () => {
               expect(fixture.nativeElement.textContent).toContain('Test Wallet');
               expect(fixture.nativeElement.textContent).toContain('rTestWallet');
          });

          it('should fall back to "Selected wallet" when wallet.name is empty', () => {
               walletManager.setWallet({ name: '', classicAddress: 'rTestWallet' });
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Selected wallet');
          });

          it('should show "No wallet selected" when no wallet is selected', () => {
               walletManager.setWallet(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('No wallet selected');
          });
     });

     // ---------------------------------------------------------------------
     // Execution mode selector
     // ---------------------------------------------------------------------

     describe('Execution mode selector', () => {
          it('should render the Execution mode label', () => {
               expect(fixture.nativeElement.textContent).toContain('Execution mode');
          });

          it('should render the batch-mode select', () => {
               expect(fixture.nativeElement.querySelector('#batch-mode')).toBeTruthy();
          });

          it('should render one option per batchMode', () => {
               const options = fixture.nativeElement.querySelectorAll('#batch-mode option');
               expect(options.length).toBe(component.batchModes.length);
          });

          it('should render each batchMode label', () => {
               component.batchModes.forEach((m: any) => {
                    expect(fixture.nativeElement.textContent).toContain(m.label);
               });
          });

          it('should render the heroChevronDown icon for the mode select', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroChevronDown"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call onModeChange when the mode select changes', () => {
               spyOn(component, 'onModeChange');
               const select: HTMLSelectElement = fixture.nativeElement.querySelector('#batch-mode');
               select.value = component.batchModes[1]?.value;
               select.dispatchEvent(new Event('change'));
               expect(component.onModeChange).toHaveBeenCalledWith(component.batchModes[1]?.value);
          });

          it('should render the selectedModeDescription', () => {
               const desc = fixture.nativeElement.querySelector('#batch-mode ~ p, #batch-mode + ng-icon + p');
               // Fallback: assert the description text is in the DOM
               expect(fixture.nativeElement.textContent).toContain(component.selectedModeDescription());
          });

          it('should update selectedMode when onModeChange is called', () => {
               const mode = component.batchModes[1]?.value;
               component.onModeChange(mode);
               expect(component.selectedMode()).toBe(mode);
          });
     });

     // ---------------------------------------------------------------------
     // Amber warning banner
     // ---------------------------------------------------------------------

     describe('Amber warning banner', () => {
          it('should render the amber warning banner', () => {
               expect(fixture.nativeElement.querySelector('.bg-amber-50')).toBeTruthy();
          });

          it('should render the warning text', () => {
               expect(fixture.nativeElement.textContent).toContain('Every inner transaction is sent from the selected wallet');
          });

          it('should render the code elements for managed fields', () => {
               const codes = fixture.nativeElement.querySelectorAll('.bg-amber-50 code');
               expect(codes.length).toBeGreaterThanOrEqual(5);
               const texts = Array.from(codes).map((c: any) => c.textContent);
               expect(texts).toContain('Account');
               expect(texts).toContain('Sequence');
               expect(texts).toContain('TicketSequence');
               expect(texts).toContain('Fee');
          });
     });

     // ---------------------------------------------------------------------
     // Transaction type picker
     // ---------------------------------------------------------------------

     describe('Transaction type picker', () => {
          it('should render the Transaction to add label', () => {
               expect(fixture.nativeElement.textContent).toContain('Transaction to add');
          });

          it('should render the transaction type select', () => {
               expect(fixture.nativeElement.querySelector('#batch-transaction-type')).toBeTruthy();
          });

          it('should render one option per transactionTypeItem', () => {
               const options = fixture.nativeElement.querySelectorAll('#batch-transaction-type option');
               expect(options.length).toBe(component.transactionTypeItems().length);
          });

          it('should render the group and display for each transaction type', () => {
               component.transactionTypeItems().forEach((item: any) => {
                    expect(fixture.nativeElement.textContent).toContain(item.group);
                    expect(fixture.nativeElement.textContent).toContain(item.display);
               });
          });

          it('should call selectedTransactionType.set when the select changes', () => {
               const select: HTMLSelectElement = fixture.nativeElement.querySelector('#batch-transaction-type');
               const firstItem = component.transactionTypeItems()[0];
               if (firstItem) {
                    select.value = firstItem.id;
                    select.dispatchEvent(new Event('change'));
                    expect(component.selectedTransactionType()).toBe(firstItem.id);
               }
          });

          it('should render the heroChevronDown icon for the transaction type select', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroChevronDown"]');
               expect(icons.length).toBeGreaterThanOrEqual(2);
          });

          it('should render the Add transaction button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('Add transaction')) as HTMLButtonElement;
               expect(btn).toBeTruthy();
          });

          it('should call addTransaction when the Add transaction button is clicked', () => {
               spyOn(component, 'addTransaction');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('Add transaction')) as HTMLButtonElement;
               btn.click();
               expect(component.addTransaction).toHaveBeenCalled();
          });

          it('should disable the Add transaction button when isAddingTransaction is true', () => {
               component.isAddingTransaction.set(true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('Adding')) as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should disable the Add transaction button when there are already 8 transactions', () => {
               const txs = Array.from({ length: 8 }, (_, i) => ({
                    id: i + 1,
                    transactionType: 'Payment',
                    label: 'Payment',
                    json: '{}',
               }));
               component.transactions.set(txs);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('Add transaction')) as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should show the template hint paragraph', () => {
               expect(fixture.nativeElement.textContent).toContain('The template uses the same transaction type builders as the Sign page');
          });
     });

     // ---------------------------------------------------------------------
     // Inner transactions header + empty state
     // ---------------------------------------------------------------------

     describe('Inner transactions header', () => {
          it('should render the Inner transactions heading with count', () => {
               expect(fixture.nativeElement.textContent).toContain('Inner transactions');
               expect(fixture.nativeElement.textContent).toContain('(0/8)');
          });

          it('should update the count when transactions are added', () => {
               component.transactions.set([
                    { id: 1, transactionType: 'Payment', label: 'Payment', json: '{}' },
                    { id: 2, transactionType: 'Payment', label: 'Payment', json: '{}' },
               ]);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('(2/8)');
          });

          it('should render the Edit JSON array button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('Edit JSON array')) as HTMLButtonElement;
               expect(btn).toBeTruthy();
          });

          it('should show "Hide JSON array" when showAdvancedJson is true', () => {
               component.showAdvancedJson.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Hide JSON array');
          });

          it('should call toggleAdvancedJson when the Edit JSON array button is clicked', () => {
               spyOn(component, 'toggleAdvancedJson');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('Edit JSON array')) as HTMLButtonElement;
               btn.click();
               expect(component.toggleAdvancedJson).toHaveBeenCalled();
          });
     });

     describe('Empty state', () => {
          it('should render the empty state when there are no transactions', () => {
               expect(fixture.nativeElement.textContent).toContain('No transactions added yet');
          });

          it('should render the empty state hint', () => {
               expect(fixture.nativeElement.textContent).toContain('Choose a transaction type above and select Add transaction.');
          });

          it('should not render the empty state when transactions exist', () => {
               component.transactions.set([{ id: 1, transactionType: 'Payment', label: 'Payment', json: '{}' }]);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('No transactions added yet');
          });
     });

     // ---------------------------------------------------------------------
     // Transaction cards
     // ---------------------------------------------------------------------

     describe('Transaction cards', () => {
          const twoTxs = [
               { id: 1, transactionType: 'Payment', label: 'Payment', json: '{"TransactionType":"Payment"}' },
               { id: 2, transactionType: 'OfferCreate', label: 'Offer Create', json: '{"TransactionType":"OfferCreate"}' },
          ];

          beforeEach(() => {
               component.transactions.set(twoTxs);
               fixture.detectChanges();
          });

          it('should render one article per transaction', () => {
               const articles = fixture.nativeElement.querySelectorAll('article');
               expect(articles.length).toBe(2);
          });

          it('should render the index badge for each transaction', () => {
               const badges = fixture.nativeElement.querySelectorAll('article .rounded-full');
               expect(badges[0].textContent.trim()).toBe('1');
               expect(badges[1].textContent.trim()).toBe('2');
          });

          it('should render the transaction label', () => {
               expect(fixture.nativeElement.textContent).toContain('Payment');
               expect(fixture.nativeElement.textContent).toContain('Offer Create');
          });

          it('should render the transactionType and summary', () => {
               expect(fixture.nativeElement.textContent).toContain('Payment');
               expect(fixture.nativeElement.textContent).toContain(component.transactionSummary(twoTxs[0] as any));
          });

          it('should set the title attribute on the summary paragraph', () => {
               const p: HTMLElement = fixture.nativeElement.querySelector('article p[title]');
               expect(p.getAttribute('title')).toBe(component.transactionSummary(twoTxs[0] as any));
          });

          it('should render the Move up button', () => {
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-label="Move transaction up"]');
               expect(btn).toBeTruthy();
          });

          it('should disable the Move up button for the first transaction', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[aria-label="Move transaction up"]');
               expect((buttons[0] as HTMLButtonElement).disabled).toBeTrue();
               expect((buttons[1] as HTMLButtonElement).disabled).toBeFalse();
          });

          it('should render the Move down button', () => {
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-label="Move transaction down"]');
               expect(btn).toBeTruthy();
          });

          it('should disable the Move down button for the last transaction', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[aria-label="Move transaction down"]');
               expect((buttons[0] as HTMLButtonElement).disabled).toBeFalse();
               expect((buttons[1] as HTMLButtonElement).disabled).toBeTrue();
          });

          it('should call moveTransaction(index, -1) when Move up is clicked', () => {
               spyOn(component, 'moveTransaction');
               const buttons = fixture.nativeElement.querySelectorAll('button[aria-label="Move transaction up"]');
               (buttons[1] as HTMLButtonElement).click();
               expect(component.moveTransaction).toHaveBeenCalledWith(1, -1);
          });

          it('should call moveTransaction(index, 1) when Move down is clicked', () => {
               spyOn(component, 'moveTransaction');
               const buttons = fixture.nativeElement.querySelectorAll('button[aria-label="Move transaction down"]');
               (buttons[0] as HTMLButtonElement).click();
               expect(component.moveTransaction).toHaveBeenCalledWith(0, 1);
          });

          it('should render the heroArrowUp icon in the Move up button', () => {
               const icon = fixture.nativeElement.querySelector('button[aria-label="Move transaction up"] ng-icon[name="heroArrowUp"]');
               expect(icon).toBeTruthy();
          });

          it('should render the heroArrowDown icon in the Move down button', () => {
               const icon = fixture.nativeElement.querySelector('button[aria-label="Move transaction down"] ng-icon[name="heroArrowDown"]');
               expect(icon).toBeTruthy();
          });

          it('should render the Duplicate button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Duplicate') as HTMLButtonElement;
               expect(btn).toBeTruthy();
          });

          it('should call duplicateTransaction when Duplicate is clicked', () => {
               spyOn(component, 'duplicateTransaction');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Duplicate') as HTMLButtonElement;
               btn.click();
               expect(component.duplicateTransaction).toHaveBeenCalledWith(0);
          });

          it('should disable the Duplicate button when there are already 8 transactions', () => {
               const txs = Array.from({ length: 8 }, (_, i) => ({
                    id: i + 1,
                    transactionType: 'Payment',
                    label: 'Payment',
                    json: '{}',
               }));
               component.transactions.set(txs);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Duplicate') as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should render the Edit JSON button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Edit JSON') as HTMLButtonElement;
               expect(btn).toBeTruthy();
          });

          it('should call toggleTransactionEditor when Edit JSON is clicked', () => {
               spyOn(component, 'toggleTransactionEditor');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Edit JSON') as HTMLButtonElement;
               btn.click();
               expect(component.toggleTransactionEditor).toHaveBeenCalledWith(1);
          });

          it('should show "Hide editor" when the transaction is expanded', () => {
               component.expandedTransactionId.set(1);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Hide editor');
          });

          it('should set aria-expanded=true when the transaction is expanded', () => {
               component.expandedTransactionId.set(1);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Hide editor') as HTMLButtonElement;
               expect(btn.getAttribute('aria-expanded')).toBe('true');
          });

          it('should set aria-expanded=false when the transaction is not expanded', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Edit JSON') as HTMLButtonElement;
               expect(btn.getAttribute('aria-expanded')).toBe('false');
          });

          it('should render the Remove button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Remove') as HTMLButtonElement;
               expect(btn).toBeTruthy();
          });

          it('should call removeTransaction when Remove is clicked', () => {
               spyOn(component, 'removeTransaction');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Remove') as HTMLButtonElement;
               btn.click();
               expect(component.removeTransaction).toHaveBeenCalledWith(0);
          });
     });

     // ---------------------------------------------------------------------
     // Expanded transaction editor
     // ---------------------------------------------------------------------

     describe('Expanded transaction editor', () => {
          const tx = { id: 1, transactionType: 'Payment', label: 'Payment', json: '{"TransactionType":"Payment"}' };

          beforeEach(() => {
               component.transactions.set([tx]);
               component.expandedTransactionId.set(1);
               fixture.detectChanges();
          });

          it('should render the app-json-editor when expanded', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="json-editor"]')).toBeTruthy();
          });

          it('should pass the transaction json to app-json-editor', () => {
               const editor = fixture.debugElement.query(By.directive(StubJsonEditorComponent));
               expect(editor.componentInstance.value).toBe(tx.json);
          });

          it('should wire (valueChange) to onTransactionJsonChange', () => {
               spyOn(component, 'onTransactionJsonChange');
               const editor = fixture.debugElement.query(By.directive(StubJsonEditorComponent));
               editor.componentInstance.valueChange.emit('{"TransactionType":"Payment","Amount":"1"}');
               expect(component.onTransactionJsonChange).toHaveBeenCalledWith(0, '{"TransactionType":"Payment","Amount":"1"}');
          });

          it('should render the Format JSON button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Format JSON') as HTMLButtonElement;
               expect(btn).toBeTruthy();
          });

          it('should call formatTransaction when Format JSON is clicked', () => {
               spyOn(component, 'formatTransaction');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Format JSON') as HTMLButtonElement;
               btn.click();
               expect(component.formatTransaction).toHaveBeenCalledWith(0);
          });

          it('should not render the invalid JSON error when valid', () => {
               spyOn(component, 'isTransactionJsonValid').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Each transaction must be valid JSON');
          });

          it('should render the invalid JSON error when invalid', () => {
               spyOn(component, 'isTransactionJsonValid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Each transaction must be valid JSON');
          });

          it('should render the invalid JSON error with role=alert', () => {
               spyOn(component, 'isTransactionJsonValid').and.returnValue(false);
               fixture.detectChanges();
               const alert = fixture.nativeElement.querySelector('p[role="alert"]');
               expect(alert).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Advanced JSON array
     // ---------------------------------------------------------------------

     describe('Advanced JSON array', () => {
          const txs = [
               { id: 1, transactionType: 'Payment', label: 'Payment', json: '{"TransactionType":"Payment"}' },
               { id: 2, transactionType: 'Payment', label: 'Payment', json: '{"TransactionType":"Payment"}' },
          ];

          beforeEach(() => {
               component.transactions.set(txs);
               component.showAdvancedJson.set(true);
               fixture.detectChanges();
          });

          it('should render the Inner transactions JSON array heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Inner transactions JSON array');
          });

          it('should render the advanced JSON description', () => {
               expect(fixture.nativeElement.textContent).toContain('Advanced: edit or paste the entire array');
          });

          it('should render the Format JSON button in the advanced section', () => {
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) => b.textContent?.trim().includes('Format JSON'));
               expect(buttons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call formatAllTransactions when the advanced Format JSON button is clicked', () => {
               spyOn(component, 'formatAllTransactions');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim().includes('Format JSON') && b.getAttribute('title') === 'Format JSON') as HTMLButtonElement;
               btn.click();
               expect(component.formatAllTransactions).toHaveBeenCalled();
          });

          it('should disable the advanced Format JSON button when hasInvalidTransactionJson is true', () => {
               spyOn(component, 'hasInvalidTransactionJson').and.returnValue(true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.getAttribute('title') === 'Format JSON') as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should render the Copy button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.getAttribute('title') === 'Copy Inner Transactions') as HTMLButtonElement;
               expect(btn).toBeTruthy();
          });

          it('should call copyUtilService.copySignTx when Copy is clicked', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.getAttribute('title') === 'Copy Inner Transactions') as HTMLButtonElement;
               btn.click();
               expect(copyUtil.copySignTx).toHaveBeenCalledWith(component.innerTransactionsJson());
          });

          it('should disable the Copy button when hasInvalidTransactionJson is true', () => {
               spyOn(component, 'hasInvalidTransactionJson').and.returnValue(true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.getAttribute('title') === 'Copy Inner Transactions') as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should render the heroClipboardDocumentList icons', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroClipboardDocumentList"]');
               expect(icons.length).toBeGreaterThanOrEqual(2);
          });

          it('should render the advancedJsonError alert when set', () => {
               component.advancedJsonError.set('Invalid JSON array');
               fixture.detectChanges();
               const alert = fixture.nativeElement.querySelector('.bg-red-50[role="alert"]');
               expect(alert).toBeTruthy();
               expect(alert.textContent).toContain('Invalid JSON array');
          });

          it('should not render the advancedJsonError alert when empty', () => {
               component.advancedJsonError.set('');
               fixture.detectChanges();
               const alert = fixture.nativeElement.querySelector('.bg-red-50[role="alert"]');
               expect(alert).toBeNull();
          });

          it('should render the "Fix the transaction JSON" warning when hasInvalidTransactionJson is true', () => {
               spyOn(component, 'hasInvalidTransactionJson').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Fix the transaction JSON in its card above before viewing or editing the combined array.');
          });

          it('should render the app-json-editor when hasInvalidTransactionJson is false', () => {
               spyOn(component, 'hasInvalidTransactionJson').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="json-editor"]')).toBeTruthy();
          });

          it('should not render the app-json-editor when hasInvalidTransactionJson is true', () => {
               spyOn(component, 'hasInvalidTransactionJson').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="json-editor"]')).toBeNull();
          });

          it('should pass innerTransactionsJson to the advanced app-json-editor', () => {
               spyOn(component, 'hasInvalidTransactionJson').and.returnValue(false);
               fixture.detectChanges();
               const editor = fixture.debugElement.query(By.directive(StubJsonEditorComponent));
               expect(editor.componentInstance.value).toBe(component.innerTransactionsJson());
          });

          it('should wire (valueChange) to onAdvancedJsonChange', () => {
               spyOn(component, 'hasInvalidTransactionJson').and.returnValue(false);
               fixture.detectChanges();
               spyOn(component, 'onAdvancedJsonChange');
               const editor = fixture.debugElement.query(By.directive(StubJsonEditorComponent));
               editor.componentInstance.valueChange.emit('[{"TransactionType":"Payment"}]');
               expect(component.onAdvancedJsonChange).toHaveBeenCalledWith('[{"TransactionType":"Payment"}]');
          });
     });

     // ---------------------------------------------------------------------
     // Advanced JSON hidden by default
     // ---------------------------------------------------------------------

     describe('Advanced JSON hidden by default', () => {
          it('should not render the advanced JSON section when showAdvancedJson is false', () => {
               component.showAdvancedJson.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Inner transactions JSON array');
          });
     });

     // ---------------------------------------------------------------------
     // Prepare Batch button
     // ---------------------------------------------------------------------

     describe('Prepare Batch button', () => {
          it('should render the Prepare Batch button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Prepare Batch') as HTMLButtonElement;
               expect(btn).toBeTruthy();
          });

          it('should call prepareBatch when clicked', () => {
               spyOn(component, 'prepareBatch');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Prepare Batch') as HTMLButtonElement;
               btn.click();
               expect(component.prepareBatch).toHaveBeenCalled();
          });

          it('should disable Prepare Batch when isPreparing is true', () => {
               component.isPreparing.set(true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.includes('Preparing')) as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should disable Prepare Batch when hasInvalidTransactionJson is true', () => {
               spyOn(component, 'hasInvalidTransactionJson').and.returnValue(true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Prepare Batch') as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should disable Prepare Batch when advancedJsonError is set', () => {
               component.advancedJsonError.set('error');
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent?.trim() === 'Prepare Batch') as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should show "PreparingÃ¢â‚¬Â¦" text when isPreparing is true', () => {
               component.isPreparing.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('PreparingÃ¢â‚¬Â¦');
          });
     });

     // ---------------------------------------------------------------------
     // batchError
     // ---------------------------------------------------------------------

     describe('batchError', () => {
          it('should not render the batchError alert when empty', () => {
               component.batchError.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Batch error');
          });

          it('should render the batchError alert when set', () => {
               component.batchError.set('Batch preparation failed');
               fixture.detectChanges();
               const alert = fixture.nativeElement.querySelector('p[role="alert"].bg-red-50');
               expect(alert).toBeTruthy();
               expect(alert.textContent).toContain('Batch preparation failed');
          });
     });

     // ---------------------------------------------------------------------
     // batchPreview
     // ---------------------------------------------------------------------

     describe('batchPreview', () => {
          it('should not render the Prepared Batch section when batchPreview is null', () => {
               component.batchPreview.set(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Prepared Batch');
          });

          it('should render the Prepared Batch section when batchPreview is set', () => {
               component.batchPreview.set({ TransactionType: 'Batch' } as any);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Prepared Batch');
          });

          it('should render the Prepared Batch description', () => {
               component.batchPreview.set({ TransactionType: 'Batch' } as any);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Review the complete transaction below');
          });

          it('should render the batch JSON in a pre/code block', () => {
               component.batchPreview.set({ TransactionType: 'Batch', Account: 'rTest' } as any);
               fixture.detectChanges();
               const pre = fixture.nativeElement.querySelector('pre');
               expect(pre).toBeTruthy();
               expect(pre.textContent).toContain('Batch');
               expect(pre.textContent).toContain('rTest');
          });
     });

     // ---------------------------------------------------------------------
     // Computed signals
     // ---------------------------------------------------------------------

     describe('batchModes', () => {
          it('should expose at least 4 modes', () => {
               expect(component.batchModes.length).toBeGreaterThanOrEqual(4);
          });

          it('should include allOrNothing, onlyOne, untilFailure, independent', () => {
               const values = component.batchModes.map((m: any) => m.value);
               expect(values).toContain('allOrNothing');
               expect(values).toContain('onlyOne');
               expect(values).toContain('untilFailure');
               expect(values).toContain('independent');
          });

          it('should have a label for each mode', () => {
               component.batchModes.forEach((m: any) => {
                    expect(m.label).toBeTruthy();
               });
          });
     });

     describe('selectedModeDescription', () => {
          it('should return a description for each mode', () => {
               component.batchModes.forEach((m: any) => {
                    component.selectedMode.set(m.value);
                    expect(component.selectedModeDescription()).toBeTruthy();
               });
          });
     });

     describe('transactionTypeItems', () => {
          it('should expose transaction type items', () => {
               expect(component.transactionTypeItems().length).toBeGreaterThan(0);
          });

          it('should have id, group, and display for each item', () => {
               component.transactionTypeItems().forEach((item: any) => {
                    expect(item.id).toBeTruthy();
                    expect(item.group).toBeTruthy();
                    expect(item.display).toBeTruthy();
               });
          });
     });

     describe('innerTransactionsJson', () => {
          it('should return a JSON array string', () => {
               component.transactions.set([{ id: 1, transactionType: 'Payment', label: 'Payment', json: '{"TransactionType":"Payment"}' }]);
               const json = component.innerTransactionsJson();
               expect(json).toContain('[');
               expect(json).toContain(']');
               expect(json).toContain('Payment');
          });

          it('should return an empty array string when no transactions', () => {
               component.transactions.set([]);
               const json = component.innerTransactionsJson();
               expect(JSON.parse(json)).toEqual([]);
          });
     });

     describe('hasInvalidTransactionJson', () => {
          it('should return false when all transactions are valid', () => {
               component.transactions.set([{ id: 1, transactionType: 'Payment', label: 'Payment', json: '{"TransactionType":"Payment"}' }]);
               spyOn(component, 'isTransactionJsonValid').and.returnValue(true);
               expect(component.hasInvalidTransactionJson()).toBeFalse();
          });

          it('should return true when any transaction is invalid', () => {
               component.transactions.set([{ id: 1, transactionType: 'Payment', label: 'Payment', json: '{}' }]);
               spyOn(component, 'isTransactionJsonValid').and.returnValue(false);
               expect(component.hasInvalidTransactionJson()).toBeTrue();
          });

          it('should return false when there are no transactions', () => {
               component.transactions.set([]);
               expect(component.hasInvalidTransactionJson()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Methods
     // ---------------------------------------------------------------------

     describe('onModeChange', () => {
          it('should update selectedMode', () => {
               component.onModeChange('onlyOne');
               expect(component.selectedMode()).toBe('onlyOne');
          });

          it('should handle allOrNothing', () => {
               component.onModeChange('allOrNothing');
               expect(component.selectedMode()).toBe('allOrNothing');
          });

          it('should handle untilFailure', () => {
               component.onModeChange('untilFailure');
               expect(component.selectedMode()).toBe('untilFailure');
          });

          it('should handle independent', () => {
               component.onModeChange('independent');
               expect(component.selectedMode()).toBe('independent');
          });
     });

     describe('addTransaction', () => {
          it('should add a transaction when under the limit', () => {
               component.transactions.set([]);
               component.addTransaction();
               expect(component.transactions().length).toBe(1);
          });

          it('should not add a transaction when at 8', () => {
               const txs = Array.from({ length: 8 }, (_, i) => ({
                    id: i + 1,
                    transactionType: 'Payment',
                    label: 'Payment',
                    json: '{}',
               }));
               component.transactions.set(txs);
               component.addTransaction();
               expect(component.transactions().length).toBe(8);
          });
     });

     describe('moveTransaction', () => {
          it('should move a transaction up', () => {
               component.transactions.set([
                    { id: 1, transactionType: 'Payment', label: 'A', json: '{}' },
                    { id: 2, transactionType: 'Payment', label: 'B', json: '{}' },
               ]);
               component.moveTransaction(1, -1);
               expect(component.transactions()[0].id).toBe(2);
               expect(component.transactions()[1].id).toBe(1);
          });

          it('should move a transaction down', () => {
               component.transactions.set([
                    { id: 1, transactionType: 'Payment', label: 'A', json: '{}' },
                    { id: 2, transactionType: 'Payment', label: 'B', json: '{}' },
               ]);
               component.moveTransaction(0, 1);
               expect(component.transactions()[0].id).toBe(2);
               expect(component.transactions()[1].id).toBe(1);
          });

          it('should not move when at the boundary', () => {
               component.transactions.set([{ id: 1, transactionType: 'Payment', label: 'A', json: '{}' }]);
               component.moveTransaction(0, -1);
               expect(component.transactions()[0].id).toBe(1);
          });
     });

     describe('duplicateTransaction', () => {
          it('should duplicate a transaction when under the limit', () => {
               component.transactions.set([{ id: 1, transactionType: 'Payment', label: 'A', json: '{}' }]);
               component.duplicateTransaction(0);
               expect(component.transactions().length).toBe(2);
          });

          it('should not duplicate when at 8', () => {
               const txs = Array.from({ length: 8 }, (_, i) => ({
                    id: i + 1,
                    transactionType: 'Payment',
                    label: 'Payment',
                    json: '{}',
               }));
               component.transactions.set(txs);
               component.duplicateTransaction(0);
               expect(component.transactions().length).toBe(8);
          });
     });

     describe('toggleTransactionEditor', () => {
          it('should set expandedTransactionId to the given id', () => {
               component.toggleTransactionEditor(1);
               expect(component.expandedTransactionId()).toBe(1);
          });

          it('should clear expandedTransactionId when toggled again', () => {
               component.toggleTransactionEditor(1);
               component.toggleTransactionEditor(1);
               expect(component.expandedTransactionId()).toBeNull();
          });
     });

     describe('removeTransaction', () => {
          it('should remove the transaction at the given index', () => {
               component.transactions.set([
                    { id: 1, transactionType: 'Payment', label: 'A', json: '{}' },
                    { id: 2, transactionType: 'Payment', label: 'B', json: '{}' },
               ]);
               component.removeTransaction(0);
               expect(component.transactions().length).toBe(1);
               expect(component.transactions()[0].id).toBe(2);
          });

          it('should clear expandedTransactionId when removing the expanded transaction', () => {
               component.transactions.set([
                    { id: 1, transactionType: 'Payment', label: 'A', json: '{}' },
                    { id: 2, transactionType: 'Payment', label: 'B', json: '{}' },
               ]);
               component.expandedTransactionId.set(1);
               component.removeTransaction(0);
               expect(component.expandedTransactionId()).toBeNull();
          });
     });

     describe('formatTransaction', () => {
          it('should format the JSON at the given index', () => {
               component.transactions.set([{ id: 1, transactionType: 'Payment', label: 'A', json: '{"TransactionType":"Payment"}' }]);
               component.formatTransaction(0);
               expect(component.transactions()[0].json).toContain('  ');
          });
     });

     describe('onTransactionJsonChange', () => {
          it('should update the transaction json at the given index', () => {
               component.transactions.set([{ id: 1, transactionType: 'Payment', label: 'A', json: '{}' }]);
               component.onTransactionJsonChange(0, '{"TransactionType":"Payment"}');
               expect(component.transactions()[0].json).toBe('{"TransactionType":"Payment"}');
          });
     });

     describe('toggleAdvancedJson', () => {
          it('should toggle showAdvancedJson', () => {
               const before = component.showAdvancedJson();
               component.toggleAdvancedJson();
               expect(component.showAdvancedJson()).toBe(!before);
          });

          it('should clear advancedJsonError when opening', () => {
               component.advancedJsonError.set('error');
               component.showAdvancedJson.set(false);
               component.toggleAdvancedJson();
               expect(component.advancedJsonError()).toBe('');
          });
     });

     describe('formatAllTransactions', () => {
          it('should format all transaction JSON', () => {
               component.transactions.set([
                    { id: 1, transactionType: 'Payment', label: 'A', json: '{"TransactionType":"Payment"}' },
                    { id: 2, transactionType: 'Payment', label: 'B', json: '{"TransactionType":"Payment"}' },
               ]);
               component.formatAllTransactions();
               component.transactions().forEach((tx: any) => {
                    expect(tx.json).toContain('  ');
               });
          });
     });

     describe('onAdvancedJsonChange', () => {
          it('should update transactions from the JSON array', () => {
               component.transactions.set([]);
               component.onAdvancedJsonChange(
                    JSON.stringify([
                         { TransactionType: 'Payment', Amount: '1' },
                         { TransactionType: 'Payment', Amount: '2' },
                    ])
               );
               expect(component.transactions().length).toBe(2);
          });

          it('should set advancedJsonError when the JSON is invalid', () => {
               component.onAdvancedJsonChange('not valid json');
               expect(component.advancedJsonError()).toBeTruthy();
          });

          it('should clear advancedJsonError when the JSON is valid', () => {
               component.advancedJsonError.set('previous error');
               component.onAdvancedJsonChange(JSON.stringify([{ TransactionType: 'Payment' }, { TransactionType: 'Payment' }]));
               expect(component.advancedJsonError()).toBe('');
          });
     });

     describe('isTransactionJsonValid', () => {
          it('should return true for valid JSON with matching TransactionType', () => {
               const tx = { transactionType: 'Payment', json: '{"TransactionType":"Payment"}' };
               expect(component.isTransactionJsonValid(tx as any)).toBeTrue();
          });

          it('should return false for invalid JSON', () => {
               const tx = { transactionType: 'Payment', json: 'not json' };
               expect(component.isTransactionJsonValid(tx as any)).toBeFalse();
          });

          it('should return false when TransactionType does not match', () => {
               const tx = { transactionType: 'Payment', json: '{"TransactionType":"OfferCreate"}' };
               expect(component.isTransactionJsonValid(tx as any)).toBeFalse();
          });

          it('should return false when TransactionType is missing', () => {
               const tx = { transactionType: 'Payment', json: '{}' };
               expect(component.isTransactionJsonValid(tx as any)).toBeFalse();
          });
     });

     describe('transactionSummary', () => {
          it('should return a summary string for a transaction', () => {
               const tx = { transactionType: 'Payment', json: '{"TransactionType":"Payment","Amount":"100"}' };
               const summary = component.transactionSummary(tx as any);
               expect(summary).toBeTruthy();
          });

          it('should handle invalid JSON gracefully', () => {
               const tx = { transactionType: 'Payment', json: 'invalid' };
               expect(() => component.transactionSummary(tx as any)).not.toThrow();
          });
     });

     describe('prepareBatch', () => {
          it('should set batchPreview on success', async () => {
               component.transactions.set([
                    { id: 1, transactionType: 'Payment', label: 'Payment', json: '{"TransactionType":"Payment"}' },
                    { id: 2, transactionType: 'Payment', label: 'Payment', json: '{"TransactionType":"Payment"}' },
               ]);
               await component.prepareBatch();
               expect(component.batchPreview()).toBeTruthy();
          });

          it('should set batchError when preparation fails', async () => {
               component.transactions.set([{ id: 1, transactionType: 'Payment', label: 'Payment', json: 'invalid json' }]);
               await component.prepareBatch();
               expect(component.batchError()).toBeTruthy();
          });

          it('should not throw when called with valid transactions', async () => {
               component.transactions.set([
                    { id: 1, transactionType: 'Payment', label: 'Payment', json: '{"TransactionType":"Payment"}' },
                    { id: 2, transactionType: 'Payment', label: 'Payment', json: '{"TransactionType":"Payment"}' },
               ]);
               await expectAsync(component.prepareBatch()).toBeResolved();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle 8 transactions at the limit', () => {
               const txs = Array.from({ length: 8 }, (_, i) => ({
                    id: i + 1,
                    transactionType: 'Payment',
                    label: 'Payment',
                    json: '{}',
               }));
               component.transactions.set(txs);
               fixture.detectChanges();
               expect(component.transactions().length).toBe(8);
          });

          it('should handle empty transactions array', () => {
               component.transactions.set([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});

/* ==================== UTILITY SPEC (preserved) ==================== */

describe('createBatchTransaction', () => {
     const account = 'rUserBSM7T3b6nHX3Jjua62wgX9unH8s9b';
     const transactions = JSON.stringify([
          { TransactionType: 'Payment', Destination: 'rDEXfrontEnd23E44wKL3S6dj9FaXv', Amount: '1000' },
          { TransactionType: 'Payment', Destination: 'rDEXfrontEnd23E44wKL3S6dj9FaXv', Amount: '2000', Flags: 0x00020000 },
     ]);

     it('wraps transactions with the inner-batch flag and applies the selected mode', () => {
          const batch = createBatchTransaction(account, 'allOrNothing', transactions);

          expect(batch.TransactionType).toBe('Batch');
          expect(batch.Account).toBe(account);
          expect(batch.Flags).toBe(xrpl.BatchFlags.tfAllOrNothing);
          expect(batch.RawTransactions.length).toBe(2);
          expect(batch.RawTransactions[0].RawTransaction).toEqual(
               jasmine.objectContaining({
                    TransactionType: 'Payment',
                    Account: account,
                    Flags: 0x40000000,
               })
          );
          expect(batch.RawTransactions[1].RawTransaction['Flags']).toBe(0x40020000);
     });

     it('maps every execution mode to its XRPL Batch flag', () => {
          const modeFlags = [
               ['allOrNothing', xrpl.BatchFlags.tfAllOrNothing],
               ['onlyOne', xrpl.BatchFlags.tfOnlyOne],
               ['untilFailure', xrpl.BatchFlags.tfUntilFailure],
               ['independent', xrpl.BatchFlags.tfIndependent],
          ] as const;

          for (const [mode, flag] of modeFlags) {
               expect(createBatchTransaction(account, mode, transactions).Flags).toBe(flag);
          }
     });

     it('rejects batches outside the protocol transaction count', () => {
          expect(() => createBatchTransaction(account, 'allOrNothing', '[]')).toThrowError(/between 2 and 8/);
          expect(() => createBatchTransaction(account, 'allOrNothing', JSON.stringify(Array(9).fill({ TransactionType: 'Payment' })))).toThrowError(/between 2 and 8/);
     });

     it('allows Sequence and TicketSequence on inner transactions', () => {
          const input = JSON.stringify([
               { TransactionType: 'NFTokenMint', TicketSequence: 123, Sequence: 0 },
               { TransactionType: 'NFTokenCreateOffer', Sequence: 124, NFTokenID: 'A'.repeat(64), Amount: '1000000', Flags: 1 },
          ]);

          const batch = createBatchTransaction(account, 'allOrNothing', input);
          expect(batch.RawTransactions[0].RawTransaction.Sequence).toBe(0);
          expect((batch.RawTransactions[0].RawTransaction as any).TicketSequence).toBe(123);
          expect(batch.RawTransactions[1].RawTransaction.Sequence).toBe(124);
     });

     it('rejects nested batches and invalid inner flags', () => {
          const nestedBatch = JSON.stringify([{ TransactionType: 'Batch' }, { TransactionType: 'Payment' }]);
          const invalidFlags = JSON.stringify([{ TransactionType: 'Payment', Flags: -1 }, { TransactionType: 'Payment' }]);

          expect(() => createBatchTransaction(account, 'allOrNothing', nestedBatch)).toThrowError(/cannot contain another Batch/);
          expect(() => createBatchTransaction(account, 'allOrNothing', invalidFlags)).toThrowError(/32-bit integer/);
     });
});

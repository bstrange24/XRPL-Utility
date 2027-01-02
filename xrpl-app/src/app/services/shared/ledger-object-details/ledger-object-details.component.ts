import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

type LedgerKind = 'Vault' | 'LoanBroker' | 'Loan' | string;
type RecordValue = Record<string, unknown>;

@Component({
     selector: 'app-ledger-object-details',
     standalone: true,
     imports: [CommonModule],
     changeDetection: ChangeDetectionStrategy.OnPush,
     templateUrl: './ledger-object-details.component.html',
     styleUrls: ['./ledger-object-details.component.css'],
})
export class LedgerObjectDetailsComponent {
     private readonly kindState = signal<LedgerKind>('Ledger Object');
     private readonly idState = signal<string | null>(null);
     private readonly sourceState = signal<unknown>(null);
     readonly expanded = signal(false);

     @Input() set kind(value: LedgerKind) {
          this.kindState.set(value || 'Ledger Object');
     }
     @Input() set selectedId(value: string | null | undefined) {
          this.idState.set(value ? String(value) : null);
          this.expanded.set(false);
     }
     @Input() set source(value: unknown) {
          this.sourceState.set(value);
     }

     readonly kindName = this.kindState.asReadonly();
     readonly id = this.idState.asReadonly();
     private readonly idKeys = ['index', 'LedgerIndex', 'ledger_index', 'VaultID', 'VaultId', 'vaultId', 'LoanID', 'LoanId', 'loanId', 'LoanBrokerID', 'LoanBrokerId', 'brokerId', 'id'];

     readonly object = computed<RecordValue | null>(() => {
          const id = this.idState();
          if (!id) return null;
          const seen = new WeakSet<object>();
          const walk = (node: unknown, depth: number): RecordValue | null => {
               if (!node || typeof node !== 'object' || depth > 7 || seen.has(node)) return null;
               seen.add(node);
               if (Array.isArray(node)) {
                    for (const child of node.slice(0, 2000)) {
                         const match = walk(child, depth + 1);
                         if (match) return match;
                    }
                    return null;
               }
               const row = node as RecordValue;
               if (this.idKeys.some(key => row[key] != null && String(row[key]).toLowerCase() === id.toLowerCase())) return row;
               for (const [key, child] of Object.entries(row)) {
                    if (key === 'wallet' || key === 'seed' || key === 'secret' || key === 'privateKey') continue;
                    const match = walk(child, depth + 1);
                    if (match) return match;
               }
               return null;
          };
          return walk(this.sourceState(), 0);
     });

     readonly fields = computed(() => {
          const obj = this.object();
          if (!obj) return [];
          const preferred: Record<string, string[]> = {
               Vault: ['Asset', 'AssetsTotal', 'AssetsAvailable', 'SharesTotal', 'LossUnrealized', 'Owner', 'Account', 'VaultSequence', 'Flags'],
               LoanBroker: ['VaultID', 'Account', 'Owner', 'ManagementFeeRate', 'DebtTotal', 'DebtAvailable', 'CoverAvailable', 'CoverRateMinimum', 'CoverRateLiquidation', 'Flags'],
               Loan: ['LoanBrokerID', 'Borrower', 'PrincipalOutstanding', 'PrincipalRequested', 'InterestRate', 'PaymentRemaining', 'PaymentInterval', 'NextPaymentDueDate', 'LoanScale', 'Flags'],
          };
          const keys = Object.keys(obj).filter(k => !/seed|secret|private.?key|signature/i.test(k));
          const priority = preferred[this.kindState()] || [];
          return keys.sort((a, b) => (priority.indexOf(a) < 0 ? 999 : priority.indexOf(a)) - (priority.indexOf(b) < 0 ? 999 : priority.indexOf(b))).map(key => ({ key, label: key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' '), value: this.display(obj[key]) }));
     });

     readonly visibleFields = computed(() => (this.expanded() ? this.fields() : this.fields().slice(0, 8)));

     display(value: unknown): string {
          if (value === null || value === undefined) return 'Not set';
          if (typeof value === 'object') return JSON.stringify(value);
          return String(value);
     }

     toggle(): void {
          this.expanded.update(v => !v);
     }
}

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LedgerObjectDetailsComponent } from './ledger-object-details.component';

describe('LedgerObjectDetailsComponent', () => {
     let component: LedgerObjectDetailsComponent;
     let fixture: ComponentFixture<LedgerObjectDetailsComponent>;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [LedgerObjectDetailsComponent]
          }).compileComponents();

          fixture = TestBed.createComponent(LedgerObjectDetailsComponent);
          component = fixture.componentInstance;
     });

     it('shows an empty selection state', () => {
          fixture.componentRef.setInput('kind', 'Vault');
          fixture.detectChanges();

          const element = fixture.nativeElement as HTMLElement;
          expect(element.querySelector('.eyebrow')?.textContent).toContain('SELECTED VAULT');
          expect(element.querySelector('.empty')?.textContent).toContain('Select an existing Vault');
     });

     it('finds the selected vault record and limits visible fields', () => {
          fixture.componentRef.setInput('kind', 'Vault');
          fixture.componentRef.setInput('selectedId', 'vault-1');
          fixture.componentRef.setInput('source', {
               accountObjects: [
                    { index: 'vault-1', Asset: { currency: 'XRP' }, AssetsTotal: '10' }
               ]
          });
          fixture.detectChanges();

          expect(component.object()?.['index']).toBe('vault-1');
          expect(component.visibleFields().map(field => field.key)).toEqual(['Asset', 'AssetsTotal']);
          expect((fixture.nativeElement as HTMLElement).querySelector('code')?.textContent).toBe('vault-1');
     });

     it('toggles between expanded and collapsed field lists', () => {
          fixture.componentRef.setInput('kind', 'Loan');
          fixture.componentRef.setInput('selectedId', 'loan-1');
          fixture.componentRef.setInput('source', [{
               LoanID: 'loan-1',
               LoanBrokerID: 'broker-1',
               PrincipalOutstanding: '100',
               PrincipalRequested: '200',
               InterestRate: '50',
               PaymentRemaining: '3',
               PaymentInterval: '86400',
               NextPaymentDueDate: '2027-01-01',
               LoanScale: '2',
               ExtraProperty: 'shown when expanded'
          }]);
          fixture.detectChanges();

          expect(component.fields().length).toBeGreaterThan(8);
          expect(component.visibleFields().length).toBe(8);

          component.toggle();
          fixture.detectChanges();

          expect(component.expanded()).toBeTrue();
          expect(component.visibleFields().length).toBe(component.fields().length);
          expect((fixture.nativeElement as HTMLElement).querySelector('button')?.textContent).toContain('Show fewer properties');
     });
});

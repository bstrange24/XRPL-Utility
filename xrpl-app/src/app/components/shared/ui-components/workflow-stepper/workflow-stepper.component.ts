import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

type WorkflowPage = 'vault' | 'broker' | 'loan' | 'sponsorship';

interface WorkflowStep {
     page: WorkflowPage;
     tab?: string;
     title: string;
     route: string;
     queryParams?: Record<string, string>;
     actions: string;
     hint: string;
}

const STEPS: WorkflowStep[] = [
     {
          page: 'sponsorship',
          tab: 'manage',
          title: '1. Manage Sponsorship',
          route: '/account-sponsorship',
          queryParams: { tab: 'manage' },
          actions: 'Establish or update the prefunded sponsorship relationship and set fee, reserve, and signature requirements.',
          hint: 'This creates the Sponsorship ledger entry. Sponsorship is not fully functional until the required party completes the applicable transaction co-signature.',
     },
     {
          page: 'sponsorship',
          tab: 'cosign',
          title: '2. Co-sign Transaction',
          route: '/account-sponsorship',
          queryParams: { tab: 'cosign' },
          actions: 'Add the sponsor signature to a transaction already signed or prepared by the submitting account.',
          hint: 'Required when the Sponsorship relationship or selected sponsorship flow requires sponsor authorization. This step does not submit the transaction.',
     },
     {
          page: 'vault',
          title: '1. Vault',
          route: '/vault',
          actions: 'Create a Closed-ended vault, then Deposit assets before the Subscription Date.',
          hint: 'Loan brokers can only attach to Closed-ended vaults. Deposits are accepted only before the Subscription Date; the Redemption Date must be at least 180 seconds later.',
     },
     {
          page: 'broker',
          title: '2. Loan Broker',
          route: '/loan-broker',
          actions: 'Create a Loan Broker on your vault, set Debt Maximum, and Deposit first-loss cover.',
          hint: 'Debt Maximum (in drops for XRP) must be at least the largest loan principal. Cover Rate Minimum and Liquidation must both be zero or both non-zero.',
     },
     {
          page: 'loan',
          title: '3. Loan',
          route: '/loan',
          actions: 'Create a Loan (needs the borrower as counterparty), then Pay and Delete it when repaid.',
          hint: 'The borrower must co-sign Loan Create, so the counterparty seed is required. The vault needs enough available liquidity for the principal.',
     },
];

const TAB_HINTS: Record<string, string> = {
     manage: 'Manage the sponsor/sponsee relationship and set fee, reserve, and signature requirements.',
     transfer: 'Independent reserve operation: create, reassign, or end sponsorship at any time; not a step required to establish a Sponsorship relationship.',
     ledger: 'View the sponsorship ledger to review relationships and sponsored ledger objects.',
     delete: 'Remove the prefunded sponsorship relationship for the selected sponsor or sponsee.',
     cosign: 'Paste the submitting account-signed transaction, add the sponsor signature, then share the resulting blob.',
     createVault: 'Pick Closed-ended if you plan to attach a Loan Broker. Next: Deposit into the vault.',
     depositVault: 'Deposit before the Subscription Date. Next: go to the Loan Broker page.',
     modifyVault: 'Only Data and Assets Maximum can be changed.',
     clawbackVault: 'Only works for issued tokens where you are the issuer; XRP cannot be clawed back.',
     deleteVault: 'The vault must be empty (withdraw all assets) and have no Loan Broker.',
     createBroker: 'Select one of your Closed-ended vaults. Next: Cover Deposit, and raise Debt Maximum if needed.',
     modifyBroker: 'Only Data and Debt Maximum can be changed (Debt Maximum cannot be set to 0).',
     coverDeposit: 'Deposit first-loss capital. Loans need cover of at least the Cover Rate Minimum.',
     coverWithdraw: 'You can only withdraw up to the available cover and not below what active loans require.',
     coverClawback: 'Only for issued tokens; XRP cannot be clawed back.',
     deleteBroker: 'Withdraw remaining cover and close all loans first.',
     impairLoan: 'Marks a loan as impaired so losses are recognised early.',
     unimpairLoan: 'Reverts an impaired loan to normal.',
     defaultLoan: 'Defaults a loan after its grace period has passed.',
     modifyLoan: 'XRPL has no loan edit; use Impair, Unimpair or Default instead.',
     createLoan: 'Requires an existing Loan Broker and the borrower seed. Principal must not exceed Debt Maximum.',
     payLoan: 'Pay installments on an active loan.',
     deleteLoan: 'Only possible after the loan is fully repaid or defaulted.',
};

@Component({
     selector: 'app-workflow-stepper',
     imports: [RouterLink],
     changeDetection: ChangeDetectionStrategy.OnPush,
     template: `
          <div class="card-base-sm">
               <div class="flex items-center justify-between">
                    <h4 class="section-heading-xs !mb-0">{{ title() }}</h4>
                    <button type="button" class="text-xs font-medium text-gray-500 hover:text-gray-700" (click)="open.set(!open())">{{ open() ? 'Hide steps' : 'Show steps' }}</button>
               </div>
               @if (open()) {
                    <ol class="mt-3 grid gap-3" [class.md:grid-cols-2]="page() === 'sponsorship'" [class.md:grid-cols-3]="page() !== 'sponsorship'">
                         @for (step of visibleSteps(); track step.title) {
                              <li class="rounded-2xl border p-4" [class.border-blue-500]="isActive(step)" [class.bg-blue-50]="isActive(step)" [class.border-gray-200]="!isActive(step)" [class.bg-gray-50]="!isActive(step)" [attr.aria-current]="isActive(step) ? 'step' : null">
                                   <div class="flex items-center justify-between">
                                        <a [routerLink]="step.route" [queryParams]="step.queryParams" class="text-sm font-semibold text-gray-900 hover:underline">{{ step.title }}</a>
                                        @if (isActive(step)) {
                                             <span class="text-xs font-medium text-blue-600">You are here</span>
                                        } @else if (stepStatus(step) === 'ready') {
                                             <span class="text-xs font-medium text-green-600">Ready</span>
                                        }
                                   </div>
                                   <p class="mt-1 text-sm text-gray-700">{{ step.actions }}</p>
                                   <p class="mt-1 text-xs text-gray-500">{{ step.hint }}</p>
                              </li>
                         }
                    </ol>
                    <!-- @if (page() === 'sponsorship') {
                         <div class="mt-3 rounded-2xl border border-blue-200 bg-blue-50 p-3">
                              <p class="text-xs text-blue-800">
                                   <a routerLink="/account-sponsorship" [queryParams]="{ tab: 'transfer' }" class="font-semibold hover:underline">Transfer Reserve</a>
                                   is an independent reserve operation. Create, reassign, or end account/object reserve sponsorship at any time; it is not a required step in the Manage Sponsorship → Co-sign Transaction sequence.
                              </p>
                         </div>
                    } -->
               }
               @if (tabHint()) {
                    <p class="mt-3 text-xs text-gray-600"><span class="font-semibold text-gray-700">Tip:</span> {{ tabHint() }}</p>
               }
          </div>
     `,
})
export class WorkflowStepperComponent {
     readonly page = input.required<WorkflowPage>();
     readonly activeTab = input<string>('');
     readonly vaultReady = input<boolean>(false);
     readonly brokerReady = input<boolean>(false);
     readonly loanReady = input<boolean>(false);
     readonly steps = STEPS;
     readonly open = signal(true);
     readonly tabHint = computed(() => TAB_HINTS[this.activeTab()] ?? '');
     readonly visibleSteps = computed(() => {
          if (this.page() === 'sponsorship') return STEPS.filter(step => step.page === 'sponsorship');
          return STEPS.filter(step => step.page === 'vault' || step.page === 'broker' || step.page === 'loan');
     });
     readonly title = computed(() => {
          if (this.page() === 'sponsorship') return 'Sponsorship workflow: Manage Sponsorship → Co-sign Transaction';
          if (this.page() === 'vault') return 'Lending workflow: Vault → Loan Broker → Loan';
          if (this.page() === 'broker') return 'Lending workflow: Vault → Loan Broker → Loan';
          return 'Lending workflow: Vault → Loan Broker → Loan';
     });

     isActive(step: WorkflowStep): boolean {
          return step.page === this.page() && (!step.tab || step.tab === this.activeTab());
     }

     stepStatus(step: WorkflowStep): 'ready' | 'pending' {
          if (step.page === 'vault') return this.vaultReady() ? 'ready' : 'pending';
          if (step.page === 'broker') return this.brokerReady() ? 'ready' : 'pending';
          if (step.page === 'loan') return this.loanReady() ? 'ready' : 'pending';
          return 'pending';
     }
}

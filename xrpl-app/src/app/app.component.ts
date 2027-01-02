import { ChangeDetectionStrategy, Component, DestroyRef, HostListener, OnInit, ViewChild, inject, signal, effect, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { Router, NavigationStart, NavigationEnd, NavigationCancel, NavigationError, ActivatedRoute, RouterOutlet } from '@angular/router';
import { filter, map, mergeMap } from 'rxjs/operators';
import { ToastService } from './services/utils/toast/toast.service';
import { animate, style, transition, trigger } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { WalletPanelComponent } from './components/wallet-panel/wallet-panel.component';
import { NavbarComponent } from './components/shared/ui-components/navbar/navbar.component';
import { WalletDestinationBase } from './services/wallets/walletDestinationBase';
import { Wallet, WalletManagerService } from './services/wallets/manager/wallet-manager.service';
import { TransactionUiService } from './services/transaction-ui/transaction-ui.service';
import { TransactionDropdownService } from './services/transaction-dropdown/transaction-dropdown.service';
import { WalletDataService } from './services/wallets/refresh-wallet/refresh-wallets.service';
import { AcccountDataService } from './services/account-data/acccount-data.service';
import { StorageService } from './services/shared/local-storage/storage.service';
import { TxEnvironmentService } from './services/transaction-environment/tx-environment.service';
import { CopyUtilService } from './services/utils/copy-util/copy-util.service';
import { RightPanelService } from './services/utils/right-panel/right-panel.service';
import { LucideAngularModule } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { XrplStatusBarComponent } from './components/shared/xrpl-status-bar/xrpl-status-bar.component';
import { NetworkModalService } from './services/utils/network-modal/network-modal.service';
import { NavbarStore } from './services/shared/navbar/navbar-store.service';
import { AppConstants } from './core/app.constants';
import { CommandPaletteComponent } from './components/shared/command-palette/command-palette.component';

@Component({
     selector: 'app-root',
     standalone: true,
     imports: [RouterOutlet, CommonModule, WalletPanelComponent, NavbarComponent, NgIcon, LucideAngularModule, XrplStatusBarComponent, CommandPaletteComponent],
     animations: [trigger('toastAnimation', [transition(':enter', [style({ opacity: 0, transform: 'translateY(100%)' }), animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))]), transition(':leave', [animate('200ms ease-in', style({ opacity: 0, transform: 'translateY(50%)' }))])])],
     templateUrl: './app.component.html',
     styleUrls: ['./app.component.css'],
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent extends WalletDestinationBase implements OnInit {
     readonly transactionReviewOpen = signal(false);
     readonly transactionReviewConfirmed = signal(false);
     readonly transactionReviewAction = signal('');
     readonly transactionReviewAccount = signal('');
     readonly transactionReviewDestructive = signal(false);
     readonly transactionReviewFields = signal<Array<{ label: string; value: string }>>([]);
     readonly transactionReviewHiddenFieldCount = signal(0);
     readonly transactionReviewStage = signal<'review' | 'submit' | 'result'>('review');
     readonly transactionReviewResult = signal('');
     readonly transactionReviewSucceeded = signal<boolean | null>(null);
     readonly transactionReviewExecutionTime = signal('');
     readonly transactionReviewFieldCount = computed(() => this.transactionReviewFields().length + (this.transactionReviewExecutionTime() ? 1 : 0));
     readonly inspectorReviewFields = signal<Array<{ label: string; value: string }>>([]);
     readonly inspectorReviewHiddenFieldCount = signal(0);
     private pendingTransactionButton: HTMLButtonElement | null = null;
     private replayingTransactionButton: HTMLButtonElement | null = null;
     private transactionReviewTriggerButton: HTMLButtonElement | null = null;
     private transactionReviewResultTimer: number | null = null;
     private transactionSubmissionStartedAt = 0;
     private transactionReviewSawProgress = false;

     @ViewChild(WalletPanelComponent)
     private walletPanel?: WalletPanelComponent;

     readonly isNavigating = signal(false);
     readonly isMobileViewport = signal(typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches);
     readonly pageTitle = signal('XRPL Utility');
     readonly activeRouteUrl = signal(typeof window !== 'undefined' ? window.location.pathname + window.location.search : '');
     readonly desktopOverlayLeft = signal(300);
     readonly desktopOverlayTop = signal(102);
     readonly desktopWalletOverlayTop = signal(100);
     readonly accountMenuUngroupedCollapsed = signal(false);
     private readonly destroyRef = inject(DestroyRef);
     private readonly router = inject(Router);
     private readonly activatedRoute = inject(ActivatedRoute);
     private readonly titleService = inject(Title);
     public readonly rightPanelService = inject(RightPanelService);
     public readonly networkModalService = inject(NetworkModalService);
     public override readonly copyUtilService: CopyUtilService;
     private readonly navbarStore = inject(NavbarStore);

     sidebarCollapsed = false;
     walletDrawerOpen = signal(true);
     walletDrawerPinned = signal(false);
     floatingWalletLeft = signal(300);
     floatingWalletTop = signal(100);
     private walletDragOffset: { x: number; y: number } | null = null;
     inspectorOpen = signal(false);
     mobileWalletDrawerOpen = signal(false);
     mobileInspectorOpen = signal(false);
     accountMenuOpen = signal(false);
     walletSearch = signal('');
     walletGenerationCount = 1;
     inspectorTab = signal<'summary' | 'details' | 'review' | 'steps'>('summary');
     readonly refreshingAllWalletBalancesState = signal(false);
     readonly allWalletBalancesRefreshStatus = signal('');
     readonly commandPaletteOpen = signal(false);

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.copyUtilService = copyUtilService;
          const isMobileViewport = typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;
          if (isMobileViewport) {
               this.walletDrawerOpen.set(false);
               this.inspectorOpen.set(false);
               this.mobileWalletDrawerOpen.set(false);
               this.mobileInspectorOpen.set(false);
          }
          this.walletDrawerOpen.set(false);
          effect(() => {
               localStorage.setItem('walletDrawerOpen', this.walletDrawerOpen().toString());
          });
          effect(() => {
               if (typeof document === 'undefined') return;
               const hasMobileOverlay = this.isMobileViewport() && (this.accountMenuOpen() || (this.mobileWalletDrawerOpen() && !this.walletDrawerPinned()) || this.mobileInspectorOpen());
               document.documentElement.classList.toggle('mobile-overlay-open', hasMobileOverlay);
               document.body.classList.toggle('mobile-overlay-open', hasMobileOverlay);
               const hasScrollLock = this.accountMenuOpen() || this.commandPaletteOpen() || this.transactionReviewOpen() || (this.walletDrawerOpen() && !this.walletDrawerPinned()) || (this.mobileWalletDrawerOpen() && !this.walletDrawerPinned()) || this.inspectorOpen() || this.mobileInspectorOpen();
               document.documentElement.classList.toggle('scroll-locked', hasScrollLock);
               document.body.classList.toggle('scroll-locked', hasScrollLock);
          });
          effect(() => {
               if (!this.transactionReviewOpen()) return;
               if (this.transactionReviewStage() !== 'submit') return;
               const failure = transactionUiService.transactionReviewFailure();
               if (!failure) return;
               this.showTransactionReviewError(failure);
          });
          effect(() => {
               if (!this.transactionReviewOpen() || this.transactionReviewStage() !== 'submit') return;
               const step = transactionUiService.currentStep();
               const result = transactionUiService.result();
               const succeeded = transactionUiService.isSuccess();
               const failed = transactionUiService.isError();
               if (step !== 'idle') this.transactionReviewSawProgress = true;
               const completedAtTerminalStep = step === 'success' || step === 'failed';
               const completedWithoutProgressStep = step === 'idle' && Boolean(result) && (succeeded || failed);
               const ledgerResults = transactionUiService.txResultSignal();
               const completedAfterValidation = this.transactionReviewSawProgress && step === 'idle' && Array.isArray(ledgerResults) && ledgerResults.length > 0;
               const completed = completedAtTerminalStep || completedWithoutProgressStep || completedAfterValidation;
               if (!completed) return;

               if (this.transactionReviewResultTimer !== null) window.clearTimeout(this.transactionReviewResultTimer);
               const message = result || (step === 'success' || (completedAfterValidation && !failed) ? 'Transaction completed successfully.' : step === 'failed' || failed ? 'Transaction failed.' : transactionUiService.stepMessage());
               const delay = Math.max(0, 650 - (Date.now() - this.transactionSubmissionStartedAt));
               this.transactionReviewResultTimer = window.setTimeout(() => {
                    if (!this.transactionReviewOpen() || this.transactionReviewStage() !== 'submit') return;
                    this.transactionReviewResult.set(message);
                    this.transactionReviewSucceeded.set(step === 'success' || (completedAfterValidation && !failed) || (completedWithoutProgressStep && succeeded));
                    this.transactionReviewStage.set('result');
                    this.transactionReviewResultTimer = null;
                    this.captureTransactionReviewExecutionTime();
                    this.transactionReviewSawProgress = false;
               }, delay);
          });
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {}

     protected async refreshAccountObject(_env: any): Promise<void> {
          return;
     }

     protected clearInputFields(): void {
          return;
     }

     private captureTransactionReviewExecutionTime(attempt = 0): void {
          // const input = document.querySelector<HTMLInputElement>('app-execution-time-display input.bg-transparent');
          const input = document.querySelector<HTMLInputElement>('app-execution-time-display input');
          const value = input?.value.replace(/^Execution time:\s*/i, '').trim() ?? '';
          if (value && !/processing/i.test(value)) {
               this.transactionReviewExecutionTime.set(value);
               return;
          }
          if (attempt < 40 && this.transactionReviewOpen() && this.transactionReviewStage() === 'result') {
               window.setTimeout(() => this.captureTransactionReviewExecutionTime(attempt + 1), 250);
          }
     }

     private showTransactionReviewError(message: string): void {
          if (!this.transactionReviewOpen()) return;

          if (this.transactionReviewStage() !== 'submit') return;

          if (this.transactionReviewResultTimer !== null) {
               window.clearTimeout(this.transactionReviewResultTimer);
               this.transactionReviewResultTimer = null;
          }

          this.transactionReviewResult.set(message);
          this.transactionReviewSucceeded.set(false);
          this.transactionReviewStage.set('result');

          this.transactionReviewSawProgress = false;

          this.captureTransactionReviewExecutionTime();
     }

     cancelTransactionReview(): void {
          this.txUiService.transactionReviewActive.set(false);
          const pendingButton = this.pendingTransactionButton || this.transactionReviewTriggerButton;
          if (this.transactionReviewResultTimer !== null) window.clearTimeout(this.transactionReviewResultTimer);
          this.transactionReviewOpen.set(false);
          this.transactionReviewConfirmed.set(false);
          this.transactionReviewStage.set('review');
          this.transactionReviewResult.set('');
          this.transactionReviewSucceeded.set(null);
          this.transactionReviewExecutionTime.set('');
          this.transactionReviewSawProgress = false;
          this.pendingTransactionButton = null;
          this.transactionReviewTriggerButton = null;
          this.transactionReviewResultTimer = null;
          this.transactionReviewFields.set([]);
          this.transactionReviewHiddenFieldCount.set(0);
          if (pendingButton) setTimeout(() => pendingButton.focus(), 0);
     }

     confirmTransactionReview(): void {
          if (this.transactionReviewDestructive() && !this.transactionReviewConfirmed()) return;
          const button = this.pendingTransactionButton;
          if (!button) return;

          this.transactionReviewTriggerButton = button;
          this.replayingTransactionButton = button;
          this.pendingTransactionButton = null;
          this.transactionSubmissionStartedAt = Date.now();
          this.transactionReviewStage.set('submit');
          this.txUiService.transactionReviewActive.set(true);
          this.transactionReviewResult.set('');
          this.transactionReviewSucceeded.set(null);
          // this.transactionReviewExecutionTime.set('');
          // this.txUiService.clearMessages();
          // this.txUiService.resetCurrentStepToIdle();
          this.transactionReviewExecutionTime.set('');

          // Clear any failure from a previous transaction.
          this.txUiService.clearTransactionReviewFailure();
          this.txUiService.clearMessages();
          this.txUiService.resetCurrentStepToIdle();
          queueMicrotask(() => {
               try {
                    if (!button.isConnected || button.disabled) {
                         this.txUiService.reportTransactionReviewFailure('The transaction action is no longer available. Return to configuration, verify the form, and try again.');
                         return;
                    }
                    // The Vault drawer is a separate modal surface. Replay its confirmed
                    // action directly so another click interceptor cannot swallow it.
                    if (button.dataset['vaultConfirmedAction'] === 'true') {
                         button.dispatchEvent(new Event('vault-confirmed-submit', { bubbles: true }));
                    } else {
                         button.click();
                    }
               } catch (error) {
                    console.error('Confirmed transaction action failed:', error);
                    this.txUiService.reportTransactionReviewFailure(error instanceof Error ? error.message : 'Unable to invoke the transaction action.');
               } finally {
                    if (this.replayingTransactionButton === button) this.replayingTransactionButton = null;
               }
          });
     }

     openCommandPalette(): void {
          this.cancelTransactionReview();
          this.closeAccountMenu();
          this.commandPaletteOpen.set(true);
     }

     closeCommandPalette(): void {
          this.commandPaletteOpen.set(false);
     }

     async selectCommandRoute(path: string): Promise<void> {
          this.closeCommandPalette();
          await this.router.navigateByUrl(path);
     }

     @HostListener('document:keydown', ['$event'])
     onGlobalCommandShortcut(event: KeyboardEvent): void {
          if (event.key === 'Tab' && this.transactionReviewOpen()) {
               this.trapDialogFocus(event, '.transaction-review-dialog');
               return;
          }
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
               event.preventDefault();
               if (this.commandPaletteOpen()) {
                    this.closeCommandPalette();
               } else {
                    this.openCommandPalette();
               }
          }
     }

     private trapDialogFocus(event: KeyboardEvent, selector: string): void {
          const dialog = document.querySelector<HTMLElement>(selector);
          if (!dialog) return;
          const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(element => element.offsetParent !== null);
          if (!focusable.length) return;
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
               event.preventDefault();
               last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
               event.preventDefault();
               first.focus();
          }
     }

     private readonly captureTransactionAction = (event: MouseEvent): void => {
          if (!(event.target instanceof Element)) return;
          const button = event.target.closest<HTMLButtonElement>('button');
          if (!button || button === this.replayingTransactionButton) {
               if (button === this.replayingTransactionButton) this.replayingTransactionButton = null;
               return;
          }
          if (button.closest('.transaction-review-dialog')) return;

          const actionContainer = button.closest('.main-button-section, .workflow-actions, .metadata-actions, .minter-actions, .change-summary, .button-row');
          const primaryAction =
               button.matches('.btn-primary, .btn-green, .btn-red, .btn-blue, .btn-amber') ||
               (button.classList.contains('btn-purple') && /^Accept Credential$/i.test((button.textContent || '').replace(/\s+/g, ' ').trim()));
          const legacyAction = Boolean(button.closest('.button-row') && !/clear|reset|back|close/i.test(button.textContent || ''));
          if (!actionContainer || (!primaryAction && !legacyAction)) return;
          if (button.disabled || button.getAttribute('aria-disabled') === 'true') return;
          if (this.transactionReviewOpen()) return;

          const action = (button.textContent || 'Submit transaction').replace(/\s+/g, ' ').trim();
          if (/^clear\b|run create liquidity|verify credentials?|signed transaction|run fund wallets|generate wallet|refresh all wallets|generate from family seed|generate from mnemonic|generate from secret numbers|remove custom wallet|derive wallet from secret numbers|derive wallet from mnemonic|derive wallet from family seed|^generate condition$|^generate claim signature$/i.test(action)) return;

          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();

          const summary = this.collectTransactionReviewFields(action);
          this.pendingTransactionButton = button;
          this.transactionReviewAction.set(action);
          this.transactionReviewAccount.set(this.currentWallet()?.name || this.accountMenuSelectedName() || 'Selected account');
          this.transactionReviewDestructive.set(button.classList.contains('btn-red') || /delete|remove|burn|cancel|default|impair|clawback|revoke|unauthorize/i.test(action));
          this.transactionReviewFields.set(summary.fields);
          this.transactionReviewHiddenFieldCount.set(summary.hiddenFieldCount);
          this.transactionReviewConfirmed.set(false);
          this.transactionReviewStage.set('review');
          this.transactionReviewResult.set('');
          this.transactionReviewSucceeded.set(null);
          this.transactionReviewExecutionTime.set('');
          this.transactionReviewSawProgress = false;
          this.transactionReviewOpen.set(true);
          this.txUiService.transactionReviewActive.set(true);
          setTimeout(() => document.querySelector<HTMLButtonElement>('.transaction-review-close')?.focus(), 0);
     };

     private collectTransactionReviewFields(action = ''): { fields: Array<{ label: string; value: string }>; hiddenFieldCount: number } {
          const form = document.querySelector<HTMLElement>('.workspace-main form');
          if (!form) return { fields: [], hiddenFieldCount: 0 };

          const sensitivePattern = /seed|secret|mnemonic|private key|password|passphrase|transaction json|raw json/i;
          const fields: Array<{ label: string; value: string }> = [];
          let hiddenFieldCount = 0;

          const permissionedDomainAction = form.querySelector<HTMLElement>('[aria-label="Permissioned Domain action"] [aria-checked="true"]')?.textContent?.replace(/\s+/g, ' ').trim();
          if (permissionedDomainAction) {
               fields.push({ label: 'Domain Action', value: permissionedDomainAction });
          }

          if (action === 'Accept Credential') {
               const selectedCredential = form.querySelector<HTMLElement>('section[aria-label="Selected credential"]');
               const credentialType = selectedCredential?.querySelector<HTMLElement>('.selected-option-title')?.textContent?.replace(/\s+/g, ' ').trim();
               const credentialId = selectedCredential?.querySelector<HTMLElement>('.selected-option-id')?.textContent?.replace(/\s+/g, ' ').trim()
                    || Array.from(selectedCredential?.querySelectorAll<HTMLElement>('.selected-option-detail') || [])
                         .find(detail => detail.querySelector<HTMLElement>('.selected-option-detail-label')?.textContent?.replace(/\s+/g, ' ').trim() === 'Credential ID')
                         ?.querySelector<HTMLElement>('.selected-option-detail-value')
                         ?.textContent?.replace(/\s+/g, ' ').trim();

               if (credentialType) fields.push({ label: 'Credential Type', value: credentialType });
               if (credentialId) fields.push({ label: 'Credential ID', value: credentialId });
          }

          if (action === 'Remove Delegate') {
               const selectedDelegate = form.querySelector<HTMLInputElement>('input[name="delegate-to-clear"]:checked')?.value.trim();
               if (selectedDelegate) fields.push({ label: 'Delegate', value: selectedDelegate });

               const selectedPermissions = Array.from(form.querySelectorAll<HTMLInputElement>('label.permission-chip input[type="checkbox"]:checked'))
                    .map(control => control.closest<HTMLElement>('label.permission-chip')?.textContent?.replace(/\s+/g, ' ').trim())
                    .filter((permission): permission is string => !!permission);

               fields.push({
                    label: 'Permissions',
                    value: selectedPermissions.length > 0
                         ? selectedPermissions.join('\n')
                         : 'Entire delegation (all permissions)',
               });
          }

          if (action === 'Delete Permissioned Domain') {
               const selectedDomain = form.querySelector<HTMLElement>('section[aria-label="Selected option"]');
               const detailFields = Array.from(selectedDomain?.querySelectorAll<HTMLElement>('.selected-option-detail') || []);
               const getDetailValue = (label: string): string => {
                    const detail = detailFields.find(item =>
                         item.querySelector<HTMLElement>('.selected-option-detail-label')?.textContent?.replace(/\s+/g, ' ').trim() === label
                    );
                    return detail?.querySelector<HTMLElement>('.selected-option-detail-value')?.textContent?.trim() || '';
               };

               const domainId = getDetailValue('Permission Domain ID');
               const credentialTypes = getDetailValue('Credential Type');
               const issuers = getDetailValue('Issuer');

               if (domainId) fields.push({ label: 'Permission Domain ID', value: domainId });
               if (credentialTypes) fields.push({ label: 'Credential Type', value: credentialTypes });
               if (issuers) fields.push({ label: 'Issuer', value: issuers });
          }

          const cashAmountLabel = (() => {
               if (action !== 'Cash Check') return null;
               const selectedCheck = form.querySelector<HTMLElement>('section[aria-label="Selected option"][data-asset-type]');
               const assetType = selectedCheck?.getAttribute('data-asset-type');
               if (assetType === 'XRP') return 'XRP Amount';
               if (assetType === 'MPT') return 'MPT Amount';
               if (assetType === 'IOU') return 'IOU Amount';

               const checkAmount = Array.from(form.querySelectorAll<HTMLElement>('.selected-option-detail'))
                    .find(detail => detail.querySelector<HTMLElement>('.selected-option-detail-label')?.textContent?.trim() === 'Check Amount')
                    ?.querySelector<HTMLElement>('.selected-option-detail-value')
                    ?.textContent?.trim() || '';
               if (/XRP/i.test(checkAmount)) return 'XRP Amount';
               if (checkAmount) return 'IOU Amount';
               return null;
          })();

          const escrowAmountLabel = (() => {
               if (action !== 'Finish Escrow' && action !== 'Cancel Escrow') return null;
               const selectedEscrow = form.querySelector<HTMLElement>('section[aria-label="Selected option"][data-asset-type]');
               const assetType = selectedEscrow?.getAttribute('data-asset-type');
               if (assetType === 'XRP') return 'XRP Amount';
               if (assetType === 'MPT') return 'MPT Amount';
               if (assetType === 'IOU') return 'IOU Amount';

               const escrowAmount = Array.from(form.querySelectorAll<HTMLElement>('.selected-option-detail'))
                    .find(detail => detail.querySelector<HTMLElement>('.selected-option-detail-label')?.textContent?.trim() === 'Escrow Amount')
                    ?.querySelector<HTMLElement>('.selected-option-detail-value')
                    ?.textContent?.trim() || '';
               if (/\bMPT\b/i.test(escrowAmount)) return 'MPT Amount';
               if (/XRP/i.test(escrowAmount)) return 'XRP Amount';
               if (escrowAmount) return 'IOU Amount';
               return null;
          })();

          if ((action === 'Finish Escrow' || action === 'Cancel Escrow') && escrowAmountLabel) {
               const selectedEscrow = form.querySelector<HTMLElement>('section[aria-label="Selected option"]');
               const escrowAmount = Array.from(selectedEscrow?.querySelectorAll<HTMLElement>('.selected-option-detail') || [])
                    .find(detail => detail.querySelector<HTMLElement>('.selected-option-detail-label')?.textContent?.trim() === 'Escrow Amount')
                    ?.querySelector<HTMLElement>('.selected-option-detail-value')
                    ?.textContent?.trim();
               if (escrowAmount) fields.push({ label: escrowAmountLabel, value: escrowAmount });
          }

          form.querySelectorAll<HTMLElement>('.credential-entry').forEach((entry, index) => {
               const issuer = entry.querySelector<HTMLInputElement>('input[formcontrolname="issuer"]')?.value.trim();
               const credentialType = entry.querySelector<HTMLInputElement>('input[formcontrolname="credentialType"]')?.value.trim();
               if (!issuer || !credentialType) return;

               if (!entry.checkVisibility()) {
                    hiddenFieldCount += 1;
                    return;
               }

               fields.push({
                    label: `Credential ${index + 1}`,
                    value: `Issuer: ${issuer} · Type: ${credentialType}`,
               });
          });

          form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea').forEach(control => {
               if (control.disabled || control.type === 'hidden') return;
               if (control.closest('.main-button-section, .workflow-actions, .metadata-actions')) return;
               if (control.closest('.credential-entry')) return;
               if (action === 'Remove Delegate' && (control.name === 'delegate-to-clear' || control.closest('label.permission-chip'))) return;

               const fieldContainer = control.closest<HTMLElement>('.space-y-2, .field-stack, .form-group, .side-by-side-fields > div, .three-column-fields > div');
               const localLabel = fieldContainer?.querySelector<HTMLLabelElement>('label')?.textContent?.replace(/\s+/g, ' ').trim();
               const rawLabel = control.labels?.[0]?.textContent?.replace(/\s+/g, ' ').trim() || localLabel || control.getAttribute('aria-label')?.trim() || control.getAttribute('placeholder')?.trim() || control.name || control.id;
               const permissionName = action === 'Grant Permissions'
                    ? control.closest<HTMLElement>('.permission-card')?.querySelector<HTMLElement>('.permission-name')?.textContent?.replace(/\s+/g, ' ').trim()
                    : undefined;
               const mptFlagName = action === 'Create MPT'
                    ? control.closest<HTMLElement>('label.flag-selector-card')?.querySelector<HTMLElement>('.text-sm.font-medium.text-gray-900')?.textContent?.replace(/\s+/g, ' ').trim()
                    : undefined;
               const label = cashAmountLabel && /^e\.g\./i.test(rawLabel || '')
                    ? cashAmountLabel
                    : escrowAmountLabel && /^Amount$/i.test(rawLabel || '')
                         ? escrowAmountLabel
                    : mptFlagName || permissionName || ((action === 'Set Deposit Authorization' || action === 'Remove Deposit Authorization') && rawLabel === 'r...' ? 'Deposit Auth Address' : rawLabel);
               if (!label || sensitivePattern.test(label)) return;
               if (action === 'Accept Credential' && /^Select Credential\b/i.test(label)) return;
               if (action === 'Delete Permissioned Domain' && /^Select Permissioned Domain to Delete\b/i.test(label)) return;

               let value: string;
               if (control instanceof HTMLInputElement && (control.type === 'checkbox' || control.type === 'radio')) {
                    if (!control.checked) return;
                    value = 'Enabled';
               } else if (control instanceof HTMLSelectElement) {
                    value = control.selectedOptions[0]?.textContent?.replace(/\s+/g, ' ').trim() || control.value;
               } else {
                    value = control.value.trim();
               }
               if (!value) return;
               if (control.closest('.credential-adder') && fields.some(field => field.label.startsWith('Credential ') && field.value.includes(value))) return;

               if (!control.checkVisibility()) {
                    hiddenFieldCount += 1;
                    return;
               }

               if (!fields.some(field => field.label === label && field.value === value)) {
                    fields.push({ label, value: value.length > 120 ? `${value.slice(0, 117)}...` : value });
               }
          });

          return { fields: fields.slice(0, 8), hiddenFieldCount: hiddenFieldCount + Math.max(0, fields.length - 8) };
     }

     selectWallet(wallet: Wallet): void {
          if (wallet?.address !== this.currentWallet()?.address) {
               const index = this.walletManager.wallets().findIndex(w => w.address === wallet.address);
               if (index !== -1) {
                    this.walletManager.setSelectedIndex(index);
               }
          }
          if (!this.walletDrawerPinned()) {
               if (this.isMobileViewport()) {
                    this.mobileWalletDrawerOpen.set(false);
               } else {
                    this.walletDrawerOpen.set(false);
               }
          }
     }

     onWalletGenerated(wallet: Wallet): void {
          const index = this.walletManager.wallets().findIndex(w => w.address === (wallet.address || wallet.classicAddress));
          if (index >= 0) {
               this.walletManager.setSelectedIndex(index);
          }
          this.currentWallet.set(wallet);
          if (this.isMobileViewport()) {
               this.mobileWalletDrawerOpen.set(true);
          } else {
               this.walletDrawerOpen.set(true);
          }
     }

     readonly filteredAccountMenuWallets = computed(() => {
          const query = this.walletSearch().trim().toLowerCase();
          const groups = this.walletManager.groups();
          return this.walletManager
               .wallets()
               .map((wallet, index) => ({
                    wallet,
                    index,
                    groupName: groups.find(group => group.id === wallet.groupId)?.name || 'Ungrouped',
               }))
               .filter(({ wallet, groupName }) => {
                    if (!query) return true;
                    const name = (wallet.name || '').toLowerCase();
                    const address = (wallet.address || wallet.classicAddress || '').toLowerCase();
                    const seed = (wallet.seed || '').toLowerCase();
                    return name.includes(query) || address.includes(query) || seed.includes(query) || groupName.toLowerCase().includes(query);
               });
     });

     readonly groupedAccountMenuWallets = computed(() => {
          const items = this.filteredAccountMenuWallets();
          const groups = this.walletManager.groups();
          const selectedIndex = this.accountMenuSelectedIndex();
          const selectedWallet = this.walletManager.wallets()[selectedIndex];
          const sortedGroups = [...groups].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true }));
          const sortWalletItems = (sectionItems: typeof items) =>
               [...sectionItems].sort((a, b) => {
                    const aName = a.wallet.name?.trim() || `Wallet ${a.index + 1}`;
                    const bName = b.wallet.name?.trim() || `Wallet ${b.index + 1}`;
                    return aName.localeCompare(bName, undefined, { sensitivity: 'base', numeric: true });
               });
          const sections = sortedGroups
               .map(group => ({
                    groupId: group.id,
                    groupName: group.name,
                    collapsed: group.collapsed,
                    items: sortWalletItems(items.filter(item => item.wallet.groupId === group.id)),
                    hasSelectedWallet: selectedWallet?.groupId === group.id,
               }))
               .filter(section => section.items.length > 0);
          const ungroupedItems = items.filter(item => {
               const groupId = item.wallet.groupId;
               return !groupId || !groups.some(group => group.id === groupId);
          });
          if (ungroupedItems.length > 0) {
               sections.push({
                    groupId: 'ungrouped',
                    groupName: 'Ungrouped',
                    collapsed: this.accountMenuUngroupedCollapsed(),
                    items: sortWalletItems(ungroupedItems),
                    hasSelectedWallet: !!selectedWallet && (!selectedWallet.groupId || !groups.some(group => group.id === selectedWallet.groupId)),
               });
          }
          return sections;
     });

     readonly accountMenuSelectedName = computed(() => {
          const wallet = this.walletManager.currentWallet();
          return wallet?.name || (wallet?.address ? `Wallet ${this.walletManager.selectedIndex() + 1}` : 'Accounts');
     });

     readonly accountMenuSelectedBalance = computed(() => {
          const wallet = this.walletManager.currentWallet();
          const balance = Number(wallet?.balance ?? 0);
          return Number.isFinite(balance) ? balance.toFixed(2) : '0.00';
     });

     readonly accountMenuSelectedAddress = computed(() => {
          const wallet = this.walletManager.currentWallet();
          return wallet?.address || wallet?.classicAddress || '';
     });

     readonly accountMenuSelectedIndex = computed(() => this.walletManager.selectedIndex());

     readonly executionStepsForRoute = computed(() => {
          const url = this.activeRouteUrl();
          const [pathPart, queryPart = ''] = url.split('?');
          const route = pathPart.replace(/^\//, '').split('/')[0];
          const query = new URLSearchParams(queryPart);
          const defaultTabs: Record<string, string> = {
               'account-configurator': 'modifyAccountFlags',
               'account-sponsorship': 'manage',
               'create-credentials': 'createCredential',
               'create-did': 'setDid',
               'permissioned-domain': 'setPermissionedDomain',
               'account-delegate': 'delegateCreate',
               checks: 'createCheck',
               tickets: 'createTicket',
               'create-offer': 'createOffer',
               'create-nft': 'createNft',
               'nft-offers': 'buyNft',
               'create-amm': 'createAMM',
               trustlines: 'setTrustline',
               mpt: 'createMpt',
               vault: 'createVault',
               loan: 'createLoan',
               'loan-broker': 'createBroker',
               'payment-channel': 'createPaymentChannel',
               'time-escrow': 'createEscrow',
               'conditional-escrow': 'createEscrow',
               'wallet-configurator': 'generate',
               firewall: 'create',
               'sign-transactions': 'sendXrp',
          };
          const tabKey = query.get('tab') || defaultTabs[route] || '';
          const tabLabel = tabKey ? this.formatExecutionTabLabel(tabKey) : this.pageTitle();
          const pageLabel = this.getExecutionPageLabel(route);
          return this.buildExecutionSteps(route, tabKey, tabLabel, pageLabel);
     });

     readonly contextBanner = computed(() => {
          if (!this.hasWallets()) {
               return { kind: 'no-wallets', message: 'No wallets yet. Generate your first wallet to begin.', action: 'Generate Wallet' };
          }

          // const network = this.xrplService.getNetworkName();
          // if (network === 'Mainnet') {
          //      return { kind: 'mainnet', message: 'Mainnet selected. All transactions use real XRP.', action: 'Use Devnet' };
          // }

          if (this.xrplService.isLedgerSyncing() || this.xrplService.ledgerSyncStatus$() !== 'synced') {
               return { kind: 'syncing', message: 'This node is syncing. Some transaction operations may be unavailable.', action: 'View Status' };
          }

          // if (network === 'Devnet') {
          //      return { kind: 'devnet', message: 'You are using Devnet. Transactions have no real-world value.', action: 'Change Network' };
          // }

          return null;
     });

     toggleAccountMenu(): void {
          const willOpen = !this.accountMenuOpen();
          if (willOpen) {
               this.allWalletBalancesRefreshStatus.set('');
               this.mobileInspectorOpen.set(false);
               this.inspectorOpen.set(false);
               if (!this.walletDrawerPinned()) this.mobileWalletDrawerOpen.set(false);
          }
          this.accountMenuOpen.set(willOpen);
          if (willOpen) this.updateDesktopOverlayPosition();
          if (!willOpen) {
               this.walletSearch.set('');
               this.allWalletBalancesRefreshStatus.set('');
          }
     }

     closeAccountMenu(): void {
          this.accountMenuOpen.set(false);
          this.walletSearch.set('');
          this.allWalletBalancesRefreshStatus.set('');
     }

     updateDesktopOverlayPosition(): void {
          if (this.isMobileViewport() || typeof document === 'undefined') return;
          requestAnimationFrame(() => {
               const toggle = document.querySelector<HTMLElement>('.desktop-accounts-toggle');
               if (!toggle) return;
               const rect = toggle.getBoundingClientRect();
               const viewportPadding = 16;
               const overlayWidth = Math.min(420, window.innerWidth - viewportPadding * 2);
               const preferredLeft = rect.left;
               const maxLeft = window.innerWidth - overlayWidth - viewportPadding;
               this.desktopOverlayLeft.set(Math.round(Math.max(viewportPadding, Math.min(preferredLeft, maxLeft))));
               this.desktopOverlayTop.set(Math.round(rect.bottom + 4));
               this.desktopWalletOverlayTop.set(Math.round(rect.bottom + 2));
          });
     }

     onSidebarCollapsedChange(collapsed: boolean): void {
          this.sidebarCollapsed = collapsed;
          window.setTimeout(() => this.updateDesktopOverlayPosition(), 200);
     }

     toggleAccountMenuGroup(groupId: string, collapsed: boolean): void {
          if (groupId === 'ungrouped') {
               this.accountMenuUngroupedCollapsed.set(!collapsed);
               return;
          }
          this.walletManager.setGroupCollapsed(groupId, !collapsed);
     }

     setWalletSearch(event: Event): void {
          this.walletSearch.set((event.target as HTMLInputElement).value);
     }

     generateFirstWallet(): void {
          this.closeAccountMenu();
          if (this.isMobileViewport()) {
               this.mobileWalletDrawerOpen.set(true);
          } else {
               this.walletDrawerOpen.set(true);
          }

          setTimeout(() => {
               void this.walletPanel?.generateNewAccount();
          }, 0);
     }

     handleGlobalGenerateWalletClick(event: MouseEvent): void {
          const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-open-wallet-generator]') : null;
          if (!target) return;

          event.preventDefault();
          event.stopPropagation();
          this.generateFirstWallet();
     }

     setWalletGenerationCount(event: Event): void {
          const value = Number((event.target as HTMLInputElement).value);
          this.walletGenerationCount = Number.isFinite(value) ? Math.min(5, Math.max(1, Math.trunc(value))) : 1;
     }

     generateMultipleWalletsFromSelector(): void {
          const count = this.walletGenerationCount;
          this.closeAccountMenu();
          if (this.isMobileViewport()) {
               this.mobileWalletDrawerOpen.set(true);
          } else {
               this.walletDrawerOpen.set(true);
          }

          setTimeout(() => {
               if (!this.walletPanel) return;
               this.walletPanel.walletGenerationCount = count;
               void this.walletPanel.generateNewAccounts().finally(() => {
                    this.walletGenerationCount = 1;
               });
          }, 0);
     }

     selectMenuWallet(index: number): void {
          const wallet = this.walletManager.wallets()[index];
          if (!wallet) return;
          this.selectWallet(wallet);
          this.closeAccountMenu();
     }

     async refreshAccountMenuWallet(wallet: Wallet): Promise<void> {
          const address = wallet.address || wallet.classicAddress;
          if (!address) return;
          try {
               const client = await this.xrplService.getClient();
               await this.walletDataService.refreshWallets(client, [address]);
          } catch (error) {
               console.error('Refresh account menu wallet failed', error);
          }
     }

     openWalletManagement(): void {
          this.closeAccountMenu();
          if (this.isMobileViewport()) {
               this.mobileInspectorOpen.set(false);
               this.mobileWalletDrawerOpen.set(true);
          } else {
               this.walletDrawerOpen.set(true);
               this.updateDesktopOverlayPosition();
          }
     }

     returnToAccountSelector(): void {
          this.closeWalletDrawer();
          this.mobileInspectorOpen.set(false);
          this.inspectorOpen.set(false);
          this.accountMenuOpen.set(true);
          this.updateDesktopOverlayPosition();
     }

     toggleWalletDrawer(): void {
          if (this.isMobileViewport()) {
               const willOpen = !this.mobileWalletDrawerOpen();
               if (willOpen) {
                    this.mobileInspectorOpen.set(false);
                    this.closeAccountMenu();
               }
               this.mobileWalletDrawerOpen.set(willOpen);
               return;
          }
          this.walletDrawerOpen.update(open => !open);
          if (this.walletDrawerOpen()) this.updateDesktopOverlayPosition();
     }

     toggleWalletDrawerPin(): void {
          if (this.isMobileViewport()) return;
          const willPin = !this.walletDrawerPinned();
          if (willPin) {
               const drawer = document.querySelector<HTMLElement>('aside.wallet-drawer');
               const rect = drawer?.getBoundingClientRect();
               if (rect) {
                    this.floatingWalletLeft.set(Math.round(rect.left));
                    this.floatingWalletTop.set(Math.round(rect.top));
               }
          }
          this.walletDrawerPinned.set(willPin);
     }

     startWalletDrawerDrag(event: PointerEvent): void {
          if (!this.walletDrawerPinned()) return;
          const drawer = document.querySelector<HTMLElement>('aside.wallet-drawer');
          const rect = drawer?.getBoundingClientRect();
          if (!rect) return;
          this.walletDragOffset = { x: event.clientX - rect.left, y: event.clientY - rect.top };
          event.preventDefault();
     }

     @HostListener('document:pointermove', ['$event'])
     moveWalletDrawer(event: PointerEvent): void {
          if (!this.walletDragOffset || !this.walletDrawerPinned()) return;
          const drawer = document.querySelector<HTMLElement>('aside.wallet-drawer');
          const width = drawer?.getBoundingClientRect().width ?? 420;
          const height = drawer?.getBoundingClientRect().height ?? 660;
          const left = Math.max(8, Math.min(window.innerWidth - width - 8, event.clientX - this.walletDragOffset.x));
          const top = Math.max(8, Math.min(window.innerHeight - height - 8, event.clientY - this.walletDragOffset.y));
          this.floatingWalletLeft.set(Math.round(left));
          this.floatingWalletTop.set(Math.round(top));
     }

     @HostListener('document:pointerup')
     endWalletDrawerDrag(): void {
          this.walletDragOffset = null;
     }

     closeWalletDrawerFromBackdrop(): void {
          if (this.walletDrawerPinned()) return;
          this.toggleWalletDrawer();
     }

     closeWalletDrawer(): void {
          this.walletDrawerPinned.set(false);
          this.walletDragOffset = null;
          if (this.isMobileViewport()) {
               this.mobileWalletDrawerOpen.set(false);
          } else {
               this.walletDrawerOpen.set(false);
          }
     }

     toggleInspector(): void {
          if (this.isMobileViewport()) {
               const willOpen = !this.mobileInspectorOpen();
               if (willOpen) {
                    this.refreshInspectorReview();
                    if (!this.walletDrawerPinned()) this.mobileWalletDrawerOpen.set(false);
                    this.closeAccountMenu();
               }
               this.mobileInspectorOpen.set(willOpen);
               return;
          }
          const willOpen = !this.inspectorOpen();
          if (willOpen) this.refreshInspectorReview();
          this.inspectorOpen.set(willOpen);
     }

     setInspectorTab(tab: 'summary' | 'details' | 'review' | 'steps'): void {
          this.inspectorTab.set(tab);
          if (tab === 'review') this.refreshInspectorReview();
     }

     @HostListener('document:input')
     @HostListener('document:change')
     refreshOpenInspectorReview(): void {
          if (this.inspectorTab() === 'review') this.refreshInspectorReview();
     }

     private refreshInspectorReview(): void {
          const review = this.collectTransactionReviewFields();
          this.inspectorReviewFields.set(review.fields);
          this.inspectorReviewHiddenFieldCount.set(review.hiddenFieldCount);
     }

     private buildExecutionSteps(route: string, tabKey: string, tabLabel: string, pageLabel: string): Array<{ title: string; body: string }> {
          const key = `${route}:${tabKey}`;
          const configs: Record<string, { configure: string; review: string; submit: string; notes: string }> = {
               'create-credentials:createCredential': {
                    configure: 'Select the subject account and enter a credential type. Optionally choose an expiration and include a URI or memo when required.',
                    review: 'Confirm the issuer is the selected wallet, the subject is the intended account, and the credential type is correctly spelled.',
                    submit: 'Enable Simulate to test the transaction, then select Create Credential to issue it.',
                    notes: 'Credential objects reserve ledger owner reserve. The subject must accept the credential before it is considered accepted.',
               },
               'create-credentials:acceptCredential': {
                    configure: 'Select the credential issued to the selected account. Confirm the issuer and credential type before accepting.',
                    review: 'Confirm the credential ID and issuer belong to the expected trusted party.',
                    submit: 'Enable Simulate, review the preview, and select Accept Credential.',
                    notes: 'Only the credential subject can accept it. A credential can be deleted by the issuer or, depending on state, by the subject.',
               },
               'create-credentials:verifyCredential': {
                    configure: 'Select or enter the issuer and subject addresses plus the credential type to verify.',
                    review: 'Confirm that the selected credential matches the issuer, subject, and type exactly.',
                    submit: 'Review the lookup result; this tab verifies ledger state and may not submit a transaction.',
                    notes: 'Credential verification depends on the connected ledger and network. Expired credentials are not valid.',
               },
               'create-credentials:deleteCredential': {
                    configure: 'Select the credential to delete. Confirm whether the selected wallet is the issuer or subject.',
                    review: 'Verify the credential ID, issuer, subject, and credential type before deletion.',
                    submit: 'Enable Simulate, then select Delete Credential to remove the object.',
                    notes: 'Deleting frees the credential ledger reserve where applicable. Deleted credentials cannot be restored.',
               },
               'account-configurator:modifyAccountFlags': {
                    configure: 'Select the account flags to enable or disable. Use the flag controls rather than editing raw account fields.',
                    review: 'Confirm the selected account and each flag change in the preview.',
                    submit: 'Enable Simulate, then submit Modify Account Flags.',
                    notes: 'Flag changes can affect deposits, rippling, require-authorization, trust, and other account capabilities. Review the impact before submission.',
               },
               'account-configurator:modifyMetaData': {
                    configure: 'Enter the AccountSet domain or email-hash/other supported metadata field available on this tab.',
                    review: 'Confirm the selected account and metadata value exactly as it should be recorded.',
                    submit: 'Enable Simulate, then submit the metadata update.',
                    notes: 'Changing account metadata does not move funds or alter trust lines.',
               },
               'account-configurator:modifyDepositAuth': {
                    configure: 'Add or remove preauthorized deposit accounts using the Deposit Authorization controls.',
                    review: 'Confirm each authorized account address and whether the entry is being added or removed.',
                    submit: 'Enable Simulate, then submit the Deposit Authorization update.',
                    notes: 'Deposit authorization is account-level policy; it does not preauthorize a specific payment amount.',
               },
               'account-configurator:modifyMultiSigners': {
                    configure: 'Configure signer entries and set the signer quorum. You may add or remove signers based on their account addresses.',
                    review: 'Confirm signer addresses, signer weights, quorum, and the reserved signer-list size.',
                    submit: 'Enable Simulate, then submit the multi-sign configuration.',
                    notes: 'Changing the signer list can lock the account out of regular-key or normal signing workflows. Back up the prior configuration.',
               },
               'account-configurator:modifyRegularKey': {
                    configure: 'Enter the regular key account address or choose to remove the existing regular key.',
                    review: 'Confirm that the regular key address is controlled by the intended wallet and that the master key policy is understood.',
                    submit: 'Enable Simulate, then submit the regular-key update.',
                    notes: 'A regular key can sign transactions for the account. Removing or replacing it affects future signing options.',
               },
               'create-did:setDid': {
                    configure: 'Enter the DID URI or supported DID fields for the selected account.',
                    review: 'Confirm the selected account and the exact DID value in the transaction preview.',
                    submit: 'Enable Simulate, then submit Set DID.',
                    notes: 'The DID is associated with the selected account and may reserve a ledger object.',
               },
               'create-did:deleteDid': {
                    configure: 'Select the Delete DID action for the selected account.',
                    review: 'Confirm the selected account owns the DID object being removed.',
                    submit: 'Enable Simulate, then submit Delete DID.',
                    notes: 'Deletion removes the DID ledger object. It does not delete the account or wallet.',
               },
               'account-delegate:delegateCreate': {
                    configure: 'Choose the account that will receive delegation, then select each permission to grant. A delegation may grant up to 10 permission types.',
                    review: 'Confirm the delegate account and permission list. Ensure the selected account is not delegating to itself.',
                    submit: 'Enable Simulate, review the preview, and select Submit Delegation.',
                    notes: 'Only supported transaction permissions can be delegated. Removing or changing delegation may require the clear tab.',
               },
               'account-delegate:delegateClear': {
                    configure: 'Enter or select the account whose delegation is being cleared.',
                    review: 'Confirm the delegate address and that the displayed existing permissions belong to the correct account.',
                    submit: 'Enable Simulate, then submit the clear-delegation transaction.',
                    notes: 'Clearing delegation removes the selected account permissions rather than the account itself.',
               },
               'permissioned-domain:setPermissionedDomain': {
                    configure: 'Enter the domain identifier and configure the credentials accepted by the permissioned domain.',
                    review: 'Confirm the domain ID, issuing accounts, accepted credential types, and selected account.',
                    submit: 'Enable Simulate, review the preview, and select Set Permissioned Domain.',
                    notes: 'Credential requirements must match credentials existing on the connected network.',
               },
               'permissioned-domain:deletePermissionedDomain': {
                    configure: 'Select the permissioned domain object to delete.',
                    review: 'Confirm the domain ID and owner address before deletion.',
                    submit: 'Enable Simulate, then select Delete Permissioned Domain.',
                    notes: 'Deleting a domain removes its ledger object and no longer makes its credential rules available.',
               },
               'checks:createCheck': {
                    configure: 'Enter the destination, currency or XRP amount, and optional expiration or destination tag.',
                    review: 'Confirm the sender, destination, amount, currency/issuer, expiration, and invoice ID.',
                    submit: 'Enable Simulate, then select Create Check. Keep the resulting check ID for cashing or cancellation.',
                    notes: 'Creating a check creates a ledger object that requires the account reserve and can expire before it is cashed.',
               },
               'checks:cashCheck': {
                    configure: 'Select a check sent to the current account and confirm the amount or deliver-minimum value.',
                    review: 'Confirm the check ID, sender, destination, amount, and expiration state.',
                    submit: 'Enable Simulate, then select Cash Check.',
                    notes: 'The check must be active and the current account must be the destination. Expired checks cannot be cashed.',
               },
               'checks:cancelCheck': {
                    configure: 'Select a check created by the current account.',
                    review: 'Confirm the check ID and that the selected wallet is the check creator.',
                    submit: 'Enable Simulate, then select Cancel Check.',
                    notes: 'Only the creator can cancel an active or expired check. Canceling frees the ledger object.',
               },
               'tickets:createTicket': {
                    configure: 'Enter the number of tickets to create.',
                    review: 'Confirm the TicketCount and selected account. The count must be within the form limits.',
                    submit: 'Enable Simulate, then select Create Tickets.',
                    notes: 'Each ticket reserves ledger owner reserve. Ticket sequences remain associated with the selected account.',
               },
               'tickets:deleteTicket': {
                    configure: 'Select one or more ticket sequences owned by the selected account.',
                    review: 'Confirm each Ticket ID before deletion.',
                    submit: 'Enable Simulate, then select Delete Ticket.',
                    notes: 'Deleting a ticket frees it permanently. Already-used or unavailable tickets cannot be deleted.',
               },
               'trustlines:setTrustline': {
                    configure: 'Enter or select the issuer and currency code, then set the desired trust limit and optional quality or authorization values.',
                    review: 'Confirm the issuer address, normalized currency code, limit, and rippling/authorization flags.',
                    submit: 'Enable Simulate, then select Set Trustline.',
                    notes: 'Adding a trust line creates a ledger object and reserves XRP. Tokens are not automatically transferred.',
               },
               'trustlines:removeTrustline': {
                    configure: 'Select the issuer and currency trust line to remove.',
                    review: 'Confirm the issuer, currency, and current balance. The balance must be zero for normal removal.',
                    submit: 'Enable Simulate, then select Remove Trustline.',
                    notes: 'A trust line cannot be removed while it still holds a token balance or may require clawback/issuance handling.',
               },
               'trustlines:issueCurrency': {
                    configure: 'Enter the issuer, recipient, currency, and issue amount.',
                    review: 'Confirm the recipient can hold the currency and the issuer has sufficient authority.',
                    submit: 'Enable Simulate, then select Issue Currency.',
                    notes: 'Only the issuer or an authorized account can create the issued-currency amount.',
               },
               'trustlines:clawbackTokens': {
                    configure: 'Enter the holder, issuer, currency, and clawback amount.',
                    review: 'Confirm the holder, issuer, currency, amount, and clawback-enabled account flags.',
                    submit: 'Enable Simulate, then select Clawback.',
                    notes: 'Clawback requires the issuer account and token configuration to permit it.',
               },
               'trustlines:addNewIssuers': {
                    configure: 'Enter the issuer addresses to add to the configured issuer list.',
                    review: 'Confirm each issuer address and remove duplicates.',
                    submit: 'Enable Simulate, then submit the issuer-update transaction.',
                    notes: 'Issuer-list changes affect trust and credential workflows; verify addresses carefully.',
               },
               'payment-channel:createPaymentChannel': {
                    configure: 'Enter the destination account, total XRP amount, settlement/expiration values, and optional public key.',
                    review: 'Confirm the sender, destination, amount, settlement period, expiration, and cancel-after value.',
                    submit: 'Enable Simulate, then select Create Payment Channel.',
                    notes: 'A channel locks XRP and reserves a ledger object until it is claimed or closed.',
               },
               'payment-channel:fundPaymentChannel': {
                    configure: 'Select the payment channel and enter the additional amount.',
                    review: 'Confirm the channel ID, creator, destination, and funding amount.',
                    submit: 'Enable Simulate, then select Fund Channel.',
                    notes: 'Only the channel creator can fund it. Funding changes the channel amount, not the destination claim signature.',
               },
               'payment-channel:claimPaymentChannel': {
                    configure: 'Select the channel and enter the claim amount and valid signature information.',
                    review: 'Confirm the channel ID, destination, claim amount, and signed claim fields.',
                    submit: 'Enable Simulate, then select Claim Channel.',
                    notes: 'Claim signatures must be generated for the exact channel, amount, and destination. Do not reuse an old claim.',
               },
               'payment-channel:renewPaymentChannel': {
                    configure: 'Select the channel and enter new expiration or cancel-after values.',
                    review: 'Confirm the channel ID and that the new time values are valid.',
                    submit: 'Enable Simulate, then select Renew Channel.',
                    notes: 'Expiration values must use XRPL ripple time. Renewal cannot reduce required channel timing improperly.',
               },
               'payment-channel:closePaymentChannel': {
                    configure: 'Select the payment channel to close and, if available, provide a final claim.',
                    review: 'Confirm channel ID, destination, remaining XRP, and claim signature.',
                    submit: 'Enable Simulate, then select Close Channel.',
                    notes: 'Channels cannot always close immediately. An uncleared channel may enter an expiration waiting period.',
               },
               'create-offer:createOffer': {
                    configure: 'Enter the TakerPays and TakerGets assets and amounts.',
                    review: 'Confirm both sides, issuer addresses, amount, and expiration if enabled.',
                    submit: 'Enable Simulate, then select Create Offer.',
                    notes: 'Offer execution can consume another matching offer. Expired offers remain until canceled or removed.',
               },
               'create-offer:getOrderBook': {
                    configure: 'Select the base and quote currencies and issuers.',
                    review: 'Confirm the asset pair and issuer combinations.',
                    submit: 'Query the order book; no transaction submission is required.',
                    notes: 'The order book is network data and may change as offers are created or executed.',
               },
               'create-offer:cancelOffer': {
                    configure: 'Select the offer owned by the current account.',
                    review: 'Confirm the offer sequence and the assets being canceled.',
                    submit: 'Enable Simulate, then select Cancel Offer.',
                    notes: 'Only the offer owner can cancel it. Cancellation frees reserve for the offer object.',
               },
               'create-nft:createNft': {
                    configure: 'Enter NFT URI, taxon, transfer fee, flags, and optional mint fields.',
                    review: 'Confirm URI encoding, taxon, transfer fee, issuer flags, and destination if applicable.',
                    submit: 'Enable Simulate, then select Mint NFT.',
                    notes: 'The mint fee, URI length, transfer fee, and selected flags must satisfy XRPL limits.',
               },
               'create-nft:burnNft': {
                    configure: 'Select the NFT to burn.',
                    review: 'Confirm NFT ID and ownership or burn authorization.',
                    submit: 'Enable Simulate, then select Burn NFT.',
                    notes: 'Burning permanently destroys the NFT. Only authorized owners or burn-authorized issuers can burn.',
               },
               'create-nft:updateNFTMetadata': {
                    configure: 'Select the NFT and enter the updated URI or metadata fields.',
                    review: 'Confirm NFT ID and that the URI change is authorized.',
                    submit: 'Enable Simulate, then select Update NFT.',
                    notes: 'Not all NFT metadata fields are mutable. The issuer or holder authorization rules apply.',
               },
               'nft-offers:buyNft': {
                    configure: 'Enter or select the NFT, sell offer, and payment amount for a direct buy operation.',
                    review: 'Confirm NFT ID, owner, offer ID, buyer, amount, and transfer fee.',
                    submit: 'Enable Simulate, then submit the NFT buy transaction.',
                    notes: 'The buyer must meet the offer destination and balance requirements. Verify the offer remains active.',
               },
               'nft-offers:sellNft': {
                    configure: 'Select the NFT you own and enter the sell amount and optional destination or expiration.',
                    review: 'Confirm NFT ID, seller, amount, destination, expiration, and transfer fee.',
                    submit: 'Enable Simulate, then create the sell offer.',
                    notes: 'This creates an NFT sell offer ledger object and reserves ledger owner reserve.',
               },
               'nft-offers:cancelNftOffer': {
                    configure: 'Select the NFT offer to cancel.',
                    review: 'Confirm offer ID, NFT ID, and ownership.',
                    submit: 'Enable Simulate, then select Cancel Offer.',
                    notes: 'Only the offer owner or an authorized account can cancel according to the XRPL rules.',
               },
               'create-amm:createAMM': {
                    configure: 'Select asset pair, issuers, and initial AMM funding amounts.',
                    review: 'Confirm both assets, issuer addresses, funding amounts, and trading fee.',
                    submit: 'Enable Simulate, then select Create AMM.',
                    notes: 'The pair must support AMM creation and sufficient reserves. The AMM account is created by the ledger.',
               },
               'create-amm:depositToAMM': {
                    configure: 'Select the AMM and choose deposit or withdraw, then enter the asset values.',
                    review: 'Confirm AMM account, action, assets, amounts, and LP token values.',
                    submit: 'Enable Simulate, then submit deposit or withdrawal.',
                    notes: 'Withdrawals may require LP tokens and slippage conditions to be satisfied.',
               },
               'create-amm:swapViaAMM': {
                    configure: 'Select the AMM, input asset, and output asset, then enter the swap amount.',
                    review: 'Confirm pair, direction, amount, and slippage limit.',
                    submit: 'Enable Simulate, then select Swap.',
                    notes: 'AMM output depends on pool state, trading fee, and slippage at execution.',
               },
               'create-amm:deleteAMM': {
                    configure: 'Select the AMM to delete.',
                    review: 'Confirm the AMM account and LP/asset balances.',
                    submit: 'Enable Simulate, then select Delete AMM.',
                    notes: 'Deletion requires pool conditions to allow it and may return assets to authorized accounts.',
               },
               'create-amm:voteAMM': {
                    configure: 'Select the AMM and enter the proposed trading fee vote.',
                    review: 'Confirm AMM account and fee basis points.',
                    submit: 'Enable Simulate, then select Vote.',
                    notes: 'Voting applies only to AMMs for which the selected wallet is eligible.',
               },
               'create-amm:bidAMM': {
                    configure: 'Select the AMM and enter the bid amount or auction-slot bid details.',
                    review: 'Confirm AMM account, bidder, bid amount, and slot selection.',
                    submit: 'Enable Simulate, then select Bid.',
                    notes: 'Auction-slot bids are subject to competitive pricing and expiration.',
               },
               'create-amm:clawbackFromAMM': {
                    configure: 'Select the AMM and holder, then enter the issued currency clawback amount.',
                    review: 'Confirm issuer authorization, AMM, holder, currency, and amount.',
                    submit: 'Enable Simulate, then submit the clawback.',
                    notes: 'The issuer must allow clawback and the assets must be configured appropriately.',
               },
               'mpt:createMpt': {
                    configure: 'Enter MPT metadata, transfer flags, maximum amount, and authority settings.',
                    review: 'Confirm metadata, issuer, maximum issuance, flags, and decimal settings.',
                    submit: 'Enable Simulate, then select Create MPT.',
                    notes: 'MPT configuration cannot be changed inconsistently after issuance. Verify the XLS-89 metadata.',
               },
               'mpt:sendMpt': {
                    configure: 'Select the MPT issuance and destination, then enter the amount.',
                    review: 'Confirm destination, MPT issuance ID, amount, and transfer authorization.',
                    submit: 'Enable Simulate, then select Send MPT.',
                    notes: 'The sender and destination must satisfy MPT authorization and locking rules.',
               },
               'mpt:updateMpt': {
                    configure: 'Select the MPT and update mutable metadata or fields.',
                    review: 'Confirm issuance ID and only fields allowed to change.',
                    submit: 'Enable Simulate, then select Update MPT.',
                    notes: 'Immutable fields cannot be changed. Check current MPT flags first.',
               },
               'mpt:destroyMpt': {
                    configure: 'Select the MPT issuance to destroy.',
                    review: 'Confirm issuance ID and that no balance or lock restriction prevents destruction.',
                    submit: 'Enable Simulate, then select Destroy MPT.',
                    notes: 'Destroying an issuance permanently removes it when ledger rules permit.',
               },
               'mpt:authorizeMpt': {
                    configure: 'Select the MPT issuance and account to authorize.',
                    review: 'Confirm MPT ID and account authorization state.',
                    submit: 'Enable Simulate, then select Authorize.',
                    notes: 'Authorization depends on the MPT authorization flags.',
               },
               'mpt:unauthorizeMpt': {
                    configure: 'Select the MPT issuance and account to unauthorize.',
                    review: 'Confirm MPT ID and account authorization state.',
                    submit: 'Enable Simulate, then select Unauthorize.',
                    notes: 'Unauthorization may fail if the account holds or requires the MPT.',
               },
               'mpt:lockMpt': {
                    configure: 'Select the MPT and the lock target or lock fields.',
                    review: 'Confirm issuance ID, holder, and lock duration or state.',
                    submit: 'Enable Simulate, then submit Lock MPT.',
                    notes: 'Locked MPT cannot be transferred until conditions are satisfied.',
               },
               'mpt:unlockMpt': {
                    configure: 'Select the MPT lock to release.',
                    review: 'Confirm issuance ID and holder.',
                    submit: 'Enable Simulate, then submit Unlock MPT.',
                    notes: 'Only authorized lock management may release the MPT.',
               },
               'mpt:clawbackMpt': {
                    configure: 'Select the MPT, holder, and clawback amount.',
                    review: 'Confirm issuer, holder, issuance ID, and amount.',
                    submit: 'Enable Simulate, then submit the MPT clawback.',
                    notes: 'Clawback requires the MPT issuer to hold appropriate authority.',
               },
               'mpt:confidentialMpt': {
                    configure: 'Configure the confidential MPT values and holder information.',
                    review: 'Confirm issuance ID and confidential transaction fields.',
                    submit: 'Enable Simulate, then submit the confidential MPT operation.',
                    notes: 'Protect sensitive transaction details outside the app and verify current protocol support.',
               },
               'vault:createVault': {
                    configure: 'Enter vault asset, scale, share token, and configuration values.',
                    review: 'Confirm asset, issuer, vault owner, flags, and share parameters.',
                    submit: 'Enable Simulate, then select Create Vault.',
                    notes: 'Vault creation reserves ledger objects and may require protocol support on the selected network.',
               },
               'vault:modifyVault': {
                    configure: 'Select the vault and enter mutable configuration changes.',
                    review: 'Confirm vault ID, owner, asset, and all changed fields.',
                    submit: 'Enable Simulate, then select Modify Vault.',
                    notes: 'Only mutable vault fields can be changed.',
               },
               'vault:depositVault': {
                    configure: 'Select the vault and enter the deposit amount.',
                    review: 'Confirm vault ID, asset, depositor, and amount.',
                    submit: 'Enable Simulate, then select Deposit.',
                    notes: 'Deposit tokens or XRP as supported by the selected vault.',
               },
               'vault:withdrawlVault': {
                    configure: 'Select the vault and enter the withdrawal amount.',
                    review: 'Confirm vault ID, share or asset amount, and destination.',
                    submit: 'Enable Simulate, then select Withdraw.',
                    notes: 'Withdrawal availability depends on vault liquidity and rules.',
               },
               'vault:clawbackVault': {
                    configure: 'Select the vault, holder, and amount to claw back.',
                    review: 'Confirm vault, asset, holder, and amount.',
                    submit: 'Enable Simulate, then select Clawback.',
                    notes: 'Vault clawback requires appropriate vault and issuer authorization.',
               },
               'vault:deleteVault': {
                    configure: 'Select the vault to delete.',
                    review: 'Confirm vault ID and that balances/participants satisfy deletion rules.',
                    submit: 'Enable Simulate, then select Delete Vault.',
                    notes: 'A vault may not be deleted while its state prevents liquidation or cleanup.',
               },
               'firewall:create': {
                    configure: 'Enter the firewall configuration and target account or object fields.',
                    review: 'Confirm the firewall owner, authorized accounts, rules, and target values.',
                    submit: 'Enable Simulate, then submit Create Firewall.',
                    notes: 'Firewall rules can restrict account operations. Apply only rules verified for the selected account.',
               },
               'firewall:modify': {
                    configure: 'Select the firewall and enter the firewall rules or settings to change.',
                    review: 'Confirm every modified rule and the affected firewall object.',
                    submit: 'Enable Simulate, then submit Modify Firewall.',
                    notes: 'Incorrect firewall rules can block intended transactions.',
               },
               'firewall:authorize': {
                    configure: 'Select the firewall and account to authorize.',
                    review: 'Confirm the firewall ID and authorized account address.',
                    submit: 'Enable Simulate, then submit Authorize Firewall.',
                    notes: 'Authorization changes which accounts may interact under the firewall policy.',
               },
               'firewall:unauthorize': {
                    configure: 'Select the firewall and account to remove from authorization.',
                    review: 'Confirm the firewall ID and account being unauthorized.',
                    submit: 'Enable Simulate, then submit Unauthorize Firewall.',
                    notes: 'Removing authorization may immediately affect account access under the firewall.',
               },
               'firewall:delete': {
                    configure: 'Select the firewall object to delete.',
                    review: 'Confirm the firewall ID and owner account.',
                    submit: 'Enable Simulate, then submit Delete Firewall.',
                    notes: 'Deleting a firewall removes its restrictions. Verify that the account should operate without it.',
               },
               'loan:createLoan': {
                    configure: 'Enter the loan principal, asset, rate, payment interval, and counterparty fields supported by this tab.',
                    review: 'Confirm loan account, principal, asset/issuer, payment schedule, and rate values.',
                    submit: 'Enable Simulate, then submit Create Loan.',
                    notes: 'Creating a loan establishes ledger obligations and may require reserve and protocol support.',
               },
               'loan:payLoan': {
                    configure: 'Select the loan and enter the payment amount.',
                    review: 'Confirm loan ID, payer, recipient, principal balance, and payment amount.',
                    submit: 'Enable Simulate, then submit Loan Payment.',
                    notes: 'Overpayments and loan payment rules may apply. Verify the loan remains in a payable state.',
               },
               'loan:deleteLoan': {
                    configure: 'Select the loan that is eligible for deletion.',
                    review: 'Confirm loan ID, balance, owner, and that deletion conditions are satisfied.',
                    submit: 'Enable Simulate, then submit Delete Loan.',
                    notes: 'Deleting a loan with outstanding obligations or improper state may fail.',
               },
               'loan-broker:createBroker': {
                    configure: 'Enter the vault and broker configuration fields.',
                    review: 'Confirm broker account, vault ID, owner, cover asset, and initial settings.',
                    submit: 'Enable Simulate, then submit Create Loan Broker.',
                    notes: 'The broker must be linked to an eligible vault and satisfy reserve requirements.',
               },
               'loan-broker:modifyBroker': {
                    configure: 'Select the broker and enter only the broker fields that should change.',
                    review: 'Confirm broker ID and each modified setting.',
                    submit: 'Enable Simulate, then submit Modify Loan Broker.',
                    notes: 'Changing broker terms can affect existing loans and cover obligations.',
               },
               'loan-broker:deleteBroker': {
                    configure: 'Select the broker that can be deleted.',
                    review: 'Confirm broker ID and that no active obligations prevent deletion.',
                    submit: 'Enable Simulate, then submit Delete Loan Broker.',
                    notes: 'Deletion may fail while the broker or linked loans remain active.',
               },
               'loan-broker:coverDeposit': {
                    configure: 'Select the broker cover and enter the deposit amount.',
                    review: 'Confirm broker, vault, asset, depositor, and amount.',
                    submit: 'Enable Simulate, then submit Cover Deposit.',
                    notes: 'Only supported vault cover assets and sufficient balances can be deposited.',
               },
               'loan-broker:coverWithdraw': {
                    configure: 'Select the broker cover and enter the withdrawal amount.',
                    review: 'Confirm broker, vault, cover asset, and amount.',
                    submit: 'Enable Simulate, then submit Cover Withdrawal.',
                    notes: 'Withdrawal is limited by available cover and active loan requirements.',
               },
               'loan-broker:coverClawback': {
                    configure: 'Select the broker cover, holder, and clawback amount.',
                    review: 'Confirm broker, vault, holder, asset, and issuer authority.',
                    submit: 'Enable Simulate, then submit Cover Clawback.',
                    notes: 'Clawback requires appropriate asset and broker authorization.',
               },
               'loan-broker:modifyLoan': {
                    configure: 'Select the loan and enter the fields to modify.',
                    review: 'Confirm loan ID, counterparty, principal, terms, and exact changed values.',
                    submit: 'Enable Simulate, then submit Modify Loan.',
                    notes: 'Loan modifications may affect borrower obligations and must satisfy loan protocol rules.',
               },
               'loan-broker:impairLoan': {
                    configure: 'Select the loan to impair.',
                    review: 'Confirm loan ID, broker, borrower, and impairment state.',
                    submit: 'Enable Simulate, then submit Impair Loan.',
                    notes: 'Impairment is a credit-state action and may affect accounting or broker exposure.',
               },
               'loan-broker:unimpairLoan': {
                    configure: 'Select the impaired loan to restore.',
                    review: 'Confirm loan ID and that the current impairment state is correct.',
                    submit: 'Enable Simulate, then submit Unimpair Loan.',
                    notes: 'Only authorized impairment state changes are accepted.',
               },
               'loan-broker:defaultLoan': {
                    configure: 'Select the loan that should be marked default.',
                    review: 'Confirm loan ID, borrower, payment state, and default eligibility.',
                    submit: 'Enable Simulate, then submit Default Loan.',
                    notes: 'Defaulting a loan changes its ledger state and can affect cover or recovery actions.',
               },
               'time-escrow:createEscrow': {
                    configure: 'Enter the destination, amount, finish-after time, and optional cancel-after time or destination tag.',
                    review: 'Confirm sender, destination, amount, XRP/currency type, and both ripple-time values.',
                    submit: 'Enable Simulate, then select Create Escrow.',
                    notes: 'The escrow cannot finish before its finish time. Funds remain in escrow until finish or cancel rules allow release.',
               },
               'time-escrow:finishEscrow': {
                    configure: 'Select the escrow you are allowed to finish.',
                    review: 'Confirm owner, destination, sequence/ID, amount, and that the finish time has passed.',
                    submit: 'Enable Simulate, then select Finish Escrow.',
                    notes: 'Only an allowed finisher can finish a time escrow after the finish-after time.',
               },
               'time-escrow:cancelEscrow': {
                    configure: 'Select the escrow that is eligible for cancellation.',
                    review: 'Confirm owner, destination, sequence/ID, and cancel-after time.',
                    submit: 'Enable Simulate, then select Cancel Escrow.',
                    notes: 'Only cancellation rules and ownership permitted by XRPL escrow logic can authorize cancellation.',
               },
               'conditional-escrow:createEscrow': {
                    configure: 'Enter destination, amount, condition hash, and optional cancel-after time.',
                    review: 'Confirm the condition, destination, amount, source account, and cancel-after time.',
                    submit: 'Enable Simulate, then select Create Escrow.',
                    notes: 'The condition fulfillment is required for later finish. The escrow reserves ledger funds and owner reserve.',
               },
               'conditional-escrow:finishEscrow': {
                    configure: 'Select the conditional escrow and provide its cryptographic fulfillment.',
                    review: 'Confirm the fulfillment matches the escrow condition and the owner/destination fields.',
                    submit: 'Enable Simulate, then select Finish Escrow.',
                    notes: 'An incorrect fulfillment prevents finish. Cancel timing and escrow ownership still apply.',
               },
               'conditional-escrow:cancelEscrow': {
                    configure: 'Select the conditional escrow eligible for cancellation.',
                    review: 'Confirm owner, destination, condition, and cancel-after time.',
                    submit: 'Enable Simulate, then select Cancel Escrow.',
                    notes: 'A conditional escrow can be canceled only when XRPL cancellation requirements are met.',
               },
          };

          const config = configs[key];
          if (config) {
               return [
                    { title: `${tabLabel} — Execution Steps`, body: `Complete this workflow on the ${pageLabel} page with the selected account.` },
                    { title: 'Step One: Configure the operation', body: config.configure },
                    { title: 'Step Two: Review transaction details', body: config.review },
                    { title: 'Step Three: Submit or simulate', body: config.submit },
                    { title: 'Important Notes', body: config.notes },
               ];
          }

          const routeDefaults: Record<string, { configure: string; review: string; submit: string; notes: string }> = {
               'delete-account': {
                    configure: 'Enter the destination account that will receive the remaining XRP.',
                    review: 'Confirm blocking objects are resolved, the destination is correct, the account has enough XRP for the fee, and all assets were transferred or burned.',
                    submit: 'Enable Simulate, review the deletion preview, then select Delete Account.',
                    notes: 'Deletion is permanent. The account can later be recreated, but it will begin as a new account.',
               },
               'send-xrp': {
                    configure: 'Enter or select the destination and XRP amount. Add a destination tag or memo if needed.',
                    review: 'Confirm destination, amount, destination tag, source account, fee, and optional fields.',
                    submit: 'Enable Simulate, then select Send XRP.',
                    notes: 'An incorrect destination or tag can cause funds to be sent incorrectly. XRP payments are not reversible.',
               },
               'sign-transactions': {
                    configure: 'Paste the unsigned or partially signed transaction JSON or transaction blob.',
                    review: 'Confirm TransactionType, Account, destination or object fields, Fee, flags, and required signers.',
                    submit: 'Select Sign Transaction, then copy and share the resulting blob with the account that will submit it.',
                    notes: 'Signing does not submit the transaction. Do not alter signed fields after signing.',
               },
               'fund-wallets': {
                    configure: 'Enter or select the wallet to fund and choose the test-faucet amount or action.',
                    review: 'Confirm the target wallet address and test-network environment.',
                    submit: 'Enable the funding action to request test XRP.',
                    notes: 'Use only test networks. Test XRP has no real-world value.',
               },
               amendments: {
                    configure: 'Select the XRPL network to inspect from the status bar.',
                    review: 'Review the enabled and disabled amendment lists for the selected network.',
                    submit: 'Use Refresh to request the latest amendment state. This page does not submit a transaction.',
                    notes: 'Amendment status comes from the connected rippled server and can differ between networks.',
               },
               'create-liquidity': {
                    configure: 'Select both assets or issuers and enter the liquidity amounts.',
                    review: 'Confirm pair, issuers, amounts, slippage, and destination AMM account.',
                    submit: 'Enable Simulate, then submit the liquidity operation.',
                    notes: 'Liquidity operations can be irreversible. Verify pool state and token balances first.',
               },
               'set-hook': {
                    configure: 'Enter or select the Hook installation fields, namespace, and executable definition.',
                    review: 'Confirm Hook hashes, parameters, fee, and target account.',
                    submit: 'Enable Simulate, then submit the Hook configuration.',
                    notes: 'Hook operations affect account behavior. Verify hook code and protocol support before submission.',
               },
               'account-balance-changes': {
                    configure: 'Select the account and date or ledger filters to review.',
                    review: 'Confirm the account address and filter range.',
                    submit: 'Apply filters or refresh ledger data; this page does not submit a transaction.',
                    notes: 'Historical or in-progress ledger changes may take time to appear.',
               },
          };

          const routeConfig = routeDefaults[route];
          if (routeConfig) {
               return [
                    { title: `${tabLabel || pageLabel} — Execution Steps`, body: `Complete this workflow on the ${pageLabel} page with the selected account.` },
                    { title: 'Step One: Configure the operation', body: routeConfig.configure },
                    { title: 'Step Two: Review transaction details', body: routeConfig.review },
                    { title: 'Step Three: Submit or complete the action', body: routeConfig.submit },
                    { title: 'Important Notes', body: routeConfig.notes },
               ];
          }

          const routeTabDefaults: Record<string, { configure: string; review: string; submit: string; notes: string }> = {
               'account-configurator': {
                    configure: `For ${tabLabel}, enter the account flag, metadata, deposit authorization, signer, or regular-key fields exposed by the active tab.`,
                    review: 'Confirm the selected account is the owner being changed and that all flags, addresses, signer weights, quorum values, or metadata values are correct.',
                    submit: 'Enable Simulate, review the AccountSet or signer transaction preview, then submit the account configuration.',
                    notes: 'Account configuration changes can affect signing, deposits, and transaction authorization. Review reserve and signer requirements first.',
               },
               'create-did': {
                    configure: `For ${tabLabel}, enter the DID URI or fields required to set or remove the account DID.`,
                    review: 'Confirm the selected account owns the DID and the URI or data field matches the intended value.',
                    submit: 'Enable Simulate, review the DID transaction preview, then submit it.',
                    notes: 'DID changes are ledger objects and may require reserve. Deletion removes the associated DID object.',
               },
               'time-escrow': {
                    configure: `For ${tabLabel}, enter destination, amount, finish-after or cancel-after time, optional condition, and any destination tag.`,
                    review: 'Confirm the sender, destination, amount, XRPL ripple-time values, condition hash, and flags.',
                    submit: 'Enable Simulate, review the escrow preview, then submit or finish/cancel the escrow.',
                    notes: 'Time escrows become finishable only after their finish time. Cancel after must be valid after creation time.',
               },
               'conditional-escrow': {
                    configure: `For ${tabLabel}, enter the destination, amount, condition fulfillment fields, cancel-after time, and optional source details.`,
                    review: 'Confirm the condition hash/fulfillment, destination, amount, and escrow ownership.',
                    submit: 'Enable Simulate, then create, finish, or cancel the escrow as indicated by the tab.',
                    notes: 'Finish escrow requires valid cryptographic fulfillment. Escrows may have expiration and reserve restrictions.',
               },
               loan: {
                    configure: `For ${tabLabel}, enter the loan ID or account fields plus amount, payer, deadline, or impairment/default values required by the tab.`,
                    review: 'Confirm loan account, owner, counterparty, principal, payment amount, and status fields.',
                    submit: 'Enable Simulate, review the loan preview, then submit the selected loan action.',
                    notes: 'Loan actions affect principal, payment state, impairment, or deletion. Verify loan ownership and network support.',
               },
               'loan-broker': {
                    configure: `For ${tabLabel}, enter broker ID or loan fields, cover amount, vault, payer, and impairment/default values as required.`,
                    review: 'Confirm broker account, vault, cover asset, loan owner, and all changed loan states.',
                    submit: 'Enable Simulate, review the broker or loan preview, then submit the selected action.',
                    notes: 'Broker cover and loan state changes have financial consequences. Verify vault and broker balances first.',
               },
               'nft-offers': {
                    configure: `For ${tabLabel}, select the NFT and offer, then enter buy, sell, amount, destination, or expiration fields as applicable.`,
                    review: 'Confirm NFT ID, owner, offer ID, amount, buyer/destination, transfer fee, and expiration.',
                    submit: 'Enable Simulate, then submit or cancel the NFT offer action.',
                    notes: 'NFT offers reserve ledger objects and may require transfer fees or destination authorization.',
               },
               firewall: {
                    configure: `For ${tabLabel}, enter the firewall configuration, account authorization, or target to create, modify, authorize, or destroy.`,
                    review: 'Confirm account IDs, authorized accounts, rule values, and affected firewall object.',
                    submit: 'Enable Simulate, review the firewall preview, then submit the selected action.',
                    notes: 'Firewall changes can prevent or allow account operations. Verify required signers and exact account targets.',
               },
               'wallet-configurator': {
                    configure: `For ${tabLabel}, enter the seed, mnemonic, secret numbers, custom wallet details, or number of wallets required.`,
                    review: 'Confirm the wallet derivation method and all user-visible names or addresses before creating or removing wallets.',
                    submit: 'Use the page action to generate, derive, or remove the wallet. No network transaction is required for local derivation.',
                    notes: 'Never share a seed or secret. Back up generated or derived secrets before leaving the page.',
               },
          };

          const tabRouteConfig = routeTabDefaults[route];
          if (tabRouteConfig) {
               return [
                    { title: `${tabLabel} — Execution Steps`, body: `Complete this workflow on the ${pageLabel} page with the selected account.` },
                    { title: 'Step One: Configure the operation', body: tabRouteConfig.configure },
                    { title: 'Step Two: Review transaction details', body: tabRouteConfig.review },
                    { title: 'Step Three: Submit or complete the action', body: tabRouteConfig.submit },
                    { title: 'Important Notes', body: tabRouteConfig.notes },
               ];
          }

          return [
               { title: `${tabLabel} — Execution Steps`, body: `Complete this workflow on the ${pageLabel} page with the selected account.` },
               { title: 'Step One: Configure the operation', body: `Select the ${tabLabel} tab and enter all required fields shown for this operation. Confirm the selected wallet is the account that will submit or authorize the transaction.` },
               { title: 'Step Two: Review transaction details', body: `Review the ${tabLabel} preview. Confirm account addresses, asset or object identifiers, amounts, flags, expiration values, fees, and any destination or signer fields.` },
               { title: 'Step Three: Submit or simulate', body: `Enable Simulate to test ${tabLabel}, review the response, then select the page action button when ready to submit. A multi-sign or sponsored flow may require additional signatures.` },
               { title: 'Important Notes', body: 'Do not change signed transaction fields after signatures are collected. Verify account reserves, balances, ownership, and network support before submission.' },
          ];
     }

     private formatExecutionTabLabel(tabKey: string): string {
          const labels: Record<string, string> = {
               modifyAccountFlags: 'Modify Account Flags',
               modifyMetaData: 'Modify Meta Data',
               modifyDepositAuth: 'Modify Deposit Authorization',
               modifyMultiSigners: 'Modify Multi-Sign',
               modifyRegularKey: 'Modify Regular Key',
               createCredential: 'Create Credential',
               acceptCredential: 'Accept Credential',
               verifyCredential: 'Verify Credential',
               deleteCredential: 'Delete Credential',
               delegateCreate: 'Create Delegation',
               delegateClear: 'Clear Delegation',
               setDid: 'Set DID',
               deleteDid: 'Delete DID',
               setPermissionedDomain: 'Set Permissioned Domain',
               deletePermissionedDomain: 'Delete Permissioned Domain',
               createCheck: 'Create Check',
               cashCheck: 'Cash Check',
               cancelCheck: 'Cancel Check',
               createTicket: 'Create Tickets',
               deleteTicket: 'Delete Tickets',
               createOffer: 'Create Offer',
               getOrderBook: 'Get Order Book',
               cancelOffer: 'Cancel Offer',
               createMpt: 'Create MPT',
               authorizeMpt: 'Authorize MPT',
               unauthorizeMpt: 'Unauthorize MPT',
               sendMpt: 'Send MPT',
               lockMpt: 'Lock MPT',
               unlockMpt: 'Unlock MPT',
               updateMpt: 'Update MPT',
               clawbackMpt: 'Clawback MPT',
               destroyMpt: 'Destroy MPT',
               confidentialMpt: 'Confidential MPT',
               createVault: 'Create Vault',
               modifyVault: 'Modify Vault',
               depositVault: 'Deposit to Vault',
               withdrawlVault: 'Withdraw from Vault',
               clawbackVault: 'Clawback from Vault',
               deleteVault: 'Delete Vault',
               createLoan: 'Create Loan',
               payLoan: 'Pay Loan',
               deleteLoan: 'Delete Loan',
               createBroker: 'Create Loan Broker',
               modifyBroker: 'Modify Loan Broker',
               deleteBroker: 'Delete Loan Broker',
               coverDeposit: 'Deposit Cover',
               coverWithdraw: 'Withdraw Cover',
               coverClawback: 'Clawback Cover',
               defaultLoan: 'Default Loan',
               impairLoan: 'Impair / Unimpair Loan',
               buyNft: 'Buy NFT',
               burnNft: 'Burn NFT',
               sellNft: 'Sell NFT',
               updateNFTMetadata: 'Update NFT Metadata',
               cancelNftOffer: 'Cancel NFT Offer',
               createAMM: 'Create AMM',
               depositToAMM: 'Deposit / Withdraw AMM Asset',
               clawbackFromAMM: 'Clawback from AMM',
               swapViaAMM: 'Swap via AMM',
               voteAMM: 'Vote on AMM',
               bidAMM: 'Bid on AMM',
               deleteAMM: 'Delete AMM',
               create: 'Create',
               modify: 'Modify',
               authorize: 'Authorize',
               unauthorize: 'Unauthorize',
               setTrustline: 'Set Trustline',
               removeTrustline: 'Remove Trustline',
               issueCurrency: 'Issue Currency',
               clawbackTokens: 'Clawback Tokens',
               addNewIssuers: 'Add Issuers',
               createPaymentChannel: 'Create Payment Channel',
               fundPaymentChannel: 'Fund Payment Channel',
               claimPaymentChannel: 'Claim Payment Channel',
               renewPaymentChannel: 'Renew Payment Channel',
               closePaymentChannel: 'Close Payment Channel',
               createEscrow: 'Create Escrow',
               finishEscrow: 'Finish Escrow',
               cancelEscrow: 'Cancel Escrow',
               createFirewall: 'Create Firewall',
               authorizeFirewall: 'Authorize Firewall',
               unauthorizeFirewall: 'Unauthorize Firewall',
               updateFirewall: 'Update Firewall',
               destroyFirewall: 'Delete Firewall',
               manage: 'Manage Sponsorship',
               delete: 'Delete Sponsorship',
               transfer: 'Transfer Reserve',
               cosign: 'Co-sign Transaction',
               ledger: 'Sponsorship Ledger',
               generate: 'Generate Wallet',
               deriveSeed: 'Derive from Seed',
               deriveMnemonic: 'Derive from Mnemonic',
               deriveSecretNumbers: 'Derive from Secret Numbers',
               removeCustomWallets: 'Remove Custom Wallet',
          };
          if (labels[tabKey]) return labels[tabKey];
          return tabKey
               .replace(/([a-z])([A-Z])/g, '$1 $2')
               .replace(/[-_]/g, ' ')
               .replace(/\b\w/g, character => character.toUpperCase());
     }

     private getExecutionPageLabel(route: string): string {
          const labels: Record<string, string> = {
               'account-configurator': 'Account Configurator',
               'account-sponsorship': 'Account Sponsorship',
               'wallet-configurator': 'Wallet Configurator',
               'create-credentials': 'Credentials',
               'create-did': 'DID',
               'delete-account': 'Delete Account',
               'permissioned-domain': 'Permissioned Domain',
               'account-delegate': 'Delegate Permissions',
               firewall: 'Firewall',
               'sign-transactions': 'Sign Transactions',
               'loan-broker': 'Loan Broker',
               loan: 'Loan',
               vault: 'Vault',
               'send-xrp': 'Send XRP',
               'payment-channel': 'Payment Channel',
               'time-escrow': 'Time Escrow',
               'conditional-escrow': 'Conditional Escrow',
               checks: 'Checks',
               tickets: 'Tickets',
               'create-offer': 'Offers',
               'create-nft': 'Create NFT',
               'nft-offers': 'NFT Offers',
               'create-amm': 'AMM',
               trustlines: 'Trustlines',
               mpt: 'MPT',
               'fund-wallets': 'Fund Test Wallets',
               'create-liquidity': 'Create DEX Liquidity',
               amendments: 'XRPL Amendments',
               'set-hook': 'Set Hook',
               'account-balance-changes': 'Account Changes',
          };
          return labels[route] || this.pageTitle();
     }

     ngOnInit() {
          document.addEventListener('click', this.captureTransactionAction, true);
          this.destroyRef.onDestroy(() => document.removeEventListener('click', this.captureTransactionAction, true));
          this.onViewportResize();
          this.activeRouteUrl.set(this.router.url);
          void this.xrplService.getClient().catch(error => {
               console.error('Failed to establish initial XRPL connection:', error);
          });

          this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
               if (event instanceof NavigationStart) {
                    this.isNavigating.set(true);
               } else if (event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError) {
                    if (event instanceof NavigationEnd) {
                         this.cancelTransactionReview();
                         this.txUiService.clearWalletOperationResult();
                         this.inspectorOpen.set(false);
                         this.mobileInspectorOpen.set(false);
                         this.activeRouteUrl.set(event.urlAfterRedirects);
                    }
                    this.isNavigating.set(false);
               }
          });

          this.router.events
               .pipe(
                    filter(event => event instanceof NavigationEnd),
                    map(() => this.activatedRoute),
                    map(route => {
                         while (route.firstChild) route = route.firstChild;
                         return route;
                    }),
                    mergeMap(route => route.data),
                    takeUntilDestroyed(this.destroyRef)
               )
               .subscribe(data => {
                    if (data?.['title']) {
                         this.pageTitle.set(data['title']);
                         this.titleService.setTitle(data['title']);
                    } else {
                         this.pageTitle.set('XRPL App');
                         this.titleService.setTitle('XRPL App');
                    }
               });
     }

     @HostListener('window:resize')
     onViewportResize(): void {
          const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;
          const changed = this.isMobileViewport() !== isMobile;
          this.isMobileViewport.set(isMobile);
          this.updateDesktopOverlayPosition();
          if (changed && isMobile) {
               this.inspectorOpen.set(false);
               this.mobileInspectorOpen.set(false);
               if (this.walletDrawerPinned()) {
                    this.walletDrawerPinned.set(false);
                    this.walletDrawerOpen.set(false);
                    this.mobileWalletDrawerOpen.set(true);
               } else {
                    this.walletDrawerOpen.set(false);
                    this.mobileWalletDrawerOpen.set(false);
               }
          } else if (changed && this.walletDrawerPinned()) {
               this.mobileWalletDrawerOpen.set(false);
               this.walletDrawerOpen.set(true);
          }
     }

     @HostListener('document:click', ['$event'])
     onDocumentClick(event: MouseEvent): void {
          const target = event.target as HTMLElement;
          const optionRow = target.closest<HTMLElement>('.option-toggle-row');
          const optionHeader = target.closest<HTMLElement>('.option-toggle-row > .options');
          const isInteractiveOption = target.closest('button, input, textarea, select, a, [role="button"]');
          if (optionRow && (optionHeader || target === optionRow) && !isInteractiveOption) {
               optionRow.querySelector<HTMLButtonElement>('.option-toggle-label button')?.click();
          }
          if (target.closest('.account-selector-wallet-drawer')) return;
          if (!target.closest('.account-selector-wrap') && !target.closest('.account-selector-menu') && !target.closest('.mobile-drawer-actions')) {
               this.closeAccountMenu();
          }

          if (target.closest('button, input, select, textarea, a.tooltip-link')) return;

          const summaryItem = target.closest('app-summary-item');
          const closeFlag = summaryItem?.querySelector<HTMLElement>('li[data-close-inspector-on-click="true"]');
          if (!closeFlag) return;

          if (this.isMobileViewport()) {
               this.mobileInspectorOpen.set(false);
          } else {
               this.inspectorOpen.set(false);
          }
     }

     @HostListener('document:keydown.escape')
     onEscapeKey(): void {
          if (this.commandPaletteOpen()) {
               this.closeCommandPalette();
               return;
          }
          this.closeAccountMenu();
          if (this.transactionReviewOpen()) {
               this.cancelTransactionReview();
               return;
          }
          if (this.walletDrawerPinned()) return;
          if (this.isMobileViewport()) {
               this.mobileWalletDrawerOpen.set(false);
               this.mobileInspectorOpen.set(false);
          } else {
               this.walletDrawerOpen.set(false);
               this.inspectorOpen.set(false);
          }
     }

     openNetworkModal() {
          this.networkModalService.openModal();
     }

     isBalanceChangesPage(): boolean {
          const url = this.router.url;
          if (!url) return false; // Add this guard clause
          const isBalance = url === '/account-balance-changes' || url.startsWith('/account-balance-changes');
          return isBalance;
     }

     isSignTransactionsPage(): boolean {
          const url = this.router.url;
          return url === '/sign-transactions' || url.startsWith('/sign-transactions?') || url.startsWith('/sign-transactions/');
     }

     async refreshAllWalletBalances(): Promise<void> {
          if (this.refreshingAllWalletBalancesState()) return;

          const walletCount = this.walletManager.wallets().length;
          this.refreshingAllWalletBalancesState.set(true);
          this.allWalletBalancesRefreshStatus.set(`Refreshing ${walletCount} ${walletCount === 1 ? 'wallet' : 'wallets'}...`);

          try {
               const client = await this.xrplService.getClient();
               await this.walletDataService.refreshWallets(client);
               if (this.accountMenuOpen()) {
                    this.allWalletBalancesRefreshStatus.set(`Refresh complete for ${walletCount} ${walletCount === 1 ? 'wallet' : 'wallets'}`);
               }
               this.toastService.success(`Refreshed ${walletCount} ${walletCount === 1 ? 'wallet' : 'wallets'}.`, AppConstants.TOAST.SUCCESS);
          } catch (error) {
               if (this.accountMenuOpen()) {
                    this.allWalletBalancesRefreshStatus.set('Wallet refresh failed');
               }
               this.toastService.error('Failed to refresh wallets.', AppConstants.TOAST.ERROR);
               console.error('Refresh all wallets failed', error);
          } finally {
               this.refreshingAllWalletBalancesState.set(false);
          }
     }
}

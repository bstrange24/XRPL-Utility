import * as cc from 'five-bells-condition';

const RIPPLE_EPOCH_OFFSET_SECONDS = 946684800;

export function formatEscrowRippleDate(rippleSeconds: number): string {
     const date = new Date((rippleSeconds + RIPPLE_EPOCH_OFFSET_SECONDS) * 1000);
     return new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/New_York',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: 'numeric',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
     }).format(date);
}

export function formatEscrowRemainingTime(totalSeconds: number): string {
     const remaining = Math.max(0, Math.floor(totalSeconds));
     const days = Math.floor(remaining / 86400);
     const hours = Math.floor((remaining % 86400) / 3600);
     const minutes = Math.floor((remaining % 3600) / 60);
     const seconds = remaining % 60;
     const parts: string[] = [];

     if (days) parts.push(`${days}d`);
     if (hours) parts.push(`${hours}h`);
     if (minutes) parts.push(`${minutes}m`);
     if (seconds || parts.length === 0) parts.push(`${seconds}s`);
     return parts.join(' ');
}

export function escrowReadinessError(
     escrow: { FinishAfter?: number; CancelAfter?: number; Condition?: string },
     action: 'finishEscrow' | 'cancelEscrow',
     ledgerTime: number,
     condition: string,
     fulfillment: string,
     wallClockMs: number = Date.now()
): string {
     if (!ledgerTime) return 'Waiting for a validated ledger close time.';
     if (action === 'cancelEscrow') {
          if (!escrow.CancelAfter) return 'This escrow has no Cancel After time and cannot be cancelled.';
          if (ledgerTime <= escrow.CancelAfter) {
               const cancelDate = formatEscrowRippleDate(escrow.CancelAfter);
               const cancelTimeMs = (escrow.CancelAfter + RIPPLE_EPOCH_OFFSET_SECONDS) * 1000;
               const remaining = formatEscrowRemainingTime((cancelTimeMs - wallClockMs) / 1000);
               return `This escrow cannot be cancelled until after its Cancel After time (${cancelDate}). Time remaining: ${remaining}.`;
          }
          return '';
     }
     if (escrow.CancelAfter && ledgerTime > escrow.CancelAfter) return 'This escrow has expired and cannot be finished.';
     if (escrow.FinishAfter && ledgerTime <= escrow.FinishAfter) {
          const finishDate = formatEscrowRippleDate(escrow.FinishAfter);
          const finishTimeMs = (escrow.FinishAfter + RIPPLE_EPOCH_OFFSET_SECONDS) * 1000;
          const remaining = formatEscrowRemainingTime((finishTimeMs - wallClockMs) / 1000);
          return `This escrow cannot be finished until after its Finish After time (${finishDate}). Time remaining: ${remaining}.`;
     }
     if (escrow.Condition) {
          if (!fulfillment.trim()) return 'A fulfillment is required to finish this escrow.';
          if (condition.trim().toUpperCase() !== escrow.Condition.toUpperCase()) return 'The condition must match the selected escrow.';
          if (!/^(?:[0-9a-f]{2})+$/i.test(fulfillment.trim())) return 'Enter a valid hexadecimal fulfillment.';
          try {
               const parsed = cc.fromFulfillmentBinary(Buffer.from(fulfillment.trim(), 'hex'));
               if (parsed.getTypeId() !== 0 || parsed.getConditionBinary().toString('hex').toUpperCase() !== escrow.Condition.toUpperCase()) return 'The fulfillment does not match the escrow condition.';
          } catch {
               return 'Enter a valid PREIMAGE-SHA-256 fulfillment.';
          }
     } else if (condition.trim() || fulfillment.trim()) {
          return 'This escrow does not have a condition.';
     }
     return '';
}

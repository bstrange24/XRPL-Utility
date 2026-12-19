import * as cc from 'five-bells-condition';

export function escrowReadinessError(
     escrow: { FinishAfter?: number; CancelAfter?: number; Condition?: string },
     action: 'finishEscrow' | 'cancelEscrow',
     ledgerTime: number,
     condition: string,
     fulfillment: string
): string {
     if (!ledgerTime) return 'Waiting for a validated ledger close time.';
     if (action === 'cancelEscrow') {
          if (!escrow.CancelAfter) return 'This escrow has no Cancel After time and cannot be cancelled.';
          return ledgerTime <= escrow.CancelAfter ? 'This escrow cannot be cancelled until after its Cancel After time.' : '';
     }
     if (escrow.CancelAfter && ledgerTime > escrow.CancelAfter) return 'This escrow has expired and cannot be finished.';
     if (escrow.FinishAfter && ledgerTime <= escrow.FinishAfter) return 'This escrow cannot be finished until after its Finish After time.';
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

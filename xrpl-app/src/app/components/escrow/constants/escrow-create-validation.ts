export function escrowCreateErrors(input: {
     isConditional: boolean;
     isToken: boolean;
     condition: string;
     finishAfter: number | null;
     cancelAfter: number | null;
}): string[] {
     const errors: string[] = [];
     if (input.isConditional && !input.condition.trim()) errors.push('A condition is required for conditional escrow.');
     if (!input.isConditional && input.finishAfter === null) errors.push('Finish After is required for time-based escrow.');
     if (input.isConditional && input.finishAfter === null && input.cancelAfter === null) errors.push('Set Finish After or Cancel After.');
     if (input.isToken && input.cancelAfter === null) errors.push('Token escrow requires Cancel After.');
     if (input.finishAfter !== null && input.cancelAfter !== null && input.finishAfter >= input.cancelAfter) {
          errors.push('Finish After must be earlier than Cancel After.');
     }
     return errors;
}

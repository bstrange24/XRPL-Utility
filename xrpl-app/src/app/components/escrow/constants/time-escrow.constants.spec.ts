import { ESCROW_CONFIG_TX_DISPLAY_TYPES, ESCROW_TAB, ESCROW_TX_TYPE_MAP, ESCROW_TX_TYPES, ESCROW_VALIDATION_RULES, EscrowTab } from './time-escrow.constants';
import { escrowCreateErrors } from './escrow-create-validation';
import { escrowReadinessError, formatEscrowRemainingTime } from './escrow-readiness';
import * as cc from 'five-bells-condition';

describe('Escrow transaction rules', () => {
     it('requires a finish time for time escrow and a condition for conditional escrow', () => {
          expect(escrowCreateErrors({ isConditional: false, isToken: false, condition: '', finishAfter: null, cancelAfter: 20 })).toContain('Finish After is required for time-based escrow.');
          expect(escrowCreateErrors({ isConditional: true, isToken: false, condition: '', finishAfter: 10, cancelAfter: 20 })).toContain('A condition is required for conditional escrow.');
     });

     it('requires a later cancellation time and token expiration', () => {
          expect(escrowCreateErrors({ isConditional: false, isToken: false, condition: '', finishAfter: 20, cancelAfter: 20 })).toContain('Finish After must be earlier than Cancel After.');
          expect(escrowCreateErrors({ isConditional: false, isToken: true, condition: '', finishAfter: 10, cancelAfter: null })).toContain('Token escrow requires Cancel After.');
     });

     it('uses the ledger close time at finish and cancel boundaries', () => {
          const escrow = { FinishAfter: 10, CancelAfter: 20 };
          expect(escrowReadinessError(escrow, 'finishEscrow', 10, '', '')).toContain('Finish After');
          expect(escrowReadinessError(escrow, 'finishEscrow', 20, '', '')).toBe('');
          expect(escrowReadinessError(escrow, 'finishEscrow', 21, '', '')).toContain('expired');
          expect(escrowReadinessError(escrow, 'cancelEscrow', 20, '', '')).toContain('Cancel After');
          expect(escrowReadinessError(escrow, 'cancelEscrow', 21, '', '')).toBe('');
     });

     it('includes the cancel date and remaining time while cancellation is locked', () => {
          const escrow = { CancelAfter: 860259 };
          const message = escrowReadinessError(escrow, 'cancelEscrow', 859980, '', '');
          expect(message).toContain('Cancel After time');
          expect(message).toContain('Time remaining:');
          expect(formatEscrowRemainingTime(279)).toBe('4m 39s');
     });

     it('includes the finish date and remaining time while finishing is locked', () => {
          const escrow = { FinishAfter: 860259 };
          const message = escrowReadinessError(escrow, 'finishEscrow', 859980, '', '');
          expect(message).toContain('Finish After time');
          expect(message).toContain('Time remaining:');
          expect(formatEscrowRemainingTime(279)).toBe('4m 39s');
     });

     it('requires the matching fulfillment for conditional escrow', () => {
          const fulfillment = new cc.PreimageSha256();
          fulfillment.setPreimage(Buffer.from('example'));
          const condition = fulfillment.getConditionBinary().toString('hex').toUpperCase();
          const serialized = fulfillment.serializeBinary().toString('hex').toUpperCase();
          expect(escrowReadinessError({ Condition: condition }, 'finishEscrow', 10, condition, '')).toContain('fulfillment');
          expect(escrowReadinessError({ Condition: condition }, 'finishEscrow', 10, condition, serialized)).toBe('');
     });
});

describe('Escrow Constants', () => {
     describe('ESCROW_TAB', () => {
          it('should have exactly 3 tab values', () => {
               expect(ESCROW_TAB.length).toBe(3);
          });

          it('should contain createEscrow', () => {
               expect(ESCROW_TAB).toContain('createEscrow');
          });

          it('should contain finishEscrow', () => {
               expect(ESCROW_TAB).toContain('finishEscrow');
          });

          it('should contain cancelEscrow', () => {
               expect(ESCROW_TAB).toContain('cancelEscrow');
          });

          it('should have values in correct order', () => {
               expect(ESCROW_TAB[0]).toBe('createEscrow');
               expect(ESCROW_TAB[1]).toBe('finishEscrow');
               expect(ESCROW_TAB[2]).toBe('cancelEscrow');
          });

          it('should be readonly (as const)', () => {
               expect(ESCROW_TAB).toEqual(['createEscrow', 'finishEscrow', 'cancelEscrow']);
          });
     });

     describe('EscrowTab type', () => {
          it('should allow valid tab values', () => {
               const validTabs: EscrowTab[] = ['createEscrow', 'finishEscrow', 'cancelEscrow'];
               validTabs.forEach(tab => {
                    expect(ESCROW_TAB).toContain(tab);
               });
          });

          it('should not allow invalid tab values in TypeScript', () => {
               // Compile-time check (runtime assertion for test visibility)
               const validTab: EscrowTab = 'createEscrow';
               expect(validTab).toBe('createEscrow');
          });
     });

     describe('ESCROW_TX_TYPE_MAP', () => {
          it('should map createEscrow to createEscrow', () => {
               expect(ESCROW_TX_TYPE_MAP.createEscrow).toBe('createEscrow');
          });

          it('should map finishEscrow to finishEscrow', () => {
               expect(ESCROW_TX_TYPE_MAP.finishEscrow).toBe('finishEscrow');
          });

          it('should map cancelEscrow to cancelEscrow', () => {
               expect(ESCROW_TX_TYPE_MAP.cancelEscrow).toBe('cancelEscrow');
          });

          it('should have exactly 3 keys', () => {
               expect(Object.keys(ESCROW_TX_TYPE_MAP).length).toBe(3);
          });

          it('should have all required keys', () => {
               expect(Object.keys(ESCROW_TX_TYPE_MAP)).toEqual(jasmine.arrayContaining(['createEscrow', 'finishEscrow', 'cancelEscrow']));
          });
     });

     describe('ESCROW_TX_TYPES', () => {
          it('should have CREATE property set to createEscrow', () => {
               expect(ESCROW_TX_TYPES.CREATE).toBe('createEscrow');
          });

          it('should have FINISH property set to finishEscrow', () => {
               expect(ESCROW_TX_TYPES.FINISH).toBe('finishEscrow');
          });

          it('should have CANCEL property set to cancelEscrow', () => {
               expect(ESCROW_TX_TYPES.CANCEL).toBe('cancelEscrow');
          });

          it('should have exactly 3 properties', () => {
               expect(Object.keys(ESCROW_TX_TYPES).length).toBe(3);
          });

          it('should be readonly', () => {
               expect(ESCROW_TX_TYPES).toEqual({
                    CREATE: 'createEscrow',
                    FINISH: 'finishEscrow',
                    CANCEL: 'cancelEscrow',
               });
          });

          it('should have values matching ESCROW_TAB', () => {
               const values = Object.values(ESCROW_TX_TYPES);
               expect(values).toEqual(jasmine.arrayContaining([...ESCROW_TAB]));
          });
     });

     describe('ESCROW_CONFIG_TX_DISPLAY_TYPES', () => {
          it('should have CREATE property set to createEscrow', () => {
               expect(ESCROW_CONFIG_TX_DISPLAY_TYPES.CREATE).toBe('createEscrow');
          });

          it('should have FINISH property set to finishEscrow', () => {
               expect(ESCROW_CONFIG_TX_DISPLAY_TYPES.FINISH).toBe('finishEscrow');
          });

          it('should have CANCEL property set to cancelEscrow', () => {
               expect(ESCROW_CONFIG_TX_DISPLAY_TYPES.CANCEL).toBe('cancelEscrow');
          });

          it('should have exactly 3 properties', () => {
               expect(Object.keys(ESCROW_CONFIG_TX_DISPLAY_TYPES).length).toBe(3);
          });

          it('should be readonly', () => {
               expect(ESCROW_CONFIG_TX_DISPLAY_TYPES).toEqual({
                    CREATE: 'createEscrow',
                    FINISH: 'finishEscrow',
                    CANCEL: 'cancelEscrow',
               });
          });

          it('should match ESCROW_TX_TYPES values', () => {
               expect(ESCROW_CONFIG_TX_DISPLAY_TYPES).toEqual(ESCROW_TX_TYPES);
          });
     });

     describe('EscrowTxType type', () => {
          it('should allow valid escrow transaction types', () => {
               const validTypes: Array<'createEscrow' | 'finishEscrow' | 'cancelEscrow'> = ['createEscrow', 'finishEscrow', 'cancelEscrow'];
               validTypes.forEach(type => {
                    expect(Object.values(ESCROW_TX_TYPES)).toContain(type);
               });
          });
     });

     describe('EscrowConfigTxDisplayType type', () => {
          it('should allow valid display types', () => {
               const validTypes: Array<'createEscrow' | 'finishEscrow' | 'cancelEscrow'> = ['createEscrow', 'finishEscrow', 'cancelEscrow'];
               validTypes.forEach(type => {
                    expect(Object.values(ESCROW_CONFIG_TX_DISPLAY_TYPES)).toContain(type);
               });
          });
     });

     describe('ESCROW_VALIDATION_RULES', () => {
          it('should have validation rule for CREATE', () => {
               expect(ESCROW_VALIDATION_RULES[ESCROW_TX_TYPES.CREATE]).toBe('CreateEscrow');
          });

          it('should have validation rule for FINISH', () => {
               expect(ESCROW_VALIDATION_RULES[ESCROW_TX_TYPES.FINISH]).toBe('FinishEscrow');
          });

          it('should have validation rule for CANCEL', () => {
               expect(ESCROW_VALIDATION_RULES[ESCROW_TX_TYPES.CANCEL]).toBe('CancelEscrow');
          });

          it('should have exactly 3 rules', () => {
               expect(Object.keys(ESCROW_VALIDATION_RULES).length).toBe(3);
          });

          it('should use ESCROW_TX_TYPES values as keys', () => {
               const keys = Object.keys(ESCROW_VALIDATION_RULES);
               const expectedKeys = Object.values(ESCROW_TX_TYPES);
               expect(keys).toEqual(jasmine.arrayContaining(expectedKeys));
          });

          it('should have validation rule names matching pattern', () => {
               expect(ESCROW_VALIDATION_RULES.createEscrow).toBe('CreateEscrow');
               expect(ESCROW_VALIDATION_RULES.finishEscrow).toBe('FinishEscrow');
               expect(ESCROW_VALIDATION_RULES.cancelEscrow).toBe('CancelEscrow');
          });

          it('should be readonly', () => {
               expect(ESCROW_VALIDATION_RULES).toEqual({
                    createEscrow: 'CreateEscrow',
                    finishEscrow: 'FinishEscrow',
                    cancelEscrow: 'CancelEscrow',
               });
          });
     });

     describe('Cross-reference consistency', () => {
          it('should have consistent values across all constants', () => {
               const tabValues = [...ESCROW_TAB];
               const txTypeMapValues = Object.values(ESCROW_TX_TYPE_MAP);
               const txTypesValues = Object.values(ESCROW_TX_TYPES);
               const configDisplayValues = Object.values(ESCROW_CONFIG_TX_DISPLAY_TYPES);
               const validationRulesKeys = Object.keys(ESCROW_VALIDATION_RULES);

               expect(tabValues).toEqual(jasmine.arrayContaining(txTypeMapValues));
               expect(tabValues).toEqual(jasmine.arrayContaining(txTypesValues));
               expect(tabValues).toEqual(jasmine.arrayContaining(configDisplayValues));
               expect(tabValues).toEqual(jasmine.arrayContaining(validationRulesKeys));
          });

          it('should use same string literals across all constants', () => {
               const expectedValues = ['createEscrow', 'finishEscrow', 'cancelEscrow'] as const;

               expect(ESCROW_TAB).toEqual(expectedValues);
               expect(Object.values(ESCROW_TX_TYPE_MAP)).toEqual(expectedValues);
               expect(Object.values(ESCROW_TX_TYPES)).toEqual(expectedValues);
               expect(Object.values(ESCROW_CONFIG_TX_DISPLAY_TYPES)).toEqual(expectedValues);
               expect(Object.keys(ESCROW_VALIDATION_RULES)).toEqual(expectedValues);
          });
     });

     describe('Type exports', () => {
          it('should have EscrowTab type that matches ESCROW_TAB values', () => {
               const tab: EscrowTab = 'createEscrow';
               expect(ESCROW_TAB.includes(tab)).toBeTrue();
          });

          it('should have EscrowTxType that matches ESCROW_TX_TYPES values', () => {
               const validTypes = ['createEscrow', 'finishEscrow', 'cancelEscrow'] as const;
               validTypes.forEach(type => {
                    expect(Object.values(ESCROW_TX_TYPES)).toContain(type);
               });
          });
     });
});

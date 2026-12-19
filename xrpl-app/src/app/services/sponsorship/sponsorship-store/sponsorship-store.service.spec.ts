import { TestBed } from '@angular/core/testing';
import { SIGNATURE_REQUIREMENT, SPONSORSHIP_ROLE, SPONSORSHIP_TRANSFER_ACTION } from '../../../components/account-sponsorship/constants/sponsorship.constants';
import { SponsorshipStoreService } from './sponsorship-store.service';

describe('SponsorshipStoreService', () => {
     let service: InstanceType<typeof SponsorshipStoreService>;

     beforeEach(() => {
          TestBed.configureTestingModule({ providers: [SponsorshipStoreService] });
          service = TestBed.inject(SponsorshipStoreService);
     });

     it('starts with the sponsorship form defaults', () => {
          expect(service.getFormState()).toEqual({
               counterpartyAddress: '',
               sponsorshipRole: SPONSORSHIP_ROLE.SPONSOR,
               feeBudgetDeltaXrp: '',
               maxFeeXrp: '',
               ownerCountDelta: '',
               feeSignatureRequirement: SIGNATURE_REQUIREMENT.UNCHANGED,
               reserveSignatureRequirement: SIGNATURE_REQUIREMENT.UNCHANGED,
               deleteSponsorship: false,
               transferAction: SPONSORSHIP_TRANSFER_ACTION.END,
               transferSponsee: '',
               objectId: '',
               newSponsorAddress: '',
               signedTransactionInput: '',
          });
     });

     it('sets fields and resets only the form state', () => {
          service.setField('isLedgerLoading', true);
          service.setField('ledgerObjects', [{ LedgerEntryType: 'Sponsorship' } as any]);
          service.setFormField('counterpartyAddress', 'rCounterparty');
          service.setFormField('ownerCountDelta', '2');
          expect(service.getFormState().counterpartyAddress).toBe('rCounterparty');
          expect(service.isLedgerLoading()).toBeTrue();
          expect(service.ledgerObjects().length).toBe(1);

          service.resetForm();
          expect(service.counterpartyAddress()).toBe('');
          expect(service.ownerCountDelta()).toBe('');
          expect(service.isLedgerLoading()).toBeTrue();
          expect(service.ledgerObjects().length).toBe(1);
     });

     it('clears signed and co-sign state independently', () => {
          service.setField('signedTransactionJson', '{"tx":1}');
          service.setField('signedTransactionBlob', 'blob');
          service.setField('signingHash', 'hash');
          service.setField('signedTransactionInput', 'input');

          service.clearSignedTransaction();
          expect(service.signedTransactionJson()).toBe('');
          expect(service.signedTransactionBlob()).toBe('');
          expect(service.signingHash()).toBe('');
          expect(service.signedTransactionInput()).toBe('input');

          service.setField('signedTransactionJson', '{"tx":2}');
          service.setField('signedTransactionBlob', 'blob2');
          service.setField('signingHash', 'hash2');
          service.setField('signedTransactionInput', 'input2');
          service.clearCosignTransaction();
          expect(service.signedTransactionInput()).toBe('');
          expect(service.signedTransactionJson()).toBe('');
          expect(service.signedTransactionBlob()).toBe('');
          expect(service.signingHash()).toBe('');
     });

     it('stores and resets co-sign validation reference state', () => {
          service.setField('cosignReferenceFee', '12');
          service.setField('cosignValidationError', 'Invalid transaction');
          expect(service.cosignReferenceFee()).toBe('12');
          expect(service.cosignValidationError()).toBe('Invalid transaction');

          service.clearCosignTransaction();
          expect(service.cosignReferenceFee()).toBe('');
          expect(service.cosignValidationError()).toBe('');
     });
});

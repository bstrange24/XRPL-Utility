import { TestBed } from '@angular/core/testing';
import * as xrpl from 'xrpl';
import { SIGNATURE_REQUIREMENT, SPONSORSHIP_ROLE, SPONSORSHIP_TRANSFER_ACTION } from '../../../components/account-sponsorship/constants/sponsorship.constants';
import { SponsorshipFormState } from '../../../components/account-sponsorship/constants/sponsorship.types';
import { SponsorshipTransactionBuilderService } from './sponsorship-transaction-builder.service';

describe('SponsorshipTransactionBuilderService', () => {
     let service: SponsorshipTransactionBuilderService;
     const account = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
     const counterparty = 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH';
     const sponsor = 'rPEPPER7kfTD9w2To4CQk6UCfuHM9c6GDY';
     const baseForm = (): SponsorshipFormState => ({
          counterpartyAddress: counterparty,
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
          newSponsorAddress: sponsor,
          signedTransactionInput: '',
     });

     beforeEach(() => {
          TestBed.configureTestingModule({ providers: [SponsorshipTransactionBuilderService] });
          service = TestBed.inject(SponsorshipTransactionBuilderService);
     });

     it('validates account addresses and self-sponsorship', () => {
          expect(() => service.buildSponsorshipSet('bad', baseForm())).toThrow();
          expect(() => service.buildSponsorshipSet(account, { ...baseForm(), counterpartyAddress: 'bad' })).toThrow();
          expect(() => service.buildSponsorshipSet(account, { ...baseForm(), counterpartyAddress: account })).toThrowError('An account cannot sponsor itself.');
     });

     it('builds delete and fee-budget sponsorship transactions', () => {
          const deleted = service.buildSponsorshipSet(account, { ...baseForm(), deleteSponsorship: true });
          expect(deleted.TransactionType).toBe('SponsorshipSet');
          expect(deleted.Flags).toBe(xrpl.SponsorshipSetFlags.tfDeleteObject);

          const set = service.buildSponsorshipSet(account, { ...baseForm(), feeBudgetDeltaXrp: '1.25', maxFeeXrp: '0.5', feeSignatureRequirement: SIGNATURE_REQUIREMENT.REQUIRED });
          expect(set.FeeAmountDelta).toBe('1250000');
          expect(set.MaxFee).toBe('500000');
          expect(set.Flags).toBe(xrpl.SponsorshipSetFlags.tfSponsorshipSetRequireSignForFee);
     });

     it('allows any one valid sponsorship modification', () => {
          const maxFeeOnly = service.buildSponsorshipSet(account, { ...baseForm(), maxFeeXrp: '0' });
          expect(maxFeeOnly.MaxFee).toBe('0');

          const ownerCountOnly = service.buildSponsorshipSet(account, { ...baseForm(), ownerCountDelta: '-1' });
          expect(ownerCountOnly.RemainingOwnerCountDelta).toBe(-1);

          const feeSignatureOnly = service.buildSponsorshipSet(account, { ...baseForm(), feeSignatureRequirement: SIGNATURE_REQUIREMENT.REQUIRED });
          expect(feeSignatureOnly.Flags).toBe(xrpl.SponsorshipSetFlags.tfSponsorshipSetRequireSignForFee);
     });

     it('supports sponsee counterparty, owner changes, and signature clearing', () => {
          const deleteSet = service.buildSponsorshipSet(account, {
               ...baseForm(),
               sponsorshipRole: SPONSORSHIP_ROLE.SPONSEE,
               deleteSponsorship: true,
          });
          expect(deleteSet.CounterpartySponsor).toBe(counterparty);

          const set = service.buildSponsorshipSet(account, {
               ...baseForm(),
               ownerCountDelta: '-2',
               feeSignatureRequirement: SIGNATURE_REQUIREMENT.NOT_REQUIRED,
               reserveSignatureRequirement: SIGNATURE_REQUIREMENT.REQUIRED,
          });
          expect(set.RemainingOwnerCountDelta).toBe(-2);
          expect(set.Flags).toBe(xrpl.SponsorshipSetFlags.tfSponsorshipClearRequireSignForFee | xrpl.SponsorshipSetFlags.tfSponsorshipSetRequireSignForReserve);
     });

     it('rejects invalid sponsorship-set values', () => {
          expect(() => service.buildSponsorshipSet(account, baseForm())).toThrowError('Choose a budget or signature requirement to update.');
          expect(() => service.buildSponsorshipSet(account, { ...baseForm(), feeBudgetDeltaXrp: '0' })).toThrowError('Fee budget delta must not be zero.');
          expect(() => service.buildSponsorshipSet(account, { ...baseForm(), maxFeeXrp: '-1' })).toThrowError('Maximum fee cannot be negative.');
          expect(() => service.buildSponsorshipSet(account, { ...baseForm(), ownerCountDelta: '1.5' })).toThrowError('Reserve budget change must be a non-zero whole number.');
          expect(() => service.buildSponsorshipSet(account, { ...baseForm(), sponsorshipRole: SPONSORSHIP_ROLE.SPONSEE, feeBudgetDeltaXrp: '1' })).toThrowError('Only the sponsor can create or update a sponsorship.');
          expect(() => service.buildSponsorshipSet(account, { ...baseForm(), feeBudgetDeltaXrp: '1.1234567' })).toThrowError('Enter an XRP amount with no more than six decimal places.');
     });

     it('builds end, create, and reassign transfers', () => {
          const end = service.buildSponsorshipTransfer(account, { ...baseForm(), transferAction: SPONSORSHIP_TRANSFER_ACTION.END });
          expect(end.Flags).toBe(xrpl.SponsorshipTransferFlags.tfSponsorshipEnd);

          const endBySponsee = service.buildSponsorshipTransfer(account, { ...baseForm(), transferAction: SPONSORSHIP_TRANSFER_ACTION.END, transferSponsee: counterparty });
          expect(endBySponsee.Sponsee).toBe(counterparty);

          const create = service.buildSponsorshipTransfer(account, { ...baseForm(), transferAction: SPONSORSHIP_TRANSFER_ACTION.CREATE, objectId: 'A'.repeat(64) });
          expect(create.Flags).toBe(xrpl.SponsorshipTransferFlags.tfSponsorshipCreate);
          expect(create.ObjectID).toBe('A'.repeat(64));
          expect(create.Sponsor).toBe(sponsor);
          expect(create.SponsorFlags).toBe(xrpl.SponsorFlags.spfSponsorReserve);

          const reassign = service.buildSponsorshipTransfer(account, { ...baseForm(), transferAction: SPONSORSHIP_TRANSFER_ACTION.REASSIGN });
          expect(reassign.Flags).toBe(xrpl.SponsorshipTransferFlags.tfSponsorshipReassign);
     });

     it('rejects invalid transfer values', () => {
          expect(() => service.buildSponsorshipTransfer('bad', baseForm())).toThrow();
          expect(() => service.buildSponsorshipTransfer(account, { ...baseForm(), objectId: 'bad' })).toThrow();
          expect(() => service.buildSponsorshipTransfer(account, { ...baseForm(), transferAction: SPONSORSHIP_TRANSFER_ACTION.END, transferSponsee: account })).toThrow();
          expect(() => service.buildSponsorshipTransfer(account, { ...baseForm(), transferAction: SPONSORSHIP_TRANSFER_ACTION.CREATE, newSponsorAddress: 'bad' })).toThrow();
          expect(() => service.buildSponsorshipTransfer(account, { ...baseForm(), transferAction: SPONSORSHIP_TRANSFER_ACTION.REASSIGN, newSponsorAddress: account })).toThrow();
     });

     it('parses sponsor co-sign input', () => {
          expect(() => service.parseSponsorSignInput('')).toThrow();
          expect(service.parseSponsorSignInput('tx_blob')).toBe('tx_blob');
          const tx = service.parseSponsorSignInput(`{"TransactionType":"Payment","Account":"${account}"}`);
          expect((tx as xrpl.Transaction).TransactionType).toBe('Payment');
          expect(() => service.parseSponsorSignInput('{}')).toThrow();
          expect(() => service.parseSponsorSignInput('{bad')).toThrowError(SyntaxError);
     });
});

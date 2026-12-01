import { Injectable } from '@angular/core';
import * as xrpl from 'xrpl';

import { SIGNATURE_REQUIREMENT, SPONSORSHIP_ROLE, SPONSORSHIP_TRANSFER_ACTION } from '../../../components/account-sponsorship/constants/sponsorship.constants';
import { SponsorshipFormState } from '../../../components/account-sponsorship/constants/sponsorship.types';

@Injectable({ providedIn: 'root' })
export class SponsorshipTransactionBuilderService {
     buildSponsorshipSet(account: string, form: SponsorshipFormState): xrpl.SponsorshipSet {
          const counterparty = form.counterpartyAddress.trim();
          if (!xrpl.isValidAddress(account) || !xrpl.isValidAddress(counterparty)) throw new Error('Enter valid sponsor and sponsee account addresses.');
          if (account === counterparty) throw new Error('An account cannot sponsor itself.');

          const tx: xrpl.SponsorshipSet = {
               TransactionType: 'SponsorshipSet',
               Account: account,
               ...(form.sponsorshipRole === SPONSORSHIP_ROLE.SPONSOR ? { Sponsee: counterparty } : { CounterpartySponsor: counterparty }),
          };

          if (form.deleteSponsorship) {
               tx.Flags = xrpl.SponsorshipSetFlags.tfDeleteObject;
               return tx;
          }

          if (form.sponsorshipRole === SPONSORSHIP_ROLE.SPONSEE) throw new Error('Only the sponsor can create or update a sponsorship.');

          let requestedModification = false;
          if (form.feeBudgetDeltaXrp.trim()) {
               tx.FeeAmountDelta = this.toDrops(form.feeBudgetDeltaXrp);
               if (tx.FeeAmountDelta === '0') throw new Error('Fee budget delta must not be zero.');
               requestedModification = true;
          }

          if (form.maxFeeXrp.trim()) {
               tx.MaxFee = this.toDrops(form.maxFeeXrp);
               if (BigInt(tx.MaxFee) < 0n) throw new Error('Maximum fee cannot be negative.');
               requestedModification = true;
          }

          if (form.ownerCountDelta.trim()) {
               const delta = Number(form.ownerCountDelta);
               if (!Number.isInteger(delta) || delta === 0) throw new Error('Reserve budget change must be a non-zero whole number.');
               tx.RemainingOwnerCountDelta = delta;
               requestedModification = true;
          }

          const flags =
               this.getRequirementFlag(form.feeSignatureRequirement, xrpl.SponsorshipSetFlags.tfSponsorshipSetRequireSignForFee, xrpl.SponsorshipSetFlags.tfSponsorshipClearRequireSignForFee) |
               this.getRequirementFlag(form.reserveSignatureRequirement, xrpl.SponsorshipSetFlags.tfSponsorshipSetRequireSignForReserve, xrpl.SponsorshipSetFlags.tfSponsorshipClearRequireSignForReserve);
          if (flags) {
               tx.Flags = flags;
               requestedModification = true;
          }

          if (!requestedModification) throw new Error('Choose a budget or signature requirement to update.');
          return tx;
     }

     buildSponsorshipTransfer(account: string, form: SponsorshipFormState): xrpl.SponsorshipTransfer {
          if (!xrpl.isValidAddress(account)) throw new Error('Select a valid account wallet.');
          if (form.objectId.trim() && !/^[A-Fa-f0-9]{64}$/.test(form.objectId.trim())) throw new Error('Object ID must be a 64-character hexadecimal ledger index.');

          const flags = {
               [SPONSORSHIP_TRANSFER_ACTION.END]: xrpl.SponsorshipTransferFlags.tfSponsorshipEnd,
               [SPONSORSHIP_TRANSFER_ACTION.CREATE]: xrpl.SponsorshipTransferFlags.tfSponsorshipCreate,
               [SPONSORSHIP_TRANSFER_ACTION.REASSIGN]: xrpl.SponsorshipTransferFlags.tfSponsorshipReassign,
          }[form.transferAction];

          const tx: xrpl.SponsorshipTransfer = {
               TransactionType: 'SponsorshipTransfer',
               Account: account,
               Flags: flags,
               ...(form.objectId.trim() ? { ObjectID: form.objectId.trim().toUpperCase() } : {}),
          };

          if (form.transferAction === SPONSORSHIP_TRANSFER_ACTION.END) {
               if (form.transferSponsee.trim()) {
                    if (!xrpl.isValidAddress(form.transferSponsee.trim()) || form.transferSponsee.trim() === account) {
                         throw new Error('Enter the sponsored account address. It must differ from the selected wallet.');
                    }
                    tx.Sponsee = form.transferSponsee.trim();
               }
               return tx;
          }

          const sponsor = form.newSponsorAddress.trim();
          if (!xrpl.isValidAddress(sponsor)) throw new Error('Enter the new sponsor account address.');
          if (sponsor === account) throw new Error('An account cannot sponsor itself.');
          tx.Sponsor = sponsor;
          tx.SponsorFlags = xrpl.SponsorFlags.spfSponsorReserve;
          return tx;
     }

     parseSponsorSignInput(input: string): xrpl.Transaction | string {
          const value = input.trim();
          if (!value) throw new Error('Paste a transaction signed by its submitting account.');
          if (!value.startsWith('{')) return value;

          const parsed: unknown = JSON.parse(value);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !('TransactionType' in parsed) || typeof parsed.TransactionType !== 'string' || !('Account' in parsed) || typeof parsed.Account !== 'string') {
               throw new Error('Transaction JSON must include a transaction type and submitting account.');
          }
          return parsed as xrpl.Transaction;
     }

     private getRequirementFlag(value: SponsorshipFormState['feeSignatureRequirement'], setFlag: number, clearFlag: number): number {
          if (value === SIGNATURE_REQUIREMENT.REQUIRED) return setFlag;
          if (value === SIGNATURE_REQUIREMENT.NOT_REQUIRED) return clearFlag;
          return 0;
     }

     private toDrops(value: string): string {
          const normalized = value.trim();
          if (!/^-?\d+(\.\d{1,6})?$/.test(normalized)) throw new Error('Enter an XRP amount with no more than six decimal places.');
          const negative = normalized.startsWith('-');
          const [whole, fraction = ''] = normalized.replace(/^-/, '').split('.');
          const drops = BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, '0') || '0');
          return `${negative && drops !== 0n ? '-' : ''}${drops}`;
     }
}

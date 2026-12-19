import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import * as xrpl from 'xrpl';

import { SIGNATURE_REQUIREMENT, SPONSORSHIP_ROLE, SPONSORSHIP_TRANSFER_ACTION } from '../../../components/account-sponsorship/constants/sponsorship.constants';
import { SponsorshipFormState, SponsorshipLedgerState } from '../../../components/account-sponsorship/constants/sponsorship.types';

export interface SponsorshipState extends SponsorshipFormState, SponsorshipLedgerState {
     isLedgerLoading: boolean;
     accountObjects: xrpl.AccountObject[];
     signedTransactionJson: string;
     signedTransactionBlob: string;
     signingHash: string;
     cosignValidationError: string;
     cosignReferenceFee: string;
}

const initialFormState = (): SponsorshipFormState => ({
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

const createInitialState = (): SponsorshipState => ({
     ...initialFormState(),
     ledgerObjects: [],
     accountSponsor: null,
     isLedgerLoading: false,
     accountObjects: [],
     signedTransactionJson: '',
     signedTransactionBlob: '',
     signingHash: '',
     cosignValidationError: '',
     cosignReferenceFee: '',
});

export const SponsorshipStoreService = signalStore(
     { providedIn: 'root' },
     withState(createInitialState),
     withMethods(store => ({
          setField<K extends keyof SponsorshipState>(field: K, value: SponsorshipState[K]): void {
               patchState(store, { [field]: value });
          },
          setFormField<K extends keyof SponsorshipFormState>(field: K, value: SponsorshipFormState[K]): void {
               patchState(store, { [field]: value });
          },
          resetForm(): void {
               patchState(store, initialFormState());
          },
          getFormState(): SponsorshipFormState {
               return {
                    counterpartyAddress: store.counterpartyAddress(),
                    sponsorshipRole: store.sponsorshipRole(),
                    feeBudgetDeltaXrp: store.feeBudgetDeltaXrp(),
                    maxFeeXrp: store.maxFeeXrp(),
                    ownerCountDelta: store.ownerCountDelta(),
                    feeSignatureRequirement: store.feeSignatureRequirement(),
                    reserveSignatureRequirement: store.reserveSignatureRequirement(),
                    deleteSponsorship: store.deleteSponsorship(),
                    transferAction: store.transferAction(),
                    transferSponsee: store.transferSponsee(),
                    objectId: store.objectId(),
                    newSponsorAddress: store.newSponsorAddress(),
                    signedTransactionInput: store.signedTransactionInput(),
               };
          },
          clearSignedTransaction(): void {
               patchState(store, { signedTransactionJson: '', signedTransactionBlob: '', signingHash: '', cosignValidationError: '' });
          },
          clearCosignTransaction(): void {
               patchState(store, {
                    signedTransactionInput: '',
                    signedTransactionJson: '',
                    signedTransactionBlob: '',
                    signingHash: '',
                    cosignValidationError: '',
                    cosignReferenceFee: '',
               });
          },
     }))
);

import * as xrpl from 'xrpl';

import { SignatureRequirement, SponsorshipRole, SponsorshipTransferAction } from './sponsorship.constants';

export interface SponsorshipFormState {
     counterpartyAddress: string;
     sponsorshipRole: SponsorshipRole;
     feeBudgetDeltaXrp: string;
     maxFeeXrp: string;
     ownerCountDelta: string;
     feeSignatureRequirement: SignatureRequirement;
     reserveSignatureRequirement: SignatureRequirement;
     deleteSponsorship: boolean;
     transferAction: SponsorshipTransferAction;
     transferSponsee: string;
     objectId: string;
     newSponsorAddress: string;
     signedTransactionInput: string;
}

export interface SponsorshipLedgerState {
     ledgerObjects: xrpl.AccountObject[];
     accountSponsor: string | null;
}

export interface SponsorshipExecutionResult {
     success: boolean;
     error?: string;
     hash?: string;
     simulated?: boolean;
     partialSignedTxBlob?: string;
     partialSignedTxHash?: string;
     needsSponsorSignature?: boolean;
     client?: xrpl.Client;
     wallet?: xrpl.Wallet;
     relatedAccount?: string;
}

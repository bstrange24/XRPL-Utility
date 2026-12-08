export const SPONSORSHIP_TAB = ['manage', 'delete', 'transfer', 'cosign', 'ledger'] as const;
export type SponsorshipTab = (typeof SPONSORSHIP_TAB)[number];

export const SPONSORSHIP_TRANSFER_ACTION = {
     END: 'end',
     CREATE: 'create',
     REASSIGN: 'reassign',
} as const;

export type SponsorshipTransferAction = (typeof SPONSORSHIP_TRANSFER_ACTION)[keyof typeof SPONSORSHIP_TRANSFER_ACTION];

export const SPONSORSHIP_ROLE = {
     SPONSOR: 'sponsor',
     SPONSEE: 'sponsee',
} as const;

export type SponsorshipRole = (typeof SPONSORSHIP_ROLE)[keyof typeof SPONSORSHIP_ROLE];

export const SIGNATURE_REQUIREMENT = {
     UNCHANGED: 'unchanged',
     REQUIRED: 'required',
     NOT_REQUIRED: 'not-required',
} as const;

export type SignatureRequirement = (typeof SIGNATURE_REQUIREMENT)[keyof typeof SIGNATURE_REQUIREMENT];

export const SPONSORSHIP_FIELD_HELPERS = {
     accountRole: ['Choose whether the selected account is the sponsor or the sponsee.', 'Select the other account in the relationship so the correct sponsorship side can be deleted.'],
     counterparty: ['Enter the other account in the sponsorship relationship.', 'When the selected account is the sponsor, this is the sponsee address; when it is the sponsee, this is the sponsor address.'],
     deleteRelationship: ['Deleting the relationship returns any remaining fee budget to the sponsor.', 'Existing sponsored accounts and ledger objects are not changed by deleting the prefunded relationship.'],
     feeBudget: ['A positive delta adds XRP to the sponsorship fee budget; a negative delta removes available budget.', 'Leave this blank to keep the current budget unchanged.'],
     maxFee: ['Set the maximum fee, in XRP, that the sponsor will cover for an individual transaction.', 'Leave blank to keep the current limit; enter 0 to clear it.'],
     reserveAllowance: ['Change how many future owner reserves the sponsor will cover.', 'Use a positive whole number to add allowance or a negative whole number to release allowance.'],
     feeSignature: ['Controls co-signing for transactions that use the prefunded fee budget.', 'Use Fee budget change with a positive XRP amount to create or increase fee sponsorship; a fee Sponsorship ledger entry is not reserve sponsorship.'],
     reserveSignature: ['Controls co-signing for transactions that use sponsored account or ledger-object reserves.', 'Use Reserve allowance change with a positive owner-count amount to create reserve coverage. Use Transfer Reserve to create, reassign, or end reserve sponsorship for an account or object.'],
     transferAction: ['End existing sponsorship, create sponsorship for an unsponsored account or object, or reassign sponsorship to another sponsor.', 'Account-level create and reassign operations require signatures from the submitting account and the new sponsor.'],
     objectId: ['Leave blank to transfer sponsorship for an account.', 'Enter the 64-character ledger index to transfer sponsorship for a supported ledger object.'],
     sponsee: ['When the sponsor ends account-level sponsorship, enter the sponsee address.', 'Leave blank when the selected account is the sponsee ending its own sponsorship.'],
     newSponsor: ['Choose a locally available wallet to act as the new sponsor.', 'For account-level transfers, the selected sponsor wallet adds the required co-signature.'],
     cosignTransaction: ['Paste transaction JSON or a transaction blob already signed by its submitting account.', 'The transaction must include Sponsor and SponsorFlags. This step adds the sponsor signature but does not submit the transaction.'],
     signedBlob: ['Share this sponsor-signed transaction blob with the submitting account so it can submit the completed transaction.'],
     ledger: ['This view lists sponsorship relationship objects and ledger entries with sponsorship fields for the selected account.', 'Use Refresh ledger data to query the connected ledger again.'],
};

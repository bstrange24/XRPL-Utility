export const AMM_TX_TYPES = {
     CREATE_AMM: 'createAMM',
     DEPOSIT_TO_AMM: 'depositToAMM',
     WITHDRAWL_FROM_AMM: 'withdrawalFromAMM',
     CLAWBACK: 'clawbackFromAMM',
     SWAP: 'swapViaAMM',
     VOTE: 'voteAMM',
     BID: 'bidAMM',
     DELETE: 'deleteAMM',
} as const;

export const AMM_CONFIG_TX_DISPLAY_TYPES = {
     CREATE_AMM: 'createAMM',
     DEPOSIT_TO_AMM: 'depositToAMM',
     WITHDRAWL_FROM_AMM: 'withdrawalFromAMM',
     CLAWBACK: 'clawbackFromAMM',
     SWAP: 'swapViaAMM',
     VOTE: 'voteAMM',
     BID: 'bidAMM',
     DELETE: 'deleteAMM',
};

export type AmmTxTypes = (typeof AMM_TX_TYPES)[keyof typeof AMM_TX_TYPES];
export type AmmConfigTxDisplayType = (typeof AMM_CONFIG_TX_DISPLAY_TYPES)[keyof typeof AMM_CONFIG_TX_DISPLAY_TYPES];

export const AMM_VALIDATION_RULES: Record<AmmTxTypes, string> = {
     [AMM_TX_TYPES.CREATE_AMM]: 'CreateAMM',
     [AMM_TX_TYPES.DEPOSIT_TO_AMM]: 'DepositToAMM',
     [AMM_TX_TYPES.WITHDRAWL_FROM_AMM]: 'WithdrawalFromAMM',
     [AMM_TX_TYPES.CLAWBACK]: 'ClawbackAMM',
     [AMM_TX_TYPES.SWAP]: 'SwapViaAMM',
     [AMM_TX_TYPES.VOTE]: 'VoteAMM',
     [AMM_TX_TYPES.BID]: 'BidAMM',
     [AMM_TX_TYPES.DELETE]: 'DeleteAMM',
} as const;

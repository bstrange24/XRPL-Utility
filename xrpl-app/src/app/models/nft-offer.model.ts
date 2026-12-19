export interface NormalizedNftOffer {
     offerIndex: string;
     nftId: string;
     amount: string | { currency: string; issuer: string; value: string };
     counterparty: string;
     destination?: string;
     owner: string;
     isSell: boolean;
     expiration?: number;
     isExpired: boolean;
}

export function normalizeNftOffer(raw: any, currentRippleTime = 0): NormalizedNftOffer {
     const offerIndex = raw.OfferIndex || raw.nft_offer_index || raw.offer_index || raw.index || '';
     const nftId = raw.NFTokenID || raw.nftId || '';
     const amount = typeof raw.Amount === 'string'
          ? raw.Amount
          : typeof raw.amount === 'string'
            ? raw.amount
            : raw.Amount || raw.amount || '';
     const isSell = typeof raw.isSell === 'boolean'
          ? raw.isSell
          : ((raw.Flags ?? raw.flags ?? 0) & 1) === 1;
     const expiration = typeof raw.Expiration === 'number'
          ? raw.Expiration
          : typeof raw.expiration === 'number'
            ? raw.expiration
            : undefined;

     return {
          offerIndex,
          nftId,
          amount,
          counterparty: raw.Owner || raw.owner || raw.Destination || raw.buyer || '',
          destination: raw.Destination,
          owner: raw.Owner || raw.owner || '',
          isSell,
          expiration,
          isExpired: typeof raw.isExpired === 'boolean'
               ? raw.isExpired
               : !!expiration && currentRippleTime > expiration,
     };
}

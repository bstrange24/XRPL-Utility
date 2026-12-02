export interface XrpReserveAccount {
     OwnerCount: number;
     Sponsor?: string;
     SponsoringOwnerCount?: number;
     SponsoredOwnerCount?: number;
     SponsoringAccountCount?: number;
}

export interface XrpReserveRates {
     reserveBaseXRP: number;
     reserveIncrementXRP: number;
}

export function calculateSponsorshipReserveDrops(account: XrpReserveAccount, base: bigint, increment: bigint): bigint {
     const accounts = account.SponsoringAccountCount ?? 0;
     const owners = account.SponsoringOwnerCount ?? 0;
     if (base < 0n || increment < 0n || !Number.isSafeInteger(accounts) || accounts < 0 || !Number.isSafeInteger(owners) || owners < 0) {
          throw new Error('Invalid sponsorship reserve data.');
     }
     return base * BigInt(accounts) + increment * BigInt(owners);
}

export function calculateXrpReserveDrops(account: XrpReserveAccount, base: bigint, increment: bigint): bigint {
     const counts = [account.OwnerCount, account.SponsoringOwnerCount ?? 0, account.SponsoredOwnerCount ?? 0, account.SponsoringAccountCount ?? 0];
     if (base < 0n || increment < 0n || counts.some(count => !Number.isSafeInteger(count) || count < 0) || (account.Sponsor !== undefined && (typeof account.Sponsor !== 'string' || !account.Sponsor))) {
          throw new Error('Invalid XRP reserve data.');
     }

     const [owners, sponsoringOwners, sponsoredOwners, sponsoringAccounts] = counts.map(count => BigInt(count));
     const effectiveOwners = owners + sponsoringOwners - sponsoredOwners;
     if (effectiveOwners < 0n) throw new Error('Invalid sponsored owner counts.');
     return (account.Sponsor ? 0n : base) + increment * effectiveOwners + base * sponsoringAccounts;
}

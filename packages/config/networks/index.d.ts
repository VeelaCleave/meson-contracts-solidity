import {IMesonfiNetworkDataWithPartner, IMesonfiTokenData} from './Token';

export * from './Token';

export declare const mainnets: IMesonfiNetworkDataWithPartner[];

export declare const testnets: IMesonfiNetworkDataWithPartner[];

export declare const v0_mainnets: IMesonfiNetworkDataWithPartner[];

export declare const v0_testnets: IMesonfiNetworkDataWithPartner[];

export declare function tokenType(tokenIndex: number, pod?: boolean): string;

export declare function tokenCategory(tokenIndex: number): string;

export declare function iconFromSymbol(symbol: string): string;

export declare function iconFromToken(token: IMesonfiTokenData): string;

export declare function categoryFromSymbol(symbol?: string): string;

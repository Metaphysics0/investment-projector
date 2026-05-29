export const RATES = { cons: 0.05, avg: 0.075, opt: 0.105 } as const;

/** Future value of a starting balance plus monthly contributions. */
export function fv(rate: number, months: number, pmt: number, pv: number): number {
	const r = rate / 12;
	const growth = Math.pow(1 + r, months);
	return pv * growth + pmt * ((growth - 1) / r);
}

export function fmt(v: number): string {
	return '$' + Math.round(v).toLocaleString('en-US');
}

export function formatBalance(n: number): string {
	return Math.round(n).toLocaleString('en-US');
}

export function parseBalance(raw: string): number {
	const n = parseFloat(raw.replace(/[^0-9.]/g, ''));
	return isNaN(n) ? 0 : n;
}

import type { Quote } from './stocks';

export const RATES = { cons: 0.05, avg: 0.075, opt: 0.105 } as const;

const WEIGHTS: Record<string, number> = {
	VTI: 0.6,
	VXUS: 0.25,
	BND: 0.07,
	SGOV: 0.05,
	VNQ: 0.03
};

export function computeRates(quotes: Quote[]): { cons: number; avg: number; opt: number } {
	const weighted = quotes.reduce((sum, q) => sum + (WEIGHTS[q.ticker] ?? 0) * q.trailingReturn, 0);
	const avg = Math.max(0.03, Math.min(0.18, weighted));
	return {
		cons: Math.max(0.02, avg - 0.025),
		avg,
		opt: avg + 0.03
	};
}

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

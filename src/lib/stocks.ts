export type Quote = {
	ticker: string;
	price: number;
	trailingReturn: number;
};

const TICKERS = ['VTI', 'VXUS', 'BND', 'SGOV', 'VNQ'];

async function fetchQuote(ticker: string): Promise<Quote | null> {
	const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?range=1y&interval=1d`;
	const res = await fetch(url, {
		headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' }
	});
	const data = await res.json();
	const result = data.chart.result[0];
	const meta = result.meta;
	const adjclose = result.indicators.adjclose[0].adjclose;
	const first = adjclose.find((v: number | null) => v != null);
	const last = adjclose.filter((v: number | null) => v != null).at(-1);
	return {
		ticker,
		price: meta.regularMarketPrice,
		trailingReturn: (last - first) / first
	};
}

export async function fetchQuotes(): Promise<Quote[] | null> {
	try {
		const results = await Promise.all(TICKERS.map(fetchQuote));
		if (results.some((q) => q === null)) return null;
		return results as Quote[];
	} catch {
		return null;
	}
}

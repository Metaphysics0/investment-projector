const RATE_KEY = 'exchange_rate_ils_v1';
const TTL = 24 * 60 * 60 * 1000;
const FALLBACK_RATE = 2.9;
const URLS = [
	'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json',
	'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json'
];

export async function fetchIlsRate(): Promise<number> {
	try {
		const cached = localStorage.getItem(RATE_KEY);
		if (cached) {
			const { rate, fetchedAt } = JSON.parse(cached);
			if (Date.now() - fetchedAt < TTL) return rate;
		}
	} catch {
		/* ignore */
	}

	for (const url of URLS) {
		try {
			const res = await fetch(url);
			const data = await res.json();
			const rate = data.usd.ils;
			if (typeof rate === 'number') {
				localStorage.setItem(RATE_KEY, JSON.stringify({ rate, fetchedAt: Date.now() }));
				return rate;
			}
		} catch {
			/* try next */
		}
	}

	return FALLBACK_RATE;
}

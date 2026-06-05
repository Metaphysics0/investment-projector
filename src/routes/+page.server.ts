import { fetchQuotes } from '$lib/stocks';

export async function load() {
	return { quotes: await fetchQuotes() };
}

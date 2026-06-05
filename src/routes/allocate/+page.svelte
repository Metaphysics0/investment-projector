<script lang="ts">
	import type { PageData } from './$types';

	const ALLOCATIONS = [
		{ ticker: 'VTI', name: 'Vanguard Total Stock Market ETF', pct: 0.60, color: '#185fa5' },
		{ ticker: 'VXUS', name: 'Vanguard Total Intl Stock ETF', pct: 0.25, color: '#378ADD' },
		{ ticker: 'BND', name: 'Vanguard Total Bond Market ETF', pct: 0.07, color: '#1D9E75' },
		{ ticker: 'SGOV', name: 'iShares 0-3 Month Treasury ETF', pct: 0.05, color: '#B4874E' },
		{ ticker: 'VNQ', name: 'Vanguard Real Estate ETF', pct: 0.03, color: '#888780' }
	];

	let { data }: { data: PageData } = $props();
	let rawInput = $state('');
	let inputEl: HTMLInputElement;
	let fractional = $state(true);

	const total = $derived(Math.max(0, parseFloat(rawInput.replace(/,/g, '')) || 0));

	const prices: Record<string, number> = $derived(
		data.quotes ? Object.fromEntries(data.quotes.map((q) => [q.ticker, q.price])) : {}
	);

	const rows = $derived(
		ALLOCATIONS.map((a) => {
			const amount = total * a.pct;
			const price: number | null = prices[a.ticker] ?? null;
			const sharesRaw = price != null ? amount / price : null;
			const shares = sharesRaw != null ? (fractional ? sharesRaw : Math.floor(sharesRaw)) : null;
			const actualAmount = shares != null && price != null ? shares * price : amount;
			return { ...a, amount, price, shares, actualAmount };
		})
	);

	const unallocated = $derived(
		!fractional && data.quotes && total > 0
			? total - rows.reduce((s, r) => s + r.actualAmount, 0)
			: 0
	);

	function fmt(v: number): string {
		if (v === 0) return '—';
		return v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
	}

	function fmtShares(v: number | null, frac: boolean): string {
		if (v === null || total === 0) return '—';
		return frac ? v.toFixed(4) : v.toString();
	}

	function onInput(e: Event) {
		const raw = (e.target as HTMLInputElement).value.replace(/[^0-9.]/g, '');
		rawInput = raw;
	}
</script>

<svelte:head>
	<title>Investment Allocator</title>
</svelte:head>

<div class="page">
	<div class="container">
		<div class="page-header">
			<div>
				<h1>Investment allocator</h1>
				<p class="subtitle">VTI 60% · VXUS 25% · BND 7% · SGOV 5% · VNQ 3%</p>
			</div>
			{#if data.quotes}
				<button class="shares-toggle" onclick={() => (fractional = !fractional)}>
					<span class:active={fractional}>Fractional</span>
					<span class="divider">|</span>
					<span class:active={!fractional}>Whole</span>
				</button>
			{/if}
		</div>

		<div class="input-card">
			<div class="ctrl-label">Amount to invest</div>
			<div class="input-row">
				<span class="dollar-sign">$</span>
				<input
					bind:this={inputEl}
					type="text"
					inputmode="decimal"
					placeholder="0.00"
					value={rawInput}
					oninput={onInput}
					class="amount-input"
				/>
			</div>
		</div>

		<div class="alloc-table" class:with-quotes={!!data.quotes}>
			<div class="table-header">
				<span>ETF</span>
				<span>Allocation</span>
				{#if data.quotes}
					<span class="right">Shares</span>
				{/if}
				<span class="right">Amount</span>
			</div>
			{#each rows as row (row.ticker)}
				<div class="table-row">
					<div class="etf-cell">
						<span class="ticker">{row.ticker}</span>
						<span class="etf-name">{row.name}</span>
						{#if row.price != null}
							<span class="price-note">${row.price.toFixed(2)}/share</span>
						{/if}
					</div>
					<div class="pct-cell">
						<div class="bar-track">
							<div class="bar-fill" style="width:{row.pct * 100}%; background:{row.color};"></div>
						</div>
						<span class="pct-label">{(row.pct * 100).toFixed(0)}%</span>
					</div>
					{#if data.quotes}
						<div class="shares-cell">{fmtShares(row.shares, fractional)}</div>
					{/if}
					<div class="amount-cell">{fmt(row.actualAmount)}</div>
				</div>
			{/each}
			{#if total > 0}
				<div class="table-total">
					<span>Total</span>
					<span></span>
					{#if data.quotes}<span></span>{/if}
					<span class="right total-val">{fmt(total)}</span>
				</div>
				{#if unallocated > 0.005}
					<div class="table-unallocated">
						<span>Unallocated</span>
						<span></span>
						{#if data.quotes}<span></span>{/if}
						<span class="right unallocated-val">{fmt(unallocated)}</span>
					</div>
				{/if}
			{/if}
		</div>
	</div>
</div>

<style>
	.page {
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
		background: #f5f5f0;
		color: #1a1a18;
		min-height: 100vh;
		padding: 2rem;
	}
	.container {
		max-width: 780px;
		margin: 0 auto;
		background: #fff;
		border-radius: 16px;
		padding: 2rem 2.5rem;
		border: 0.5px solid #d3d1c7;
	}

	.page-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 2rem;
	}
	h1 {
		font-size: 20px;
		font-weight: 500;
		margin-bottom: 4px;
		color: #1a1a18;
	}
	.subtitle {
		font-size: 13px;
		color: #888780;
	}

	.shares-toggle {
		display: flex;
		align-items: center;
		gap: 4px;
		background: #e8e8e4;
		border: none;
		border-radius: 6px;
		padding: 2px 7px;
		font-size: 11px;
		font-weight: 600;
		color: #b0afa9;
		cursor: pointer;
		letter-spacing: 0.03em;
		line-height: 1.6;
		white-space: nowrap;
		flex-shrink: 0;
		margin-top: 4px;
	}
	.shares-toggle .divider {
		color: #ccc;
		font-weight: 300;
	}
	.shares-toggle span.active {
		color: #185fa5;
	}
	.shares-toggle:hover {
		background: #e0e0da;
	}

	.input-card {
		background: #f5f5f0;
		border-radius: 10px;
		padding: 14px 16px;
		margin-bottom: 2rem;
	}
	.ctrl-label {
		font-size: 11px;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		font-weight: 500;
		color: #888780;
		margin-bottom: 8px;
	}
	.input-row {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.dollar-sign {
		font-size: 26px;
		font-weight: 500;
		color: #888780;
		line-height: 1;
	}
	.amount-input {
		font-size: 32px;
		font-weight: 500;
		color: #1a1a18;
		background: transparent;
		border: none;
		border-bottom: 1.5px solid #d3d1c7;
		outline: none;
		width: 100%;
		padding: 2px 0;
		line-height: 1.2;
	}
	.amount-input:focus {
		border-bottom-color: #185fa5;
	}
	.amount-input::placeholder {
		color: #d3d1c7;
	}

	.alloc-table {
		display: flex;
		flex-direction: column;
		gap: 0;
	}
	.table-header {
		display: grid;
		grid-template-columns: 1fr 1.4fr auto;
		gap: 16px;
		padding: 0 0 8px;
		border-bottom: 0.5px solid #d3d1c7;
		font-size: 11px;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		font-weight: 500;
		color: #888780;
	}
	.with-quotes .table-header {
		grid-template-columns: 1fr 1.4fr auto auto;
	}
	.table-header .right {
		text-align: right;
	}
	.table-row {
		display: grid;
		grid-template-columns: 1fr 1.4fr auto;
		gap: 16px;
		align-items: center;
		padding: 14px 0;
		border-bottom: 0.5px solid #f0ede7;
	}
	.with-quotes .table-row {
		grid-template-columns: 1fr 1.4fr auto auto;
	}
	.table-row:last-child {
		border-bottom: none;
	}

	.etf-cell {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.ticker {
		font-size: 14px;
		font-weight: 600;
		color: #1a1a18;
		letter-spacing: 0.02em;
	}
	.etf-name {
		font-size: 11px;
		color: #888780;
	}
	.price-note {
		font-size: 10px;
		color: #b4b2a9;
	}

	.pct-cell {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.bar-track {
		flex: 1;
		height: 6px;
		background: #f0ede7;
		border-radius: 3px;
		overflow: hidden;
	}
	.bar-fill {
		height: 100%;
		border-radius: 3px;
		transition: width 0.2s ease;
	}
	.pct-label {
		font-size: 13px;
		font-weight: 500;
		color: #5f5e5a;
		min-width: 32px;
		text-align: right;
	}

	.shares-cell {
		font-size: 14px;
		font-weight: 500;
		color: #1a1a18;
		text-align: right;
		font-variant-numeric: tabular-nums;
		min-width: 80px;
	}

	.amount-cell {
		font-size: 15px;
		font-weight: 500;
		color: #1a1a18;
		text-align: right;
		min-width: 110px;
	}

	.table-total {
		display: grid;
		grid-template-columns: 1fr 1.4fr auto;
		gap: 16px;
		align-items: center;
		padding: 12px 0 0;
		border-top: 1px solid #d3d1c7;
		margin-top: 4px;
	}
	.with-quotes .table-total {
		grid-template-columns: 1fr 1.4fr auto auto;
	}
	.table-total span:first-child {
		font-size: 12px;
		font-weight: 500;
		color: #888780;
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.total-val {
		font-size: 16px;
		font-weight: 600;
		color: #1a1a18;
		text-align: right;
		min-width: 110px;
	}

	.table-unallocated {
		display: grid;
		grid-template-columns: 1fr 1.4fr auto;
		gap: 16px;
		align-items: center;
		padding: 8px 0 0;
	}
	.with-quotes .table-unallocated {
		grid-template-columns: 1fr 1.4fr auto auto;
	}
	.table-unallocated span:first-child {
		font-size: 11px;
		color: #b4b2a9;
		font-style: italic;
	}
	.unallocated-val {
		font-size: 13px;
		color: #b4b2a9;
		text-align: right;
		min-width: 110px;
	}
</style>

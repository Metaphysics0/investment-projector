<script lang="ts">
	const ALLOCATIONS = [
		{ ticker: 'VTI', name: 'Vanguard Total Stock Market ETF', pct: 0.60, color: '#185fa5' },
		{ ticker: 'VXUS', name: 'Vanguard Total Intl Stock ETF', pct: 0.25, color: '#378ADD' },
		{ ticker: 'BND', name: 'Vanguard Total Bond Market ETF', pct: 0.07, color: '#1D9E75' },
		{ ticker: 'SGOV', name: 'iShares 0-3 Month Treasury ETF', pct: 0.05, color: '#B4874E' },
		{ ticker: 'VNQ', name: 'Vanguard Real Estate ETF', pct: 0.03, color: '#888780' }
	];

	let rawInput = $state('');
	let inputEl: HTMLInputElement;

	const total = $derived(Math.max(0, parseFloat(rawInput.replace(/,/g, '')) || 0));

	const rows = $derived(
		ALLOCATIONS.map((a) => ({
			...a,
			amount: total * a.pct
		}))
	);

	function fmt(v: number): string {
		if (v === 0) return '—';
		return v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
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
		<h1>Investment allocator</h1>
		<p class="subtitle">VTI 60% · VXUS 25% · BND 7% · SGOV 5% · VNQ 3%</p>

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

		<div class="alloc-table">
			<div class="table-header">
				<span>ETF</span>
				<span>Allocation</span>
				<span class="right">Amount</span>
			</div>
			{#each rows as row (row.ticker)}
				<div class="table-row">
					<div class="etf-cell">
						<span class="ticker">{row.ticker}</span>
						<span class="etf-name">{row.name}</span>
					</div>
					<div class="pct-cell">
						<div class="bar-track">
							<div class="bar-fill" style="width:{row.pct * 100}%; background:{row.color};"></div>
						</div>
						<span class="pct-label">{(row.pct * 100).toFixed(0)}%</span>
					</div>
					<div class="amount-cell">{fmt(row.amount)}</div>
				</div>
			{/each}
			{#if total > 0}
				<div class="table-total">
					<span>Total</span>
					<span></span>
					<span class="right total-val">{fmt(total)}</span>
				</div>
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
	h1 {
		font-size: 20px;
		font-weight: 500;
		margin-bottom: 4px;
		color: #1a1a18;
	}
	.subtitle {
		font-size: 13px;
		color: #888780;
		margin-bottom: 2rem;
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
</style>

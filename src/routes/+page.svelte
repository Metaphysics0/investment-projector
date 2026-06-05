<script lang="ts">
	import { onMount } from 'svelte';
	import { RATES, fv, fmt, formatBalance, parseBalance, computeRates } from '$lib/projection';
	import { fetchIlsRate } from '$lib/currency';
	import type { PageData } from './$types';

	const LS_KEY = 'portfolio_proj_v1';
	const HORIZONS = [
		{ yr: 5, mo: 60 },
		{ yr: 7, mo: 84 },
		{ yr: 10, mo: 120 }
	];

	// --- props ---
	let { data }: { data: PageData } = $props();

	// --- state (runes) ---
	let currency = $state<'usd' | 'nis'>('usd');
	let ilsRate = $state(3.7);
	let monthly = $state(2000);
	let monthlyText = $state('2,000');
	let start = $state(20000);
	let startDate = $state(new Date().toISOString().split('T')[0]);
	// Raw text shown in the editable balance field (kept separate so typing feels natural).
	let startText = $state('20,000');

	let chartCanvas: HTMLCanvasElement;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	let chart: any = null;

	const rates = $derived(data.quotes ? computeRates(data.quotes) : RATES);

	const labels = Array.from({ length: 120 }, (_, i) => {
		const m = i + 1;
		return m % 12 === 0 ? 'Yr ' + m / 12 : '';
	});

	// Derived metric rows for the cards.
	const metrics = $derived(
		HORIZONS.map(({ yr, mo }) => ({
			yr,
			invested: start + monthly * mo,
			cons: fv(rates.cons, mo, monthly, start),
			avg: fv(rates.avg, mo, monthly, start),
			opt: fv(rates.opt, mo, monthly, start)
		}))
	);

	function buildDatasets(m: number, s: number, r: { cons: number; avg: number; opt: number }) {
		const cons: number[] = [],
			avg: number[] = [],
			opt: number[] = [],
			invested: number[] = [];
		for (let i = 1; i <= 120; i++) {
			cons.push(fv(r.cons, i, m, s));
			avg.push(fv(r.avg, i, m, s));
			opt.push(fv(r.opt, i, m, s));
			invested.push(s + m * i);
		}
		return [
			{
				label: 'Conservative',
				data: cons,
				borderColor: '#888780',
				borderWidth: 2,
				pointRadius: 0,
				tension: 0.3,
				fill: false
			},
			{
				label: 'Average',
				data: avg,
				borderColor: '#378ADD',
				borderWidth: 2.5,
				pointRadius: 0,
				tension: 0.3,
				fill: false
			},
			{
				label: 'Optimistic',
				data: opt,
				borderColor: '#1D9E75',
				borderWidth: 2,
				pointRadius: 0,
				tension: 0.3,
				fill: false
			},
			{
				label: 'Invested',
				data: invested,
				borderColor: '#B4B2A9',
				borderDash: [5, 4],
				borderWidth: 1.5,
				pointRadius: 0,
				tension: 0,
				fill: false
			}
		];
	}


	function persist() {
		try {
			localStorage.setItem(LS_KEY, JSON.stringify({ monthly, start, date: startDate }));
		} catch {
			/* ignore */
		}
	}

	function monthlyDisplayVal() {
		return currency === 'nis'
			? Math.round(monthly * ilsRate).toLocaleString('en-US')
			: monthly.toLocaleString('en-US');
	}

	function onMonthlyInput(e: Event) {
		const raw = (e.target as HTMLInputElement).value;
		monthlyText = raw;
		const num = parseBalance(raw);
		monthly = currency === 'nis' ? Math.max(1, Math.round(num / ilsRate)) : num;
		persist();
	}

	function onMonthlyBlur() {
		monthlyText = monthlyDisplayVal();
		persist();
	}

	function onMonthlySlider() {
		monthlyText = monthlyDisplayVal();
		persist();
	}

	function onCurrencyToggle() {
		currency = currency === 'usd' ? 'nis' : 'usd';
		monthlyText = monthlyDisplayVal();
	}

	function onStartInput(e: Event) {
		const v = (e.target as HTMLInputElement).value;
		startText = v;
		start = parseBalance(v);
		persist();
	}

	function onStartBlur() {
		startText = formatBalance(start);
		persist();
	}

	// Keep the chart in sync with state.
	$effect(() => {
		const datasets = buildDatasets(monthly, start, rates);
		if (chart) {
			chart.data.datasets = datasets;
			chart.update();
		}
	});

	onMount(async () => {
		// Restore saved state.
		try {
			const saved = localStorage.getItem(LS_KEY);
			if (saved) {
				const s = JSON.parse(saved);
				if (typeof s.monthly === 'number') {
					monthly = s.monthly;
					monthlyText = s.monthly.toLocaleString('en-US');
				}
				if (typeof s.start === 'number') {
					start = s.start;
					startText = formatBalance(s.start);
				}
				if (s.date) startDate = s.date;
			}
		} catch {
			/* ignore */
		}

		const { Chart, registerables } = await import('chart.js');
		Chart.register(...registerables);

		chart = new Chart(chartCanvas, {
			type: 'line',
			data: { labels, datasets: buildDatasets(monthly, start, rates) },
			options: {
				responsive: true,
				maintainAspectRatio: false,
				interaction: { mode: 'index', intersect: false },
				plugins: {
					legend: { display: false },
					tooltip: {
						callbacks: {
							title: (items: { dataIndex: number }[]) => {
								const m = items[0].dataIndex + 1;
								return `Month ${m} (Year ${(m / 12).toFixed(1)})`;
							},
							label: (item: { dataset: { label?: string }; raw: unknown }) =>
								` ${item.dataset.label}: ${fmt(item.raw as number)}`
						}
					}
				},
				scales: {
					x: {
						ticks: {
							autoSkip: false,
							maxRotation: 0,
							font: { size: 11 },
							color: '#888780',
							callback: (_v: unknown, i: number) => labels[i] || ''
						},
						grid: { color: 'rgba(136,135,128,0.12)' },
						border: { color: 'rgba(136,135,128,0.2)' }
					},
					y: {
						ticks: {
							font: { size: 11 },
							color: '#888780',
							callback: (v: number) =>
								v >= 1000000
									? '$' + (v / 1000000).toFixed(1) + 'M'
									: v >= 1000
										? '$' + Math.round(v / 1000) + 'k'
										: '$' + v
						},
						grid: { color: 'rgba(136,135,128,0.12)' },
						border: { color: 'rgba(136,135,128,0.2)' }
					}
				}
			}
		});

		fetchIlsRate().then((rate) => (ilsRate = rate));

		return () => chart?.destroy();
	});
</script>

<svelte:head>
	<title>Portfolio Projection Calculator</title>
</svelte:head>

<div class="page">
	<div class="container">
		<h1>Portfolio growth projection</h1>
		<p class="subtitle">VTI 60% · VXUS 25% · BND 7% · SGOV 5% · VNQ 3% — dividends reinvested</p>

		<div class="controls-row">
			<div class="ctrl-group">
				<div class="ctrl-group-header">
					<div class="ctrl-label">Monthly contribution</div>
					<button class="currency-toggle" onclick={onCurrencyToggle}>
						<span class:active={currency === 'usd'}>$</span>
						<span class="divider">|</span>
						<span class:active={currency === 'nis'}>₪</span>
					</button>
				</div>
				<div class="editable-row">
					<span style="font-size:22px;font-weight:500;color:#888780;">{currency === 'nis' ? '₪' : '$'}</span>
					<input
						type="text"
						inputmode="numeric"
						value={monthlyText}
						oninput={onMonthlyInput}
						onblur={onMonthlyBlur}
					/>
				</div>
				<input type="range" min="100" max="5000" step="50" bind:value={monthly} oninput={onMonthlySlider} />
			</div>
			<div class="ctrl-group">
				<div class="ctrl-label">Starting Investment</div>
				<div class="editable-row">
					<span style="font-size:22px;font-weight:500;color:#888780;">$</span>
					<input
						type="text"
						inputmode="numeric"
						value={startText}
						oninput={onStartInput}
						onblur={onStartBlur}
					/>
				</div>
				<div class="date-row">
					<span class="date-label">As of</span>
					<input type="date" bind:value={startDate} onchange={persist} />
				</div>
			</div>
		</div>

		<div class="legend-row">
			<div class="leg-item">
				<span class="leg-dot" style="background:#888780;"></span>Conservative — {(rates.cons * 100).toFixed(1)}%/yr
			</div>
			<div class="leg-item">
				<span class="leg-dot" style="background:#378ADD;"></span>Average — {(rates.avg * 100).toFixed(1)}%/yr
			</div>
			<div class="leg-item">
				<span class="leg-dot" style="background:#1D9E75;"></span>Optimistic — {(rates.opt * 100).toFixed(1)}%/yr
			</div>
			<div class="leg-item">
				<span class="leg-dot" style="background:#D3D1C7; border:0.5px dashed #888780;"></span>Total
				invested
			</div>
		</div>

		<div class="chart-wrap">
			<canvas bind:this={chartCanvas}></canvas>
		</div>

		<div class="metric-grid">
			{#each metrics as m (m.yr)}
				<div class="metric-card">
					<div class="mc-header">
						<div class="mc-title">{m.yr} years</div>
						<div class="mc-invested">Total invested: {fmt(m.invested)}</div>
					</div>
					<div class="mc-row">
						<span class="mc-scenario cons">Conservative {(rates.cons * 100).toFixed(1)}%</span><span class="mc-val"
							>{fmt(m.cons)}</span
						>
					</div>
					<div class="mc-row">
						<span class="mc-scenario avg">Average {(rates.avg * 100).toFixed(1)}%</span><span class="mc-val">{fmt(m.avg)}</span
						>
					</div>
					<div class="mc-row">
						<span class="mc-scenario opt">Optimistic {(rates.opt * 100).toFixed(1)}%</span><span class="mc-val"
							>{fmt(m.opt)}</span
						>
					</div>
				</div>
			{/each}
		</div>

		<p class="rate-note">
			Projections assume dividends reinvested, not adjusted for inflation or taxes.<br />
			Past performance does not guarantee future results.
			{#if data.quotes}
				<br />Rates derived from trailing 12-month portfolio return ({(rates.avg * 100).toFixed(1)}%/yr avg).
			{/if}
		</p>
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

	.controls-row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
		margin-bottom: 2rem;
	}
	.ctrl-group {
		background: #f5f5f0;
		border-radius: 10px;
		padding: 14px 16px;
	}
	.ctrl-label {
		font-size: 11px;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		font-weight: 500;
		color: #888780;
		margin-bottom: 6px;
	}
	.ctrl-val {
		font-size: 22px;
		font-weight: 500;
		color: #1a1a18;
		margin-bottom: 8px;
	}
	input[type='range'] {
		width: 100%;
		accent-color: #185fa5;
		cursor: pointer;
	}

	.editable-row {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 8px;
	}
	.editable-row input[type='text'] {
		font-size: 22px;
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
	.editable-row input[type='text']:focus {
		border-bottom-color: #185fa5;
	}

	.date-row {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-top: 4px;
	}
	.date-label {
		font-size: 11px;
		color: #888780;
	}
	input[type='date'] {
		font-size: 12px;
		color: #5f5e5a;
		background: transparent;
		border: 0.5px solid #d3d1c7;
		border-radius: 6px;
		padding: 3px 8px;
		outline: none;
		cursor: pointer;
	}
	input[type='date']:focus {
		border-color: #185fa5;
	}

	.legend-row {
		display: flex;
		gap: 20px;
		margin-bottom: 10px;
		flex-wrap: wrap;
	}
	.leg-item {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 12px;
		color: #5f5e5a;
	}
	.leg-dot {
		width: 10px;
		height: 10px;
		border-radius: 2px;
		flex-shrink: 0;
	}

	.chart-wrap {
		position: relative;
		width: 100%;
		height: 280px;
		margin: 0.5rem 0 1.5rem;
	}

	.metric-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 10px;
		margin-bottom: 1rem;
	}
	.metric-card {
		background: #f5f5f0;
		border-radius: 10px;
		padding: 14px 16px;
	}
	.mc-header {
		margin-bottom: 10px;
	}
	.mc-title {
		font-size: 13px;
		font-weight: 500;
		color: #1a1a18;
	}
	.mc-invested {
		font-size: 11px;
		color: #888780;
		margin-top: 2px;
	}
	.mc-row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		padding: 5px 0;
		border-bottom: 0.5px solid #d3d1c7;
	}
	.mc-row:last-child {
		border-bottom: none;
	}
	.mc-scenario {
		font-size: 12px;
	}
	.mc-scenario.cons {
		color: #5f5e5a;
	}
	.mc-scenario.avg {
		color: #185fa5;
	}
	.mc-scenario.opt {
		color: #0f6e56;
	}
	.mc-val {
		font-size: 13px;
		font-weight: 500;
		color: #1a1a18;
	}

	.ctrl-group-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 6px;
	}
	.ctrl-group-header .ctrl-label {
		margin-bottom: 0;
	}
	.currency-toggle {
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
	}
	.currency-toggle .divider {
		color: #ccc;
		font-weight: 300;
	}
	.currency-toggle span.active {
		color: #185fa5;
	}
	.currency-toggle:hover {
		background: #e0e0da;
	}

	.rate-note {
		font-size: 11px;
		color: #b4b2a9;
		text-align: center;
		margin-top: 1rem;
		line-height: 1.6;
	}
</style>

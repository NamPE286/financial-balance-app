<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import {
		Table,
		TableBody,
		TableCell,
		TableHead,
		TableHeader,
		TableRow
	} from '#lib/components/ui/table/index.js';
	import {
		formatPercent,
		formatQuantity,
		formatScientific,
		formatVND,
		type FinancialAnalysisResult
	} from '#lib/finance';
	import type { RootFindingResult, RootMethod } from '#lib/math';

	interface Props {
		analysis: FinancialAnalysisResult;
	}

	let { analysis }: Props = $props();

	let selectedMethod: RootMethod = $state('newton');

	let activeComparison = $derived(analysis.quantityBreakEven.comparison);

	let methodSummaryList = $derived.by((): { key: RootMethod; label: string; res: RootFindingResult }[] => {
		if (!activeComparison) return [];
		return [
			{ key: 'bisection', label: 'Chia đôi (Bisection)', res: activeComparison.bisection },
			{ key: 'secant', label: 'Dây cung (Secant)', res: activeComparison.secant },
			{ key: 'newton', label: 'Tiếp tuyến (Newton-Raphson)', res: activeComparison.newton }
		];
	});

	let selectedResult = $derived(
		activeComparison ? activeComparison[selectedMethod] : null
	);
</script>

<div class="space-y-4">
	<!-- 1. SO SÁNH 3 THUẬT TOÁN GIẢI PT PHI TUYẾN P(x) = 0 -->
	<Card>
		<CardHeader class="pb-3">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div>
					<CardTitle class="text-sm">
						1. Giải phương trình phi tuyến P(x) = R(x) - C(x) = 0
					</CardTitle>
					<CardDescription class="text-xs">
						So sánh tốc độ hội tụ giữa Chia đôi, Dây cung và Newton-Raphson trên cùng khoảng cách ly nghiệm
					</CardDescription>
				</div>
				{#if activeComparison}
					<Badge variant="outline" class="font-mono text-[11px]">
						Khoảng cách ly: [{formatQuantity(activeComparison.bracket[0])}, {formatQuantity(
							activeComparison.bracket[1]
						)}]
					</Badge>
				{/if}
			</div>
		</CardHeader>

		<CardContent class="space-y-4">
			{#if activeComparison}
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div
					tabindex="0"
					role="region"
					aria-label="Bảng so sánh thuật toán tìm nghiệm"
					class="responsive-table-region rounded-md border"
				>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Phương pháp</TableHead>
								<TableHead class="text-right">Nghiệm x*</TableHead>
								<TableHead class="text-right">Số bước lặp</TableHead>
								<TableHead class="text-right">|P(x*)| (VND)</TableHead>
								<TableHead class="text-right">Sai số ước lượng</TableHead>
								<TableHead class="text-right">Trạng thái</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{#each methodSummaryList as row (row.key)}
								<TableRow>
									<TableCell class="font-medium">{row.label}</TableCell>
									<TableCell class="text-right font-mono">
										{row.res.root !== null ? row.res.root.toFixed(4) : '—'}
									</TableCell>
									<TableCell class="text-right font-mono">{row.res.iterations}</TableCell>
									<TableCell class="text-right font-mono">
										{row.res.fx !== null ? formatScientific(Math.abs(row.res.fx)) : '—'}
									</TableCell>
									<TableCell class="text-right font-mono">
										{formatScientific(row.res.estimatedError)}
									</TableCell>
									<TableCell class="text-right">
										<Badge variant={row.res.converged ? 'secondary' : 'destructive'}>
											{row.res.converged ? 'Hội tụ' : 'Chưa hội tụ'}
										</Badge>
									</TableCell>
								</TableRow>
							{/each}
						</TableBody>
					</Table>
				</div>

				<!-- BẢNG TỪNG BƯỚC LẶP -->
				<div class="space-y-2">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<span class="text-xs font-medium">Bảng lịch sử các bước lặp (Iteration Trace):</span>
						<div class="flex gap-1.5">
							{#each methodSummaryList as row (row.key)}
								<Button
									type="button"
									size="xs"
									variant={selectedMethod === row.key ? 'default' : 'outline'}
									onclick={() => (selectedMethod = row.key)}
								>
									{row.key === 'bisection'
										? 'Chia đôi'
										: row.key === 'secant'
											? 'Dây cung'
											: 'Newton'}
								</Button>
							{/each}
						</div>
					</div>

					{#if selectedResult && selectedResult.history.length > 0}
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<div
							tabindex="0"
							role="region"
							aria-label="Bảng các bước lặp chi tiết"
							class="responsive-table-region rounded-md border"
						>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead class="w-16">Bước k</TableHead>
										<TableHead class="text-right">x_k (sản phẩm)</TableHead>
										<TableHead class="text-right">P(x_k) (VND)</TableHead>
										<TableHead class="text-right">Sai số |Δx|</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{#each selectedResult.history as step (step.iteration)}
										<TableRow>
											<TableCell class="font-mono text-xs">{step.iteration}</TableCell>
											<TableCell class="text-right font-mono text-xs">
												{step.x.toFixed(5)}
											</TableCell>
											<TableCell class="text-right font-mono text-xs">
												{formatVND(step.fx)}
											</TableCell>
											<TableCell class="text-right font-mono text-xs">
												{formatScientific(step.error)}
											</TableCell>
										</TableRow>
									{/each}
								</TableBody>
							</Table>
						</div>
					{/if}
				</div>
			{:else}
				<p class="text-xs text-muted-foreground">{analysis.quantityBreakEven.note}</p>
			{/if}
		</CardContent>
	</Card>

	<!-- 2. NỘI SUY SPLINE (LUÔN BẬT) & SAI SỐ TRUYỀN LAN -->
	<div class="grid gap-4 lg:grid-cols-2">
		<Card>
			<CardHeader class="pb-3">
				<CardTitle class="text-sm">2. Nội suy Natural Cubic Spline (luôn bật)</CardTitle>
				<CardDescription class="text-xs">
					Hàm sản lượng x = D(p) dựng từ mốc bán hàng; hệ 3 đường chéo giải bằng Khử Gauss
				</CardDescription>
			</CardHeader>
			<CardContent class="space-y-3 text-xs">
				{#if analysis.demandSpline}
					{@const sp = analysis.demandSpline}
					<div class="rounded-lg border bg-muted/40 p-3 font-mono text-xs">
						{sp.label}: {sp.knotCount} mốc, {sp.segments.length} đoạn
						{sp.method === 'cubic-spline' ? 'bậc 3' : 'tuyến tính'} · miền [{formatVND(sp.domain[0])}, {formatVND(
							sp.domain[1]
						)}]
					</div>
					<div class="grid grid-cols-2 gap-2">
						<div class="rounded-md border p-2.5">
							<div class="text-[11px] text-muted-foreground">Sai số tại mốc</div>
							<div class="mt-0.5 font-mono text-sm font-semibold">0 (đi qua đúng mốc)</div>
						</div>
						<div class="rounded-md border p-2.5">
							<div class="text-[11px] text-muted-foreground">Sai số bỏ-1-mốc (LOO) TB</div>
							<div class="mt-0.5 font-mono text-sm font-semibold">
								{sp.leaveOneOut ? `${sp.leaveOneOut.meanPercent.toFixed(2)}%` : '— (cần ≥ 3 mốc)'}
							</div>
						</div>
					</div>
					{#if analysis.priceBreakEven.optimalPrice !== null}
						<div class="rounded-md border p-2.5">
							<div class="text-[11px] text-muted-foreground">
								Tối ưu hóa Golden Section Search (cực đại hóa P(p) trong miền mốc)
							</div>
							<div class="mt-1 font-mono text-xs">
								p* = {formatVND(analysis.priceBreakEven.optimalPrice)} → D(p*) = {formatQuantity(
									analysis.priceBreakEven.optimalQuantity
								)} sp → P_max = {formatVND(analysis.priceBreakEven.maxProfit ?? 0)}
							</div>
						</div>
					{/if}
				{:else}
					<p class="text-muted-foreground">
						Sản phẩm đang chọn chưa có đủ 2 mốc bán hàng (giá, sản lượng). Nhập mốc ở trang Thông tin
						sản phẩm → tab Phân tích để dựng hàm D(p) bằng spline.
					</p>
				{/if}
			</CardContent>
		</Card>

		<Card>
			<CardHeader class="pb-3">
				<CardTitle class="text-sm">3. Lý thuyết sai số & Sai số truyền lan (Tự động tính)</CardTitle>
				<CardDescription class="text-xs">
					Biên độ sai số đầu vào tự suy ra từ CV phiếu nhập, sai số LOO của spline D(p) và phân tán sổ quỹ
				</CardDescription>
			</CardHeader>
			<CardContent class="space-y-3">
				<div class="grid grid-cols-2 gap-2 text-xs">
					<div class="rounded-md border p-2.5">
						<div class="text-[11px] text-muted-foreground">Sai số giới hạn (Worst-case)</div>
						<div class="mt-0.5 font-mono text-sm font-semibold">
							±{formatVND(analysis.errorPropagation.maxAbsoluteError)}
						</div>
					</div>
					<div class="rounded-md border p-2.5">
						<div class="text-[11px] text-muted-foreground">Sai số chuẩn (RSS)</div>
						<div class="mt-0.5 font-mono text-sm font-semibold">
							±{formatVND(analysis.errorPropagation.rssAbsoluteError)}
						</div>
					</div>
				</div>

				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div
					tabindex="0"
					role="region"
					aria-label="Bảng phân rã sai số truyền lan"
					class="responsive-table-region rounded-md border"
				>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Biến đầu vào (tự ước lượng)</TableHead>
								<TableHead class="text-right">Đóng góp ΔP</TableHead>
								<TableHead class="text-right">Tỷ trọng</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{#each analysis.errorPropagation.terms as term (term.name)}
								<TableRow>
									<TableCell class="text-xs font-medium">{term.label}</TableCell>
									<TableCell class="text-right font-mono text-xs">
										±{formatVND(term.contribution)}
									</TableCell>
									<TableCell class="text-right font-mono text-xs">
										{formatPercent(term.sharePercent)}
									</TableCell>
								</TableRow>
							{/each}
						</TableBody>
					</Table>
				</div>
			</CardContent>
		</Card>
	</div>

	<!-- 4. BẢNG BIÊN ĐỘ SAI SỐ TỰ TÍNH THEO TỪNG SẢN PHẨM -->
	{#if analysis.productResults.length > 0}
		<Card>
			<CardHeader class="pb-3">
				<CardTitle class="text-sm">4. Biên độ sai số tự động tính toán theo từng sản phẩm</CardTitle>
				<CardDescription class="text-xs">
					Hệ thống tự tính Δpᵢ%, Δxᵢ%, Δcᵢ% từ chuỗi phiếu nhập thực tế và sai số LOO của spline D(p) từng mặt hàng
				</CardDescription>
			</CardHeader>
			<CardContent>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div
					tabindex="0"
					role="region"
					aria-label="Bảng biên độ sai số tự tính theo từng sản phẩm"
					class="responsive-table-region rounded-md border"
				>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Sản phẩm</TableHead>
								<TableHead class="text-right">Δpᵢ (%)</TableHead>
								<TableHead class="text-right">Δxᵢ (%)</TableHead>
								<TableHead class="text-right">Δcᵢ (%)</TableHead>
								<TableHead class="text-right">Sai số RSS đóng góp</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{#each analysis.productResults.filter((p) => p.active) as prod (prod.id)}
								<TableRow>
									<TableCell class="text-xs font-medium">
										{prod.sku} · {prod.name}
										<div class="text-[10px] text-muted-foreground">
											{prod.uncertainty.unitCostSource} · {prod.uncertainty.quantitySource}
										</div>
									</TableCell>
									<TableCell class="text-right font-mono text-xs">
										±{prod.uncertainty.pricePercent.toFixed(1)}%
									</TableCell>
									<TableCell class="text-right font-mono text-xs">
										±{prod.uncertainty.quantityPercent.toFixed(1)}%
									</TableCell>
									<TableCell class="text-right font-mono text-xs">
										±{prod.uncertainty.unitCostPercent.toFixed(1)}%
									</TableCell>
									<TableCell class="text-right font-mono text-xs font-semibold">
										±{formatVND(prod.uncertainty.contributionError.rssAbsoluteError)}
									</TableCell>
								</TableRow>
							{/each}
						</TableBody>
					</Table>
				</div>
			</CardContent>
		</Card>
	{/if}
</div>

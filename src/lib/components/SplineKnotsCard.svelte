<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import {
		Table,
		TableBody,
		TableCell,
		TableHead,
		TableHeader,
		TableRow
	} from '#lib/components/ui/table/index.js';
	import type { Point2D } from '#lib/math';
	import { Lock, Plus, Trash2 } from '@lucide/svelte';

	/** Thẻ THUẦN NHẬP LIỆU: bảng mốc dữ liệu cho 1 hàm nội suy Spline (không đồ thị, không số liệu tính) */
	interface Props {
		title: string;
		description: string;
		knots: Point2D[];
		xLabel: string;
		yLabel: string;
		/** Ghi chú cách dùng mốc (vd: cần ≥ 2 mốc) */
		emptyNote: string;
		onAdd: () => void;
		onRemove: (index: number) => void;
	}

	let {
		title,
		description,
		knots = $bindable(),
		xLabel,
		yLabel,
		emptyNote,
		onAdd,
		onRemove
	}: Props = $props();
</script>

<Card class="border shadow-none">
	<CardHeader class="border-b px-5 py-3.5">
		<div class="flex items-start justify-between gap-2">
			<div>
				<CardTitle class="text-sm font-semibold">{title}</CardTitle>
				<CardDescription class="text-xs">{description}</CardDescription>
			</div>
			<Badge variant="secondary" class="shrink-0 gap-1 text-[10px]">
				<Lock class="size-3" aria-hidden="true" />
				Spline luôn bật
			</Badge>
		</div>
	</CardHeader>

	<CardContent class="space-y-4 p-5">
		<div class="flex items-center justify-between gap-2">
			<span class="text-xs text-muted-foreground">{knots.length} mốc dữ liệu</span>
			<Button type="button" size="xs" variant="outline" onclick={onAdd}>
				<Plus class="size-3.5" aria-hidden="true" />
				Thêm mốc
			</Button>
		</div>

		<div class="overflow-x-auto rounded-lg border">
			<Table>
				<TableHeader class="bg-muted/70">
					<TableRow>
						<TableHead class="w-9 px-2 text-xs">#</TableHead>
						<TableHead class="px-2 text-xs">{xLabel}</TableHead>
						<TableHead class="px-2 text-xs">{yLabel}</TableHead>
						<TableHead class="w-10 px-2 text-right"><span class="sr-only">Xóa</span></TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{#each knots as knot, idx (idx)}
						<TableRow>
							<TableCell class="px-2 text-xs text-muted-foreground">{idx + 1}</TableCell>
							<TableCell class="px-2">
								<Input type="number" min="0" step="any" aria-label={`${xLabel} mốc ${idx + 1}`} bind:value={knot.x} class="h-8 tabular-nums text-xs" />
							</TableCell>
							<TableCell class="px-2">
								<Input type="number" min="0" step="any" aria-label={`${yLabel} mốc ${idx + 1}`} bind:value={knot.y} class="h-8 tabular-nums text-xs" />
							</TableCell>
							<TableCell class="px-2 text-right">
								<Button
									type="button"
									size="icon-xs"
									variant="ghost"
									aria-label={`Xóa mốc ${idx + 1}`}
									onclick={() => onRemove(idx)}
								>
									<Trash2 class="size-3.5 text-muted-foreground" aria-hidden="true" />
								</Button>
							</TableCell>
						</TableRow>
					{/each}
				</TableBody>
			</Table>
		</div>

		<p class="text-[11px] leading-relaxed text-muted-foreground">
			{emptyNote}
		</p>
	</CardContent>
</Card>

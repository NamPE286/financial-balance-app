<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { PRESET_SCENARIOS, type FinancialScenarioInput } from '#lib/finance';
	import {
		Download,
		Moon,
		RotateCcw,
		Save,
		Scale,
		Sun,
		Trash2,
		Upload
	} from '@lucide/svelte';

	interface Props {
		activeScenario: FinancialScenarioInput;
		savedScenarios: FinancialScenarioInput[];
		isDark: boolean;
		onSelectPreset: (presetId: string) => void;
		onLoadSaved: (scenario: FinancialScenarioInput) => void;
		onSaveLocal: () => void;
		onDeleteSaved: (id: string) => void;
		onExportJson: () => void;
		onImportJson: (file: File) => void;
		onResetPreset: () => void;
		onToggleTheme: () => void;
	}

	let {
		activeScenario,
		savedScenarios,
		isDark,
		onSelectPreset,
		onLoadSaved,
		onSaveLocal,
		onDeleteSaved,
		onExportJson,
		onImportJson,
		onResetPreset,
		onToggleTheme
	}: Props = $props();

	let fileInputEl: HTMLInputElement | undefined = $state();

	function handleFileChange(event: Event) {
		const target = event.currentTarget as HTMLInputElement;
		const file = target.files?.[0];
		if (file) {
			onImportJson(file);
			target.value = '';
		}
	}
</script>

<header class="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-sm">
	<div class="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
		<div class="flex items-center gap-3">
			<div
				class="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs"
			>
				<Scale class="size-5" aria-hidden="true" />
			</div>
			<div>
				<div class="flex items-center gap-2">
					<h1 class="text-base font-semibold tracking-tight sm:text-lg">
						Cân Bằng Tài Chính Doanh Nghiệp
					</h1>
					<Badge variant="secondary" class="hidden text-[11px] sm:inline-flex">
						Local · Phương pháp tính
					</Badge>
				</div>
				<p class="text-xs text-muted-foreground">
					Mô phỏng cán cân lợi nhuận P = R - C và tìm điểm hòa vốn theo mô hình phi tuyến
				</p>
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<Button type="button" variant="outline" size="sm" onclick={onSaveLocal}>
				<Save class="size-3.5" aria-hidden="true" />
				<span>Lưu local</span>
			</Button>

			<Button type="button" variant="outline" size="sm" onclick={onExportJson}>
				<Download class="size-3.5" aria-hidden="true" />
				<span class="hidden sm:inline">Xuất JSON</span>
			</Button>

			<Button
				type="button"
				variant="outline"
				size="sm"
				onclick={() => fileInputEl?.click()}
			>
				<Upload class="size-3.5" aria-hidden="true" />
				<span class="hidden sm:inline">Nhập JSON</span>
			</Button>
			<input
				bind:this={fileInputEl}
				type="file"
				accept="application/json,.json"
				class="sr-only"
				aria-label="Nhập file kịch bản JSON"
				onchange={handleFileChange}
			/>

			<Button
				type="button"
				variant="ghost"
				size="sm"
				onclick={onResetPreset}
				title="Khôi phục giá trị mặc định của mẫu"
			>
				<RotateCcw class="size-3.5" aria-hidden="true" />
			</Button>

			<Button
				type="button"
				variant="ghost"
				size="icon-sm"
				onclick={onToggleTheme}
				aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
			>
				{#if isDark}
					<Sun class="size-4" aria-hidden="true" />
				{:else}
					<Moon class="size-4" aria-hidden="true" />
				{/if}
			</Button>
		</div>
	</div>

	<div class="border-t bg-muted/40">
		<div class="mx-auto flex max-w-[1440px] flex-wrap items-center gap-2 px-4 py-2 sm:px-6">
			<span class="text-xs font-medium text-muted-foreground">Mô hình mẫu:</span>
			{#each PRESET_SCENARIOS as preset (preset.id)}
				<Button
					type="button"
					size="xs"
					variant={activeScenario.id === preset.id ? 'default' : 'outline'}
					onclick={() => onSelectPreset(preset.id)}
				>
					{preset.name}
				</Button>
			{/each}

			{#if savedScenarios.length > 0}
				<span class="mx-1 h-4 w-px bg-border" aria-hidden="true"></span>
				<span class="text-xs font-medium text-muted-foreground">Đã lưu:</span>
				{#each savedScenarios as saved (saved.id)}
					<div class="inline-flex items-center">
						<Button
							type="button"
							size="xs"
							variant={activeScenario.id === saved.id ? 'secondary' : 'ghost'}
							onclick={() => onLoadSaved(saved)}
						>
							{saved.name}
						</Button>
						<button
							type="button"
							class="ml-0.5 rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
							aria-label={`Xóa kịch bản ${saved.name}`}
							onclick={() => onDeleteSaved(saved.id)}
						>
							<Trash2 class="size-3" aria-hidden="true" />
						</button>
					</div>
				{/each}
			{/if}
		</div>
	</div>
</header>

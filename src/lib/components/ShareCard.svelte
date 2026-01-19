<script lang="ts">
  import logo from '$lib/assets/logo.svg';
  import Trophy from 'phosphor-svelte/lib/Trophy';
  import TrendUp from 'phosphor-svelte/lib/TrendUp';
  import TrendDown from 'phosphor-svelte/lib/TrendDown';
  import { browser } from '$app/environment';

  interface Props {
    username: string;
    profit: number;
    rank: number | null;
  }

  let { username, profit, rank }: Props = $props();

  const formatProfit = (value: number) => {
    const sign = value >= 0 ? '+' : '';
    return `${sign}$${value.toFixed(2)}`;
  };
</script>

<div
  class="share-card relative flex h-[340px] w-[320px] flex-col overflow-hidden rounded-xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 shadow-2xl"
>
  <!-- Background pattern -->
  <div
    class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/30 via-transparent to-transparent"
  ></div>

  <!-- Content -->
  <div class="relative z-10 flex flex-1 flex-col p-5">
    <!-- Header with logo -->
    <div class="mb-4 flex items-center justify-center">
      <img src={logo} alt="Plinko Game" class="h-7 drop-shadow-[0_0_12px_rgba(59,130,246,0.6)]" />
    </div>

    <!-- Main stats card -->
    <div
      class="mb-3 flex-1 rounded-lg border border-blue-700/40 bg-gradient-to-br from-blue-900/60 to-blue-950/60 p-4 backdrop-blur-sm"
    >
      <!-- Username -->
      <div class="mb-3 text-center">
        <p class="text-xs font-medium text-blue-300" style="color: rgb(147, 197, 253);">Player</p>
        <p class="mt-0.5 truncate text-lg font-bold text-white" style="color: rgb(255, 255, 255);">
          {username}
        </p>
      </div>

      <!-- Profit -->
      <div class="mb-3 text-center">
        <p class="text-xs font-medium text-slate-400" style="color: rgb(148, 163, 184);">
          Session Profit
        </p>
        <div class="mt-1 flex items-center justify-center gap-1.5">
          {#if profit >= 0}
            <TrendUp class="size-6 text-green-400" weight="bold" />
            <p class="text-2xl font-bold text-green-400" style="color: rgb(74, 222, 128);">
              {formatProfit(profit)}
            </p>
          {:else}
            <TrendDown class="size-6 text-red-400" weight="bold" />
            <p class="text-2xl font-bold text-red-400" style="color: rgb(248, 113, 113);">
              {formatProfit(profit)}
            </p>
          {/if}
        </div>
      </div>

      <!-- Rank -->
      {#if rank !== null}
        <div class="text-center">
          <div
            class="mx-auto inline-flex items-center gap-1.5 rounded-full bg-blue-800/50 px-3 py-1"
          >
            <Trophy class="size-3.5 text-yellow-400" weight="fill" />
            <span class="text-sm font-bold text-white" style="color: rgb(255, 255, 255);"
              >Rank #{rank}</span
            >
          </div>
        </div>
      {:else}
        <div class="text-center">
          <p class="text-xs text-slate-500" style="color: rgb(100, 116, 139);">Not yet ranked</p>
        </div>
      {/if}
    </div>

    <!-- Footer -->
    <div class="text-center">
      <p class="text-[10px] font-medium text-blue-400" style="color: rgb(96, 165, 250);">
        🎯 Join the game and compete!
      </p>
      <p class="mt-0.5 text-[10px] text-slate-500" style="color: rgb(100, 116, 139);">
        {browser ? window.location.href : ''}
      </p>
    </div>
  </div>
</div>

<style>
  .share-card {
    font-family:
      'Inter',
      system-ui,
      -apple-system,
      sans-serif;
  }
</style>

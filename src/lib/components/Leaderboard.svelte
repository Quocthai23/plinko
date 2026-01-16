<script lang="ts">
  import { leaderboard } from '$lib/stores/leaderboard';
  import { userId } from '$lib/stores/wallet';
  import Trophy from 'phosphor-svelte/lib/Trophy';
  import Crown from 'phosphor-svelte/lib/Crown';
  import Medal from 'phosphor-svelte/lib/Medal';

  const getRankIcon = (index: number) => {
    if (index === 0) return { component: Crown, class: 'text-yellow-400' };
    if (index === 1) return { component: Trophy, class: 'text-gray-300' };
    if (index === 2) return { component: Medal, class: 'text-amber-600' };
    return null;
  };

  const formatProfit = (profit: number) => {
    return profit >= 0 ? `+$${profit.toFixed(2)}` : `-$${Math.abs(profit).toFixed(2)}`;
  };
</script>

<div
  class="rounded-lg border border-blue-700/30 bg-gradient-to-br from-blue-900/50 to-blue-950/50 p-4 backdrop-blur-sm"
>
  <div class="mb-4 flex items-center gap-2">
    <Trophy class="size-6 text-blue-400" weight="fill" />
    <h2 class="text-xl font-bold text-white">Leaderboard</h2>
  </div>

  {#if $leaderboard.length === 0}
    <p class="py-8 text-center text-sm text-slate-400">No players yet. Be the first to play!</p>
  {:else}
    <div class="space-y-2">
      {#each $leaderboard as entry, index}
        {@const isCurrentUser = entry.userId === $userId}
        <div
          class="flex items-center gap-3 rounded-md border p-3 transition {isCurrentUser
            ? 'border-blue-500/60 bg-blue-900/60 ring-2 shadow-lg shadow-blue-500/20 ring-blue-500/30'
            : 'border-blue-800/20 bg-blue-950/40 hover:bg-blue-950/60'}"
        >
          <div class="flex w-8 items-center justify-center">
            {#if getRankIcon(index)}
              {@const icon = getRankIcon(index)}
              {#if icon}
                <svelte:component this={icon.component} class="size-6 {icon.class}" weight="fill" />
              {/if}
            {:else}
              <span class="text-lg font-bold text-slate-400">#{index + 1}</span>
            {/if}
          </div>

          <div class="min-w-0 flex-1">
            <p
              class="truncate font-mono text-sm {isCurrentUser
                ? 'font-bold text-blue-300'
                : 'text-white'}"
            >
              {entry.username}
              {#if isCurrentUser}
                <span class="ml-2 text-xs font-semibold text-blue-400">(You)</span>
              {/if}
            </p>
            <p class="text-xs text-slate-400">{entry.gamesPlayed} games</p>
          </div>

          <div class="text-right">
            <p
              class="text-lg font-bold {entry.totalProfit >= 0 ? 'text-green-400' : 'text-red-400'}"
            >
              {formatProfit(entry.totalProfit)}
            </p>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

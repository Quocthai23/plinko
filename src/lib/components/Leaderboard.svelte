<script lang="ts">
  import { leaderboard } from '$lib/stores/leaderboard';
  import { userId } from '$lib/stores/wallet';
  import Trophy from 'phosphor-svelte/lib/Trophy';
  import Crown from 'phosphor-svelte/lib/Crown';
  import Medal from 'phosphor-svelte/lib/Medal';
  import sideBorder from '$lib/assets/side-border.png';
  import leaderboardBg from '$lib/assets/leaderboard-bg.png';
  import userleaderboardBg from '$lib/assets/user-leaderboard-bg.png';
  import multiplyIcon from '$lib/assets/multiply.svg';
  import { isLeaderboardsOpen } from '$lib/stores/layout';

  const getRankIcon = (index: number) => {
    if (index === 0) return { component: Crown, class: 'text-red-400' };
    if (index === 1) return { component: Trophy, class: 'text-gray-300' };
    if (index === 2) return { component: Medal, class: 'text-amber-600' };
    return null;
  };

  const formatProfit = (profit: number) => {
    return profit >= 0 ? `$${profit.toFixed(2)}` : `$${Math.abs(profit).toFixed(2)}`;
  };
</script>

<div class="relative" style="padding: 0px 25px">
  <div
    class="flex"
    style={`background-image: url(${leaderboardBg}); background-size: cover; background-position: center;`}
  >
    <div class="relative flex-shrink-0">
      <img src={sideBorder} alt="" class="pointer-events-none h-full w-auto" />
    </div>
    <div class="relative flex-1 space-y-2" style="padding: 15px 10px;">
      {#each $leaderboard as entry, index}
        {@const isCurrentUser = entry.userId === $userId}
        <div
          class="relative flex items-center gap-3 transition {isCurrentUser
            ? ''
            : 'border-blue-800/20 bg-blue-950/40 hover:bg-blue-950/60'}"
          style={`height: 60px; padding-right: 7px; background-image: url(${userleaderboardBg}); background-size: cover; background-position: center;`}
        >
          <div class="flex w-8 items-center justify-center">
            {#if getRankIcon(index)}
              {@const icon = getRankIcon(index)}
              {#if icon}
                <svelte:component this={icon.component} class="size-6 {icon.class}" weight="fill" />
              {/if}
            {:else}
              <span class="rank_number">{index + 1}</span>
            {/if}
          </div>

          <div class="min-w-0 flex-1">
            <p class="rank_name {isCurrentUser ? 'font-bold text-blue-300' : 'text-white'}">
              {entry.username}
              {#if isCurrentUser}
                <span class="ml-2 text-xs font-semibold text-blue-400">(You)</span>
              {/if}
            </p>
            <p class="rank_game">{entry.gamesPlayed} games</p>
          </div>

          <div class="text-left">
            <div
              class="rank_balance"
              style="padding: 10px 5px; min-width: 100px; background: #400900; border-radius: 8px;"
            >
              {formatProfit(entry.totalProfit)}
            </div>
          </div>
        </div>
      {/each}
    </div>

    <div class="flex-shrink-0">
      <img
        src={sideBorder}
        alt=""
        class="pointer-events-none h-full w-auto"
        style="transform: scaleX(-1);"
      />
      <div style="position: absolute; top: 20px; right: 0; transform: translateY(-50%);">
        <button
          onclick={() => {
            $isLeaderboardsOpen = false;
          }}
          class="flex size-10 items-center justify-center active:scale-95"
          style={`background-image: url(${multiplyIcon}); background-size: cover; background-position: center; border: none;`}
          aria-label="Side Border Button"
        >
        </button>
      </div>
    </div>
  </div>
</div>

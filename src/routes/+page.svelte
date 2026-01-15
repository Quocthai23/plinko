<script lang="ts">
  import logo from '$lib/assets/logo.svg';
  import Balance from '$lib/components/Balance.svelte';
  import Leaderboard from '$lib/components/Leaderboard.svelte';
  import Tasks from '$lib/components/Tasks.svelte';
  import LiveStatsWindow from '$lib/components/LiveStatsWindow/LiveStatsWindow.svelte';
  import Plinko from '$lib/components/Plinko';
  import Sidebar from '$lib/components/Sidebar';
  import { writeBalanceToLocalStorage } from '$lib/utils/game';
  import { initializeUserId } from '$lib/stores/wallet';
  import { onMount } from 'svelte';
  import { hasActiveBalls } from '$lib/stores/game';

  let activeTab = $state<'game' | 'tasks'>('game');

  onMount(() => {
    initializeUserId();
  });
</script>

<svelte:window onbeforeunload={writeBalanceToLocalStorage} />

<div
  class="relative flex min-h-dvh w-full flex-col bg-gradient-to-b from-slate-900 via-blue-950 to-slate-900"
>
  <!-- Background pattern -->
  <div
    class="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/20 via-transparent to-transparent"
  ></div>

  <nav
    class="sticky top-0 z-10 w-full border-b border-blue-800/30 bg-gradient-to-r from-blue-950/95 to-slate-900/95 px-5 shadow-lg shadow-blue-900/20 backdrop-blur-md"
  >
    <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4">
      <img src={logo} alt="logo" class="h-7 drop-shadow-[0_0_8px_rgba(59,130,246,0.5)] sm:h-8" />

      <div class="flex gap-2">
        <button
          onclick={() => !$hasActiveBalls && (activeTab = 'game')}
          disabled={$hasActiveBalls && activeTab !== 'game'}
          class="rounded-lg px-4 py-2 text-sm font-semibold transition {activeTab === 'game'
            ? 'bg-blue-600 text-white'
            : 'text-blue-300 hover:bg-blue-900/50'} disabled:cursor-not-allowed disabled:opacity-50"
          title={$hasActiveBalls && activeTab !== 'game' ? 'Wait for balls to finish dropping' : ''}
        >
          Mini Game
        </button>
        <button
          onclick={() => !$hasActiveBalls && (activeTab = 'tasks')}
          disabled={$hasActiveBalls && activeTab !== 'tasks'}
          class="rounded-lg px-4 py-2 text-sm font-semibold transition {activeTab === 'tasks'
            ? 'bg-blue-600 text-white'
            : 'text-blue-300 hover:bg-blue-900/50'} disabled:cursor-not-allowed disabled:opacity-50"
          title={$hasActiveBalls && activeTab !== 'tasks'
            ? 'Wait for balls to finish dropping'
            : ''}
        >
          Tasks
        </button>
      </div>

      <div class="flex items-center gap-3">
        <Balance />
      </div>
    </div>
  </nav>

  <div class="relative z-0 flex-1 px-5">
    <div class="mx-auto mt-5 min-w-[300px] max-w-xl md:mt-10 lg:max-w-[1400px]">
      {#if activeTab === 'game'}
        <div class="flex flex-col gap-5 lg:flex-row">
          <!-- Left sidebar -->
          <div class="lg:w-80 lg:shrink-0">
            <div class="sticky top-20">
              <Sidebar />
            </div>
          </div>

          <!-- Main game area -->
          <div class="min-w-0 flex-1">
            <div class="game-container overflow-hidden rounded-lg shadow-2xl shadow-blue-900/30">
              <div class="snapshot-root rounded-lg bg-slate-950">
                <Plinko />
              </div>
            </div>
          </div>

          <!-- Right sidebar with leaderboard -->
          <div class="lg:w-80 lg:shrink-0">
            <div class="sticky top-20">
              <Leaderboard />
            </div>
          </div>
        </div>
      {:else}
        <div class="mx-auto max-w-2xl">
          <Tasks />
        </div>
      {/if}
    </div>
  </div>

  <LiveStatsWindow />
</div>

<style lang="postcss">
  @reference "../app.css";

  :global(body) {
    @apply bg-slate-900;
  }
</style>

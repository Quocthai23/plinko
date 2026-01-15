<script lang="ts">
  import logo from '$lib/assets/logo.svg';
  import Balance from '$lib/components/Balance.svelte';
  import Leaderboard from '$lib/components/Leaderboard.svelte';
  import LiveStatsWindow from '$lib/components/LiveStatsWindow/LiveStatsWindow.svelte';
  import Plinko from '$lib/components/Plinko';
  import Sidebar from '$lib/components/Sidebar';
  import { writeBalanceToLocalStorage } from '$lib/utils/game';
  import { initializeUserId } from '$lib/stores/wallet';
  import { onMount } from 'svelte';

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
    <div class="mx-auto flex h-16 max-w-7xl items-center justify-between">
      <img src={logo} alt="logo" class="h-7 drop-shadow-[0_0_8px_rgba(59,130,246,0.5)] sm:h-8" />
      <div class="mx-auto">
        <Balance />
      </div>
    </div>
  </nav>

  <div class="relative z-0 flex-1 px-5">
    <div class="mx-auto mt-5 max-w-xl min-w-[300px] md:mt-10 lg:max-w-[1400px]">
      <div class="flex flex-col gap-5 lg:flex-row">
        <!-- Left sidebar -->
        <div class="lg:w-80 lg:shrink-0">
          <div class="sticky top-20">
            <Sidebar />
          </div>
        </div>

        <!-- Main game area -->
        <div class="min-w-0 flex-1">
          <div class="overflow-hidden rounded-lg shadow-2xl shadow-blue-900/30">
            <Plinko />
          </div>
        </div>

        <!-- Right sidebar with leaderboard -->
        <div class="lg:w-80 lg:shrink-0">
          <div class="sticky top-20">
            <Leaderboard />
          </div>
        </div>
      </div>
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

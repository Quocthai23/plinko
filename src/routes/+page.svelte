<script lang="ts">
  import logo from '$lib/assets/logo.svg';
  import Balance from '$lib/components/Balance.svelte';
  import Leaderboard from '$lib/components/Leaderboard.svelte';
  import ShareCard from '$lib/components/ShareCard.svelte';
  import Tasks from '$lib/components/Tasks.svelte';
  import LiveStatsWindow from '$lib/components/LiveStatsWindow/LiveStatsWindow.svelte';
  import Plinko from '$lib/components/Plinko';
  import Sidebar from '$lib/components/Sidebar';
  import { writeBalanceToLocalStorage } from '$lib/utils/game';
  import { initializeUserId } from '$lib/stores/wallet';
  import { snapshotShareCard } from '$lib/utils/snapshot';
  import { onMount } from 'svelte';
  import ShareNetwork from 'phosphor-svelte/lib/ShareNetwork';
  import Camera from 'phosphor-svelte/lib/Camera';
  import Gear from 'phosphor-svelte/lib/Gear';
  import Trophy from 'phosphor-svelte/lib/Trophy';
  import X from 'phosphor-svelte/lib/X';
  import { balance, hasActiveBalls, sessionProfit } from '$lib/stores/game';
  import { username, userId } from '$lib/stores/wallet';
  import { leaderboard } from '$lib/stores/leaderboard';

  let activeTab = $state<'game' | 'tasks'>('game');
  let isCapturing = $state(false);
  let snapshotImage = $state<string | null>(null);
  let showSnapshotModal = $state(false);
  let shareCardElement = $state<HTMLElement | null>(null);
  let showLeaderboardModal = $state(false);

  // Get user's rank from leaderboard
  const getUserRank = (): number | null => {
    const userEntry = $leaderboard.findIndex((entry) => entry.userId === $userId);
    return userEntry !== -1 ? userEntry + 1 : null;
  };

  const takeSnapshot = async () => {
    if (isCapturing || !shareCardElement) return;

    try {
      isCapturing = true;

      const result = await snapshotShareCard(shareCardElement, {
        username: $username,
        profit: $sessionProfit,
      });

      snapshotImage = result.imageUrl;
      showSnapshotModal = true;
    } catch (error) {
      console.error('Failed to take snapshot:', error);
      alert('Failed to take snapshot. Please try again.');
    } finally {
      isCapturing = false;
    }
  };

  const downloadSnapshot = () => {
    if (!snapshotImage) return;
    const link = document.createElement('a');
    link.href = snapshotImage;
    link.download = `plinko-highscore-${Date.now()}.png`;
    link.click();
  };

  const shareSnapshot = async () => {
    if (!snapshotImage) return;

    try {
      const response = await fetch(snapshotImage);
      const blob = await response.blob();
      const file = new File([blob], `plinko-highscore-${Date.now()}.png`, { type: 'image/png' });

      const shareData = {
        title: 'Plinko Game 🎯',
        text: `${$username} made ${$sessionProfit >= 0 ? '+' : ''}$${$sessionProfit.toFixed(2)} in Plinko! 🎮`,
        files: [file],
      };

      if (navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        downloadSnapshot();
        alert('📱 Sharing not supported on this device. Image downloaded instead!');
      }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') {
        console.error('Error sharing:', error);
        downloadSnapshot();
        alert('Unable to share. Image downloaded instead.');
      }
    }
  };

  const closeSnapshotModal = () => {
    showSnapshotModal = false;
    snapshotImage = null;
  };

  const shareGame = async () => {
    const shareData = {
      title: 'Plinko Game 🎯',
      text: `Check out my Plinko game! 🎮\nUsername: ${$username}\nBalance: $${$balance.toFixed(2)}\n\nPlay now and compete on the leaderboard!`,
      url: window.location.href,
    };

    try {
      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        // Fallback: Copy to clipboard
        const textToShare = `${shareData.text}\n\n${shareData.url}`;
        await navigator.clipboard.writeText(textToShare);
        alert('📋 Game link copied to clipboard!');
      }
    } catch (error) {
      // User cancelled or error occurred
      if (error instanceof Error && error.name !== 'AbortError') {
        console.error('Error sharing:', error);
        // Try clipboard as final fallback
        try {
          await navigator.clipboard.writeText(window.location.href);
          alert('Link copied to clipboard!');
        } catch (clipboardError) {
          console.error('Clipboard error:', clipboardError);
          alert('Unable to share. Please copy the URL manually.');
        }
      }
    }
  };

  onMount(() => {
    initializeUserId();
  });
</script>

<svelte:window onbeforeunload={writeBalanceToLocalStorage} />

<div
  class="relative flex min-h-screen w-full flex-col bg-gradient-to-b from-slate-900 via-blue-950 to-slate-900"
>
  <!-- Background pattern -->
  <div
    class="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/20 via-transparent to-transparent"
  ></div>

  <nav
    class="sticky top-0 z-10 w-full border-b border-blue-800/30 bg-gradient-to-r from-blue-950/95 to-slate-900/95 px-3 shadow-lg shadow-blue-900/20 backdrop-blur-md sm:px-5"
  >
    <div class="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 sm:h-16 sm:gap-4">
      <img
        src={logo}
        alt="logo"
        class="h-6 drop-shadow-[0_0_8px_rgba(59,130,246,0.5)] sm:h-7 md:h-8"
      />

      <div class="flex gap-1 sm:gap-2">
        <button
          onclick={() => !$hasActiveBalls && (activeTab = 'game')}
          disabled={$hasActiveBalls && activeTab !== 'game'}
          class="rounded-lg px-2 py-1.5 text-xs font-semibold transition sm:px-4 sm:py-2 sm:text-sm {activeTab ===
          'game'
            ? 'bg-blue-600 text-white'
            : 'text-blue-300 hover:bg-blue-900/50'} disabled:cursor-not-allowed disabled:opacity-50"
          title={$hasActiveBalls && activeTab !== 'game' ? 'Wait for balls to finish dropping' : ''}
        >
          Game
        </button>
        <button
          onclick={() => !$hasActiveBalls && (activeTab = 'tasks')}
          disabled={$hasActiveBalls && activeTab !== 'tasks'}
          class="rounded-lg px-2 py-1.5 text-xs font-semibold transition sm:px-4 sm:py-2 sm:text-sm {activeTab ===
          'tasks'
            ? 'bg-blue-600 text-white'
            : 'text-blue-300 hover:bg-blue-900/50'} disabled:cursor-not-allowed disabled:opacity-50"
          title={$hasActiveBalls && activeTab !== 'tasks'
            ? 'Wait for balls to finish dropping'
            : ''}
        >
          Tasks
        </button>
      </div>

      <div class="flex items-center gap-2 sm:gap-3">
        <Balance />
        <button
          onclick={takeSnapshot}
          disabled={isCapturing}
          class="rounded-lg bg-blue-800/50 p-1.5 text-blue-300 transition hover:bg-blue-700/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 sm:p-2"
          title="Snapshot Highscore"
        >
          <Camera class="size-4 sm:size-5" weight="fill" />
        </button>
        <button
          onclick={shareGame}
          class="rounded-lg bg-blue-800/50 p-1.5 text-blue-300 transition hover:bg-blue-700/50 hover:text-white sm:p-2"
          title="Share"
        >
          <ShareNetwork class="size-4 sm:size-5" weight="fill" />
        </button>
      </div>
    </div>
  </nav>

  <div class="relative z-0 flex flex-1 flex-col overflow-hidden px-2 sm:px-5">
    <div
      class="mx-auto mt-2 flex h-full w-full max-w-xl min-w-[300px] flex-col sm:mt-5 lg:max-w-[1400px]"
    >
      {#if activeTab === 'game'}
        <div class="flex h-full flex-col gap-2 sm:gap-5 lg:flex-row">
          <!-- Mobile: Compact Settings above game + Leaderboard button -->
          <div class="flex flex-col gap-2 lg:hidden">
            <div
              class="max-h-[30vh] overflow-y-auto rounded-lg border border-blue-700/30 bg-gradient-to-br from-blue-900/50 to-blue-950/50 p-3 backdrop-blur-sm"
            >
              <Sidebar />
            </div>
            <button
              onclick={() => (showLeaderboardModal = true)}
              class="flex items-center justify-center gap-2 rounded-lg bg-blue-900/50 px-4 py-2 text-sm font-semibold text-blue-300 transition hover:bg-blue-800/50"
            >
              <Trophy class="size-4" weight="fill" />
              Leaderboard
            </button>
          </div>

          <!-- Left sidebar - Desktop only -->
          <div class="hidden lg:flex lg:w-80 lg:shrink lg:basis-80 lg:flex-col">
            <div class="overflow-y-auto pt-0" style="max-height: calc(100vh - 8rem);">
              <Sidebar />
            </div>
          </div>

          <!-- Main game area -->
          <div class="flex min-w-0 flex-col lg:w-[660px] lg:max-w-[660px]">
            <div class="game-container overflow-hidden rounded-lg shadow-2xl shadow-blue-900/30">
              <Plinko />
            </div>
          </div>

          <!-- Right sidebar with leaderboard - Desktop only -->
          <div class="hidden lg:flex lg:w-96 lg:min-w-[280px] lg:shrink lg:basis-96 lg:flex-col">
            <div class="overflow-y-auto pt-0" style="max-height: calc(100vh - 8rem);">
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

  <!-- Mobile Leaderboard Modal -->
  {#if showLeaderboardModal}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm lg:hidden"
      onclick={() => (showLeaderboardModal = false)}
    >
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-xl bg-slate-900 shadow-2xl"
        onclick={(e) => e.stopPropagation()}
      >
        <div
          class="sticky top-0 z-10 flex items-center justify-between border-b border-blue-800/30 bg-blue-950/95 px-4 py-3 backdrop-blur-sm"
        >
          <h3 class="text-lg font-bold text-white">Leaderboard</h3>
          <button
            onclick={() => (showLeaderboardModal = false)}
            class="text-slate-400 transition hover:text-white"
          >
            <X class="size-6" weight="bold" />
          </button>
        </div>
        <div class="p-4">
          <Leaderboard />
        </div>
      </div>
    </div>
  {/if}

  <!-- Off-screen ShareCard for snapshot capture -->
  <div class="fixed top-0 left-[-9999px]">
    <div bind:this={shareCardElement}>
      <ShareCard username={$username} profit={$sessionProfit} rank={getUserRank()} />
    </div>
  </div>

  <!-- Snapshot Modal -->
  {#if showSnapshotModal && snapshotImage}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onclick={closeSnapshotModal}
    >
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="relative w-full max-w-[420px] overflow-hidden rounded-xl bg-slate-900 shadow-2xl"
        onclick={(e) => e.stopPropagation()}
      >
        <!-- Header -->
        <div
          class="flex items-center justify-between border-b border-blue-800/30 bg-blue-950/50 px-6 py-4"
        >
          <h3 class="text-xl font-bold text-white">Your Snapshot</h3>
          <button
            onclick={closeSnapshotModal}
            class="text-slate-400 transition hover:text-white"
            aria-label="Close"
          >
            <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <!-- Image Preview -->
        <div class="max-h-[60vh] overflow-auto bg-slate-950/50 p-6">
          <img
            src={snapshotImage}
            alt="Snapshot preview"
            class="mx-auto max-h-[55vh] max-w-full rounded-lg object-contain shadow-xl"
          />
        </div>

        <!-- Actions -->
        <div class="flex flex-col gap-3 border-t border-blue-800/30 bg-blue-950/50 px-6 py-4">
          <button
            onclick={downloadSnapshot}
            class="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            <Camera class="size-5" weight="fill" />
            Download
          </button>
          <button
            onclick={shareSnapshot}
            class="flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 px-6 py-3 font-semibold text-white transition hover:bg-green-700"
          >
            <ShareNetwork class="size-5" weight="fill" />
            Share
          </button>
        </div>
      </div>
    </div>
  {/if}
</div>

<style lang="postcss">
  @reference "../app.css";

  :global(body) {
    @apply bg-slate-900;
  }
</style>

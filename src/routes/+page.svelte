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
  import background from '$lib/assets/bg.svg';
  import cameraIcon from '$lib/assets/snapshot-button.png';
  import leaderboardIcon from '$lib/assets/leaderboard-button.png';
  import musicOnIcon from '$lib/assets/mson-button.png';
  import musicOffIcon from '$lib/assets/msoff-button.png';
  import nameTag from '$lib/assets/name-tag.png';

  let activeTab = $state<'game' | 'tasks'>('game');
  let isCapturing = $state(false);
  let snapshotImage = $state<string | null>(null);
  let showSnapshotModal = $state(false);
  let shareCardElement = $state<HTMLElement | null>(null);
  let showLeaderboardModal = $state(false);
  let isMusicOn = $state(true);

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

  const changeIconMusic = () => {
    isMusicOn = !isMusicOn;
  };

  onMount(() => {
    initializeUserId();
  });
</script>

<svelte:window onbeforeunload={writeBalanceToLocalStorage} />

<div
  class="relative flex min-h-screen w-full flex-col bg-[#5DCCF4]"
  style="background-image: url({background}); background-size: cover; background-position: center; background-repeat: no-repeat;"
>
  {#if activeTab === 'game'}
    <!-- Top Bar - Figma Style -->
    <header class="w-full px-3 py-2 sm:px-4">
      <div class="mx-auto flex max-w-md items-center justify-between">
        <!-- User Badge with Avatar and Balance -->
        <div class="flex items-center gap-2">
          <!-- <img src={logo} alt="avatar" class="h-10 w-10 rounded-full sm:h-12 sm:w-12" /> -->
          <div
            class="relative flex flex-col items-start"
            style="background-image: url({nameTag}); background-size: cover; background-repeat: no-repeat; background-position: center; height: 70px; width: 220px;"
          >
            <span class="tag_name_text">{$username}</span>
            <span class="tag_name_balance text-sm font-black text-amber-950"
              >$ {$balance.toFixed(2)}</span
            >
          </div>
        </div>

        <!-- Utility Icons -->
        <div class="flex items-center gap-2">
          <button
            onclick={takeSnapshot}
            disabled={isCapturing}
            class="rounded-lg bg-transparent transition hover:-translate-y-0.5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            title="Snapshot"
          >
            <img src={cameraIcon} alt="Snapshot" class="size-10" />
          </button>
          <button
            onclick={() => (showLeaderboardModal = true)}
            class="rounded-lg bg-transparent transition hover:-translate-y-0.5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            title="Leaderboard"
          >
            <img src={leaderboardIcon} alt="Leaderboard" class="size-10" />
          </button>
          <button
            onclick={changeIconMusic}
            class="rounded-lg bg-transparent transition hover:-translate-y-0.5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            title="Music/Share"
          >
            <img
              src={isMusicOn ? musicOnIcon : musicOffIcon}
              aria-label={isMusicOn ? 'music on' : 'music off'}
              alt="Music Button"
              class="size-10"
            />
          </button>
        </div>
      </div>
    </header>

    <!-- Main Content Area - Single Column Mobile-First -->
    <main class="relative z-0 flex flex-1 flex-col overflow-y-auto px-3 pb-4">
      <div class="mx-auto flex w-full max-w-md flex-col gap-3">
        <!-- Plinko Game Board -->
        <div class="game-container overflow-hidden rounded-lg shadow-xl">
          <Plinko />
        </div>

        <!-- Bet Controls Section (formerly Sidebar) -->
        <div class="w-full">
          <Sidebar bind:activeTab />
        </div>
      </div>
    </main>
  {:else}
    <!-- Tasks Tab -->
    <div class="relative z-0 flex flex-1 flex-col overflow-y-auto bg-[#5DCCF4] px-3 pt-4 pb-4">
      <div class="mx-auto w-full max-w-md">
        <button
          onclick={() => (activeTab = 'game')}
          class="mb-4 flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 font-bold text-amber-900 shadow-md transition hover:bg-amber-400"
        >
          ← Back to Game
        </button>
        <Tasks />
      </div>
    </div>
  {/if}

  <LiveStatsWindow />

  <!-- Mobile Leaderboard Modal -->
  {#if showLeaderboardModal}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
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

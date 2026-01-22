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
  import { balance, hasActiveBalls, sessionProfit } from '$lib/stores/game';
  import { username, userId } from '$lib/stores/wallet';
  import { leaderboard } from '$lib/stores/leaderboard';
  import background from '$lib/assets/bg.svg';
  import cameraIcon from '$lib/assets/snapshot-button.png';
  import leaderboardIcon from '$lib/assets/leaderboard-button.png';
  import musicOnIcon from '$lib/assets/mson-button.png';
  import musicOffIcon from '$lib/assets/msoff-button.png';
  import nameTag from '$lib/assets/name-tag.png';
  import rankBanner from '$lib/assets/rank-banner.png';
  import bottomBorder from '$lib/assets/bottom-border.png';
  import stripBorder from '$lib/assets/strip-border.png';
  import { isLeaderboardsOpen, isTaskListOpen } from '$lib/stores/layout';
  import taskBanner from '$lib/assets/task-banner.png';
  import starBanner from '$lib/assets/star-banner.png';
  import snapshotBanner from '$lib/assets/snapshot-banner.png';
  import snapshotBottomBar from '$lib/assets/snapshot-bottom-bar.png';

  let activeTab = $state<'game' | 'tasks'>('game');
  let isCapturing = $state(false);
  let snapshotImage = $state<string | null>(null);
  let showSnapshotModal = $state(false);
  let shareCardElement = $state<HTMLElement | null>(null);
  let isMusicOn = $state(true);

  // Get user's rank from leaderboard
  const getUserRank = (): number | null => {
    const userEntry = $leaderboard.findIndex((entry) => entry.userId === $userId);
    return userEntry !== -1 ? userEntry + 1 : null;
  };

  const takeSnapshot = async () => {
    if (isCapturing) return;

    try {
      isCapturing = true;
      showSnapshotModal = true;

      // Wait for modal to render
      await new Promise((resolve) => setTimeout(resolve, 100));

      if (!shareCardElement) {
        throw new Error('ShareCard element not found');
      }

      const result = await snapshotShareCard(shareCardElement, {
        username: $username,
        profit: $sessionProfit,
      });

      snapshotImage = result.imageUrl;
    } catch (error) {
      console.error('Failed to take snapshot:', error);
      alert('Failed to take snapshot. Please try again.');
      showSnapshotModal = false;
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
            onclick={() => ($isLeaderboardsOpen = true)}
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
        <div class="game-container overflow-hidden rounded-lg">
          <Plinko />
        </div>

        <!-- Bet Controls Section (formerly Sidebar) -->
        <div class="w-full">
          <Sidebar bind:activeTab />
        </div>
      </div>
    </main>
  {/if}

  <LiveStatsWindow />

  {#if $isTaskListOpen}
    <!-- Tasks Tab -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onclick={() => ($isTaskListOpen = false)}
    >
      <div
        class="w-full overflow-y-auto rounded-xl bg-transparent"
        onclick={(e) => e.stopPropagation()}
      >
        <div class="relative select-none">
          <div class="mx-auto" style:max-width={`390px`}>
            <img
              src={taskBanner}
              alt="Tasks"
              class="pointer-events-none w-full"
              style="position: relative; top: 4px;"
            />
          </div>
          <div class="mx-auto" style:max-width={`450px`}>
            <!-- Top Strip Border - Outside canvas -->
            <img
              src={stripBorder}
              alt=""
              class="pointer-events-none w-full"
              style="position: relative; top: 2px;"
            />
          </div>
        </div>
        <!-- <button
          onclick={() => ($isTaskListOpen = false)}
          class="mb-4 flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 font-bold text-amber-900 shadow-md transition hover:bg-amber-400"
        >
          ← Back to Game
        </button> -->
        <div style:max-width={`450px`} class="mx-auto">
          <Tasks />
        </div>
        <div class="mx-auto" style:max-width={`450px`}>
          <img src={stripBorder} alt="" class="pointer-events-none w-full" style="height: auto;" />
        </div>
        <div class="mx-auto" style:max-width={`450px`}>
          <img src={bottomBorder} alt="" class="pointer-events-none w-full" style="height: auto;" />
        </div>
      </div>
    </div>
  {/if}

  <!-- Mobile Leaderboard Modal -->
  {#if $isLeaderboardsOpen}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onclick={() => ($isLeaderboardsOpen = false)}
    >
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="w-full max-w-md overflow-y-auto rounded-xl bg-transparent"
        onclick={(e) => e.stopPropagation()}
      >
        <div class="relative select-none">
          <div class="mx-auto" style:max-width={`400px`}>
            <!-- FATE Banner - Outside canvas -->
            <img
              src={rankBanner}
              alt="FATE"
              class="pointer-events-none w-full"
              style="position: relative; top: 4px;"
            />

            <!-- Top Strip Border - Outside canvas -->
            <img
              src={stripBorder}
              alt=""
              class="pointer-events-none w-full"
              style="position: relative; top: 2px;"
            />
          </div>
        </div>
        <div style:max-width={`400px`} class="mx-auto">
          <Leaderboard />
        </div>
        <div class="mx-auto" style:max-width={`400px`}>
          <img src={stripBorder} alt="" class="pointer-events-none w-full" style="height: auto;" />
        </div>
        <div class="mx-auto" style:max-width={`400px`}>
          <img src={bottomBorder} alt="" class="pointer-events-none w-full" style="height: auto;" />
        </div>
      </div>
    </div>
  {/if}

  <!-- Off-screen ShareCard for snapshot capture -->
  <div class="fixed left-[-9999px] top-0">
    <div bind:this={shareCardElement} style:max-width={`370px`}>
      <div class="relative select-none">
        <div class="mx-auto" style:max-width={`350px`}>
          <!-- Snapshot Banner -->
          <img
            src={snapshotBanner}
            alt="snapshot banner"
            class="pointer-events-none w-full"
            style="position: relative; top: 4px;"
          />
        </div>
      </div>
      <!-- ShareCard -->
      <div style:max-width={`370px`} class="mx-auto">
        <ShareCard
          username={$username}
          profit={$sessionProfit}
          rank={getUserRank()}
          onDownload={downloadSnapshot}
          onShare={shareSnapshot}
          onClose={closeSnapshotModal}
        />
      </div>
      <div class="mx-auto" style:max-width={`370px`}>
        <img src={stripBorder} alt="" class="pointer-events-none w-full" style="height: auto;" />
      </div>
      <div class="mx-auto" style:max-width={`400px`}>
        <img
          src={snapshotBottomBar}
          alt=""
          class="pointer-events-none w-full"
          style="height: auto;"
        />
      </div>
    </div>
  </div>

  <!-- Snapshot Modal -->
  {#if showSnapshotModal}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onclick={closeSnapshotModal}
    >
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="w-full max-w-md overflow-y-auto rounded-xl bg-transparent"
        onclick={(e) => e.stopPropagation()}
      >
        <div class="relative select-none">
          <div class="mx-auto" style:max-width={`350px`}>
            <!-- Snapshot Banner -->
            <img
              src={snapshotBanner}
              alt="snapshot banner"
              class="pointer-events-none w-full"
              style="position: relative; top: 4px;"
            />
          </div>
        </div>
        <!-- Always show live ShareCard -->
        <div style:max-width={`370px`} class="mx-auto">
          <ShareCard
            username={$username}
            profit={$sessionProfit}
            rank={getUserRank()}
            onDownload={downloadSnapshot}
            onShare={shareSnapshot}
            onClose={closeSnapshotModal}
          />
        </div>
        <div class="mx-auto" style:max-width={`370px`}>
          <img src={stripBorder} alt="" class="pointer-events-none w-full" style="height: auto;" />
        </div>

        <!-- Download and Share buttons -->
        <!-- <div class="mx-auto flex gap-3 px-6 py-4" style:max-width={`370px`}>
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
        </div> -->
        <div class="mx-auto" style:max-width={`400px`}>
          <img
            src={snapshotBottomBar}
            alt=""
            class="pointer-events-none w-full"
            style="height: auto;"
          />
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

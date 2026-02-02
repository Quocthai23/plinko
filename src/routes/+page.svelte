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
  import { balance, hasActiveBalls, sessionProfit, isGameStarted } from '$lib/stores/game';
  import { username, userId } from '$lib/stores/wallet';
  import { leaderboard } from '$lib/stores/leaderboard';
  import { isSoundEnabled } from '$lib/stores/settings';
  import background from '$lib/assets/bg.svg';
  import cameraIcon from '$lib/assets/snapshot-button.png';
  import leaderboardIcon from '$lib/assets/leaderboard-button.png';
  import musicOnIcon from '$lib/assets/mson-button.png';
  import musicOffIcon from '$lib/assets/msoff-button.png';
  import startButtonIcon from '$lib/assets/start-button.png';
  import nameTag from '$lib/assets/name-tag.png';
  import rankBanner from '$lib/assets/rank-banner.png';
  import bottomBorder from '$lib/assets/bottom-border.png';
  import stripBorder from '$lib/assets/strip-border.png';
  import { isLeaderboardsOpen, isTaskListOpen } from '$lib/stores/layout';
  import taskBanner from '$lib/assets/task-banner.png';
  import snapshotBanner from '$lib/assets/snapshot-banner.png';
  import snapshotBottomBar from '$lib/assets/snapshot-bottom-bar.png';

  let activeTab = $state<'game' | 'tasks'>('game');
  let isCapturing = $state(false);
  let snapshotImage = $state<string | null>(null);
  let showSnapshotModal = $state(false);
  let shareCardElement = $state<HTMLElement | null>(null);
  let gameContainer = $state<HTMLElement | null>(null);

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
      // alert('Failed to take snapshot. Please try again.');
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
        title: 'Plinko Game 🎰',
        text: `${$username} made ${$sessionProfit >= 0 ? '+' : ''}$${$sessionProfit.toFixed(2)} in Plinko! 🚀`,
        files: [file],
      };

      if (navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        downloadSnapshot();
      }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') {
        console.error('Error sharing:', error);
        downloadSnapshot();
      }
    }
  };

  const closeSnapshotModal = () => {
    showSnapshotModal = false;
    snapshotImage = null;
  };

  const changeIconMusic = () => {
    $isSoundEnabled = !$isSoundEnabled;
  };

  const startGame = () => {
    $isGameStarted = true;
    // setTimeout(() => {
    //   gameContainer?.scrollIntoView({ behavior: 'smooth' });
    // }, 100);
  };

  let wasGameActive = false;
  $effect(() => {
    if ($hasActiveBalls && !wasGameActive) {
      gameContainer?.scrollIntoView({ behavior: 'smooth' });
    }
    wasGameActive = $hasActiveBalls;
  });

  onMount(() => {
    initializeUserId();
  });
</script>

<div
  class="relative flex min-h-screen w-full flex-col bg-[#5DCCF4]"
  style="background-image: url({background}); background-size: cover; background-position: center; background-repeat: no-repeat;"
>
  {#if !$isGameStarted}
    <div
      class="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm"
    >
      <div class="relative flex flex-col items-center">
        <div class="mb-8 animate-bounce">
          <img src={logo} alt="Plinko Logo" class="h-32 w-32 drop-shadow-2xl" />
        </div>

        <h1
          class="mb-12 text-5xl font-black tracking-tighter text-white drop-shadow-[0_5px_5px_rgba(0,0,0,0.5)]"
        >
          PLINKO
        </h1>
        <button
          onclick={startGame}
          class="group relative transition-transform hover:scale-110 active:scale-95"
        >
          <img src={startButtonIcon} alt="Start Game" class="h-20 w-auto" />
          <span
            class="absolute inset-0 flex items-center justify-center pb-2 text-2xl font-black text-white"
          ></span>
        </button>

        <div class="mt-8 text-sm font-bold text-white/80">Ready to try your luck?</div>
      </div>
    </div>
  {/if}

  {#if activeTab === 'game'}
    <!-- Top Bar - Figma Style -->
    <header class="w-full px-3 py-2 sm:px-4">
      <div class="mx-auto flex max-w-md items-center justify-between">
        <!-- User Badge with Avatar and Balance -->
        <div class="flex items-center gap-2">
          <div
            class="relative flex flex-col items-end"
            style="background-image: url({nameTag}); background-size: cover; background-repeat: no-repeat; background-position: center; height: 70px; width: 220px;"
          >
            <span class="tag_name_text">{$username}</span>
            <span class="tag_name_balance px-[14px] text-base font-black text-[#A2520A]"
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
          <!-- <button
            onclick={() => ($isLeaderboardsOpen = true)}
            class="rounded-lg bg-transparent transition hover:-translate-y-0.5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            title="Leaderboard"
          >
            <img src={leaderboardIcon} alt="Leaderboard" class="size-10" />
          </button> -->
          <button
            onclick={changeIconMusic}
            class="rounded-lg bg-transparent transition hover:-translate-y-0.5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            title="Sound"
          >
            <img
              src={$isSoundEnabled ? musicOnIcon : musicOffIcon}
              aria-label={$isSoundEnabled ? 'sound on' : 'sound off'}
              alt="Sound Button"
              class="size-10"
            />
          </button>
        </div>
      </div>
    </header>

    <!-- Main Content Area -->
    <main class="relative z-0 flex flex-1 flex-col px-3 pb-20">
      <div class="mx-auto flex w-full max-w-md flex-col gap-3">
        <!-- Plinko Game Board -->
        <div class="game-container overflow-hidden rounded-lg" bind:this={gameContainer}>
          <Plinko />
        </div>

        <!-- Bet Controls Section -->
        <div class="w-full">
          <Sidebar bind:activeTab />
        </div>
      </div>
    </main>
  {/if}

  <LiveStatsWindow />

  {#if $isTaskListOpen}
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
            <img
              src={stripBorder}
              alt=""
              class="pointer-events-none w-full"
              style="position: relative; top: 2px;"
            />
          </div>
        </div>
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
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onclick={() => ($isLeaderboardsOpen = false)}
    >
      <div
        class="w-full max-w-md overflow-y-auto rounded-xl bg-transparent"
        onclick={(e) => e.stopPropagation()}
      >
        <div class="relative select-none">
          <div class="mx-auto" style:max-width={`400px`}>
            <img
              src={rankBanner} 
              alt="FATE"
              class="pointer-events-none w-full"
              style="position: relative; top: 4px;"
            />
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
  <div class="fixed top-0 left-[-9999px]">
    <div bind:this={shareCardElement} style:max-width={`370px`}>
      <div class="relative select-none">
        <div class="mx-auto" style:max-width={`350px`}>
          <img
            src={snapshotBanner}
            alt="snapshot banner"
            class="pointer-events-none w-full"
            style="position: relative; top: 4px;"
          />
        </div>
      </div>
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
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onclick={closeSnapshotModal}
    >
      <div
        class="w-full max-w-md overflow-y-auto rounded-xl bg-transparent"
        onclick={(e) => e.stopPropagation()}
      >
        <div class="relative select-none">
          <div class="mx-auto" style:max-width={`350px`}>
            <img
              src={snapshotBanner}
              alt="snapshot banner"
              class="pointer-events-none w-full"
              style="position: relative; top: 4px;"
            />
          </div>
        </div>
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
  {/if}
</div>

<style lang="postcss">
  @reference "../app.css";

  :global(body) {
    @apply bg-slate-900;
  }
</style>

<script lang="ts">
  import logo from '$lib/assets/logo.svg';
  import Trophy from 'phosphor-svelte/lib/Trophy';
  import TrendUp from 'phosphor-svelte/lib/TrendUp';
  import TrendDown from 'phosphor-svelte/lib/TrendDown';
  import { browser } from '$app/environment';
  import snapshotSideBorder from '$lib/assets/snapshot-side-border.png';
  import multiplyIcon from '$lib/assets/multiply.svg';
  import rektonLogo from '$lib/assets/rekton.png';
  import snapshotBottomBar from '$lib/assets/snapshot-bottom-bar.png';
  import starBanner from '$lib/assets/star-banner.png';
  import snapshotInviteBg from '$lib/assets/snapshot-invite-bg.png';
  import snapshotBar from '$lib/assets/snapshot-bar.png';
  import goldIcon from '$lib/assets/gold-icon.png';
  import holyIcon from '$lib/assets/holy-icon.png';
  import downloadIcon from '$lib/assets/download-icon.png';
  import shareIcon from '$lib/assets/share-icon.png';
  import snapshotBg from '$lib/assets/snapshot-bg.png';

  interface Props {
    username: string;
    profit: number;
    rank: number | null;
    onDownload?: () => void;
    onShare?: () => void;
    onClose?: () => void;
  }

  let { username, profit, rank, onDownload, onShare, onClose }: Props = $props();

  const formatProfit = (value: number) => {
    const sign = value >= 0 ? '+' : '';
    return `${sign}$${value.toFixed(2)}`;
  };
</script>

<div class="share-card relative" style="padding: 0px 10px">
  <!-- Background pattern -->
  <div class="flex">
    <div class="relative flex-shrink-0">
      <img src={snapshotSideBorder} alt="" class="pointer-events-none h-full w-auto" />
      <div style="position: absolute; top: 5px; right: -3px; transform: translateY(-50%);">
        <button
          onclick={onDownload}
          class="flex size-11 items-center justify-center active:scale-95"
          style={`background-image: url(${downloadIcon}); background-size: cover; background-position: center; border: none;`}
          aria-label="Download Snapshot"
        >
        </button>
      </div>
      <div style="position: absolute; top: 55px; right: -3px; transform: translateY(-50%);">
        <button
          onclick={onShare}
          class="flex size-11 items-center justify-center active:scale-95"
          style={`background-image: url(${shareIcon}); background-size: cover; background-position: center; border: none;`}
          aria-label="Share Snapshot"
        >
        </button>
      </div>
    </div>

    <div
      class="relative z-10 flex flex-1 flex-col"
      style={`background-image: url(${snapshotBg}); background-size: cover; background-position: center;`}
    >
      <div class="relative">
        <img src={snapshotBottomBar} alt="Snapshot Top Bar" class="w-auto" />
        <img
          src={starBanner}
          alt="Star Banner"
          style="position: absolute; top: -40px; left: 50%; transform: translateX(-50%); z-index: 20;"
        />
      </div>

      <!-- Rekton Logo -->
      <div class="flex justify-center py-6" style="padding-bottom: 0px;">
        <img src={rektonLogo} alt="Rekton Logo" />
      </div>

      <!-- Player Information -->
      <div class="px-6 py-6">
        <div
          class="mb-3 flex items-center justify-between"
          style="padding: 6px 10px; background: #752500; border-radius: 8px; height: 39px;"
        >
          <span class="snapshot_player">Player:</span>
          <span class="snapshot_player_value">{username}</span>
        </div>

        <!-- Profit -->
        <div
          class="mb-3 flex items-center justify-between"
          style="padding: 6px 10px; background: #752500; border-radius: 8px; height: 39px;"
        >
          <span class="snapshot_profit">Profit:</span>
          <div class="flex items-center gap-1.5">
            {#if profit >= 0}
              <span class="snapshot_profit_value">{formatProfit(profit)}</span>
            {:else}
              <span class="snapshot_profit_value">{formatProfit(profit)}</span>
            {/if}
            <img src={goldIcon} alt="Gold Icon" class="size-7" style="width: 40px" />
          </div>
        </div>

        <!-- Rank -->
        {#if rank !== null}
          <div
            class="mb-3 flex items-center justify-between"
            style="padding: 6px 10px; background: #752500; border-radius: 8px; height: 39px;"
          >
            <span class="snapshot_rank">Rank:</span>
            <div class="flex items-center gap-1.5">
              <span class="snapshot_rank_value">{rank}</span>
              <img src={holyIcon} alt="Holy Icon" class="size-7" style="width: 40px" />
            </div>
          </div>
        {:else}
          <div
            class="mb-3 flex items-center justify-between"
            style="padding: 6px 10px; background: #752500; border-radius: 8px; height: 39px;"
          >
            <span class="snapshot_rank">Rank:</span>
            <div class="flex items-center gap-1.5">
              <span class="snapshot_rank_value">Unranked</span>
              <img src={holyIcon} alt="Holy Icon" class="size-7" style="width: 21px" />
            </div>
          </div>
        {/if}
      </div>

      <!-- Snapshot Bar -->
      <div style="position: relative; margin-top: auto;">
        <img
          src={snapshotBar}
          alt="Snapshot Bar"
          class="w-full"
          style="position: absolute; top: -19px; left: 0;"
        />
        <!-- Invitation Background Image at Bottom -->
        <div class="mt-auto">
          <img src={snapshotInviteBg} alt="Invitation Background" class="w-full" />
        </div>
      </div>
    </div>

    <div class="flex-shrink-0">
      <img
        src={snapshotSideBorder}
        alt=""
        class="pointer-events-none h-full w-auto"
        style="transform: scaleX(-1);"
      />
      <div style="position: absolute; top: 5px; right: 4px; transform: translateY(-50%);">
        <button
          onclick={onClose}
          class="flex size-11 items-center justify-center active:scale-95"
          style={`background-image: url(${multiplyIcon}); background-size: cover; background-position: center; border: none;`}
          aria-label="Close Snapshot"
        >
        </button>
      </div>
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

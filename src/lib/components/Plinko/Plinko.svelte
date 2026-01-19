<script lang="ts">
  import { plinkoEngine, betMode, betAmount, balance } from '$lib/stores/game';
  import { BetMode } from '$lib/types';
  import CircleNotch from 'phosphor-svelte/lib/CircleNotch';
  import HandTap from 'phosphor-svelte/lib/HandTap';
  import type { Action } from 'svelte/action';
  import BinsRow from './BinsRow.svelte';
  import LastWins from './LastWins.svelte';
  import PlinkoEngine from './PlinkoEngine';

  const { WIDTH, HEIGHT } = PlinkoEngine;
  let intervalID: number;
  let hasInteracted = $state(false);
  let isBetExceedBalance = $derived($betAmount > $balance);
  let isBetAmountNotPositive = $derived($betAmount <= 0);

  const initPlinko: Action<HTMLCanvasElement> = (node) => {
    $plinkoEngine = new PlinkoEngine(node);
    $plinkoEngine.start();

    return {
      destroy: () => {
        $plinkoEngine?.stop();
      },
    };
  };

  function handleBetClick() {
    if ($betMode === BetMode.MANUAL && (isBetExceedBalance || isBetAmountNotPositive)) {
      return;
    }
    hasInteracted = true;
    $plinkoEngine?.dropBall();
  }

  function handleCanvasMouseDown(event: MouseEvent) {
    // Prevent canvas dragging
    event.preventDefault();
    if (isBetExceedBalance || isBetAmountNotPositive) {
      return;
    }
    hasInteracted = true;
    intervalID = window.setInterval(() => {
      handleBetClick();
    }, 200);
  }

  function handleCanvasMouseUp() {
    clearInterval(intervalID);
  }
</script>

<div class="relative bg-gray-900">
  <div class="mx-auto flex h-full flex-col px-4 pb-4" style:max-width={`${WIDTH}px`}>
    <div
      role="button"
      tabindex="0"
      class="relative w-full"
      style:aspect-ratio={`${WIDTH} / ${HEIGHT}`}
      onclick={handleBetClick}
      onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && handleBetClick()}
      onmousedown={handleCanvasMouseDown}
      onmouseup={handleCanvasMouseUp}
    >
      {#if $plinkoEngine === null}
        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <CircleNotch class="size-20 animate-spin text-slate-600" weight="bold" />
        </div>
      {/if}

      {#if $betMode === BetMode.MANUAL && !hasInteracted}
        <div
          class="pointer-events-none absolute top-24 left-1/2 z-10 -translate-x-1/2 animate-bounce"
        >
          <div
            class="flex items-center gap-2 rounded-full border-2 border-blue-400/50 bg-blue-900/90 px-4 py-2 shadow-lg shadow-blue-900/50 backdrop-blur-sm"
          >
            <HandTap class="size-6 text-blue-300" weight="fill" />
            <span class="text-sm font-semibold text-white">Click or hold to drop balls!</span>
          </div>
        </div>
      {/if}

      <canvas use:initPlinko width={WIDTH} height={HEIGHT} class="absolute inset-0 h-full w-full">
      </canvas>
    </div>
    <BinsRow />
    <div
      class="absolute top-1/2 right-[2%] -translate-y-1/2"
      style="transform-origin: right center;"
    >
      <LastWins />
    </div>
  </div>
</div>

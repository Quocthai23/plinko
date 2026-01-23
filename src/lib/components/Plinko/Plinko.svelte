<script lang="ts">
  import { plinkoEngine, betMode, betAmount, balance, autoBetInterval } from '$lib/stores/game';
  import { BetMode } from '$lib/types';
  import CircleNotch from 'phosphor-svelte/lib/CircleNotch';
  import HandTap from 'phosphor-svelte/lib/HandTap';
  import Play from 'phosphor-svelte/lib/Play';
  import Robot from 'phosphor-svelte/lib/Robot';
  import type { Action } from 'svelte/action';
  import BinsRow from './BinsRow.svelte';
  import LastWins from './LastWins.svelte';
  import PlinkoEngine from './PlinkoEngine';
  import stripBorder from '$lib/assets/strip-border.png';
  import sideBorder from '$lib/assets/side-border.png';
  import fateBanner from '$lib/assets/fate-banner.png';
  import plinkoBg from '$lib/assets/plinko-bg.png';
  import changeModeBg from '$lib/assets/change-mode-bg.svg';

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

  function handleCanvasMouseOut() {
    clearInterval(intervalID);
  }
</script>

<div class="relative select-none">
  <div class="mx-auto" style:max-width={`${WIDTH}px`}>
    <!-- FATE Banner - Outside canvas -->
    <img
      src={fateBanner}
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

  <!-- Main Plinko Canvas Area with Side Borders -->
  <div
    class="relative"
    style={`background-image: url(${plinkoBg}); background-size: contain; background-position: left`}
  >
    <div class="mx-auto flex" style:max-width={`${WIDTH}px`}>
      <!-- Left Side Border -->
      <div class="relative flex-shrink-0">
        <img src={sideBorder} alt="" class="pointer-events-none h-full w-auto" />

        <!-- Mode Indicator Badge - On top of left sidebar -->
        <div class="absolute left-9 top-0 z-20 -translate-x-1/2">
          <button
            onclick={(e) => {
              e.stopPropagation();
              $betMode = $betMode === BetMode.MANUAL ? BetMode.AUTO : BetMode.MANUAL;
            }}
            disabled={$autoBetInterval !== null}
            class="flex size-16 items-center justify-center rounded-lg transition hover:from-yellow-300 hover:to-yellow-400 active:scale-95 disabled:cursor-not-allowed"
            style={`background-image: url(${changeModeBg}); background-size: cover; background-position: center;`}
          >
            <span
              class="change_mode_text inline-flex items-center justify-center w-[40px] text-[28px] tracking-tight text-[#40d600] font-bold [-webkit-text-stroke:0.5px_black]"
            >
              {$betMode === BetMode.MANUAL ? 'Man' : 'Auto'}
            </span>
          </button>
        </div>
      </div>

      <!-- Plinko Canvas Container -->
      <div class="relative flex-1">
        <div
          role="button"
          tabindex="0"
          class="relative w-full"
          style:aspect-ratio={`${WIDTH} / ${HEIGHT}`}
          onclick={handleBetClick}
          onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && handleBetClick()}
          onmousedown={handleCanvasMouseDown}
          onmouseup={handleCanvasMouseUp}
          onmouseout={handleCanvasMouseOut}
          onblur={handleCanvasMouseOut}
        >
          {#if $plinkoEngine === null}
            <div class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <CircleNotch class="size-20 animate-spin text-slate-600" weight="bold" />
            </div>
          {/if}

          {#if $betMode === BetMode.MANUAL && !hasInteracted}
            <div
              class="pointer-events-none absolute left-1/2 top-24 z-10 -translate-x-1/2 animate-bounce"
            >
              <div
                class="flex items-center gap-2 rounded-full border-2 border-blue-400/50 bg-blue-900/90 px-4 py-2 shadow-lg shadow-blue-900/50 backdrop-blur-sm"
              >
                <HandTap class="size-6 text-blue-300" weight="fill" />
                <span class="text-sm font-semibold text-white">Click or hold to drop balls!</span>
              </div>
            </div>
          {/if}

          <canvas
            use:initPlinko
            width={WIDTH}
            height={HEIGHT}
            class="absolute inset-0 h-full w-full"
          >
          </canvas>
        </div>
        <BinsRow />
        <!-- <div
          class="absolute right-[2%] top-1/2 -translate-y-1/2"
          style="transform-origin: right center; background: transparent;"
        >
          <LastWins />
        </div> -->
      </div>

      <!-- Right Side Border -->
      <div class="flex-shrink-0">
        <img
          src={sideBorder}
          alt=""
          class="pointer-events-none h-full w-auto"
          style="transform: scaleX(-1);"
        />
      </div>
    </div>
  </div>

  <!-- Bottom Strip Border - Outside canvas -->
  <div class="mx-auto" style:max-width={`${WIDTH}px`}>
    <img src={stripBorder} alt="" class="pointer-events-none w-full" style="height: auto;" />
  </div>
</div>

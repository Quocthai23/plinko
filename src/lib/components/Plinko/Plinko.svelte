<script lang="ts">
  import {
    plinkoEngine,
    betMode,
    betAmount,
    balance,
    autoBetInterval,
    isGameStarted,
    hasInteracted, // Added import
  } from '$lib/stores/game';
  import { isSoundEnabled } from '$lib/stores/settings';
  import { BetMode } from '$lib/types';
  import CircleNotch from 'phosphor-svelte/lib/CircleNotch';
  import HandTap from 'phosphor-svelte/lib/HandTap';
  import Play from 'phosphor-svelte/lib/Play';
  import Robot from 'phosphor-svelte/lib/Robot';
  import type { Action } from 'svelte/action';
  import { onMount } from 'svelte';
  import BinsRow from './BinsRow.svelte';
  import LastWins from './LastWins.svelte';
  import PlinkoEngine from './PlinkoEngine';
  import stripBorder from '$lib/assets/strip-border.png';
  import sideBorder from '$lib/assets/side-border.png';
  import fateBanner from '$lib/assets/fate-banner.png';
  import plinkoBg from '$lib/assets/plinko-bg.png';
  import changeModeBg from '$lib/assets/change-mode-bg.svg';
  import betSoundSrc from '$lib/assets/sounds/bet.mp3';

  const { WIDTH, HEIGHT } = PlinkoEngine;
  let intervalID: number;
  
  // Removed local state: let hasInteracted = $state(false);

  let isBetExceedBalance = $derived($betAmount > $balance);
  let isBetAmountNotPositive = $derived($betAmount <= 0);

  // --- AUDIO ---
  let betSound: HTMLAudioElement | null = null;

  onMount(() => {
    betSound = new Audio(betSoundSrc);
    betSound.load();
  });

  const playBetSound = () => {
    if ($isSoundEnabled && betSound && $isGameStarted) {
      const soundClone = betSound.cloneNode() as HTMLAudioElement;
      soundClone.volume = 0.6;
      soundClone.play().catch(() => {});
    }
  };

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
    if (!$isGameStarted) return;
    if ($betAmount > $balance) {
      return;
    }

    if ($betMode === BetMode.MANUAL && (isBetExceedBalance || isBetAmountNotPositive)) {
      return;
    }

    playBetSound();
    // Update global store
    $hasInteracted = true;
    $plinkoEngine?.dropBall(250);
  }

  function handleCanvasMouseDown(event: MouseEvent) {
    if (!$isGameStarted) return;
    event.preventDefault();

    if ($betAmount > $balance|| isBetAmountNotPositive) {
      return;
    }

    playBetSound();
    // Update global store
    $hasInteracted = true;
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
    <img
      src={fateBanner}
      alt="FATE"
      class="pointer-events-none w-full"
      style="position: relative; top: 4px;"
    />
    <img
      src={stripBorder}
      alt=""
      class="pointer-events-none w-full"
      style="position: relative; top: 0px;"
    />
  </div>

  <div
    class="relative"
    style={`background-image: url(${plinkoBg}); background-size: contain; background-position: left`}
  >
    <div class="mx-auto flex" style:max-width={`${WIDTH}px`}>
      <div class="relative flex-shrink-0">
        <img src={sideBorder} alt="" class="pointer-events-none h-full w-auto" />
        <div class="absolute top-0 left-9 z-20 -translate-x-1/2">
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
              class="change_mode_text inline-flex w-[48px] items-center justify-center text-6xl font-bold tracking-tight text-[#40d600] [-webkit-text-stroke:0.4px_black]"
            >
              {$betMode === BetMode.MANUAL ? 'Man' : 'Auto'}
            </span>
          </button>
        </div>
      </div>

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
            <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <CircleNotch class="size-20 animate-spin text-slate-600" weight="bold" />
            </div>
          {/if}

          {#if $betMode === BetMode.MANUAL && !$hasInteracted && $isGameStarted}
            <div
              class="pointer-events-none absolute top-24 left-1/2 z-10 -translate-x-1/2 animate-bounce"
            >
              <div
                class="flex items-center gap-1.5 rounded-full border-2 border-white/30 px-3 py-1.5 shadow-lg shadow-black/20 backdrop-blur-sm sm:gap-2 sm:px-4 sm:py-2"
                style="background-color: #EDA12E;"
              >
                <HandTap class="size-5 text-white sm:size-6" weight="fill" />

                <span class="text-xs font-semibold whitespace-nowrap text-white sm:text-sm">
                  Tap to drop balls!
                </span>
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
      </div>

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

  <div class="mx-auto" style:max-width={`${WIDTH}px`}>
    <img src={stripBorder} alt="" class="pointer-events-none w-full" style="height: auto;"
    />
  </div>
</div>
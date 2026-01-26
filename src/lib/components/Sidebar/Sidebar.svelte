<script lang="ts">
  import { Select } from '$lib/components/ui';
  import { autoBetIntervalMs, rowCountOptions } from '$lib/constants/game';
  import {
    balance,
    betAmount,
    betAmountOfExistingBalls,
    plinkoEngine,
    riskLevel,
    rowCount,
    betMode,
    autoBetInterval,
  } from '$lib/stores/game';
  import { isSoundEnabled } from '$lib/stores/settings';
  import { BetMode, RiskLevel } from '$lib/types';
  import { Popover } from 'bits-ui';
  import Question from 'phosphor-svelte/lib/Question';
  import type { FormEventHandler } from 'svelte/elements';
  import { twMerge } from 'tailwind-merge';
  import betBg from '$lib/assets/bet-input-bg.png';
  import doubleHoverBg from '$lib/assets/double-hover-bg.png';
  import halfHoverBg from '$lib/assets/half-hover-bg.png';
  import doubleNormalBg from '$lib/assets/double-normal-bg.png';
  import halfNormalBg from '$lib/assets/half-normal-bg.png';
  import autoBetInputBg from '$lib/assets/autobet-input-bg.png';
  import infinitySymbol from '$lib/assets/infinity.svg';
  import heartIcon from '$lib/assets/heart-icon.png';
  import startButton from '$lib/assets/start-button.png';
  import stopButton from '$lib/assets/stop-button.png';
  import { isTaskListOpen } from '$lib/stores/layout';
  import { onMount } from 'svelte';
  import betSoundSrc from '$lib/assets/sounds/bet.mp3';
  import clickSoundSrc from '$lib/assets/sounds/click.mp3';

  // Props
  let { activeTab = $bindable() }: { activeTab?: 'game' | 'tasks' } = $props();

  // --- AUDIO ---
  let betSound: HTMLAudioElement | null = null;
  let clickSound: HTMLAudioElement | null = null;

  onMount(() => {
    // Load Bet Sound
    betSound = new Audio(betSoundSrc);
    betSound.load();

    // Load Click Sound
    clickSound = new Audio(clickSoundSrc);
    clickSound.load();
  });

  const playBetSound = () => {
    if ($isSoundEnabled && betSound) {
      const soundClone = betSound.cloneNode() as HTMLAudioElement;
      soundClone.volume = 0.6;
      soundClone.play().catch(() => {});
    }
  };

  const playClickSound = () => {
    if ($isSoundEnabled && clickSound) {
      const soundClone = clickSound.cloneNode() as HTMLAudioElement;
      soundClone.volume = 0.5;
      soundClone.play().catch(() => {});
    }
  };

  /**
   * When `betMode` is `AUTO`, the number of bets to be placed. Zero means infinite bets.
   */
  let autoBetInput = $state(0);

  /**
   * Number of auto bets remaining when `betMode` is `AUTO`.
   *
   * - `number`: Finite count of how many bets left. It decrements from `autoBetInput` to 0.
   * - `null`: For infinite bets (i.e. `autoBetInput` is 0).
   */
  let autoBetsLeft: number | null = $state(null);

  // --- LOCAL STATE & UX HANDLING ---

  let localBetInput = $state($betAmount.toString());
  $effect(() => {
    if (
      Math.abs(parseFloat(localBetInput) - $betAmount) > 0.001 &&
      document.activeElement?.id !== 'betAmount'
    ) {
      localBetInput = $betAmount.toString();
    }
  });

  let isLocalInputExceedBalance = $derived(parseFloat(localBetInput) > $balance);
  let isBetAmountNotPositive = $derived($betAmount <= 0);

  let isAutoBetInputNotPositive = $derived(autoBetInput < 0);
  let hasOutstandingBalls = $derived(Object.keys($betAmountOfExistingBalls).length > 0);

  // --- HANDLERS ---

  const handleInput: FormEventHandler<HTMLInputElement> = (e) => {
    let val = e.currentTarget.value;
    val = val.replace(/,/g, '.');

    val = val.replace(/[^0-9.]/g, '');

    const parts = val.split('.');
    if (parts.length > 2) {
      val = parts[0] + '.' + parts.slice(1).join('');
    }

    localBetInput = val;
    e.currentTarget.value = val;
  };

  const commitBetAmount = () => {
    let parsedValue = parseFloat(localBetInput);

    if (isNaN(parsedValue) || parsedValue <= 0) {
      parsedValue = 0.01;
    } else if (parsedValue > $balance) {
      parsedValue = $balance;
    }

    $betAmount = parseFloat(parsedValue.toFixed(2));
    localBetInput = $betAmount.toString();
  };

  function resetAutoBetInterval() {
    if ($autoBetInterval !== null) {
      clearInterval($autoBetInterval);
      $autoBetInterval = null;
    }
  }

  function autoBetDropBall() {
    if ($betAmount > $balance) {
      resetAutoBetInterval();
      return;
    }

    // Play sound for each drop
    playBetSound();

    // Infinite mode
    if (autoBetsLeft === null) {
      $plinkoEngine?.dropBall();
      return;
    }

    // Finite mode
    if (autoBetsLeft > 0) {
      $plinkoEngine?.dropBall();
      autoBetsLeft -= 1;
    }
    if (autoBetsLeft === 0 && $autoBetInterval !== null) {
      resetAutoBetInterval();
      return;
    }
  }

  const handleAutoBetInputChange: FormEventHandler<HTMLInputElement> = (e) => {
    let val = e.currentTarget.value.replace(/[^0-9]/g, '');
    e.currentTarget.value = val;

    const parsedValue = parseInt(val);
    if (isNaN(parsedValue)) {
      autoBetInput = 0;
    } else {
      autoBetInput = parsedValue;
    }
  };

  function handleAutoBetClick(e: Event) {
    if ($autoBetInterval === null) {
      e.preventDefault();
      // Start Auto Bet
      playBetSound();
      autoBetsLeft = autoBetInput === 0 ? null : autoBetInput;
      $autoBetInterval = setInterval(autoBetDropBall, autoBetIntervalMs);
    } else if ($autoBetInterval !== null) {
      // Stop Auto Bet
      playClickSound(); // Use click sound for stopping/canceling
      resetAutoBetInterval();
    }
  }

  function handleManualBet() {
    playBetSound();
    $plinkoEngine?.dropBall();
  }

  const betModes = [
    { value: BetMode.MANUAL, label: 'Manual' },
    { value: BetMode.AUTO, label: 'Auto' },
  ];
  const riskLevels = [
    { value: RiskLevel.LOW, label: 'Low' },
    { value: RiskLevel.MEDIUM, label: 'Medium' },
    { value: RiskLevel.HIGH, label: 'High' },
  ];
  const rowCounts = rowCountOptions.map((value) => ({ value, label: value.toString() }));
</script>

<div class="flex w-full flex-col gap-3">
  <!-- Bet Amount Section with wooden style -->
  <div>
    <label for="betAmount" class="heading_text mb-2 block"> Bet Amount </label>
    <div class="flex h-[36px] items-stretch gap-2">
      <div
        class="relative flex-1"
        style={`background-image: url(${betBg}); background-size: cover; background-position: center;`}
      >
        <input
          id="betAmount"
          value={localBetInput}
          oninput={handleInput}
          onblur={commitBetAmount}
          onkeydown={(e) => e.key === 'Enter' && commitBetAmount()}
          disabled={$autoBetInterval !== null}
          type="text"
          inputmode="decimal"
          class={twMerge(
            'bet_text no-spin relative z-10 h-full w-full rounded-md border-none bg-transparent px-3 py-0 pl-9 text-right transition-colors focus:outline-none disabled:opacity-50',
            (isBetAmountNotPositive || isLocalInputExceedBalance) && 'text-red-600',
          )}
          style="padding-right: 20px;"
          autocomplete="off"
        />
      </div>
      <button
        aria-label="half"
        disabled={$autoBetInterval !== null}
        onclick={() => {
          playClickSound(); // Changed from BetSound to ClickSound
          $betAmount = parseFloat(($betAmount / 2).toFixed(2));
        }}
        class="flex items-center justify-center active:not-disabled:scale-95 disabled:opacity-50"
        style={`background-image: url(${halfNormalBg}); background-size: cover; background-position: center; width: 38.24px; margin-left: 12px;`}
        onmouseover={(e) => (e.currentTarget.style.backgroundImage = `url(${halfHoverBg})`)}
        onmouseout={(e) => (e.currentTarget.style.backgroundImage = `url(${halfNormalBg})`)}
        onfocus={(e) => (e.currentTarget.style.backgroundImage = `url(${halfHoverBg})`)}
        onblur={(e) => (e.currentTarget.style.backgroundImage = `url(${halfNormalBg})`)}
      >
      </button>
      <button
        aria-label="double"
        disabled={$autoBetInterval !== null}
        onclick={() => {
          playClickSound(); // Changed from BetSound to ClickSound
          const doubled = $betAmount * 2;
          $betAmount = doubled > $balance ? $balance : parseFloat(doubled.toFixed(2));
        }}
        class="flex items-center justify-center active:not-disabled:scale-95 disabled:opacity-50"
        style={`background-image: url(${doubleNormalBg}); background-size: cover; background-position: center; width: 38.24px; height: 36px;`}
        onmouseover={(e) => (e.currentTarget.style.backgroundImage = `url(${doubleHoverBg})`)}
        onmouseout={(e) => (e.currentTarget.style.backgroundImage = `url(${doubleNormalBg})`)}
        onfocus={(e) => (e.currentTarget.style.backgroundImage = `url(${doubleHoverBg})`)}
        onblur={(e) => (e.currentTarget.style.backgroundImage = `url(${doubleNormalBg})`)}
      >
      </button>
    </div>

    <!-- ERROR MESSAGES (Real-time check) -->
    {#if isBetAmountNotPositive}
      <p class="mt-1 text-xs font-bold text-red-300">Must be greater than 0</p>
    {:else if isLocalInputExceedBalance}
      <p class="mt-1 text-xs font-bold text-red-300">Insufficient balance</p>
    {/if}
  </div>

  <!-- Risk, Rows, and # Bets in a grid -->
  <div class={twMerge('grid gap-3', $betMode === BetMode.AUTO ? 'grid-cols-3' : 'grid-cols-2')}>
    <div>
      <label for="riskLevel" class="heading_text mb-1 block">Risk</label>
      <Select
        id="riskLevel"
        bind:value={$riskLevel}
        items={riskLevels}
        disabled={hasOutstandingBalls || $autoBetInterval !== null}
      />
    </div>

    <div>
      <label for="rowCount" class="heading_text mb-1 block">Rows</label>
      <Select
        id="rowCount"
        bind:value={$rowCount}
        items={rowCounts}
        disabled={hasOutstandingBalls || $autoBetInterval !== null}
      />
    </div>

    {#if $betMode === BetMode.AUTO}
      <div>
        <div class="mb-1 flex items-center gap-1">
          <label for="autoBetInput" class="heading_text block"># Bets</label>
          <Popover.Root>
            <Popover.Trigger class="p-0.5">
              <Question class="size-3 text-amber-700" weight="bold" />
            </Popover.Trigger>
            <Popover.Content
              class="z-30 max-w-xs rounded-lg border-2 border-amber-600 bg-gradient-to-b from-amber-800 to-amber-900 p-3 text-sm font-bold text-amber-100 shadow-xl"
            >
              <p>Enter '0' for unlimited bets.</p>
              <Popover.Arrow class="fill-amber-800" />
            </Popover.Content>
          </Popover.Root>
        </div>
        <div
          class="relative h-[36px]"
          style={`background-image: url(${autoBetInputBg}); background-size: cover; background-position: center;`}
        >
          <input
            id="autoBetInput"
            value={$autoBetInterval === null ? autoBetInput : autoBetsLeft ?? 0}
            disabled={$autoBetInterval !== null}
            oninput={handleAutoBetInputChange}
            type="text"
            min="0"
            inputmode="numeric"
            class={twMerge(
              'select_text no-spin relative z-10 h-full w-full rounded-md border-none bg-transparent px-3 pr-8 transition-colors focus:outline-none disabled:opacity-50',
              isAutoBetInputNotPositive && 'border-red-500',
            )}
          />
          {#if autoBetInput === 0}
            <img
              src={infinitySymbol}
              alt="infinity"
              class="absolute top-1/2 right-2 size-5 -translate-y-1/2"
            />
          {/if}
        </div>
        {#if isAutoBetInputNotPositive}
          <p class="mt-0.5 text-xs font-bold text-red-300">Must be ≥ 0</p>
        {/if}
      </div>
    {/if}
  </div>

  <!-- START Button and Tasks Heart on same row -->
  <div class="flex items-center justify-around" style="padding: 0 20px">
    <!-- Tasks Heart Button -->
    <button
      onclick={() => {
        playClickSound(); // Added click sound here
        $isTaskListOpen = true;
      }}
      class="flex-shrink-0 transition hover:scale-105 active:scale-95"
      title="View Tasks"
      aria-label="View Tasks"
    >
      <img src={heartIcon} alt="Tasks" class="h-14 w-auto" />
    </button>

    {#if $betMode === BetMode.AUTO}
      <button
        onclick={handleAutoBetClick}
        disabled={$plinkoEngine === null ||
          isBetAmountNotPositive ||
          isLocalInputExceedBalance ||
          isAutoBetInputNotPositive}
        class="transition-transform active:not-disabled:scale-95 disabled:opacity-50"
        style={`background-image: url(${$autoBetInterval === null ? startButton : stopButton}); background-size: contain; background-repeat: no-repeat; background-position: center; height: 63px; width: 240px;`}
      >
        <span class="sr-only">
          {#if $autoBetInterval === null}
            Start
          {:else}
            Stop
          {/if}
        </span>
      </button>
    {:else}
      <button
        onclick={handleManualBet}
        disabled={$plinkoEngine === null || isBetAmountNotPositive || isLocalInputExceedBalance}
        class="transition-transform active:not-disabled:scale-95 disabled:opacity-50"
        style="background-image: url({startButton}); background-size: contain; background-repeat: no-repeat; background-position: center; height: 63px; width: 240px;"
      >
        <span class="sr-only">Start</span>
      </button>
    {/if}
  </div>
</div>

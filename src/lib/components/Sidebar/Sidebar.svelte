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
    hasInteracted,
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
   * When `betMode` is `AUTO`, the number of bets to be placed.
   * Zero means infinite bets.
   */
  let autoBetInput = $state(0);

  /**
   * Number of auto bets remaining when `betMode` is `AUTO`.
   *
   * - `number`: Finite count of how many bets left.
   * It decrements from `autoBetInput` to 0.
   * - `null`: For infinite bets (i.e. `autoBetInput` is 0).
   */
  let autoBetsLeft: number | null = $state(null);

  // --- LOCAL STATE & UX HANDLING ---

  let localBetInput = $state($betAmount.toString());

  $effect(() => {
    // Sync local input with global store if changed externally (but not while typing)
    if (
      Math.abs(parseFloat(localBetInput) - $betAmount) > 0.001 &&
      document.activeElement?.id !== 'betAmount'
    ) {
      localBetInput = $betAmount.toString();
    }
  });

  // Check if bet amount is less than 0.1
  let isBetAmountTooLow = $derived($betAmount < 0.1);

  // Check valid balance logic:
  // We compare strictly to ensure user can't bet more than they have.
  // Using a tiny epsilon for float safety.
  let isLocalInputExceedBalance = $derived(parseFloat(localBetInput) > $balance + 0.0001);

  let isAutoBetInputNotPositive = $derived(autoBetInput < 0);
  let hasOutstandingBalls = $derived(Object.keys($betAmountOfExistingBalls).length > 0);

  // --- HANDLERS ---

  const handleInput: FormEventHandler<HTMLInputElement> = (e) => {
    let val = e.currentTarget.value;
    // Replace comma with dot for decimals
    val = val.replace(/,/g, '.');

    // Remove non-numeric characters except dot
    val = val.replace(/[^0-9.]/g, '');

    const parts = val.split('.');
    if (parts.length > 2) {
      val = parts[0] + '.' + parts.slice(1).join('');
    }

    // UPDATE: Enforce max 1 decimal place directly in input
    if (val.includes('.')) {
      const [integer, decimal] = val.split('.');
      if (decimal && decimal.length > 1) {
        val = `${integer}.${decimal.slice(0, 1)}`;
      }
    }

    if (val.length > 16) {
      val = val.slice(0, 16);
    }

    localBetInput = val;
    e.currentTarget.value = val;
  };

  const commitBetAmount = () => {
    let parsedValue = parseFloat(localBetInput);

    // UPDATE: Set minimum limit to 0.1
    if (isNaN(parsedValue) || parsedValue < 0.1) {
      parsedValue = 0.1;
    }

    // UPDATE: Logic to handle All-In safely with 1 decimal precision
    // We floor the balance to 1 decimal place to ensure the bet is valid
    const maxSafeBet = Math.floor($balance * 10) / 10;

    if (parsedValue >= $balance) {
      $betAmount = maxSafeBet;
    } else {
      // Standard floor rounding to 1 decimal for manual input
      $betAmount = Math.floor(parsedValue * 10) / 10;
    }

    // Update local input string to match the finalized bet amount
    localBetInput = $betAmount.toString();
  };

  function resetAutoBetInterval() {
    if ($autoBetInterval !== null) {
      clearInterval($autoBetInterval);
      $autoBetInterval = null;
    }
  }

  function autoBetDropBall() {
    // Re-check balance before drop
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
    // Update global interaction state to hide the tutorial text
    $hasInteracted = true;
    $plinkoEngine?.dropBall();
  }

  const betModes = [
    { value: BetMode.MANUAL, label: 'Manual' },
    { value: BetMode.AUTO, label: 'Auto' },
  ];

  const riskLevels = [
    { value: RiskLevel.LOW, label: 'LOW' },
    { value: RiskLevel.MEDIUM, label: 'MEDIUM' },
    { value: RiskLevel.HIGH, label: 'HIGH' },
  ];

  const rowCounts = rowCountOptions.map((value) => ({ value, label: value.toString() }));
</script>

<div class="flex w-full flex-col gap-3">
  <div>
    <label for="betAmount" class="heading_text mb-2 block"> Bet Amount </label>

    <div class="flex h-[36px] w-full items-center gap-2">
      <div
        class="relative flex h-full flex-1 items-center overflow-hidden rounded-[4px]"
        style={`background-image: url(${betBg}); background-size: 100% 100%; background-repeat: no-repeat;`}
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
          maxlength="16"
          class={twMerge(
            'bet_text relative z-10 w-full bg-transparent px-3 text-right text-[20px] leading-none transition-colors focus:outline-none disabled:opacity-50',
            isBetAmountTooLow || isLocalInputExceedBalance ? 'text-red-500' : 'text-white',
          )}
        />
      </div>

      <button
        aria-label="half"
        disabled={$autoBetInterval !== null}
        onclick={() => {
          playClickSound();
          // UPDATE: Half logic - CEILING to 1 decimal place
          // Ex: 100.5 / 2 = 50.25 -> *10=502.5 -> Ceil=503 -> /10 = 50.3
          const halved = Math.ceil(($betAmount / 2) * 10) / 10;
          $betAmount = halved < 0.1 ? 0.1 : halved;
          localBetInput = $betAmount.toString();
        }}
        class="flex h-full w-[38px] shrink-0 items-center justify-center bg-cover bg-center bg-no-repeat active:not-disabled:scale-95 disabled:opacity-50"
        style={`background-image: url(${halfNormalBg});`}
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
          playClickSound();
          const doubled = $betAmount * 2;

          // UPDATE: Double logic - Limit to FLOORED balance (1 decimal)
          // Max allowed is balance floored to 1 decimal place
          const maxAllowed = Math.floor($balance * 10) / 10;

          if (doubled > maxAllowed) {
            $betAmount = maxAllowed;
          } else {
            // Floor the doubled amount to 1 decimal just to be safe
            $betAmount = Math.floor(doubled * 10) / 10;
          }
          localBetInput = $betAmount.toString();
        }}
        class="flex h-full w-[38px] shrink-0 items-center justify-center bg-cover bg-center bg-no-repeat active:not-disabled:scale-95 disabled:opacity-50"
        style={`background-image: url(${doubleNormalBg});`}
        onmouseover={(e) => (e.currentTarget.style.backgroundImage = `url(${doubleHoverBg})`)}
        onmouseout={(e) => (e.currentTarget.style.backgroundImage = `url(${doubleNormalBg})`)}
        onfocus={(e) => (e.currentTarget.style.backgroundImage = `url(${doubleHoverBg})`)}
        onblur={(e) => (e.currentTarget.style.backgroundImage = `url(${doubleNormalBg})`)}
      >
      </button>
    </div>

    <div class="mt-1 min-h-[16px]">
      {#if isBetAmountTooLow}
        <p class="text-base font-bold text-red-500" style="font-family: 'DynaPuff', cursive;">
          Must be at least 0.1
        </p>
      {:else if isLocalInputExceedBalance}
        <p class="text-base font-bold text-red-500" style="font-family: 'DynaPuff', cursive;">
          Insufficient balance
        </p>
      {/if}
    </div>
  </div>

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
              side="top"
              sideOffset={-2}
              class="z-30 max-w-xs rounded-lg border-2 border-amber-600 bg-gradient-to-b from-amber-800 to-amber-900 p-0.5 text-sm font-bold text-amber-100 shadow-xl"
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
          <p class="mt-0.5 text-xs font-bold text-red-500">Must be ≥ 0</p>
        {/if}
      </div>
    {/if}
  </div>

  <div class="flex items-center justify-around" style="padding: 0 20px">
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
          isBetAmountTooLow ||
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
        disabled={$plinkoEngine === null || isBetAmountTooLow || isLocalInputExceedBalance}
        class="transition-transform active:not-disabled:scale-95 disabled:opacity-50"
        style="background-image: url({startButton}); background-size: contain; background-repeat: no-repeat; background-position: center; height: 63px; width: 240px;"
      >
        <span class="sr-only">Start</span>
      </button>
    {/if}
  </div>
</div>

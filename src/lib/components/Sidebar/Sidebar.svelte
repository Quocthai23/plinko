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
  import { isLiveStatsOpen } from '$lib/stores/layout';
  import { username, updateUsername, updateRandomUsername } from '$lib/stores/wallet';
  import { BetMode, RiskLevel } from '$lib/types';
  import { flyAndScale } from '$lib/utils/transitions';
  import { Popover, Tooltip } from 'bits-ui';
  import ChartLine from 'phosphor-svelte/lib/ChartLine';
  import Infinity from 'phosphor-svelte/lib/Infinity';
  import Question from 'phosphor-svelte/lib/Question';
  import User from 'phosphor-svelte/lib/User';
  import Check from 'phosphor-svelte/lib/Check';
  import Pencil from 'phosphor-svelte/lib/Pencil';
  import Shuffle from 'phosphor-svelte/lib/Shuffle';
  import X from 'phosphor-svelte/lib/X';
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

  // Props
  let { activeTab = $bindable() }: { activeTab?: 'game' | 'tasks' } = $props();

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

  let isBetAmountNotPositive = $derived($betAmount <= 0);
  let isBetExceedBalance = $derived($betAmount > $balance);
  let isAutoBetInputNotPositive = $derived(autoBetInput < 0);

  let hasOutstandingBalls = $derived(Object.keys($betAmountOfExistingBalls).length > 0);

  const handleBetAmountChange: FormEventHandler<HTMLInputElement> = (e) => {
    const parsedValue = parseFloat(e.currentTarget.value.trim());
    if (isNaN(parsedValue)) {
      $betAmount = 0.01;
    } else {
      $betAmount = parsedValue;
    }
  };

  function resetAutoBetInterval() {
    if ($autoBetInterval !== null) {
      clearInterval($autoBetInterval);
      $autoBetInterval = null;
    }
  }

  function autoBetDropBall() {
    if (isBetExceedBalance) {
      resetAutoBetInterval();
      return;
    }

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
    const parsedValue = parseInt(e.currentTarget.value.trim());
    if (isNaN(parsedValue)) {
      autoBetInput = -1; // If input field is empty, this forces re-render so its value resets to 0
      autoBetInput = 0;
    } else {
      autoBetInput = parsedValue;
    }
  };

  function handleBetClick() {
    if ($autoBetInterval === null) {
      autoBetsLeft = autoBetInput === 0 ? null : autoBetInput;
      $autoBetInterval = setInterval(autoBetDropBall, autoBetIntervalMs);
    } else if ($autoBetInterval !== null) {
      resetAutoBetInterval();
    }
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
          value={$betAmount}
          oninput={handleBetAmountChange}
          disabled={$autoBetInterval !== null}
          type="number"
          min="0.01"
          step="0.01"
          inputmode="decimal"
          class={twMerge(
            'bet_text no-spin relative z-10 h-full w-full rounded-md border-none bg-transparent px-3 pl-9 transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
            (isBetAmountNotPositive || isBetExceedBalance) && 'text-red-600',
          )}
          style="justify-items: right; padding-right: 20px;"
        />
      </div>
      <button
        aria-label="half"
        disabled={$autoBetInterval !== null}
        onclick={() => {
          $betAmount = parseFloat(($betAmount / 2).toFixed(2));
        }}
        class="flex items-center justify-center active:not-disabled:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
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
          $betAmount = parseFloat(($betAmount * 2).toFixed(2));
        }}
        class="flex items-center justify-center active:not-disabled:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        style={`background-image: url(${doubleNormalBg}); background-size: cover; background-position: center; width: 38.24px; height: 36px;`}
        onmouseover={(e) => (e.currentTarget.style.backgroundImage = `url(${doubleHoverBg})`)}
        onmouseout={(e) => (e.currentTarget.style.backgroundImage = `url(${doubleNormalBg})`)}
        onfocus={(e) => (e.currentTarget.style.backgroundImage = `url(${doubleHoverBg})`)}
        onblur={(e) => (e.currentTarget.style.backgroundImage = `url(${doubleNormalBg})`)}
      >
      </button>
    </div>
    {#if isBetAmountNotPositive}
      <p class="mt-1 text-xs font-bold text-red-300">Must be greater than 0</p>
    {:else if isBetExceedBalance}
      <p class="mt-1 text-xs font-bold text-red-300">Can't bet more than balance!</p>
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
            type="number"
            min="0"
            inputmode="numeric"
            class={twMerge(
              'select_text no-spin relative z-10 h-full w-full rounded-md border-none bg-transparent px-3 pr-8 transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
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
      onclick={() => (activeTab = 'tasks')}
      class="flex-shrink-0 transition hover:scale-105 active:scale-95"
      title="View Tasks"
      aria-label="View Tasks"
    >
      <img src={heartIcon} alt="Tasks" class="h-14 w-auto" />
    </button>

    {#if $betMode === BetMode.AUTO}
      <button
        onclick={handleBetClick}
        disabled={$plinkoEngine === null ||
          isBetAmountNotPositive ||
          isBetExceedBalance ||
          isAutoBetInputNotPositive}
        class="transition-transform active:not-disabled:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        style="background-image: url({startButton}); background-size: contain; background-repeat: no-repeat; background-position: center; height: 70px; width: 240px;"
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
        onclick={() => $plinkoEngine?.dropBall()}
        disabled={$plinkoEngine === null || isBetAmountNotPositive || isBetExceedBalance}
        class="transition-transform active:not-disabled:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        style="background-image: url({startButton}); background-size: contain; background-repeat: no-repeat; background-position: center; height: 63px; width: 240px;"
      >
        <span class="sr-only">Start</span>
      </button>
    {/if}
  </div>
</div>

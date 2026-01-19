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
  import dollarSign from '$lib/assets/dollar-sign-bg.png';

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

  let autoBetInterval: ReturnType<typeof setInterval> | null = $state(null);

  let isBetAmountNotPositive = $derived($betAmount <= 0);
  let isBetExceedBalance = $derived($betAmount > $balance);
  let isAutoBetInputNotPositive = $derived(autoBetInput < 0);

  let isEditingUsername = $state(false);
  let usernameInput = $state($username);

  $effect(() => {
    usernameInput = $username;
  });

  const saveUsername = () => {
    if (usernameInput.trim()) {
      updateUsername(usernameInput);
      isEditingUsername = false;
    }
  };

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
    if (autoBetInterval !== null) {
      clearInterval(autoBetInterval);
      autoBetInterval = null;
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
    if (autoBetsLeft === 0 && autoBetInterval !== null) {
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
    if (autoBetInterval === null) {
      autoBetsLeft = autoBetInput === 0 ? null : autoBetInput;
      autoBetInterval = setInterval(autoBetDropBall, autoBetIntervalMs);
    } else if (autoBetInterval !== null) {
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

<div
  class="flex flex-col gap-5 rounded-lg border border-blue-700/30 bg-gradient-to-br from-blue-900/50 to-blue-950/50 p-4 shadow-xl shadow-blue-900/20 backdrop-blur-sm lg:max-w-80"
>
  <!-- Username Section -->
  <div class="rounded-lg border border-blue-800/40 bg-blue-950/60 p-3 shadow-inner">
    <div class="mb-2 flex items-center gap-2">
      <User class="size-4 text-blue-400" weight="fill" />
      <span class="text-xs font-medium text-blue-300">Your Username</span>
    </div>
    {#if isEditingUsername}
      <div class="flex items-center gap-2">
        <input
          bind:value={usernameInput}
          type="text"
          maxlength="20"
          placeholder="Enter username"
          onkeydown={(e) => {
            if (e.key === 'Enter') saveUsername();
            if (e.key === 'Escape') isEditingUsername = false;
          }}
          class="flex-1 rounded border border-blue-700 bg-blue-950/60 px-2 py-1 text-sm text-white focus:border-blue-500 focus:outline-none"
        />
        <button
          onclick={saveUsername}
          class="rounded bg-emerald-600 p-1.5 text-white transition hover:bg-emerald-500"
        >
          <Check class="size-4" weight="bold" />
        </button>
        <button
          onclick={() => {
            isEditingUsername = false;
            usernameInput = $username;
          }}
          class="rounded bg-slate-700 p-1.5 text-white transition hover:bg-slate-600"
        >
          <X class="size-4" weight="bold" />
        </button>
      </div>
    {:else}
      <div class="flex items-center justify-between gap-2">
        <span class="flex-1 truncate font-semibold text-white">{$username}</span>
        <Tooltip.Provider delayDuration={0} disableCloseOnTriggerClick>
          <div class="flex gap-1">
            <Tooltip.Root>
              <Tooltip.Trigger
                onclick={() => updateRandomUsername()}
                class="rounded p-1.5 text-purple-400 transition hover:bg-purple-900/50 hover:text-purple-300"
              >
                <Shuffle class="size-4" weight="bold" />
              </Tooltip.Trigger>
              <Tooltip.Content
                sideOffset={4}
                class="z-30 rounded-lg border border-blue-700 bg-gradient-to-br from-blue-900 to-blue-950 px-3 py-2 text-xs font-medium text-white shadow-xl"
              >
                Generate Random Name
                <Tooltip.Arrow class="fill-blue-900" />
              </Tooltip.Content>
            </Tooltip.Root>
            <Tooltip.Root>
              <Tooltip.Trigger
                onclick={() => (isEditingUsername = true)}
                class="rounded p-1.5 text-blue-400 transition hover:bg-blue-900/50 hover:text-blue-300"
              >
                <Pencil class="size-4" weight="bold" />
              </Tooltip.Trigger>
              <Tooltip.Content
                sideOffset={4}
                class="z-30 rounded-lg border border-blue-700 bg-gradient-to-br from-blue-900 to-blue-950 px-3 py-2 text-xs font-medium text-white shadow-xl"
              >
                Edit Username
                <Tooltip.Arrow class="fill-blue-900" />
              </Tooltip.Content>
            </Tooltip.Root>
          </div>
        </Tooltip.Provider>
      </div>
    {/if}
  </div>

  <div class="flex gap-1 rounded-full border border-blue-800/30 bg-blue-950/60 p-1">
    {#each betModes as { value, label }}
      <button
        disabled={autoBetInterval !== null}
        onclick={() => ($betMode = value)}
        class={twMerge(
          'flex-1 rounded-full py-2 text-sm font-medium text-white transition hover:not-disabled:bg-blue-700/50 active:not-disabled:bg-blue-600/50 disabled:cursor-not-allowed disabled:opacity-50',
          $betMode === value && 'bg-blue-600/70 shadow-lg shadow-blue-600/20',
        )}
      >
        {label}
      </button>
    {/each}
  </div>

  <div class="relative">
    <label
      for="betAmount"
      class="font-family: Hobo No2;
      font-weight: 400;
      font-style: Regular;
      font-size: 20px;
      leading-trim: NONE;
      line-height: 100%;
      letter-spacing: -0.24px;
      "
      >Bet Amount
    </label>
    <div class="flex h-[36px] items-stretch justify-between">
      <div class="relative flex-1">
        <div
          aria-hidden="true"
          class="pointer-events-none absolute top-1/2 left-3 z-10 h-4 w-4 -translate-y-1/2 bg-contain bg-center bg-no-repeat"
          style={`background-image: url(${dollarSign});`}
        ></div>
        <input
          id="betAmount"
          value={$betAmount}
          oninput={handleBetAmountChange}
          disabled={autoBetInterval !== null}
          type="number"
          min="0.01"
          step="0.01"
          inputmode="decimal"
          class={twMerge(
            'w-full rounded-l-md border-2 border-blue-800/50 bg-blue-950/60 py-2 pr-2 pl-7 text-sm text-white transition-colors hover:cursor-pointer hover:not-disabled:border-blue-500 focus:border-blue-500 focus:outline-hidden  disabled:cursor-not-allowed disabled:opacity-50',
            (isBetAmountNotPositive || isBetExceedBalance) &&
              'border-red-500 hover:not-disabled:border-red-400 focus:border-red-400',
          )}
          style={`background-image: url(${betBg}); background-repeat: no-repeat; background-position: right center; background-size: auto; background-color: transparent; width: 90%`}
        />
      </div>
      <div class="flex" style="gap: 4px">
        <button
          disabled={autoBetInterval !== null}
          onclick={() => {
            $betAmount = parseFloat(($betAmount / 2).toFixed(2));
          }}
          class="flex h-[36px] w-[36px] touch-manipulation items-center justify-center bg-blue-800/60 bg-cover bg-center bg-no-repeat font-bold text-white diagonal-fractions transition-colors hover:not-disabled:bg-blue-700 active:not-disabled:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          1/2
        </button>
        <button
          disabled={autoBetInterval !== null}
          onclick={() => {
            $betAmount = parseFloat(($betAmount * 2).toFixed(2));
          }}
          class="flex h-[36px] w-[36px] touch-manipulation items-center justify-center bg-blue-800/60 bg-cover bg-center bg-no-repeat text-sm font-bold text-white transition-colors hover:not-disabled:bg-blue-700 active:not-disabled:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          2×
        </button>
      </div>
    </div>
    {#if isBetAmountNotPositive}
      <p class="absolute text-xs leading-5 text-red-400">This must be greater than 0.</p>
    {:else if isBetExceedBalance}
      <p class="absolute text-xs leading-5 text-red-400">Can't bet more than your balance!</p>
    {/if}
  </div>

  <div>
    <label for="riskLevel" class="text-sm font-medium text-blue-200">Risk</label>
    <Select
      id="riskLevel"
      bind:value={$riskLevel}
      items={riskLevels}
      disabled={hasOutstandingBalls || autoBetInterval !== null}
    />
  </div>

  <div>
    <label for="rowCount" class="text-sm font-medium text-blue-200">Rows</label>
    <Select
      id="rowCount"
      bind:value={$rowCount}
      items={rowCounts}
      disabled={hasOutstandingBalls || autoBetInterval !== null}
    />
  </div>

  {#if $betMode === BetMode.AUTO}
    <div>
      <div class="flex items-center gap-1">
        <label for="autoBetInput" class="text-sm font-medium text-blue-200">Number of Bets</label>
        <Popover.Root>
          <Popover.Trigger class="p-1">
            <Question class="text-blue-300" weight="bold" />
          </Popover.Trigger>
          <Popover.Content
            class="z-30 max-w-lg rounded-lg border border-blue-700 bg-gradient-to-br from-blue-900 to-blue-950 p-3 text-sm font-medium text-white drop-shadow-xl"
          >
            <p>Enter '0' for unlimited bets.</p>
            <Popover.Arrow class="fill-blue-900" />
          </Popover.Content>
        </Popover.Root>
      </div>
      <div class="relative">
        <input
          id="autoBetInput"
          value={autoBetInterval === null ? autoBetInput : autoBetsLeft ?? 0}
          disabled={autoBetInterval !== null}
          oninput={handleAutoBetInputChange}
          type="number"
          min="0"
          inputmode="numeric"
          class={twMerge(
            'w-full rounded-md border-2 border-blue-800/50 bg-blue-950/60 py-2 pr-8 pl-3 text-sm text-white transition-colors hover:cursor-pointer hover:not-disabled:border-blue-500 focus:border-blue-500 focus:outline-hidden disabled:cursor-not-allowed disabled:opacity-50',
            isAutoBetInputNotPositive && 'border-red-500 hover:border-red-400 focus:border-red-400',
          )}
        />
        {#if autoBetInput === 0}
          <Infinity class="absolute top-3 right-3 size-4 text-blue-400" weight="bold" />
        {/if}
      </div>
      {#if isAutoBetInputNotPositive}
        <p class="text-xs leading-5 text-red-400">This must be greater than or equal to 0.</p>
      {/if}
    </div>
  {/if}

  {#if $betMode === BetMode.AUTO}
    <button
      onclick={handleBetClick}
      disabled={$plinkoEngine === null ||
        isBetAmountNotPositive ||
        isBetExceedBalance ||
        isAutoBetInputNotPositive}
      class={twMerge(
        'touch-manipulation rounded-lg bg-gradient-to-r from-emerald-500 to-green-500 py-3 font-semibold text-white shadow-lg shadow-emerald-500/30 transition-all hover:from-emerald-400 hover:to-green-400 hover:shadow-emerald-400/40 active:scale-95 disabled:from-neutral-700 disabled:to-neutral-600 disabled:text-neutral-400 disabled:shadow-none',
        autoBetInterval !== null &&
          'from-yellow-500 to-amber-500 shadow-yellow-500/30 hover:from-yellow-400 hover:to-amber-400',
      )}
    >
      {#if autoBetInterval === null}
        Start Autobet
      {:else}
        Stop Autobet
      {/if}
    </button>
  {/if}

  <div class="mt-auto pt-5">
    <div class="flex items-center gap-4 border-t border-blue-800/40 pt-3">
      <Tooltip.Provider delayDuration={0} disableCloseOnTriggerClick>
        <!-- Live Stats Button -->
        <Tooltip.Root>
          <Tooltip.Trigger
            onclick={() => ($isLiveStatsOpen = !$isLiveStatsOpen)}
            class={twMerge(
              'rounded-full p-2 text-blue-300 transition hover:bg-blue-800/50 active:bg-blue-700/50',
              $isLiveStatsOpen && 'bg-blue-800/50 text-blue-100',
            )}
          >
            <ChartLine class="size-6" weight="bold" />
          </Tooltip.Trigger>
          <Tooltip.Content
            forceMount
            sideOffset={4}
            class="z-30 max-w-lg rounded-lg border border-blue-700 bg-gradient-to-br from-blue-900 to-blue-950 p-3 text-sm font-medium text-white drop-shadow-xl"
          >
            {#snippet child({ wrapperProps, props, open })}
              {#if open}
                <div {...wrapperProps}>
                  <div {...props} transition:flyAndScale>
                    <Tooltip.Arrow class="fill-blue-900" />
                    <p>{$isLiveStatsOpen ? 'Close' : 'Open'} Live Stats</p>
                  </div>
                </div>
              {/if}
            {/snippet}
          </Tooltip.Content>
        </Tooltip.Root>
      </Tooltip.Provider>
    </div>
  </div>
</div>

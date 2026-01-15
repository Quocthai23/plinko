<script lang="ts">
  import { balance } from '$lib/stores/game';
  import { flyAndScale } from '$lib/utils/transitions';
  import { Popover } from 'bits-ui';

  let balanceFormatted = $derived(
    $balance.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
  );

  const addMoneyAmounts = [1000];

  const buyMoney = (amount: number) => {
    $balance += amount;
  };
</script>

<div class="flex overflow-hidden rounded-lg border border-blue-700/30 shadow-lg shadow-blue-900/30">
  <div
    class="flex gap-2 bg-gradient-to-r from-blue-950/80 to-blue-900/80 px-4 py-2 text-sm font-semibold text-white tabular-nums backdrop-blur-sm sm:text-base"
  >
    <span class="text-blue-400 select-none">$</span>
    <span class="min-w-16 text-right">
      {balanceFormatted}
    </span>
  </div>
  <Popover.Root>
    <Popover.Trigger
      class="bg-gradient-to-r from-emerald-600 to-green-600 px-4 py-2 text-sm font-semibold text-white shadow-inner shadow-green-900/50 transition-all hover:from-emerald-500 hover:to-green-500 active:scale-95 sm:text-base"
    >
      Buy
    </Popover.Trigger>
    <Popover.Content
      forceMount
      sideOffset={8}
      class="z-30 max-w-lg space-y-2 rounded-lg border border-blue-700/50 bg-gradient-to-br from-blue-900/95 to-blue-950/95 p-3 shadow-xl backdrop-blur-md"
    >
      {#snippet child({ wrapperProps, props, open })}
        {#if open}
          <div {...wrapperProps}>
            <div {...props} transition:flyAndScale>
              <p class="text-sm font-medium text-blue-100">Buy money</p>
              <div class="flex gap-2">
                {#each addMoneyAmounts as amount}
                  <button
                    onclick={() => {
                      buyMoney(amount);
                    }}
                    class="touch-manipulation rounded-lg bg-gradient-to-r from-emerald-500 to-green-500 px-3 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 transition-all hover:from-emerald-400 hover:to-green-400 hover:shadow-emerald-400/40 active:scale-95"
                  >
                    +${amount}
                  </button>
                {/each}
              </div>
            </div>
          </div>
        {/if}
      {/snippet}
    </Popover.Content>
  </Popover.Root>
</div>

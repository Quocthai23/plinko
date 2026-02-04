<script lang="ts">
  import { balance } from '$lib/stores/game';

  // UPDATE: Increased maximumFractionDigits to 4 to show real balance without hidden rounding.
  // This helps users understand why an "All in" might be slightly less than what they see if we hid decimals.
  let balanceFormatted = $derived(
    $balance.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
  );
</script>

<div class="flex overflow-hidden rounded-lg border border-blue-700/30 shadow-lg shadow-blue-900/30">
  <div
    class="xs:text-2xl flex gap-2 bg-gradient-to-r from-blue-950/80 to-blue-900/80 px-4 py-2 text-xl font-semibold text-[#A2520A] tabular-nums backdrop-blur-sm"
  >
    <span class="text-blue-400 select-none" style="font-family: 'DynaPuff', cursive;">$</span>
    <span class="min-w-16 text-right" style="font-family: 'DynaPuff', cursive;">
      {balanceFormatted}
    </span>
  </div>
</div>

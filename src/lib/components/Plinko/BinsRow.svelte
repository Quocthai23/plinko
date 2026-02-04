<script lang="ts">
  import { binPayouts } from '$lib/constants/game';
  import { plinkoEngine, riskLevel, rowCount, winRecords } from '$lib/stores/game';
  import { isAnimationOn } from '$lib/stores/settings';
  import { onDestroy } from 'svelte';
  import type { Action } from 'svelte/action';
  import binBg from '$lib/assets/bin-bg.png';

  let binAnimations: Record<number, Animation> = {};
  $effect(() => {
    const _ = $rowCount;
    binAnimations = {};
  });

  const unsubscribe = winRecords.subscribe((records) => {
    if (records.length > 0) {
      const lastWin = records[0];
      playAnimation(lastWin.binIndex);
    }
  });

  onDestroy(() => {
    unsubscribe();
  });
  const initAnimation: Action<HTMLDivElement, number> = (node, index) => {
    const bounceAnimation = node.animate(
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(30%)' },
        { transform: 'translateY(0)' },
      ],
      {
        duration: 300,
        easing: 'cubic-bezier(0.18, 0.89, 0.32, 1.28)',
      },
    );
    bounceAnimation.pause();
    binAnimations[index] = bounceAnimation;

    return {
      destroy() {
        delete binAnimations[index];
      },
    };
  };

  function playAnimation(binIndex: number) {
    if (!$isAnimationOn) return;

    const animation = binAnimations[binIndex];
    if (!animation) return;
    animation.cancel();
    animation.play();
  }
</script>

<div class="flex h-6 w-full justify-center lg:h-8">
  {#if $plinkoEngine}
    {#each binPayouts[$rowCount][$riskLevel] as payout, i}
      <div
        use:initAnimation={i}
        class="bin_text flex min-w-0 flex-1 items-center justify-center rounded-xs
                 text-xs font-bold text-gray-950 shadow-[0_2px_var(--shadow-color)]
                 sm:text-sm
                 lg:text-lg lg:shadow-[0_3px_var(--shadow-color)]"
        style="background-image: url({binBg});
                 background-size: cover; background-repeat: no-repeat; background-position: center;"
      >
        {payout}x
      </div>
    {/each}
  {/if}
</div>

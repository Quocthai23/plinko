<script lang="ts" generics="T">
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import caretDown from '$lib/assets/caret-down.svg';
  import selectButtonBg from '$lib/assets/select-button-bg.png';

  type Props = Omit<HTMLButtonAttributes, 'value'> & {
    value: T;
    items: { value: T; label: string }[];
  };

  let { value = $bindable(), items, ...props }: Props = $props();

  let isOpen = $state(false);
  let containerRef: HTMLDivElement;

  function toggle() {
    if (props.disabled) return;
    isOpen = !isOpen;
  }

  function select(itemValue: T) {
    value = itemValue;
    isOpen = false;
  }

  function handleClickOutside(event: MouseEvent) {
    if (isOpen && containerRef && !containerRef.contains(event.target as Node)) {
      isOpen = false;
    }
  }

  let selectedLabel = $derived(items.find((i) => i.value === value)?.label ?? '');
</script>

<svelte:window onclick={handleClickOutside} />

<div class="relative w-full" bind:this={containerRef}>
  <button
    type="button"
    onclick={toggle}
    class="select_text block w-full appearance-none border-none bg-transparent py-2 pr-8 pl-3 text-center transition hover:cursor-pointer focus:outline-none disabled:cursor-default disabled:opacity-50"
    style={`background-image: url(${selectButtonBg}); background-size: 100% 100%; background-repeat: no-repeat; background-position: center; height: 36px; line-height: 1.23; color: white; display: flex; align-items: center; justify-content: center;`}
    {...props}
  >
    <span class="w-full truncate">{selectedLabel}</span>
    <img
      src={caretDown}
      alt="Caret Down"
      class="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2"
    />
  </button>

  {#if isOpen}
    <div
      class="absolute top-full right-0 left-0 z-20
         mt-1 max-h-60
         overflow-y-auto
         rounded-md
         border border-amber-900
         bg-[#78350f]"
    >
      {#each items as item}
        <button
          type="button"
          class={`select_text block w-full px-4 py-2 text-center transition-colors hover:bg-[#92400e] ${item.value === value && 'bg-[#b45309]'}`}
          class:!text-white={item.value !== value}
          class:!text-yellow-300={item.value === value}
          onclick={() => select(item.value)}
        >
          {item.label}
        </button>
      {/each}
    </div>
  {/if}
</div>

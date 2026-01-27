<script lang="ts" generics="T">
  import type { HTMLSelectAttributes } from 'svelte/elements';
  import caretDown from '$lib/assets/caret-down.svg';
  import selectButtonBg from '$lib/assets/select-button-bg.png';

  type Props = Omit<HTMLSelectAttributes, 'value'> & {
    value: T;
    items: { value: T; label: string }[];
  };

  let { value = $bindable(), items, ...props }: Props = $props();
</script>

<div class="relative" style="display: flex; justify-content: center;">
  <select
    bind:value
    class="select_text block w-full appearance-none border-none bg-transparent py-2 pr-8 pl-3 text-center transition hover:cursor-pointer focus:outline-none disabled:cursor-default disabled:opacity-50 [-webkit-text-stroke:1px_black]"
    style={`background-image: url(${selectButtonBg}); background-size: 100% 100%; backdround-repeat: no-repeat; background-position: center; height: 36px; line-height: 1.23;`}
    {...props}
  >
    {#each items as { value, label }}
      <option {value} class="bg-amber-700 text-center text-white ">{label}</option>
    {/each}
  </select>
  <img
    src={caretDown}
    alt="Caret Down"
    class="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2"
  />
</div>

<style>
  select option {
    background-color: #b45309;
    color: white;
    text-align: center;
    padding: 8px;
  }

  select option:hover {
    background-color: #92400e;
  }

  select option:checked {
    background-color: #78350f;
  }
</style>

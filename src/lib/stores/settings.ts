import { LOCAL_STORAGE_KEY } from '$lib/constants/game';
import { persisted } from 'svelte-persisted-store';
import { writable } from 'svelte/store';

export const isAnimationOn = persisted<boolean>(LOCAL_STORAGE_KEY.SETTINGS.ANIMATION, true);

export const isSoundEnabled = writable(true);

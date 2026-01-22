import { writable } from 'svelte/store';

export const isGameSettingsOpen = writable<boolean>(false);

export const isLiveStatsOpen = writable<boolean>(false);

export const isLeaderboardsOpen = writable<boolean>(false);

export const isTaskListOpen = writable<boolean>(false);

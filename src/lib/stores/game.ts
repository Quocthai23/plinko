import PlinkoEngine from '$lib/components/Plinko/PlinkoEngine';
import { binColor, DEFAULT_BALANCE, LOCAL_STORAGE_KEY } from '$lib/constants/game';
import {
  RiskLevel,
  type BetAmountOfExistingBalls,
  type RowCount,
  type WinRecord,
  BetMode,
} from '$lib/types';
import { interpolateRgbColors } from '$lib/utils/colors';
import { countValueOccurrences } from '$lib/utils/numbers';
import { derived, writable } from 'svelte/store';

const getInitialBalance = (): number => {
  if (typeof window !== 'undefined') {
    const rawValue = window.localStorage.getItem(LOCAL_STORAGE_KEY.BALANCE);
    const parsedValue = parseFloat(rawValue ?? '');
    if (!isNaN(parsedValue)) {
      return parsedValue;
    }
  }
  return DEFAULT_BALANCE;
};

export const plinkoEngine = writable<PlinkoEngine | null>(null);

export const isGameStarted = writable<boolean>(false);

// New store to track user interaction globally
export const hasInteracted = writable<boolean>(false);

export const betAmount = writable<number>(1);

export const betAmountOfExistingBalls = writable<BetAmountOfExistingBalls>({});

/**
 * Derived store that tracks if there are any balls currently dropping.
 * Used to prevent actions (like tab switching) while balls are in flight.
 */
export const hasActiveBalls = derived(betAmountOfExistingBalls, ($betAmountOfExistingBalls) => {
  return Object.keys($betAmountOfExistingBalls).length > 0;
});

export const rowCount = writable<RowCount>(10);

export const riskLevel = writable<RiskLevel>(RiskLevel.MEDIUM);

export const winRecords = writable<WinRecord[]>([]);

export const betMode = writable<BetMode>(BetMode.MANUAL);

/**
 * Auto bet interval ID when auto betting is active.
 * Null when not auto betting.
 */
export const autoBetInterval = writable<ReturnType<typeof setInterval> | null>(null);

/**
 * History of total profits. Should be updated whenever a new win record is pushed
 * to `winRecords` store.
 *
 * We deliberately don't use `derived(winRecords, ...)` to optimize performance.
 */
export const totalProfitHistory = writable<number[]>([0]);

/**
 * Game balance, which is saved to local storage.
 * Updated to sync immediately across tabs.
 */
export const balance = writable<number>(getInitialBalance());

if (typeof window !== 'undefined') {
  balance.subscribe((value) => {
    const storedValue = localStorage.getItem(LOCAL_STORAGE_KEY.BALANCE);
    if (storedValue !== value.toString()) {
      localStorage.setItem(LOCAL_STORAGE_KEY.BALANCE, value.toString());
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === LOCAL_STORAGE_KEY.BALANCE) {
      const newValue = parseFloat(event.newValue ?? '');
      if (!isNaN(newValue)) {
        balance.set(newValue);
      }
    }
  });
}

/**
 * Session start balance - used to calculate session profit.
 * Initialized when the app loads and persists for the session.
 */
export const sessionStartBalance = writable<number>(getInitialBalance());

/**
 * Derived store that calculates the profit for the current session.
 */
export const sessionProfit = derived(
  [balance, sessionStartBalance],
  ([$balance, $sessionStartBalance]) => {
    return $balance - $sessionStartBalance;
  },
);

/**
 * RGB colors for every bin. The length of the array is the number of bins.
 */
export const binColors = derived<typeof rowCount, { background: string[]; shadow: string[] }>(
  rowCount,
  ($rowCount) => {
    const binCount = $rowCount + 1;
    const isBinsEven = binCount % 2 === 0;
    const redToYellowLength = Math.ceil(binCount / 2);

    const redToYellowBg = interpolateRgbColors(
      binColor.background.red,
      binColor.background.yellow,
      redToYellowLength,
    ).map(({ r, g, b }) => `rgb(${r}, ${g}, ${b})`);

    const redToYellowShadow = interpolateRgbColors(
      binColor.shadow.red,
      binColor.shadow.yellow,
      redToYellowLength,
    ).map(({ r, g, b }) => `rgb(${r}, ${g}, ${b})`);

    return {
      background: [...redToYellowBg, ...redToYellowBg.toReversed().slice(isBinsEven ? 0 : 1)],
      shadow: [...redToYellowShadow, ...redToYellowShadow.toReversed().slice(isBinsEven ? 0 : 1)],
    };
  },
);

export const binProbabilities = derived<
  [typeof winRecords, typeof rowCount],
  { [binIndex: number]: number }
>([winRecords, rowCount], ([$winRecords, $rowCount]) => {
  const occurrences = countValueOccurrences($winRecords.map(({ binIndex }) => binIndex));
  const probabilities: Record<number, number> = {};
  for (let i = 0; i < $rowCount + 1; ++i) {
    probabilities[i] = occurrences[i] / $winRecords.length || 0;
  }
  return probabilities;
});

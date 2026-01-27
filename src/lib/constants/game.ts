import { RiskLevel } from '$lib/types';
import { getBinColors } from '$lib/utils/colors';
import { computeBinProbabilities } from '$lib/utils/numbers';

export const DEFAULT_BALANCE = 200;

export const LOCAL_STORAGE_KEY = {
  BALANCE: 'plinko_balance',
  SETTINGS: {
    ANIMATION: 'plinko_settings_animation',
  },
} as const;

/**
 * Range of row counts the game supports.
 */
export const rowCountOptions = [8, 9, 10] as const;

/**
 * Number of rows of pins the game supports.
 */
export type RowCount = (typeof rowCountOptions)[number];

/**
 * Interval (in milliseconds) for placing auto bets.
 */
export const autoBetIntervalMs = 250;

/**
 * For each row count, the background and shadow colors of each bin.
 */
export const binColorsByRowCount = rowCountOptions.reduce(
  (acc, rowCount) => {
    acc[rowCount] = getBinColors(rowCount);
    return acc;
  },
  {} as Record<RowCount, ReturnType<typeof getBinColors>>,
);

/**
 * For each row count, what's the probabilities of a ball falling into each bin.
 */
export const binProbabilitiesByRowCount: Record<RowCount, number[]> = rowCountOptions.reduce(
  (acc, rowCount) => {
    acc[rowCount] = computeBinProbabilities(rowCount);
    return acc;
  },
  {} as Record<RowCount, number[]>,
);

/**
 * Multipliers of each bin by row count and risk level.
 */
export const binPayouts: Record<RowCount, Record<RiskLevel, number[]>> = {
  8: {
    [RiskLevel.LOW]: [4.0, 1.8, 1.0, 0.8, 0.4, 0.8, 1.0, 1.8, 4.0],
    [RiskLevel.MEDIUM]: [9.0, 2.2, 1.1, 0.5, 0.3, 0.5, 1.1, 2.2, 9.0],
    [RiskLevel.HIGH]: [18, 3.0, 1.3, 0.2, 0.1, 0.2, 1.3, 3.0, 18],
  },
  9: {
    [RiskLevel.LOW]: [4.0, 1.8, 1.3, 0.9, 0.5, 0.5, 0.9, 1.3, 1.8, 4.0],
    [RiskLevel.MEDIUM]: [12, 3.0, 1.5, 0.7, 0.4, 0.4, 0.7, 1.5, 3.0, 12],
    [RiskLevel.HIGH]: [25, 5, 1.8, 0.4, 0.1, 0.1, 0.4, 1.8, 5, 25],
  },
  10: {
    [RiskLevel.LOW]: [5.5, 2.3, 1.2, 1.0, 0.8, 0.4, 0.8, 1.0, 1.2, 2.3, 5.5],
    [RiskLevel.MEDIUM]: [14, 3.5, 1.7, 1.1, 0.5, 0.3, 0.5, 1.1, 1.7, 3.5, 14],
    [RiskLevel.HIGH]: [45, 7, 2.5, 0.7, 0.2, 0.1, 0.2, 0.7, 2.5, 7, 45],
  },
};
export const binColor = {
  background: {
    red: { r: 255, g: 0, b: 63 }, // rgb(255, 0, 63)
    yellow: { r: 255, g: 192, b: 0 }, // rgb(255, 192, 0)
  },
  shadow: {
    red: { r: 166, g: 0, b: 4 }, // rgb(166, 0, 4)
    yellow: { r: 171, g: 121, b: 0 }, // rgb(171, 121, 0)
  },
} as const;

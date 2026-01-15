import { writable, derived } from 'svelte/store';

export interface LeaderboardEntry {
  userId: string;
  username: string;
  totalProfit: number;
  gamesPlayed: number;
}

// Store user profits keyed by user ID
const walletProfits = writable<Record<string, LeaderboardEntry>>({});

export const leaderboard = derived(walletProfits, ($walletProfits) => {
  return Object.values($walletProfits)
    .sort((a, b) => b.totalProfit - a.totalProfit)
    .slice(0, 10); // Top 10
});

export function updateWalletProfit(userId: string, username: string, profit: number) {
  walletProfits.update((data) => {
    if (!data[userId]) {
      data[userId] = {
        userId,
        username,
        totalProfit: profit,
        gamesPlayed: 1,
      };
    } else {
      data[userId].username = username; // Update username in case it changed
      data[userId].totalProfit += profit;
      data[userId].gamesPlayed += 1;
    }
    return data;
  });
}

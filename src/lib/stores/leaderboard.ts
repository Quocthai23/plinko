import { writable, derived } from 'svelte/store';

export interface LeaderboardEntry {
  userId: string;
  username: string;
  totalProfit: number;
  gamesPlayed: number;
}

// Store user profits keyed by user ID
const walletProfits = writable<Record<string, LeaderboardEntry>>({});

// Fake seed data for testing
walletProfits.set({
  user1: { userId: 'user1', username: 'SilverMaster21', totalProfit: 1500, gamesPlayed: 10 },
  user2: { userId: 'user2', username: 'ShadowChampion30', totalProfit: 1200, gamesPlayed: 8 },
  user3: { userId: 'user3', username: 'SilverHero51', totalProfit: 1800, gamesPlayed: 12 },
  user4: { userId: 'user4', username: 'SwiftLegend30', totalProfit: 900, gamesPlayed: 5 },
  user5: { userId: 'user5', username: 'RoyalStar59', totalProfit: 5, gamesPlayed: 15 },
  user6: { userId: 'user6', username: 'MightyAce22', totalProfit: 2000, gamesPlayed: 20 },
});

export const leaderboard = derived(walletProfits, ($walletProfits) => {
  return Object.values($walletProfits)
    .sort((a, b) => b.totalProfit - a.totalProfit)
    .slice(0, 6); // Top 6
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

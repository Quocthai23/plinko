<div align="center">
  <img src="./static/android-chrome-192x192.png" width="100" height="100" alt="Rekton Logo">
  <h1>Rekton</h1>
  <p>The ultimate physics-based Plinko experience with real-time leaderboards</p>
</div>

## About

**Rekton** is a modern reimagining of the classic Plinko game. Drop balls into a pyramid of pegs, watch them bounce unpredictably through a realistic physics simulation, and aim for the high-multiplier bins at the bottom.

This project is built using the latest web technologies, including [Svelte 5](https://svelte.dev/), [SvelteKit](https://kit.svelte.dev/), [Tailwind CSS](https://tailwindcss.com/), and [Matter.js](https://github.com/liabru/matter-js).

## Features

- 🎮 **Interactive Gameplay** - Click or hold the canvas to drop balls in Manual mode.
- 🤖 **Auto Mode** - Automate your strategy with customizable bet counts.
- 🏆 **Rekton Leaderboard** - Compete with other players and track top performers.
- 👤 **Custom Identity** - Set your unique username for the global rankings.
- 🎯 **Risk Control** - Choose Low, Medium, or High risk levels to chase massive multipliers.
- 📊 **Live Stats** - View real-time statistics of your wins, losses, and total profit.
- 💰 **Free to Play** - Purely for fun with virtual currency (no real money involved).
- 📱 **Responsive Design** - Optimized for seamless play on both desktop and mobile.

## How to Play

1. **Set Your Identity** - Click the pencil icon in the sidebar to customize your display name.
2. **Fuel Up** - Click the "Buy" button to add $1000 in virtual credits to your balance.
3. **Configure Strategy**:
   - Select **Manual** or **Auto** mode.
   - Set your **Bet Amount**.
   - Choose your **Risk Level** (Low/Medium/High).
   - Select the number of **Rows** (8-16) to adjust the difficulty.
4. **Drop the Balls**:
   - **Manual Mode**: Click or hold anywhere on the board to release balls.
   - **Auto Mode**: Click "Start Autobet" and let Rekton handle the rest.
5. **Watch & Win** - The ball will bounce through the pegs and land in a multiplier bin.
6. **Climb the Ranks** - Check your position on the Leaderboard based on your total profit.

## Game Mechanics

- **Cost**: Each dropped ball deducts the bet amount from your balance.
- **Payout**: The final bin determines your payout multiplier (e.g., 0.2x, 10x, 1000x).
- **Risk Levels**: Higher risk levels have wider multiplier ranges—lower lows, but significantly higher highs.
- **Rows**: Increasing the row count adds more pins and potential outcomes, unlocking higher maximum multipliers.
- **Ranking**: Your leaderboard status is determined by your net profit across all sessions.

## Development

### Getting Started

> [!NOTE]
> Requires Node.js 20 or later.

1. Install [pnpm](https://pnpm.io/installation) version 9 or later.
2. Clone this repository.
3. Install dependencies:
   ```bash
   pnpm install
   ```

4. Start the development server

   ```bash
   pnpm dev
   ```

5. Open [http://localhost:5173](http://localhost:5173) in your browser

### Testing

For unit tests, run:

```bash
pnpm test:unit
```

For end-to-end tests powered by [Playwright](https://playwright.dev/):

1. Build for production

   ```bash
   pnpm build
   ```

2. Run the tests

   ```bash
   # Run in UI mode (recommended when writing tests)
   pnpm test:e2e:ui

   # Alternatively, run in headless mode
   pnpm test:e2e
   ```

## Technical Details

### Physics Engine

This project uses [Matter.js](https://github.com/liabru/matter-js) for physics simulation. The ball's trajectory is determined by realistic physics, making each drop unique and unpredictable. The outcome is calculated client-side as the ball falls, rather than predetermined server-side.

### Data Storage

- **User ID**: Automatically generated unique identifier stored in `localStorage`
- **Username**: Customizable display name stored in `localStorage`
- **Balance**: Game balance persisted in `localStorage`
- **Leaderboard**: Tracks top 10 players by total profit across all games
  "# Rekton"

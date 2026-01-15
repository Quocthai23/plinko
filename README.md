<div align="center">
  <img src="./static/android-chrome-192x192.png" width="100" height="100" alt="Logo">
  <h1>plinko-game</h1>
  <p>A fun, free-to-play web Plinko game with username leaderboard</p>
  <p>Play now 👉 <a href="https://plinko-web-game.netlify.app/" target="_blank" rel="noreferrer">https://plinko-web-game.netlify.app/</a></p>
  <img src="./screenshots/desktop-1.jpg" width="800">
</div>

## About

Plinko is a classic game where you drop a ball into a multi-row pin pyramid. The ball bounces randomly as it falls until it reaches the payout bins at the bottom, determining your prize.

This project is built using [Svelte 5](https://svelte.dev/), [SvelteKit](https://kit.svelte.dev/), [Tailwind CSS](https://tailwindcss.com/), and [Matter.js](https://github.com/liabru/matter-js) for realistic physics simulation.

## Features

- 🎮 **Interactive Gameplay** - Click or hold the canvas to drop balls in Manual mode
- 🤖 **Auto Mode** - Set up automatic betting with customizable bet counts
- 🏆 **Leaderboard** - Compete with other players and track top performers
- 👤 **Custom Username** - Set your display name for the leaderboard
- 🎯 **Risk Levels** - Choose Low, Medium, or High risk for different payout distributions
- 📊 **Live Stats** - Real-time statistics of your game performance
- 💰 **Free to Play** - No real money, add virtual currency anytime
- 📱 **Responsive Design** - Works on desktop and mobile devices

## How to Play

1. **Set Your Username** - Click the pencil icon in the sidebar to customize your display name
2. **Add Balance** - Click the "Buy" button to add $1000 to your balance
3. **Choose Settings**:
   - Select Manual or Auto mode
   - Set your bet amount
   - Choose risk level (Low/Medium/High)
   - Select number of rows (8-16)
4. **Drop Balls**:
   - **Manual Mode**: Click or hold on the Plinko board to drop balls
   - **Auto Mode**: Click "Start Autobet" and set how many bets to place
5. **Watch & Win** - The ball bounces through the pegs and lands in a multiplier bin
6. **Check Leaderboard** - See your ranking based on total profit

## Game Mechanics

- Each ball dropped costs your bet amount
- The ball's final position determines your payout multiplier
- Higher risk levels offer bigger payouts but lower probability
- More rows provide more payout bins with varied multipliers
- Your profits contribute to your leaderboard ranking

## Development

### Getting Started

> [!NOTE]
> Requires Node.js 20 or later.

1. Install [pnpm](https://pnpm.io/installation) version 9 or later
2. Clone this repository
3. Install dependencies

   ```bash
   pnpm install
   ```

4. Start the development server

   ```bash
   pnpm dev
   ```

5. Open [http://localhost:5173](http://localhost:5173) in your browser

### Building for Production

The entire site is statically generated using [@sveltejs/adapter-static](https://github.com/sveltejs/kit/tree/main/packages/adapter-static).

1. Generate a static build

   ```bash
   pnpm build
   ```

2. Preview the build site

   ```bash
   pnpm preview
   ```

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



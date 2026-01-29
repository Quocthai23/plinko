import { binPayouts } from '$lib/constants/game';
import {
  rowCount,
  winRecords,
  riskLevel,
  betAmount,
  balance,
  betAmountOfExistingBalls,
  totalProfitHistory,
} from '$lib/stores/game';
import { isSoundEnabled } from '$lib/stores/settings';
import { updateWalletProfit } from '$lib/stores/leaderboard';
import { userId, username } from '$lib/stores/wallet';
import type { RiskLevel, RowCount } from '$lib/types';
import { getRandomBetween } from '$lib/utils/numbers';
import Matter, { type IBodyDefinition } from 'matter-js';
import { get } from 'svelte/store';
import { v4 as uuidv4 } from 'uuid';
import pegBg from '$lib/assets/peg-bg.svg';
import collisionSoundSrc from '$lib/assets/sounds/collision1.mp3';
import winSoundSrc from '$lib/assets/sounds/win1.mp3';

type BallFrictionsByRowCount = {
  friction: NonNullable<IBodyDefinition['friction']>;
  frictionAirByRowCount: Record<RowCount, NonNullable<IBodyDefinition['frictionAir']>>;
};

/**
 * Engine for rendering the Plinko game using [matter-js](https://brm.io/matter-js/).
 *
 * The engine will read/write data to Svelte stores during game state changes.
 */
class PlinkoEngine {
  /**
   * The canvas element to render the game to.
   */
  private canvas: HTMLCanvasElement;

  /**
   * A cache value of the {@link betAmount} store for faster access.
   */
  private betAmount: number;
  /**
   * A cache value of the {@link rowCount} store for faster access.
   */
  private rowCount: RowCount;
  /**
   * A cache value of the {@link riskLevel} store for faster access.
   */
  private riskLevel: RiskLevel;

  private engine: Matter.Engine;
  private render: Matter.Render;
  private runner: Matter.Runner;

  /**
   * Every pin of the game.
   */
  private pins: Matter.Body[] = [];
  /**
   * Walls are invisible, slanted "guard rails" at the left and right sides of the
   * pin triangle. It prevents balls from falling outside the pin triangle and not
   * hitting a bin.
   */
  private walls: Matter.Body[] = [];
  /**
   * "Sensor" is an invisible body at the bottom of the canvas. It detects whether
   * a ball arrives at the bottom and enters a bin.
   */
  private sensor: Matter.Body;

  /**
   * The x-coordinates of every pin's center in the last row. Useful for calculating
   * which bin a ball falls into.
   */
  private pinsLastRowXCoords: number[] = [];

  private ballTrails: Record<number, { x: number; y: number }[]> = {};

  // --- AUDIO PROPERTIES ---
  private collisionSound: HTMLAudioElement | null = null;
  private winSound: HTMLAudioElement | null = null;

  private lastDropTime = 0;

  static WIDTH = 720;
  static HEIGHT = 680;

  private static PADDING_X = 20;
  private static PADDING_TOP = 60;
  private static PADDING_BOTTOM = 30;

  private static PIN_CATEGORY = 0x0001;
  private static BALL_CATEGORY = 0x0002;

  /**
   * Friction parameters to be applied to the ball body.
   *
   * Higher friction leads to more concentrated distribution towards the center. These numbers
   * are found by trial and error to make the actual weighted bin payout very close to the
   * expected bin payout.
   */
  private static ballFrictions: BallFrictionsByRowCount = {
    friction: 0.8,
    frictionAirByRowCount: {
      8: 0.055,
      9: 0.058,
      10: 0.055,
    },
  };

  /**
   * Creates the engine and the game's layout.
   *
   * @param canvas The canvas element to render the game to.
   *
   * @remarks This constructor does NOT start the rendering and physics engine.
   * Call the `start` method to start the engine.
   */
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    // Initialize Audio
    if (typeof window !== 'undefined') {
      this.collisionSound = new Audio(collisionSoundSrc);
      this.winSound = new Audio(winSoundSrc);
      // Preload
      this.collisionSound.load();
      this.winSound.load();
    }

    this.betAmount = get(betAmount);
    this.rowCount = get(rowCount);
    this.riskLevel = get(riskLevel);
    betAmount.subscribe((value) => (this.betAmount = value));
    rowCount.subscribe((value) => this.updateRowCount(value));
    riskLevel.subscribe((value) => (this.riskLevel = value));

    this.engine = Matter.Engine.create({
      timing: {
        timeScale: 1,
      },
    });
    this.engine.gravity.y = 2.5;
    this.render = Matter.Render.create({
      engine: this.engine,
      canvas: this.canvas,
      options: {
        width: PlinkoEngine.WIDTH,
        height: PlinkoEngine.HEIGHT,
        background: 'transparent',
        wireframes: false,
      },
    });
    this.runner = Matter.Runner.create();

    this.placePinsAndWalls();

    this.sensor = Matter.Bodies.rectangle(
      this.canvas.width / 2,
      this.canvas.height,
      this.canvas.width,
      10,
      {
        isSensor: true,
        isStatic: true,
        render: {
          visible: false,
        },
      },
    );
    Matter.Composite.add(this.engine.world, [this.sensor]);

    // Draw Trails (Before Render)
    Matter.Events.on(this.render, 'beforeRender', () => {
      const ctx = this.render.context;
      const bodies = Matter.Composite.allBodies(this.engine.world);

      bodies.forEach((body) => {
        if (body.collisionFilter.category === PlinkoEngine.BALL_CATEGORY) {
          const trail = this.ballTrails[body.id];
          if (trail && trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(trail[0].x, trail[0].y);
            for (let i = 1; i < trail.length; i++) {
              ctx.lineTo(trail[i].x, trail[i].y);
            }
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
            ctx.lineWidth = this.pinRadius;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
          }
        }
      });
    });

    // --- CUSTOM BALL RENDER (After Render) ---
    Matter.Events.on(this.render, 'afterRender', () => {
      const ctx = this.render.context;
      const bodies = Matter.Composite.allBodies(this.engine.world);

      bodies.forEach((body) => {
        if (body.collisionFilter.category === PlinkoEngine.BALL_CATEGORY) {
          const { x, y } = body.position;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const r = (body as any).circleRadius;
          const gradient = ctx.createRadialGradient(x, y - r * 0.6, r * 0.1, x, y, r);

          gradient.addColorStop(0, '#FFFFFF');
          gradient.addColorStop(0.3, '#4FC3F7');
          gradient.addColorStop(0.6, '#2196F3');
          gradient.addColorStop(1, '#0D47A1');

          ctx.beginPath();
          ctx.arc(x, y, r, 0, 2 * Math.PI);
          ctx.fillStyle = gradient;
          ctx.fill();

          ctx.lineWidth = 1;
          ctx.strokeStyle = '#2196F3';
          ctx.stroke();
          ctx.closePath();
        }
      });
    });

    Matter.Events.on(this.engine, 'afterUpdate', () => {
      const bodies = Matter.Composite.allBodies(this.engine.world);
      bodies.forEach((body) => {
        if (body.collisionFilter.category === PlinkoEngine.BALL_CATEGORY) {
          if (!this.ballTrails[body.id]) {
            this.ballTrails[body.id] = [];
          }
          const trail = this.ballTrails[body.id];
          trail.push({ x: body.position.x, y: body.position.y });
          if (trail.length > 12) {
            trail.shift();
          }
        }
      });
    });

    Matter.Events.on(this.engine, 'collisionStart', ({ pairs }) => {
      pairs.forEach(({ bodyA, bodyB }) => {
        // 1. Check Sensor (Win/Bin entry)
        if (bodyA === this.sensor) {
          this.handleBallEnterBin(bodyB);
        } else if (bodyB === this.sensor) {
          this.handleBallEnterBin(bodyA);
        }

        // 2. Check Pin Collision (SFX)
        const isBodyAPin = bodyA.collisionFilter.category === PlinkoEngine.PIN_CATEGORY;
        const isBodyBPin = bodyB.collisionFilter.category === PlinkoEngine.PIN_CATEGORY;
        const isBodyABall = bodyA.collisionFilter.category === PlinkoEngine.BALL_CATEGORY;
        const isBodyBBall = bodyB.collisionFilter.category === PlinkoEngine.BALL_CATEGORY;

        if ((isBodyAPin && isBodyBBall) || (isBodyBPin && isBodyABall)) {
          if (this.collisionSound) this.playSound(this.collisionSound);
        }
      });
    });
  }

  private playSound(audio: HTMLAudioElement) {
    if (get(isSoundEnabled)) {
      const soundClone = audio.cloneNode() as HTMLAudioElement;
      soundClone.volume = 0.4;
      soundClone.play().catch((e) => console.warn('Audio play failed', e));
    }
  }

  /**
   * Renders the game and starts the physics engine.
   */
  start() {
    Matter.Render.run(this.render); // Renders the scene to canvas
    Matter.Runner.run(this.runner, this.engine); // Starts the simulation in physics engine
  }

  /**
   * Stops (pauses) the rendering and physics engine.
   */
  stop() {
    Matter.Render.stop(this.render);
    Matter.Runner.stop(this.runner);
  }

  /**
   * Drops a new ball from the top with a random horizontal offset, and deducts the balance.
   */
  dropBall() {
    // SECURITY FIX: Check balance directly from source of truth before processing
    // This prevents race conditions where UI might allow a bet but balance is insufficient
    const currentBalance = get(balance);
    if (this.betAmount <= 0 || currentBalance < this.betAmount) {
      console.warn('Insufficient balance or invalid bet to drop ball');
      return;
    }

    if (Date.now() - this.lastDropTime < 100) return;
    this.lastDropTime = Date.now();

    const ballOffsetRangeX = this.pinDistanceX * 0.5;
    const ballRadius = this.pinRadius * 1.8;
    const { friction, frictionAirByRowCount } = PlinkoEngine.ballFrictions;

    const ball = Matter.Bodies.circle(
      getRandomBetween(
        this.canvas.width / 2 - ballOffsetRangeX,
        this.canvas.width / 2 + ballOffsetRangeX,
      ),
      0,
      ballRadius,
      {
        restitution: 0.8, // Bounciness
        friction,
        frictionAir: frictionAirByRowCount[this.rowCount],
        collisionFilter: {
          category: PlinkoEngine.BALL_CATEGORY,
          mask: PlinkoEngine.PIN_CATEGORY, // Collide with pins only, but not other balls
        },
        render: {
          visible: false,
        },
      },
    );
    Matter.Composite.add(this.engine.world, ball);

    betAmountOfExistingBalls.update((value) => ({ ...value, [ball.id]: this.betAmount }));
    balance.update((balance) => balance - this.betAmount);
  }

  /**
   * Total width of all bins as percentage of the canvas width.
   */
  get binsWidthPercentage(): number {
    const lastPinX = this.pinsLastRowXCoords[this.pinsLastRowXCoords.length - 1];
    return (lastPinX - this.pinsLastRowXCoords[0]) / PlinkoEngine.WIDTH;
  }

  /**
   * Gets the horizontal distance between each pin's center point.
   */
  private get pinDistanceX(): number {
    const lastRowPinCount = 3 + this.rowCount - 1;
    return (this.canvas.width - PlinkoEngine.PADDING_X * 2) / (lastRowPinCount - 1);
  }

  private get pinRadius(): number {
    return 8;
  }

  /**
   * Refreshes the game with a new number of rows.
   *
   * Does nothing if the new row count equals the current count.
   */
  private updateRowCount(rowCount: RowCount) {
    if (rowCount === this.rowCount) {
      return;
    }

    this.removeAllBalls();

    this.rowCount = rowCount;
    this.placePinsAndWalls();
  }

  /**
   * Called when a ball hits the invisible sensor at the bottom.
   */
  private handleBallEnterBin(ball: Matter.Body) {
    const binIndex = this.pinsLastRowXCoords.findLastIndex((pinX) => pinX <= ball.position.x);
    if (binIndex !== -1 && binIndex < this.pinsLastRowXCoords.length - 1) {
      const betAmount = get(betAmountOfExistingBalls)[ball.id] ?? 0;
      const multiplier = binPayouts[this.rowCount][this.riskLevel][binIndex];
      const payoutValue = betAmount * multiplier;
      const profit = payoutValue - betAmount;

      // Play Win Sound
      if (this.winSound) this.playSound(this.winSound);

      winRecords.update((records) => [
        ...records,
        {
          id: uuidv4(),
          betAmount,
          rowCount: this.rowCount,
          binIndex,
          payout: {
            multiplier,
            value: payoutValue,
          },
          profit,
        },
      ]);
      totalProfitHistory.update((history) => {
        const lastTotalProfit = history.slice(-1)[0];
        return [...history, lastTotalProfit + profit];
      });

      // Update leaderboard
      const currentUserId = get(userId);
      const currentUsername = get(username);
      if (currentUserId && currentUsername) {
        updateWalletProfit(currentUserId, currentUsername, profit);
      }
      balance.update((balance) => balance + payoutValue);
    }

    Matter.Composite.remove(this.engine.world, ball);
    delete this.ballTrails[ball.id];
    betAmountOfExistingBalls.update((value) => {
      const newValue = { ...value };
      delete newValue[ball.id];
      return newValue;
    });
  }

  /**
   * Renders the pins and walls. Previous ones are removed before rendering new ones.
   */
  private placePinsAndWalls() {
    const { PADDING_X, PADDING_TOP, PADDING_BOTTOM, PIN_CATEGORY, BALL_CATEGORY } = PlinkoEngine;

    if (this.pins.length > 0) {
      Matter.Composite.remove(this.engine.world, this.pins);
      this.pins = [];
    }
    if (this.pinsLastRowXCoords.length > 0) {
      this.pinsLastRowXCoords = [];
    }
    if (this.walls.length > 0) {
      Matter.Composite.remove(this.engine.world, this.walls);
      this.walls = [];
    }

    for (let row = 0; row < this.rowCount; ++row) {
      const rowY =
        PADDING_TOP +
        ((this.canvas.height - PADDING_TOP - PADDING_BOTTOM) / (this.rowCount - 1)) * row;

      /** Horizontal distance between canvas left/right boundary and first/last pin of the row. */
      const rowPaddingX = PADDING_X + ((this.rowCount - 1 - row) * this.pinDistanceX) / 2;

      for (let col = 0; col < 3 + row; ++col) {
        const colX = rowPaddingX + ((this.canvas.width - rowPaddingX * 2) / (3 + row - 1)) * col;
        const pin = Matter.Bodies.circle(colX, rowY, this.pinRadius, {
          isStatic: true,
          render: {
            sprite: {
              texture: pegBg,
              xScale: 1.8,
              yScale: 1.8,
            },
          },
          collisionFilter: {
            category: PIN_CATEGORY,
            mask: BALL_CATEGORY, // Collide with balls
          },
        });
        this.pins.push(pin);

        if (row === this.rowCount - 1) {
          this.pinsLastRowXCoords.push(colX);
        }
      }
    }
    Matter.Composite.add(this.engine.world, this.pins);

    const firstPinX = this.pins[0].position.x;
    const leftWallAngle = Math.atan2(
      firstPinX - this.pinsLastRowXCoords[0],
      this.canvas.height - PADDING_TOP - PADDING_BOTTOM,
    );
    const leftWallX =
      firstPinX - (firstPinX - this.pinsLastRowXCoords[0]) / 2 - this.pinDistanceX * 0.25;

    const leftWall = Matter.Bodies.rectangle(
      leftWallX,
      this.canvas.height / 2,
      10,
      this.canvas.height,
      {
        isStatic: true,
        angle: leftWallAngle,
        render: { visible: false },
      },
    );
    const rightWall = Matter.Bodies.rectangle(
      this.canvas.width - leftWallX,
      this.canvas.height / 2,
      10,
      this.canvas.height,
      {
        isStatic: true,
        angle: -leftWallAngle,
        render: { visible: false },
      },
    );
    this.walls.push(leftWall, rightWall);
    Matter.Composite.add(this.engine.world, this.walls);
  }

  private removeAllBalls() {
    Matter.Composite.allBodies(this.engine.world).forEach((body) => {
      if (body.collisionFilter.category === PlinkoEngine.BALL_CATEGORY) {
        Matter.Composite.remove(this.engine.world, body);
      }
    });
    this.ballTrails = {};
    betAmountOfExistingBalls.set({});
  }
}

export default PlinkoEngine;

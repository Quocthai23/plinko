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
import collisionSoundSrc from '$lib/assets/sounds/collision3.mp3';
import winSoundSrc from '$lib/assets/sounds/win2.mp3';

type BallFrictionsByRowCount = {
  friction: NonNullable<IBodyDefinition['friction']>;
  frictionAirByRowCount: Record<RowCount, NonNullable<IBodyDefinition['frictionAir']>>;
};

class PlinkoEngine {
  private canvas: HTMLCanvasElement;
  private betAmount: number;
  private rowCount: RowCount;
  private riskLevel: RiskLevel;

  private engine: Matter.Engine;
  private render: Matter.Render;
  private runner: Matter.Runner;

  private pins: Matter.Body[] = [];
  private walls: Matter.Body[] = [];
  private sensor: Matter.Body;
  private pinsLastRowXCoords: number[] = [];

  // --- AUDIO PROPERTIES ---
  private audioContext: AudioContext | null = null;
  private collisionBuffer: AudioBuffer | null = null;
  private winBuffer: AudioBuffer | null = null;
  private lastSoundTime = 0;

  private lastDropTime = 0;
  private updateCounter = 0; // PERFORMANCE: Biến đếm để throttle anti-stuck

  static WIDTH = 720;
  static HEIGHT = 680;

  private static PADDING_X = 20;
  private static PADDING_TOP = 60;
  private static PADDING_BOTTOM = 30;

  private static PIN_CATEGORY = 0x0001;
  private static BALL_CATEGORY = 0x0002;

  /**
   * CENTER BIAS SETTINGS
   */
  private static ballFrictions: BallFrictionsByRowCount = {
    friction: 0.9,
    frictionAirByRowCount: {
      8: 0.06, 
      9: 0.065,
      10: 0.07,
    },
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    if (typeof window !== 'undefined') {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.loadSound(collisionSoundSrc).then((buffer) => (this.collisionBuffer = buffer));
      this.loadSound(winSoundSrc).then((buffer) => (this.winBuffer = buffer));
    }

    this.betAmount = get(betAmount);
    this.rowCount = get(rowCount);
    this.riskLevel = get(riskLevel);
    betAmount.subscribe((value) => (this.betAmount = value));
    rowCount.subscribe((value) => this.updateRowCount(value));
    riskLevel.subscribe((value) => (this.riskLevel = value));

    // Engine Config
    this.engine = Matter.Engine.create({
      timing: { timeScale: 1.3 },
      positionIterations: 4, 
      velocityIterations: 2, 
      constraintIterations: 2,
    });

    this.engine.gravity.y = 2.8; // Was 2.8

    this.render = Matter.Render.create({
      engine: this.engine,
      canvas: this.canvas,
      options: {
        width: PlinkoEngine.WIDTH,
        height: PlinkoEngine.HEIGHT,
        background: 'transparent',
        wireframes: false,
        pixelRatio: 1, 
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
        render: { visible: false },
      },
    );
    Matter.Composite.add(this.engine.world, [this.sensor]);

    // --- CUSTOM BALL RENDER (After Render) ---
    Matter.Events.on(this.render, 'afterRender', () => {
      const ctx = this.render.context;
      const bodies = Matter.Composite.allBodies(this.engine.world);

      bodies.forEach((body) => {
        if (body.collisionFilter.category === PlinkoEngine.BALL_CATEGORY) {
          const { x, y } = body.position;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const r = (body as any).circleRadius;
          const gradient = ctx.createRadialGradient(x, y - r * 0.6, 0, x, y, r);

          gradient.addColorStop(0, '#FFFFFF');
          gradient.addColorStop(0.3, '#4FC3F7');
          gradient.addColorStop(0.6, '#2196F3');
          gradient.addColorStop(1, '#0D47A1');

          ctx.beginPath();
          ctx.fillStyle = gradient;
          ctx.arc(x, y, r, 0, 2 * Math.PI);
          ctx.fill();

          ctx.lineWidth = 1;
          ctx.strokeStyle = '#2196F3';
          ctx.stroke();
          ctx.closePath();
        }
      });
    });

    // OPTIMIZED ANTI-STUCK MECHANISM
    Matter.Events.on(this.engine, 'beforeUpdate', () => {
      this.updateCounter++;
      if (this.updateCounter % 60 !== 0) return;

      const bodies = Matter.Composite.allBodies(this.engine.world);
      bodies.forEach((body) => {
        if (body.collisionFilter.category === PlinkoEngine.BALL_CATEGORY) {
          if (body.isSleeping || body.speed < 0.1) {
            Matter.Sleeping.set(body, false);
            if (body.position.y < PlinkoEngine.HEIGHT - 50) {
              Matter.Body.setVelocity(body, {
                x: (Math.random() - 0.5) * 2,
                y: body.velocity.y + 2,
              });
            }
          }
        }
      });
    });

    Matter.Events.on(this.engine, 'collisionStart', ({ pairs }) => {
      pairs.forEach(({ bodyA, bodyB }) => {
        if (bodyA === this.sensor) this.handleBallEnterBin(bodyB);
        else if (bodyB === this.sensor) this.handleBallEnterBin(bodyA);

        // Sound logic
        const catA = bodyA.collisionFilter.category;
        const catB = bodyB.collisionFilter.category;
        if ((catA === PlinkoEngine.PIN_CATEGORY && catB === PlinkoEngine.BALL_CATEGORY) || 
            (catB === PlinkoEngine.PIN_CATEGORY && catA === PlinkoEngine.BALL_CATEGORY)) {
          this.playSound(this.collisionBuffer);
        }
      });
    });
  }

  private async loadSound(url: string): Promise<AudioBuffer | null> {
    if (!this.audioContext) return null;
    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      return await this.audioContext.decodeAudioData(arrayBuffer);
    } catch (e) { return null; }
  }

  private playSound(buffer: AudioBuffer | null) {
    if (get(isSoundEnabled) && this.audioContext && buffer) {
      const now = Date.now();
      if (now - this.lastSoundTime < 120) return;
      this.lastSoundTime = now;

      const source = this.audioContext.createBufferSource();
      source.buffer = buffer;
      const gainNode = this.audioContext.createGain();
      gainNode.gain.value = 0.3;
      source.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      source.start(0);
    }
  }

  start() {
    Matter.Render.run(this.render);
    Matter.Runner.run(this.runner, this.engine);
  }

  stop() {
    if (this.runner) {
        Matter.Runner.stop(this.runner);
    }
    if (this.render) {
        Matter.Render.stop(this.render);
        const context = this.render.context;
        if (context) {
            context.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }
    Matter.World.clear(this.engine.world, false);
    Matter.Engine.clear(this.engine);
  }

  dropBall() {
    const currentBalance = get(balance);
    if (this.betAmount <= 0 || currentBalance < this.betAmount) {
      return;
    }

    if (this.audioContext?.state === 'suspended') {
      this.audioContext.resume();
    }

    // Auto bet throttling
    if (Date.now() - this.lastDropTime < 1000) return;
    this.lastDropTime = Date.now();
    const ballOffsetRangeX = this.pinDistanceX * 0.15; 
    
    const ballRadius = this.pinRadius * 1.8;
    const { friction, frictionAirByRowCount } = PlinkoEngine.ballFrictions;

    const ball = Matter.Bodies.circle(
      getRandomBetween(
        this.canvas.width / 2 - ballOffsetRangeX,
        this.canvas.width / 2 + ballOffsetRangeX,
      ),
      -20,
      ballRadius,
      {
        restitution: 0.5, 
        friction,
        density: 0.001, 
        frictionAir: frictionAirByRowCount[this.rowCount],
        collisionFilter: {
          category: PlinkoEngine.BALL_CATEGORY,
          mask: PlinkoEngine.PIN_CATEGORY,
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

  get binsWidthPercentage(): number {
    const lastPinX = this.pinsLastRowXCoords[this.pinsLastRowXCoords.length - 1];
    return (lastPinX - this.pinsLastRowXCoords[0]) / PlinkoEngine.WIDTH;
  }

  private get pinDistanceX(): number {
    const lastRowPinCount = 3 + this.rowCount - 1;
    return (this.canvas.width - PlinkoEngine.PADDING_X * 2) / (lastRowPinCount - 1);
  }

  private get pinRadius(): number {
    return 8;
  }

  private updateRowCount(rowCount: RowCount) {
    if (rowCount === this.rowCount) return;
    this.removeAllBalls();
    this.rowCount = rowCount;
    this.placePinsAndWalls();
  }

  private handleBallEnterBin(ball: Matter.Body) {
    const binIndex = this.pinsLastRowXCoords.findLastIndex((pinX) => pinX <= ball.position.x);
    if (binIndex !== -1 && binIndex < this.pinsLastRowXCoords.length - 1) {
      const betAmount = get(betAmountOfExistingBalls)[ball.id] ?? 0;
      const multiplier = binPayouts[this.rowCount][this.riskLevel][binIndex];
      const payoutValue = betAmount * multiplier;
      const profit = payoutValue - betAmount;

      this.playSound(this.winBuffer);

      winRecords.update((records) => [
        ...records,
        {
          id: uuidv4(),
          betAmount,
          rowCount: this.rowCount,
          binIndex,
          payout: { multiplier, value: payoutValue },
          profit,
        },
      ]);
      
      // ... (Update history store logic)
      totalProfitHistory.update((history) => {
          const lastTotalProfit = history.slice(-1)[0] || 0; // Fix potential undefined
          return [...history, lastTotalProfit + profit];
      });

      const currentUserId = get(userId);
      const currentUsername = get(username);
      if (currentUserId && currentUsername) {
        updateWalletProfit(currentUserId, currentUsername, profit);
      }
      balance.update((balance) => balance + payoutValue);
    }

    Matter.Composite.remove(this.engine.world, ball);
    betAmountOfExistingBalls.update((value) => {
      const newValue = { ...value };
      delete newValue[ball.id];
      return newValue;
    });
  }

  private placePinsAndWalls() {
    const { PADDING_X, PADDING_TOP, PADDING_BOTTOM, PIN_CATEGORY, BALL_CATEGORY } = PlinkoEngine;

    // Clear old bodies
    Matter.Composite.remove(this.engine.world, [...this.pins, ...this.walls]);
    this.pins = [];
    this.walls = [];
    this.pinsLastRowXCoords = [];

    for (let row = 0; row < this.rowCount; ++row) {
      const rowY = PADDING_TOP + ((this.canvas.height - PADDING_TOP - PADDING_BOTTOM) / (this.rowCount - 1)) * row;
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
            mask: BALL_CATEGORY,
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
    // Move walls out slightly to ensure balls don't get stuck on edge
    const wallOffset = 10; 
    const leftWallX = firstPinX - (firstPinX - this.pinsLastRowXCoords[0]) / 2 - this.pinDistanceX * 0.25 - wallOffset;

    const leftWall = Matter.Bodies.rectangle(leftWallX, this.canvas.height / 2, 10, this.canvas.height, {
        isStatic: true,
        angle: leftWallAngle,
        render: { visible: false },
    });
    const rightWall = Matter.Bodies.rectangle(this.canvas.width - leftWallX, this.canvas.height / 2, 10, this.canvas.height, {
        isStatic: true,
        angle: -leftWallAngle,
        render: { visible: false },
    });
    this.walls.push(leftWall, rightWall);
    Matter.Composite.add(this.engine.world, this.walls);
  }

  private removeAllBalls() {
    Matter.Composite.allBodies(this.engine.world).forEach((body) => {
      if (body.collisionFilter.category === PlinkoEngine.BALL_CATEGORY) {
        Matter.Composite.remove(this.engine.world, body);
      }
    });
    betAmountOfExistingBalls.set({});
  }
}

export default PlinkoEngine;
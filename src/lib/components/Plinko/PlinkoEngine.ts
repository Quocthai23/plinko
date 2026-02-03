import { binPayouts } from '$lib/constants/game';
import {
  rowCount,
  winRecords,
  riskLevel,
  betAmount,
  balance,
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

// Assets
import pegBg from '$lib/assets/peg-bg.svg';
import ballBg from '$lib/assets/ball-gradient.png';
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

  private audioContext: AudioContext | null = null;
  private collisionBuffer: AudioBuffer | null = null;
  private winBuffer: AudioBuffer | null = null;
  private lastSoundTime = 0;
  private lastDropTime = 0;

  // --- TỐI ƯU: Quản lý bóng tập trung ---
  private activeBallMap: Map<number, number> = new Map();
  private activeBallBodies: Matter.Body[] = []; // Cache list bóng để loop nhanh

  static WIDTH = 720;
  static HEIGHT = 680;
  private static PADDING_X = 20;
  private static PADDING_TOP = 60;
  private static PADDING_BOTTOM = 30;

  private static PIN_CATEGORY = 0x0001;
  private static BALL_CATEGORY = 0x0002;
  private static MAX_BALLS = 50;

  private static ballFrictions: BallFrictionsByRowCount = {
    friction: 0.1,
    frictionAirByRowCount: { 8: 0.07, 9: 0.08, 10: 0.09 },
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.initAudio();

    this.betAmount = get(betAmount);
    this.rowCount = get(rowCount);
    this.riskLevel = get(riskLevel);

    betAmount.subscribe(v => this.betAmount = v);
    rowCount.subscribe(v => this.updateRowCount(v));
    riskLevel.subscribe(v => this.riskLevel = v);

    this.engine = Matter.Engine.create({
      timing: { timeScale: 1.0 },
      positionIterations: 3, 
      velocityIterations: 2,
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
        pixelRatio: 1, 
      },
    });

    this.runner = Matter.Runner.create({
        isFixed: true,
        delta: 1000 / 60 
    });
    
    this.placePinsAndWalls();

    this.sensor = Matter.Bodies.rectangle(
      PlinkoEngine.WIDTH / 2,
      PlinkoEngine.HEIGHT + 15,
      PlinkoEngine.WIDTH,
      20,
      { isSensor: true, isStatic: true, render: { visible: false } }
    );
    Matter.Composite.add(this.engine.world, [this.sensor]);

    this.setupEvents();
  }

  private initAudio() {
    if (typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioCtx();
      this.loadSound(collisionSoundSrc).then(buf => this.collisionBuffer = buf);
      this.loadSound(winSoundSrc).then(buf => this.winBuffer = buf);
    }
  }

  private setupEvents() {
    Matter.Events.on(this.engine, 'collisionStart', ({ pairs }) => {
      for (let i = 0; i < pairs.length; i++) {
        const { bodyA, bodyB } = pairs[i];

        if (bodyA === this.sensor) {
          this.handleBallEnterBin(bodyB);
          continue;
        } else if (bodyB === this.sensor) {
          this.handleBallEnterBin(bodyA);
          continue;
        }

        // Tối ưu check collision category
        const isPinA = bodyA.collisionFilter.category === PlinkoEngine.PIN_CATEGORY;
        const isBallB = bodyB.collisionFilter.category === PlinkoEngine.BALL_CATEGORY;
        
        if (isPinA && isBallB && bodyB.speed > 0.5) {
            this.playSound(this.collisionBuffer, 0.15);
        } else if (bodyB.collisionFilter.category === PlinkoEngine.PIN_CATEGORY && bodyA.collisionFilter.category === PlinkoEngine.BALL_CATEGORY && bodyA.speed > 0.5) {
            this.playSound(this.collisionBuffer, 0.15);
        }
      }
    });

    let updateCounter = 0;
    Matter.Events.on(this.engine, 'beforeUpdate', () => {
      if (++updateCounter % 60 !== 0) return;
      
      // TỐI ƯU: Chỉ lặp qua mảng bóng, không lặp qua toàn bộ bodies (pins)
      for (let i = this.activeBallBodies.length - 1; i >= 0; i--) {
        const ball = this.activeBallBodies[i];
        if (ball.speed < 0.1) {
          Matter.Body.setVelocity(ball, { 
            x: (Math.random() - 0.5) * 1.5, 
            y: ball.velocity.y + 1 
          });
        }
      }
    });
  }

  private async loadSound(url: string) {
    if (!this.audioContext) return null;
    try {
      const resp = await fetch(url);
      return await this.audioContext.decodeAudioData(await resp.arrayBuffer());
    } catch { return null; }
  }

  private playSound(buffer: AudioBuffer | null, volume = 0.3) {
    if (!get(isSoundEnabled) || !this.audioContext || !buffer || this.audioContext.state !== 'running') return;
    const now = Date.now();
    if (now - this.lastSoundTime < 80) return;
    this.lastSoundTime = now;

    const source = this.audioContext.createBufferSource();
    const gain = this.audioContext.createGain();
    source.buffer = buffer;
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(this.audioContext.destination);
    source.start(0);
  }

  public dropBall(throttleMs = 1000) {
    const currentBalance = get(balance);
    if (this.betAmount <= 0 || currentBalance < this.betAmount) return;
    
    // TỐI ƯU: Check số lượng bóng qua Map.size (O(1)) thay vì lặp world.bodies
    if (this.activeBallMap.size >= PlinkoEngine.MAX_BALLS) return;

    const now = Date.now();
    if (now - this.lastDropTime < throttleMs) return;
    this.lastDropTime = now;
    
    const ballRadius = this.pinRadius * 1.8;
    const ballOffsetRangeX = this.pinDistanceX * 0.2; 
    
    const ball = Matter.Bodies.circle(
      getRandomBetween(PlinkoEngine.WIDTH / 2 - ballOffsetRangeX, PlinkoEngine.WIDTH / 2 + ballOffsetRangeX),
      -20,
      ballRadius,
      {
        restitution: 0.4,
        friction: PlinkoEngine.ballFrictions.friction,
        frictionAir: PlinkoEngine.ballFrictions.frictionAirByRowCount[this.rowCount] || 0.05,
        collisionFilter: { category: PlinkoEngine.BALL_CATEGORY, mask: PlinkoEngine.PIN_CATEGORY },
        render: {
          sprite: { texture: ballBg, xScale: 1, yScale: 1 }
        },
      }
    );
    Matter.Body.setVelocity(ball, { x: (Math.random() - 0.5) * 2, y: 0 });

    Matter.Composite.add(this.engine.world, ball);
    this.activeBallMap.set(ball.id, this.betAmount);
    this.activeBallBodies.push(ball); // Thêm vào cache
    balance.set(currentBalance - this.betAmount);
  }

  public start() {
    if (this.audioContext?.state === 'suspended') {
        this.audioContext.resume().catch(() => {});
    }
    Matter.Render.run(this.render);
    Matter.Runner.run(this.runner, this.engine);
  }

  private get pinDistanceX(): number {
    const lastRowPinCount = 3 + this.rowCount - 1;
    return (PlinkoEngine.WIDTH - PlinkoEngine.PADDING_X * 2) / (lastRowPinCount - 1);
  }

  private get pinRadius(): number { return 8; }

  private placePinsAndWalls() {
    const { PADDING_X, PADDING_TOP, PADDING_BOTTOM, PIN_CATEGORY, BALL_CATEGORY } = PlinkoEngine;
    Matter.Composite.remove(this.engine.world, [...this.pins, ...this.walls]);
    this.pins = []; this.walls = []; this.pinsLastRowXCoords = [];

    const rowStep = (PlinkoEngine.HEIGHT - PADDING_TOP - PADDING_BOTTOM) / (this.rowCount - 1);

    for (let row = 0; row < this.rowCount; ++row) {
      const rowY = PADDING_TOP + rowStep * row;
      const rowPaddingX = PADDING_X + ((this.rowCount - 1 - row) * this.pinDistanceX) / 2;
      const pinsInRow = 3 + row;
      const colStep = (PlinkoEngine.WIDTH - rowPaddingX * 2) / (pinsInRow - 1);

      for (let col = 0; col < pinsInRow; ++col) {
        const colX = rowPaddingX + colStep * col;
        const pin = Matter.Bodies.circle(colX, rowY, this.pinRadius, {
          isStatic: true,
          render: { sprite: { texture: pegBg, xScale: 1.8, yScale: 1.8 } },
          collisionFilter: { category: PIN_CATEGORY, mask: BALL_CATEGORY },
        });
        this.pins.push(pin);
        if (row === this.rowCount - 1) this.pinsLastRowXCoords.push(colX);
      }
    }
    
    // Walls
    const firstPinX = this.pins[0].position.x;
    const leftWallAngle = Math.atan2(firstPinX - this.pinsLastRowXCoords[0], PlinkoEngine.HEIGHT - PADDING_TOP - PADDING_BOTTOM);
    const leftWallX = firstPinX - (firstPinX - this.pinsLastRowXCoords[0]) / 2 - this.pinDistanceX * 0.25 - 10;
    const leftWall = Matter.Bodies.rectangle(leftWallX, PlinkoEngine.HEIGHT / 2, 10, PlinkoEngine.HEIGHT, { isStatic: true, angle: leftWallAngle, render: { visible: false } });
    const rightWall = Matter.Bodies.rectangle(PlinkoEngine.WIDTH - leftWallX, PlinkoEngine.HEIGHT / 2, 10, PlinkoEngine.HEIGHT, { isStatic: true, angle: -leftWallAngle, render: { visible: false } });
    
    this.walls.push(leftWall, rightWall);
    Matter.Composite.add(this.engine.world, [...this.pins, ...this.walls]);
  }

  private handleBallEnterBin(ball: Matter.Body) {
    const binIndex = this.pinsLastRowXCoords.findLastIndex((pinX) => pinX <= ball.position.x);
    if (binIndex !== -1 && binIndex < this.pinsLastRowXCoords.length - 1) {
      const bAmount = this.activeBallMap.get(ball.id) ?? 0;
      const multiplier = binPayouts[this.rowCount][this.riskLevel][binIndex];
      const payoutValue = bAmount * multiplier;
      const profit = payoutValue - bAmount;

      this.playSound(this.winBuffer, 0.5);
      
      // Update stores
      winRecords.update(r => [{ 
        id: uuidv4(), betAmount: bAmount, rowCount: this.rowCount, 
        binIndex, payout: { multiplier, value: payoutValue }, profit 
      }, ...r].slice(0, 20));

      totalProfitHistory.update(h => {
          const last = h[h.length - 1] || 0;
          return [...h, last + profit].slice(-50);
      });

      const uId = get(userId), uName = get(username);
      if (uId && uName) updateWalletProfit(uId, uName, profit);
      balance.update(b => b + payoutValue);
    }

    // TỐI ƯU: Xóa bóng khỏi Cache và Map
    Matter.Composite.remove(this.engine.world, ball);
    this.activeBallMap.delete(ball.id);
    this.activeBallBodies = this.activeBallBodies.filter(b => b.id !== ball.id);
  }

  private updateRowCount(rowCount: RowCount) {
    if (rowCount === this.rowCount) return;
    this.removeAllBalls();
    this.rowCount = rowCount;
    this.placePinsAndWalls();
  }

  private removeAllBalls() {
    this.activeBallBodies.forEach(b => Matter.Composite.remove(this.engine.world, b));
    this.activeBallBodies = [];
    this.activeBallMap.clear();
  }

  public stop() {
    Matter.Runner.stop(this.runner);
    Matter.Render.stop(this.render);
  }
}

export default PlinkoEngine;
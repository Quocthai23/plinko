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
import { get } from 'svelte/store';
import { v4 as uuidv4 } from 'uuid';

import pegBg from '$lib/assets/peg-bg.svg';
import ballBg from '$lib/assets/ball-gradient1.png';
import winSoundSrc from '$lib/assets/sounds/win2.mp3';
import GameWorker from '$lib/workers/game.worker?worker';

interface BallPosition {
  id: string;
  x: number;
  y: number;
  angle: number;
}
interface WinPayload {
  ballId: string;
  binIndex: number;
  betAmount: number;
}

class PlinkoEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animationFrameId: number | null = null;
  private worker: Worker;
  private ballImage: HTMLImageElement;
  private pinImage: HTMLImageElement;
  private audioContext: AudioContext | null = null;
  private winBuffer: AudioBuffer | null = null;
  private activeBalls: Map<string, BallPosition> = new Map();

  private _rowCount: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private _riskLevel: any;
  private _betAmount: number;
  private lastDropTime = 0;

  static WIDTH = 720;
  static HEIGHT = 680;
  static PADDING_TOP = 60;
  static PADDING_BOTTOM = 30;
  static PADDING_X = 20;

  static BALL_RADIUS = 15;
  static PIN_RADIUS = 6;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true })!;

    this.ballImage = new Image();
    this.ballImage.src = ballBg;
    this.pinImage = new Image();
    this.pinImage.src = pegBg;

    this.initAudio();

    this._rowCount = get(rowCount);
    this._riskLevel = get(riskLevel);
    this._betAmount = get(betAmount);

    this.worker = new GameWorker();
    this.setupWorkerListeners();
    this.worker.postMessage({
      type: 'INIT',
      payload: { rowCount: this._rowCount, riskLevel: this._riskLevel },
    });
    this.setupStoreSubscribers();
  }

  public start() {
    if (this.audioContext?.state === 'suspended') this.audioContext.resume().catch(() => {});
    if (!this.animationFrameId) this.startRenderLoop();
  }

  public stop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.worker.postMessage({ type: 'STOP' });
    this.worker.terminate();
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }

  public dropBall(throttleMs = 1000) {
    const currentBalance = get(balance);
    const now = Date.now();

    if (throttleMs > 0 && now - this.lastDropTime < throttleMs) return;
    if (this._betAmount <= 0 || currentBalance < this._betAmount) return;

    this.lastDropTime = now;
    balance.update((b) => b - this._betAmount);
    const ballId = uuidv4();
    this.activeBalls.set(ballId, {
      id: ballId,
      x: PlinkoEngine.WIDTH / 2,
      y: -30,
      angle: 0,
    });

    this.worker.postMessage({
      type: 'DROP_BALL',
      payload: { betAmount: this._betAmount, id: ballId },
    });
  }

  private setupWorkerListeners() {
    this.worker.onmessage = (e: MessageEvent) => {
      const { type, payload, balls } = e.data;
      switch (type) {
        case 'RENDER_UPDATE': {
          const newBallsMap = new Map<string, BallPosition>();
          (balls as BallPosition[]).forEach((ball) => {
            newBallsMap.set(ball.id, ball);
          });
          this.activeBalls = newBallsMap;
          break;
        }

        case 'WIN':
          this.handleWin(payload as WinPayload);
          break;
      }
    };
  }

  private setupStoreSubscribers() {
    betAmount.subscribe((v) => (this._betAmount = v));
    rowCount.subscribe((v) => {
      this._rowCount = v;
      this.worker.postMessage({
        type: 'UPDATE_SETTINGS',
        payload: { rowCount: v, riskLevel: this._riskLevel },
      });
    });
    riskLevel.subscribe((v) => {
      this._riskLevel = v;
      this.worker.postMessage({
        type: 'UPDATE_SETTINGS',
        payload: { rowCount: this._rowCount, riskLevel: v },
      });
    });
  }

  private initAudio() {
    if (typeof window !== 'undefined') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioCtx();
      fetch(winSoundSrc)
        .then((r) => r.arrayBuffer())
        .then((b) => this.audioContext?.decodeAudioData(b))
        .then((d) => {
          if (d) this.winBuffer = d;
        })
        .catch(() => {});
    }
  }

  private playWinSound() {
    if (!get(isSoundEnabled) || !this.audioContext || !this.winBuffer) return;
    if (this.audioContext.state === 'suspended') this.audioContext.resume().catch(() => {});
    const source = this.audioContext.createBufferSource();
    source.buffer = this.winBuffer;
    const gainNode = this.audioContext.createGain();
    gainNode.gain.value = 0.4;
    source.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    source.start(0);
  }

  private handleWin(data: WinPayload) {
    const { binIndex, betAmount } = data;
    const multipliers =
      binPayouts[this._rowCount as keyof typeof binPayouts][
        this._riskLevel as keyof (typeof binPayouts)[8]
      ];
    const safeIndex = Math.max(0, Math.min(binIndex, multipliers.length - 1));
    const multiplier = multipliers[safeIndex];
    const payoutValue = betAmount * multiplier;
    const profit = payoutValue - betAmount;

    this.playWinSound();
    balance.update((b) => b + payoutValue);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    winRecords.update((records) =>
      [
        {
          id: uuidv4(),
          betAmount,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          rowCount: this._rowCount as any,
          binIndex: safeIndex,
          payout: { multiplier, value: payoutValue },
          profit,
        },
        ...records,
      ].slice(0, 20),
    );
    totalProfitHistory.update((h) => [...h, (h[h.length - 1] || 0) + profit].slice(-50));

    const uId = get(userId);
    const uName = get(username);
    if (uId && uName) updateWalletProfit(uId, uName, profit);
  }

  private startRenderLoop() {
    const render = () => {
      this.ctx.clearRect(0, 0, PlinkoEngine.WIDTH, PlinkoEngine.HEIGHT);
      this.drawPins();

      this.activeBalls.forEach((ball) => {
        this.ctx.save();
        this.ctx.translate(ball.x, ball.y);

        const size = PlinkoEngine.BALL_RADIUS * 2;
        if (this.ballImage.complete) {
          this.ctx.drawImage(
            this.ballImage,
            -PlinkoEngine.BALL_RADIUS,
            -PlinkoEngine.BALL_RADIUS,
            size,
            size,
          );
        } else {
          this.ctx.beginPath();
          this.ctx.arc(0, 0, PlinkoEngine.BALL_RADIUS, 0, Math.PI * 2);
          this.ctx.fillStyle = '#ff0055';
          this.ctx.fill();
        }
        this.ctx.restore();
      });
      this.animationFrameId = requestAnimationFrame(render);
    };
    render();
  }

  private drawPins() {
    const { WIDTH, HEIGHT, PADDING_TOP, PADDING_BOTTOM, PADDING_X } = PlinkoEngine;
    const rowStep = (HEIGHT - PADDING_TOP - PADDING_BOTTOM) / (this._rowCount - 1);

    for (let row = 0; row < this._rowCount; ++row) {
      const rowY = PADDING_TOP + rowStep * row;
      const lastRowPinCount = 3 + this._rowCount - 1;
      const pinDistanceX = (WIDTH - PADDING_X * 2) / (lastRowPinCount - 1);
      const rowPaddingX = PADDING_X + ((this._rowCount - 1 - row) * pinDistanceX) / 2;
      const pinsInRow = 3 + row;
      const colStep = (WIDTH - rowPaddingX * 2) / (pinsInRow - 1);

      for (let col = 0; col < pinsInRow; ++col) {
        const colX = rowPaddingX + colStep * col;
        const visualSize = 20;
        const offset = visualSize / 2;

        if (this.pinImage.complete) {
          this.ctx.drawImage(this.pinImage, colX - offset, rowY - offset, visualSize, visualSize);
        } else {
          this.ctx.beginPath();
          this.ctx.arc(colX, rowY, PlinkoEngine.PIN_RADIUS, 0, Math.PI * 2);
          this.ctx.fillStyle = 'white';
          this.ctx.fill();
        }
      }
    }
  }
}

export default PlinkoEngine;

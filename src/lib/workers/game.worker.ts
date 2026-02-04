/// <reference lib="webworker" />
import Matter from 'matter-js';

// --- CONFIGURATION ---
const CONFIG = {
  WIDTH: 720,
  HEIGHT: 680,
  PADDING: { X: 20, TOP: 60, BOTTOM: 30 },
  PHYSICS: {
    GRAVITY: 1.2,
    TIMESTEP: 1000 / 60,
    ITERATIONS: { POS: 10, VEL: 8 },
  },
  SIZES: {
    BALL_RADIUS: 15,
    PIN_RADIUS: 6,
    WALL_THICKNESS: 20,
    SEPARATOR_WIDTH: 4,
  },
};

const CATEGORIES = {
  WALL: 0x0001,
  BALL: 0x0002,
  PIN: 0x0004,
  SENSOR: 0x0008,
  SEPARATOR: 0x0010,
};

// --- VARIABLES ---
declare const self: DedicatedWorkerGlobalScope;
const processedBalls = new Set<string>();

interface GameInitPayload {
  rowCount: number;
  riskLevel: string;
}
interface DropBallPayload {
  betAmount: number;
  id: string;
}
type WorkerMessage =
  | { type: 'INIT'; payload: GameInitPayload }
  | { type: 'UPDATE_SETTINGS'; payload: GameInitPayload }
  | { type: 'DROP_BALL'; payload: DropBallPayload }
  | { type: 'STOP'; payload: null };

let runner: ReturnType<typeof setInterval> | null = null;
let rowCount = 16;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
let riskLevel = 'MEDIUM';
const activeBalls: Map<number, number> = new Map();

// --- ENGINE SETUP ---
const engine = Matter.Engine.create({
  timing: { timeScale: 1.0 },
  positionIterations: CONFIG.PHYSICS.ITERATIONS.POS,
  velocityIterations: CONFIG.PHYSICS.ITERATIONS.VEL,
});
engine.gravity.y = CONFIG.PHYSICS.GRAVITY;

// --- EVENT LISTENERS ---
Matter.Events.on(engine, 'collisionStart', (event) => {
  const pairs = event.pairs;
  for (let i = 0; i < pairs.length; i++) {
    const { bodyA, bodyB } = pairs[i];
    let ballBody = null;
    let sensorBody = null;

    if (bodyA.label.startsWith('BALL_') && bodyB.label.startsWith('SENSOR_')) {
      ballBody = bodyA;
      sensorBody = bodyB;
    } else if (bodyB.label.startsWith('BALL_') && bodyA.label.startsWith('SENSOR_')) {
      ballBody = bodyB;
      sensorBody = bodyA;
    }

    if (ballBody && sensorBody) {
      const ballId = ballBody.label.replace('BALL_', '');
      if (!processedBalls.has(ballId)) {
        processedBalls.add(ballId);
        const binIndex = parseInt(sensorBody.label.replace('SENSOR_', ''));
        handleWin(ballBody, binIndex);
      }
    }
  }
});

self.onmessage = (e: MessageEvent<WorkerMessage>) => {
  const { type, payload } = e.data;
  switch (type) {
    case 'INIT':
      initGame(payload.rowCount, payload.riskLevel);
      break;

    case 'UPDATE_SETTINGS': {
      const p = payload as GameInitPayload;
      if (p.rowCount !== rowCount) {
        initGame(p.rowCount, p.riskLevel);
      } else {
        riskLevel = p.riskLevel;
      }
      break;
    }

    case 'DROP_BALL': {
      const d = payload as DropBallPayload;
      spawnBall(d.betAmount, d.id);
      break;
    }

    case 'STOP':
      stopGame();
      break;
  }
};

function initGame(rows: number, risk: string) {
  rowCount = rows;
  riskLevel = risk;

  stopGame();
  Matter.World.clear(engine.world, false);
  Matter.Engine.clear(engine);
  activeBalls.clear();
  processedBalls.clear();

  createBoard();
  startGameLoop();
}

function createBoard() {
  const bodies: Matter.Body[] = [];
  const pinsLastRowXCoords: number[] = [];

  const lastRowPinCount = 3 + rowCount - 1;
  const pinDistanceX = (CONFIG.WIDTH - CONFIG.PADDING.X * 2) / (lastRowPinCount - 1);
  const rowStep = (CONFIG.HEIGHT - CONFIG.PADDING.TOP - CONFIG.PADDING.BOTTOM) / (rowCount - 1);

  // 1. Create Pins
  for (let row = 0; row < rowCount; ++row) {
    const rowY = CONFIG.PADDING.TOP + rowStep * row;
    const rowPaddingX = CONFIG.PADDING.X + ((rowCount - 1 - row) * pinDistanceX) / 2;
    const pinsInRow = 3 + row;
    const colStep = (CONFIG.WIDTH - rowPaddingX * 2) / (pinsInRow - 1);

    for (let col = 0; col < pinsInRow; ++col) {
      const colX = rowPaddingX + colStep * col;
      const pin = Matter.Bodies.circle(colX, rowY, CONFIG.SIZES.PIN_RADIUS, {
        isStatic: true,
        restitution: 0.5,
        friction: 0,
        label: 'PIN',
        collisionFilter: { category: CATEGORIES.PIN, mask: CATEGORIES.BALL },
      });
      bodies.push(pin);
      if (row === rowCount - 1) pinsLastRowXCoords.push(colX);
    }
  }

  // 2. Create Walls, Sensors AND SEPARATORS
  if (pinsLastRowXCoords.length > 0) {
    const firstPinX = bodies[0].position.x;
    const lastRowFirstPinX = pinsLastRowXCoords[0];
    const dx = firstPinX - lastRowFirstPinX;
    const wallHeight = CONFIG.HEIGHT;
    const leftWallAngle = Math.atan2(dx, wallHeight - CONFIG.PADDING.TOP - CONFIG.PADDING.BOTTOM);

    const wallOptions = {
      isStatic: true,
      friction: 0,
      restitution: 0.5,
      label: 'WALL',
      collisionFilter: { category: CATEGORIES.WALL, mask: CATEGORIES.BALL },
    };
    const wallCenterX = firstPinX - dx / 2 - pinDistanceX / 2 - 20;

    const leftWall = Matter.Bodies.rectangle(
      wallCenterX,
      CONFIG.HEIGHT / 2,
      CONFIG.SIZES.WALL_THICKNESS,
      CONFIG.HEIGHT + 400,
      { ...wallOptions, angle: leftWallAngle },
    );
    const rightWall = Matter.Bodies.rectangle(
      CONFIG.WIDTH - wallCenterX,
      CONFIG.HEIGHT / 2,
      CONFIG.SIZES.WALL_THICKNESS,
      CONFIG.HEIGHT + 400,
      { ...wallOptions, angle: -leftWallAngle },
    );

    bodies.push(leftWall, rightWall);
    const lastRowY = CONFIG.PADDING.TOP + rowStep * (rowCount - 1);
    for (let i = 0; i < pinsLastRowXCoords.length - 1; i++) {
      const midX = (pinsLastRowXCoords[i] + pinsLastRowXCoords[i + 1]) / 2;
      const sensorY = CONFIG.HEIGHT + 20;
      const sensorWidth = pinDistanceX * 0.8;

      const sensor = Matter.Bodies.rectangle(midX, sensorY, sensorWidth, 20, {
        isStatic: true,
        isSensor: true,
        label: `SENSOR_${i}`,
        collisionFilter: { category: CATEGORIES.SENSOR, mask: CATEGORIES.BALL },
      });
      bodies.push(sensor);
    }
    for (let i = 0; i < pinsLastRowXCoords.length; i++) {
      const pinX = pinsLastRowXCoords[i];
      const separatorHeight = 200;
      const separatorY = lastRowY + separatorHeight / 2;

      const separator = Matter.Bodies.rectangle(
        pinX,
        separatorY,
        CONFIG.SIZES.SEPARATOR_WIDTH,
        separatorHeight,
        {
          isStatic: true,
          friction: 0,
          restitution: 0,
          label: 'SEPARATOR',
          collisionFilter: { category: CATEGORIES.SEPARATOR, mask: CATEGORIES.BALL },
          render: { visible: false },
        },
      );
      bodies.push(separator);
    }
  }
  Matter.Composite.add(engine.world, bodies);
}

function spawnBall(betAmount: number, uuid: string) {
  const randomOffset = (Math.random() - 0.5) * 5;
  const startX = CONFIG.WIDTH / 2 + randomOffset;

  const ball = Matter.Bodies.circle(startX, -30, CONFIG.SIZES.BALL_RADIUS, {
    restitution: 0.5,
    friction: 0.3,
    frictionAir: 0.06,
    density: 0.1,
    label: `BALL_${uuid}`,
    collisionFilter: {
      category: CATEGORIES.BALL,
      mask: CATEGORIES.PIN | CATEGORIES.WALL | CATEGORIES.SENSOR | CATEGORIES.SEPARATOR,
    },
  });

  Matter.Body.setVelocity(ball, { x: Math.random() - 0.5, y: 0 });
  activeBalls.set(ball.id, betAmount);
  Matter.Composite.add(engine.world, ball);
}

function handleWin(ball: Matter.Body, binIndex: number) {
  const betAmount = activeBalls.get(ball.id) || 0;
  const ballUUID = ball.label.replace('BALL_', '');

  self.postMessage({
    type: 'WIN',
    payload: { ballId: ballUUID, binIndex, betAmount },
  });
  setTimeout(() => {
    Matter.Composite.remove(engine.world, ball);
    activeBalls.delete(ball.id);
    processedBalls.delete(ballUUID);
  }, 300);
}

function startGameLoop() {
  if (runner) clearInterval(runner);
  runner = setInterval(() => {
    Matter.Engine.update(engine, CONFIG.PHYSICS.TIMESTEP);
    const ballsData = engine.world.bodies
      .filter((b) => b.label && b.label.startsWith('BALL_'))
      .map((b) => ({
        id: b.label.replace('BALL_', ''),
        x: b.position.x,
        y: b.position.y,
        angle: b.angle,
      }));

    if (ballsData.length > 0) self.postMessage({ type: 'RENDER_UPDATE', balls: ballsData });
  }, CONFIG.PHYSICS.TIMESTEP);
}

function stopGame() {
  if (runner) {
    clearInterval(runner);
    runner = null;
  }
}

"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";

const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const EMPTY_CELL = 0;
const BASE_DROP_MS = 700;

const PIECES = {
  I: {
    color: "#45d5ff",
    rotations: [
      [[1, 1, 1, 1]],
      [[1], [1], [1], [1]],
    ],
  },
  O: {
    color: "#ffd84d",
    rotations: [[[1, 1], [1, 1]]],
  },
  T: {
    color: "#c176ff",
    rotations: [
      [[0, 1, 0], [1, 1, 1]],
      [[1, 0], [1, 1], [1, 0]],
      [[1, 1, 1], [0, 1, 0]],
      [[0, 1], [1, 1], [0, 1]],
    ],
  },
  S: {
    color: "#63e88d",
    rotations: [
      [[0, 1, 1], [1, 1, 0]],
      [[1, 0], [1, 1], [0, 1]],
    ],
  },
  Z: {
    color: "#ff6b7d",
    rotations: [
      [[1, 1, 0], [0, 1, 1]],
      [[0, 1], [1, 1], [1, 0]],
    ],
  },
  J: {
    color: "#5d8bff",
    rotations: [
      [[1, 0, 0], [1, 1, 1]],
      [[1, 1], [1, 0], [1, 0]],
      [[1, 1, 1], [0, 0, 1]],
      [[0, 1], [0, 1], [1, 1]],
    ],
  },
  L: {
    color: "#ffad5a",
    rotations: [
      [[0, 0, 1], [1, 1, 1]],
      [[1, 0], [1, 0], [1, 1]],
      [[1, 1, 1], [1, 0, 0]],
      [[1, 1], [0, 1], [0, 1]],
    ],
  },
} as const;

type PieceKey = keyof typeof PIECES;
type Board = number[][];
type ActivePiece = {
  type: PieceKey;
  rotation: number;
  x: number;
  y: number;
};

const PIECE_KEYS = Object.keys(PIECES) as PieceKey[];
const COLORS = PIECE_KEYS.map((key) => PIECES[key].color);
const INITIAL_NEXT_PIECE: PieceKey = "I";

function createBoard(): Board {
  return Array.from({ length: BOARD_HEIGHT }, () =>
    Array.from({ length: BOARD_WIDTH }, () => EMPTY_CELL),
  );
}

function getRandomPieceType(): PieceKey {
  return PIECE_KEYS[Math.floor(Math.random() * PIECE_KEYS.length)];
}

function getShape(piece: ActivePiece) {
  return PIECES[piece.type].rotations[piece.rotation];
}

function spawnPiece(type: PieceKey): ActivePiece {
  const rotation = 0;
  const shape = PIECES[type].rotations[rotation];
  return {
    type,
    rotation,
    x: Math.floor((BOARD_WIDTH - shape[0].length) / 2),
    y: 0,
  };
}

function isValidPosition(board: Board, piece: ActivePiece) {
  const shape = getShape(piece);

  for (let row = 0; row < shape.length; row += 1) {
    for (let col = 0; col < shape[row].length; col += 1) {
      if (!shape[row][col]) {
        continue;
      }

      const nextX = piece.x + col;
      const nextY = piece.y + row;

      if (nextX < 0 || nextX >= BOARD_WIDTH || nextY >= BOARD_HEIGHT) {
        return false;
      }

      if (nextY >= 0 && board[nextY][nextX] !== EMPTY_CELL) {
        return false;
      }
    }
  }

  return true;
}

function mergePiece(board: Board, piece: ActivePiece) {
  const nextBoard = board.map((row) => [...row]);
  const shape = getShape(piece);
  const colorIndex = PIECE_KEYS.indexOf(piece.type) + 1;

  for (let row = 0; row < shape.length; row += 1) {
    for (let col = 0; col < shape[row].length; col += 1) {
      if (!shape[row][col]) {
        continue;
      }

      const y = piece.y + row;
      const x = piece.x + col;

      if (y >= 0) {
        nextBoard[y][x] = colorIndex;
      }
    }
  }

  return nextBoard;
}

function clearLines(board: Board) {
  const remainingRows = board.filter((row) => row.some((cell) => cell === EMPTY_CELL));
  const cleared = BOARD_HEIGHT - remainingRows.length;

  if (!cleared) {
    return { board, cleared: 0 };
  }

  const newRows = Array.from({ length: cleared }, () =>
    Array.from({ length: BOARD_WIDTH }, () => EMPTY_CELL),
  );

  return { board: [...newRows, ...remainingRows], cleared };
}

function getGhostY(board: Board, piece: ActivePiece) {
  let y = piece.y;

  while (isValidPosition(board, { ...piece, y: y + 1 })) {
    y += 1;
  }

  return y;
}

function rotatePiece(board: Board, piece: ActivePiece) {
  const rotationCount = PIECES[piece.type].rotations.length;
  const rotated = { ...piece, rotation: (piece.rotation + 1) % rotationCount };
  const kicks = [0, -1, 1, -2, 2];

  for (const offset of kicks) {
    const candidate = { ...rotated, x: rotated.x + offset };
    if (isValidPosition(board, candidate)) {
      return candidate;
    }
  }

  return piece;
}

function getDropDelay(level: number) {
  return Math.max(120, BASE_DROP_MS - (level - 1) * 65);
}

function getLineScore(lines: number, level: number) {
  const scores = [0, 100, 300, 500, 800];
  return scores[lines] * level;
}

function buildDisplayBoard(board: Board, piece: ActivePiece | null) {
  const display = board.map((row) => [...row]);

  if (!piece) {
    return display;
  }

  const ghostY = getGhostY(board, piece);
  const shape = getShape(piece);
  const activeColorIndex = PIECE_KEYS.indexOf(piece.type) + 1;

  for (let row = 0; row < shape.length; row += 1) {
    for (let col = 0; col < shape[row].length; col += 1) {
      if (!shape[row][col]) {
        continue;
      }

      const ghostRow = ghostY + row;
      const ghostCol = piece.x + col;
      if (ghostRow >= 0 && display[ghostRow][ghostCol] === EMPTY_CELL) {
        display[ghostRow][ghostCol] = -activeColorIndex;
      }
    }
  }

  for (let row = 0; row < shape.length; row += 1) {
    for (let col = 0; col < shape[row].length; col += 1) {
      if (!shape[row][col]) {
        continue;
      }

      const activeRow = piece.y + row;
      const activeCol = piece.x + col;
      if (activeRow >= 0) {
        display[activeRow][activeCol] = activeColorIndex;
      }
    }
  }

  return display;
}

function renderMiniGrid(type: PieceKey) {
  const shape = PIECES[type].rotations[0];

  return (
    <div className="grid grid-cols-4 gap-1 rounded-2xl bg-white/5 p-3">
      {Array.from({ length: 16 }, (_, index) => {
        const row = Math.floor(index / 4);
        const col = index % 4;
        const filled = Boolean(shape[row]?.[col]);

        return (
          <div
            key={index}
            className="h-4 w-4 rounded-[4px] border border-white/10"
            style={{
              background: filled ? PIECES[type].color : "rgba(255,255,255,0.06)",
              boxShadow: filled ? `0 0 18px ${PIECES[type].color}55` : "none",
            }}
          />
        );
      })}
    </div>
  );
}

export default function Home() {
  const [board, setBoard] = useState<Board>(() => createBoard());
  const [activePiece, setActivePiece] = useState<ActivePiece | null>(null);
  const [nextPiece, setNextPiece] = useState<PieceKey>(INITIAL_NEXT_PIECE);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [isRunning, setIsRunning] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const activePieceRef = useRef<ActivePiece | null>(null);
  const boardRef = useRef<Board>(board);

  useEffect(() => {
    activePieceRef.current = activePiece;
  }, [activePiece]);

  useEffect(() => {
    boardRef.current = board;
  }, [board]);

  const startGame = () => {
    const firstType = getRandomPieceType();
    const upcomingType = getRandomPieceType();
    const firstPiece = spawnPiece(firstType);
    const freshBoard = createBoard();

    setBoard(freshBoard);
    boardRef.current = freshBoard;
    setScore(0);
    setLines(0);
    setLevel(1);
    setIsGameOver(false);
    setHasStarted(true);
    setIsRunning(true);
    setNextPiece(upcomingType);
    setActivePiece(firstPiece);
    activePieceRef.current = firstPiece;
  };

  const lockPiece = (piece: ActivePiece) => {
    const mergedBoard = mergePiece(boardRef.current, piece);
    const { board: clearedBoard, cleared } = clearLines(mergedBoard);
    const nextScore = score + getLineScore(cleared, level);
    const nextLines = lines + cleared;
    const nextLevel = Math.floor(nextLines / 10) + 1;
    const spawnedPiece = spawnPiece(nextPiece);
    const upcomingType = getRandomPieceType();

    setBoard(clearedBoard);
    boardRef.current = clearedBoard;
    setScore(nextScore);
    setLines(nextLines);
    setLevel(nextLevel);
    setNextPiece(upcomingType);

    if (!isValidPosition(clearedBoard, spawnedPiece)) {
      setActivePiece(null);
      activePieceRef.current = null;
      setIsRunning(false);
      setIsGameOver(true);
      return;
    }

    setActivePiece(spawnedPiece);
    activePieceRef.current = spawnedPiece;
  };

  const movePiece = useEffectEvent((deltaX: number, deltaY: number) => {
    const currentPiece = activePieceRef.current;
    if (!currentPiece || isGameOver || !isRunning) {
      return;
    }

    const movedPiece = {
      ...currentPiece,
      x: currentPiece.x + deltaX,
      y: currentPiece.y + deltaY,
    };

    if (isValidPosition(boardRef.current, movedPiece)) {
      setActivePiece(movedPiece);
      activePieceRef.current = movedPiece;
      return;
    }

    if (deltaY > 0) {
      lockPiece(currentPiece);
    }
  });

  const hardDrop = useEffectEvent(() => {
    const currentPiece = activePieceRef.current;
    if (!currentPiece || isGameOver || !isRunning) {
      return;
    }

    const droppedPiece = {
      ...currentPiece,
      y: getGhostY(boardRef.current, currentPiece),
    };

    setActivePiece(droppedPiece);
    activePieceRef.current = droppedPiece;
    lockPiece(droppedPiece);
  });

  const rotate = useEffectEvent(() => {
    const currentPiece = activePieceRef.current;
    if (!currentPiece || isGameOver || !isRunning) {
      return;
    }

    const rotatedPiece = rotatePiece(boardRef.current, currentPiece);
    setActivePiece(rotatedPiece);
    activePieceRef.current = rotatedPiece;
  });

  useEffect(() => {
    if (!isRunning || isGameOver || !activePiece) {
      return;
    }

    const timer = window.setInterval(() => {
      movePiece(0, 1);
    }, getDropDelay(level));

    return () => window.clearInterval(timer);
  }, [activePiece, isGameOver, isRunning, level]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Enter" && (!hasStarted || isGameOver)) {
        startGame();
        return;
      }

      if (event.code === "KeyP" && hasStarted && !isGameOver) {
        setIsRunning((current) => !current);
        return;
      }

      if (!isRunning || isGameOver) {
        return;
      }

      if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "Space"].includes(event.code)) {
        event.preventDefault();
      }

      if (event.code === "ArrowLeft") {
        movePiece(-1, 0);
      } else if (event.code === "ArrowRight") {
        movePiece(1, 0);
      } else if (event.code === "ArrowDown") {
        movePiece(0, 1);
      } else if (event.code === "ArrowUp") {
        rotate();
      } else if (event.code === "Space") {
        hardDrop();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasStarted, isGameOver, isRunning]);

  const displayBoard = useMemo(
    () => buildDisplayBoard(board, activePiece),
    [activePiece, board],
  );

  return (
    <main className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top,_#253355_0%,_#111827_45%,_#050816_100%)] px-4 py-8 text-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 lg:flex-row lg:items-start">
        <section className="max-w-xl space-y-5">
          <p className="inline-flex rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-1 text-sm tracking-[0.3em] text-cyan-100 uppercase">
            Browser Arcade
          </p>
          <h1 className="text-5xl font-black tracking-tight sm:text-6xl">
            Tetris
            <span className="block text-cyan-300">Solo Mode</span>
          </h1>
          <p className="max-w-lg text-base leading-7 text-slate-300 sm:text-lg">
            `Enter` дарж эхлүүлээд, суман товчоор удирдаарай. `Space` hard drop, `P`
            pause.
          </p>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-3xl border border-white/10 bg-white/6 p-4 backdrop-blur">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Score</p>
              <p className="mt-2 text-3xl font-bold">{score}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/6 p-4 backdrop-blur">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Lines</p>
              <p className="mt-2 text-3xl font-bold">{lines}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/6 p-4 backdrop-blur">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Level</p>
              <p className="mt-2 text-3xl font-bold">{level}</p>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-slate-950/50 p-5 backdrop-blur">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Next Piece</p>
                <p className="mt-2 text-lg font-semibold text-slate-100">{nextPiece}</p>
              </div>
              {renderMiniGrid(nextPiece)}
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-slate-950/45 p-5 text-sm text-slate-300 backdrop-blur">
            <p className="font-semibold text-white">Controls</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <p>Left / Right: move</p>
              <p>Up: rotate</p>
              <p>Down: soft drop</p>
              <p>Space: hard drop</p>
              <p>Enter: new game</p>
              <p>P: pause</p>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="rounded-[2rem] border border-white/10 bg-black/35 p-4 shadow-[0_24px_120px_rgba(0,0,0,0.45)] backdrop-blur-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Game Board</p>
                <p className="text-lg font-semibold text-slate-100">
                  {isGameOver ? "Game Over" : isRunning ? "In Progress" : hasStarted ? "Paused" : "Standby"}
                </p>
              </div>
              <button
                type="button"
                onClick={startGame}
                className="rounded-full bg-cyan-300 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-cyan-200"
              >
                {hasStarted ? "Restart" : "Start"}
              </button>
            </div>

            <div className="grid grid-cols-10 gap-1 rounded-[1.5rem] bg-slate-900/90 p-3">
              {displayBoard.flatMap((row, rowIndex) =>
                row.map((cell, cellIndex) => {
                  const tone = Math.abs(cell);
                  const filled = tone > 0;
                  const isGhost = cell < 0;

                  return (
                    <div
                      key={`${rowIndex}-${cellIndex}`}
                      className="aspect-square rounded-[6px] border border-white/6"
                      style={{
                        background: filled
                          ? isGhost
                            ? `${COLORS[tone - 1]}22`
                            : COLORS[tone - 1]
                          : "rgba(255,255,255,0.05)",
                        boxShadow:
                          filled && !isGhost
                            ? `inset 0 0 0 1px rgba(255,255,255,0.18), 0 0 16px ${COLORS[tone - 1]}55`
                            : "none",
                      }}
                    />
                  );
                }),
              )}
            </div>

            <div className="mt-4 rounded-[1.5rem] border border-white/10 bg-white/5 p-4 text-center text-sm text-slate-300">
              {!hasStarted && "Enter эсвэл Start дарж тоглоомоо эхлүүлээрэй."}
              {hasStarted && !isRunning && !isGameOver && "Pause дээр байна. P дарж үргэлжлүүлнэ."}
              {isGameOver && "Тоглоом дууслаа. Restart эсвэл Enter дарж дахин эхлүүлээрэй."}
              {isRunning && !isGameOver && "Мөр бүтэн болгоод оноогоо өсгөөрэй."}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

'use strict';

const MiniChess = (() => {
  const size = 4;
  const [pawn, knight, rook, queen, king] = [1, 2, 3, 4, 5];
  const straight = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const diagonal = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const adjacent = [...straight, ...diagonal];
  const jumps = [[1, 2], [1, -2], [-1, 2], [-1, -2], [2, 1], [2, -1], [-2, 1], [-2, -1]];
  const values = [0, 100, 300, 500, 900, 0];
  const depth = 8;
  const mate = 100000;
  const square = (file, row) => file >= 0 && file < size && row >= 0 && row < size ? row * size + file : -1;
  const coordinate = index => 'abcd'[index % size] + (size - Math.floor(index / size));
  const key = position => [position.turn, ...position.board].join(',');
  const sameMove = (a, b) => a && b && a.from === b.from && a.to === b.to;

  function initial() {
    return {
      board: [-rook, -knight, -king, 0, -pawn, 0, 0, 0, 0, 0, 0, pawn, 0, king, knight, rook],
      turn: 1,
      quiet: 0
    };
  }

  function destinations(board, from, attacks = false) {
    const piece = board[from];
    const side = Math.sign(piece);
    const kind = Math.abs(piece);
    const file = from % size;
    const row = Math.floor(from / size);

    if (kind === pawn) {
      const captures = [-1, 1].map(offset => square(file + offset, row - side))
        .filter(to => to >= 0 && (attacks || board[to] * side < 0));
      if (attacks) return captures;
      const forward = square(file, row - side);
      return forward >= 0 && board[forward] === 0 ? [forward, ...captures] : captures;
    }

    const vectors = kind === knight ? jumps : kind === rook ? straight : adjacent;
    const limit = kind === queen || kind === rook ? size - 1 : 1;
    const targets = [];
    for (const [dx, dy] of vectors) {
      for (let distance = 1; distance <= limit; distance++) {
        const to = square(file + dx * distance, row + dy * distance);
        if (to < 0 || board[to] * side > 0) break;
        targets.push(to);
        if (board[to]) break;
      }
    }
    return targets;
  }

  function inCheck(board, side) {
    const target = board.indexOf(side * king);
    return board.some((piece, from) => piece * side < 0 && destinations(board, from, true).includes(target));
  }

  function play(position, move) {
    const board = position.board.slice();
    const piece = board[move.from];
    const promotion = Math.abs(piece) === pawn && Math.floor(move.to / size) === (position.turn === 1 ? 0 : size - 1);
    const quiet = board[move.to] || Math.abs(piece) === pawn ? 0 : position.quiet + 1;
    board[move.from] = 0;
    board[move.to] = promotion ? position.turn * queen : piece;
    return { board, turn: -position.turn, quiet };
  }

  function legalMoves(position) {
    const { board, turn } = position;
    const legal = [];
    for (let from = 0; from < board.length; from++) {
      if (board[from] * turn <= 0) continue;
      for (const to of destinations(board, from)) {
        if (Math.abs(board[to]) === king) continue;
        const move = { from, to };
        if (!inCheck(play(position, move).board, turn)) legal.push(move);
      }
    }
    return legal;
  }

  function outcome(position, counts, legal = legalMoves(position)) {
    if (!legal.length) {
      return inCheck(position.board, position.turn)
        ? { type: 'mate', winner: -position.turn }
        : { type: 'stalemate', winner: 0 };
    }
    if (position.board.every(piece => !piece || Math.abs(piece) === king)) return { type: 'kings', winner: 0 };
    if (position.quiet >= 100) return { type: 'quiet', winner: 0 };
    if (counts.get(key(position)) >= 3) return { type: 'repetition', winner: 0 };
    return null;
  }

  function evaluate(position) {
    return position.board.reduce((score, piece, index) => {
      if (!piece) return score;
      const kind = Math.abs(piece);
      const side = Math.sign(piece);
      const row = Math.floor(index / size);
      const file = index % size;
      const advance = side === 1 ? size - 1 - row : row;
      const centrality = Math.min(row, size - 1 - row) + Math.min(file, size - 1 - file);
      const placement = kind === pawn ? advance * 18 : kind === knight ? centrality * 14 : 0;
      return score + side * (values[kind] + placement);
    }, 0);
  }

  function capturePriority(position, move) {
    const { board, turn } = position;
    const promotionRow = turn === 1 ? 0 : size - 1;
    const promotion = Math.abs(board[move.from]) === pawn && Math.floor(move.to / size) === promotionRow;
    return values[Math.abs(board[move.to])] + (promotion ? values[queen] : 0);
  }

  function rank(position, counts) {
    function after(current, move, remaining, alpha, beta) {
      const child = play(current, move);
      const id = key(child);
      const previous = counts.get(id) || 0;
      counts.set(id, previous + 1);
      const score = minimax(child, remaining, alpha, beta);
      if (previous) counts.set(id, previous);
      else counts.delete(id);
      return score;
    }

    function minimax(current, remaining, alpha, beta) {
      const moves = legalMoves(current);
      const end = outcome(current, counts, moves);
      if (end) return end.winner * (mate - (depth - remaining));
      if (remaining === 0) return evaluate(current);

      moves.sort((a, b) => capturePriority(current, b) - capturePriority(current, a));
      let best = current.turn === 1 ? -Infinity : Infinity;
      for (const move of moves) {
        const score = after(current, move, remaining - 1, alpha, beta);
        if (current.turn === 1) {
          best = Math.max(best, score);
          alpha = Math.max(alpha, best);
        } else {
          best = Math.min(best, score);
          beta = Math.min(beta, best);
        }
        if (alpha >= beta) break;
      }
      return best;
    }

    const moves = legalMoves(position);
    if (outcome(position, counts, moves)) return [];
    return moves.map(move => ({ ...move, score: after(position, move, depth - 1, -Infinity, Infinity) }))
      .sort((a, b) => position.turn * (b.score - a.score) || a.from - b.from || a.to - b.to)
      .slice(0, 3);
  }

  return { initial, coordinate, key, sameMove, play, legalMoves, inCheck, outcome, rank, depth, mate };
})();

if (typeof module !== 'undefined') module.exports = MiniChess;

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = ({ data }) => self.postMessage(MiniChess.rank(data.position, new Map(data.counts)));
}

'use strict';

const TicTacToe = (() => {
  const wins = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  const priority = [4, 0, 2, 6, 8, 1, 3, 5, 7];
  const empty = () => Array(9).fill('');
  const other = player => player === 'X' ? 'O' : 'X';
  const position = index => 'ABC'[index % 3] + (Math.floor(index / 3) + 1);

  function result(board) {
    const line = wins.find(row => board[row[0]] && row.every(index => board[index] === board[row[0]]));
    if (line) return { winner: board[line[0]], line };
    if (board.every(Boolean)) return { winner: null, line: [] };
    return null;
  }

  function moves(board) {
    return result(board) ? [] : board.flatMap((cell, index) => cell ? [] : [index]);
  }

  function play(board, index, player) {
    return board.map((cell, i) => i === index ? player : cell);
  }

  function score(outcome) {
    return outcome.winner === 'X' ? 1 : outcome.winner === 'O' ? -1 : 0;
  }

  const cache = new Map();

  function minimax(board, turn) {
    const outcome = result(board);
    if (outcome) return score(outcome);

    const key = turn + board.map(cell => cell || '-').join('');
    if (cache.has(key)) return cache.get(key);
    const values = moves(board).map(index => minimax(play(board, index, turn), other(turn)));
    const value = turn === 'X' ? Math.max(...values) : Math.min(...values);
    cache.set(key, value);
    return value;
  }

  function bestMove(board, turn) {
    const legal = moves(board);
    const target = minimax(board, turn);
    return priority.find(index =>
      legal.includes(index) && minimax(play(board, index, turn), other(turn)) === target
    );
  }

  return { empty, other, position, result, moves, play, score, minimax, bestMove };
})();

if (typeof module !== 'undefined') module.exports = TicTacToe;

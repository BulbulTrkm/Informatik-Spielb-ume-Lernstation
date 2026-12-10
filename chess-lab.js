'use strict';

function createChessLab({ icon, button, panelHeader, render, complete, isComplete }) {
  const chess = MiniChess;
  const storageKey = 'multiverse-minischach-v1';
  const names = ['', 'Bauer', 'Springer', 'Turm', 'Dame', 'König'];
  const letters = ['', '', 'S', 'T', 'D', 'K'];
  const symbols = ['', '♟', '♞', '♜', '♛', '♚'];
  const source = 'https://www.fide.com/salesforce-fide-world-championship-match-2026-game-12-sindarov-scores-crucial-birthday-victory/';
  let nodes = restore();
  let selected = null;
  let preview = null;
  let worker = null;
  let version = 0;

  function start() {
    return [{ position: chess.initial(), ranked: null, played: null }];
  }

  function restore() {
    const restored = start();
    try {
      const records = JSON.parse(localStorage.getItem(storageKey));
      if (!Array.isArray(records)) return restored;
      for (const record of records) {
        const node = restored.at(-1);
        const legal = chess.legalMoves(node.position);
        if (!Array.isArray(record.ranked)) break;
        const ranked = record.ranked.filter(move =>
          Number.isInteger(move?.score) && legal.some(item => chess.sameMove(item, move))
        );
        if (ranked.length !== Math.min(3, legal.length)) break;
        node.ranked = ranked;
        if (!record.played) break;
        const played = legal.find(item => chess.sameMove(item, record.played));
        if (!played) break;
        node.played = played;
        restored.push({ position: chess.play(node.position, played), ranked: null, played: null });
      }
    } catch {
      return start();
    }
    return restored;
  }

  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(nodes.map(({ ranked, played }) => ({ ranked, played }))));
    } catch {
      // The board and move tree are still usable without persistent storage.
    }
  }

  function history() {
    const counts = new Map();
    for (const { position } of nodes) {
      const id = chess.key(position);
      counts.set(id, (counts.get(id) || 0) + 1);
    }
    return counts;
  }

  function append(move) {
    const node = nodes.at(-1);
    node.played = move;
    nodes.push({ position: chess.play(node.position, move), ranked: null, played: null });
    selected = null;
    persist();
    if (nodes.length >= 5 || chess.outcome(nodes.at(-1).position, history())) complete();
  }

  function search(node) {
    if (node.ranked || node.pending) return;
    node.pending = true;
    const searchVersion = version;
    const counts = history();
    const receive = ranked => {
      if (searchVersion !== version || nodes.at(-1) !== node) return;
      node.ranked = ranked;
      if (node.position.turn === -1 && ranked.length) append(ranked[0]);
      else persist();
      render();
    };
    const localSearch = () => setTimeout(() => {
      if (searchVersion === version) receive(chess.rank(node.position, counts));
    }, 20);
    if (location.protocol === 'file:' || typeof Worker === 'undefined') {
      localSearch();
      return;
    }
    try {
      const request = new Worker('mini-chess.js');
      worker = request;
      const close = () => {
        request.terminate();
        if (worker === request) worker = null;
      };
      request.onmessage = event => {
        close();
        receive(event.data);
      };
      request.onerror = event => {
        event.preventDefault();
        close();
        localSearch();
      };
      request.postMessage({ position: node.position, counts: [...counts] });
    } catch {
      worker?.terminate();
      worker = null;
      localSearch();
    }
  }

  function side(turn) {
    return turn === 1 ? 'Weiß' : 'Schwarz';
  }

  function notation(position, move) {
    const kind = Math.abs(position.board[move.from]);
    const promotion = kind === 1 && Math.abs(chess.play(position, move).board[move.to]) === 4;
    return `${letters[kind]}${chess.coordinate(move.from)}${position.board[move.to] ? '×' : '–'}${chess.coordinate(move.to)}${promotion ? '=D' : ''}`;
  }

  function status(position, end) {
    if (end?.type === 'mate') return `Schachmatt. ${side(end.winner)} gewinnt.`;
    if (end?.type === 'stalemate') return 'Remis durch Patt.';
    if (end?.type === 'kings') return 'Remis. Nur die Könige sind übrig.';
    if (end?.type === 'repetition') return 'Remis durch dreifache Wiederholung.';
    if (end?.type === 'quiet') return 'Remis nach 50 Zügen pro Seite ohne Bauernzug oder Schlagzug.';
    return chess.inCheck(position.board, position.turn)
      ? `${side(position.turn)} steht im Schach.`
      : `${side(position.turn)} ist am Zug.`;
  }

  function scoreLabel(score) {
    if (Math.abs(score) >= chess.mate - chess.depth) {
      return `Matt · ${side(Math.sign(score))}`;
    }
    return (score / 100).toLocaleString('de-DE', { signDisplay: 'exceptZero', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function board(position, legal, previousMove, interactive) {
    const checkedKing = chess.inCheck(position.board, position.turn) ? position.board.indexOf(5 * position.turn) : -1;
    return `<div class="chess-board" role="group" aria-label="4×4-Schachbrett">
      ${position.board.map((piece, index) => {
        const kind = Math.abs(piece);
        const destination = interactive && legal.some(move => move.from === selected && move.to === index);
        const selectable = interactive && legal.some(move => move.from === index);
        const coord = chess.coordinate(index);
        const name = `${coord}, ${piece ? `${side(Math.sign(piece))}: ${names[kind]}` : 'frei'}`;
        const squareClass = (index % 4 + Math.floor(index / 4)) % 2 ? 'dark' : 'light';
        return `<button type="button" class="chess-square ${squareClass}${destination ? ' chess-target' : ''}${selectable ? ' chess-selectable' : ''}${index === selected && interactive ? ' chess-selected' : ''}${index === previousMove?.from || index === previousMove?.to ? ' chess-recent' : ''}${index === checkedKing ? ' chess-check' : ''}"
          aria-label="${destination ? 'Zug nach ' : ''}${name}"${selectable ? ` aria-pressed="${index === selected}"` : ''}${destination || selectable ? ` data-action="chess-square" data-value="${index}"` : ' disabled'}>
          ${piece ? `<span aria-hidden="true" class="chess-piece ${piece > 0 ? 'white-piece' : 'black-piece'}">${symbols[kind]}</span>` : ''}
          <span class="chess-coordinate" aria-hidden="true">${coord}</span>
        </button>`;
      }).join('')}
    </div>`;
  }

  function treeNode(node, index, end) {
    const current = index === nodes.length - 1;
    const items = (node.ranked || []).map((move, rank) => ({ move, rank: rank + 1 }));
    if (node.played && !items.some(({ move }) => chess.sameMove(move, node.played))) {
      items.push({ move: node.played, rank: null });
    }
    const candidateButtons = items.map(({ move, rank }, candidate) => {
      const played = chess.sameMove(move, node.played);
      const bot = played && node.position.turn === -1;
      const tag = bot ? 'KI gewählt' : played ? 'Gespielt' : `Rang ${rank}`;
      const label = `<span class="chess-candidate-head"><small>${tag}</small>${played ? icon('check', 13) : ''}</span>
        <strong>${notation(node.position, move)}</strong>${rank ? `<span class="chess-score">${scoreLabel(move.score)}</span>` : '<span class="chess-score">Außerhalb der besten 3</span>'}`;
      return button('chess-preview', label, {
        value: `${index}:${candidate}`,
        type: `chess-candidate${played ? ' chess-played' : ''}`,
        pressed: preview?.index === index && preview.candidate === candidate
      });
    }).join('');

    return `<li class="chess-node${current ? ' chess-node-current' : ''}">
      <div class="chess-node-title">
        <span class="chess-node-dot" aria-hidden="true"></span>
        <strong>${index === 0 ? 'Startstellung' : `Nach ${notation(nodes[index - 1].position, nodes[index - 1].played)}`}</strong>
        <span>${current && end ? 'Partieende' : `${side(node.position.turn)} am Zug`}</span>
        ${current && !end ? '<span class="chess-current-label">Aktuell</span>' : ''}
      </div>
      ${items.length ? `<div class="chess-branches">${candidateButtons}</div>`
        : `<p class="chess-node-empty">${end && current ? status(node.position, end) : 'Züge werden bewertet …'}</p>`}
    </li>`;
  }

  function view() {
    const live = nodes.at(-1);
    const legal = chess.legalMoves(live.position);
    const end = chess.outcome(live.position, history(), legal);
    if (!end) search(live);
    const shownPosition = preview?.position || live.position;
    const previousMove = preview?.move || nodes.at(-2)?.played;
    const interactive = !preview && !end && live.position.turn === 1 && Boolean(live.ranked);
    const boardStatus = preview ? status(shownPosition, chess.outcome(shownPosition, new Map()))
      : !end && !live.ranked ? 'Minimax berechnet die nächsten Züge …' : status(shownPosition, end);
    const latestBlack = nodes.length > 2 ? [...nodes].reverse().find(node => node.position.turn === -1 && node.played) : null;

    return `<div class="chess-intro">
      <article class="panel chess-wm">
        <div class="eyebrow"><span aria-hidden="true"></span> FIDE-SCHACH-WM 2026</div>
        <h3>Warum opfert Sindarov die Dame?</h3>
        <p>In der 12. WM-Partie in Cologny bei Genf opferte Javokhir Sindarov seine Dame auf e2. Gukesh Dommaraju gab auf. Ihm drohte Matt oder großer Materialverlust. Der Wert des Zugs lag in den Folgen.</p>
        <a class="chess-source" href="${source}" target="_blank" rel="noopener noreferrer">FIDE-Bericht zur 12. Partie ${icon('arrow', 14)}</a>
      </article>
      <article class="panel chess-explain">
        <div class="eyebrow">${icon('tree', 16)} MINIMAX IM SCHACH</div>
        <h3>Was antwortet die Gegenseite?</h3>
        <p>Die KI prüft Zugfolgen bis zu ${chess.depth} Halbzüge tief. Sie bewertet Matt, Remis und an der Suchtiefengrenze die Stellung. Weiß wählt den größten Wert (MAX), Schwarz den kleinsten (MIN). Positive Werte sprechen für Weiß, negative für Schwarz.</p>
      </article>
    </div>
    <div class="workspace chess-workspace">
      <section class="panel chess-board-panel">
        ${panelHeader(preview ? 'Zugvorschau' : 'Dein 4×4-Schachbrett', 'grid', '<span class="counter">MAXIMAL</span>')}
        <div class="chess-board-body">
          <div class="field-status ${!preview && !end && !live.ranked ? 'waiting' : ''}" role="status" tabindex="-1"><span class="status-dot"></span>${boardStatus}</div>
          ${board(shownPosition, legal, previousMove, interactive)}
          <div class="chess-board-note">
            ${preview
              ? `${button('chess-return', 'Zur laufenden Partie', { glyph: 'back' })}
                 <p>Stellung nach ${preview.label}.</p>`
              : `<p>${end ? 'Wähle im Baum einen Ast aus, um die Zugfolge zu untersuchen.' : 'Du spielst Weiß. Wähle eine Figur und dann ein markiertes Zielfeld.'}</p>
                 ${latestBlack ? `<p class="chess-last-move">${icon('bot', 15)} KI-Zug ${notation(latestBlack.position, latestBlack.played)}</p>` : ''}
                 ${button('chess-reset', 'Neue Partie', { glyph: 'reset' })}`}
          </div>
          <details class="chess-rules">
            <summary>Regeln für Minischach</summary>
            <p>König, Turm, Springer und Dame ziehen wie im klassischen Schach. Bauern ziehen ein Feld vorwärts, schlagen diagonal und werden auf der letzten Reihe automatisch zur Dame. Matt gewinnt. Patt, zwei einzelne Könige, dreifache Stellungswiederholung oder 50 Züge pro Seite ohne Bauernzug oder Schlagzug führen automatisch zum Remis.</p>
          </details>
        </div>
      </section>
      <section class="panel chess-tree-panel">
        ${panelHeader('Wachsender Spielbaum', 'tree', button('chess-latest', 'Zur aktuellen Stellung'))}
        <p class="chess-tree-description">Pro Stellung siehst du die drei besten Züge oder alle, wenn weniger möglich sind. Markierte Äste zeigen die gespielte Partie. Wähle einen Ast, um die Stellung danach zu sehen.</p>
        <div class="chess-tree-scroll" tabindex="0" role="region" aria-label="Zugverlauf und Alternativen">
          <ol class="chess-tree-list">${nodes.map((node, index) => treeNode(node, index, end)).join('')}</ol>
        </div>
        <p class="diagram-caption">${icon('info', 15)}${isComplete() ? 'Modul abgeschlossen.' : 'Spiele zwei volle Züge oder beende die Partie, um das Modul abzuschließen.'}</p>
      </section>
    </div>`;
  }

  function handle(action, value, target) {
    const live = nodes.at(-1);
    if (action === 'chess-square' && !preview && live.position.turn === 1 && live.ranked) {
      const index = Number(value);
      const legal = chess.legalMoves(live.position);
      const move = legal.find(item => item.from === selected && item.to === index);
      if (move) {
        append(move);
        render('.chess-board-panel .field-status');
      } else {
        selected = selected === index ? null : index;
        render(`[data-action="chess-square"][data-value="${index}"]`);
      }
    } else if (action === 'chess-preview') {
      const [index, candidate] = value.split(':').map(Number);
      const node = nodes[index];
      const move = node.ranked[candidate] || node.played;
      preview = { index, candidate, move, position: chess.play(node.position, move), label: notation(node.position, move) };
      render(`[data-action="chess-preview"][data-value="${value}"]`);
    } else if (action === 'chess-return') {
      preview = null;
      render('.chess-selectable');
    } else if (action === 'chess-reset') {
      version++;
      worker?.terminate();
      worker = null;
      nodes = start();
      selected = null;
      preview = null;
      persist();
      render('[data-action="chess-reset"]');
    } else if (action === 'chess-latest') {
      const list = target.closest('.chess-tree-panel').querySelector('.chess-tree-scroll');
      list.scrollTop = list.scrollHeight;
    }
  }

  return { view, handle };
}

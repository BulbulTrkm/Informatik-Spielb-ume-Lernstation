'use strict';

const game = TicTacToe;
const panel = document.querySelector('#module-panel');
const navigation = document.querySelector('#modules');
const icons = {
  tree: '<circle cx="12" cy="5" r="2"/><path d="M12 7v4m-7 5v-5h14v5m-7-5v5"/><rect x="3" y="16" width="4" height="4" rx="1"/><rect x="10" y="16" width="4" height="4" rx="1"/><rect x="17" y="16" width="4" height="4" rx="1"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4h3M2 12v4m20-4v4M9 13h.01M15 13h.01M9 17h6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><ellipse cx="12" cy="12" rx="4" ry="9"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18"/>',
  reset: '<path d="M3 10a9 9 0 1 1 2.5 8.5M3 4v6h6"/>',
  back: '<path d="m12 5-7 7 7 7M5 12h14"/>',
  arrow: '<path d="m12 5 7 7-7 7m7-7H5"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  question: '<path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1-1.5 2.4m0 3h.01"/>',
  rook: '<path d="M5 21h14v-3H5zm2-3 2-7-3-3V4h3v3h2V4h2v3h2V4h3v4l-3 3 2 7M9 11h6"/>',
  gamepad: '<path d="M6 7h12c2 0 3 2 3.5 7.5.3 2.5-2 3.3-3.5 2L15.5 14h-7L6 16.5c-1.5 1.3-3.8.5-3.5-2C3 9 4 7 6 7Zm2 2v4m-2-2h4m6-1h.01m2 2h.01"/>',
  activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  trophy: '<path d="M8 21h8m-4-4v4M7 3h10v8a5 5 0 0 1-10 0V3zm10 2h4v2a4 4 0 0 1-4 4M7 5H3v2a4 4 0 0 0 4 4"/>'
};

function icon(name, size = 17) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

function mark(player, ghost = false) {
  const shape = player === 'X'
    ? '<path d="m6 6 12 12M18 6 6 18"/>'
    : '<circle cx="12" cy="12" r="7"/>';
  return `<svg class="mark-icon ${ghost ? 'ghost' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">${shape}</svg>`;
}

const modules = [
  { id: 'zeitlinien', nav: 'Zeitlinien entdecken', title: 'Entdecke die Zeitlinien', description: 'Setze ein X und beobachte, wie aus einem Spielzug viele mögliche Zukünfte entstehen.', icon: 'tree', view: explorerView },
  { id: 'duell', nav: 'Duell gegen die KI', title: 'Besiege die unbesiegbare KI', description: 'Du spielst X. Finde heraus, welches Ergebnis du gegen die KI erreichen kannst.', icon: 'bot', view: duelView },
  { id: 'spielbaum', nav: 'Spielbaum entschlüsseln', title: 'Entschlüssle den Spielbaum', description: 'Baue einen Spielbaum und nutze ihn, um den besten Zug für X zu finden.', icon: 'layers', view: lessonView },
  { id: 'realitaet', nav: 'Spielbäume in der Realität', title: 'Spielbäume in der Realität', description: 'Erkunde, wie Spiele-KI mit vielen möglichen Zügen umgeht, und teste dein Wissen.', icon: 'globe', view: realityView },
  { id: 'minischach', nav: 'Minischach gegen die KI', title: 'Minimax im Minischach', description: 'Spiele auf vier mal vier Feldern gegen die KI und verfolge, wie der Spielbaum mit jedem Zug wächst.', icon: 'rook', view: () => chessLab.view() }
];

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem('multiverse-progress-v1'));
    if (Array.isArray(saved)) return new Set(saved.filter(id => modules.some(module => module.id === id)));
  } catch {
    // The station also works in a browser with storage disabled.
  }
  return new Set();
}

const completed = loadProgress();
let active = modules[0];
let explorer = [];
let duel = { board: game.empty(), waiting: false, last: null, rounds: 0, draws: 0, losses: 0, version: 0 };
let lesson = createLesson();
let quiz = { index: 0, depth: 4, accepted: false, done: false, feedback: '', rejected: null };
const chessIndex = modules.length - 1;
const chessLab = createChessLab({
  icon,
  button,
  panelHeader,
  render: renderChess,
  complete: () => complete(chessIndex),
  isComplete: () => completed.has(modules[chessIndex].id)
});

function complete(index) {
  if (completed.has(modules[index].id)) return;
  completed.add(modules[index].id);
  try {
    localStorage.setItem('multiverse-progress-v1', JSON.stringify([...completed]));
  } catch {
    // Keep progress in memory if local storage is unavailable.
  }
  updateNavigation();
}

function updateNavigation() {
  navigation.innerHTML = modules.map((module, index) => `
    <a class="module-link" href="#${module.id}"${active === module ? ' aria-current="step"' : ''}>
      <span class="module-icon">${icon(module.icon, 18)}</span>
      <span class="module-text"><small>MODUL 0${index + 1}</small><strong>${module.nav}</strong></span>
      ${completed.has(module.id) ? `<span class="module-check" role="img" aria-label="Abgeschlossen">${icon('check', 14)}</span>` : ''}
    </a>`).join('');
  const bars = document.querySelector('#progress-bars');
  bars.setAttribute('aria-valuenow', completed.size);
  bars.setAttribute('aria-valuemax', modules.length);
  bars.setAttribute('aria-valuetext', `${completed.size} von ${modules.length} Modulen abgeschlossen`);
  bars.innerHTML = modules.map(module => `<span${completed.has(module.id) ? ' class="finished"' : ''}></span>`).join('');
  document.querySelector('#progress-number').innerHTML = `${completed.size}<span> / ${modules.length}</span>`;
}

function render(focusSelector = '') {
  const openConcepts = [...panel.querySelectorAll('.concepts details')].map(detail => detail.open);
  const chessRulesOpen = panel.querySelector('.chess-rules')?.open;
  const pastTree = panel.querySelector('.chess-tree-scroll');
  const offset = pastTree?.scrollTop || 0;
  const followTree = !pastTree || pastTree.scrollHeight - pastTree.clientHeight - offset < 28;
  const number = modules.indexOf(active) + 1;
  const total = String(modules.length).padStart(2, '0');
  panel.innerHTML = `
    <div class="module-header">
      <div class="eyebrow"><span aria-hidden="true"></span> <div aria-label="Modul ${number} von ${modules.length}">MODUL 0${number} / ${total}</div></div>
      <h2 tabindex="-1">${active.title}</h2>
      <p>${active.description}</p>
    </div>
    ${active.view()}`;
  panel.querySelectorAll('.concepts details').forEach((detail, index) => {
    detail.open = Boolean(openConcepts[index]);
  });
  const chessRules = panel.querySelector('.chess-rules');
  if (chessRules) chessRules.open = Boolean(chessRulesOpen);
  const chessTree = panel.querySelector('.chess-tree-scroll');
  if (chessTree) chessTree.scrollTop = followTree ? chessTree.scrollHeight : offset;
  const diagram = panel.querySelector('.diagram-viewport');
  if (diagram) {
    diagram.addEventListener('scroll', syncDiagramControls, { passive: true });
    syncDiagramControls();
  }
  if (focusSelector) panel.querySelector(focusSelector)?.focus({ preventScroll: true });
}

function renderChess(focus = '') {
  if (active !== modules[chessIndex]) return;
  const statusFocused = document.activeElement?.matches('.chess-board-panel .field-status');
  const priorAction = document.activeElement?.closest('[data-action]');
  const priorFocus = priorAction
    ? `[data-action="${priorAction.dataset.action}"][data-value="${priorAction.dataset.value}"]` : '';
  render(focus || (statusFocused ? '.chess-board-panel .field-status' : priorFocus));
  if (!focus && statusFocused) panel.querySelector('.chess-selectable')?.focus({ preventScroll: true });
  if (focus.startsWith('[data-action="chess-preview"]')) showMobile('.chess-board-panel');
}

function syncDiagramControls() {
  const viewport = panel.querySelector('.diagram-viewport');
  const tools = panel.querySelector('.pan-tools');
  if (!viewport || !tools) return;
  const distance = viewport.scrollWidth - viewport.clientWidth;
  tools.hidden = distance <= 1;
  tools.firstElementChild.setAttribute('aria-disabled', viewport.scrollLeft <= 1);
  tools.lastElementChild.setAttribute('aria-disabled', viewport.scrollLeft >= distance - 1);
}

function showMobile(selector) {
  if (matchMedia('(max-width: 760px)').matches) {
    panel.querySelector(selector)?.scrollIntoView({
      block: 'nearest',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  }
}

function syncModule() {
  active = modules.find(module => '#' + module.id === location.hash) || modules[0];
  updateNavigation();
  render();
}

function toolButton(action, glyph, label) {
  return `<button type="button" class="icon-button" data-action="${action}" title="${label}" aria-label="${label}">${icon(glyph, 15)}</button>`;
}

function button(action, label, options = {}) {
  const { value = '', type = 'secondary', glyph = '', pressed = null } = options;
  return `<button type="button" class="${type}" data-action="${action}" data-value="${value}"${pressed === null ? '' : ` aria-pressed="${pressed}"`}>${label}${glyph ? icon(glyph, 16) : ''}</button>`;
}

function panelHeader(title, glyph, extra = '') {
  return `<div class="panel-head"><h3 class="panel-title">${icon(glyph)}${title}</h3>${extra}</div>`;
}

function next(index, instruction = '') {
  return `<div class="next-row"><p>${instruction}</p><a class="secondary" data-next href="#${modules[index].id}">Weiter zu Modul 0${index + 1}${icon('arrow', 16)}</a></div>`;
}

function boardLabel(board) {
  return board.map((player, index) => `${game.position(index)} ${player || 'frei'}`).join(', ');
}

function boardHtml(board, options = {}) {
  const { action = '', turn = 'X', mini = false, recent = null, muted = false, entered = [] } = options;
  const legal = action ? game.moves(board) : [];
  const winning = game.result(board)?.line || [];
  const cells = board.map((player, index) => {
    const recorded = entered.includes(index);
    const enabled = legal.includes(index) && !recorded;
    const classes = ['cell', player ? `cell-${player.toLowerCase()}` : 'cell-empty'];
    if (enabled) classes.push('cell-active');
    if (recorded) classes.push('cell-recorded');
    if (winning.includes(index)) classes.push('cell-win');
    else if (index === recent) classes.push('cell-recent');
    const symbol = player ? mark(player) : recorded ? icon('check', 22) : enabled ? mark(turn, true) : '';
    const contents = mini ? symbol : `${symbol}<span class="coordinate" aria-hidden="true">${game.position(index)}</span>`;
    if (!mini && action) {
      return `<button type="button" class="${classes.join(' ')}" aria-label="${game.position(index)}, ${player || (recorded ? 'bereits ergänzt' : 'frei')}"${enabled ? ` data-action="${action}" data-value="${index}"` : ' disabled'}>${contents}</button>`;
    }
    return `<span class="${classes.join(' ')}" aria-hidden="true">${contents}</span>`;
  }).join('');
  const attributes = action
    ? 'role="group" aria-label="Tic-Tac-Toe-Spielfeld"'
    : muted ? 'aria-hidden="true"' : `role="img" aria-label="${boardLabel(board)}"`;
  return `<div class="board ${mini ? 'board-mini' : ''}" data-turn="${turn}" ${attributes}>${cells}</div>`;
}

function outcomeLabel(result) {
  return result.winner ? `${result.winner} gewinnt` : 'Unentschieden';
}

function field(title, glyph, board, status, options = {}) {
  const { tools = '', waiting = false, legend = true, ...boardOptions } = options;
  return `<section class="panel field">
    ${panelHeader(title, glyph, tools)}
    <div class="field-body">
      <div class="field-status ${waiting ? 'waiting' : ''}" role="status" tabindex="-1"><span class="status-dot"></span>${status}</div>
      ${boardHtml(board, boardOptions)}
      ${legend ? `<div class="board-legend"><span><span class="cell-x">${mark('X')}</span> Du</span><span><span class="cell-o">${mark('O')}</span> KI</span></div>` : ''}
    </div>
  </section>`;
}

function edgeDrawing(count, animate) {
  const paths = Array.from({ length: count }, (_, index) => {
    const end = (index + .5) * 1000 / count;
    return `<path class="${animate ? 'animate' : ''}" pathLength="1" d="M500 1 C500 23 ${end} 22 ${end} 44"/>`;
  }).join('');
  return `<svg class="edges" viewBox="0 0 1000 46" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>`;
}

function explorerView() {
  const last = explorer.at(-1);
  const board = last?.board || game.empty();
  const outcome = game.result(board);
  const selecting = last?.player === 'X' && !outcome;
  const root = last?.player === 'O' ? explorer.at(-2) : last;
  const forest = root ? game.moves(root.board) : [];
  const count = root ? forest.length : 3;
  const status = outcome ? outcomeLabel(outcome) : selecting ? 'Wähle eine O-Zeitlinie' : 'Du bist am Zug';
  const tools = `<div class="diagram-tools">
    ${explorer.length ? toolButton('explorer-back', 'back', 'Einen Zug zurück') : ''}
    ${toolButton('explorer-reset', 'reset', 'Spielfeld zurücksetzen')}
  </div>`;
  const branches = root
    ? forest.map(index => {
      const reply = game.play(root.board, index, 'O');
      const selected = last.player === 'O' && last.index === index;
      return `<button class="branch" type="button" data-action="explorer-o" data-value="${index}" aria-pressed="${selected}" aria-label="O auf ${game.position(index)}. ${boardLabel(reply)}">${boardHtml(reply, { mini: true, recent: index, muted: true })}<span>O · ${game.position(index)}${selected ? ' ✓' : ''}</span></button>`;
    }).join('')
    : Array.from({ length: count }, () => `<div class="placeholder" aria-hidden="true">${icon('question', 21)}</div>`).join('');

  const diagram = count ? `<div class="diagram-map ${root ? '' : 'preview'}" style="--branch-count:${count}">
    <div class="diagram-root"><span class="diagram-label">${root ? 'NACH DEINEM ZUG' : 'STARTPOSITION'}</span><div class="root-board">${boardHtml(root?.board || board, { mini: true })}</div></div>
    ${edgeDrawing(count, selecting)}
    <div class="diagram-children">${branches}</div>
  </div>` : `<div class="terminal">${boardHtml(board, { mini: true })}
    <strong>${outcomeLabel(outcome)}</strong><span>Die Partie ist zu Ende. Dieser Knoten hat keine weiteren Äste.</span>
  </div>`;
  const hint = !root ? 'Setze ein X, um alle möglichen Antworten der KI zu sehen.'
    : !count ? 'Gehe einen Zug zurück, um einen anderen Verlauf zu erkunden.'
      : selecting ? 'Jeder Ast zeigt eine mögliche Antwort. Wähle eine davon, um diese Zeitlinie weiterzuspielen.'
        : outcome ? 'Diese Zeitlinie endet hier. Du kannst einen anderen Ast wählen oder zurückspringen.'
          : 'Spiele auf deinem Feld weiter oder wechsle zu einer anderen Antwort.';
  const counter = root ? `${count} ${count === 1 ? 'Antwort' : 'Antworten'}` : 'Startposition';
  const trail = explorer.length ? `<div class="path" aria-label="Zugfolge">${explorer.map(move => `<span>${move.player} · ${game.position(move.index)}</span>`).join('')}</div>` : '';

  return `<div class="workspace">
    ${field('Dein Spielfeld', 'grid', board, status, { tools, action: !selecting && !outcome ? 'explorer-x' : '', waiting: selecting, recent: last?.player === 'O' ? last.index : null })}
    <section class="panel diagram" aria-label="Verzweigte Zeitlinien">
      ${panelHeader('Mögliche Zeitlinien', 'tree', `<div class="diagram-tools">
        <span class="counter">${counter}</span>
        <div class="pan-tools" hidden>
          ${toolButton('explorer-scroll-left', 'back', 'Zu vorherigen Ästen scrollen')}
          ${toolButton('explorer-scroll-right', 'arrow', 'Zu weiteren Ästen scrollen')}
        </div>
      </div>`)}
      <div class="diagram-viewport">${diagram}</div>
      <p class="diagram-caption">${icon('info', 15)}${hint}</p>
      ${trail}
    </section>
  </div>
  ${next(1, completed.has(active.id) ? 'Modul abgeschlossen. Du kannst weitere Zeitlinien ausprobieren.' : 'Wähle mindestens eine Antwort, um dieses Modul abzuschließen.')}`;
}

function duelView() {
  const outcome = game.result(duel.board);
  const status = outcome ? outcomeLabel(outcome) : duel.waiting ? 'Die KI ist am Zug …' : 'Du bist am Zug';
  let feedback = 'Vervollständige eine Reihe, Spalte oder Diagonale mit drei X. Du beginnst.';
  if (outcome) {
    feedback = outcome.winner === 'O'
      ? 'Die KI hat drei O in einer Linie. Versuch in der nächsten Partie, ihre drohenden Reihen früh zu blockieren.'
      : 'Du hast ein Remis erreicht. Gegen diese KI ist das das bestmögliche Ergebnis.';
  }

  return `<div class="workspace">
    ${field('Dein Spielfeld', 'grid', duel.board, status, { tools: toolButton('duel-reset', 'reset', 'Partie neu starten'), action: !outcome && !duel.waiting ? 'duel-x' : '', waiting: duel.waiting, recent: duel.last })}
    <section class="panel">
      ${panelHeader('Duellprotokoll', 'bot')}
      <div class="info-body">
        <h3>${outcome ? outcomeLabel(outcome) : 'Schaffst du ein Remis?'}</h3>
        <div class="notice ${outcome ? 'ok' : ''}" role="status">${feedback}</div>
        <div class="scoreboard" aria-label="Ergebnisse dieser Sitzung">
          <div><strong>${duel.rounds}</strong><span>Partien</span></div>
          <div><strong>${duel.draws}</strong><span>Unentschieden</span></div>
          <div><strong>${duel.losses}</strong><span>KI-Siege</span></div>
        </div>
        ${outcome ? `<div>${button('duel-reset', 'Neue Partie', { glyph: 'reset' })}</div>` : ''}
      </div>
    </section>
  </div>
  ${next(2, completed.has(active.id) ? 'Modul abgeschlossen. Im nächsten Modul erfährst du, wie die KI ihre Züge wählt.' : 'Spiele eine Partie bis zum Ende, um dieses Modul abzuschließen.')}`;
}

function finishDuel(outcome) {
  duel.rounds++;
  if (outcome.winner === null) duel.draws++;
  if (outcome.winner === 'O') duel.losses++;
  complete(1);
}

function playDuel(index) {
  if (duel.waiting || !game.moves(duel.board).includes(index)) return;
  duel.board = game.play(duel.board, index, 'X');
  duel.last = null;
  const outcome = game.result(duel.board);
  if (outcome) {
    finishDuel(outcome);
    render('.info-body [data-action="duel-reset"]');
    return;
  }
  duel.waiting = true;
  render('.field-status');
  const version = duel.version;
  setTimeout(() => {
    if (version !== duel.version) return;
    duel.last = game.bestMove(duel.board, 'O');
    duel.board = game.play(duel.board, duel.last, 'O');
    duel.waiting = false;
    const end = game.result(duel.board);
    if (end) finishDuel(end);
    if (active.id === 'duell') {
      const focused = document.activeElement;
      const focus = focused === document.body || focused.closest('.field-status');
      render(focus ? (end ? '.info-body [data-action="duel-reset"]' : '.cell-active') : '');
    }
  }, 340);
}

function createLesson() {
  const root = ['X', 'O', 'X', 'O', 'O', '', '', 'X', ''];
  const nodes = game.moves(root).map(index => {
    const board = game.play(root, index, 'X');
    const replies = game.moves(board).map(reply => {
      const afterO = game.play(board, reply, 'O');
      const last = game.moves(afterO)[0];
      const end = last === undefined ? afterO : game.play(afterO, last, 'X');
      return { index: reply, afterO, last, end, selected: false, value: null };
    });
    return { index, board, replies, selected: false, value: null };
  });
  const leaves = nodes.flatMap(node => node.replies.map(reply => ({ node, reply })));
  return { root, nodes, leaves, phase: 1, feedback: '', error: false };
}

const concepts = [
  ['Wurzel', 'Der oberste Knoten zeigt die Stellung, von der aus du alle Züge untersuchst. Im Experiment sind dort schon sechs Felder belegt.'],
  ['Knoten', 'Jeder Knoten steht für eine Stellung. Darunter liegen die Stellungen, die ein einzelner legaler Zug erzeugt.'],
  ['Kante', 'Eine Linie zwischen zwei Knoten steht für einen Zug. Von der Wurzel zu einem Blatt liest du eine ganze Zugfolge.'],
  ['Blatt', 'Am Ende einer Partie sind keine Züge mehr erlaubt. Solche Knoten haben keine Kinder und heißen Blätter.'],
  ['Minimax', 'Bewerte erst die Blätter aus Sicht von X. Gehe dann nach oben. Ist O am Zug, nimm den kleinsten Kinderwert. Ist X am Zug, nimm den größten.']
];

function scoreLabel(value) {
  return value === 1 ? '+1' : value === -1 ? '−1' : '0';
}

function scoreChoices(action) {
  return `<div class="choices">${[1, 0, -1].map(score => button(action, scoreLabel(score), { value: score, type: 'choice' })).join('')}</div>`;
}

function lessonReplies(node) {
  const replies = node.replies.filter(reply => reply.selected);
  if (!replies.length) return '';
  return `${edgeDrawing(replies.length, false)}
    <div class="leaves" style="--reply-count:${replies.length}">${replies.map(reply => `
      <div class="lesson-reply">
        <span>O ${game.position(reply.index)}</span>
        ${boardHtml(reply.afterO, { mini: true, recent: reply.index })}
        ${reply.last === undefined ? '' : `<span class="forced-move">X ${game.position(reply.last)}</span>${boardHtml(reply.end, { mini: true })}`}
        <span class="leaf-value" aria-label="Blattwert ${reply.value === null ? 'offen' : scoreLabel(reply.value)}">${reply.value === null ? '?' : scoreLabel(reply.value)}</span>
      </div>`).join('')}</div>`;
}

function lessonTree() {
  const nodes = lesson.nodes.filter(node => node.selected);
  return `<div class="lesson-tree" aria-label="Dein Spielbaum">
    <div class="diagram-root"><span class="diagram-label">WURZEL</span><div class="root-board">${boardHtml(lesson.root, { mini: true })}</div></div>
    ${nodes.length ? edgeDrawing(nodes.length, true) : ''}
    ${nodes.length ? `<div class="lesson-branches" style="--lesson-branches:${nodes.length}">${nodes.map(node => `
      <div class="lesson-branch">
        <strong>X · ${game.position(node.index)}${node.value === null ? '' : ` → ${scoreLabel(node.value)}`}</strong>
        ${boardHtml(node.board, { mini: true })}
        ${lessonReplies(node)}
      </div>`).join('')}</div>` : ''}
  </div>`;
}

function lessonView() {
  const { phase, nodes, leaves, root } = lesson;
  const labels = ['Mögliche X-Züge', 'Antworten von O', 'Blätter bewerten', 'Minimax berechnen', 'Spielbaum entschlüsselt'];
  let board = root;
  let boardName = 'Vorbereitete Stellung';
  let status = 'X ist am Zug';
  let options = {};
  let heading = 'Welche Züge hat X?';
  let detail = 'Klicke alle freien Felder an. Jeder mögliche X-Zug bildet einen eigenen Ast der Wurzel.';
  let controls = '';

  if (phase === 1) {
    options = { action: 'lesson-root', entered: nodes.filter(node => node.selected).map(node => node.index) };
    controls = `<span class="counter">${nodes.filter(node => node.selected).length} / ${nodes.length} X-Züge</span>`;
  } else if (phase === 2) {
    const node = nodes.find(item => item.replies.some(reply => !reply.selected));
    board = node.board;
    boardName = `Nach X auf ${game.position(node.index)}`;
    status = 'O ist am Zug';
    options = { action: 'lesson-reply', turn: 'O', waiting: true, entered: node.replies.filter(reply => reply.selected).map(reply => reply.index) };
    heading = 'Welche Züge hat O?';
    detail = 'Ergänze jede legale Antwort auf diesen X-Zug. Bleibt danach genau ein X-Zug übrig, trägt das Labor ihn automatisch ein.';
    controls = `<span class="counter">${leaves.filter(({ reply }) => reply.selected).length} / ${leaves.length} O-Antworten</span>`;
  } else if (phase === 3) {
    const current = leaves.findIndex(({ reply }) => reply.value === null);
    const { node, reply } = leaves[current];
    board = reply.end;
    boardName = `Blatt ${current + 1} von ${leaves.length}`;
    status = `X ${game.position(node.index)} → O ${game.position(reply.index)}${reply.last === undefined ? '' : ` → X ${game.position(reply.last)}`}`;
    heading = 'Wie endet diese Partie?';
    detail = 'Bewerte das Blatt aus Sicht von X. +1 steht für einen Sieg von X, 0 für ein Remis und −1 für einen Sieg von O.';
    controls = scoreChoices('lesson-score');
  } else if (phase === 4) {
    const node = nodes.find(item => item.value === null);
    if (node) {
      board = node.board;
      boardName = `Nach X auf ${game.position(node.index)}`;
      status = 'O entscheidet';
      heading = 'Welche Bewertung wählt O?';
      detail = `Für diesen Ast stehen die Blattwerte ${node.replies.map(reply => scoreLabel(reply.value)).join(' und ')} zur Wahl. O zieht so, dass die Bewertung für X möglichst klein wird.`;
      controls = scoreChoices('lesson-min');
    } else {
      heading = 'Welcher Zug ist für X optimal?';
      detail = 'Vergleiche die drei Werte, die O nach den jeweiligen X-Zügen erreichen kann. Wähle den Zug mit dem größten Wert.';
      controls = `<div class="choices">${nodes.map(node => button('lesson-best', `X auf ${game.position(node.index)}`, { type: 'choice', value: node.index })).join('')}</div>`;
    }
  } else {
    const best = game.bestMove(root, 'X');
    board = game.play(root, best, 'X');
    boardName = 'Optimaler Zug';
    status = `X auf ${game.position(best)}`;
    heading = 'X sichert sich ein Remis';
    detail = `Mit X auf ${game.position(best)} beträgt der kleinste erreichbare Blattwert 0. Bei den anderen Zügen kann O einen Sieg erzwingen. Auch der Bot aus Modul 02 sucht bei jedem Zug den kleinsten Wert für X.`;
  }

  return `<div class="concepts" aria-label="Begriffe des Spielbaums">${concepts.map(([name, text]) => `<details><summary>${name}</summary><p>${text}</p></details>`).join('')}</div>
    <div class="workspace lesson-workspace">
      ${field(boardName, 'grid', board, status, { ...options, legend: false })}
      <section class="panel">
        ${panelHeader(labels[phase - 1], 'layers', `<span class="counter">${phase === 5 ? 'Fertig' : `Schritt ${phase} / 4`}</span>`)}
        <div class="lesson-body">
          <h3 tabindex="-1">${heading}</h3>
          <p>${detail}</p>
          ${controls ? `<div class="lesson-controls">${controls}</div>` : ''}
          <div class="notice ${lesson.error ? 'error' : 'ok'}" role="status"${lesson.feedback ? '' : ' hidden'}>${lesson.feedback}</div>
          ${lessonTree()}
        </div>
      </section>
    </div>
    ${next(3, phase === 5 ? 'Modul abgeschlossen.' : 'Schließe den Spielbaum ab, um dieses Modul zu markieren.')}`;
}

function playLesson(action, value) {
  const { nodes, leaves, root, phase } = lesson;
  lesson.error = false;
  let focus = '.lesson-controls button';
  if (action === 'lesson-root' && phase === 1) {
    const node = nodes.find(item => item.index === value);
    lesson.feedback = `X auf ${game.position(value)} wurde als Ast ergänzt.`;
    node.selected = true;
    if (nodes.every(item => item.selected)) {
      lesson.phase = 2;
      lesson.feedback += ' Jetzt sind die Antworten von O dran.';
    }
    focus = '.cell-active';
  } else if (action === 'lesson-reply' && phase === 2) {
    const node = nodes.find(item => item.replies.some(reply => !reply.selected));
    const reply = node.replies.find(item => item.index === value);
    reply.selected = true;
    lesson.feedback = reply.last === undefined
      ? `O auf ${game.position(value)} beendet die Partie direkt.`
      : `O auf ${game.position(value)} lässt für X nur ${game.position(reply.last)} frei. Dieser letzte Zug ist eingetragen.`;
    if (leaves.every(item => item.reply.selected)) lesson.phase = 3;
    focus = lesson.phase === 2 ? '.cell-active' : '.lesson-controls button';
  } else if (action === 'lesson-score' && phase === 3) {
    const { reply } = leaves.find(item => item.reply.value === null);
    const outcome = game.result(reply.end);
    lesson.error = value !== game.score(outcome);
    if (lesson.error) {
      lesson.feedback = 'Schau nach, ob X oder O drei gleiche Zeichen in einer Reihe, Spalte oder Diagonale hat.';
    } else {
      reply.value = value;
      lesson.feedback = `Richtig. ${outcomeLabel(outcome)} ergibt ${scoreLabel(value)}.`;
      if (leaves.every(item => item.reply.value !== null)) lesson.phase = 4;
    }
  } else if (action === 'lesson-min' && phase === 4) {
    const node = nodes.find(item => item.value === null);
    lesson.error = value !== Math.min(...node.replies.map(reply => reply.value));
    if (lesson.error) {
      lesson.feedback = 'O entscheidet. Nimm den kleineren der beiden Werte aus Sicht von X.';
    } else {
      node.value = value;
      lesson.feedback = `Richtig. Der Ast nach X auf ${game.position(node.index)} bekommt den Wert ${scoreLabel(value)}.`;
    }
  } else if (action === 'lesson-best' && phase === 4) {
    lesson.error = value !== game.bestMove(root, 'X');
    if (lesson.error) {
      lesson.feedback = 'Mit diesem Zug kann O dich schlagen. Wähle den größten Wert an den drei X-Ästen.';
    } else {
      lesson.phase = 5;
      lesson.feedback = 'Richtig. X maximiert, nachdem O in jedem Ast minimiert hat.';
      complete(2);
      focus = '.lesson-body h3';
    }
  }
  render(focus);
  if (phase !== lesson.phase || action === 'lesson-min' && !lesson.error) {
    showMobile(focus === '.cell-active' ? '.field' : focus);
  }
}

const questions = [
  {
    title: 'Was stellt eine Kante im Spielbaum dar?',
    options: ['Einen einzelnen möglichen Zug', 'Eine vollständige Partie', 'Den Gewinner des Spiels'],
    answer: 0,
    feedback: 'Eine Kante verbindet die Stellung vor einem Zug mit der Stellung danach.'
  },
  {
    title: 'Wann wird eine Stellung zu einem Blatt?',
    options: ['Sobald sie zwei Antworten hat', 'Wenn die Partie endet und kein legaler Zug mehr folgt', 'Sobald die KI am Zug ist'],
    answer: 1,
    feedback: 'Bei drei gleichen Zeichen in einer Linie oder bei einem vollen Feld endet Tic-Tac-Toe.'
  },
  {
    title: 'X ist am Zug. Welche Bewertung übernimmt Minimax aus −1, 0 und +1?',
    options: ['−1', '0', '+1'],
    answer: 2,
    feedback: 'X maximiert die Bewertung. O würde in derselben Situation den kleinsten Wert wählen.'
  },
  {
    title: 'Warum begrenzen viele Schachprogramme die Suchtiefe?',
    options: ['Weil es nur eine richtige Zugfolge gibt', 'Weil die Zahl möglicher Zugfolgen schnell wächst', 'Weil Schach keine Endzustände hat'],
    answer: 1,
    feedback: 'Eine Tiefengrenze hält die Rechnung in der verfügbaren Zeit. Bewertungsfunktionen schätzen die Stellungen an dieser Grenze.'
  }
];

const applications = [
  ['rook', 'Schachcomputer', 'Prüfen Zugfolgen auf Taktiken wie Mattdrohungen. An der Suchtiefengrenze schätzen sie Stellungen etwa anhand von Material und Königssicherheit.'],
  ['gamepad', 'Strategiespiele', 'Eine Runden-KI kann mögliche Angriffe mit Verteidigung oder Rückzug vergleichen und die Antwort des Gegners einplanen.'],
  ['bot', 'KI-Gegner', 'In Spielen wie Vier gewinnt hilft Vorausschau, Gabeln zu erkennen und zu blockieren. Gegner mit geringerer Suchtiefe übersehen eher spätere Drohungen.']
];

function quizView() {
  if (quiz.done) return `<div class="quiz-body">
    <div class="eyebrow">${icon('trophy', 16)} QUIZ ABGESCHLOSSEN</div>
    <h3 tabindex="-1">Alle vier Fragen gelöst</h3>
    <p>Du kannst Spielsituationen als Baum darstellen und erklären, wie Minimax daraus einen Zug bestimmt.</p>
    ${button('quiz-reset', 'Quiz wiederholen', { glyph: 'reset' })}
  </div>`;
  const question = questions[quiz.index];
  return `<div class="quiz-body">
    <div class="eyebrow">FRAGE ${quiz.index + 1} / ${questions.length}</div>
    <h3 tabindex="-1">${question.title}</h3>
    <div class="quiz-options">${question.options.map((option, index) => `<button type="button" class="choice" data-action="quiz-answer" data-value="${index}"${quiz.accepted ? ' disabled' : ''}${quiz.rejected === index ? ' aria-invalid="true"' : ''}>${option}</button>`).join('')}</div>
    <div class="notice ${quiz.accepted ? 'ok' : 'error'}" role="status"${quiz.feedback ? '' : ' hidden'}>${quiz.feedback}</div>
    ${quiz.accepted ? button('quiz-next', quiz.index === questions.length - 1 ? 'Quiz abschließen' : 'Nächste Frage', { type: 'primary', glyph: 'arrow' }) : ''}
  </div>`;
}

function realityView() {
  const depthLabel = labelDepth(quiz.depth);
  return `<section class="application-grid" aria-label="Anwendungsbeispiele">
    ${applications.map(([glyph, title, description]) => `<article class="panel">${icon(glyph, 21)}<h3>${title}</h3><p>${description}</p></article>`).join('')}
  </section>
  <div class="workspace">
    <section class="panel">
      ${panelHeader('Suchtiefe testen', 'activity')}
      <div class="info-body">
        <p>Stell dir einen Baum mit 35 möglichen Zügen pro Stellung vor. Schiebe den Regler und sieh, wie schnell die Zahl der Zugfolgen wächst.</p>
        <label class="slider-label" for="depth">Suchtiefe <output id="depth-value" for="depth">${depthLabel}</output></label>
        <input id="depth" type="range" min="1" max="8" value="${quiz.depth}" aria-valuetext="${depthLabel}">
        <div class="growth"><strong id="growth-number">${(35 ** quiz.depth).toLocaleString('de-DE')}</strong><span>mögliche Zugfolgen auf der letzten Ebene im Modell</span></div>
        <p>Ein Halbzug ist der Zug einer Seite. In echten Partien schwankt die Zahl der legalen Züge. Programme begrenzen die Tiefe oder überspringen Äste, die die Entscheidung nicht mehr ändern können.</p>
      </div>
    </section>
    <section class="panel">
      ${panelHeader('Wissensquiz', 'question')}
      ${quizView()}
    </section>
  </div>
  ${next(chessIndex, 'Wende Minimax in einer Partie Minischach an.')}`;
}

function labelDepth(depth) {
  return `${depth} ${depth === 1 ? 'Halbzug' : 'Halbzüge'}`;
}

function playQuiz(action, value) {
  if (action === 'quiz-answer' && !quiz.accepted && !quiz.done) {
    const question = questions[quiz.index];
    quiz.accepted = value === question.answer;
    quiz.rejected = quiz.accepted ? null : value;
    quiz.feedback = quiz.accepted ? `Richtig. ${question.feedback}` : `Versuch es noch einmal. ${question.feedback}`;
    render(quiz.accepted ? '[data-action="quiz-next"]' : `[data-action="quiz-answer"][data-value="${value}"]`);
  } else if (action === 'quiz-next' && quiz.accepted) {
    if (quiz.index === questions.length - 1) {
      quiz.done = true;
      complete(3);
    } else {
      quiz.index++;
      quiz.feedback = '';
      quiz.accepted = false;
      quiz.rejected = null;
    }
    render('.quiz-body h3');
  } else if (action === 'quiz-reset') {
    quiz = { index: 0, depth: quiz.depth, accepted: false, done: false, feedback: '', rejected: null };
    render('.quiz-body h3');
  }
}

function playExplorer(action, index) {
  const last = explorer.at(-1);
  if (action.startsWith('explorer-scroll-')) {
    const viewport = panel.querySelector('.diagram-viewport');
    viewport.scrollBy({
      left: Math.max(100, viewport.clientWidth - 100) * (action.endsWith('left') ? -1 : 1),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
    return;
  }
  if (action === 'explorer-reset') {
    explorer = [];
    render('.cell-active');
    return;
  }
  if (action === 'explorer-back') {
    explorer.pop();
    render('[data-action="explorer-back"], .cell-active');
    return;
  }
  if (action === 'explorer-x') {
    const board = last?.board || game.empty();
    if (last?.player === 'X' || !game.moves(board).includes(index)) return;
    explorer.push({ index, player: 'X', board: game.play(board, index, 'X') });
    const end = game.result(explorer.at(-1).board);
    render(end ? '[data-action="explorer-back"]' : '.branch');
    if (!end) showMobile('.diagram');
    return;
  }
  if (action === 'explorer-o' && last) {
    const root = last.player === 'O' ? explorer.at(-2) : last;
    if (!game.moves(root.board).includes(index)) return;
    const previousOffset = panel.querySelector('.diagram-viewport').scrollLeft;
    if (last.player === 'O') explorer.pop();
    explorer.push({ index, player: 'O', board: game.play(root.board, index, 'O') });
    if (!completed.has(active.id)) complete(0);
    render(game.result(explorer.at(-1).board) ? '[data-action="explorer-back"]' : '.cell-active');
    panel.querySelector('.diagram-viewport').scrollLeft = previousOffset;
    showMobile('.field');
  }
}

panel.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target || target.disabled || target.getAttribute('aria-disabled') === 'true') return;
  const { action, value } = target.dataset;
  if (action.startsWith('explorer-')) playExplorer(action, Number(value));
  else if (action === 'duel-x') playDuel(Number(value));
  else if (action === 'duel-reset') {
    duel = { ...duel, board: game.empty(), waiting: false, last: null, version: duel.version + 1 };
    render('.cell-active');
  } else if (action.startsWith('lesson-')) playLesson(action, Number(value));
  else if (action.startsWith('quiz-')) playQuiz(action, Number(value));
  else if (action.startsWith('chess-')) chessLab.handle(action, value, target);
});

panel.addEventListener('input', event => {
  if (event.target.id !== 'depth') return;
  quiz.depth = Number(event.target.value);
  const label = labelDepth(quiz.depth);
  event.target.setAttribute('aria-valuetext', label);
  document.querySelector('#depth-value').textContent = label;
  document.querySelector('#growth-number').textContent = (35 ** quiz.depth).toLocaleString('de-DE');
});

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-next], .module-link');
  if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  syncModule();
  panel.querySelector('h2').focus({ preventScroll: true });
  if (link.hasAttribute('data-next')) panel.scrollIntoView();
});

window.addEventListener('hashchange', syncModule);
window.addEventListener('resize', syncDiagramControls);
document.querySelector('#hero-meta').innerHTML = `<span>${icon('clock', 14)}ca. 10–20 Min.</span><span>${icon('layers', 14)}${modules.length} Lernmodule</span>`;
syncModule();

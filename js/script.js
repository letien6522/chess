    // ===== KIỂU QUÂN CỜ & MÀU BÀN CỜ =====
    // Các bộ quân nằm sẵn trong icon/pieces/<tên bộ>/ nên chơi offline được.
    // Bộ "Cổ điển" (kiểu chess.com) lấy từ icon/pieces/classic/ (npm run setup tải về) hoặc từ Wikimedia khi có mạng;
    // không có thì tự dùng bộ "Đơn giản".
    const PIECE_SETS = {
      classic: 'Cổ điển', simple: 'Đơn giản', gold: 'Vàng đồng', neon: 'Neon', wood: 'Gỗ'
    };
    const WIKI_PIECES = {
      bp: 'c/c7/Chess_pdt45', br: 'f/ff/Chess_rdt45', bn: 'e/ef/Chess_ndt45', bb: '9/98/Chess_bdt45', bq: '4/47/Chess_qdt45', bk: 'f/f0/Chess_kdt45',
      wp: '4/45/Chess_plt45', wr: '7/72/Chess_rlt45', wn: '7/70/Chess_nlt45', wb: 'b/b1/Chess_blt45', wq: '1/15/Chess_qlt45', wk: '4/42/Chess_klt45'
    };
    const BOARD_THEMES = {
      green:  { label: 'Xanh lá',  light: '#eeeed2', dark: '#769656' },
      brown:  { label: 'Nâu gỗ',   light: '#f0d9b5', dark: '#b58863' },
      blue:   { label: 'Xanh dương', light: '#dee3e6', dark: '#8ca2ad' },
      gray:   { label: 'Xám',      light: '#e0e0e0', dark: '#8a8a8a' },
      purple: { label: 'Tím',      light: '#e8dff5', dark: '#8877b3' },
      rose:   { label: 'Hồng',     light: '#f7e1e1', dark: '#c97b84' }
    };
    const THEME_LS_KEY = 'chessbot_theme';
    let currentPieceSet = 'classic';
    let currentBoardTheme = 'green';
    let classicSource = 'simple'; // 'local' | 'wiki' | 'simple' (được dò khi mở trang)

    const pieceImages = {};

    function pieceUrl(set, key) {
      const name = (key === key.toUpperCase() ? 'w' : 'b') + key.toLowerCase();
      if (set === 'classic') {
        if (classicSource === 'local') return 'icon/pieces/classic/' + name + '.svg';
        if (classicSource === 'wiki') return 'https://upload.wikimedia.org/wikipedia/commons/' + WIKI_PIECES[name] + '.svg';
        return 'icon/pieces/simple/' + name + '.svg';
      }
      return 'icon/pieces/' + set + '/' + name + '.svg';
    }

    function saveThemePrefs() {
      try { localStorage.setItem(THEME_LS_KEY, JSON.stringify({ pieces: currentPieceSet, board: currentBoardTheme })); } catch (e) {}
    }

    function applyPieceSet(set, rerender) {
      if (!PIECE_SETS[set]) set = 'classic';
      currentPieceSet = set;
      for (const k of 'prnbqkPRNBQK') pieceImages[k] = pieceUrl(set, k);
      saveThemePrefs();
      if (rerender) { try { renderBoard(); updateCapturedPieces(); } catch (e) {} }
    }

    function applyBoardTheme(name) {
      if (!BOARD_THEMES[name]) name = 'green';
      currentBoardTheme = name;
      const t = BOARD_THEMES[name];
      document.documentElement.style.setProperty('--sq-light', t.light);
      document.documentElement.style.setProperty('--sq-dark', t.dark);
      saveThemePrefs();
    }

    // Dò xem bộ "Cổ điển" lấy được từ đâu: máy (icon/pieces/classic) -> Wikimedia -> dùng bộ Đơn giản
    function probeImage(url) {
      return new Promise(res => { const im = new Image(); im.onload = () => res(true); im.onerror = () => res(false); im.src = url; });
    }
    async function resolveClassicSource() {
      if (await probeImage('icon/pieces/classic/wk.svg')) classicSource = 'local';
      else if (await probeImage('https://upload.wikimedia.org/wikipedia/commons/' + WIKI_PIECES.wk + '.svg')) classicSource = 'wiki';
      else classicSource = 'simple';
      if (currentPieceSet === 'classic') applyPieceSet('classic', true);
    }

    (function initThemePrefs() {
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(THEME_LS_KEY) || '{}') || {}; } catch (e) {}
      applyBoardTheme(saved.board || 'green');
      applyPieceSet(saved.pieces || 'classic', false);
      resolveClassicSource();
    })();

    function openThemeModal() {
      const pg = document.getElementById('piece-set-grid');
      pg.innerHTML = '';
      Object.keys(PIECE_SETS).forEach(set => {
        const d = document.createElement('div');
        d.className = 'theme-opt' + (set === currentPieceSet ? ' active' : '');
        d.innerHTML = '<div class="theme-preview">' + ['N', 'q', 'K'].map(k => '<img src="' + pieceUrl(set, k) + '">').join('') + '</div><span>' + PIECE_SETS[set] + '</span>';
        d.onclick = () => { applyPieceSet(set, true); openThemeModal(); };
        pg.appendChild(d);
      });
      const bg = document.getElementById('board-theme-grid');
      bg.innerHTML = '';
      Object.keys(BOARD_THEMES).forEach(name => {
        const t = BOARD_THEMES[name];
        const d = document.createElement('div');
        d.className = 'theme-opt' + (name === currentBoardTheme ? ' active' : '');
        d.innerHTML = '<div class="theme-swatch"><i style="background:' + t.light + '"></i><i style="background:' + t.dark + '"></i><i style="background:' + t.dark + '"></i><i style="background:' + t.light + '"></i></div><span>' + t.label + '</span>';
        d.onclick = () => { applyBoardTheme(name); openThemeModal(); };
        bg.appendChild(d);
      });
      const bc = document.getElementById('botchat-toggle');
      if (bc) bc.checked = botChatEnabled;
      document.getElementById('theme-modal').style.display = 'flex';
    }
    function closeThemeModal() { document.getElementById('theme-modal').style.display = 'none'; }

    const reviewCategories = [
      { key: 'Brilliant',   name: 'Brilliant',   src: 'icon/brilliant.png',  color: '#26c2a3', text: 'nước đi kiệt xuất!!' },
      { key: 'Critical',    name: 'Great',       src: 'icon/critical.png',   color: '#5c8bb0', text: 'nước đi then chốt!' },
      { key: 'Best',        name: 'Best',        src: 'icon/best.png',       color: '#baca44', text: 'là nước tốt nhất' },
      { key: 'Excellent',   name: 'Excellent',   src: 'icon/excellent.png',  color: '#96c95d', text: 'nước đi tuyệt vời' },
      { key: 'Okay',        name: 'Okay',        src: 'icon/okay.png',       color: '#cedb56', text: 'nước đi ổn' },
      { key: 'Inaccuracy',  name: 'Inaccuracy',  src: 'icon/inaccuracy.png', color: '#f1c40f', text: 'nước đi chưa chuẩn?!' },
      { key: 'Mistake',     name: 'Mistake',     src: 'icon/mistake.png',    color: '#e67e22', text: 'phạm sai lầm?' },
      { key: 'Blunder',     name: 'Blunder',     src: 'icon/blunder.png',    color: '#e74c3c', text: 'sai lầm nghiêm trọng??' },
      { key: 'Theory',      name: 'Theory',      src: 'icon/theory.png',     color: '#a67c52', text: 'khai cuộc lý thuyết' }
    ];

    let audioCtx = null;
    function initAudioContext() {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
    }

    function playSound(name) {
      initAudioContext();
      const audio = new Audio(`sound/${name}.mp3`);
      audio.volume = 1.0;
      audio.play().catch(() => {
        playSynthesizerFallback(name);
      });
    }

    function playSynthesizerFallback(type) {
      if (!audioCtx) return;
      try {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.connect(g);
        g.connect(audioCtx.destination);

        if (type === 'check') {
          osc.frequency.setValueAtTime(800, audioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(350, audioCtx.currentTime + 0.18);
          g.gain.setValueAtTime(0.5, audioCtx.currentTime);
          g.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.18);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.18);
        } else if (type === 'capture') {
          osc.type = 'square';
          osc.frequency.setValueAtTime(300, audioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(150, audioCtx.currentTime + 0.12);
          g.gain.setValueAtTime(0.45, audioCtx.currentTime);
          g.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.12);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.12);
        } else if (type === 'illegal') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(140, audioCtx.currentTime);
          g.gain.setValueAtTime(0.4, audioCtx.currentTime);
          g.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.15);
        } else {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(type === 'moveself' ? 440 : 360, audioCtx.currentTime);
          g.gain.setValueAtTime(0.4, audioCtx.currentTime);
          g.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.08);
        }
      } catch(e) {}
    }

    let game = new Chess();
    let visualGame = new Chess();
    let playerColor = 'w';
    let boardOrientation = 'w';
    let botElo = 800;
    let botName = "Sven";
    let selectedSquare = null;
    let lastMove = null;

    let initialTime = 600;
    let playerTimeLeft = 600;
    let botTimeLeft = 600;
    let timerInterval = null;
    let tenSecondsPlayed = false;

    let isDragging = false;
    let dragOriginSquare = null;
    let dragPieceEl = document.getElementById('dragged-piece');

    let rightClickStartSquare = null;
    let redSquares = new Set();
    let arrows = [];
    
    let premoveQueue = [];
    let pendingPromotion = null;

    let historyPositions = [];
    let currentStepIndex = 0;
    let isReviewMode = false;
    let isReviewingGame = false;
    let gameTerminationReason = "Trận đấu đang diễn ra";

    let stockfishWorker = null;
    function startCdnStockfish() {
      try {
        const stockfishBlob = new Blob([
          `importScripts('https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js');`
        ], { type: 'application/javascript' });
        stockfishWorker = new Worker(URL.createObjectURL(stockfishBlob));
        stockfishWorker.postMessage('uci');
      } catch(err) {
        console.warn("Stockfish worker fallback:", err);
      }
    }
    try {
      stockfishWorker = new Worker('lib/stockfish.js');
      stockfishWorker.onerror = function() {
        stockfishWorker.onerror = null;
        console.warn("Không tìm thấy lib/stockfish.js, chuyển sang CDN");
        startCdnStockfish();
      };
      stockfishWorker.postMessage('uci');
    } catch(err) {
      startCdnStockfish();
    }

    // ===== DANH SÁCH BOT & ĐỘ KHÓ =====
    // [Elo, tên, mô tả, nhóm]. Elo chỉ là ước lượng tương đối (chưa đối chiếu với chess.com).
    const BOT_ROSTER = [
      [100, 'Jimmy', 'Vừa biết đi quân', 'g1'], [150, 'Tommy', 'Hay quên quân', 'g1'],
      [200, 'Lily', 'Đi quân tùy hứng', 'g1'], [250, 'Oliver', 'Nhanh tay, thiếu tính', 'g1'],
      [300, 'Martin', 'Biết ăn quân dễ thấy', 'g1'], [400, 'Elani', 'Hay treo quân', 'g1'],
      [500, 'Aron', 'Hăng nhưng ẩu', 'g1'],
      [600, 'Mina', 'Biết giữ quân cơ bản', 'g2'], [700, 'Nelson', 'Bắt đầu biết gài bẫy', 'g2'],
      [800, 'Sven', 'Tấn công đều tay', 'g2'], [850, 'Rosa', 'Ít treo quân hơn', 'g2'],
      [900, 'Hiro', 'Phòng thủ khá chắc', 'g2'], [1000, 'Antonio', 'Chơi toàn diện', 'g2'],
      [1100, 'Chloe', 'Hiểu tàn cuộc cơ bản', 'g3'], [1200, 'Isabel', 'Chiếm trung tâm tốt', 'g3'],
      [1300, 'Marcus', 'Thích chiến thuật', 'g3'], [1400, 'Yuki', 'Ít lỗi sơ đẳng', 'g3'],
      [1500, 'Wally', 'Vững vàng', 'g3'],
      [1600, 'Dmitri', 'Tính toán sâu hơn', 'g4'], [1700, 'Fatima', 'Tấn công sắc bén', 'g4'],
      [1800, 'Li', 'Kỹ thuật tốt', 'g4'], [1900, 'Lucas', 'Rất ít sai lầm', 'g4'],
      [2000, 'Anya', 'Kỳ thủ cấp cao', 'g4'],
      [2100, 'Rafael', 'Chắc như bàn thạch', 'g5'], [2200, 'Ingrid', 'Chiến thuật dày đặc', 'g5'],
      [2300, 'Viktor', 'Hiếm khi sai', 'g5'], [2400, 'Karim', 'Cực kỳ chính xác', 'g5'],
      [2500, 'Sofia', 'Gần như hoàn hảo', 'g5'], [2600, 'Alexei', 'Rất khó thắng', 'g5'],
      [2700, 'Mateo', 'Bóng ma bàn cờ', 'g5'], [2800, 'Maximus', 'Sức mạnh tối đa', 'g5']
    ];
    const BOT_GROUPS = { g1: '🌱 Mới học (100–500)', g2: '🙂 Sơ cấp (600–1000)', g3: '💪 Trung cấp (1100–1500)', g4: '🔥 Cao cấp (1600–2000)', g5: '👑 Kiện tướng (2100–2800)' };
    // Bot tùy chỉnh: thanh kéo Lv 1 -> 25
    const CUSTOM_LEVEL_ELO = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500,
                              1600, 1700, 1800, 1900, 2000, 2200, 2400, 2600, 2700, 2800];
    const CUSTOM_BOT_NAME = 'Robo';
    let currentCustomLevel = null; // có giá trị khi đang đấu với bot tùy chỉnh

    // Độ mạnh theo Elo: Skill Level + độ sâu tìm kiếm + giới hạn thời gian + xác suất đi bừa (cho Elo thấp)
    function botParams(elo) {
      const e = Math.max(100, Math.min(2800, elo || 100));
      const skill = Math.max(0, Math.min(20, Math.round((e - 100) / 95)));
      const blunder = Math.max(0, 0.55 * Math.pow(Math.max(0, 1 - (e - 100) / 1200), 1.5));
      let depth;
      if (e <= 500) depth = 1;
      else if (e <= 700) depth = 2;
      else if (e <= 1000) depth = 3;
      else if (e <= 1200) depth = 4;
      else if (e <= 1400) depth = 5;
      else if (e <= 1600) depth = 6;
      else if (e <= 1800) depth = 7;
      else if (e <= 2000) depth = 8;
      else if (e <= 2200) depth = 10;
      else if (e <= 2400) depth = 11;
      else if (e <= 2600) depth = 13;
      else depth = 15;
      const movetime = e >= 2500 ? 5000 : (e >= 2200 ? 3500 : (e >= 1800 ? 2000 : 1200));
      return { skill, blunder, depth, movetime };
    }

    function setStockfishElo(elo) {
      if (!stockfishWorker) return;
      stockfishWorker.postMessage(`setoption name Skill Level value ${botParams(elo).skill}`);
    }

    function buildBotSelect() {
      const sel = document.getElementById('bot-select');
      if (!sel) return;
      sel.innerHTML = '';
      Object.keys(BOT_GROUPS).forEach(g => {
        const og = document.createElement('optgroup');
        og.label = BOT_GROUPS[g];
        BOT_ROSTER.filter(r => r[3] === g).forEach(r => {
          const o = document.createElement('option');
          o.value = r[0] + '|' + r[1];
          o.textContent = `${r[1]} (${r[0]} Elo - ${r[2]})`;
          og.appendChild(o);
        });
        sel.appendChild(og);
      });
      const custom = document.createElement('option');
      custom.value = 'custom';
      custom.textContent = '⚙️ Robo - Bot tùy chỉnh (kéo thanh Lv 1–25)';
      sel.appendChild(custom);

      let saved = null, savedLv = 8;
      try { saved = localStorage.getItem('chessbot_bot'); savedLv = parseInt(localStorage.getItem('chessbot_custom_lv')) || 8; } catch (e) {}
      const slider = document.getElementById('custom-level');
      if (slider) slider.value = Math.max(1, Math.min(25, savedLv));
      const has = saved && Array.from(sel.options).some(o => o.value === saved);
      sel.value = has ? saved : '800|Sven';
      onBotSelectChange();
    }

    function updateCustomLevelLabel() {
      const slider = document.getElementById('custom-level');
      const label = document.getElementById('custom-level-label');
      if (!slider || !label) return;
      const lv = Math.max(1, Math.min(25, parseInt(slider.value) || 1));
      label.textContent = `Cấp ${lv} / 25 · khoảng ${CUSTOM_LEVEL_ELO[lv - 1]} Elo`;
      try { localStorage.setItem('chessbot_custom_lv', String(lv)); } catch (e) {}
    }

    function onBotSelectChange() {
      const sel = document.getElementById('bot-select');
      const box = document.getElementById('custom-bot-box');
      if (box) box.style.display = (sel.value === 'custom') ? 'block' : 'none';
      updateCustomLevelLabel();
      try { localStorage.setItem('chessbot_bot', sel.value); } catch (e) {}
    }

    function syncVisualGame() {
      visualGame.load(game.fen());
      for (const pm of premoveQueue) {
        const p = visualGame.remove(pm.from);
        if (!p) continue;
        if (p.type === 'k' && Math.abs(pm.from.charCodeAt(0) - pm.to.charCodeAt(0)) === 2) {
          const kingside = pm.to[0] === 'g';
          const rook = visualGame.remove((kingside ? 'h' : 'a') + pm.from[1]);
          if (rook) visualGame.put(rook, (kingside ? 'f' : 'd') + pm.from[1]);
        }
        visualGame.remove(pm.to);
        const isPromo = p.type === 'p' && (pm.to[1] === '8' || pm.to[1] === '1');
        visualGame.put(isPromo ? { type: 'q', color: p.color } : p, pm.to);
      }
    }

    function getPremoveTargets(fromSq) {
      const piece = visualGame.get(fromSq);
      if (!piece || piece.color !== playerColor) return [];
      const files = 'abcdefgh';
      const f0 = files.indexOf(fromSq[0]);
      const r0 = parseInt(fromSq[1], 10) - 1;
      const targets = [];
      const inBoard = (f, r) => f >= 0 && f <= 7 && r >= 0 && r <= 7;
      const sqOf = (f, r) => files[f] + (r + 1);
      const add = (f, r) => {
        if (!inBoard(f, r)) return;
        const sq = sqOf(f, r);
        const occ = visualGame.get(sq);
        if (occ && occ.type === 'k') return;
        targets.push(sq);
      };
      const slide = (dirs) => {
        for (const [df, dr] of dirs) for (let k = 1; k < 8; k++) add(f0 + df * k, r0 + dr * k);
      };
      const diag = [[1,1],[1,-1],[-1,1],[-1,-1]];
      const orth = [[1,0],[-1,0],[0,1],[0,-1]];

      switch (piece.type) {
        case 'n':
          [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].forEach(([df, dr]) => add(f0 + df, r0 + dr));
          break;
        case 'b': slide(diag); break;
        case 'r': slide(orth); break;
        case 'q': slide(diag.concat(orth)); break;
        case 'k': {
          diag.concat(orth).forEach(([df, dr]) => add(f0 + df, r0 + dr));
          const rights = game.fen().split(' ')[2] || '';
          const homeSq = piece.color === 'w' ? 'e1' : 'e8';
          if (fromSq === homeSq) {
            const kSide = piece.color === 'w' ? 'K' : 'k';
            const qSide = piece.color === 'w' ? 'Q' : 'q';
            if (rights.includes(kSide)) targets.push('g' + homeSq[1]);
            if (rights.includes(qSide)) targets.push('c' + homeSq[1]);
          }
          break;
        }
        case 'p': {
          const dir = piece.color === 'w' ? 1 : -1;
          const startRank = piece.color === 'w' ? 1 : 6;
          if (inBoard(f0, r0 + dir) && !visualGame.get(sqOf(f0, r0 + dir))) {
            targets.push(sqOf(f0, r0 + dir));
            if (r0 === startRank && !visualGame.get(sqOf(f0, r0 + 2 * dir))) targets.push(sqOf(f0, r0 + 2 * dir));
          }
          [-1, 1].forEach(df => {
            if (inBoard(f0 + df, r0 + dir) && visualGame.get(sqOf(f0 + df, r0 + dir))) add(f0 + df, r0 + dir);
          });
          break;
        }
      }
      return targets;
    }

    function clearPremoves() {
      premoveQueue = [];
      syncVisualGame();
      renderBoard();
    }

    // =================== GIẢI ĐỐ CỜ ===================
    const PUZZLE_RAW = [["rnbqkb2/p2p3r/1pp1p1p1/8/P1P2Q1p/1P1PPN1P/R4PPR/1N2KB2 w q - 0 1","f4f6 d8f6",400,"capture"],["r1bqkb2/pp1ppp1p/n1p2n2/8/2P3rQ/P2P4/1P2PPPP/RNB1KBNR w KQq - 0 1","c1e3 g4h4",400,"capture"],["rnb2k1r/pp1pbppp/4pn2/q1p5/7P/N2PP1P1/PPPQ1P1R/R1B1KBN1 b Q - 0 1","a5b5 a3b5",400,"capture"],["rnb2rk1/1p1p1ppq/2p1pn2/p3NP1p/4P3/2QB4/P1PPK1PP/R1B4R b - - 0 1","h7g6 f5g6",400,"capture"],["rnb1k1r1/4pp1p/pp5b/2p2qp1/4p3/1PP2NP1/P3P1BP/RNBQ1KR w q - 0 1","d1d3 e4d3",400,"capture"],["r1b3r1/pp2kppp/n3pn2/1p6/q3P3/P1QP4/2P2PPP/R1BK2NR w - - 0 1","c3a5 a4a5",400,"capture"],["rnb1k1nr/1ppp1ppp/p3p3/8/2P5/1Pq1P2N/P2B1PPP/R2QKB1R b KQkq - 0 1","e8d8 d2c3",400,"capture"],["r1bq1bnr/pppk2p1/2n1p2p/1N1pQ3/8/4P3/PPPP1PPP/R1B1KBNR w KQ - 0 1","g2g4 c6e5",400,"capture"],["2k4r/6p1/r3p1Pn/pqp5/N3P1b1/bP4P1/P4PK1/1Q4RB b - - 0 1","b5d3 b1d3",400,"capture"],["rnq1k3/1p6/2pb1pp1/1P3p2/P1p5/7N/R2PPP2/1Q2KB1R w Kq - 0 1","b1d3 c4d3",400,"capture"],["rnb3nr/p2pkp1p/2p3p1/1p2P3/PP5q/3P4/2PBP1PP/Q2K1BNR w - - 0 1","a1d4 h4d4",400,"capture"],["1n1q1kn1/1pp1pp1r/1pbp2pb/7p/1PPBN3/r2P2PB/P3PP1P/RQ3RK1 b - - 0 1","d8c8 h3c8",400,"capture"],["r3k1n1/8/n4qpr/p1pQ3p/p1P1PB1R/5KP1/PPR5/5B2 b - - 0 1","f6g7 d5a8",400,"check"],["1r2kb1r/1bp1pp2/p1n2np1/1p5p/3p1B1P/qP1P1NP1/R1P1PP2/A3KBR1 w k - 0 1","a2b2 a3a1",400,"check"],["rn3bnr/1ppkppp1/4b3/p1R4p/P2p1q2/1P1P3P/2P1P1P1/1NBQKBNR b K - 0 1","b7b5 c1f4",400,"capture"],["1n1qkb1r/rp1b2p1/3ppn2/p1pP1p1p/B1PQ3P/P3P1P1/1P3P2/RNB1K1NR w KQ - 0 1","a4b3 c5d4",400,"capture"],["1r2kb1r/1q1nppp1/2p1b3/p3P2p/2PP3P/P3K1P1/1Q6/RNB2BNR w k - 0 1","c1d2 b7b2",400,"capture"],["2b5/r1b3rk/p3pp1n/P1p5/1pP1PqpP/3N2Q1/1P1N2BP/2BK3R b - - 0 1","g7f7 d3f4",400,"capture"],["rn1qkbnr/2p5/p2p3p/1P1Qpppb/3P1B2/5P2/PPNKP1PP/R4BNR w kq - 0 1","d5e4 f5e4",400,"capture"],["r1q1kbr1/pbp1p1p1/2n1Pn2/1B1pQp2/3P3B/2P5/PP3PPP/RN2K1NR b KQq - 0 1","c8d7 e6d7",400,"check"],["r1b1kb1r/p1pqpppp/np1p3n/1Q6/1P2PB2/3P4/P1P2PPP/RN2KBNR w KQkq - 0 1","g2g3 d7b5",400,"capture"],["r1bq1b1r/2ppk1pp/p1n1pp1n/1p6/8/1QPPPN2/PP1NKPPP/R1B2B1R w - - 0 1","b3c4 b5c4",400,"capture"],["rn3b1r/p1pq2k1/4b3/Pp1p1Ppp/3Pp3/1P2K2B/2P1P2P/RN3QNR w - - 0 1","f1f4 g5f4",400,"check"],["rn2k2r/p7/1p1qpppb/1N1p3p/3PP3/2P2PP1/4Q2P/R3K1NR b kq - 0 1","e8g8 b5d6",400,"capture"],["r1b3nr/n1p1qk2/5p1p/ppPP2p1/3PQ3/4B1PP/P1K2P1R/R4BN1 w - - 0 1","e3c1 e7e4",400,"check"],["rn2k3/p2pn3/2p3p1/1b2p1Q1/1Pq4P/6P1/3K1P2/RR6 b q - 0 1","c4f4 g3f4",400,"capture"],["2bq1kn1/r1pp2b1/2n1p3/6P1/3r1P2/1p2B3/PPQ1PKP1/R4BN1 w - - 0 1","e3d2 b3c2",400,"capture"],["r1b2br1/1p2pp2/1k3n1p/p2p2p1/3q2P1/BPPB1P1P/PK6/RN1Q2NR b - - 0 1","c8f5 c3d4",400,"capture"],["1nb3r1/1p3p2/k1p1p1p1/P1b5/5P1p/1P2P2P/R2PQ1N1/q1B1K1R1 b - - 0 1","a6a7 a2a1",400,"capture"],["1rbqkb1r/3p4/pp3n2/2p1pPN1/P1P3Qp/1P1P2PN/3B1P1P/R3KBR1 w Qk - 0 1","d2c3 f6g4",400,"capture"],["1nb1k1nr/1p1p1pp1/r2b4/p1pP3p/q1P1QP1P/NP2P2R/P3N1P1/R1BK1B2 b - - 0 1","e8d8 b3a4",400,"capture"],["3k1b2/2q4p/3p1n1n/r3pp1P/P1P5/2QPPB2/4KP2/RN4r1 b - - 0 1","c7b7 f3b7",400,"capture"],["rnb1k1r1/1p1pn1pp/2pbp3/p1q2p2/P7/2PP3N/1P1NPPPP/R1BQKB1R b Qq - 0 1","c5e3 f2e3",400,"capture"],["rn6/1p2k2p/1qp3rn/p2pP1p1/5pb1/PBPQ4/P2P2K1/RNB3NR w - - 0 1","d3g3 f4g3",400,"capture"],["1nb2k1r/rp1qbp2/p1pp4/4p1pp/Q1B5/4P2P/PPPPKPP1/RNB2RN1 b - - 0 1","d7g4 h3g4",400,"capture"],["rnb1k1nr/2qpb2p/pp2pp2/6p1/6P1/N2PP2B/PP1PQP1P/1RB1K2R b kq - 0 1","c7f4 e3f4",400,"capture"],["rn3b2/p1pkpppr/1p3n2/3p3p/P1b4P/1qN1P1PB/2PP1P1R/R1BQK1N1 b Q - 0 1","d7e8 c2b3",400,"capture"],["1n1k1qr1/2pb4/1p3np1/pNr1p2p/4p2P/P4PK1/1P2B2R/R2QB1N1 w - - 0 1","d1d6 c7d6",400,"capture"],["r1bk1b2/pp2pppr/2qp1n1p/5Q2/4P3/2P3P1/PP1P1P1P/RNB1K1NR w KQ - 0 1","f2f4 c8f5",400,"capture"],["rnk2bn1/1ppr4/p2p2pp/3N4/1P1qPp1P/3P1P2/P1PK4/B2RQ1NR b - - 0 1","d4c5 b4c5",400,"capture"],["r3k3/3n1pr1/1pb2b1n/p1pq3p/P1P1p1pP/RP2P1P1/NBQP3R/4K1NB b - - 0 1","f6g5 c4d5",400,"capture"],["rnbqkbnr/pp3pp1/2ppp3/8/2NP2p1/P7/1PP1PP1P/RNBQKB1R b KQkq - 0 1","d8g5 c1g5",400,"capture"],["1r1qkbr1/1pp1p3/n2p1pp1/p6p/2P2Pb1/PP2PnP1/1BQPK3/RN4RB w - - 0 1","b2d4 f3d4",400,"check"],["r1bk4/pp1n1r2/2p1p3/P2p2q1/3P1P2/1PR1QK2/3NP2P/5BNR b - - 0 1","g5g4 f3g4",400,"capture"],["rnn2B1r/p2k3p/b1p4P/P3q1p1/R1Pp4/1P3RP1/4BK2/3Q2N1 b - - 0 1","e5d5 c4d5",400,"capture"],["5nrr/5bk1/1p2pnpb/pq5p/1P2pP2/P1P1Q1PP/3B1K2/1RNB2R1 w - - 0 1","e3c5 b6c5",400,"capture"],["rnb1q2r/4k1bp/1p3ppn/p1p5/2PpPKP1/PP1P4/4N2P/RNBQ1B1R b - c3 0 1","e8a4 b3a4",400,"capture"],["r1bq1bn1/2pk2p1/p1n1p2r/3p1p1P/Q2P1B2/5P2/PPP1P2P/RN2KBNR w KQ - 0 1","a4c4 d5c4",400,"capture"],["rn1qkbnr/pb2pp1p/2p5/3p2p1/1P6/P2BPQ3/2PP1PPP/RNB1K1NR w KQkq - 0 1","f3e4 d5e4",400,"capture"],["rnb1k2r/ppppbpp1/8/4q2p/8/2P1P2K/PP1P1n1P/RNBQ1BNR w kq - 0 1","h3g2 f2d1",400,"capture"],["rn1qk1nr/p2bpp2/1ppp2p1/3Q4/4Pb2/2P5/PP1P1P1P/RNB1KBNR w KQkq - 0 1","f1e2 c6d5",400,"capture"],["1n4kr/3n4/rp1q1p2/p1b4p/P1bpPP2/3N2PN/1PP4P/RK1Q3R b - - 0 1","d6d5 e4d5",400,"capture"],["2r1kbnr/p3pp2/n1pp4/q5p1/R5Pp/2P1PP1N/1P1P1K1P/1NBQ3R b k - 0 1","c8c7 a4a5",400,"capture"],["r4k1r/p2p3p/n4p2/N1P1P1p1/2P3n1/P3P3/1q1B1P1P/R2QK1NR w KQ - 0 1","d1c2 b2c2",400,"capture"],["1n3b2/r1qkpp2/2pp1n1r/1p3P1p/pP1P4/P1Q1PBPK/2P4R/RNB3N1 b - - 0 1","c7a5 b4a5",400,"capture"],["rnbq1b1r/ppppnk2/5ppp/4p3/Q6P/N1P2N2/PP1PPPP1/R1B1KBR1 w Q - 0 1","a4d4 e5d4",400,"capture"],["2r5/3kp1p1/3p3n/pP6/Pp1qP2p/6P1/1P4KP/RBB5 w - - 0 1","g3h4 c8c1",400,"capture"],["1nbqkr2/1p1p2pp/7n/r1p1Np1P/2P1P3/8/N2PKPP1/RQ3B1R b - - 0 1","d8h4 h1h4",400,"capture"],["1r2k1nr/3b1nb1/qppp1pp1/4p2p/p2P3P/N1P1PP1N/PP4PR/R1BQKB2 b k - 0 1","e5e4 f1a6",400,"capture"],["r1b1k1n1/pp2bpp1/n4r2/3qp3/P1p5/2N2BP1/1PPP3P/R1BQ1KNR b q - 0 1","e8d7 c3d5",400,"capture"]];
    const PUZZLE_TAGS = { mate: 'Chiếu hết', fork: 'Đòn đôi', check: 'Chiếu để thắng quân', capture: 'Thắng quân', quiet: 'Nước đi lặng' };
    const PUZZLE_TIERS = {
      easy:   { name: 'Dễ',         lo: 0,      hi: 450 },
      mid:    { name: 'Trung bình', lo: 450, hi: 750 },
      hard:   { name: 'Khó',        lo: 750, hi: 1100 },
      expert: { name: 'Rất khó',    lo: 1100, hi: 4000 }
    };
    const PUZZLE_KEY = 'chessbot_puzzle_v2';
    const PUZZLE_IMPORT_KEY = 'chessbot_puzzle_import_v1';

    let puzzleMode = false, currentPuzzle = null, puzzleLine = null, puzzleStep = 0, puzzleToken = 0;
    let puzzleBusy = false, puzzleDone = false, puzzleMistakes = 0, puzzleHintLevel = 0, puzzleRated = false;
    let puzzleKind = 'free', puzzleLevel = 'ordered';
    let hintSquares = [], orderList = [], orderIdx = 0;
    let rushSeconds = 60, rushLeft = 0, rushScore = 0, rushStrikes = 0, rushTimer = null, rushActive = false, rushSeen = new Set();
    let puzzleState = { rating: 800, solved: 0, streak: 0, best: 0, rush60: 0, rush300: 0, freeBest: 0, seen: [] };
    let importedPuzzles = [], puzzlePool = [], freeSeen = new Set();
    try { Object.assign(puzzleState, JSON.parse(localStorage.getItem(PUZZLE_KEY) || '{}')); } catch (e) {}
    try { importedPuzzles = JSON.parse(localStorage.getItem(PUZZLE_IMPORT_KEY) || '[]'); } catch (e) { importedPuzzles = []; }
    freeSeen = new Set(puzzleState.seen || []);

    function savePuzzleState() {
      puzzleState.seen = Array.from(freeSeen).slice(-3000);
      try { localStorage.setItem(PUZZLE_KEY, JSON.stringify(puzzleState)); } catch (e) {}
    }
    function buildPuzzlePool() {
      const own = PUZZLE_RAW.map((r, i) => ({ type: 'line', id: 'b' + i, fen: r[0], moves: r[1].split(' '), rating: r[2], tag: r[3] }));
      const extra = importedPuzzles.map(p => ({ type: 'line', id: 'l' + p.id, fen: p.fen, moves: p.moves, rating: p.rating, tag: '' }));
      puzzlePool = own.concat(extra).sort((a, b) => a.rating - b.rating);
    }
    buildPuzzlePool();

    function normalizePuzzleFen(f) {
      const t = f.trim().split(/\s+/);
      if (t.length === 4) return t.join(' ') + ' 0 1';
      return t.join(' ');
    }
    function puzzleIsValid(p) {
      try {
        const g = new Chess();
        if (!g.load(normalizePuzzleFen(p.fen))) return false;
        for (const u of p.moves) {
          if (!g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' })) return false;
        }
        return true;
      } catch (e) { return false; }
    }
    function pickPuzzle(lo, hi, seen) {
      let a = lo, b = hi;
      for (let i = 0; i < 6; i++) {
        const c = puzzlePool.filter(p => p.rating >= a && p.rating <= b && !seen.has(p.id));
        if (c.length) return c[Math.floor(Math.random() * c.length)];
        a = Math.max(0, a - 150); b += 150;
      }
      const c = puzzlePool.filter(p => p.rating >= lo && p.rating <= hi);
      const pool = c.length ? c : puzzlePool;
      if (seen === freeSeen) pool.forEach(p => freeSeen.delete(p.id));
      return pool[Math.floor(Math.random() * pool.length)];
    }
    function choosePuzzle() {
      for (let tries = 0; tries < 30; tries++) {
        let p;
        const seen = puzzleKind === 'rush' ? rushSeen : freeSeen;
        if (puzzleKind === 'rush') {
          const t = Math.min(2200, 400 + 45 * rushScore);
          p = pickPuzzle(t - 100, t + 100, rushSeen);
        } else if (puzzleLevel === 'ordered') {
          if (orderIdx >= orderList.length) return null;
          p = orderList[orderIdx++];
        } else if (puzzleLevel === 'adaptive') {
          p = pickPuzzle(puzzleState.rating - 120, puzzleState.rating + 120, freeSeen);
        } else {
          const t = PUZZLE_TIERS[puzzleLevel];
          p = pickPuzzle(t.lo, t.hi, freeSeen);
        }
        if (puzzleIsValid(p)) return p;
        seen.add(p.id);
      }
      return null;
    }

    function colorName(c) { return c === 'w' ? 'Trắng' : 'Đen'; }
    function setPuzzleMsg(text, kind) {
      const el = $('pz-msg');
      el.innerText = text;
      el.className = 'pz-msg' + (kind ? ' ' + kind : '');
    }
    function fmtClock(s) { s = Math.max(0, s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    function updateRushUi() {
      const c = $('pz-clock');
      c.innerText = fmtClock(rushLeft);
      c.classList.toggle('low', rushLeft <= 10);
      $('pz-score').innerText = rushScore;
      $('pz-strikes').innerText = '✖'.repeat(rushStrikes) + '○'.repeat(Math.max(0, 3 - rushStrikes));
    }
    function updatePuzzleStats() {
      if (puzzleKind === 'rush') {
        $('pz-title').innerText = `⏱ Puzzle Rush ${rushSeconds / 60} phút`;
        $('pz-sub').innerText = 'Càng giải nhiều càng tốt, tối đa 3 lỗi. Bài sẽ khó dần.';
        $('pz-stats').innerText = `Kỷ lục: ${rushSeconds === 60 ? puzzleState.rush60 : puzzleState.rush300}`;
      } else {
        const lv = puzzleLevel === 'ordered' ? 'Từ dễ đến khó' : puzzleLevel === 'adaptive' ? 'Tự động theo rating' : PUZZLE_TIERS[puzzleLevel].name;
        $('pz-title').innerText = '🧩 Không giới hạn thời gian';
        $('pz-sub').innerText = `Mức: ${lv} · Sai 3 lần là thua · Rating đố: ${puzzleState.rating}`;
        $('pz-stats').innerText = `Tổng đã giải: ${puzzleState.solved} · Kỷ lục một lượt: ${puzzleState.freeBest || 0} bài`;
      }
    }

    function openPuzzleMenu() {
      $('pz-menu-rating').innerText = `Rating đố của bạn: ${puzzleState.rating} · Đã giải: ${puzzleState.solved} · Kho: ${puzzlePool.length} bài`;
      const box = $('puzzle-sets');
      box.innerHTML = '';
      const addRow = (html, btnText, onclick) => {
        const row = document.createElement('div');
        row.className = 'pz-set';
        const left = document.createElement('div');
        left.innerHTML = html;
        const btn = document.createElement('button');
        btn.className = 'ob'; btn.innerText = btnText; btn.onclick = onclick;
        row.appendChild(left); row.appendChild(btn);
        box.appendChild(row);
      };
      addRow(`<b>⏱ 1 phút</b><br><small>Puzzle Rush · tối đa 3 lỗi · kỷ lục: ${puzzleState.rush60}</small>`, 'Chơi', () => startRush(60));
      addRow(`<b>⏱ 5 phút</b><br><small>Puzzle Rush · tối đa 3 lỗi · kỷ lục: ${puzzleState.rush300}</small>`, 'Chơi', () => startRush(300));
      const opts = [['ordered', 'Từ dễ đến khó'], ['adaptive', 'Tự động theo rating của bạn']]
        .concat(Object.keys(PUZZLE_TIERS).map(k => [k, `${PUZZLE_TIERS[k].name}`]));
      addRow(`<b>∞ Không giới hạn thời gian</b><br><small>Sai 3 lần là thua · có gợi ý · kỷ lục: ${puzzleState.freeBest || 0} bài</small><br>` +
        `<select id="pz-level" style="margin-top:6px;">${opts.map(o => `<option value="${o[0]}" ${o[0] === puzzleLevel ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`,
        'Chơi', () => startPuzzleFree($('pz-level').value));
      $('puzzle-menu').style.display = 'flex';
    }
    function closePuzzleMenu() { $('puzzle-menu').style.display = 'none'; }
    function resetPuzzleProgress() {
      if (!confirm('Đặt lại rating, kỷ lục và tiến độ giải đố?')) return;
      puzzleState = { rating: 800, solved: 0, streak: 0, best: 0, rush60: 0, rush300: 0, freeBest: 0, seen: [] };
      freeSeen = new Set();
      savePuzzleState();
      openPuzzleMenu();
    }

    function importLichessCsv(file) {
      if (!file) return;
      const status = $('puzzle-import-status');
      status.innerText = 'Đang đọc file...';
      const reader = new FileReader();
      reader.onload = () => {
        const out = [];
        for (const line of String(reader.result).split(/\r?\n/)) {
          const c = line.split(',');
          if (c.length < 4) continue;
          const fen = c[1], mv = (c[2] || '').trim();
          if (!fen || fen.indexOf('/') < 0 || !mv) continue;
          const moves = mv.split(' ');
          if (moves.length < 2 || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(moves[0])) continue;
          out.push({ id: c[0], fen, moves, rating: parseInt(c[3]) || 0 });
          if (out.length >= 3000) break;
        }
        if (!out.length) { status.innerText = '❌ Không đọc được bài đố nào.'; return; }
        importedPuzzles = out;
        try { localStorage.setItem(PUZZLE_IMPORT_KEY, JSON.stringify(out)); } catch (e) {}
        buildPuzzlePool();
        status.innerText = `✅ Đã nhập ${out.length} bài. Kho đố hiện có ${puzzlePool.length} bài.`;
        openPuzzleMenu();
      };
      reader.onerror = () => { status.innerText = '❌ Không đọc được file.'; };
      reader.readAsText(file.slice(0, 6 * 1024 * 1024));
    }

    function startPuzzleFree(level) {
      puzzleKind = 'free';
      puzzleLevel = level || 'ordered';
      closePuzzleMenu();
      stopRush();
      rushScore = 0; rushStrikes = 0; rushSeen = new Set();
      orderIdx = 0;
      orderList = puzzlePool.map(p => ({ p, k: p.rating + Math.random() * 60 })).sort((a, b) => a.k - b.k).map(x => x.p);
      const p = choosePuzzle();
      if (!p) { showToast('Không tìm được bài đố hợp lệ'); return; }
      rushActive = true;
      loadPuzzleToBoard(p);
      updateRushUi();
    }
    function startRush(sec) {
      puzzleKind = 'rush';
      closePuzzleMenu();
      stopRush();
      rushSeconds = sec; rushLeft = sec; rushScore = 0; rushStrikes = 0; rushSeen = new Set();
      const p = choosePuzzle();
      if (!p) { showToast('Không tìm được bài đố hợp lệ'); return; }
      rushActive = true;
      loadPuzzleToBoard(p);
      updateRushUi();
      rushTimer = setInterval(() => {
        rushLeft--;
        updateRushUi();
        if (rushLeft <= 0) endRush('Hết giờ!');
      }, 1000);
    }
    function stopRush() { clearInterval(rushTimer); rushTimer = null; rushActive = false; }
    function rushNext() {
      if (!rushActive) return;
      const p = choosePuzzle();
      if (!p) { endRush('Hết bài đố!'); return; }
      loadPuzzleToBoard(p);
    }
    function endRush(reason) {
      if (!rushActive) return;
      stopRush();
      puzzleBusy = true; puzzleDone = true;
      const key = puzzleKind === 'rush' ? (rushSeconds === 60 ? 'rush60' : 'rush300') : 'freeBest';
      const isBest = rushScore > (puzzleState[key] || 0);
      if (isBest) puzzleState[key] = rushScore;
      savePuzzleState();
      $('rr-title').innerText = reason;
      $('rr-score').innerText = rushScore;
      const modeName = puzzleKind === 'rush' ? `Puzzle Rush ${rushSeconds / 60} phút` : 'Không giới hạn thời gian';
      $('rr-body').innerHTML = `${modeName} · Lỗi: ${rushStrikes}/3<br>` +
        (isBest && rushScore > 0 ? '🏆 Kỷ lục mới!' : `Kỷ lục: ${puzzleState[key] || 0}`);
      $('rush-result').style.display = 'flex';
    }
    function rushAgain() {
      $('rush-result').style.display = 'none';
      if (puzzleKind === 'rush') startRush(rushSeconds); else startPuzzleFree(puzzleLevel);
    }
    function rushToMenu() { $('rush-result').style.display = 'none'; leavePuzzleUi(); backToLobby(); openPuzzleMenu(); }

    function loadPuzzleToBoard(p, keepRated = false) {
      initAudioContext();
      closeOnline();
      clearInterval(timerInterval);
      puzzleToken++;
      game.load(normalizePuzzleFen(p.fen));

      puzzleMode = true; currentPuzzle = p;
      puzzleBusy = true; puzzleDone = false; puzzleMistakes = 0; puzzleHintLevel = 0; puzzleStep = 0;
      if (!keepRated) puzzleRated = false;
      puzzleLine = p.moves.slice(1);
      playerColor = game.turn() === 'w' ? 'b' : 'w';
      boardOrientation = playerColor;

      initialTime = 0; playerTimeLeft = 0; botTimeLeft = 0; tenSecondsPlayed = false;
      historyPositions = [];
      redSquares.clear(); arrows = []; premoveQueue = [];
      isReviewMode = false; cancelAnalysis(); gameFinished = false;
      gameTerminationReason = 'Giải đố';
      hideResignPopup();

      document.body.classList.add('puzzle-mode');
      $('bot-display-name').innerText = '🧩 Đố cờ';
      $('bot-badge').style.display = 'none';
      $('win-modal').style.display = 'none';
      $('live-moves-container').style.display = 'none';
      $('review-content-container').style.display = 'none';
      $('puzzle-panel').style.display = 'flex';
      hintSquares = [];
      $('pz-rush').style.display = 'flex';
      $('pz-time-col').style.display = puzzleKind === 'rush' ? 'block' : 'none';
      $('pz-btns-free').style.display = puzzleKind === 'rush' ? 'none' : 'flex';
      $('pz-btns-rush').style.display = puzzleKind === 'rush' ? 'flex' : 'none';
      $('lobby-screen').style.display = 'none';
      $('game-screen').style.display = 'flex';

      syncVisualGame();
      selectedSquare = null; lastMove = null;
      historyPositions.push({ fen: game.fen(), san: 'Start', move: null, quality: null, evalScore: 0, bestMoveSan: null, by: null });
      currentStepIndex = 0;

      updateClockDisplay(); renderBoard(); updateCapturedPieces(); updateLiveMovesSidebar();
      updatePuzzleStats();
      setPuzzleMsg('Đối thủ vừa đi một nước...', '');

      const tok = puzzleToken, first = p.moves[0];
      setTimeout(() => {
        if (tok !== puzzleToken || !puzzleMode) return;
        applyBotMove(first.slice(0, 2), first.slice(2, 4), first[4] || 'q');
      }, puzzleKind === 'rush' ? 350 : 700);
    }

    function puzzleAfterOpponentMove() {
      syncVisualGame();
      renderBoard();
      if (puzzleDone) return;
      puzzleBusy = false;
      if (game.game_over()) { setPuzzleMsg('Ván cờ đã kết thúc.', ''); return; }
      setPuzzleMsg(`Lượt ${colorName(playerColor)} — tìm nước đi tốt nhất.`, '');
    }

    function applyPuzzleRating(success) {
      if (puzzleKind !== 'free' || puzzleRated || !currentPuzzle) return 0;
      puzzleRated = true;
      const exp = 1 / (1 + Math.pow(10, (currentPuzzle.rating - puzzleState.rating) / 400));
      const before = puzzleState.rating;
      puzzleState.rating = Math.max(100, Math.min(3000, Math.round(before + 32 * ((success ? 1 : 0) - exp))));
      return puzzleState.rating - before;
    }

    function puzzleAfterPlayerMove(move) {
      const exp = puzzleLine[puzzleStep];
      const matches = exp && move.from === exp.slice(0, 2) && move.to === exp.slice(2, 4) &&
                      (exp.length < 5 || (move.promotion || '') === exp[4]);
      const ok = matches || game.in_checkmate();
      puzzleBusy = true;
      hintSquares = [];
      const tok = puzzleToken;

      if (!ok) { puzzleFail('❌ Sai rồi! Mất 1 lỗi, qua bài mới.'); return; }

      const finishedByMate = game.in_checkmate();
      puzzleStep++;
      if (finishedByMate || puzzleStep >= puzzleLine.length) { puzzleSolved(); return; }

      const r = puzzleLine[puzzleStep];
      puzzleStep++;
      setPuzzleMsg('✅ Đúng rồi! Đối thủ đáp lại...', 'good');
      setTimeout(() => {
        if (tok !== puzzleToken || !puzzleMode) return;
        applyBotMove(r.slice(0, 2), r.slice(2, 4), r[4] || 'q');
      }, puzzleKind === 'rush' ? 250 : 500);
    }

    function puzzleFail(msg) {
      const tok = puzzleToken;
      puzzleBusy = true; puzzleDone = true;
      puzzleMistakes++;
      rushStrikes++;
      hintSquares = [];
      updateRushUi();
      playSound('illegal');
      if (puzzleKind === 'free' && currentPuzzle) {
        applyPuzzleRating(false);
        freeSeen.add(currentPuzzle.id);
        savePuzzleState();
        updatePuzzleStats();
      }
      setPuzzleMsg(msg, 'bad');
      renderBoard();
      if (rushStrikes >= 3) {
        setTimeout(() => { if (tok === puzzleToken) endRush(puzzleKind === 'rush' ? 'Đủ 3 lỗi!' : 'Thua! Đủ 3 lỗi'); }, 700);
      } else {
        setTimeout(() => { if (tok === puzzleToken && rushActive) rushNext(); }, 1000);
      }
    }

    function puzzleSolved() {
      puzzleDone = true;
      const tok = puzzleToken;
      playSound('promote');
      if (puzzleKind === 'rush') {
        puzzleBusy = true;
        rushScore++;
        updateRushUi();
        setPuzzleMsg('✅ Đúng!', 'good');
        setTimeout(() => { if (tok === puzzleToken && rushActive) rushNext(); }, 450);
        return;
      }
      puzzleBusy = false;
      rushScore++;
      updateRushUi();
      const clean = puzzleMistakes === 0 && puzzleHintLevel === 0;
      const diff = clean ? applyPuzzleRating(true) : 0;
      puzzleState.solved++;
      freeSeen.add(currentPuzzle.id);
      savePuzzleState();
      updatePuzzleStats();
      const tag = PUZZLE_TAGS[currentPuzzle.tag] ? ` Chủ đề: ${PUZZLE_TAGS[currentPuzzle.tag]}.` : '';
      setPuzzleMsg((clean ? `🎉 Chính xác! Rating đố: ${puzzleState.rating} (${diff >= 0 ? '+' : ''}${diff}).`
                          : '✅ Đã giải xong (có dùng gợi ý nên không được cộng rating).') +
                   ` Bài này khoảng ${currentPuzzle.rating}.${tag} Bấm "Bài tiếp".`, 'good');
    }

    function puzzleHint() {
      if (!puzzleMode || puzzleKind !== 'free' || puzzleBusy || puzzleDone || game.turn() !== playerColor) return;
      const exp = puzzleLine[puzzleStep];
      if (!exp) return;
      const from = exp.slice(0, 2);
      puzzleHintLevel++;
      applyPuzzleRating(false);
      savePuzzleState();
      updatePuzzleStats();
      selectedSquare = null;
      if (puzzleHintLevel === 1) {
        hintSquares = [from];
        renderBoard();
        setPuzzleMsg(`💡 Hãy để ý quân ở ô ${from} (ô tô xanh).`, 'hint');
      } else {
        hintSquares = [from, exp.slice(2, 4)];
        renderBoard();
        const tmp = new Chess(game.fen());
        const mv = tmp.move({ from, to: exp.slice(2, 4), promotion: exp[4] || 'q' });
        setPuzzleMsg(`💡 Nước đi cần tìm: ${mv ? mv.san : exp}`, 'hint');
      }
    }

    function nextPuzzle() {
      if (!puzzleMode || puzzleKind !== 'free' || !rushActive) return;
      if (!puzzleDone) { puzzleFail('⏭ Bỏ qua bài — mất 1 lỗi.'); return; }
      rushNext();
    }

    function leavePuzzleUi() {
      stopRush();
      puzzleToken++;
      puzzleMode = false; currentPuzzle = null; puzzleBusy = false; hintSquares = [];
      document.body.classList.remove('puzzle-mode');
      $('puzzle-panel').style.display = 'none';
      $('live-moves-container').style.display = 'flex';
      $('bot-badge').style.display = '';
    }
    function exitPuzzle() {
      leavePuzzleUi();
      backToLobby();
    }
    // =================== HẾT PHẦN GIẢI ĐỐ ===================

    // =================== CHƠI ONLINE (PEERJS VỚI MÃ PHÒNG 6 SỐ) ===================
    let onlineMode = false;
    let onlineOppName = 'Bạn bè';
    let onlineIsHost = false;
    let peerInstance = null;
    let peerConn = null;
    let currentRoomCode = null;
    let myRematch = false, oppRematch = false;
    let gameFinished = false;

    // Máy chủ hỗ trợ kết nối. STUN miễn phí đủ cho wifi/mạng nhà.
    // Mạng 4G/5G thường chặn kết nối trực tiếp -> cần thêm 1 máy chủ TURN (bỏ // và điền thông tin):
    const ICE_SERVERS = [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' }
      // , { urls: 'turn:TEN-MAY-CHU:443?transport=tcp', username: 'USER', credential: 'PASS' }
    ];

    function $(id) { return document.getElementById(id); }

    function showToast(text, ms = 3500) {
      const t = $('online-toast');
      t.innerText = text;
      t.style.display = 'block';
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => { t.style.display = 'none'; }, ms);
    }
    function setOnlineStatus(text) { $('online-status').innerText = text; }

    function openOnlineModal() { $('online-modal').style.display = 'flex'; }
    function closeOnlineModal() { $('online-modal').style.display = 'none'; }
    function switchOnlineTab(which) {
      $('panel-host').style.display = which === 'host' ? 'block' : 'none';
      $('panel-join').style.display = which === 'join' ? 'block' : 'none';
      $('tab-host').classList.toggle('active', which === 'host');
      $('tab-join').classList.toggle('active', which === 'join');
    }
    function copyRoomCode() {
      if (!currentRoomCode) return;
      try { navigator.clipboard.writeText(currentRoomCode); } catch (e) {}
      showToast('Đã sao chép mã phòng: ' + currentRoomCode);
    }

    function closeOnline() {
      try { if (peerConn) { peerConn.close(); } } catch (e) {}
      try { if (peerInstance) { peerInstance.destroy(); } } catch (e) {}
      peerConn = null; peerInstance = null;
      onlineMode = false;
      currentRoomCode = null;
      myRematch = oppRematch = false;
      clearChat();
    }

    function sendOnline(obj) {
      if (peerConn && peerConn.open) {
        peerConn.send(JSON.stringify(obj));
      }
    }

    function setupPeerConnection(conn) {
      peerConn = conn;
      conn.on('open', () => {
        setOnlineStatus('✅ Đã kết nối với đối thủ!');
        sendOnline({ type: 'hello', name: ($('online-name').value || 'Player').trim().slice(0, 16) });
      });

      conn.on('data', (data) => {
        let msg;
        try { msg = typeof data === 'string' ? JSON.parse(data) : data; } catch(err) { return; }
        handleOnlineMessage(msg);
      });

      conn.on('close', () => {
        if (onlineMode && !gameFinished) showToast('⚠️ Đối thủ đã rời phòng');
        else if (!onlineMode) setOnlineStatus('Kết nối đã đóng.');
      });

      conn.on('error', (err) => {
        setOnlineStatus('Lỗi kết nối: ' + err.message);
      });
    }

    // ===== RELAY (chơi mọi mạng: wifi, 4G/5G, ở xa; web <-> .exe) =====
    // Nếu có địa chỉ máy chủ relay thì nước đi đi qua máy chủ (không cần WebRTC/TURN).
    // Có thể đặt sẵn địa chỉ ở đây, hoặc gõ vào ô "Máy chủ relay" trong bảng "Chơi với bạn".
    const RELAY_URL = '';
    const RELAY_LS_KEY = 'chessbot_relay_url';
    let sameOriginRelay = null;

    try { const saved = localStorage.getItem(RELAY_LS_KEY); if (saved && $('relay-url')) $('relay-url').value = saved; } catch (e) {}
    // Nếu trang web được phục vụ từ chính máy chủ relay thì tự dùng luôn
    if (/^https?:$/.test(location.protocol)) {
      fetch('health').then(r => r.json()).then(j => { if (j && j.relay) sameOriginRelay = location.origin; }).catch(() => {});
    }

    function getRelayBase() {
      let v = ($('relay-url') ? $('relay-url').value : '').trim() || RELAY_URL || sameOriginRelay || '';
      if (!v) return '';
      if (!/^https?:\/\//i.test(v)) v = (/^(localhost|127\.|192\.168\.|10\.)/.test(v) ? 'http://' : 'https://') + v;
      try { new URL(v); } catch (e) { return ''; }
      try { if ($('relay-url') && $('relay-url').value.trim()) localStorage.setItem(RELAY_LS_KEY, $('relay-url').value.trim()); } catch (e) {}
      return v.replace(/\/+$/, '');
    }

    // Kết nối relay trông giống kết nối PeerJS (open/send/close/on) để dùng chung phần còn lại
    function createRelayConn(base, code, role) {
      const handlers = {};
      const emit = (ev, arg) => (handlers[ev] || []).forEach(f => { try { f(arg); } catch (e) { console.error(e); } });
      const conn = {
        open: false, _closed: false, _q: Promise.resolve(),
        on(ev, fn) { (handlers[ev] = handlers[ev] || []).push(fn); },
        send(str) {
          if (conn._closed) return;
          conn._q = conn._q.then(() => fetch(base + '/r/' + code + '/send?role=' + role, {
            method: 'POST', body: str, headers: { 'Content-Type': 'text/plain' }, keepalive: true
          }).then(r => { if (!r.ok) throw new Error('send ' + r.status); })
            .catch(() => { if (!conn._closed) emit('error', { message: 'mất kết nối tới máy chủ relay' }); }));
        },
        close() { conn._closed = true; conn.open = false; try { es.close(); } catch (e) {} }
      };
      const es = new EventSource(base + '/r/' + code + '/events?role=' + role);
      es.onmessage = (e) => {
        let msg; try { msg = JSON.parse(e.data); } catch (err) { return; }
        if (msg && msg.type === '__peer') {
          if (msg.state === 'joined') { conn.open = true; emit('open'); }
          else if (msg.state === 'left') { conn.open = false; emit('close'); }
          return;
        }
        emit('data', e.data);
      };
      es.onerror = () => {
        if (conn._closed) return;
        const wasOpen = conn.open;
        conn._closed = true; conn.open = false;
        try { es.close(); } catch (e) {}
        if (wasOpen) emit('close'); else emit('error', { message: 'không kết nối được máy chủ relay' });
      };
      return conn;
    }

    async function relayRoomExists(base, code) {
      const r = await fetch(base + '/r/' + code + '/exists');
      return r.json();
    }

    async function hostCreateRelayRoom(base) {
      setOnlineStatus('Đang mở phòng qua máy chủ relay...');
      let code = null;
      try {
        for (let i = 0; i < 6 && !code; i++) {
          const c = Math.floor(100000 + Math.random() * 900000).toString();
          const st = await relayRoomExists(base, c);
          if (!st.exists) code = c;
        }
      } catch (e) {
        setOnlineStatus('Không kết nối được máy chủ relay: ' + base);
        return;
      }
      if (!code) { setOnlineStatus('Không tạo được mã phòng, thử lại nhé.'); return; }
      currentRoomCode = code;
      $('host-room-id').innerText = code;
      const conn = createRelayConn(base, code, 'host');
      setupPeerConnection(conn);
      setOnlineStatus('Phòng đã tạo (qua relay)! Đang chờ bạn bè vào...');
    }

    function hostCreateRoom() {
      closeOnline();
      onlineIsHost = true;
      const relay = getRelayBase();
      if (relay) { hostCreateRelayRoom(relay); return; }

      currentRoomCode = Math.floor(100000 + Math.random() * 900000).toString();
      $('host-room-id').innerText = currentRoomCode;
      setOnlineStatus('Đang mở phòng máy chủ...');

      peerInstance = new Peer('chesstien_' + currentRoomCode, {
        config: { iceServers: ICE_SERVERS }
      });

      peerInstance.on('open', (id) => {
        setOnlineStatus('Phòng đã tạo! Đang chờ bạn bè kết nối...');
      });

      peerInstance.on('connection', (conn) => {
        // Phòng chỉ cho 1 đối thủ: từ chối người vào thứ hai
        if (peerConn && peerConn.open) { try { conn.on('open', () => conn.close()); } catch (e) {} return; }
        setupPeerConnection(conn);
      });

      peerInstance.on('error', (err) => {
        if (err.type === 'unavailable-id') {
          hostCreateRoom();
        } else {
          setOnlineStatus('Lỗi tạo phòng: ' + err.type);
        }
      });
    }

    function joinViaPeerJs(code) {
      setOnlineStatus('Đang tìm phòng ' + code + '...');
      peerInstance = new Peer({
        config: { iceServers: ICE_SERVERS }
      });

      peerInstance.on('open', () => {
        const conn = peerInstance.connect('chesstien_' + code);
        setupPeerConnection(conn);
      });

      peerInstance.on('error', (err) => {
        setOnlineStatus('Không tìm thấy phòng hoặc lỗi mạng (' + err.type + '). Nếu bạn bè dùng máy chủ relay, hãy nhập cùng địa chỉ máy chủ vào ô "Máy chủ relay".');
      });
    }

    async function joinRoomByCode() {
      const code = $('join-room-id').value.trim();
      if (!code || code.length !== 6) {
        alert('Vui lòng nhập đúng mã phòng gồm 6 số!');
        return;
      }
      closeOnline();
      onlineIsHost = false;

      const relay = getRelayBase();
      if (!relay) { joinViaPeerJs(code); return; }

      setOnlineStatus('Đang tìm phòng ' + code + ' qua máy chủ relay...');
      let st = null;
      try { st = await relayRoomExists(relay, code); }
      catch (e) { setOnlineStatus('Không kết nối được máy chủ relay: ' + relay); return; }
      if (st.exists && st.full) { setOnlineStatus('Phòng này đã đủ người.'); return; }
      if (!st.exists) { joinViaPeerJs(code); return; } // có thể phòng được tạo kiểu kết nối trực tiếp
      setupPeerConnection(createRelayConn(relay, code, 'guest'));
    }

    function handleOnlineMessage(msg) {
      switch (msg.type) {
        case 'hello':
          onlineOppName = msg.name || 'Bạn bè';
          if (onlineIsHost) {
            const pick = $('online-color').value;
            const hostColor = pick === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : pick;
            const time = parseInt($('online-time').value);
            sendOnline({ type: 'start', hostColor, time });
            beginOnlineGame(hostColor, time);
          }
          break;
        case 'start':
          beginOnlineGame(msg.hostColor === 'w' ? 'b' : 'w', msg.time);
          break;
        case 'move':
          if (!onlineMode || gameFinished || game.game_over() || game.turn() === playerColor) return;
          if (typeof msg.from !== 'string' || typeof msg.to !== 'string' ||
              !game.moves({ square: msg.from, verbose: true }).some(m => m.to === msg.to)) {
            showToast('⚠️ Nhận được nước đi không hợp lệ từ đối thủ');
            return;
          }
          if (typeof msg.t === 'number') botTimeLeft = msg.t;
          applyBotMove(msg.from, msg.to, msg.promotion || 'q');
          break;
        case 'resign':
          if (gameFinished) return;
          gameTerminationReason = `Player chiến thắng - ${botName} bỏ cuộc`;
          triggerGameOver('win', `${botName} đã đầu hàng. Bạn thắng!`);
          break;
        case 'timeout':
          if (gameFinished) return;
          triggerGameOver('win', `${botName} hết thời gian! Bạn thắng.`);
          break;
        case 'chat':
          receiveChat(msg);
          break;
        case 'rematch':
          oppRematch = true;
          if (myRematch) startOnlineRematch();
          else showToast(`${botName} muốn tái đấu — bấm "Tái đấu" để đồng ý`, 6000);
          break;
      }
    }

    function beginOnlineGame(myColor, time) {
      onlineMode = true;
      myRematch = oppRematch = false;
      closeOnlineModal();
      startGame(myColor, time);
    }

    function startOnlineRematch() {
      myRematch = oppRematch = false;
      startGame(playerColor === 'w' ? 'b' : 'w', initialTime);
    }

    // =================== BOT NÓI CHUYỆN (giống bot chess.com) ===================
    // Lời thoại có sẵn trong máy (không cần mạng), chia theo "tính cách" Elo thấp / trung bình / cao.
    const BOT_LINES = {
      A: { // Elo thấp: vui vẻ, ngây thơ
        greet: ['Chào bạn! Mình là {name}, mình mới học cờ thôi, nhẹ tay nhé 😄', 'Hí hí, mình là {name}! Mình biết đi quân rồi nè!', 'Xin chào, {name} đây. Chơi vui thôi nha!'],
        playerCapture: ['Ôi, quân của mình!', 'Ái chà, bạn ăn mất rồi 😭', 'Mình không để ý luôn...'],
        botCapture: ['Hehe, mình ăn được rồi!', 'Yay! Mình ăn một quân!', 'Cái này mình cố ý đó! (có lẽ vậy 😅)'],
        playerCheck: ['Ối, chiếu à?!', 'Á! Vua của mình!'],
        botCheck: ['Chiếu nè! Mình làm được rồi!', 'Hí hí, chiếu vua!'],
        castle: ['Mình nhập thành rồi, vua an toàn 🏰'],
        promote: ['Wow, lên cấp rồi!'],
        undo: ['Bạn đi lại hả? Mình cũng muốn thế nhiều lúc lắm 😄'],
        botAhead: ['Mình đang hơn quân, vui quá!', 'Hình như mình đang dẫn trước thì phải?'],
        botBehind: ['Mình đang kém quân rồi... cố lên mình ơi!', 'Bạn giỏi quá, mình bị kém quân rồi.'],
        lowTime: ['Bạn sắp hết giờ rồi kìa!'],
        botWin: ['Mình thắng rồi sao?! Thật không đó? 🎉', 'Yay! Cảm ơn bạn đã chơi!'],
        botLose: ['Bạn giỏi quá! Chúc mừng nhé 👏', 'Mình thua rồi, lần sau mình sẽ cố hơn!'],
        draw: ['Hòa à? Cũng vui mà!']
      },
      B: { // Elo trung bình: thân thiện, hơi tranh đua
        greet: ['Chào bạn, mình là {name}. Một ván vui vẻ nào!', '{name} đây. Sẵn sàng chưa?', 'Chào! Mình là {name}, đừng nghĩ mình dễ đâu nhé 😉'],
        playerCapture: ['Nước ăn quân đẹp đó.', 'Hmm, mình mất một quân rồi.', 'Được, nhưng ván còn dài mà.'],
        botCapture: ['Cảm ơn quân nhé!', 'Món quà bất ngờ từ bạn đó 😉', 'Mình lấy quân này nha.'],
        playerCheck: ['Chiếu à, mình xử lý được.', 'Hơi gắt đó nhưng mình đỡ được.'],
        botCheck: ['Chiếu! Bạn tính sao đây?', 'Vua bạn đang bị đe dọa đó.'],
        castle: ['Nhập thành cho chắc ăn.'],
        promote: ['Lên cấp rồi, giờ thì khác đó nha.'],
        undo: ['Đi lại à? Được thôi, nhưng mình nhớ nước cũ đó nha 😏'],
        botAhead: ['Mình đang hơn quân, nhưng chưa chắc thắng đâu.', 'Thế trận đang nghiêng về mình rồi đó.'],
        botBehind: ['Bạn đang hơn quân, mình sẽ tìm cách gỡ lại.', 'Mình kém quân nhưng chưa bỏ cuộc đâu!'],
        lowTime: ['Cẩn thận đồng hồ nha, còn 10 giây thôi.'],
        botWin: ['Ván hay lắm, cảm ơn bạn. GG!', 'Mình thắng ván này, nhưng bạn chơi tốt đó.'],
        botLose: ['Chúc mừng bạn, bạn chơi tốt hơn mình. GG!', 'Bạn thắng rồi, đòi tái đấu được không? 😄'],
        draw: ['Hòa cũng là kết quả công bằng. GG!']
      },
      C: { // Elo khá: bình tĩnh, tự tin
        greet: ['Chào bạn, mình là {name}. Chúc một ván cờ hay.', '{name} xin chào. Ván này sẽ không dễ đâu.', 'Mình là {name}. Bắt đầu thôi.'],
        playerCapture: ['Đổi quân hợp lý.', 'Mình ghi nhận.', 'Chấp nhận được.'],
        botCapture: ['Quân này mình xin nhận.', 'Một nước ăn quân cần thiết.'],
        playerCheck: ['Chiếu. Mình đã tính trước rồi.', 'Không sao, vua mình vẫn an toàn.'],
        botCheck: ['Chiếu.', 'Vua bạn đang gặp áp lực đó.'],
        castle: ['Vua đã an toàn.'],
        promote: ['Phong cấp. Thế trận đã thay đổi.'],
        undo: ['Bạn muốn đi lại, mình không phản đối.'],
        botAhead: ['Lợi thế vật chất đang thuộc về mình.', 'Thế cờ đang nghiêng về phía mình.'],
        botBehind: ['Mình đang kém, nhưng vị trí vẫn còn cơ hội.', 'Bạn chơi chính xác, mình cần tính kỹ hơn.'],
        lowTime: ['Bạn chỉ còn 10 giây.'],
        botWin: ['GG. Bạn chơi tốt, lần sau chắc sẽ khác.', 'Ván cờ kết thúc. GG.'],
        botLose: ['Bạn xứng đáng chiến thắng. GG, chơi hay lắm!', 'Mình chịu thua. Rất đáng nể.'],
        draw: ['Hòa. Một ván cờ cân bằng. GG.']
      }
    };
    BOT_LINES.D = { // Elo rất cao: lạnh lùng, chính xác
      greet: ['{name}. Hãy chơi cho thật chính xác.', 'Chào bạn. Mình sẽ không nương tay đâu.', 'Ván này sẽ là một bài kiểm tra cho cả hai.'],
      playerCapture: ['Đổi quân. Mình đã tính trước.', 'Ghi nhận.', 'Hợp lý.'],
      botCapture: ['Quân này là của mình.', 'Một nước ăn quân cần thiết.'],
      playerCheck: ['Chiếu. Mình đã dự đoán.', 'Không đủ để làm khó mình.'],
      botCheck: ['Chiếu.', 'Thế trận đang siết lại.'],
      castle: ['Vua an toàn. Giờ mới bắt đầu.'],
      promote: ['Phong cấp. Mọi thứ đã nằm trong kế hoạch.'],
      undo: ['Bạn cần đi lại sao? Được thôi.'],
      botAhead: ['Mình đang dẫn trước về vật chất.', 'Lợi thế đang ở phía mình.'],
      botBehind: ['Chính xác đấy. Mình phải tính lại.', 'Bạn chơi rất tốt. Ván còn dài.'],
      lowTime: ['Bạn còn 10 giây.'],
      botWin: ['GG. Ván cờ hay, cảm ơn bạn.', 'Kết thúc. GG.'],
      botLose: ['Bạn đã vượt qua mình. Xuất sắc. GG.', 'Mình chịu thua. Rất đáng nể.'],
      draw: ['Hòa. Một ván cân bằng. GG.']
    };
    let botChatEnabled = true;
    try { botChatEnabled = localStorage.getItem('chessbot_botchat') !== 'off'; } catch (e) {}
    let botBubbleTimer = null;
    let botLastSay = 0;
    let botMaterialState = 0; // -1 bot kém, 0 cân, 1 bot hơn

    function botTier() { return botElo <= 500 ? 'A' : (botElo <= 1000 ? 'B' : (botElo <= 1900 ? 'C' : 'D')); }

    function hideBotBubble() {
      const b = document.getElementById('bot-bubble');
      if (b) b.style.display = 'none';
      clearTimeout(botBubbleTimer);
    }

    function botSay(event, force, ms) {
      if (!botChatEnabled || onlineMode || puzzleMode) return;
      const now = Date.now();
      if (!force && now - botLastSay < 7000) return;
      let pool;
      pool = (BOT_LINES[botTier()] || {})[event];
      if (!pool || !pool.length) return;
      const line = pool[Math.floor(Math.random() * pool.length)].replace('{name}', botName);
      const b = document.getElementById('bot-bubble');
      if (!b) return;
      b.textContent = line;
      b.style.display = 'block';
      botLastSay = now;
      clearTimeout(botBubbleTimer);
      botBubbleTimer = setTimeout(hideBotBubble, ms || 5500);
    }

    function botMaterialDiff() {
      // điểm quân của bot trừ điểm quân của người chơi
      const val = { p: 1, n: 3, b: 3, r: 5, q: 9 };
      const botColor = playerColor === 'w' ? 'b' : 'w';
      let diff = 0;
      game.board().forEach(row => row.forEach(sq => {
        if (sq && val[sq.type]) diff += (sq.color === botColor ? 1 : -1) * val[sq.type];
      }));
      return diff;
    }

    function botReact(by, move) {
      if (!botChatEnabled || onlineMode || puzzleMode || gameFinished) return;
      if (move.promotion) { botSay('promote', true); return; }

      if (move.captured) {
        const diff = botMaterialDiff();
        const state = diff >= 3 ? 1 : (diff <= -3 ? -1 : 0);
        if (state !== botMaterialState) {
          botMaterialState = state;
          if (state === 1) { botSay('botAhead', true); return; }
          if (state === -1) { botSay('botBehind', true); return; }
        }
        if (by === 'player') { if (move.captured === 'q' || Math.random() < 0.6) botSay('playerCapture', move.captured === 'q'); }
        else if (Math.random() < 0.6) botSay('botCapture', false);
        return;
      }
      if (game.in_check()) {
        if (Math.random() < 0.7) botSay(by === 'player' ? 'playerCheck' : 'botCheck', false);
        return;
      }
      if (by === 'bot' && (move.flags.includes('k') || move.flags.includes('q')) && Math.random() < 0.4) {
        botSay('castle', false);
      }
    }

    function setBotChatEnabled(on) {
      botChatEnabled = !!on;
      try { localStorage.setItem('chessbot_botchat', on ? 'on' : 'off'); } catch (e) {}
      if (!on) hideBotBubble();
    }

    // =================== CHAT ONLINE ===================
    let chatMuted = false;
    let lastChatSent = 0;
    let recentIncoming = [];
    const QUICK_CHATS = ['👍', 'GG', 'Hay đấy!', 'Nhanh nào ⏳', 'Chơi tiếp nhé 🤝'];

    function appendChat(who, text) {
      const log = document.getElementById('chat-log');
      if (!log) return;
      const row = document.createElement('div');
      row.className = 'chat-msg ' + (who === 'me' ? 'me' : (who === 'sys' ? 'sys' : 'opp'));
      if (who === 'sys') {
        row.textContent = text;
      } else {
        const name = document.createElement('b');
        name.textContent = (who === 'me' ? 'Bạn' : botName) + ': ';
        const body = document.createElement('span');
        body.textContent = text;
        row.appendChild(name);
        row.appendChild(body);
      }
      log.appendChild(row);
      while (log.children.length > 100) log.removeChild(log.firstChild);
      log.scrollTop = log.scrollHeight;
    }

    function clearChat() {
      const log = document.getElementById('chat-log');
      if (log) log.innerHTML = '';
      recentIncoming = [];
    }

    function sendChat(textArg) {
      if (!onlineMode) return;
      const input = document.getElementById('chat-input');
      let text = (typeof textArg === 'string' ? textArg : (input ? input.value : '')).trim().slice(0, 200);
      if (!text) return;
      const now = Date.now();
      if (now - lastChatSent < 600) { showToast('Gửi chậm lại một chút nhé.', 1500); return; }
      lastChatSent = now;
      sendOnline({ type: 'chat', text });
      appendChat('me', text);
      if (typeof textArg !== 'string' && input) input.value = '';
    }

    function receiveChat(msg) {
      if (typeof msg.text !== 'string') return;
      const text = msg.text.trim().slice(0, 200);
      if (!text) return;
      const now = Date.now();
      recentIncoming = recentIncoming.filter(t => now - t < 3000);
      if (recentIncoming.length >= 5) return; // chống spam
      recentIncoming.push(now);
      if (chatMuted) return;
      appendChat('opp', text);
      showToast('💬 ' + botName + ': ' + text, 3000);
    }

    function toggleChatMute() {
      chatMuted = !chatMuted;
      const b = document.getElementById('chat-mute-btn');
      if (b) b.textContent = chatMuted ? '🔕 Đã tắt' : '🔔 Bật';
      appendChat('sys', chatMuted ? 'Bạn đã tắt tin nhắn của đối thủ.' : 'Đã bật lại tin nhắn của đối thủ.');
    }

    function buildQuickChats() {
      const q = document.getElementById('chat-quick');
      if (!q || q.children.length) return;
      QUICK_CHATS.forEach(t => {
        const b = document.createElement('button');
        b.className = 'chat-quick-btn';
        b.textContent = t;
        b.onclick = () => sendChat(t);
        q.appendChild(b);
      });
    }

    buildBotSelect();

    function startVsBot() {
      closeOnline();
      startGame();
    }
    // =================== HẾT PHẦN ONLINE ===================

    function startGame(customColor = null, customTime = null) {
      initAudioContext();
      if (puzzleMode) leavePuzzleUi();
      if (customColor) {
        playerColor = customColor;
      } else {
        const colorChoice = document.getElementById('player-color-choice').value;
        playerColor = colorChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : colorChoice;
      }
      boardOrientation = playerColor;

      const botSelValue = document.getElementById('bot-select').value;
      currentCustomLevel = null;
      if (botSelValue === 'custom') {
        const lv = Math.max(1, Math.min(25, parseInt(document.getElementById('custom-level').value) || 1));
        currentCustomLevel = lv;
        botElo = CUSTOM_LEVEL_ELO[lv - 1];
        botName = CUSTOM_BOT_NAME;
      } else {
        const botSelection = botSelValue.split('|');
        botElo = parseInt(botSelection[0]);
        botName = botSelection[1];
      }
      if (onlineMode) { botName = onlineOppName; botElo = 0; currentCustomLevel = null; }

      if (customTime !== null) {
        initialTime = customTime;
      } else {
        initialTime = parseInt(document.getElementById('time-control').value);
      }

      playerTimeLeft = initialTime;
      botTimeLeft = initialTime;
      tenSecondsPlayed = false;
      historyPositions = [];
      redSquares.clear();
      arrows = [];
      premoveQueue = [];
      isReviewMode = false;
      cancelAnalysis();
      gameTerminationReason = "Trận đấu đang diễn ra";
      gameFinished = false;

      hideResignPopup();
      if (!onlineMode) setStockfishElo(botElo);

      document.getElementById('bot-display-name').innerText = `${onlineMode ? '👤' : '🤖'} ${botName}${currentCustomLevel ? ' (Lv ' + currentCustomLevel + ')' : ''}`;
      document.getElementById('bot-badge').innerText = onlineMode ? '' : botElo;
      document.getElementById('bot-badge').style.display = onlineMode ? 'none' : '';
      document.getElementById('btn-new10').style.display = onlineMode ? 'none' : '';
      document.getElementById('btn-undo').style.display = onlineMode ? 'none' : '';
      document.getElementById('win-modal').style.display = 'none';

      // Chat online & bot nói chuyện
      const chatBox = document.getElementById('chat-box');
      if (chatBox) chatBox.style.display = onlineMode ? 'flex' : 'none';
      if (onlineMode) { buildQuickChats(); appendChat('sys', 'Đã vào ván với ' + botName + '. Bạn có thể nhắn tin tại đây.'); }
      hideBotBubble();
      botLastSay = 0;
      botMaterialState = 0;
      if (!onlineMode) setTimeout(() => { if (!gameFinished) botSay('greet', true); }, 700);

      document.getElementById('live-moves-container').style.display = 'flex';
      document.getElementById('review-content-container').style.display = 'none';

      document.getElementById('lobby-screen').style.display = 'none';
      document.getElementById('game-screen').style.display = 'flex';

      game.reset();
      syncVisualGame();
      selectedSquare = null;
      lastMove = null;

      historyPositions.push({
        fen: game.fen(),
        san: 'Start',
        move: null,
        quality: null,
        evalScore: 0,
        bestMoveSan: null,
        by: null
      });
      currentStepIndex = 0;

      updateClockDisplay();
      renderBoard();
      updateCapturedPieces();
      updateLiveMovesSidebar();
      startTimer();

      if (playerColor === 'b' && !onlineMode) {
        setTimeout(makeBotMove, 800);
      }
    }

    function startNew10MinGame() {
      startGame(null, 600);
    }

    function rematchGame() {
      if (onlineMode) {
        myRematch = true;
        sendOnline({ type: 'rematch' });
        if (oppRematch) startOnlineRematch();
        else showToast('Đã gửi lời mời tái đấu, đang đợi đối thủ...');
        return;
      }
      const nextColor = playerColor === 'w' ? 'b' : 'w';
      startGame(nextColor, initialTime);
    }

    function backToLobby() {
      cancelAnalysis();
      closeOnline();
      clearInterval(timerInterval);
      document.getElementById('game-screen').style.display = 'none';
      document.getElementById('lobby-screen').style.display = 'block';
    }

    function flipBoard() {
      boardOrientation = (boardOrientation === 'w') ? 'b' : 'w';
      renderBoard();
    }

    function activateReviewMode() {
      closeWinModal();
      isReviewMode = true;

      document.getElementById('live-moves-container').style.display = 'none';
      document.getElementById('review-content-container').style.display = 'flex';

      analyzeGameWithStockfish();
      goToStep(historyPositions.length - 1);
    }

    function deactivateReviewMode() {
      isReviewMode = false;
      document.getElementById('review-content-container').style.display = 'none';
      document.getElementById('live-moves-container').style.display = 'flex';
      goToStep(historyPositions.length - 1);
    }

    // ===== PHÂN TÍCH VÁN ĐẤU =====
    // Cách chấm giống chess.com ở ý tưởng: so "xác suất thắng" trước/sau nước đi (nước tốt nhất so với nước thực đi).
    let analysisToken = 0;
    let analysisDone = false;
    let deepDone = false;
    const ANALYSIS_MATE_CP = 3000;
    const BASE_DEPTH = 10, BASE_MOVETIME = 4000;   // lượt phân tích thường
    const DEEP_DEPTH = 15, DEEP_MOVETIME = 9000;   // lượt phân tích kỹ

    // cp (từ góc nhìn của người đi) -> xác suất thắng 0..100 (công thức logistic)
    function winPct(cp) {
      const c = Math.max(-1000, Math.min(1000, cp));
      return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1);
    }

    function formatEval(cp) {
      cp = cp || 0;
      if (Math.abs(cp) >= 2500) {
        const n = Math.max(1, Math.round((ANALYSIS_MATE_CP - Math.abs(cp)) / 10));
        return (cp > 0 ? '+' : '-') + 'M' + n;
      }
      const v = (cp / 100).toFixed(2);
      return cp >= 0 ? '+' + v : v;
    }

    // Khi phân tích: tắt "contempt" (engine hay chấm lệch cho bên đang đi) để điểm công bằng giữa 2 bên.
    function setEngineAnalysisMode(on) {
      if (!stockfishWorker) return;
      try {
        stockfishWorker.postMessage('setoption name Contempt value ' + (on ? 0 : 24));
        stockfishWorker.postMessage('setoption name UCI_AnalyseMode value ' + (on ? 'true' : 'false'));
      } catch (e) {}
    }

    function cancelAnalysis() {
      analysisToken++;
      if (isReviewingGame && stockfishWorker) {
        try { stockfishWorker.postMessage('stop'); } catch (e) {}
        setEngineAnalysisMode(false);
      }
      isReviewingGame = false;
      analysisDone = false;
      deepDone = false;
      const row = document.getElementById('analyze-row');
      if (row) row.style.display = 'none';
    }

    function startAnalysisFromSidebar() {
      if (historyPositions.length <= 1) {
        showToast('Chưa có nước đi nào để phân tích.');
        return;
      }
      if (!gameFinished && !game.game_over()) {
        showToast('Hãy kết thúc ván (hoặc đầu hàng) rồi bấm phân tích nhé.');
        return;
      }
      activateReviewMode();
    }

    // Hỏi engine về 1 thế cờ: lưu điểm (góc nhìn Trắng), nước tốt nhất, đường đi tốt nhất, độ sâu đạt được
    function engineEvalPosition(pos, depth, movetime, token, done) {
      const g = new Chess(pos.fen);
      if (g.game_over()) {
        pos.bestUci = null;
        pos.pvUci = [];
        pos.evalDepth = 99;
        pos.evalScore = g.in_checkmate() ? (g.turn() === 'w' ? -ANALYSIS_MATE_CP : ANALYSIS_MATE_CP) : 0;
        done();
        return;
      }
      let score = 0, pv = [], dep = 0;
      const onMsg = function (e) {
        const line = e.data;
        if (typeof line !== 'string') return;
        if (line.startsWith('info') && !/lowerbound|upperbound/.test(line)) {
          const m = line.match(/score (cp|mate) (-?\d+)/);
          if (m) {
            let v = parseInt(m[2], 10);
            if (m[1] === 'mate') {
              const n = Math.min(Math.abs(v), 50);
              v = (v >= 0 ? 1 : -1) * (ANALYSIS_MATE_CP - n * 10);
            }
            if (g.turn() === 'b') v = -v; // đổi về góc nhìn của Trắng
            score = v;
            const d = line.match(/ depth (\d+)/); if (d) dep = parseInt(d[1], 10);
            const p = line.match(/ pv (.+)$/); if (p) pv = p[1].trim().split(/\s+/).slice(0, 8);
          }
        }
        if (line.startsWith('bestmove')) {
          stockfishWorker.removeEventListener('message', onMsg);
          if (token !== analysisToken) return;
          const parts = line.split(' ');
          pos.bestUci = (parts[1] && parts[1] !== '(none)') ? parts[1] : null;
          pos.evalScore = score;
          pos.pvUci = pv;
          pos.evalDepth = dep;
          done();
        }
      };
      stockfishWorker.addEventListener('message', onMsg);
      stockfishWorker.postMessage('position fen ' + pos.fen);
      stockfishWorker.postMessage('go depth ' + depth + ' movetime ' + movetime);
    }

    function analyzeGameWithStockfish() {
      const coachTextEl = document.getElementById('coach-review-text');
      if (isReviewingGame) return;
      if (analysisDone) {
        updateReviewMovesList();
        drawEvalGraph();
        return;
      }
      if (!stockfishWorker) {
        coachTextEl.innerText = '⚠️ Không có Stockfish nên không phân tích được.';
        return;
      }

      const token = ++analysisToken;
      isReviewingGame = true;
      stockfishWorker.postMessage('setoption name Skill Level value 20');
      stockfishWorker.postMessage('ucinewgame');
      setEngineAnalysisMode(true);

      const total = historyPositions.length;

      function finishAnalysis() {
        for (let s = 1; s < total; s++) {
          evaluateStepQuality(s, historyPositions[s - 1], historyPositions[s]);
        }
        isReviewingGame = false;
        analysisDone = true;
        setEngineAnalysisMode(false);
        calculateOverallAccuracies();
        updateReviewMovesList();
        drawEvalGraph();
        updateCoachFeedback();
        renderBoard();
      }

      function analyzePos(i) {
        if (token !== analysisToken) return;
        if (i >= total) { finishAnalysis(); return; }
        coachTextEl.innerText = `🔍 Stockfish đang phân tích (${i + 1}/${total})...`;
        engineEvalPosition(historyPositions[i], BASE_DEPTH, BASE_MOVETIME, token, () => analyzePos(i + 1));
      }

      analyzePos(0);
    }

    // Phân tích kỹ: tìm lại sâu hơn các nước nghi sai (hoặc nước hay) để xác nhận / sửa lại đánh giá
    function deepAnalyzeFlagged() {
      if (!isReviewMode) return;
      if (isReviewingGame) { showToast('Máy đang phân tích, đợi xong nhé.'); return; }
      if (!analysisDone) { showToast('Hãy đợi phân tích cơ bản xong trước.'); return; }
      if (!stockfishWorker) { showToast('Không có Stockfish.'); return; }

      const kinds = ['Inaccuracy', 'Mistake', 'Blunder', 'Brilliant'];
      let flagged = [];
      for (let s = 1; s < historyPositions.length; s++) {
        if (kinds.includes(historyPositions[s].quality)) flagged.push(s);
      }
      if (!flagged.length) { showToast('Không có nước nào cần kiểm tra kỹ. 👍'); return; }

      // ưu tiên các nước mất nhiều nhất, tối đa 10 nước để không quá lâu
      flagged.sort((x, y) => (historyPositions[y].winLoss || 0) - (historyPositions[x].winLoss || 0));
      flagged = flagged.slice(0, 10).sort((x, y) => x - y);
      const idxSet = new Set();
      flagged.forEach(s => { idxSet.add(s - 1); idxSet.add(s); });
      const list = Array.from(idxSet).sort((x, y) => x - y);
      const before = {};
      flagged.forEach(s => { before[s] = historyPositions[s].quality; });

      const coachTextEl = document.getElementById('coach-review-text');
      const token = ++analysisToken;
      isReviewingGame = true;
      stockfishWorker.postMessage('setoption name Skill Level value 20');
      stockfishWorker.postMessage('ucinewgame');
      setEngineAnalysisMode(true);

      function finishDeep() {
        let changed = 0;
        flagged.forEach(s => {
          evaluateStepQuality(s, historyPositions[s - 1], historyPositions[s]);
          historyPositions[s].deep = true;
          if (historyPositions[s].quality !== before[s]) changed++;
        });
        isReviewingGame = false;
        deepDone = true;
        setEngineAnalysisMode(false);
        calculateOverallAccuracies();
        updateReviewMovesList();
        drawEvalGraph();
        updateCoachFeedback();
        renderBoard();
        showToast(`🔬 Đã kiểm tra kỹ ${flagged.length} nước, đổi đánh giá ${changed} nước.`, 5000);
      }

      function deepPos(k) {
        if (token !== analysisToken) return;
        if (k >= list.length) { finishDeep(); return; }
        coachTextEl.innerText = `🔬 Đang phân tích kỹ (${k + 1}/${list.length}), có thể mất vài chục giây...`;
        engineEvalPosition(historyPositions[list[k]], DEEP_DEPTH, DEEP_MOVETIME, token, () => deepPos(k + 1));
      }
      deepPos(0);
    }

    function evaluateStepQuality(stepIdx, prevPos, currentPos) {
      const actualMove = currentPos.move;
      if (!actualMove) return;

      const tempG = new Chess(prevPos.fen);
      const mover = tempG.turn();
      const bestUci = prevPos.bestUci;
      const moveUciActual = actualMove.from + actualMove.to + (actualMove.promotion || '');

      // Nước tốt nhất ở dạng SAN
      let bestSan = bestUci;
      if (bestUci) {
        const t = new Chess(prevPos.fen);
        const bm = t.move({ from: bestUci.substring(0, 2), to: bestUci.substring(2, 4), promotion: bestUci.length > 4 ? bestUci[4] : undefined });
        if (bm) bestSan = bm.san;
      }
      currentPos.bestMoveSan = bestSan;

      // Điểm theo góc nhìn của người vừa đi
      const sign = mover === 'w' ? 1 : -1;
      const bestEval = sign * (prevPos.evalScore || 0);
      const actualEval = sign * (currentPos.evalScore || 0);
      const isBest = (moveUciActual === bestUci);
      currentPos.loss = isBest ? 0 : Math.max(0, bestEval - actualEval);

      // Mất bao nhiêu "điểm kỳ vọng" (0..1): xác suất thắng trước - sau
      const winBefore = winPct(bestEval), winAfter = winPct(actualEval);
      const wl = isBest ? 0 : Math.max(0, (winBefore - winAfter) / 100);
      currentPos.winBefore = winBefore;
      currentPos.winAfter = isBest ? winBefore : Math.min(winBefore, winAfter);
      currentPos.winLoss = wl;

      const pieceVal = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
      const isSacrifice = () => {
        // quân vừa đi bị đối phương ăn được với giá lợi hơn cho họ (thí quân)
        const t = new Chess(currentPos.fen);
        const moved = pieceVal[actualMove.piece] || 0;
        if (moved < 3) return false;
        const replies = t.moves({ verbose: true }).filter(m => m.to === actualMove.to && m.captured);
        return replies.some(m => (pieceVal[m.piece] || 0) < moved);
      };

      if (stepIdx <= 6 && wl <= 0.05 &&
          ['e4','d4','Nf3','Nc3','e5','d5','Nf6','Nc6','c4','c5','O-O'].includes(actualMove.san)) {
        currentPos.quality = 'Theory';
      } else if (wl <= 0.03 && winBefore < 85 && winAfter >= 40 && isSacrifice()) {
        currentPos.quality = 'Brilliant';
      } else if (isBest || wl <= 0.01) {
        currentPos.quality = /[+#]/.test(actualMove.san) ? 'Critical' : 'Best';
      } else if (wl <= 0.03) {
        currentPos.quality = 'Excellent';
      } else if (wl <= 0.06) {
        currentPos.quality = 'Okay';
      } else if (wl <= 0.11) {
        currentPos.quality = 'Inaccuracy';
      } else if (wl <= 0.22) {
        currentPos.quality = 'Mistake';
      } else {
        currentPos.quality = 'Blunder';
      }
    }

    // Đổi danh sách nước đi của máy (UCI) thành dạng đọc được: "12. Nf3 Nc6 13. Bb5"
    function pvToSan(fen, uciList, maxPlies) {
      if (!uciList || !uciList.length) return '';
      const g = new Chess(fen);
      let num = parseInt(fen.split(' ')[5], 10) || 1;
      const out = [];
      for (let i = 0; i < uciList.length && i < maxPlies; i++) {
        const u = uciList[i];
        const turn = g.turn();
        const m = g.move({ from: u.substring(0, 2), to: u.substring(2, 4), promotion: u.length > 4 ? u[4] : undefined });
        if (!m) break;
        if (turn === 'w') out.push(num + '. ' + m.san);
        else { out.push((i === 0 ? num + '... ' : '') + m.san); num++; }
      }
      return out.join(' ');
    }

    function calculateOverallAccuracies() {
      // Độ chuẩn xác mỗi nước từ mức mất xác suất thắng (công thức kiểu lichess), rồi lấy trung bình
      let pSum = 0, pTotal = 0, bSum = 0, bTotal = 0;
      for (let i = 1; i < historyPositions.length; i++) {
        const pos = historyPositions[i];
        const lossPct = (pos.winLoss || 0) * 100;
        const acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * lossPct) - 3.1669));
        if (pos.by === 'player') { pSum += acc; pTotal++; }
        else if (pos.by === 'bot') { bSum += acc; bTotal++; }
      }
      const pAcc = pTotal > 0 ? (pSum / pTotal).toFixed(1) : "85.0";
      const bAcc = bTotal > 0 ? (bSum / bTotal).toFixed(1) : "80.0";

      document.getElementById('acc-white-text').innerText = playerColor === 'w' ? `${pAcc}%` : `${bAcc}%`;
      document.getElementById('acc-black-text').innerText = playerColor === 'w' ? `${bAcc}%` : `${pAcc}%`;
      renderMoveCounts();
    }

    function renderMoveCounts() {
      const el = document.getElementById('move-counts');
      if (!el) return;
      const white = {}, black = {};
      for (let i = 1; i < historyPositions.length; i++) {
        const pos = historyPositions[i];
        if (!pos.quality) continue;
        const isWhiteMove = (pos.by === 'player') === (playerColor === 'w');
        const bucket = isWhiteMove ? white : black;
        bucket[pos.quality] = (bucket[pos.quality] || 0) + 1;
      }
      const alwaysShow = ['Brilliant', 'Critical'];
      el.innerHTML = reviewCategories
        .filter(c => alwaysShow.includes(c.key) || white[c.key] || black[c.key])
        .map(c => {
          const w = white[c.key] || 0, b = black[c.key] || 0;
          return `<div class="mc-row ${w + b === 0 ? 'zero' : ''}">
            <span class="mc-num" style="color:${w ? c.color : '#a0a09e'}">${w}</span>
            <span class="mc-label" style="color:${c.color}"><img src="${c.src}" alt="">${c.name}</span>
            <span class="mc-num" style="color:${b ? c.color : '#a0a09e'}">${b}</span>
          </div>`;
        }).join('');
    }

    function formatTime(s) {
      if (initialTime === 0) return "∞";
      const m = Math.floor(s / 60);
      const sec = s % 60;
      return `${m < 10 ? '0' : ''}${m}:${sec < 10 ? '0' : ''}${sec}`;
    }

    function updateClockDisplay() {
      const pTimer = document.getElementById('player-timer');
      const bTimer = document.getElementById('bot-timer');

      pTimer.innerText = formatTime(playerTimeLeft);
      bTimer.innerText = formatTime(botTimeLeft);

      pTimer.classList.toggle('active', game.turn() === playerColor && !game.game_over());
      bTimer.classList.toggle('active', game.turn() !== playerColor && !game.game_over());
    }

    function startTimer() {
      clearInterval(timerInterval);
      if (initialTime === 0) return;

      timerInterval = setInterval(() => {
        if (game.game_over()) {
          clearInterval(timerInterval);
          return;
        }

        if (game.turn() === playerColor) {
          playerTimeLeft--;

          if (playerTimeLeft === 10 && !tenSecondsPlayed) {
            playSound('tenseconds');
            tenSecondsPlayed = true;
            botSay('lowTime', true);
          }

          if (playerTimeLeft <= 0) {
            playerTimeLeft = 0;
            clearInterval(timerInterval);
            triggerGameOver('loss', 'Hết thời gian! Bạn thua.');
            if (onlineMode) sendOnline({ type: 'timeout' });
          }
        } else {
          botTimeLeft--;
          if (botTimeLeft <= 0) {
            botTimeLeft = 0;
            clearInterval(timerInterval);
            if (onlineMode) {
              setTimeout(() => {
                if (!gameFinished) triggerGameOver('win', `${botName} hết thời gian! Bạn thắng.`);
              }, 3000);
            } else {
              triggerGameOver('win', `${botName} hết thời gian! Bạn thắng.`);
            }
          }
        }
        updateClockDisplay();
      }, 1000);
    }

    function updateCapturedPieces() {
      const currentStep = historyPositions[currentStepIndex] || historyPositions[0];
      const tempGame = new Chess(currentStep.fen);
      
      const startPieces = { p: 8, r: 2, n: 2, b: 2, q: 1 };
      const currentWhite = { p: 0, r: 0, n: 0, b: 0, q: 0 };
      const currentBlack = { p: 0, r: 0, n: 0, b: 0, q: 0 };

      const b = tempGame.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = b[r][c];
          if (piece && piece.type !== 'k') {
            if (piece.color === 'w') currentWhite[piece.type]++;
            else currentBlack[piece.type]++;
          }
        }
      }

      const capturedByBlack = [];
      const capturedByWhite = [];

      const pieceOrder = ['q', 'r', 'b', 'n', 'p'];
      const values = { p: 1, n: 3, b: 3, r: 5, q: 9 };

      let whiteScore = 0;
      let blackScore = 0;

      pieceOrder.forEach(type => {
        const whiteLost = startPieces[type] - currentWhite[type];
        for (let i = 0; i < whiteLost; i++) {
          capturedByBlack.push(type);
          blackScore += values[type];
        }

        const blackLost = startPieces[type] - currentBlack[type];
        for (let i = 0; i < blackLost; i++) {
          capturedByWhite.push(type);
          whiteScore += values[type];
        }
      });

      const playerCaptured = playerColor === 'w' ? capturedByWhite : capturedByBlack;
      const botCaptured = playerColor === 'w' ? capturedByBlack : capturedByWhite;

      const playerAdv = (playerColor === 'w' ? whiteScore - blackScore : blackScore - whiteScore);
      const botAdv = -playerAdv;

      renderCapturedContainer('player-captured-list', playerCaptured, playerColor === 'w' ? 'b' : 'w');
      renderCapturedContainer('bot-captured-list', botCaptured, playerColor === 'w' ? 'w' : 'b');

      document.getElementById('player-adv').innerText = playerAdv > 0 ? `+${playerAdv}` : '';
      document.getElementById('bot-adv').innerText = botAdv > 0 ? `+${botAdv}` : '';
    }

    function renderCapturedContainer(containerId, list, pieceColor) {
      const container = document.getElementById(containerId);
      container.innerHTML = '';
      list.forEach(type => {
        const key = pieceColor === 'w' ? type.toUpperCase() : type.toLowerCase();
        const img = document.createElement('img');
        img.className = 'captured-piece-img';
        img.src = pieceImages[key];
        container.appendChild(img);
      });
    }

    function renderBoard() {
      const boardEl = document.getElementById('chessboard');
      boardEl.innerHTML = '';

      const ranks = boardOrientation === 'w' ? [7,6,5,4,3,2,1,0] : [0,1,2,3,4,5,6,7];
      const files = boardOrientation === 'w' ? [0,1,2,3,4,5,6,7] : [7,6,5,4,3,2,1,0];

      let tempGame;
      if (isReviewMode || currentStepIndex !== historyPositions.length - 1) {
        const currentStep = historyPositions[currentStepIndex] || historyPositions[0];
        tempGame = new Chess(currentStep.fen);
      } else {
        tempGame = visualGame;
      }

      const premoveMode = !puzzleMode && !isReviewMode && currentStepIndex === historyPositions.length - 1 &&
        !game.game_over() && game.turn() !== playerColor;
      const premoveTargets = (premoveMode && selectedSquare) ? getPremoveTargets(selectedSquare) : [];

      for (let rIdx = 0; rIdx < 8; rIdx++) {
        const r = ranks[rIdx];
        for (let fIdx = 0; fIdx < 8; fIdx++) {
          const f = files[fIdx];
          const squareName = String.fromCharCode(97 + f) + (r + 1);
          const isWhite = (r + f) % 2 !== 0;

          const sq = document.createElement('div');
          sq.className = `square ${isWhite ? 'white' : 'black'}`;
          sq.dataset.square = squareName;

          if (fIdx === 0) {
            const rankLabel = document.createElement('span');
            rankLabel.className = 'coord-rank';
            rankLabel.innerText = (r + 1);
            sq.appendChild(rankLabel);
          }
          if (rIdx === 7) {
            const fileLabel = document.createElement('span');
            fileLabel.className = 'coord-file';
            fileLabel.innerText = String.fromCharCode(97 + f);
            sq.appendChild(fileLabel);
          }

          if (selectedSquare === squareName) sq.classList.add('selected');
          if (hintSquares.includes(squareName)) sq.classList.add('hint-blue');

          const currentStep = historyPositions[currentStepIndex];
          if (isReviewMode && currentStep && currentStep.move && (currentStep.move.from === squareName || currentStep.move.to === squareName)) {
            if (currentStep.quality) {
              sq.classList.add(`eval-${currentStep.quality}`);
            } else {
              sq.classList.add('last-move');
            }
          } else if (lastMove && (lastMove.from === squareName || lastMove.to === squareName)) {
            sq.classList.add('last-move');
          }

          if (redSquares.has(squareName)) sq.classList.add('red-marked');

          const isPremoveSquare = premoveQueue.some(pm => pm.from === squareName || pm.to === squareName);
          if (isPremoveSquare) {
            sq.classList.add('premove');
          }

          const piece = tempGame.get(squareName);
          if (piece) {
            const pieceKey = piece.color === 'w' ? piece.type.toUpperCase() : piece.type.toLowerCase();
            const pieceDiv = document.createElement('div');
            pieceDiv.className = 'piece';
            pieceDiv.id = `piece-${squareName}`;
            pieceDiv.style.backgroundImage = `url("${pieceImages[pieceKey]}")`;

            if (isDragging && dragOriginSquare === squareName) {
              pieceDiv.classList.add('dragging-source');
            }

            sq.appendChild(pieceDiv);
          }

          if (selectedSquare) {
            let moveTarget = null;
            if (premoveMode) {
              if (premoveTargets.includes(squareName)) moveTarget = { captured: !!tempGame.get(squareName) };
            } else {
              const moves = tempGame.moves({ square: selectedSquare, verbose: true });
              moveTarget = moves.find(m => m.to === squareName);
            }
            if (moveTarget) {
              const hint = document.createElement('div');
              hint.className = moveTarget.captured ? 'hint-capture' : 'hint-dot';
              sq.appendChild(hint);
            }
          }

          if (isReviewMode && currentStep && currentStep.move && currentStep.move.to === squareName && currentStep.quality) {
            const cat = reviewCategories.find(c => c.key === currentStep.quality);
            if (cat) {
              const iconImg = document.createElement('img');
              iconImg.className = 'board-move-icon';
              iconImg.src = cat.src;
              iconImg.alt = cat.name;
              sq.appendChild(iconImg);
            }
          }

          sq.onpointerdown = (e) => handlePointerDown(e, squareName);
          boardEl.appendChild(sq);
        }
      }

      drawArrows();
      updateCapturedPieces();
    }

    function animatePieceMove(fromSq, toSq, isCastling, isFast, onComplete) {
      const fromEl = document.querySelector(`.square[data-square="${fromSq}"] .piece`);
      const toEl = document.querySelector(`.square[data-square="${toSq}"]`);

      if (!fromEl || !toEl) {
        onComplete();
        return;
      }

      const r1 = fromEl.getBoundingClientRect();
      const r2 = toEl.getBoundingClientRect();
      const dx = r2.left - r1.left;
      const dy = r2.top - r1.top;

      fromEl.classList.add(isFast ? 'animating-fast' : 'animating-bot');
      fromEl.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

      if (isCastling) {
        let rookFrom, rookTo;
        if (toSq === 'g1') { rookFrom = 'h1'; rookTo = 'f1'; }
        else if (toSq === 'c1') { rookFrom = 'a1'; rookTo = 'd1'; }
        else if (toSq === 'g8') { rookFrom = 'h8'; rookTo = 'f8'; }
        else if (toSq === 'c8') { rookFrom = 'a8'; rookTo = 'd8'; }

        if (rookFrom && rookTo) {
          const rookFromEl = document.querySelector(`.square[data-square="${rookFrom}"] .piece`);
          const rookToEl = document.querySelector(`.square[data-square="${rookTo}"]`);
          if (rookFromEl && rookToEl) {
            const rR1 = rookFromEl.getBoundingClientRect();
            const rR2 = rookToEl.getBoundingClientRect();
            rookFromEl.classList.add(isFast ? 'animating-fast' : 'animating-bot');
            rookFromEl.style.transform = `translate3d(${rR2.left - rR1.left}px, ${rR2.top - rR1.top}px, 0)`;
          }
        }
      }

      setTimeout(() => {
        onComplete();
      }, isFast ? 120 : 220);
    }

    function drawArrows() {
      const svg = document.getElementById('arrows-svg');
      svg.innerHTML = '';

      const sqEl = document.querySelector('.square');
      if (!sqEl) return;
      const sqSize = sqEl.getBoundingClientRect().width;
      
      const shaftWidth = sqSize * 0.18;
      const headWidth = sqSize * 0.44;
      const headLen = sqSize * 0.36;

      arrows.forEach(arr => {
        const fromEl = document.querySelector(`.square[data-square="${arr.from}"]`);
        const toEl = document.querySelector(`.square[data-square="${arr.to}"]`);
        if (!fromEl || !toEl) return;

        const boardRect = document.getElementById('board-wrapper').getBoundingClientRect();
        const r1 = fromEl.getBoundingClientRect();
        const r2 = toEl.getBoundingClientRect();

        const x1 = (r1.left + r1.width / 2) - boardRect.left;
        const y1 = (r1.top + r1.height / 2) - boardRect.top;
        const x2 = (r2.left + r2.width / 2) - boardRect.left;
        const y2 = (r2.top + r2.height / 2) - boardRect.top;

        const f1 = arr.from.charCodeAt(0) - 97;
        const rnk1 = parseInt(arr.from[1]) - 1;
        const f2 = arr.to.charCodeAt(0) - 97;
        const rnk2 = parseInt(arr.to[1]) - 1;

        const df = Math.abs(f1 - f2);
        const dr = Math.abs(rnk1 - rnk2);

        const isKnightMove = (df === 1 && dr === 2) || (df === 2 && dr === 1);

        if (isKnightMove) {
          let cornerX, cornerY;
          if (dr === 2) {
            cornerX = x1;
            cornerY = y2;
          } else {
            cornerX = x2;
            cornerY = y1;
          }

          const angle = Math.atan2(y2 - cornerY, x2 - cornerX);
          const endX = x2;
          const endY = y2;

          const ux = Math.cos(angle);
          const uy = Math.sin(angle);
          const px = -uy;
          const py = ux;

          const baseHeadX = endX - ux * headLen;
          const baseHeadY = endY - uy * headLen;

          const halfS = shaftWidth / 2;
          const halfH = headWidth / 2;

          const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          
          let d = '';
          if (dr === 2) {
            const dirY = Math.sign(y2 - y1);
            const dirX = Math.sign(x2 - x1);
            d = `M ${x1 - halfS * dirX} ${y1}
                 L ${x1 + halfS * dirX} ${y1}
                 L ${x1 + halfS * dirX} ${cornerY - halfS * dirY}
                 L ${baseHeadX} ${cornerY - halfS * dirY}
                 L ${baseHeadX + px * halfH} ${baseHeadY + py * halfH}
                 L ${endX} ${endY}
                 L ${baseHeadX - px * halfH} ${baseHeadY - py * halfH}
                 L ${baseHeadX} ${cornerY + halfS * dirY}
                 L ${x1 - halfS * dirX} ${cornerY + halfS * dirY} Z`;
          } else {
            const dirX = Math.sign(x2 - x1);
            const dirY = Math.sign(y2 - y1);
            d = `M ${x1} ${y1 - halfS * dirY}
                 L ${cornerX - halfS * dirX} ${y1 - halfS * dirY}
                 L ${cornerX - halfS * dirX} ${baseHeadY}
                 L ${baseHeadX + px * halfH} ${baseHeadY + py * halfH}
                 L ${endX} ${endY}
                 L ${baseHeadX - px * halfH} ${baseHeadY - py * halfH}
                 L ${cornerX + halfS * dirX} ${baseHeadY}
                 L ${cornerX + halfS * dirX} ${y1 + halfS * dirY}
                 L ${x1} ${y1 + halfS * dirY} Z`;
          }

          path.setAttribute('d', d);
          path.setAttribute('fill', arr.color || '#ffa726');
          path.setAttribute('opacity', '0.8');
          svg.appendChild(path);
        } else {
          const dx = x2 - x1;
          const dy = y2 - y1;
          const len = Math.hypot(dx, dy);
          if (len === 0) return;

          const ux = dx / len;
          const uy = dy / len;
          const px = -uy;
          const py = ux;

          const halfS = shaftWidth / 2;
          const halfH = headWidth / 2;

          const baseHeadX = x2 - ux * headLen;
          const baseHeadY = y2 - uy * headLen;

          const points = [
            `${x1 + px * halfS},${y1 + py * halfS}`,
            `${baseHeadX + px * halfS},${baseHeadY + py * halfS}`,
            `${baseHeadX + px * halfH},${baseHeadY + py * halfH}`,
            `${x2},${y2}`,
            `${baseHeadX - px * halfH},${baseHeadY - py * halfH}`,
            `${baseHeadX - px * halfS},${baseHeadY - py * halfS}`,
            `${x1 - px * halfS},${y1 - py * halfS}`
          ].join(' ');

          const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
          polygon.setAttribute('points', points);
          polygon.setAttribute('fill', arr.color || '#ffa726');
          polygon.setAttribute('opacity', '0.8');
          svg.appendChild(polygon);
        }
      });
    }

    function handlePointerDown(e, sqName) {
      if (e.button === 2) {
        if (premoveQueue.length > 0) {
          clearPremoves();
          return;
        }

        rightClickStartSquare = sqName;
        window.onpointerup = (upEvent) => {
          if (upEvent.button === 2) {
            const targetEl = document.elementFromPoint(upEvent.clientX, upEvent.clientY);
            const sqTarget = targetEl ? targetEl.closest('.square') : null;
            if (sqTarget) {
              const endSq = sqTarget.dataset.square;
              if (endSq === rightClickStartSquare) {
                if (redSquares.has(endSq)) redSquares.delete(endSq);
                else redSquares.add(endSq);
              } else {
                const existIdx = arrows.findIndex(a => a.from === rightClickStartSquare && a.to === endSq);
                if (existIdx >= 0) arrows.splice(existIdx, 1);
                else arrows.push({ from: rightClickStartSquare, to: endSq });
              }
              renderBoard();
            }
          }
          window.onpointerup = null;
        };
        return;
      }

      if (redSquares.size > 0 || arrows.length > 0) {
        redSquares.clear();
        arrows = [];
        renderBoard();
      }

      if (isReviewMode) {
        const currentStep = historyPositions[currentStepIndex] || historyPositions[0];
        const tempGame = new Chess(currentStep.fen);
        const piece = tempGame.get(sqName);
        if (piece) {
          selectedSquare = (selectedSquare === sqName) ? null : sqName;
        } else {
          selectedSquare = null;
        }
        renderBoard();
        return;
      }

      if (currentStepIndex !== historyPositions.length - 1) {
        currentStepIndex = historyPositions.length - 1;
        renderBoard();
      }

      const piece = visualGame.get(sqName);

      if (piece && piece.color === playerColor) {
        selectedSquare = sqName;
        dragOriginSquare = sqName;
        isDragging = true;

        const sqEl = document.querySelector(`.square[data-square="${sqName}"]`);
        const rect = sqEl.getBoundingClientRect();

        const pieceKey = piece.color === 'w' ? piece.type.toUpperCase() : piece.type.toLowerCase();
        dragPieceEl.style.backgroundImage = `url("${pieceImages[pieceKey]}")`;
        dragPieceEl.style.width = (rect.width * 0.9) + 'px';
        dragPieceEl.style.height = (rect.height * 0.9) + 'px';
        dragPieceEl.style.display = 'block';
        updateDragPosition(e, rect.width * 0.45, rect.height * 0.45);

        const originPieceEl = document.getElementById(`piece-${sqName}`);
        if (originPieceEl) originPieceEl.classList.add('dragging-source');

        window.onpointermove = (mv) => isDragging && updateDragPosition(mv, rect.width * 0.45, rect.height * 0.45);
        window.onpointerup = handlePointerUp;
        renderBoard();
      } else if (selectedSquare) {
        handleMoveAttempt(selectedSquare, sqName, true);
      }
    }

    function updateDragPosition(e, halfW = 30, halfH = 30) {
      dragPieceEl.style.transform = `translate3d(${e.clientX - halfW}px, ${e.clientY - halfH}px, 0)`;
    }

    function handlePointerUp(e) {
      if (!isDragging) return;
      isDragging = false;
      dragPieceEl.style.display = 'none';
      window.onpointermove = null;
      window.onpointerup = null;

      const targetEl = document.elementFromPoint(e.clientX, e.clientY);
      const targetSquareEl = targetEl ? targetEl.closest('.square') : null;

      if (targetSquareEl) {
        const targetSq = targetSquareEl.dataset.square;
        if (targetSq !== dragOriginSquare) {
          handleMoveAttempt(dragOriginSquare, targetSq, false);
        } else {
          renderBoard();
        }
      } else {
        renderBoard();
      }
    }

    function handleMoveAttempt(fromSq, toSq, shouldAnimate) {
      if (puzzleMode && (puzzleBusy || puzzleDone || game.turn() !== playerColor)) {
        selectedSquare = null;
        renderBoard();
        return;
      }
      const isMyTurn = (game.turn() === playerColor && premoveQueue.length === 0);

      if (isMyTurn) {
        const validMoves = game.moves({ square: fromSq, verbose: true });
        const isValid = validMoves.some(m => m.to === toSq);

        if (isValid) {
          verifyAndMakeMove(fromSq, toSq, shouldAnimate);
        } else {
          playSound('illegal');
          selectedSquare = null;
          renderBoard();
        }
      } else {
        const isValidPremove = !game.game_over() && getPremoveTargets(fromSq).includes(toSq);

        if (isValidPremove) {
          if (premoveQueue.length >= 10) premoveQueue.shift();
          premoveQueue.push({ from: fromSq, to: toSq, promotion: 'q' });
          syncVisualGame();
          selectedSquare = null;
          renderBoard();
        } else {
          playSound('illegal');
          selectedSquare = null;
          renderBoard();
        }
      }
    }

    function verifyAndMakeMove(fromSq, toSq, shouldAnimate) {
      const piece = game.get(fromSq);
      if (!piece) return;

      const isPawnPromotion = (piece.type === 'p') &&
        ((piece.color === 'w' && toSq[1] === '8') || (piece.color === 'b' && toSq[1] === '1'));

      if (isPawnPromotion) {
        const testMove = game.move({ from: fromSq, to: toSq, promotion: 'q' });
        if (!testMove) {
          playSound('illegal');
          selectedSquare = null;
          renderBoard();
          return;
        }
        game.undo();
        pendingPromotion = { from: fromSq, to: toSq, animate: shouldAnimate };
        openPromotionModal(piece.color);
        return;
      }

      executePlayerMove(fromSq, toSq, 'q', shouldAnimate);
    }

    function openPromotionModal(color) {
      const modal = document.getElementById('promo-modal');
      const container = document.getElementById('promo-options');
      container.innerHTML = '';

      const pieces = ['q', 'r', 'b', 'n'];
      pieces.forEach(p => {
        const key = color === 'w' ? p.toUpperCase() : p;
        const div = document.createElement('div');
        div.className = 'promo-piece';
        div.innerHTML = `<img src="${pieceImages[key]}">`;
        div.onclick = () => {
          modal.style.display = 'none';
          if (pendingPromotion) {
            executePlayerMove(pendingPromotion.from, pendingPromotion.to, p, pendingPromotion.animate);
            pendingPromotion = null;
          }
        };
        container.appendChild(div);
      });
      modal.style.display = 'flex';
    }

    function executePlayerMove(fromSq, toSq, promoPiece, shouldAnimate) {
      const piece = game.get(fromSq);
      const isCastling = (piece && piece.type === 'k' && Math.abs(fromSq.charCodeAt(0) - toSq.charCodeAt(0)) === 2);

      const performMove = () => {
        const move = game.move({ from: fromSq, to: toSq, promotion: promoPiece });
        if (move) {
          lastMove = move;
          selectedSquare = null;

          if (game.in_check()) {
            playSound('check');
          } else if (move.captured) {
            playSound('capture');
          } else if (move.promotion) {
            playSound('promote');
          } else {
            playSound('moveself');
          }

          const stepObj = {
            fen: game.fen(),
            san: move.san,
            move: move,
            quality: null,
            evalScore: 0,
            bestMoveSan: null,
            by: 'player'
          };

          historyPositions.push(stepObj);
          currentStepIndex = historyPositions.length - 1;
          if (onlineMode) sendOnline({ type: 'move', from: fromSq, to: toSq, promotion: promoPiece || 'q', t: playerTimeLeft });

          syncVisualGame();
          renderBoard();
          updateLiveMovesSidebar();
          updateClockDisplay();

          if (puzzleMode) { puzzleAfterPlayerMove(move); return; }
          if (checkGameEnd()) return;
          if (!onlineMode) botReact('player', move);

          if (!onlineMode) {
            const thinkDelay = Math.floor(Math.random() * 500) + 500;
            setTimeout(makeBotMove, thinkDelay);
          }
        } else {
          playSound('illegal');
          selectedSquare = null;
          syncVisualGame();
          renderBoard();
        }
      };

      if (shouldAnimate) {
        animatePieceMove(fromSq, toSq, isCastling, true, performMove);
      } else {
        performMove();
      }
    }

    function makeBotMove() {
      if (game.game_over()) return;

      const moves = game.moves({ verbose: true });
      if (moves.length === 0) return;

      function fallbackMove() {
        const best = moves[Math.floor(Math.random() * moves.length)];
        applyBotMove(best.from, best.to, best.promotion || 'q');
      }

      if (!stockfishWorker) {
        fallbackMove();
        return;
      }

      const params = botParams(botElo);
      if (Math.random() < params.blunder) {
        fallbackMove();
        return;
      }

      stockfishWorker.postMessage('position fen ' + game.fen());
      stockfishWorker.postMessage(`go depth ${params.depth} movetime ${params.movetime}`);

      const onStockfishMessage = function(e) {
        const line = e.data;
        if (typeof line === 'string' && line.startsWith('bestmove')) {
          stockfishWorker.removeEventListener('message', onStockfishMessage);
          const parts = line.split(' ');
          const moveUci = parts[1];
          if (moveUci && moveUci !== '(none)') {
            const fromSq = moveUci.substring(0, 2);
            const toSq = moveUci.substring(2, 4);
            const promo = moveUci.length > 4 ? moveUci[4] : 'q';
            applyBotMove(fromSq, toSq, promo);
          } else {
            fallbackMove();
          }
        }
      };

      stockfishWorker.addEventListener('message', onStockfishMessage);
    }

    function applyBotMove(fromSq, toSq, promo) {
      const piece = game.get(fromSq);
      const isCastling = (piece && piece.type === 'k' && Math.abs(fromSq.charCodeAt(0) - toSq.charCodeAt(0)) === 2);

      animatePieceMove(fromSq, toSq, isCastling, false, () => {
        const move = game.move({ from: fromSq, to: toSq, promotion: promo });
        if (!move) return;

        lastMove = move;

        if (game.in_check()) {
          playSound('check');
        } else if (move.captured) {
          playSound('capture');
        } else if (move.promotion) {
          playSound('promote');
        } else {
          playSound('moveopponent');
        }

        const stepObj = {
          fen: game.fen(),
          san: move.san,
          move: move,
          quality: null,
          evalScore: 0,
          bestMoveSan: null,
          by: 'bot'
        };

        historyPositions.push(stepObj);
        currentStepIndex = historyPositions.length - 1;

        updateLiveMovesSidebar();
        updateClockDisplay();

        if (puzzleMode) { puzzleAfterOpponentMove(); return; }
        if (checkGameEnd()) return;
        if (!onlineMode) botReact('bot', move);

        if (premoveQueue.length > 0) {
          const nextPm = premoveQueue.shift();
          
          const validMoves = game.moves({ square: nextPm.from, verbose: true });
          const isValidPremove = validMoves.some(m => m.to === nextPm.to);

          if (isValidPremove) {
            executePlayerMove(nextPm.from, nextPm.to, 'q', false);
          } else {
            premoveQueue = [];
            syncVisualGame();
            playSound('illegal');
            renderBoard();
          }
        } else {
          syncVisualGame();
          renderBoard();
        }
      });
    }

    function updateLiveMovesSidebar() {
      const listEl = document.getElementById('live-moves-scroll');
      listEl.innerHTML = '';

      document.getElementById('turn-badge').innerText = game.turn() === 'w' ? 'Lượt Trắng' : 'Lượt Đen';

      for (let i = 1; i < historyPositions.length; i += 2) {
        const moveNumber = Math.ceil(i / 2);
        const whiteStep = historyPositions[i];
        const blackStep = historyPositions[i + 1];

        const row = document.createElement('div');
        row.className = 'move-row';
        row.innerHTML = `<span style="color:#777;">${moveNumber}.</span>`;

        const wCell = document.createElement('div');
        wCell.className = `move-cell ${currentStepIndex === i ? 'active-step' : ''}`;
        wCell.innerText = whiteStep.san;
        wCell.onclick = () => goToStep(i);
        row.appendChild(wCell);

        if (blackStep) {
          const bCell = document.createElement('div');
          bCell.className = `move-cell ${currentStepIndex === (i + 1) ? 'active-step' : ''}`;
          bCell.innerText = blackStep.san;
          bCell.onclick = () => goToStep(i + 1);
          row.appendChild(bCell);
        }
        listEl.appendChild(row);
      }
      listEl.scrollTop = listEl.scrollHeight;
    }

    function updateReviewMovesList() {
      const listEl = document.getElementById('review-moves-scroll');
      listEl.innerHTML = '';

      for (let i = 1; i < historyPositions.length; i += 2) {
        const moveNumber = Math.ceil(i / 2);
        const whiteStep = historyPositions[i];
        const blackStep = historyPositions[i + 1];

        const row = document.createElement('div');
        row.className = 'move-row';
        row.innerHTML = `<span style="color:#777;">${moveNumber}.</span>`;

        const wCell = document.createElement('div');
        wCell.className = `move-cell ${currentStepIndex === i ? 'active-step' : ''}`;
        const wCat = reviewCategories.find(c => c.key === whiteStep.quality);
        wCell.innerHTML = `${wCat ? `<img class="cell-eval-icon" src="${wCat.src}">` : ''} <span>${whiteStep.san}</span>`;
        wCell.onclick = () => goToStep(i);
        row.appendChild(wCell);

        if (blackStep) {
          const bCell = document.createElement('div');
          bCell.className = `move-cell ${currentStepIndex === (i + 1) ? 'active-step' : ''}`;
          const bCat = reviewCategories.find(c => c.key === blackStep.quality);
          bCell.innerHTML = `${bCat ? `<img class="cell-eval-icon" src="${bCat.src}">` : ''} <span>${blackStep.san}</span>`;
          bCell.onclick = () => goToStep(i + 1);
          row.appendChild(bCell);
        }
        listEl.appendChild(row);
      }

      const activeEl = listEl.querySelector('.active-step');
      if (activeEl) activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

      updateCoachFeedback();
    }

    function updateCoachFeedback() {
      const currentStep = historyPositions[currentStepIndex];
      const coachTextEl = document.getElementById('coach-review-text');
      const evalBadgeEl = document.getElementById('coach-eval-badge');

      if (!currentStep || currentStepIndex === 0) {
        coachTextEl.innerText = "Trận đấu bắt đầu.";
        evalBadgeEl.innerText = "+0.00";
        return;
      }

      if (isReviewingGame) {
        return;
      }

      const cat = reviewCategories.find(c => c.key === currentStep.quality) || { text: 'nước đi bình thường' };
      const pieceName = currentStep.san;
      coachTextEl.innerText = `${pieceName} ${cat.text}`;

      evalBadgeEl.innerText = formatEval(currentStep.evalScore) + (currentStep.deep ? ' 🔬' : '');
    }

    function explainCurrentMove() {
      const currentStep = historyPositions[currentStepIndex];
      if (!currentStep || currentStepIndex === 0) {
        alert("Đây là vị trí bắt đầu ván đấu.");
        return;
      }

      if (isReviewingGame || !currentStep.quality) {
        showToast('Stockfish đang phân tích, đợi một chút nhé.');
        return;
      }
      const coachTextEl = document.getElementById('coach-review-text');
      const move = currentStep.move;
      const q = currentStep.quality;
      const best = currentStep.bestMoveSan;

      redSquares.clear();
      const prevPos = historyPositions[currentStepIndex - 1];
      arrows = [{ from: move.from, to: move.to }];

      const bestUci = prevPos && prevPos.bestUci;
      const playedUci = move.from + move.to + (move.promotion || '');
      if (bestUci && bestUci !== playedUci) {
        arrows.push({ from: bestUci.substring(0, 2), to: bestUci.substring(2, 4), color: '#81b64c' });
      }
      renderBoard();

      const lines = [];
      lines.push(`💡 Nước đi: ${currentStep.san} — ${(reviewCategories.find(c => c.key === q) || { text: '' }).text}`);

      if (typeof currentStep.winBefore === 'number') {
        const who = new Chess(prevPos.fen).turn() === 'w' ? 'Trắng' : 'Đen';
        lines.push(`📊 Cơ hội thắng của ${who}: ${currentStep.winBefore.toFixed(0)}% → ${currentStep.winAfter.toFixed(0)}% (mất ${((currentStep.winLoss || 0) * 100).toFixed(0)}%)`);
      }
      if (Math.abs(currentStep.evalScore || 0) >= 2500) {
        lines.push(`♚ Sau nước này có chiếu hết trong khoảng ${formatEval(currentStep.evalScore).replace(/^[+-]M/, '')} nước.`);
      }

      if (best && best !== currentStep.san) {
        const bestLine = pvToSan(prevPos.fen, prevPos.pvUci, 6);
        lines.push(`✅ Nước tốt hơn: ${best}` + (bestLine ? `\n   Đường đi gợi ý: ${bestLine}` : ''));
      }
      if (['Inaccuracy', 'Mistake', 'Blunder'].includes(q)) {
        const reply = pvToSan(currentStep.fen, currentStep.pvUci, 5);
        if (reply) lines.push(`⚠️ Đối thủ có thể đáp: ${reply}`);
      } else if (q === 'Brilliant') {
        lines.push('✨ Nước thí quân hay: bạn bỏ quân nhưng thế cờ vẫn tốt.');
      } else if (q === 'Best' || q === 'Critical') {
        lines.push('Đây là lựa chọn chính xác nhất theo máy.');
      }
      lines.push(currentStep.deep ? `🔬 Đã kiểm tra kỹ (độ sâu ~${currentStep.evalDepth || '?'}).` : (['Inaccuracy', 'Mistake', 'Blunder', 'Brilliant'].includes(q) ? '🔬 Bấm "Phân tích kỹ" để máy kiểm tra lại sâu hơn.' : ''));

      coachTextEl.innerText = lines.filter(Boolean).join('\n');
    }

    function goToStep(index) {
      if (index < 0 || index >= historyPositions.length) return;
      currentStepIndex = index;
      lastMove = historyPositions[index].move;
      selectedSquare = null;
      renderBoard();
      if (!isReviewMode) updateLiveMovesSidebar();
      else {
        updateReviewMovesList();
        drawEvalGraph();
      }
    }

    function stepMove(delta) {
      goToStep(currentStepIndex + delta);
    }

    function undoMove() {
      if (onlineMode || game.turn() !== playerColor || game.game_over() || isReviewMode) return;
      premoveQueue = [];
      botSay('undo', true);
      game.undo();
      game.undo();
      if (historyPositions.length > 2) {
        historyPositions.pop();
        historyPositions.pop();
      }
      currentStepIndex = historyPositions.length - 1;
      lastMove = historyPositions[currentStepIndex].move;
      selectedSquare = null;
      syncVisualGame();
      renderBoard();
      updateLiveMovesSidebar();
      updateClockDisplay();
    }

    function toggleResignPopup(e) {
      if (e) e.stopPropagation();
      if (game.game_over()) return;
      const popup = document.getElementById('resign-popup');
      popup.style.display = (popup.style.display === 'block') ? 'none' : 'block';
    }

    function hideResignPopup() {
      document.getElementById('resign-popup').style.display = 'none';
    }

    function confirmResign() {
      hideResignPopup();
      if (onlineMode) sendOnline({ type: 'resign' });
      gameTerminationReason = `${botName} chiến thắng - đối thủ bỏ cuộc`;
      triggerGameOver('loss', 'Bạn đã chấp nhận đầu hàng trận đấu');
    }

    document.addEventListener('click', (e) => {
      const popup = document.getElementById('resign-popup');
      const btnResign = document.querySelector('.btn-resign');
      if (popup && popup.style.display === 'block' && !popup.contains(e.target) && e.target !== btnResign) {
        popup.style.display = 'none';
      }
    });

    function checkGameEnd() {
      if (game.in_checkmate()) {
        const won = (game.turn() !== playerColor);
        gameTerminationReason = won ? "Player chiến thắng bằng chiếu hết" : `${botName} chiến thắng bằng chiếu hết`;
        triggerGameOver(won ? 'win' : 'loss', won ? 'Chiếu hết! Bạn đã chiến thắng.' : `Chiếu hết! ${botName} đã thắng.`);
        return true;
      } else if (game.in_draw()) {
        gameTerminationReason = "Ván cờ kết thúc với tỷ số hòa";
        triggerGameOver('draw', 'Hòa cờ!');
        return true;
      }
      return false;
    }

    function triggerGameOver(resultType, description) {
      gameFinished = true;
      clearInterval(timerInterval);
      const analyzeRow = document.getElementById('analyze-row');
      if (analyzeRow && !puzzleMode && historyPositions.length > 1) analyzeRow.style.display = 'block';
      const modal = document.getElementById('win-modal');
      const title = document.getElementById('win-modal-title');
      const icon = document.getElementById('win-modal-icon');
      const desc = document.getElementById('win-modal-desc');

      if (resultType === 'win') {
        icon.innerText = '🏆';
        title.innerText = 'Bạn đã thắng!';
      } else if (resultType === 'loss') {
        icon.innerText = '💀';
        title.innerText = 'Bạn đã thua!';
      } else {
        icon.innerText = '🤝';
        title.innerText = 'Hòa cờ!';
      }
      desc.innerText = description;
      modal.style.display = 'flex';
      if (!onlineMode && !puzzleMode) botSay(resultType === 'win' ? 'botLose' : (resultType === 'loss' ? 'botWin' : 'draw'), true, 9000);
    }

    function closeWinModal() {
      document.getElementById('win-modal').style.display = 'none';
    }

    function generatePGN() {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const dateStr = `${year}.${month}.${day}`;
      const timeStr = now.toTimeString().split(' ')[0] + " GMT+0000";

      let resultStr = "*";
      if (game.in_checkmate()) {
        resultStr = (game.turn() === 'b') ? "1-0" : "0-1";
      } else if (game.in_draw()) {
        resultStr = "1/2-1/2";
      } else if (gameTerminationReason.includes("bỏ cuộc")) {
        resultStr = (gameTerminationReason.includes("Player")) ? "1-0" : "0-1";
      }

      const whitePlayer = playerColor === 'w' ? "Player" : botName;
      const blackPlayer = playerColor === 'w' ? botName : "Player";
      const blackEloTag = (playerColor === 'w' && !onlineMode) ? `[BlackElo "${botElo}"]\n` : '';
      const whiteEloTag = (playerColor === 'b' && !onlineMode) ? `[WhiteElo "${botElo}"]\n` : '';

      let pgnHeader = `[Event "Live Chess"]\n` +
                      `[Site "Chess.com"]\n` +
                      `[Date "${dateStr}"]\n` +
                      `[Round "?"]\n` +
                      `[White "${whitePlayer}"]\n` +
                      `[Black "${blackPlayer}"]\n` +
                      `[Result "${resultStr}"]\n` +
                      `[TimeControl "${initialTime}"]\n` +
                      whiteEloTag +
                      blackEloTag +
                      `[Termination "${gameTerminationReason}"]\n` +
                      `[ECO "B00"]\n` +
                      `[EndTime "${timeStr}"]\n` +
                      `[Link "https://www.chess.com/game/live/186893202636?username=player"]\n\n`;

      let movesStr = "";
      for (let i = 1; i < historyPositions.length; i += 2) {
        const moveNum = Math.ceil(i / 2);
        const wMove = historyPositions[i].san;
        const bMove = historyPositions[i + 1] ? historyPositions[i + 1].san : "";
        movesStr += `${moveNum}. ${wMove} ${bMove} `.trim() + " ";
        if (moveNum % 6 === 0) movesStr += "\n";
      }

      movesStr += ` ${resultStr}`;
      return pgnHeader + movesStr.trim();
    }

    function copyPGN() {
      const pgnText = generatePGN();
      navigator.clipboard.writeText(pgnText).then(() => {
        alert("Đã sao chép PGN vào bộ nhớ tạm thành công!");
      }).catch(() => {
        prompt("Sao chép PGN của bạn:", pgnText);
      });
    }

    function drawEvalGraph() {
      const canvas = document.getElementById('eval-canvas');
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;

      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = '#333';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      if (historyPositions.length <= 1) return;

      const stepX = w / (Math.max(historyPositions.length - 1, 10));

      ctx.beginPath();
      ctx.moveTo(0, h / 2);

      historyPositions.forEach((hp, idx) => {
        const x = idx * stepX;
        const score = Math.max(-1000, Math.min(1000, hp.evalScore || 0));
        const y = (h / 2) - (score / 1000) * (h / 2 - 8);

        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      historyPositions.forEach((hp, idx) => {
        if (['Blunder', 'Mistake', 'Brilliant'].includes(hp.quality)) {
          const x = idx * stepX;
          const score = Math.max(-1000, Math.min(1000, hp.evalScore || 0));
          const y = (h / 2) - (score / 1000) * (h / 2 - 8);

          ctx.fillStyle = hp.quality === 'Brilliant' ? '#26c2a3' : '#e74c3c';
          ctx.beginPath();
          ctx.arc(x, y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      const currentX = currentStepIndex * stepX;
      ctx.strokeStyle = '#81b64c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(currentX, 0);
      ctx.lineTo(currentX, h);
      ctx.stroke();
    }

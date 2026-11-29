// Tải chess.js + stockfish.js về thư mục lib/ để chơi offline.
// Chạy: node scripts/download-libs.js   (thêm --strict để báo lỗi khi tải thất bại)
const https = require('https');
const fs = require('fs');
const path = require('path');

const strict = process.argv.includes('--strict');
const libDir = path.join(__dirname, '..', 'lib');
const files = [
  { name: 'chess.min.js', url: 'https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js', mustHave: 'Chess' },
  { name: 'stockfish.js', url: 'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js', mustHave: 'postMessage' }
];

function get(url, redirects = 5) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects > 0) {
        res.resume();
        return resolve(get(new URL(res.headers.location, url).toString(), redirects - 1));
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    }).on('error', reject).setTimeout(60000, function () { this.destroy(new Error('timeout')); });
  });
}

function isGood(file, mustHave) {
  try {
    const s = fs.readFileSync(file, 'utf8');
    return s.length > 10000 && s.includes(mustHave);
  } catch (e) { return false; }
}

// Bộ quân cờ đẹp hơn (Wikimedia). Chỉ tải khi chạy `npm run setup`; lỗi thì giữ bộ quân có sẵn.
const pieceDir = path.join(__dirname, '..', 'icon', 'pieces', 'classic');
const wikiPieces = {
  bp: 'c/c7/Chess_pdt45', br: 'f/ff/Chess_rdt45', bn: 'e/ef/Chess_ndt45', bb: '9/98/Chess_bdt45', bq: '4/47/Chess_qdt45', bk: 'f/f0/Chess_kdt45',
  wp: '4/45/Chess_plt45', wr: '7/72/Chess_rlt45', wn: '7/70/Chess_nlt45', wb: 'b/b1/Chess_blt45', wq: '1/15/Chess_qlt45', wk: '4/42/Chess_klt45'
};
async function upgradePieces() {
  const marker = path.join(pieceDir, '.wikimedia');
  if (fs.existsSync(marker)) return;
  fs.mkdirSync(pieceDir, { recursive: true });
  const got = {};
  try {
    for (const [name, p] of Object.entries(wikiPieces)) {
      const buf = await get('https://upload.wikimedia.org/wikipedia/commons/' + p + '.svg');
      if (!buf.toString('utf8').includes('<svg')) throw new Error('svg không hợp lệ');
      got[name] = buf;
    }
    for (const [name, buf] of Object.entries(got)) fs.writeFileSync(path.join(pieceDir, name + '.svg'), buf);
    fs.writeFileSync(marker, 'ok');
    console.log('✔ Đã tải bộ quân Cổ điển về máy (dùng được offline)');
  } catch (e) {
    console.log('ℹ Giữ các bộ quân cờ có sẵn (không tải được bộ đẹp hơn: ' + e.message + ')');
  }
}

(async () => {
  fs.mkdirSync(libDir, { recursive: true });
  if (strict) await upgradePieces();
  let failed = false;
  for (const f of files) {
    const dest = path.join(libDir, f.name);
    if (isGood(dest, f.mustHave)) { console.log('✔ Đã có', f.name); continue; }
    try {
      console.log('⬇ Đang tải', f.name, '...');
      const buf = await get(f.url);
      fs.writeFileSync(dest, buf);
      if (!isGood(dest, f.mustHave)) throw new Error('file tải về không hợp lệ');
      console.log('✔ Xong', f.name, '(' + Math.round(buf.length / 1024) + ' KB)');
    } catch (e) {
      failed = true;
      try { fs.unlinkSync(dest); } catch (_) {}
      console.error('✘ Không tải được ' + f.name + ': ' + e.message);
      console.error('  Tải tay tại: ' + f.url + '  rồi bỏ vào thư mục lib/');
    }
  }
  if (failed && strict) process.exit(1);
})();

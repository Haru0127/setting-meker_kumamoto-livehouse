const c = document.getElementById('c'), ctx = c.getContext('2d');
const bgFiles = ['page1.png', 'page2.png'];
let pages = [{ items: [], paths: [] }, { items: [], paths: [] }], pg = 0, bgImgs = [null, null];
let selIdx = -1, penMode = false, dragging = false, curPath = null, offX = 0, offY = 0;

// 固定フォーマット画像の事前読み込み
bgFiles.forEach((src, i) => {
  const img = new Image();
  img.onload = () => { bgImgs[i] = img; if (i === pg) applyBgSize(); };
  img.src = src + '?v=30';
});

function applyBgSize() {
  const img = bgImgs[pg];
  if (img) { c.width = 794; c.height = Math.round(img.height * (794 / img.width)); }
  else { c.width = 794; c.height = 1123; }
  draw();
}

function draw() {
  const cur = pages[pg];
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  if (bgImgs[pg]) ctx.drawImage(bgImgs[pg], 0, 0, c.width, c.height);
  ctx.lineWidth = 3; ctx.strokeStyle = '#ef4444'; ctx.lineCap = 'round';
  cur.paths.forEach(p => { if (p.length < 2) return; ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y); p.forEach(pt => ctx.lineTo(pt.x, pt.y)); ctx.stroke(); });
  cur.items.forEach((it, i) => {
    ctx.font = `bold ${it.size || 18}px sans-serif`;
    if (it.type === 'stamp') {
      ctx.fillStyle = it.color; ctx.fillRect(it.x - 28, it.y - 16, 56, 32);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.text, it.x, it.y);
    } else {
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      it.text.split('\n').forEach((ln, li) => {
        const w = ctx.measureText(ln).width;
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(it.x - 2, it.y + li * (it.size + 4) - 2, w + 4, it.size + 4);
        ctx.fillStyle = it.color || '#000'; ctx.fillText(ln, it.x, it.y + li * (it.size + 4));
      });
    }
    if (i === selIdx) { ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 2; ctx.strokeRect(it.x - 32, it.y - 20, 64, 40); }
  });
}

function chgPage(idx) { pg = idx; selIdx = -1; applyBgSize(); }

function getPos(e) {
  const r = c.getBoundingClientRect(), t = e.touches ? e.touches[0] : e;
  return { x: (t.clientX - r.left) * (c.width / r.width), y: (t.clientY - r.top) * (c.height / r.height) };
}
c.addEventListener('pointerdown', e => {
  const p = getPos(e), cur = pages[pg];
  if (penMode) { dragging = true; curPath = [p]; cur.paths.push(curPath); draw(); return; }
  selIdx = -1;
  for (let i = cur.items.length - 1; i >= 0; i--) {
    if (Math.abs(p.x - cur.items[i].x) < 60 && Math.abs(p.y - cur.items[i].y) < 35) { selIdx = i; dragging = true; offX = p.x - cur.items[i].x; offY = p.y - cur.items[i].y; break; }
  }
  draw();
});
c.addEventListener('pointermove', e => {
  if (!dragging) return; const p = getPos(e);
  if (penMode && curPath) { curPath.push(p); draw(); }
  else if (selIdx >= 0) { pages[pg].items[selIdx].x = p.x - offX; pages[pg].items[selIdx].y = p.y - offY; draw(); }
});
window.addEventListener('pointerup', () => { dragging = false; curPath = null; });

function addText() { const t = prompt('入力文字（改行は \\n ）:', '1ch Vo'); if (t) { pages[pg].items.push({ type: 'text', text: t.replace(/\\n/g, '\n'), x: 200, y: 200, size: 18, color: '#000' }); selIdx = pages[pg].items.length - 1; draw(); } }
function editSelText() { if (selIdx >= 0) { const t = prompt('文字を修正:', pages[pg].items[selIdx].text); if (t !== null) { pages[pg].items[selIdx].text = t; draw(); } } }
function addStamp(text, color) { pages[pg].items.push({ type: 'stamp', text, color, x: 350, y: 300, size: 16 }); selIdx = pages[pg].items.length - 1; draw(); }
function togglePen() { penMode = !penMode; document.getElementById('penBtn').classList.toggle('active', penMode); }
function moveSel(dx, dy) { if (selIdx >= 0) { pages[pg].items[selIdx].x += dx; pages[pg].items[selIdx].y += dy; draw(); } }
function resizeSel(d) { if (selIdx >= 0) { pages[pg].items[selIdx].size = Math.max(10, (pages[pg].items[selIdx].size || 18) + d); draw(); } }
function delSelected() { const cur = pages[pg]; if (selIdx >= 0) { cur.items.splice(selIdx, 1); selIdx = -1; draw(); } else if (cur.paths.length) { cur.paths.pop(); draw(); } }
function resetAll() { if (confirm('書き込みをすべて消去しますか？')) { pages[pg] = { items: [], paths: [] }; selIdx = -1; draw(); } }

function saveJSON() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ pages })], { type: 'application/json' }));
  a.download = `PA_data_${new Date().toISOString().slice(0,10)}.json`; a.click();
}
document.getElementById('jsonIn').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => { const d = JSON.parse(ev.target.result); if (d.pages) { pages = d.pages; selIdx = -1; draw(); alert('データを復元しました！'); } };
  r.readAsText(f); e.target.value = '';
};
function savePNG() { selIdx = -1; draw(); const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = `PA_page${pg + 1}.png`; a.click(); }
draw();

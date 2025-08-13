
/* app.js for final release - full functionality restored */
document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('year'); if(yearEl) yearEl.textContent = new Date().getFullYear();
  initHeader();
  if(document.getElementById('art-grid') || document.getElementById('gallery-preview-grid')) initGallery();
  if(document.getElementById('fashion-canvas')) initCustomizer();
  if(document.getElementById('avatar-svg')) initAvatarRoom();
});

function initHeader(){
  document.querySelectorAll('.main-nav a').forEach(a=>{
    try{
      if(location.pathname.endsWith(a.getAttribute('href'))) a.style.color = '#fff';
    }catch(e){}
  });
  const menu = document.getElementById('menu-toggle');
  menu?.addEventListener('click', ()=>{
    const nav = document.querySelector('.main-nav');
    if(nav.style.display === 'flex') nav.style.display = '';
    else nav.style.display = 'flex';
  });
}

/* ---------- Gallery data & UI ---------- */
const ARTWORKS = [
  {id:'a1', title:'Starry Field', artist:'Vincent G.', style:'impressionism', period:'1889', src:'assets/art1.jpg'},
  {id:'a2', title:'Blue Portrait', artist:'A. Rivera', style:'modern', period:'1932', src:'assets/art2.jpg'},
  {id:'a3', title:'Classical Still Life', artist:'Unknown', style:'classical', period:'1702', src:'assets/art3.jpg'},
  {id:'a4', title:'Abstract Waves', artist:'S. Noor', style:'contemporary', period:'2019', src:'assets/art4.jpg'},
  {id:'a5', title:'Sunset Study', artist:'F. Monet', style:'impressionism', period:'1875', src:'assets/art5.jpg'},
  {id:'a6', title:'Geometric Play', artist:'M. Chen', style:'modern', period:'2001', src:'assets/art6.jpg'}
];

function initGallery(){
  const grid = document.getElementById('art-grid') || document.getElementById('gallery-preview-grid');
  const wardrobe = document.getElementById('wardrobe');
  if(!grid) return;
  function render(list){
    grid.innerHTML = '';
    list.forEach(a=>{
      const card = document.createElement('article');
      card.className = 'card';
      card.innerHTML = `
        <img draggable="true" data-id="${a.id}" src="${a.src}" alt="${a.title} by ${a.artist}">
        <h4>${a.title}</h4>
        <small>${a.artist} · ${a.period} · ${a.style}</small>
      `;
      grid.appendChild(card);

      // dragstart attach
      const img = card.querySelector('img');
      img.addEventListener('dragstart', ev=> {
        ev.dataTransfer.setData('text/art-id', a.id);
      });
      img.addEventListener('click', ()=> selectArtworkById(a.id));
    });

    // wardrobe thumbnails (if present)
    if(wardrobe){
      wardrobe.innerHTML = '';
      list.slice(0,6).forEach(a=>{
        const t = document.createElement('div');
        t.innerHTML = `<img draggable="true" data-id="${a.id}" src="${a.src}" alt="${a.title}">`;
        const im = t.querySelector('img');
        im.addEventListener('dragstart', ev=> ev.dataTransfer.setData('text/art-id', a.id));
        wardrobe.appendChild(t);
      });
    }
  }
  // initial render: if preview grid -> show 4 items else all
  render(grid.id === 'gallery-preview-grid' ? ARTWORKS.slice(0,4) : ARTWORKS);

  const search = document.getElementById('gallery-search');
  const filter = document.getElementById('gallery-filter');
  if(search) search.addEventListener('input', (e)=>{
    const q = e.target.value.toLowerCase();
    const filtered = ARTWORKS.filter(a=> `${a.title} ${a.artist} ${a.style} ${a.period}`.toLowerCase().includes(q));
    render(filtered);
  });
  if(filter) filter.addEventListener('change', (e)=>{
    const val = e.target.value;
    const filtered = val === 'all' ? ARTWORKS : ARTWORKS.filter(a=> a.style === val);
    render(filtered);
  });
}

/* ---------- Customizer (canvas) ---------- */
function initCustomizer(){
  const canvas = document.getElementById('fashion-canvas');
  const ctx = canvas.getContext('2d');
  let selectedArt = null;
  const placed = [];

  // draw base clothing shape and placed arts
  function draw(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();
    ctx.fillStyle = '#f2f4f7';
    ctx.strokeStyle = '#e0e6ef';
    ctx.lineWidth = 2;
    roundRect(ctx,140,120,320,440,24);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    placed.forEach(p=>{
      ctx.save();
      ctx.globalAlpha = p.opacity ?? 1;
      ctx.translate(p.x,p.y);
      ctx.rotate(p.rot||0);
      ctx.scale(p.scale||1,p.scale||1);
      ctx.drawImage(p.img,-p.img.width/2,-p.img.height/2,p.img.width,p.img.height);
      ctx.restore();
    });
  }
  function roundRect(ctx,x,y,w,h,r){
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  draw();

  document.getElementById('place-art')?.addEventListener('click', ()=>{
    if(!selectedArt){ alert('Select an artwork from the gallery first.'); return; }
    const img = new Image();
    img.src = selectedArt.src;
    img.onload = ()=>{
      const p = {img, x:300, y:360, scale:0.6, rot:0, opacity:document.getElementById('art-opacity').value/100};
      placed.push(p);
      draw();
      refreshSelectedPreview();
    };
  });
  document.getElementById('reset-canvas')?.addEventListener('click', ()=>{
    placed.length=0; draw(); document.getElementById('selected-art-preview').innerHTML='';
  });
  document.getElementById('art-opacity')?.addEventListener('input',(e)=>{
    if(placed.length) placed[placed.length-1].opacity = e.target.value/100;
    draw();
  });

  // wheel to scale last
  canvas.addEventListener('wheel',(e)=>{
    if(!placed.length) return;
    e.preventDefault();
    const last = placed[placed.length-1];
    last.scale *= (1 - Math.sign(e.deltaY)*0.05);
    last.scale = Math.max(0.1, Math.min(4, last.scale));
    draw();
  });
  // drag last placed
  let dragging=false, dragOffset={x:0,y:0}, rotStart=null;
  canvas.addEventListener('pointerdown',(e)=>{
    const rect = canvas.getBoundingClientRect();
    const x=e.clientX-rect.left, y=e.clientY-rect.top;
    if(!placed.length) return;
    const last = placed[placed.length-1];
    const w = last.img.width*last.scale, h = last.img.height*last.scale;
    if(x > last.x - w && x < last.x + w && y > last.y - h && y < last.y + h){
      dragging=true;
      dragOffset.x = x - last.x; dragOffset.y = y - last.y;
    }
    if(e.shiftKey) rotStart = {x,y,rot:last.rot};
  });
  window.addEventListener('pointermove',(e)=>{
    if(dragging && placed.length){
      const rect = canvas.getBoundingClientRect();
      const x=e.clientX-rect.left, y=e.clientY-rect.top;
      const last = placed[placed.length-1];
      last.x = x - dragOffset.x; last.y = y - dragOffset.y;
      draw();
    }
    if(rotStart && placed.length){
      const rect = canvas.getBoundingClientRect();
      const x=e.clientX-rect.left, y=e.clientY-rect.top;
      const last = placed[placed.length-1];
      const dx = x - rotStart.x, dy = y - rotStart.y;
      last.rot = rotStart.rot + (dx+dy)*0.01;
      draw();
    }
  });
  window.addEventListener('pointerup',()=>{ dragging=false; rotStart=null });

  document.getElementById('download-design')?.addEventListener('click', ()=>{
    const link = document.createElement('a');
    link.download = 'avatARTS-design.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  });

  // selection from gallery
  window.selectArtworkById = function(id){
    const art = ARTWORKS.find(a=>a.id===id);
    if(!art) return;
    selectedArt = art;
    refreshSelectedPreview();
  };
  function refreshSelectedPreview(){
    const preview = document.getElementById('selected-art-preview');
    if(!preview) return;
    preview.innerHTML = '';
    if(selectedArt){
      const img = document.createElement('img');
      img.src = selectedArt.src; img.alt = selectedArt.title;
      preview.appendChild(img);
    }
  }
}

/* ---------- Avatar dressing room ---------- */
function initAvatarRoom(){
  const avatarSvg = document.getElementById('avatar-svg');
  const clothesLayer = document.getElementById('clothes-layer');
  const skinSelect = document.getElementById('skin-tone');
  const saved = document.getElementById('saved-designs');

  skinSelect?.addEventListener('change', e=>{
    const color = e.target.value;
    document.getElementById('avatar-head').setAttribute('fill', color);
  });

  const stage = document.getElementById('avatar-stage');
  stage?.addEventListener('dragover', ev=> ev.preventDefault());
  stage?.addEventListener('drop', ev=>{
    ev.preventDefault();
    const artId = ev.dataTransfer.getData('text/art-id');
    const art = ARTWORKS.find(a=>a.id===artId);
    if(!art) return;
    const x = 200, y = 260;
    const img = document.createElementNS('http://www.w3.org/2000/svg','image');
    img.setAttributeNS('http://www.w3.org/1999/xlink','href', art.src);
    img.setAttribute('width', 220); img.setAttribute('height', 180);
    img.setAttribute('x', x-110); img.setAttribute('y', y-90);
    img.dataset.id = art.id;
    img.addEventListener('click', ()=> { if(confirm('Remove this item?')) { img.remove(); refreshSaved(); }});
    document.getElementById('clothes-layer').appendChild(img);
    refreshSaved();
  });

  document.getElementById('download-avatar')?.addEventListener('click', ()=>{
    const svg = document.getElementById('avatar-svg');
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], {type: 'image/svg+xml;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = ()=> {
      const canvas = document.createElement('canvas');
      canvas.width = img.width; canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img,0,0);
      const a = document.createElement('a');
      a.download = 'avatARTS-avatar.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });

  document.getElementById('clear-wardrobe')?.addEventListener('click', ()=>{
    if(confirm('Clear all clothes?')) { document.getElementById('clothes-layer').innerHTML = ''; refreshSaved(); }
  });

  function refreshSaved(){
    saved && (saved.innerHTML = '');
    const layer = document.getElementById('clothes-layer');
    if(!layer) return;
    Array.from(layer.children).forEach((el,i)=>{
      const img = document.createElement('img');
      img.src = el.getAttribute('href') || el.getAttributeNS('http://www.w3.org/1999/xlink','href');
      img.title = 'Placed ' + (el.dataset.id || i);
      img.addEventListener('click', ()=> { if(confirm('Remove this item?')) { el.remove(); refreshSaved(); }});
      saved && saved.appendChild(img);
    });
  }
}

// app.js - productos y carrito en localStorage

// Helpers
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2,8); }
function escapeHtml(s){ if (!s) return ''; return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }
function readFileAsDataURL(file){ return new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); }); }

// ---------- AUTH CHECK (home) ----------
const session = window.MT && window.MT.getSession ? window.MT.getSession() : null;
if (document.getElementById('userName')) {
  if (!session) { window.location.href = 'index.html'; }
  else { document.getElementById('userName').textContent = session.email; }
}
if (document.getElementById('btnLogout')) {
  document.getElementById('btnLogout').addEventListener('click', () => {
    localStorage.removeItem('mt_session');
    window.location.href = 'index.html';
  });
}

// ---------- PRODUCTS STORAGE ----------
function loadProducts(){ return JSON.parse(localStorage.getItem('mt_products') || '[]'); }
function saveProducts(list){ localStorage.setItem('mt_products', JSON.stringify(list)); }

// ---------- PRODUCT FORM (home) ----------
const productForm = document.getElementById('productForm');
const prodImage = document.getElementById('prodImage');
const preview = document.getElementById('preview');

if (prodImage) {
  prodImage.addEventListener('change', () => {
    const f = prodImage.files[0];
    if (!f) { preview.src=''; preview.classList.add('hidden'); return; }
    preview.src = URL.createObjectURL(f);
    preview.classList.remove('hidden');
  });
}

if (productForm) {
  productForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('prodName').value.trim();
    const desc = document.getElementById('prodDesc').value.trim();
    const price = parseFloat(document.getElementById('prodPrice').value) || 0;
    const file = prodImage.files[0];

    let imageData = '';
    if (file) imageData = await readFileAsDataURL(file);

    const products = loadProducts();
    products.unshift({
      id: uid(),
      nombre: name,
      descripcion: desc,
      precio: price,
      image: imageData,
      seller: session ? session.email : 'anon',
      createdAt: Date.now()
    });
    saveProducts(products);

    productForm.reset();
    if (preview) { preview.src=''; preview.classList.add('hidden'); }
    renderProducts();
  });
}

// ---------- RENDER PRODUCTS ----------
const productsGrid = document.getElementById('productsGrid');
const productsCount = document.getElementById('productsCount');
const myProductsToggleAll = document.getElementById('showAll');
const myProductsToggleMine = document.getElementById('showMine');
const searchInput = document.getElementById('searchInput');

let currentFilter = 'all';
if (myProductsToggleAll) myProductsToggleAll.addEventListener('click', ()=>{ currentFilter='all'; renderProducts(); });
if (myProductsToggleMine) myProductsToggleMine.addEventListener('click', ()=>{ currentFilter='mine'; renderProducts(); });
if (searchInput) searchInput.addEventListener('input', ()=> renderProducts());

function renderProducts() {
  const list = loadProducts();
  const term = (searchInput && searchInput.value) ? searchInput.value.toLowerCase().trim() : '';
  let filtered = list.filter(p => {
    if (currentFilter === 'mine' && session) return p.seller === session.email;
    return true;
  });
  if (term) filtered = filtered.filter(p => (p.nombre||'').toLowerCase().includes(term) || (p.descripcion||'').toLowerCase().includes(term));
  if (productsGrid) {
    productsGrid.innerHTML = '';
    filtered.forEach(p => {
      const col = document.createElement('div'); col.className='card-pro';
      col.innerHTML = `
        <div class="card-pro">
          <img src="${p.image || 'https://via.placeholder.com/600x400'}" alt="${escapeHtml(p.nombre)}">
          <div class="body">
            <h6>${escapeHtml(p.nombre)}</h6>
            <div class="small-muted">${escapeHtml(p.descripcion||'')}</div>
            <div class="mt-auto d-flex justify-content-between align-items-center">
              <strong>$${Number(p.precio).toFixed(2)}</strong>
              <div class="actions">
                <button class="btn btn-sm btn-outline-primary btn-view">Detalles</button>
                <button class="btn btn-sm btn-success btn-add">Agregar</button>
              </div>
            </div>
          </div>
        </div>
      `;
      col.querySelector('.btn-view').addEventListener('click', ()=> openDetail(p));
      col.querySelector('.btn-add').addEventListener('click', ()=> addToCart(p));
      productsGrid.appendChild(col);
    });
  }
  if (productsCount) productsCount.textContent = `${filtered.length} productos`;
  renderMyList();
}

// ---------- MY PRODUCTS LIST ----------
function renderMyList() {
  const container = document.getElementById('myProductsList');
  if (!container) return;
  const list = loadProducts().filter(p => session && p.seller === session.email);
  container.innerHTML = '';
  if (list.length === 0) container.innerHTML = '<small class="small-muted">No hay productos tuyos aún.</small>';
  list.forEach(p => {
    const div = document.createElement('div'); div.className='mb-2';
    div.innerHTML = `<strong>${escapeHtml(p.nombre)}</strong> - $${Number(p.precio).toFixed(2)} <button class="btn btn-sm btn-outline-secondary ms-2 btn-edit">Editar</button>`;
    div.querySelector('.btn-edit').addEventListener('click', ()=> openEditFromList(p));
    container.appendChild(div);
  });
}

// ---------- DETAIL / EDIT / DELETE ----------
let currentDetail = null;

function openDetail(p) {
  currentDetail = p;
  document.getElementById('detailImg').src = p.image || 'https://via.placeholder.com/600x400';
  document.getElementById('detailName').textContent = p.nombre;
  document.getElementById('detailDesc').textContent = p.descripcion || '';
  document.getElementById('detailPrice').textContent = `$${Number(p.precio).toFixed(2)}`;
  document.getElementById('detailSeller').textContent = p.seller ? `Vendedor: ${p.seller}` : '';
  // owner actions
  const isOwner = session && p.seller === session.email;
  document.getElementById('openEdit').classList.toggle('hidden', !isOwner);
  document.getElementById('deleteProduct').classList.toggle('hidden', !isOwner);
  const modal = new bootstrap.Modal(document.getElementById('detailModal'));
  modal.show();
}

document.getElementById('deleteProduct')?.addEventListener('click', async ()=> {
  if (!currentDetail) return;
  if (!confirm('Eliminar producto?')) return;
  let list = loadProducts().filter(x => x.id !== currentDetail.id);
  saveProducts(list);
  bootstrap.Modal.getInstance(document.getElementById('detailModal')).hide();
  renderProducts();
});

function openEditFromList(p) {
  currentDetail = p;
  document.getElementById('editName').value = p.nombre;
  document.getElementById('editDesc').value = p.descripcion || '';
  document.getElementById('editPrice').value = p.precio;
  const modal = new bootstrap.Modal(document.getElementById('editModal'));
  modal.show();
}

document.getElementById('editForm')?.addEventListener('submit', async (e)=> {
  e.preventDefault();
  if (!currentDetail) return;
  const newName = document.getElementById('editName').value.trim();
  const newDesc = document.getElementById('editDesc').value.trim();
  const newPrice = parseFloat(document.getElementById('editPrice').value) || 0;
  const newFile = document.getElementById('editImage').files[0];
  let products = loadProducts();
  const idx = products.findIndex(x=>x.id===currentDetail.id);
  if (idx === -1) return;
  if (newFile) {
    const data = await readFileAsDataURL(newFile);
    products[idx] = { ...products[idx], nombre: newName, descripcion: newDesc, precio: newPrice, image: data };
  } else {
    products[idx] = { ...products[idx], nombre: newName, descripcion: newDesc, precio: newPrice };
  }
  saveProducts(products);
  bootstrap.Modal.getInstance(document.getElementById('editModal')).hide();
  renderProducts();
});

// ---------- CART ----------
function loadCart(){ return JSON.parse(localStorage.getItem('mt_cart') || '[]'); }
function saveCart(c){ localStorage.setItem('mt_cart', JSON.stringify(c)); updateCartUI(); }

function addToCart(p){
  const cart = loadCart();
  const found = cart.find(x=>x.id===p.id);
  if (found) found.qty++;
  else cart.push({ id:p.id, nombre:p.nombre, precio:p.precio, qty:1 });
  saveCart(cart);
  alert('Agregado al carrito');
}

function updateCartUI(){
  const cart = loadCart();
  document.getElementById('cartCount').textContent = cart.reduce((s,x)=>s+x.qty,0);
  const listEl = document.getElementById('cartList');
  if (!listEl) return;
  listEl.innerHTML = '';
  let total = 0;
  cart.forEach(item => {
    total += item.precio * item.qty;
    const li = document.createElement('li'); li.className='list-group-item d-flex justify-content-between align-items-center';
    li.innerHTML = `<div><strong>${escapeHtml(item.nombre)}</strong><br>$${Number(item.precio).toFixed(2)} x ${item.qty}</div>
                    <div>
                      <button class="btn btn-sm btn-secondary btn-dec">-</button>
                      <button class="btn btn-sm btn-secondary btn-inc">+</button>
                      <button class="btn btn-sm btn-danger btn-rem">Quitar</button>
                    </div>`;
    li.querySelector('.btn-inc').addEventListener('click', ()=>{ item.qty++; saveCart(cart); });
    li.querySelector('.btn-dec').addEventListener('click', ()=>{ if(item.qty>1){ item.qty--; saveCart(cart); } });
    li.querySelector('.btn-rem').addEventListener('click', ()=>{ const idx = cart.findIndex(x=>x.id===item.id); if(idx>=0){ cart.splice(idx,1); saveCart(cart); } });
    listEl.appendChild(li);
  });
  document.getElementById('cartTotal').textContent = total.toFixed(2);
}

document.getElementById('btnCart')?.addEventListener('click', ()=> new bootstrap.Modal(document.getElementById('cartModal')).show());
document.getElementById('checkout')?.addEventListener('click', ()=> {
  if (!confirm('Simular pago y vaciar carrito?')) return;
  localStorage.removeItem('mt_cart'); updateCartUI(); alert('Pago simulado. Gracias :)');
});

updateCartUI();
renderProducts();

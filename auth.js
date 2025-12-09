// auth.js - maneja registro, login y sesión (localStorage)

function toast(targetId, msg, type='danger') {
  const el = document.getElementById(targetId);
  if (!el) return;
  el.innerHTML = `<div class="alert alert-${type}" role="alert">${msg}</div>`;
  setTimeout(()=> el.innerHTML = '', 3500);
}

// ---- Registro ----
const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('regEmail').value.trim();
    const p1 = document.getElementById('regPassword').value;
    const p2 = document.getElementById('regPassword2').value;
    if (p1 !== p2) { toast('regAlert','Las contraseñas no coinciden'); return; }
    let users = JSON.parse(localStorage.getItem('mt_users') || '[]');
    if (users.find(u=>u.email===email)) { toast('regAlert','Ese correo ya existe'); return; }
    users.push({ email, password: p1, createdAt: Date.now() });
    localStorage.setItem('mt_users', JSON.stringify(users));
    toast('regAlert','Cuenta creada', 'success');
    setTimeout(()=> window.location.href='index.html', 1200);
  });
}

// ---- Login ----
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const pass = document.getElementById('password').value;
    let users = JSON.parse(localStorage.getItem('mt_users') || '[]');

    // if no users, create a sample user for convenience
    if (users.length === 0 && email === 'prueba@mail.com' && pass === '123456') {
      users.push({ email:'prueba@mail.com', password:'123456', createdAt: Date.now() });
      localStorage.setItem('mt_users', JSON.stringify(users));
    }

    const user = users.find(u => u.email === email && u.password === pass);
    if (!user) { toast('alertBox','Correo o contraseña incorrectos'); return; }

    localStorage.setItem('mt_session', JSON.stringify({ email: user.email, loginAt: Date.now() }));
    window.location.href = 'home.html';
  });
}

// ---- Simulación Google (no real) ----
const btnGoogle = document.getElementById('btnGoogle');
if (btnGoogle) {
  btnGoogle.addEventListener('click', ()=> {
    // crear usuario "google" rápido
    const email = 'google_user@mail.com';
    let users = JSON.parse(localStorage.getItem('mt_users') || '[]');
    if (!users.find(u=>u.email===email)) {
      users.push({ email, password: 'google', createdAt: Date.now(), provider: 'google' });
      localStorage.setItem('mt_users', JSON.stringify(users));
    }
    localStorage.setItem('mt_session', JSON.stringify({ email, provider:'google', loginAt: Date.now() }));
    window.location.href = 'home.html';
  });
}

// ---- Logout global (for home) ----
function ensureLoggedIn() {
  const s = JSON.parse(localStorage.getItem('mt_session') || 'null');
  return s;
}
if (typeof window !== 'undefined') {
  // Make helper available globally for app.js
  window.MT = window.MT || {};
  window.MT.getSession = ensureLoggedIn;
}

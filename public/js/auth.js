if (localStorage.getItem('token')) window.location.href = 'blog.html';

function showTab(tab) {
  document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
  document.getElementById('registerForm').classList.toggle('hidden', tab !== 'register');
  document.querySelectorAll('.tab-btn').forEach((btn, i) => {
    btn.classList.toggle('active', (i === 0 && tab === 'login') || (i === 1 && tab === 'register'));
  });
}

function guestLogin() { window.location.href = 'blog.html'; }

async function login() {
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const msg = document.getElementById('loginMsg');
  if (!email || !password) { msg.textContent = '⚠️ Fill all fields'; msg.className = 'auth-msg error'; return; }
  const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const data = await res.json();
  if (data.success) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    window.location.href = 'blog.html';
  } else {
    msg.textContent = '❌ ' + data.message;
    msg.className = 'auth-msg error';
  }
}

async function register() {
  const name = document.getElementById('regName').value;
  const email = document.getElementById('regEmail').value;
  const password = document.getElementById('regPassword').value;
  const msg = document.getElementById('registerMsg');
  if (!name || !email || !password) { msg.textContent = '⚠️ Fill all fields'; msg.className = 'auth-msg error'; return; }
  if (password.length < 6) { msg.textContent = '⚠️ Password must be at least 6 characters'; msg.className = 'auth-msg error'; return; }
  const res = await fetch('/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, password }) });
  const data = await res.json();
  if (data.success) {
    msg.textContent = '✅ Account created! Please login.';
    msg.className = 'auth-msg success';
    setTimeout(() => showTab('login'), 1500);
  } else {
    msg.textContent = '❌ ' + data.message;
    msg.className = 'auth-msg error';
  }
}
const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user') || 'null');

if (user) {
  document.getElementById('navUser').textContent = '👤 ' + user.name;
  document.getElementById('writeBtn').style.display = 'inline-block';
  document.getElementById('dashBtn').style.display = 'inline-block';
  document.getElementById('logoutBtn').style.display = 'inline-block';
  document.getElementById('loginBtn').style.display = 'none';
}

let allPosts = [];

function logout() { localStorage.clear(); window.location.href = 'index.html'; }

async function fetchPosts() {
  const res = await fetch('/api/posts');
  const data = await res.json();
  if (data.success) { allPosts = data.posts; renderPosts(allPosts); }
}

function renderPosts(posts) {
  const grid = document.getElementById('postsGrid');
  if (posts.length === 0) { grid.innerHTML = '<div class="empty-state"><p>No posts found!</p></div>'; return; }
  grid.innerHTML = posts.map(p => `
    <div class="post-card" onclick="openPost(${p.id})">
      <div class="post-emoji">${p.image || '📝'}</div>
      <div class="post-body">
        <span class="post-category">${p.category}</span>
        <h3 class="post-title">${p.title}</h3>
        <p class="post-excerpt">${p.content}</p>
        <div class="post-meta">
          <span>✍️ ${p.author}</span>
          <div class="post-stats">
            <span class="post-stat">❤️ ${p.likes || 0}</span>
            <span class="post-stat">💬 ${p.commentCount || 0}</span>
          </div>
        </div>
      </div>
    </div>
  `).join('');
}

function filterCategory(cat, event) {
  document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
  event.target.classList.add('active');
  const filtered = cat === 'all' ? allPosts : allPosts.filter(p => p.category === cat);
  renderPosts(filtered);
}

function searchPosts() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  const filtered = allPosts.filter(p => p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q) || p.author.toLowerCase().includes(q));
  renderPosts(filtered);
}

function openPost(id) {
  localStorage.setItem('currentPostId', id);
  window.location.href = 'post.html';
}

fetchPosts();
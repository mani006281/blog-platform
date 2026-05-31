const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user') || 'null');
if (!token || !user) window.location.href = 'index.html';

document.getElementById('navUser').textContent = '👤 ' + user.name;
let editingId = null;

function logout() { localStorage.clear(); window.location.href = 'index.html'; }

async function fetchMyPosts() {
  const res = await fetch('/api/posts');
  const data = await res.json();
  if (!data.success) return;
  const myPosts = data.posts.filter(p => p.authorId === user.id);
  document.getElementById('totalPosts').textContent = myPosts.length;
  document.getElementById('totalLikes').textContent = myPosts.reduce((sum, p) => sum + (p.likes || 0), 0);
  document.getElementById('totalComments').textContent = myPosts.reduce((sum, p) => sum + (p.commentCount || 0), 0);
  const grid = document.getElementById('myPostsGrid');
  if (myPosts.length === 0) { grid.innerHTML = '<div class="empty-state"><p>No posts yet! Write your first post above.</p></div>'; return; }
  grid.innerHTML = myPosts.map(p => `
    <div class="post-card">
      <div class="post-emoji">${p.image || '📝'}</div>
      <div class="post-body">
        <span class="post-category">${p.category}</span>
        <h3 class="post-title">${p.title}</h3>
        <p class="post-excerpt">${p.content}</p>
        <div class="post-meta" style="margin-bottom:0.8rem">
          <span style="font-size:0.78rem;color:var(--text-muted)">❤️ ${p.likes || 0} likes · 💬 ${p.commentCount || 0} comments</span>
        </div>
        <div style="display:flex;gap:0.5rem">
          <button class="btn-edit" onclick="editPost(${p.id})">✏️ Edit</button>
          <button class="btn-danger" onclick="deletePost(${p.id})">🗑️ Delete</button>
          <button class="btn btn-outline btn-sm" onclick="viewPost(${p.id})">👁️ View</button>
        </div>
      </div>
    </div>
  `).join('');
}

async function savePost() {
  const title = document.getElementById('postTitle').value;
  const content = document.getElementById('postContent').value;
  const category = document.getElementById('postCategory').value;
  const image = document.getElementById('postImage').value;
  const msg = document.getElementById('postMsg');
  if (!title || !content) { msg.textContent = '⚠️ Title and content are required!'; msg.className = 'auth-msg error'; return; }

  const url = editingId ? `/api/posts/${editingId}` : '/api/posts';
  const method = editingId ? 'PUT' : 'POST';

  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', 'Authorization': token },
    body: JSON.stringify({ title, content, category, image: image || '📝' })
  });
  const data = await res.json();
  if (data.success) {
    msg.textContent = editingId ? '✅ Post updated!' : '✅ Post published!';
    msg.className = 'auth-msg success';
    cancelEdit();
    fetchMyPosts();
    setTimeout(() => { msg.textContent = ''; }, 2000);
  } else {
    msg.textContent = '❌ ' + data.message;
    msg.className = 'auth-msg error';
  }
}

function editPost(id) {
  fetch('/api/posts').then(r => r.json()).then(data => {
    const post = data.posts.find(p => p.id === id);
    if (!post) return;
    editingId = id;
    document.getElementById('editPostId').value = id;
    document.getElementById('postTitle').value = post.title;
    document.getElementById('postContent').value = post.content;
    document.getElementById('postCategory').value = post.category;
    document.getElementById('postImage').value = post.image || '';
    document.getElementById('formTitle').textContent = '✏️ Edit Post';
    document.getElementById('cancelEdit').style.display = 'inline-block';
    document.getElementById('writeSection').scrollIntoView({ behavior: 'smooth' });
  });
}

function cancelEdit() {
  editingId = null;
  document.getElementById('postTitle').value = '';
  document.getElementById('postContent').value = '';
  document.getElementById('postImage').value = '';
  document.getElementById('formTitle').textContent = '✍️ Write New Post';
  document.getElementById('cancelEdit').style.display = 'none';
}

async function deletePost(id) {
  if (!confirm('Delete this post?')) return;
  await fetch(`/api/posts/${id}`, { method: 'DELETE', headers: { 'Authorization': token } });
  fetchMyPosts();
}

function viewPost(id) {
  localStorage.setItem('currentPostId', id);
  window.location.href = 'post.html';
}

fetchMyPosts();
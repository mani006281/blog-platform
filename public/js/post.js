const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user') || 'null');
const postId = localStorage.getItem('currentPostId');

if (!postId) window.location.href = 'blog.html';

if (user) {
  document.getElementById('navUser').textContent = '👤 ' + user.name;
  document.getElementById('logoutBtn').style.display = 'inline-block';
} else {
  document.getElementById('addCommentBox').innerHTML = '<div class="login-prompt">Please <a onclick="window.location.href=\'index.html\'">login</a> to comment.</div>';
}

function logout() { localStorage.clear(); window.location.href = 'index.html'; }

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

async function fetchPost() {
  const headers = token ? { 'Authorization': token } : {};
  const res = await fetch(`/api/posts/${postId}`, { headers });
  const data = await res.json();
  if (!data.success) { window.location.href = 'blog.html'; return; }

  const post = data.post;
  document.title = post.title + ' | BlogSpace';
  document.getElementById('postContent').innerHTML = `
    <div class="post-full">
      <div class="post-full-emoji">${post.image || '📝'}</div>
      <div class="post-full-body">
        <span class="post-category">${post.category}</span>
        <h1 class="post-full-title">${post.title}</h1>
        <div class="post-full-meta">
          <span class="post-author">✍️ ${post.author}</span>
          <span class="post-date">📅 ${formatDate(post.createdAt)}</span>
          <span class="post-category">❤️ ${post.likes || 0} likes</span>
        </div>
        <div class="post-full-content">${post.content}</div>
        <div class="post-actions">
          <button class="like-btn" onclick="likePost()">❤️ Like (${post.likes || 0})</button>
          <button class="btn btn-outline btn-sm" onclick="window.location.href='blog.html'">← Back to Posts</button>
        </div>
      </div>
    </div>
  `;
  renderComments(data.comments);
}

function renderComments(comments) {
  const list = document.getElementById('commentsList');
  if (comments.length === 0) {
    list.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:1rem">No comments yet. Be the first to comment!</p>';
    return;
  }
  list.innerHTML = comments.map(c => `
    <div class="comment-card">
      <div class="comment-header">
        <div style="display:flex;align-items:center;gap:0.8rem">
          <div style="width:32px;height:32px;border-radius:50%;background:var(--gradient);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:0.8rem">${c.author[0].toUpperCase()}</div>
          <div>
            <div class="comment-author">${c.author}</div>
            <div class="comment-date">${formatDate(c.createdAt)}</div>
          </div>
        </div>
        ${user && user.id === c.authorId ? `<button class="comment-delete" onclick="deleteComment(${c.id})">🗑️ Delete</button>` : ''}
      </div>
      <div class="comment-content">${c.content}</div>
    </div>
  `).join('');
}

async function addComment() {
  const content = document.getElementById('commentInput').value;
  const msg = document.getElementById('commentMsg');
  if (!content.trim()) { msg.textContent = '⚠️ Comment cannot be empty'; msg.className = 'auth-msg error'; return; }
  const res = await fetch(`/api/posts/${postId}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': token },
    body: JSON.stringify({ content })
  });
  const data = await res.json();
  if (data.success) {
    document.getElementById('commentInput').value = '';
    msg.textContent = '✅ Comment posted!';
    msg.className = 'auth-msg success';
    setTimeout(() => { msg.textContent = ''; }, 2000);
    fetchPost();
  } else {
    msg.textContent = '❌ ' + data.message;
    msg.className = 'auth-msg error';
  }
}

async function deleteComment(id) {
  if (!confirm('Delete this comment?')) return;
  await fetch(`/api/comments/${id}`, { method: 'DELETE', headers: { 'Authorization': token } });
  fetchPost();
}

async function likePost() {
  await fetch(`/api/posts/${postId}/like`, { method: 'POST' });
  fetchPost();
}

fetchPost();
const express = require('express');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = 'blog_secret_2026';

const USERS_FILE = path.join(__dirname, 'users.json');
const POSTS_FILE = path.join(__dirname, 'posts.json');
const COMMENTS_FILE = path.join(__dirname, 'comments.json');

if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, '[]');
if (!fs.existsSync(COMMENTS_FILE)) fs.writeFileSync(COMMENTS_FILE, '[]');
if (!fs.existsSync(POSTS_FILE)) {
  const defaultPosts = [
    { id: 1, title: 'Welcome to BlogSpace!', content: 'This is the first post on our blogging platform. Feel free to create your own posts, share your thoughts, and comment on others. Happy blogging!', category: 'General', author: 'Admin', authorId: 0, image: '👋', createdAt: new Date().toISOString(), likes: 5 },
    { id: 2, title: 'Getting Started with Web Development', content: 'Web development is an exciting field that combines creativity with technical skills. Start with HTML for structure, CSS for styling, and JavaScript for interactivity. Then move on to backend technologies like Node.js and databases.', category: 'Technology', author: 'Admin', authorId: 0, image: '💻', createdAt: new Date().toISOString(), likes: 12 },
    { id: 3, title: 'Top 5 Programming Tips for Beginners', content: 'Here are 5 essential tips: 1) Practice every day, 2) Build real projects, 3) Read other people code, 4) Never stop learning, 5) Join developer communities. Consistency is the key to becoming a great developer!', category: 'Tips', author: 'Admin', authorId: 0, image: '🚀', createdAt: new Date().toISOString(), likes: 8 }
  ];
  fs.writeFileSync(POSTS_FILE, JSON.stringify(defaultPosts, null, 2));
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const getUsers = () => JSON.parse(fs.readFileSync(USERS_FILE));
const getPosts = () => JSON.parse(fs.readFileSync(POSTS_FILE));
const getComments = () => JSON.parse(fs.readFileSync(COMMENTS_FILE));
const saveUsers = (d) => fs.writeFileSync(USERS_FILE, JSON.stringify(d, null, 2));
const savePosts = (d) => fs.writeFileSync(POSTS_FILE, JSON.stringify(d, null, 2));
const saveComments = (d) => fs.writeFileSync(COMMENTS_FILE, JSON.stringify(d, null, 2));

const verifyToken = (req, res, next) => {
  const token = req.headers['authorization'];
  if (!token) return res.status(401).json({ success: false, message: 'No token' });
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch { res.status(401).json({ success: false, message: 'Invalid token' }); }
};

const optionalToken = (req, res, next) => {
  const token = req.headers['authorization'];
  if (token) { try { req.user = jwt.verify(token, SECRET); } catch {} }
  next();
};

// ===== AUTH =====
app.post('/api/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ success: false, message: 'All fields required' });
  const users = getUsers();
  if (users.find(u => u.email === email)) return res.status(400).json({ success: false, message: 'Email already exists' });
  const hashed = await bcrypt.hash(password, 10);
  const user = { id: Date.now(), name, email, password: hashed, bio: '', createdAt: new Date().toISOString() };
  users.push(user);
  saveUsers(users);
  res.json({ success: true, message: 'Registered successfully!' });
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const users = getUsers();
  const user = users.find(u => u.email === email);
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(400).json({ success: false, message: 'Invalid email or password' });
  const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, SECRET, { expiresIn: '24h' });
  res.json({ success: true, token, user: { id: user.id, name: user.name, email: user.email } });
});

// ===== POSTS =====
app.get('/api/posts', optionalToken, (req, res) => {
  const posts = getPosts().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const comments = getComments();
  const postsWithCount = posts.map(p => ({ ...p, commentCount: comments.filter(c => c.postId === p.id).length }));
  res.json({ success: true, posts: postsWithCount });
});

app.get('/api/posts/:id', optionalToken, (req, res) => {
  const post = getPosts().find(p => p.id == req.params.id);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
  const comments = getComments().filter(c => c.postId == req.params.id);
  res.json({ success: true, post, comments });
});

app.post('/api/posts', verifyToken, (req, res) => {
  const { title, content, category, image } = req.body;
  if (!title || !content) return res.status(400).json({ success: false, message: 'Title and content required' });
  const posts = getPosts();
  const newPost = {
    id: Date.now(),
    title, content,
    category: category || 'General',
    image: image || '📝',
    author: req.user.name,
    authorId: req.user.id,
    createdAt: new Date().toISOString(),
    likes: 0
  };
  posts.push(newPost);
  savePosts(posts);
  res.json({ success: true, post: newPost });
});

app.put('/api/posts/:id', verifyToken, (req, res) => {
  const posts = getPosts();
  const index = posts.findIndex(p => p.id == req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Post not found' });
  if (posts[index].authorId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });
  posts[index] = { ...posts[index], ...req.body };
  savePosts(posts);
  res.json({ success: true, post: posts[index] });
});

app.delete('/api/posts/:id', verifyToken, (req, res) => {
  let posts = getPosts();
  const post = posts.find(p => p.id == req.params.id);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
  if (post.authorId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });
  posts = posts.filter(p => p.id != req.params.id);
  savePosts(posts);
  let comments = getComments().filter(c => c.postId != req.params.id);
  saveComments(comments);
  res.json({ success: true, message: 'Post deleted' });
});

app.post('/api/posts/:id/like', (req, res) => {
  const posts = getPosts();
  const index = posts.findIndex(p => p.id == req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Post not found' });
  posts[index].likes = (posts[index].likes || 0) + 1;
  savePosts(posts);
  res.json({ success: true, likes: posts[index].likes });
});

// ===== COMMENTS =====
app.get('/api/posts/:id/comments', (req, res) => {
  const comments = getComments().filter(c => c.postId == req.params.id);
  res.json({ success: true, comments });
});

app.post('/api/posts/:id/comments', verifyToken, (req, res) => {
  const { content } = req.body;
  if (!content) return res.status(400).json({ success: false, message: 'Comment cannot be empty' });
  const posts = getPosts();
  if (!posts.find(p => p.id == req.params.id)) return res.status(404).json({ success: false, message: 'Post not found' });
  const comments = getComments();
  const newComment = {
    id: Date.now(),
    postId: Number(req.params.id),
    content,
    author: req.user.name,
    authorId: req.user.id,
    createdAt: new Date().toISOString()
  };
  comments.push(newComment);
  saveComments(comments);
  res.json({ success: true, comment: newComment });
});

app.delete('/api/comments/:id', verifyToken, (req, res) => {
  let comments = getComments();
  const comment = comments.find(c => c.id == req.params.id);
  if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });
  if (comment.authorId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });
  comments = comments.filter(c => c.id != req.params.id);
  saveComments(comments);
  res.json({ success: true, message: 'Comment deleted' });
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
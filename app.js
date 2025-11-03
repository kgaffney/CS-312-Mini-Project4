const express = require('express');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const cors = require('cors');
const app = express();
const port = 3000;

app.use(cors({ origin: 'http://localhost:3001' }));  // React calls
app.use(bodyParser.json({ limit: '10mb' }));  // JSON from axios (increased limit if needed)
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));  // Form fallback
app.use(express.static('public'));  // Your CSS

// In-memory data
let posts = [
  { id: 1, title: 'First Post', content: 'This is the content of the first post.', category: 'tech', user_id: 'demo' },
  { id: 2, title: 'Second Post', content: 'This is the content of the second post.', category: 'lifestyle', user_id: 'demo' }
];
let users = [];  // Pre-load demo
let nextId = 3;
let currentUser = null;

// Pre-load demo user (test signin without signup)
async function loadDemoUser() {
  if (users.length === 0) {
    try {
      const hashedPw = await bcrypt.hash('demo', 10);
      users.push({ user_id: 'demo', password: hashedPw, name: 'Demo' });
      console.log('Demo user loaded: user_id "demo", password "demo"');
    } catch (err) {
      console.error('Demo user load error:', err);
    }
  }
}
loadDemoUser();

// Auth middleware
const authenticate = (req, res, next) => {
  if (!currentUser) return res.status(401).json({ error: 'Unauthorized - Log in first' });
  req.user = currentUser;
  next();
};

// Auth Routes
app.post('/signup', async (req, res) => {
  console.log('Signup method:', req.method, 'body:', req.body, 'headers:', req.headers['content-type']);  // Debug
  const { user_id, password, name } = req.body;
  if (!user_id || !password || !name) {
    console.log('Signup missing fields:', { user_id, password, name });
    return res.status(400).json({ error: 'Missing fields: user_id, password, name required' });
  }
  if (users.find(u => u.user_id === user_id)) {
    console.log('Signup user exists:', user_id);
    return res.status(400).json({ error: 'User already exists' });
  }
  try {
    console.log('Signup hashing for:', user_id);
    const hashedPw = await bcrypt.hash(password, 10);
    users.push({ user_id, password: hashedPw, name });
    console.log('Signup success: user', user_id, 'created');
    res.status(201).json({ message: 'Signed up successfully' });
  } catch (err) {
    console.error('Signup hash error:', err.message);
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

app.post('/signin', async (req, res) => {
  console.log('Signin body:', req.body);  // Debug
  const { user_id, password } = req.body;
  if (!user_id || !password) {
    return res.status(400).json({ error: 'Missing user_id or password' });
  }
  const user = users.find(u => u.user_id === user_id);
  if (!user) {
    console.log('Signin user not found:', user_id);
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  try {
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      console.log('Signin password mismatch:', user_id);
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    currentUser = user;
    console.log('Signin success:', user_id);
    res.json({ message: 'Signed in', user: { user_id: user.user_id, name: user.name } });
  } catch (err) {
    console.error('Signin compare error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/signout', (req, res) => {
  console.log('Signout by:', currentUser ? currentUser.user_id : 'anonymous');
  currentUser = null;
  res.json({ message: 'Signed out' });
});

// Post Routes
app.get('/posts', (req, res) => {
  const category = req.query.category;
  let filteredPosts = posts;
  if (category && category !== 'all') {
    filteredPosts = posts.filter(post => post.category === category);
  }
  console.log('Posts fetched, category:', category, 'count:', filteredPosts.length);
  res.json(filteredPosts);
});

app.post('/posts', authenticate, (req, res) => {
  console.log('Create post by:', currentUser.user_id, 'body:', req.body);
  const { title, content, category } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Title and content required' });
  const newPost = { id: nextId++, title, content, category: category || 'tech', user_id: currentUser.user_id };
  posts.push(newPost);
  console.log('Post created:', newPost.id);
  res.status(201).json(newPost);
});

app.get('/posts/:id', (req, res) => {
  const post = posts.find(p => p.id == req.params.id);
  if (post) {
    res.json(post);
  } else {
    res.status(404).json({ error: 'Post not found' });
  }
});

app.put('/posts/:id', authenticate, (req, res) => {
  console.log('Update post by:', currentUser.user_id, 'id:', req.params.id, 'body:', req.body);
  const id = parseInt(req.params.id);
  const postIndex = posts.findIndex(p => p.id === id);
  if (postIndex === -1) return res.status(404).json({ error: 'Post not found' });
  if (posts[postIndex].user_id !== currentUser.user_id) {
    console.log('Forbidden update:', currentUser.user_id, 'tried to edit', posts[postIndex].user_id);
    return res.status(403).json({ error: 'Forbidden - Not your post' });
  }
  const { title, content, category } = req.body;
  posts[postIndex] = { ...posts[postIndex], title, content, category: category || posts[postIndex].category };
  console.log('Post updated:', id);
  res.json(posts[postIndex]);
});

app.delete('/posts/:id', authenticate, (req, res) => {
  console.log('Delete post by:', currentUser.user_id, 'id:', req.params.id);
  const id = parseInt(req.params.id);
  const postIndex = posts.findIndex(p => p.id === id);
  if (postIndex === -1) return res.status(404).json({ error: 'Post not found' });
  if (posts[postIndex].user_id !== currentUser.user_id) {
    console.log('Forbidden delete:', currentUser.user_id, 'tried to delete', posts[postIndex].user_id);
    return res.status(403).json({ error: 'Forbidden - Not your post' });
  }
  posts.splice(postIndex, 1);
  console.log('Post deleted:', id);
  res.json({ message: 'Deleted successfully' });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
  console.log('Demo user: "demo" / "demo" for testing signup issues');
});
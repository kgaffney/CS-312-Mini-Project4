const express = require('express');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const cors = require('cors');
const app = express();
const port = 3000;

app.use(cors({ origin: 'http://localhost:3001' }));  // Enables React calls
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));  // Serves your style.css

// Your in-memory posts (added user_id for auth)
let posts = [
  { id: 1, title: 'First Post', content: 'This is the content of the first post.', category: 'tech', user_id: 'demo' },
  { id: 2, title: 'Second Post', content: 'This is the content of the second post.', category: 'lifestyle', user_id: 'demo' }
];
let users = [];  // New: For signup/signin
let nextId = 3;
let currentUser = null;  // Simple login "session"

// Auth middleware (protects post CRUD)
const authenticate = (req, res, next) => {
  if (!currentUser) return res.status(401).json({ error: 'Unauthorized - Log in first' });
  req.user = currentUser;
  next();
};

// NEW: Auth Routes (JSON responses)
app.post('/signup', async (req, res) => {
  const { user_id, password, name } = req.body;
  if (users.find(u => u.user_id === user_id)) return res.status(400).json({ error: 'User already exists' });
  const hashedPw = await bcrypt.hash(password, 10);
  users.push({ user_id, password: hashedPw, name });
  res.status(201).json({ message: 'Signed up successfully' });
});

app.post('/signin', async (req, res) => {
  const { user_id, password } = req.body;
  const user = users.find(u => u.user_id === user_id);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  currentUser = user;
  res.json({ message: 'Signed in', user: { user_id: user.user_id, name: user.name } });
});

app.post('/signout', (req, res) => {
  currentUser = null;
  res.json({ message: 'Signed out' });
});

// UPDATED: Your Post Routes (JSON now, with auth & category filter)
app.get('/posts', (req, res) => {
  const category = req.query.category;
  let filteredPosts = posts;
  if (category && category !== 'all') {
    filteredPosts = posts.filter(post => post.category === category);
  }
  res.json(filteredPosts);  // Was res.render('index')
});

app.post('/posts', authenticate, (req, res) => {
  const { title, content, category } = req.body;
  const newPost = { id: nextId++, title, content, category: category || 'tech', user_id: currentUser.user_id };
  posts.push(newPost);
  res.status(201).json(newPost);  // Was res.redirect('/')
});

app.get('/posts/:id', (req, res) => {
  const post = posts.find(p => p.id == req.params.id);
  if (post) {
    res.json(post);  // Was res.render('show')
  } else {
    res.status(404).json({ error: 'Post not found' });
  }
});

app.put('/posts/:id', authenticate, (req, res) => {
  const id = parseInt(req.params.id);
  const postIndex = posts.findIndex(p => p.id === id);
  if (postIndex === -1 || posts[postIndex].user_id !== currentUser.user_id) {
    return res.status(403).json({ error: 'Forbidden - Not your post' });
  }
  const { title, content, category } = req.body;
  posts[postIndex] = { ...posts[postIndex], title, content, category: category || posts[postIndex].category };
  res.json(posts[postIndex]);  // New for React updates
});

app.delete('/posts/:id', authenticate, (req, res) => {
  const id = parseInt(req.params.id);
  const postIndex = posts.findIndex(p => p.id === id);
  if (postIndex === -1 || posts[postIndex].user_id !== currentUser.user_id) {
    return res.status(403).json({ error: 'Forbidden - Not your post' });
  }
  posts.splice(postIndex, 1);
  res.json({ message: 'Deleted successfully' });  // Was res.redirect('/')
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

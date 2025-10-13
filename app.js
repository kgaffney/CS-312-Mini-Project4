const express = require('express');
const session = require('express-session');
const { Pool } = require('pg');

const app = express();
const port = 3000;

// DB Pool - tweak user/pw
const pool = new Pool({
  user: 'keegangaffney',
  host: 'localhost',
  database: 'BlogDB',
  password: '',  // Empty for trust auth
  port: 5432,
});

// Middleware
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(session({
  secret: 'super-secret-key-change-me',
  resave: false,
  saveUninitialized: false
}));

// Helpers
function requireAuth(req, res, next) {
  if (req.session.user_id) return next();
  res.redirect('/signin?msg=Please sign in first!');
}

function ownsBlog(user_id, blog_user_id) {
  return user_id === blog_user_id;
}

// Routes
app.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM blogs ORDER BY date_created DESC');
    res.render('index', { 
      blogs: result.rows, 
      user: req.session.user_id ? { id: req.session.user_id } : null,
      message: req.query.msg 
    });
  } catch (err) {
    res.send('Error loading blogs: ' + err.message);
  }
});

app.get('/signup', (req, res) => res.render('signup', { message: req.query.msg }));
app.post('/signup', async (req, res) => {
  const { user_id, password, name } = req.body;
  try {
    const check = await pool.query('SELECT * FROM users WHERE user_id = $1', [user_id]);
    if (check.rows.length > 0) return res.redirect('/signup?msg=User ID already taken!');
    await pool.query('INSERT INTO users (user_id, password, name) VALUES ($1, $2, $3)', [user_id, password, name]);
    res.redirect('/signin?msg=Signed up! Now sign in.');
  } catch (err) {
    res.redirect('/signup?msg=Signup failed: ' + err.message);
  }
});

app.get('/signin', (req, res) => res.render('signin', { message: req.query.msg }));
app.post('/signin', async (req, res) => {
  const { user_id, password } = req.body;
  try {
    const result = await pool.query('SELECT * FROM users WHERE user_id = $1 AND password = $2', [user_id, password]);
    if (result.rows.length > 0) {
      req.session.user_id = user_id;
      res.redirect('/');
    } else {
      res.redirect('/signin?msg=Wrong user ID or password!');
    }
  } catch (err) {
    res.redirect('/signin?msg=Signin failed: ' + err.message);
  }
});

app.get('/signout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

app.get('/new', requireAuth, (req, res) => res.render('new', { user: req.session.user_id }));

app.post('/blogs', requireAuth, async (req, res) => {
  const { title, body } = req.body;
  try {
    const userResult = await pool.query('SELECT name FROM users WHERE user_id = $1', [req.session.user_id]);
    const creator_name = userResult.rows[0].name;
    await pool.query('INSERT INTO blogs (creator_name, creator_user_id, title, body) VALUES ($1, $2, $3, $4)', 
      [creator_name, req.session.user_id, title, body]);
    res.redirect('/');
  } catch (err) {
    res.send('Error creating blog: ' + err.message);
  }
});

app.get('/blogs/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM blogs WHERE blog_id = $1', [req.params.id]);
    const blog = result.rows[0];
    if (!blog) return res.send('Blog not found');
    res.render('show', { blog, user: req.session.user_id ? { id: req.session.user_id } : null });
  } catch (err) {
    res.send('Error: ' + err.message);
  }
});

app.get('/blogs/:id/edit', requireAuth, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM blogs WHERE blog_id = $1', [req.params.id]);
    const blog = result.rows[0];
    if (!blog || !ownsBlog(req.session.user_id, blog.creator_user_id)) {
      return res.send('Not your blog or not found!');
    }
    res.render('edit', { blog });
  } catch (err) {
    res.send('Error: ' + err.message);
  }
});

app.post('/blogs/:id', requireAuth, async (req, res) => {
  const { title, body } = req.body;
  try {
    const result = await pool.query('SELECT * FROM blogs WHERE blog_id = $1', [req.params.id]);
    const blog = result.rows[0];
    if (!blog || !ownsBlog(req.session.user_id, blog.creator_user_id)) {
      return res.send('Not your blog!');
    }
    await pool.query('UPDATE blogs SET title = $1, body = $2 WHERE blog_id = $3', [title, body, req.params.id]);
    res.redirect(`/blogs/${req.params.id}`);
  } catch (err) {
    res.send('Error updating: ' + err.message);
  }
});

app.post('/blogs/:id/delete', requireAuth, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM blogs WHERE blog_id = $1', [req.params.id]);
    const blog = result.rows[0];
    if (!blog || !ownsBlog(req.session.user_id, blog.creator_user_id)) {
      return res.send('Not your blog!');
    }
    await pool.query('DELETE FROM blogs WHERE blog_id = $1', [req.params.id]);
    res.redirect('/');
  } catch (err) {
    res.send('Error deleting: ' + err.message);
  }
});

app.listen(port, () => console.log(`App running on http://localhost:${port}`));
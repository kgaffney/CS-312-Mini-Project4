import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

function PostList({ refreshTrigger }) {
  const [posts, setPosts] = useState([]);
  const [category, setCategory] = useState('all');
  const { user } = useAuth();

  useEffect(() => {
    axios.get(`/posts?category=${category === 'all' ? '' : category}`)
      .then(res => setPosts(res.data))
      .catch(console.error);
  }, [category, refreshTrigger]);

  const handleDelete = async (id) => {
    // eslint-disable-next-line no-restricted-globals
    if (!confirm('Delete this post?')) return;
    try {
      await axios.delete(`/posts/${id}`);
      setPosts(prev => prev.filter(p => p.id !== id));
    } catch (err) {
      alert(err.response?.data?.error || 'Delete failed');
    }
  };

  return (
    <div>
      <div>
        {['all', 'tech', 'lifestyle'].map(cat => (
          <button key={cat} onClick={() => setCategory(cat)}>
            {cat}
          </button>
        ))}
      </div>
      <ul>
        {posts.map(post => (
          <li key={post.id}>
            <h3>{post.title}</h3>
            <p>{post.content.substring(0, 100)}...</p>
            <small>Category: {post.category}</small>
            {user && post.user_id === user.user_id && (
              <div>
                <Link to={`/edit/${post.id}`}>Edit</Link>
                <button onClick={() => handleDelete(post.id)}>Delete</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PostList;
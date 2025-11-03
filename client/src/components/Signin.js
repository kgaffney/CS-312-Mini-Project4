import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

function Signin() {
  const [formData, setFormData] = useState({ user_id: '', password: '' });
  const [message, setMessage] = useState('');
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('/signin', formData);
      setUser(res.data.user);
      setMessage('Signed in! Redirecting...');
      setTimeout(() => navigate('/'), 1000);
    } catch (err) {
      setMessage(err.response?.data?.error || 'Signin failed');
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '50px auto', padding: '20px', border: '1px solid #ddd' }}>
      <h2>Sign In</h2>
      <form onSubmit={handleSubmit}>
        <input name="user_id" placeholder="User ID" value={formData.user_id} onChange={handleChange} required />
        <input type="password" name="password" placeholder="Password" value={formData.password} onChange={handleChange} required />
        <button type="submit">Sign In</button>
      </form>
      {message && <p style={{ color: message.includes('Invalid') ? 'red' : 'green' }}>{message}</p>}
      <p><Link to="/signup">No account? Sign Up</Link></p>
    </div>
  );
}

export default Signin;
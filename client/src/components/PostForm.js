import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

function PostForm({ post: editingPost, onSuccess }) {
  const [formData, setFormData] = useState({ title: '', content: '', category: 'tech' });
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (editingPost) setFormData({ title: editingPost.title, content: editingPost.content, category: editingPost.category });
  }, [editingPost]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return navigate('/signin');
    try {
      if (editingPost) {
        await axios.put(`/posts/${editingPost.id}`, formData);
      } else {
        await axios.post('/posts', formData);
      }
      if (onSuccess) onSuccess();
      navigate('/');
    } catch (err) {
      alert(err.response?.data?.error || 'Submit failed');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input name="title" value={formData.title} onChange={handleChange} placeholder="Title" required />
      <textarea name="content" value={formData.content} onChange={handleChange} placeholder="Content" required />
      <select name="category" value={formData.category} onChange={handleChange}>
        <option value="tech">Tech</option>
        <option value="lifestyle">Lifestyle</option>
      </select>
      <button type="submit">{editingPost ? 'Update' : 'Create'}</button>
    </form>
  );
}

export default PostForm;
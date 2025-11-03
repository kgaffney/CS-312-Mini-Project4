import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import PostForm from './PostForm';
import PostList from './PostList';
import axios from 'axios';

function Home() {
  const { user, setUser } = useAuth();
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleSignout = async () => {
    try {
      await axios.post('/signout');
    } catch (err) {
      console.error(err);
    }
    setUser(null);
  };

  const triggerRefresh = () => setRefreshTrigger(prev => prev + 1);

  if (!user) return <p>Redirecting to sign in...</p>;

  return (
    <div>
      <h1>My Blog</h1>
      <button onClick={handleSignout}>Sign Out ({user.name})</button>
      <PostForm onSuccess={triggerRefresh} />
      <PostList refreshTrigger={refreshTrigger} />
    </div>
  );
}

export default Home;
import { useAuth } from '../../lib/AuthContext';

export function FavouritesPage() {
  const { user } = useAuth();
  if (!user) return <p style={{ padding: 24 }}>Please log in to view favourites.</p>;
  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <h2>My Favourites</h2>
      <p>No favourites yet.</p>
    </div>
  );
}

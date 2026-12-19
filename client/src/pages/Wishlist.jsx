import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import ListingCard from '../components/ListingCard.jsx';

export default function Wishlist() {
  const { user } = useAuth();
  const [listings, setListings] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setListings(null);
    setError('');

    api
      .get('/wishlist')
      .then((res) => setListings(res.data.listings))
      .catch((err) => setError(errorMessage(err)));
  }, [user.wishlist]);

  return (
    <div className="wishlist-page">
      <section className="dashboard-heading">
        <div>
          <span className="hero-eyebrow">
            YOUR PERSONAL COLLECTION
          </span>

          <h1>Saved with love.</h1>

          <p>
            All the campus finds you've bookmarked,
            collected in one place.
          </p>
        </div>

        <Link to="/" className="btn btn-ghost">
          Explore marketplace →
        </Link>
      </section>

      {listings && (
        <div className="wishlist-summary">
          <div className="wishlist-heart">♡</div>

          <div>
            <strong>{listings.length} saved items</strong>
            <p>Your favourite finds, all in one place.</p>
          </div>
        </div>
      )}

      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}

      {!listings && !error && (
        <div className="detail-message">
          <div className="loading-spinner" />
          <p>Loading your saved items...</p>
        </div>
      )}

      {listings?.length === 0 && (
        <div className="empty-listings wishlist-empty">
          <div className="empty-icon">♡</div>

          <h2>Your wishlist is waiting.</h2>

          <p>
            You haven't saved anything yet. Explore the
            marketplace and bookmark the items you love.
          </p>

          <Link to="/" className="btn">
            Discover campus finds →
          </Link>
        </div>
      )}

      {listings?.length > 0 && (
        <section className="wishlist-items">
          <div className="section-heading">
            <div>
              <h2>Your saved finds</h2>
              <p>Keep an eye on the things you love.</p>
            </div>
          </div>

          <section className="grid">
            {listings.map((listing) => (
              <ListingCard
                key={listing._id}
                listing={listing}
              />
            ))}
          </section>
        </section>
      )}
    </div>
  );
}
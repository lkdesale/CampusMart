import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPrice } from '../api';
import ListingImage from './ListingImage.jsx';

export default function ListingCard({ listing }) {
  const { user, toggleWishlist } = useAuth();

  const saved = Boolean(
    user?.wishlist?.includes(listing._id)
  );

  return (
    <article className="card">

      <Link
        to={`/listings/${listing._id}`}
        className="card-media"
        aria-label={`View ${listing.title}`}
      >
        <ListingImage listing={listing} />

        <span className="price">
          {formatPrice(listing.price)}
        </span>
      </Link>

      <div className="card-body">

        <span className="product-category">
          {listing.category}
        </span>

        <h3>
          <Link to={`/listings/${listing._id}`}>
            {listing.title}
          </Link>
        </h3>

        <p className="muted">
          {listing.condition}, sold by{' '}
          {listing.seller?.name || 'a student'}
        </p>

        {user && (
          <button
            type="button"
            className={`wishlist-btn ${saved ? 'saved' : ''}`}
            aria-pressed={saved}
            onClick={() => toggleWishlist(listing._id)}
          >
            {saved ? '♥ Saved to wishlist' : '♡ Save to wishlist'}
          </button>
        )}

      </div>
    </article>
  );
}
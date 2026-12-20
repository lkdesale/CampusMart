import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage, formatPrice } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import ListingImage from '../components/ListingImage.jsx';

export default function ListingDetail() {
  const { id } = useParams();
  const { user, toggleWishlist } = useAuth();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/listings/${id}`)
      .then((res) => setListing(res.data.listing))
      .catch((err) => setError(errorMessage(err)));
  }, [id, user]);

  if (error) {
    return (
      <div className="detail-message error-message" role="alert">
        <h2>Something went wrong</h2>
        <p>{error}</p>
        <Link to="/" className="btn">Back to marketplace</Link>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="detail-message">
        <div className="loading-spinner" />
        <p>Finding something good for you...</p>
      </div>
    );
  }

  const isOwner = user && listing.seller?._id === user.id;
  const saved = user?.wishlist.includes(listing._id);

  const remove = async () => {
    if (!window.confirm('Delete this listing? This cannot be undone.')) return;

    try {
      await api.delete(`/listings/${id}`);
      navigate('/my-listings');
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="listing-detail-page">
      <Link to="/" className="back-link">
        ← Back to marketplace
      </Link>

      <article className="detail">
        <div className="detail-media">
          <ListingImage listing={listing} loading="eager" />

          {listing.status === 'sold' && (
            <span className="sold-badge">SOLD</span>
          )}
        </div>

        <div className="detail-info">
          <div className="detail-topline">
            <span className="category-tag">{listing.category}</span>
            <span className="condition-tag">{listing.condition}</span>
          </div>

          <p className="price big">{formatPrice(listing.price)}</p>

          <h1>{listing.title}</h1>

          {listing.status === 'sold' && (
            <div className="sold-notice">
              This item has already been sold.
            </div>
          )}

          <div className="detail-description">
            <h2>About this item</h2>
            <p className="description">{listing.description}</p>
          </div>

          {listing.specifications?.trim() && (
            <section className="detail-specifications">
              <h2>Specifications</h2>
              <p className="description">{listing.specifications}</p>
            </section>
          )}

          <section className="panel seller-panel">
            <div className="seller-heading">
              <div className="seller-avatar">
                {listing.seller?.name?.charAt(0).toUpperCase() || 'S'}
              </div>

              <div>
                <span className="seller-label">Listed by</span>
                <h2>{listing.seller?.name}</h2>
                <span className="seller-subtitle">Campus seller</span>
              </div>
            </div>

            <div className="seller-contact">
              {user ? (
                <>
                  <p>
                    <span>Email</span>
                    <a href={`mailto:${listing.seller?.email}`}>
                      {listing.seller?.email}
                    </a>
                  </p>

                  {listing.seller?.phone && (
                    <p>
                      <span>Phone</span>
                      <a href={`tel:${listing.seller.phone}`}>
                        {listing.seller.phone}
                      </a>
                    </p>
                  )}
                </>
              ) : (
                <div className="login-contact">
                  <p>Interested in this item?</p>
                  <span>Log in to get the seller's contact details.</span>
                  <Link
                    to="/login"
                    state={{ from: `/listings/${id}` }}
                    className="btn"
                  >
                    Log in to contact seller
                  </Link>
                </div>
              )}
            </div>
          </section>

          <div className="actions detail-actions">
            {user && !isOwner && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => toggleWishlist(listing._id)}
              >
                {saved ? '♥ Saved to wishlist' : '♡ Save to wishlist'}
              </button>
            )}

            {isOwner && (
              <>
                <Link to={`/listings/${id}/edit`} className="btn">
                  Edit listing
                </Link>

                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={remove}
                >
                  Delete listing
                </button>
              </>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
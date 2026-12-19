import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage, formatPrice } from '../api';

export default function MyListings() {
  const [listings, setListings] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/listings/mine')
      .then((res) => setListings(res.data.listings))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const toggleSold = async (listing) => {
    try {
      const status =
        listing.status === 'sold' ? 'available' : 'sold';

      const res = await api.put(`/listings/${listing._id}`, {
        status,
      });

      setListings((all) =>
        all.map((item) =>
          item._id === listing._id ? res.data.listing : item
        )
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const remove = async (listing) => {
    if (
      !window.confirm(
        `Delete "${listing.title}"? This cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/listings/${listing._id}`);

      setListings((all) =>
        all.filter((item) => item._id !== listing._id)
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const availableCount =
    listings?.filter((item) => item.status !== 'sold').length || 0;

  const soldCount =
    listings?.filter((item) => item.status === 'sold').length || 0;

  return (
    <div className="my-listings-page">
      <section className="dashboard-heading">
        <div>
          <span className="hero-eyebrow">
            SELLER DASHBOARD
          </span>

          <h1>My listings.</h1>

          <p>
            Keep track of your items and manage your campus sales.
          </p>
        </div>

        <Link to="/sell" className="btn">
          + Sell an item
        </Link>
      </section>

      {listings && (
        <section className="listing-stats">
          <div className="stat-card">
            <span>Total listings</span>
            <strong>{listings.length}</strong>
            <small>Items you've posted</small>
          </div>

          <div className="stat-card">
            <span>Available</span>
            <strong>{availableCount}</strong>
            <small>Ready for a new owner</small>
          </div>

          <div className="stat-card">
            <span>Sold</span>
            <strong>{soldCount}</strong>
            <small>Successfully rehomed</small>
          </div>
        </section>
      )}

      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}

      {!listings && !error && (
        <div className="detail-message">
          <div className="loading-spinner" />
          <p>Loading your listings...</p>
        </div>
      )}

      {listings?.length === 0 && (
        <div className="empty-listings">
          <div className="empty-icon">✳</div>
          <h2>Your marketplace journey starts here.</h2>
          <p>
            You haven't listed anything yet. Give your unused
            items a new home and earn something along the way.
          </p>

          <Link to="/sell" className="btn">
            Create your first listing →
          </Link>
        </div>
      )}

      {listings?.length > 0 && (
        <section className="seller-listings">
          <div className="section-heading">
            <div>
              <h2>Your items</h2>
              <p>Manage and update your marketplace listings.</p>
            </div>

            <span className="listing-count">
              {listings.length} items
            </span>
          </div>

          <div className="seller-listing-list">
            {listings.map((listing) => (
              <article
                key={listing._id}
                className="seller-listing-card"
              >
                <Link
                  to={`/listings/${listing._id}`}
                  className="seller-listing-image"
                >
                  {listing.imageUrl ? (
                    <img
                      src={listing.imageUrl}
                      alt={listing.title}
                    />
                  ) : (
                    <span>{listing.category}</span>
                  )}
                </Link>

                <div className="seller-listing-info">
                  <span className="category-tag">
                    {listing.category}
                  </span>

                  <Link to={`/listings/${listing._id}`}>
                    <h3>{listing.title}</h3>
                  </Link>

                  <strong className="price">
                    {formatPrice(listing.price)}
                  </strong>

                  <span
                    className={`status-badge ${
                      listing.status === 'sold'
                        ? 'status-sold'
                        : 'status-available'
                    }`}
                  >
                    {listing.status === 'sold'
                      ? 'Sold'
                      : 'Available'}
                  </span>
                </div>

                <div className="seller-listing-actions">
                  <Link
                    to={`/listings/${listing._id}/edit`}
                    className="btn btn-small btn-ghost"
                  >
                    Edit
                  </Link>

                  <button
                    type="button"
                    className="btn btn-small btn-ghost"
                    onClick={() => toggleSold(listing)}
                  >
                    {listing.status === 'sold'
                      ? 'Mark available'
                      : 'Mark sold'}
                  </button>

                  <button
                    type="button"
                    className="btn btn-small btn-danger"
                    onClick={() => remove(listing)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
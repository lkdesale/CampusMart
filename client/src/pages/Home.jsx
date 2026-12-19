import { useEffect, useState } from 'react';
import api, { errorMessage, CATEGORIES, CONDITIONS } from '../api';
import ListingCard from '../components/ListingCard.jsx';

const emptyFilters = {
  q: '',
  category: '',
  condition: '',
  minPrice: '',
  maxPrice: '',
  sort: 'newest'
};

export default function Home() {
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);

  const [data, setData] = useState({
    listings: [],
    pages: 1,
    total: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const update = (key) => (e) => {
    setFilters((f) => ({
      ...f,
      [key]: e.target.value
    }));

    setPage(1);
  };

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');

      try {
        const params = Object.fromEntries(
          Object.entries({ ...filters, page }).filter(
            ([, value]) => value !== ''
          )
        );

        const res = await api.get('/listings', { params });
        setData(res.data);
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [filters, page]);

  const clearFilters = () => {
    setFilters(emptyFilters);
    setPage(1);
  };

  const hasFilters =
    JSON.stringify(filters) !== JSON.stringify(emptyFilters);

  const selectCategory = (category) => {
    setFilters((f) => ({
      ...f,
      category
    }));

    setPage(1);
  };

  return (
    <div className="home-page">

      {/* HERO SECTION */}

      <section className="campus-hero">

        <div className="hero-label">
          <span className="hero-label-dot"></span>
          MADE FOR STUDENTS, BY STUDENTS
        </div>

        <h1>
          Buy. Sell. <span>Connect.</span>
        </h1>

        <p>
          Your campus marketplace to exchange books,
          electronics, furniture and everything student
          life needs.
        </p>

        <div className="hero-buttons">
          <a href="#marketplace" className="primary-hero-btn">
            Explore marketplace <span>→</span>
          </a>
        </div>

        <div className="hero-bottom-note">
          <span>✳</span>
          A little smarter. A little greener. A lot more connected.
        </div>

      </section>


      {/* WHY CAMPUSMART */}

      <section className="why-section">

        <div className="section-intro">
          <span className="small-eyebrow">
            THE CAMPUSMART EXPERIENCE
          </span>

          <h2>Why CampusMart?</h2>

          <p>
            Making campus life easier, one great find at a time.
          </p>
        </div>

        <div className="benefits-grid">

          <div className="benefit-card">
            <div className="benefit-icon mint-icon">
              ♧
            </div>

            <h3>Student Community</h3>

            <p>
              Discover useful things shared by students
              around your campus.
            </p>
          </div>

          <div className="benefit-card">
            <div className="benefit-icon peach-icon">
              ♡
            </div>

            <h3>Easy Communication</h3>

            <p>
              Connect with buyers and sellers to make
              exchanging items easier.
            </p>
          </div>

          <div className="benefit-card">
            <div className="benefit-icon lavender-icon">
              ☆
            </div>

            <h3>Better Value</h3>

            <p>
              Find pre-loved essentials at prices
              that are easier on your pocket.
            </p>
          </div>

          <div className="benefit-card">
            <div className="benefit-icon yellow-icon">
              ♻
            </div>

            <h3>Sustainable Choices</h3>

            <p>
              Give useful items a second life and
              reduce unnecessary waste.
            </p>
          </div>

        </div>

      </section>


      {/* MARKETPLACE */}

      <section
        className="browse-section"
        id="marketplace"
      >

        <div className="browse-heading">

          <div>
            <span className="small-eyebrow">
              SOMETHING GOOD IS WAITING
            </span>

            <h2>Browse marketplace</h2>

            <p>
              Find something useful. Give something a new home.
            </p>
          </div>

          <a href="/sell" className="post-item-btn">
            + Post an item
          </a>

        </div>


        {/* CATEGORY BUTTONS */}

        <div className="category-list">

          <button
            className={!filters.category ? 'category-pill selected' : 'category-pill'}
            onClick={() => selectCategory('')}
            type="button"
          >
            All items
          </button>

          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              className={
                filters.category === category
                  ? 'category-pill selected'
                  : 'category-pill'
              }
              onClick={() => selectCategory(category)}
            >
              {category}
            </button>
          ))}

        </div>


        {/* SEARCH AND FILTERS */}

        <div className="marketplace-toolbar">

          <label className="marketplace-search">
            <span>⌕</span>

            <input
              type="search"
              value={filters.q}
              onChange={update('q')}
              placeholder="Search books, electronics, furniture..."
            />
          </label>

          <div className="toolbar-filters">

            <select
              value={filters.condition}
              onChange={update('condition')}
              aria-label="Filter by condition"
            >
              <option value="">Any condition</option>

              {CONDITIONS.map((condition) => (
                <option key={condition} value={condition}>
                  {condition}
                </option>
              ))}
            </select>

            <select
              value={filters.sort}
              onChange={update('sort')}
              aria-label="Sort listings"
            >
              <option value="newest">Newest first</option>
              <option value="price_asc">Price: Low to high</option>
              <option value="price_desc">Price: High to low</option>
            </select>

          </div>

        </div>


        {/* PRICE FILTERS */}

        <div className="price-filter-row">

          <label>
            Minimum price ₹
            <input
              type="number"
              min="0"
              value={filters.minPrice}
              onChange={update('minPrice')}
              placeholder="0"
            />
          </label>

          <label>
            Maximum price ₹
            <input
              type="number"
              min="0"
              value={filters.maxPrice}
              onChange={update('maxPrice')}
              placeholder="No limit"
            />
          </label>

          {hasFilters && (
            <button
              className="clear-filters"
              type="button"
              onClick={clearFilters}
            >
              Clear filters ×
            </button>
          )}

        </div>


        {/* LISTING COUNT */}

        <div className="results-heading">
          <h3>Discover great finds</h3>

          <span>
            {data.total} items available
          </span>
        </div>


        {/* ERROR */}

        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}


        {/* LOADING */}

        {loading && !error && (
          <div className="marketplace-loading">
            <span className="loading-dot"></span>
            Finding lovely things for you...
          </div>
        )}


        {/* EMPTY STATE */}

        {!loading && !error && data.listings.length === 0 && (
          <div className="empty-state">

            <div className="empty-icon">♡</div>

            <h3>No listings found just yet</h3>

            <p>
              Try another search or explore a different category.
            </p>

            <button
              className="primary-hero-btn"
              onClick={clearFilters}
              type="button"
            >
              Explore all items
            </button>

          </div>
        )}


        {/* PRODUCT LISTINGS */}

        {!loading && !error && data.listings.length > 0 && (
          <div className="listings-grid">

            {data.listings.map((listing) => (
              <ListingCard
                key={listing._id}
                listing={listing}
              />
            ))}

          </div>
        )}


        {/* PAGINATION */}

        {data.pages > 1 && (
          <div className="pagination">

            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              ← Previous
            </button>

            <span>
              Page {page} of {data.pages}
            </span>

            <button
              type="button"
              disabled={page >= data.pages}
              onClick={() => setPage(page + 1)}
            >
              Next →
            </button>

          </div>
        )}

      </section>


      {/* FOOTER */}

      <footer className="campus-footer">

        <div className="footer-brand">
          Campus<span>Mart.</span>
        </div>

        <p>
          Good finds. Better prices. Happier campus.
        </p>

        <span className="footer-copy">
          Made for campus life ♡
        </span>

      </footer>

    </div>
  );
}
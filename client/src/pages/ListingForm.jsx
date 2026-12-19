import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage, CATEGORIES, CONDITIONS } from '../api';

const blank = {
  title: '',
  description: '',
  price: '',
  category: 'books',
  condition: 'good',
  imageUrl: '',
};

export default function ListingForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;

    api
      .get(`/listings/${id}`)
      .then((res) => {
        const {
          title,
          description,
          price,
          category,
          condition,
          imageUrl,
        } = res.data.listing;

        setForm({
          title,
          description,
          price,
          category,
          condition,
          imageUrl: imageUrl || '',
        });
      })
      .catch((err) => setError(errorMessage(err)));
  }, [id, editing]);

  const set = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');

    try {
      const payload = {
        ...form,
        price: Number(form.price),
      };

      const res = editing
        ? await api.put(`/listings/${id}`, payload)
        : await api.post('/listings', payload);

      navigate(`/listings/${res.data.listing._id}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="listing-form-page">
      <Link to={editing ? `/listings/${id}` : '/'} className="back-link">
        ← Back
      </Link>

      <div className="form-heading">
        <span className="hero-eyebrow">
          CAMPUSMART MARKETPLACE
        </span>

        <h1>{editing ? 'Give your listing a refresh.' : 'Give your things a new home.'}</h1>

        <p>
          {editing
            ? 'Update your item details so other students know exactly what is available.'
            : 'Share something useful with your campus community and earn a little while you are at it.'}
        </p>
      </div>

      <form className="listing-form panel" onSubmit={submit}>
        <div className="form-section-heading">
          <div>
            <span className="form-step">01 / ITEM DETAILS</span>
            <h2>Tell us about your item</h2>
          </div>
        </div>

        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}

        <label>
          Item title
          <input
            type="text"
            required
            maxLength={100}
            value={form.title}
            onChange={set('title')}
            placeholder="e.g. Engineering Mathematics textbook"
          />
        </label>

        <label>
          Description
          <textarea
            required
            rows={5}
            maxLength={1000}
            value={form.description}
            onChange={set('description')}
            placeholder="Describe your item's condition, features and anything a buyer should know..."
          />
          <span className="field-hint">
            Be clear and honest. It helps buyers make confident decisions.
          </span>
        </label>

        <div className="form-section-heading second">
          <div>
            <span className="form-step">02 / PRICING & CATEGORY</span>
            <h2>Set the details</h2>
          </div>
        </div>

        <div className="form-grid">
          <label>
            Price (₹)
            <input
              type="number"
              min="0"
              required
              value={form.price}
              onChange={set('price')}
              placeholder="Enter price"
            />
          </label>

          <label>
            Category
            <select
              value={form.category}
              onChange={set('category')}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label>
            Condition
            <select
              value={form.condition}
              onChange={set('condition')}
            >
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-section-heading second">
          <div>
            <span className="form-step">03 / PRODUCT IMAGE</span>
            <h2>Show them what you're selling</h2>
          </div>
        </div>

        <label>
          Image URL <span className="optional-label">Optional</span>
          <input
            type="url"
            placeholder="https://example.com/your-item.jpg"
            value={form.imageUrl}
            onChange={set('imageUrl')}
          />
          <span className="field-hint">
            Add a publicly accessible image URL to make your listing more attractive.
          </span>
        </label>

        {form.imageUrl && (
          <div className="image-preview">
            <img
              src={form.imageUrl}
              alt="Listing preview"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
        )}

        <div className="form-footer">
          <p>
            Your listing will be visible to students browsing CampusMart.
          </p>

          <button className="btn form-submit" disabled={busy}>
            {busy
              ? 'Saving...'
              : editing
                ? 'Save changes →'
                : 'Publish listing →'}
          </button>
        </div>
      </form>
    </div>
  );
}
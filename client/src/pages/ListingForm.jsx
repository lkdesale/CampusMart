import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api, {
  deleteListingImage,
  errorMessage,
  CATEGORIES,
  CONDITIONS,
  imageFileError,
  resolveImageUrl,
  uploadListingImage,
} from '../api';

const blank = {
  title: '',
  description: '',
  specifications: '',
  price: '',
  category: 'books',
  condition: 'good',
  imageUrl: '',
};

export default function ListingForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [previewError, setPreviewError] = useState(false);
  const imageInput = useRef(null);

  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl('');
      return undefined;
    }

    const url = URL.createObjectURL(imageFile);
    setImagePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const previewSource = imageFile
    ? imagePreviewUrl
    : resolveImageUrl(form.imageUrl);

  useEffect(() => {
    setPreviewError(false);
  }, [previewSource]);

  useEffect(() => {
    if (!editing) return;

    api
      .get(`/listings/${id}`)
      .then((res) => {
        const {
          title,
          description,
          specifications,
          price,
          category,
          condition,
          imageUrl,
        } = res.data.listing;

        setForm({
          title,
          description,
          specifications: specifications || '',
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

  const chooseImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = imageFileError(file);
    if (validationError) {
      setError(validationError);
      e.target.value = '';
      return;
    }

    setError('');
    setImageFile(file);
  };

  const clearImage = () => {
    setImageFile(null);
    setForm((prev) => ({ ...prev, imageUrl: '' }));
    if (imageInput.current) imageInput.current.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    let uploadedImageUrl = '';

    try {
      const imageUrl = imageFile
        ? await uploadListingImage(imageFile)
        : form.imageUrl;
      if (imageFile) uploadedImageUrl = imageUrl;

      const payload = {
        ...form,
        imageUrl,
        price: Number(form.price),
      };

      const res = editing
        ? await api.put(`/listings/${id}`, payload)
        : await api.post('/listings', payload);

      navigate(`/listings/${res.data.listing._id}`);
    } catch (err) {
      let message = errorMessage(err);
      if (uploadedImageUrl && err.response) {
        try {
          await deleteListingImage(uploadedImageUrl);
        } catch (cleanupError) {
          message += ` Photo cleanup failed: ${errorMessage(cleanupError)}`;
        }
      } else if (uploadedImageUrl) {
        message += ' The photo was retained because the listing save result could not be confirmed.';
      }
      setError(message);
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

        <label>
          Product specifications <span className="optional-label">Optional</span>
          <textarea
            rows={4}
            maxLength={2000}
            value={form.specifications}
            onChange={set('specifications')}
            placeholder="Add seller-provided details such as size, material, model, or included accessories."
          />
          <span className="field-hint">
            Share only details you know about this item.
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

        <section className="seller-profile-context" aria-labelledby="seller-profile-heading">
          <div>
            <span className="form-step">YOUR ACCOUNT</span>
            <h2 id="seller-profile-heading">Seller profile</h2>
            <p>These registered account details are read-only and are not sent as listing fields.</p>
          </div>
          <dl>
            <div>
              <dt>Name</dt>
              <dd>{user?.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{user?.email}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{user?.phone || 'Not provided'}</dd>
            </div>
          </dl>
        </section>

        <div className="form-section-heading second">
          <div>
            <span className="form-step">03 / PRODUCT IMAGE</span>
            <h2>Show them what you're selling</h2>
          </div>
        </div>

        <label>
          Upload product photo <span className="optional-label">Optional</span>
          <input
            ref={imageInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={chooseImage}
          />
          <span className="field-hint">
            Choose a JPEG, PNG, or WebP photo up to 5 MB. Your image is uploaded when you publish or save.
          </span>
        </label>

        <label>
          Or use an image URL <span className="optional-label">Optional</span>
          <input
            type="text"
            inputMode="url"
            placeholder="https://example.com/your-item.jpg"
            value={form.imageUrl}
            onChange={(e) => {
              setImageFile(null);
              set('imageUrl')(e);
            }}
          />
          <span className="field-hint">
            Existing public image URLs remain supported.
          </span>
        </label>

        {previewSource && (
          <div className="image-preview">
            {previewError ? (
              <p role="status">Photo preview is unavailable. Try another image or URL.</p>
            ) : (
              <img
                src={previewSource}
                alt="Product photo preview"
                onError={() => setPreviewError(true)}
              />
            )}
          </div>
        )}

        {(imageFile || form.imageUrl) && (
          <button type="button" className="btn btn-ghost image-clear" onClick={clearImage}>
            Remove photo
          </button>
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
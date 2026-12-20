import { useEffect, useState } from 'react';
import { resolveImageUrl } from '../api';

const categoryVisuals = {
  books: { icon: '📚', label: 'Books' },
  electronics: { icon: '🎧', label: 'Electronics' },
  furniture: { icon: '🪑', label: 'Furniture' },
  cycles: { icon: '🚲', label: 'Cycles' },
  clothing: { icon: '👕', label: 'Clothing' },
  stationery: { icon: '✏️', label: 'Stationery' },
  other: { icon: '✨', label: 'Campus finds' },
};

export default function ListingImage({ listing, loading = 'lazy' }) {
  const [failedUrl, setFailedUrl] = useState('');
  const category = categoryVisuals[listing.category] ? listing.category : 'other';
  const imageUrl = resolveImageUrl(listing.imageUrl);

  useEffect(() => {
    setFailedUrl('');
  }, [imageUrl]);

  if (imageUrl && failedUrl !== imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={listing.title}
        loading={loading}
        onError={() => setFailedUrl(imageUrl)}
      />
    );
  }

  const visual = categoryVisuals[category];

  return (
    <div
      className={`placeholder category-placeholder category-${category}`}
      role="img"
      aria-label={`${visual.label} listing without an available photo`}
    >
      <span className="placeholder-icon" aria-hidden="true">{visual.icon}</span>
      <span>{visual.label}</span>
    </div>
  );
}

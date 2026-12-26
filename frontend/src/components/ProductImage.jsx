import { resolveImageUrl } from '../utils/format.js';

export default function ProductImage({
  src,
  alt = 'Product',
  fallbackSrc = '/favicon.svg',
  ...props
}) {
  const imageUrl = resolveImageUrl(src);
  const fallbackUrl = resolveImageUrl(fallbackSrc);

  const handleError = (event) => {
    if (event.currentTarget.src !== fallbackUrl) {
      event.currentTarget.src = fallbackUrl;
    } else {
      event.currentTarget.onerror = null;
    }
  };

  return (
    <img
      {...props}
      src={imageUrl || fallbackUrl}
      alt={alt}
      onError={handleError}
    />
  );
}

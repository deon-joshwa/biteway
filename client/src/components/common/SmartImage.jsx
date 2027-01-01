import { useEffect, useState } from 'react';
import { FALLBACK_IMAGE_URL } from '../../utils/images.js';

// Image that degrades cleanly: on error it swaps once to a known-good
// fallback, and if that also fails it renders a plain placeholder block
// (sized by the parent card/row CSS) instead of a broken-image icon.
export default function SmartImage({ src, alt = '', loading = 'lazy', size = 'card', ...rest }) {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCurrentSrc(src);
    setFailed(false);
  }, [src]);

  if (failed) {
    return <span className="img-fallback" aria-hidden="true" data-testid="img-fallback" />;
  }
  // Thumbnails (menu rows, ~104px) don't need the 900w catalogue image.
  const displaySrc =
    size === 'thumb' && currentSrc.includes('images.unsplash.com')
      ? currentSrc.replace(/([?&])w=\d+/, '$1w=300')
      : currentSrc;

  return (
    <img
      src={displaySrc}
      alt={alt}
      loading={loading}
      onError={() => {
        if (currentSrc !== FALLBACK_IMAGE_URL) setCurrentSrc(FALLBACK_IMAGE_URL);
        else setFailed(true);
      }}
      {...rest}
    />
  );
}

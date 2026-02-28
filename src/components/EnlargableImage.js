import { useState } from 'react';

export default function EnlargableImage({ imageBase64, mimeType, alt }) {
  const [enlarged, setEnlarged] = useState(false);
  const src = imageBase64 ? `data:${mimeType || 'image/png'};base64,${imageBase64}` : null;

  if (!src) return null;

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = src;
    a.download = `generated-image.${(mimeType || 'image/png').split('/')[1] || 'png'}`;
    a.click();
  };

  return (
    <>
      <div className="enlargable-image-wrap">
        <img
          src={src}
          alt={alt || 'Generated image'}
          className="enlargable-image-thumb"
          onClick={() => setEnlarged(true)}
          role="button"
          tabIndex={0}
        />
        <div className="enlargable-image-actions">
          <button type="button" onClick={() => setEnlarged(true)}>Enlarge</button>
          <button type="button" onClick={handleDownload}>Download</button>
        </div>
      </div>
      {enlarged && (
        <div className="enlargable-image-overlay" onClick={() => setEnlarged(false)} role="button" tabIndex={0}>
          <div className="enlargable-image-modal" onClick={(e) => e.stopPropagation()}>
            <img src={src} alt={alt || 'Generated'} />
            <div className="enlargable-image-modal-actions">
              <button type="button" onClick={handleDownload}>Download</button>
              <button type="button" onClick={() => setEnlarged(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

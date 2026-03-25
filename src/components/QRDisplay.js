import React, { useState } from 'react';
import './QRDisplay.css';

export default function QRDisplay({ salesId }) {
  const [copied, setCopied] = useState(false);

  // The form URL — customer scans QR → this URL opens on their device
  const formUrl = `${window.location.origin}/form/${salesId}`;

  // QR generated via free qrserver.com API — no package needed
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(formUrl)}&bgcolor=0d1421&color=06b6d4&margin=12&format=png`;

  const copyLink = () => {
    navigator.clipboard.writeText(formUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <div className="qr-card card">
      <div className="qr-header">
        <h3>Your QR Code</h3>
        <span className="tag tag-green">● Active</span>
      </div>

      <div className="qr-body">
        <p className="qr-instruction">
          Show this QR to the customer.<br />
          They scan it → fill the form → data saved automatically.
        </p>

        <div className="qr-frame">
          <div className="qr-corner tl"></div>
          <div className="qr-corner tr"></div>
          <div className="qr-corner bl"></div>
          <div className="qr-corner br"></div>
          <img
            src={qrUrl}
            alt={`QR Code for ${salesId}`}
            className="qr-image"
            onError={e => { e.target.style.display = 'none'; }}
          />
        </div>

        <p className="qr-id">Salesperson ID: <strong>{salesId}</strong></p>
      </div>

      {/* Only Copy Link — no "Open Form" (that's for customers, not SP) */}
      <div className="qr-footer">
        <button
          className="btn-secondary qr-copy-btn"
          onClick={copyLink}
          type="button"
        >
          {copied ? '✓ Link Copied!' : '📋 Copy Form Link'}
        </button>
        <p className="qr-copy-hint">
          Share link if customer can't scan QR
        </p>
      </div>
    </div>
  );
}
import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { saveVisit } from '../services/visitService';
import './CustomerForm.css';

// Salesperson list duplicated here so CustomerForm works completely
// standalone — it does NOT depend on AppContext (customer device has
// no logged-in user, no shared React state with the SP's browser).
const SALESPERSONS = [
  { id: 'SP01', name: 'Arjun Sharma',  city: 'Mumbai', zone: 'Zone A' },
  { id: 'SP02', name: 'Priya Patel',   city: 'Pune',   zone: 'Zone B' },
  { id: 'SP03', name: 'Rahul Verma',   city: 'Mumbai', zone: 'Zone A' },
  { id: 'SP04', name: 'Neha Singh',    city: 'Thane',  zone: 'Zone C' },
];

export default function CustomerForm() {
  const { salesId } = useParams();
  const salesperson = SALESPERSONS.find(s => s.id === salesId);

  const [step, setStep] = useState(1); // 1 = form, 2 = success
  const [savedVisit, setSavedVisit] = useState(null);
  const [form, setForm] = useState({
    customerName: '',
    phone:        '',
    address:      '',
    interested:   null,
    notes:        '',
  });
  const [errors, setErrors]       = useState({});
  const [submitting, setSubmitting] = useState(false);

  // OTP State
  const [otpSent, setOtpSent]         = useState(false);
  const [otpValue, setOtpValue]       = useState('');
  const [otpInput, setOtpInput]       = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpLoading, setOtpLoading]   = useState(false);

  // ── OTP logic ──────────────────────────────────────────────────────────

  const handleSendOTP = async () => {
    if (!form.phone.trim() || !/^\d{10}$/.test(form.phone)) {
      setErrors({ phone: 'Enter a valid 10-digit number first' });
      return;
    }
    setOtpLoading(true);
    try {
      const resp = await fetch('http://localhost:5000/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: form.phone })
      });
      const data = await resp.json();
      if (data.success) {
        setOtpSent(true);
        // We still alert the code for the user to see easily
        alert(`Verification code sent to +91 ${form.phone}\nCode: ${data.code}`);
      } else {
        setErrors({ phone: data.error || 'Failed to send OTP' });
      }
    } catch (err) {
      setErrors({ phone: 'Server error. Is the backend running?' });
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    setOtpLoading(true);
    try {
      const resp = await fetch('http://localhost:5000/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: form.phone, code: otpInput })
      });
      const data = await resp.json();
      if (data.success) {
        setOtpVerified(true);
        setErrors(prev => ({ ...prev, otp: null }));
      } else {
        setErrors({ otp: data.message || 'Invalid OTP' });
      }
    } catch (err) {
      setErrors({ otp: 'Connection error' });
    } finally {
      setOtpLoading(false);
    }
  };

  // ── Validation ────────────────────────────────────────────────────────

  const validate = () => {
    const e = {};
    if (!form.customerName.trim())
      e.customerName = 'Name is required';
    if (!form.phone.trim() || !/^\d{10}$/.test(form.phone.replace(/\s/g, '')))
      e.phone = 'Enter a valid 10-digit mobile number';
    if (!form.address.trim())
      e.address = 'Address / locality is required';
    if (form.interested === null)
      e.interested = 'Please select your interest level';
    return e;
  };

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  };

  // ── Submit: write to localStorage via visitService ────────────────────

  const handleSubmit = () => {
    const e = validate();
    if (Object.keys(e).length > 0) { setErrors(e); return; }

    setSubmitting(true);

    // Small artificial delay so the loading state feels real
    setTimeout(() => {
      const visit = saveVisit({
        salesId,
        customerName: form.customerName,
        phone:        form.phone,
        address:      form.address,
        interested:   form.interested,
        notes:        form.notes,
      });
      // visit is now persisted in localStorage["saleseye_visits"]
      // SP dashboard will pick it up via the 5s polling interval
      setSavedVisit(visit);
      setSubmitting(false);
      setStep(2);
    }, 800);
  };

  // ── Invalid QR ────────────────────────────────────────────────────────

  if (!salesperson) {
    return (
      <div className="form-page">
        <div className="form-error-box">
          <div className="fe-icon">⚠️</div>
          <h2>Invalid QR Code</h2>
          <p>Salesperson ID <strong>{salesId}</strong> was not found. Please ask the salesperson to show their correct QR code.</p>
        </div>
      </div>
    );
  }

  // ── Success screen ────────────────────────────────────────────────────

  if (step === 2 && savedVisit) {
    return (
      <div className="form-page">
        <div className="form-bg-orb ob1"></div>
        <div className="form-bg-orb ob2"></div>
        <div className="success-box fade-up">
          <div className="success-ring">
            <svg width="80" height="80" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="34" fill="none" stroke="var(--accent-emerald)" strokeWidth="4" />
              <path
                d="M24 40 L34 50 L56 30"
                stroke="var(--accent-emerald)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                className="check-path"
              />
            </svg>
          </div>

          <h2>Thank You, {form.customerName.split(' ')[0]}!</h2>
          <p>Your visit has been recorded successfully.</p>

          <div className="success-details">
            <div className="sd-item">
              <span>📋 Visit ID</span>
              <strong style={{ fontFamily: 'monospace', fontSize: 12 }}>
                {savedVisit.id}
              </strong>
            </div>
            <div className="sd-item">
              <span>🧑 Salesperson</span>
              <strong>{salesperson.name}</strong>
            </div>
            <div className="sd-item">
              <span>📍 Location</span>
              <strong>{salesperson.city} · {salesperson.zone}</strong>
            </div>
            <div className="sd-item">
              <span>🕐 Time</span>
              <strong>{new Date(savedVisit.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</strong>
            </div>
            <div className="sd-item">
              <span>💡 Interest</span>
              <strong style={{ color: form.interested ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
                {form.interested ? 'Interested ✓' : 'Not Interested'}
              </strong>
            </div>
          </div>

          <p className="success-note">
            {form.interested
              ? 'Our team will follow up with you shortly. Thank you for your interest!'
              : 'Thank you for your time. Have a great day!'}
          </p>
        </div>
      </div>
    );
  }

  // ── Form ──────────────────────────────────────────────────────────────

  return (
    <div className="form-page">
      <div className="form-bg-orb ob1"></div>
      <div className="form-bg-orb ob2"></div>

      <div className="form-box fade-up">

        {/* Header */}
        <div className="form-header">
          <div className="form-logo">
            <div className="logo-dot"></div>
            <span>Sales<span style={{ color: 'var(--accent-cyan)' }}>Eye</span></span>
          </div>
          <div className="form-badge">Customer Visit Form</div>
        </div>

        {/* Salesperson strip */}
        <div className="sp-info-strip">
          <div className="sp-info-avatar">{salesperson.name.charAt(0)}</div>
          <div>
            <div className="sp-info-name">{salesperson.name}</div>
            <div className="sp-info-meta">{salesperson.id} · {salesperson.city} · {salesperson.zone}</div>
          </div>
          <span className="tag tag-green" style={{ marginLeft: 'auto' }}>● Verified</span>
        </div>

        {/* Fields */}
        <div className="form-fields">

          {/* Name */}
          <div className={`form-group ${errors.customerName ? 'has-error' : ''}`}>
            <label>Full Name <span className="req">*</span></label>
            <input
              type="text"
              placeholder="e.g. Rahul Kumar"
              value={form.customerName}
              onChange={e => handleChange('customerName', e.target.value)}
            />
            {errors.customerName && <span className="err-msg">{errors.customerName}</span>}
          </div>

          {/* Phone */}
          <div className={`form-group ${errors.phone ? 'has-error' : ''}`}>
            <label>Mobile Number <span className="req">*</span></label>
            <div className="phone-input-wrap">
              <div className="input-prefix-wrap">
                <span className="input-prefix">+91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="9876543210"
                  value={form.phone}
                  disabled={otpVerified || otpSent}
                  onChange={e => handleChange('phone', e.target.value.replace(/\D/g, ''))}
                />
              </div>
              {!otpVerified && (
                <button
                  className={`btn-send-otp ${otpLoading ? 'loading' : ''}`}
                  onClick={handleSendOTP}
                  disabled={otpLoading || otpSent}
                  type="button"
                >
                  {otpLoading ? '...' : otpSent ? 'Sent' : 'Send OTP'}
                </button>
              )}
              {otpVerified && <span className="verified-mark">Verified ✅</span>}
            </div>
            {errors.phone && <span className="err-msg">{errors.phone}</span>}
          </div>

          {/* OTP Input */}
          {otpSent && !otpVerified && (
            <div className={`form-group fade-up ${errors.otp ? 'has-error' : ''}`}>
              <label>Enter 4-digit OTP <span className="req">*</span></label>
              <div className="otp-input-group">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="0000"
                  value={otpInput}
                  onChange={e => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  className="otp-input"
                />
                <button
                  className="btn-verify-otp"
                  onClick={handleVerifyOTP}
                  type="button"
                >
                  Verify OTP
                </button>
              </div>
              {errors.otp && <span className="err-msg">{errors.otp}</span>}
              <span className="otp-hint">OTP sent to +91 {form.phone}</span>
            </div>
          )}

          {/* Address */}
          <div className={`form-group ${errors.address ? 'has-error' : ''}`}>
            <label>Address / Locality <span className="req">*</span></label>
            <input
              type="text"
              placeholder="e.g. Andheri West, Mumbai"
              value={form.address}
              onChange={e => handleChange('address', e.target.value)}
            />
            {errors.address && <span className="err-msg">{errors.address}</span>}
          </div>

          {/* Interest */}
          <div className={`form-group ${errors.interested ? 'has-error' : ''}`}>
            <label>Are you interested in our offerings? <span className="req">*</span></label>
            <div className="interest-btns">
              <button
                className={`int-btn yes ${form.interested === true ? 'selected' : ''}`}
                onClick={() => handleChange('interested', true)}
                type="button"
              >
                <span>👍</span>
                <span>Yes, Interested</span>
              </button>
              <button
                className={`int-btn no ${form.interested === false ? 'selected' : ''}`}
                onClick={() => handleChange('interested', false)}
                type="button"
              >
                <span>👎</span>
                <span>Not Interested</span>
              </button>
            </div>
            {errors.interested && <span className="err-msg">{errors.interested}</span>}
          </div>

          {/* Notes */}
          <div className="form-group">
            <label>
              Additional Comments{' '}
              <span className="optional">(Optional)</span>
            </label>
            <textarea
              placeholder="Any feedback, queries, or preferred callback time..."
              value={form.notes}
              onChange={e => handleChange('notes', e.target.value)}
              rows={3}
            />
          </div>

        </div>

        <button
          className="btn-primary form-submit"
          onClick={handleSubmit}
          disabled={submitting || !otpVerified}
          type="button"
        >
          {submitting
            ? <span className="submitting"><span className="spin"></span> Submitting...</span>
            : !otpVerified 
              ? 'Verify Phone to Submit' 
              : 'Submit Visit Record →'}
        </button>

        <div className="form-footer">
          Your data is securely stored · Powered by SalesEye
        </div>
      </div>
    </div>
  );
}
'use client';
// Floating "back to the main app" button shown on every plugin page.
export function PluginBackButton() {
  return (
    <a href="/app" target="concept-surgeon" onClick={(e) => { try { if (window.opener && !window.opener.closed) { window.opener.focus(); e.preventDefault(); } } catch (err) { } }} aria-label="Back to Path of Learning" title="Switch to the Path of Learning tab"
      style={{ position: 'fixed', left: 16, bottom: 16, zIndex: 2147483000, display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', background: '#000', color: '#FACC15', border: '2px solid #000', boxShadow: '3px 3px 0 0 #FACC15', fontFamily: 'ui-monospace, monospace', fontSize: 12, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.04em', textDecoration: 'none' }}>
      <span aria-hidden="true" style={{ fontSize: 15 }}>←</span> Path of Learning
    </a>
  );
}

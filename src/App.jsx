import { useState, useEffect, useRef } from 'react'
import QRCodeStyling from 'qr-code-styling'
import styles from './App.module.css'

const SIZE_MAP = { small: 160, medium: 220, large: 300 }
const EC_LEVELS = ['L', 'M', 'Q', 'H']
const MAX_CHARS = 2000

const QR_PRESETS = [
  '#3d2f5c', '#1a1a2e', '#7c1c6e', '#1e4d8c', '#1a5c3a',
  '#9b8ec4', '#e8a0b0', '#7bc4a8', '#e8b89a',
]
const BG_PRESETS = ['#ffffff', '#fdf5ff', '#fffbf0', '#f0fff8', '#fff0f8']

const CONTENT_MODES = [
  { id: 'url',     label: 'URL' },
  { id: 'text',    label: 'Text' },
  { id: 'email',   label: 'Email' },
  { id: 'phone',   label: 'Phone' },
  { id: 'contact', label: 'Contact' },
  { id: 'wifi',    label: 'WiFi' },
]

const DEFAULT_FIELDS = {
  url:     { value: '' },
  text:    { value: '' },
  email:   { to: '', subject: '', body: '' },
  phone:   { number: '' },
  contact: { name: '', phone: '', email: '', org: '', website: '' },
  wifi:    { ssid: '', password: '', security: 'WPA' },
}

const DOT_STYLES = [
  { id: 'square',         label: 'Square',         dotType: 'square' },
  { id: 'rounded',        label: 'Rounded',        dotType: 'rounded' },
  { id: 'dots',           label: 'Dots',           dotType: 'dots' },
  { id: 'classy',         label: 'Classy',         dotType: 'classy' },
  { id: 'classy-rounded', label: 'Classy Rounded', dotType: 'classy-rounded' },
]

const CORNER_SQUARE_OPTIONS = [
  { id: 'square',        label: 'Square' },
  { id: 'extra-rounded', label: 'Rounded' },
  { id: 'dot',           label: 'Dots' },
]

const CORNER_DOT_OPTIONS = [
  { id: 'square', label: 'Square' },
  { id: 'dot',    label: 'Dot' },
]

function hexToRgb(hex) {
  const h = hex.replace('#', '')
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  }
}

function buildQRText(mode, f) {
  switch (mode) {
    case 'url':   return f.value.trim()
    case 'text':  return f.value
    case 'email': {
      if (!f.to.trim()) return ''
      const p = []
      if (f.subject.trim()) p.push('subject=' + encodeURIComponent(f.subject.trim()))
      if (f.body.trim())    p.push('body='    + encodeURIComponent(f.body.trim()))
      return 'mailto:' + f.to.trim() + (p.length ? '?' + p.join('&') : '')
    }
    case 'phone':
      return f.number.trim() ? 'tel:' + f.number.trim() : ''
    case 'contact': {
      if (!f.name.trim() && !f.phone.trim() && !f.email.trim()) return ''
      const L = ['BEGIN:VCARD', 'VERSION:3.0']
      if (f.name.trim())    L.push('FN:'    + f.name.trim())
      if (f.org.trim())     L.push('ORG:'   + f.org.trim())
      if (f.phone.trim())   L.push('TEL:'   + f.phone.trim())
      if (f.email.trim())   L.push('EMAIL:' + f.email.trim())
      if (f.website.trim()) L.push('URL:'   + f.website.trim())
      L.push('END:VCARD')
      return L.join('\n')
    }
    case 'wifi': {
      if (!f.ssid.trim()) return ''
      const esc = s => s.replace(/[\\;,":]/g, c => '\\' + c)
      const sec = f.security === 'None' ? 'nopass' : f.security
      return `WIFI:T:${sec};S:${esc(f.ssid)};P:${esc(f.password)};;`
    }
    default: return ''
  }
}

function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

export default function App() {
  const [contentMode, setContentMode] = useState('url')
  const [fields, setFields] = useState(DEFAULT_FIELDS)
  const [size, setSize] = useState('medium')
  const [color, setColor] = useState('#3d2f5c')
  const [ecLevel, setEcLevel] = useState('M')
  const [dotStyleId, setDotStyleId] = useState('square')
  const [cornerSquareType, setCornerSquareType] = useState('square')
  const [cornerDotType, setCornerDotType] = useState('square')
  const [bgColor, setBgColor] = useState('#ffffff')
  const [toast, setToast] = useState(false)
  const qrInstanceRef = useRef(null)

  const setField = (key, val) =>
    setFields(prev => ({ ...prev, [contentMode]: { ...prev[contentMode], [key]: val } }))

  const rawText = buildQRText(contentMode, fields[contentMode])
  const debouncedText = useDebounce(rawText, 300)

  const activeStyle = DOT_STYLES.find(s => s.id === dotStyleId)
  const pixelSize = SIZE_MAP[size]
  const { r, g, b } = hexToRgb(color)

  const handleDownload = () => {
    qrInstanceRef.current?.download({ name: 'snapcode-qr', extension: 'png' })
  }

  const handleCopyQR = () => {
    if (!debouncedText) return
    navigator.clipboard.writeText(debouncedText).then(() => {
      setToast(true)
      setTimeout(() => setToast(false), 2000)
    })
  }

  const truncatedText = debouncedText.length > 40
    ? debouncedText.slice(0, 40) + '…'
    : debouncedText

  return (
    <div
      className={styles.page}
      style={{ '--qr-r': r, '--qr-g': g, '--qr-b': b }}
    >
      <header className={styles.header}>
        <div className={styles.logoMark}>◈</div>
        <h1 className={styles.title}>Snapcode</h1>
        <p className={styles.subtitle}>Create QR codes in seconds.</p>
      </header>

      <main className={styles.main}>
        <div className={styles.controls}>

          <div className={styles.fieldGroup}>
            <LabelWithTip
              down
              subtitle="Choose what your QR code encodes"
              tip="URL encodes a link, Email builds a mailto, WiFi shares network credentials, Contact creates a scannable vCard, and so on."
            >
              Content
            </LabelWithTip>
            <ModeSelector value={contentMode} onChange={setContentMode} color={color} />
            <ContentForm
              key={contentMode}
              mode={contentMode}
              fields={fields[contentMode]}
              onChange={setField}
              rawText={rawText}
              color={color}
            />
          </div>

          <div className={styles.fieldGroup}>
            <LabelWithTip
              subtitle="Shape of the modules in the pattern"
              tip="Changes the shape of every module in the QR. Square is the classic look; Dots and Rounded feel modern; Classy adds a sharp graphic edge. All styles scan equally well."
            >
              Dot style
            </LabelWithTip>
            <StylePicker value={dotStyleId} onChange={setDotStyleId} color={color} />
            <CornerStylePicker
              squareType={cornerSquareType}
              dotType={cornerDotType}
              onSquareChange={setCornerSquareType}
              onDotChange={setCornerDotType}
              color={color}
            />
          </div>

          <div className={styles.fieldGroup}>
            <LabelWithTip
              subtitle="Preview size (all export at full resolution)"
              tip="Display size of the QR code — Small (160 px), Medium (220 px), or Large (300 px). All three options save as a full-resolution 300 px image."
            >
              Size
            </LabelWithTip>
            <div className={styles.pillGroup}>
              {Object.keys(SIZE_MAP).map(s => (
                <button
                  key={s}
                  className={`${styles.pill} ${size === s ? styles.pillActive : ''}`}
                  onClick={() => setSize(s)}
                  type="button"
                  style={size === s ? {
                    background: `rgba(${r},${g},${b},0.12)`,
                    borderColor: `rgba(${r},${g},${b},0.45)`,
                    color: color,
                  } : undefined}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <LabelWithTip
              subtitle="Damage tolerance before a scan fails"
              tip="How much of the code can be damaged or obscured and still scan. L = 7% recovery, M = 15% (sweet spot), Q = 25%, H = 30% — higher resilience creates a denser pattern."
            >
              Error correction
            </LabelWithTip>
            <div className={styles.pillGroup}>
              {EC_LEVELS.map(l => (
                <button
                  key={l}
                  className={`${styles.pill} ${ecLevel === l ? styles.pillActive : ''}`}
                  onClick={() => setEcLevel(l)}
                  type="button"
                  style={ecLevel === l ? {
                    background: `rgba(${r},${g},${b},0.12)`,
                    borderColor: `rgba(${r},${g},${b},0.45)`,
                    color: color,
                  } : undefined}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <LabelWithTip
              subtitle="Color of the QR modules"
              tip="The module (dot) color. Always pair a dark color with a light background — or light on dark. Low contrast makes codes unreliable to scan."
            >
              QR color
            </LabelWithTip>
            <ColorPickerField value={color} onChange={setColor} presets={QR_PRESETS} />
          </div>

          <div className={styles.fieldGroup}>
            <LabelWithTip
              subtitle="Background color behind the modules"
              tip="The background color of the QR code. Pair with a contrasting QR color — dark modules on a light background scan most reliably."
            >
              Background
            </LabelWithTip>
            <ColorPickerField value={bgColor} onChange={setBgColor} presets={BG_PRESETS} />
          </div>

        </div>

        <div className={styles.qrSection}>
          <div
            className={styles.qrGlow}
            style={{ backgroundColor: `rgba(${r},${g},${b},0.18)` }}
          />
          <div className={styles.qrCardWrapper}>
            <div
              className={`${styles.qrCard} ${debouncedText ? styles.qrCardFilled : ''}`}
              onClick={debouncedText ? handleCopyQR : undefined}
              style={debouncedText ? {
                boxShadow: `0 20px 60px rgba(${r},${g},${b},0.15), 0 4px 16px rgba(0,0,0,0.06)`,
              } : undefined}
            >
              {debouncedText ? (
                <div className={styles.qrFade}>
                  <QRStyled
                    text={debouncedText}
                    displaySize={pixelSize}
                    color={color}
                    bgColor={bgColor}
                    ecLevel={ecLevel}
                    dotType={activeStyle.dotType}
                    cornerSquareType={cornerSquareType}
                    cornerDotType={cornerDotType}
                    qrInstanceRef={qrInstanceRef}
                  />
                </div>
              ) : (
                <EmptyQR size={SIZE_MAP.medium} />
              )}
              {toast && <div className={styles.toast}>copied ✓</div>}
            </div>
            {debouncedText && (
              <p className={styles.contentLabel}>{truncatedText}</p>
            )}
          </div>

          {debouncedText && (
            <button className={styles.downloadBtn} onClick={handleDownload} type="button">
              <span className={styles.downloadIcon}>↓</span> save as PNG
            </button>
          )}
        </div>
      </main>

      <footer className={styles.footer}>made with ♡ by Snapcode</footer>
    </div>
  )
}

// ── QR renderer ─────────────────────────────────────────────────────────────

const MAX_SIZE = SIZE_MAP.large

function QRStyled({ text, displaySize, color, bgColor, ecLevel, dotType, cornerSquareType, cornerDotType, qrInstanceRef }) {
  const containerRef = useRef(null)
  const qrRef = useRef(null)

  useEffect(() => {
    if (containerRef.current) containerRef.current.innerHTML = ''

    const qrCode = new QRCodeStyling({
      width: MAX_SIZE,
      height: MAX_SIZE,
      type: 'canvas',
      data: text,
      qrOptions: { errorCorrectionLevel: ecLevel },
      dotsOptions: { color, type: dotType },
      backgroundOptions: { color: bgColor },
      cornersSquareOptions: { color, type: cornerSquareType },
      cornersDotOptions: { color, type: cornerDotType },
    })
    qrCode.append(containerRef.current)
    qrRef.current = qrCode
    if (qrInstanceRef) qrInstanceRef.current = qrCode

    return () => {
      if (containerRef.current) containerRef.current.innerHTML = ''
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!qrRef.current) return
    qrRef.current.update({
      data: text,
      qrOptions: { errorCorrectionLevel: ecLevel },
      dotsOptions: { color, type: dotType },
      backgroundOptions: { color: bgColor },
      cornersSquareOptions: { color, type: cornerSquareType },
      cornersDotOptions: { color, type: cornerDotType },
    })
  }, [text, color, bgColor, ecLevel, dotType, cornerSquareType, cornerDotType])

  return (
    <div
      ref={containerRef}
      className={styles.qrContainer}
      style={{ width: displaySize, height: displaySize }}
    />
  )
}

// ── Style picker ─────────────────────────────────────────────────────────────

function StylePicker({ value, onChange, color }) {
  const { r, g, b } = hexToRgb(color)
  return (
    <div className={styles.stylePicker}>
      {DOT_STYLES.map(s => (
        <button
          key={s.id}
          type="button"
          className={`${styles.styleTile} ${value === s.id ? styles.styleTileActive : ''}`}
          style={value === s.id ? {
            borderColor: `rgba(${r},${g},${b},0.55)`,
            backgroundColor: `rgba(${r},${g},${b},0.07)`,
            color: color,
          } : undefined}
          onClick={() => onChange(s.id)}
        >
          <div className={styles.styleIcon}>
            <StyleIcon type={s.id} />
          </div>
          <span className={styles.styleLabel}>{s.label}</span>
        </button>
      ))}
    </div>
  )
}

// 30×30 viewBox, 2×2 grid of 11×11 shapes
function StyleIcon({ type }) {
  const cells = [[2, 2], [17, 2], [2, 17], [17, 17]]
  const S = 11
  const N = 3
  const R = 3.5

  if (type === 'square') {
    return (
      <svg viewBox="0 0 30 30" fill="currentColor">
        {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={S} height={S} />)}
      </svg>
    )
  }
  if (type === 'rounded') {
    return (
      <svg viewBox="0 0 30 30" fill="currentColor">
        {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={S} height={S} rx={R} />)}
      </svg>
    )
  }
  if (type === 'dots') {
    return (
      <svg viewBox="0 0 30 30" fill="currentColor">
        {cells.map(([x, y]) => <circle key={`${x}-${y}`} cx={x + S / 2} cy={y + S / 2} r={S / 2} />)}
      </svg>
    )
  }
  if (type === 'classy') {
    return (
      <svg viewBox="0 0 30 30" fill="currentColor">
        {cells.map(([x, y]) => (
          <path key={`${x}-${y}`}
            d={`M${x + N},${y} H${x + S} V${y + S - N} L${x + S - N},${y + S} H${x} V${y + N} Z`}
          />
        ))}
      </svg>
    )
  }
  if (type === 'classy-rounded') {
    return (
      <svg viewBox="0 0 30 30" fill="currentColor">
        {cells.map(([x, y]) => (
          <path key={`${x}-${y}`}
            d={`M${x + N},${y} H${x + S - N} Q${x + S},${y} ${x + S},${y + N} V${y + S - N} L${x + S - N},${y + S} H${x + N} Q${x},${y + S} ${x},${y + S - N} V${y + N} Z`}
          />
        ))}
      </svg>
    )
  }
  return null
}

// ── Corner style picker ───────────────────────────────────────────────────────

function CornerStylePicker({ squareType, dotType, onSquareChange, onDotChange, color }) {
  const { r, g, b } = hexToRgb(color)
  const activeStyle = (isActive) => isActive ? {
    background: `rgba(${r},${g},${b},0.12)`,
    borderColor: `rgba(${r},${g},${b},0.45)`,
    color: color,
  } : undefined

  return (
    <div className={styles.cornerPickers}>
      <div className={styles.cornerPickerRow}>
        <span className={styles.cornerPickerLabel}>Corner squares</span>
        <div className={styles.pillGroup}>
          {CORNER_SQUARE_OPTIONS.map(s => (
            <button
              key={s.id}
              type="button"
              className={`${styles.cornerPill} ${squareType === s.id ? styles.cornerPillActive : ''}`}
              style={activeStyle(squareType === s.id)}
              onClick={() => onSquareChange(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.cornerPickerRow}>
        <span className={styles.cornerPickerLabel}>Corner dots</span>
        <div className={styles.pillGroup}>
          {CORNER_DOT_OPTIONS.map(s => (
            <button
              key={s.id}
              type="button"
              className={`${styles.cornerPill} ${dotType === s.id ? styles.cornerPillActive : ''}`}
              style={activeStyle(dotType === s.id)}
              onClick={() => onDotChange(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Content mode selector ─────────────────────────────────────────────────────

function ModeSelector({ value, onChange, color }) {
  const { r, g, b } = hexToRgb(color)
  return (
    <div className={styles.modeRow}>
      {CONTENT_MODES.map(m => (
        <button
          key={m.id}
          type="button"
          className={`${styles.modeTile} ${value === m.id ? styles.modeTileActive : ''}`}
          style={value === m.id ? {
            backgroundColor: `rgba(${r},${g},${b},0.12)`,
            borderColor: `rgba(${r},${g},${b},0.35)`,
            color: color,
          } : undefined}
          onClick={() => onChange(m.id)}
        >
          <span className={styles.modeIcon}><ModeIcon id={m.id} /></span>
          <span className={styles.modeLabel}>{m.label}</span>
        </button>
      ))}
    </div>
  )
}

function ModeIcon({ id }) {
  switch (id) {
    case 'url':
      return (
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M7.5 10.5a3.5 3.5 0 005 0l2-2a3.5 3.5 0 00-5-5L8 5" />
          <path d="M10.5 7.5a3.5 3.5 0 00-5 0l-2 2a3.5 3.5 0 005 5L10 13" />
        </svg>
      )
    case 'text':
      return (
        <svg viewBox="0 0 18 18" fill="currentColor">
          <rect x="2" y="3"   width="14" height="2" rx="1" />
          <rect x="2" y="8"   width="10" height="2" rx="1" />
          <rect x="2" y="13"  width="12" height="2" rx="1" />
        </svg>
      )
    case 'email':
      return (
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="4" width="14" height="10" rx="2" />
          <path d="M2 6.5l7 4.5 7-4.5" />
        </svg>
      )
    case 'phone':
      return (
        <svg viewBox="0 0 18 18" fill="currentColor">
          <path d="M13.5 11.8l-1.8-.4a.9.9 0 00-.9.4l-.8 1c-1.7-.8-3.1-2.2-3.9-3.9l1-.8a.9.9 0 00.4-.9l-.4-1.8A.9.9 0 006.2 4.5H4.7A.9.9 0 003.8 5.5C4.3 10 8 13.7 12.5 14.2a.9.9 0 001-.9v-1.5a.9.9 0 00-.9-.9l-.1-.1z" />
        </svg>
      )
    case 'contact':
      return (
        <svg viewBox="0 0 18 18" fill="currentColor">
          <circle cx="9" cy="6.5" r="2.8" />
          <path d="M3 16c0-3.3 2.7-6 6-6s6 2.7 6 6H3z" />
        </svg>
      )
    case 'wifi':
      return (
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M1.5 7a10 10 0 0115 0" opacity="0.35" />
          <path d="M4.5 10a5.5 5.5 0 019 0" opacity="0.65" />
          <path d="M7.5 13a2.8 2.8 0 013 0" />
          <circle cx="9" cy="15.5" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      )
    default: return null
  }
}

// ── Content form ──────────────────────────────────────────────────────────────

function FormRow({ label, children }) {
  return (
    <div className={styles.formRow}>
      <span className={styles.formLabel}>{label}</span>
      {children}
    </div>
  )
}

function ContentForm({ mode, fields: f, onChange, rawText, color }) {
  const { r, g, b } = hexToRgb(color || '#3d2f5c')
  switch (mode) {
    case 'url':
      return (
        <div className={styles.inputWrapper}>
          <input
            className={styles.input}
            type="url"
            value={f.value}
            onChange={e => onChange('value', e.target.value)}
            placeholder="https://example.com"
          />
          <span className={`${styles.charCount} ${rawText.length > MAX_CHARS * 0.9 ? styles.charCountWarn : ''}`}>
            {rawText.length} / {MAX_CHARS}
          </span>
        </div>
      )

    case 'text':
      return (
        <div className={styles.inputWrapper}>
          <textarea
            className={styles.input}
            value={f.value}
            onChange={e => onChange('value', e.target.value.slice(0, MAX_CHARS))}
            placeholder="type anything..."
            rows={4}
          />
          <span className={`${styles.charCount} ${rawText.length > MAX_CHARS * 0.9 ? styles.charCountWarn : ''}`}>
            {rawText.length} / {MAX_CHARS}
          </span>
        </div>
      )

    case 'email':
      return (
        <div className={styles.formStack}>
          <FormRow label="To">
            <input className={styles.inputLine} type="email" value={f.to}
              onChange={e => onChange('to', e.target.value)} placeholder="email@example.com" />
          </FormRow>
          <FormRow label="Subject">
            <input className={styles.inputLine} value={f.subject}
              onChange={e => onChange('subject', e.target.value)} placeholder="Subject line" />
          </FormRow>
          <FormRow label="Body">
            <textarea className={`${styles.inputLine} ${styles.inputArea}`} value={f.body} rows={2}
              onChange={e => onChange('body', e.target.value)} placeholder="Message…" />
          </FormRow>
        </div>
      )

    case 'phone':
      return (
        <input className={styles.inputLine} type="tel" value={f.number}
          onChange={e => onChange('number', e.target.value)} placeholder="+1 (555) 123-4567" />
      )

    case 'contact':
      return (
        <div className={styles.formStack}>
          <FormRow label="Name">
            <input className={styles.inputLine} value={f.name}
              onChange={e => onChange('name', e.target.value)} placeholder="Full name" />
          </FormRow>
          <FormRow label="Phone">
            <input className={styles.inputLine} type="tel" value={f.phone}
              onChange={e => onChange('phone', e.target.value)} placeholder="+1 (555) 123-4567" />
          </FormRow>
          <FormRow label="Email">
            <input className={styles.inputLine} type="email" value={f.email}
              onChange={e => onChange('email', e.target.value)} placeholder="email@example.com" />
          </FormRow>
          <FormRow label="Organisation">
            <input className={styles.inputLine} value={f.org}
              onChange={e => onChange('org', e.target.value)} placeholder="Company name" />
          </FormRow>
          <FormRow label="Website">
            <input className={styles.inputLine} type="url" value={f.website}
              onChange={e => onChange('website', e.target.value)} placeholder="https://example.com" />
          </FormRow>
        </div>
      )

    case 'wifi':
      return (
        <div className={styles.formStack}>
          <FormRow label="Network name">
            <input className={styles.inputLine} value={f.ssid}
              onChange={e => onChange('ssid', e.target.value)} placeholder="MyNetwork" />
          </FormRow>
          <FormRow label="Password">
            <input className={styles.inputLine} type="password" value={f.password}
              onChange={e => onChange('password', e.target.value)} placeholder="••••••••" />
          </FormRow>
          <FormRow label="Security">
            <div className={styles.pillGroup}>
              {['WPA', 'WEP', 'None'].map(s => (
                <button key={s} type="button"
                  className={`${styles.pill} ${f.security === s ? styles.pillActive : ''}`}
                  style={f.security === s ? {
                    background: `rgba(${r},${g},${b},0.12)`,
                    borderColor: `rgba(${r},${g},${b},0.45)`,
                    color: color,
                  } : undefined}
                  onClick={() => onChange('security', s)}>
                  {s}
                </button>
              ))}
            </div>
          </FormRow>
        </div>
      )

    default: return null
  }
}

// ── Color swatch picker ───────────────────────────────────────────────────────

function ColorPickerField({ value, onChange, presets }) {
  const normalized = value.toLowerCase()
  const isCustom = !presets.map(p => p.toLowerCase()).includes(normalized)
  return (
    <div className={styles.swatchRow}>
      {presets.map(hex => {
        const isSelected = normalized === hex.toLowerCase()
        return (
          <button
            key={hex}
            type="button"
            aria-label={hex}
            className={`${styles.swatch} ${isSelected ? styles.swatchSelected : ''}`}
            style={{
              background: hex,
              ...(isSelected ? {
                boxShadow: `0 0 0 2.5px #ffffff, 0 0 0 4.5px ${hex}, 0 2px 8px rgba(0,0,0,0.15)`,
              } : {}),
            }}
            onClick={() => onChange(hex)}
          />
        )
      })}
      <label
        className={`${styles.swatch} ${styles.swatchCustom} ${isCustom ? styles.swatchSelected : ''}`}
        title="Custom color"
        style={isCustom ? {
          background: value,
          boxShadow: `0 0 0 2.5px #ffffff, 0 0 0 4.5px ${value}, 0 2px 8px rgba(0,0,0,0.15)`,
        } : undefined}
      >
        <input
          type="color"
          value={value}
          onChange={e => onChange(e.target.value)}
          className={styles.colorInput}
        />
      </label>
      <span className={styles.colorHex}>{value.toUpperCase()}</span>
    </div>
  )
}

// ── Label + tooltip ───────────────────────────────────────────────────────────

function LabelWithTip({ children, tip, subtitle, down = false }) {
  return (
    <div>
      <div className={styles.fieldLabelRow}>
        <span className={styles.fieldLabel}>{children}</span>
        <span className={styles.tip}>
          <span className={styles.tipIcon}>i</span>
          <span className={`${styles.tipBox} ${down ? styles.tipBoxDown : ''}`}>{tip}</span>
        </span>
      </div>
      {subtitle && <p className={styles.fieldSubtitle}>{subtitle}</p>}
    </div>
  )
}

// ── Animated empty-state placeholder ─────────────────────────────────────────

function EmptyQR({ size }) {
  return (
    <div className={styles.placeholder} style={{ width: size, height: size }}>
      <div className={`${styles.finder} ${styles.finderTL}`}>
        <div className={styles.finderDot} />
      </div>
      <div className={`${styles.finder} ${styles.finderTR}`}>
        <div className={styles.finderDot} />
      </div>
      <div className={`${styles.finder} ${styles.finderBL}`}>
        <div className={styles.finderDot} />
      </div>
      <div className={styles.dots}>
        {Array.from({ length: 25 }, (_, i) => (
          <div key={i} className={styles.dot} style={{ '--di': i }} />
        ))}
      </div>
      <div className={styles.scanLine} />
    </div>
  )
}

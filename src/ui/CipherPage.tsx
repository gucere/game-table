import { useEffect, useRef, useState } from 'react';
import { useLang, useT } from '../i18n';
import { getSettings } from '../theme/settings';
import { lock, passwordStrength, runSync, unlock, type Alphabet, type Method } from '../tools/cipher';
import { feedback } from './sound';

interface MethodInfo {
  id: Method;
  icon: string;
  name: string;
  about: string;
}

export const METHODS: MethodInfo[] = [
  { id: 'password', icon: '🔐', name: 'Password lock', about: 'Real encryption. Only someone with the password can read it. Share the password another way, for example face to face.' },
  { id: 'shift', icon: '🔁', name: 'Letter shift', about: 'Every letter moves along the alphabet by the same number. With 3, A becomes D. One of the oldest codes there is.' },
  { id: 'keyword', icon: '🗝️', name: 'Keyword code', about: 'Like the letter shift, but each letter moves by a different amount, taken from the letters of a keyword. Much harder to guess.' },
  { id: 'mirror', icon: '↔️', name: 'Mirror letters', about: 'The alphabet folded in half: A becomes Z, B becomes Y. Do it again to read it.' },
  { id: 'morse', icon: '📡', name: 'Morse code', about: 'Dots and dashes, the way messages were sent by telegraph and radio. Letters are split by spaces and words by a slash.' },
  { id: 'emoji', icon: '🙈', name: 'Emoji code', about: 'Every letter and number becomes a picture. Fun for kids and for decorating a note.' },
  { id: 'binary', icon: '💻', name: 'Binary', about: 'The text as the ones and zeros a computer stores, eight to a letter.' },
  { id: 'backwards', icon: '↩️', name: 'Backwards', about: 'The whole text written from the end to the start.' },
];

/** Methods where scrambling and unscrambling are the same thing */
const SAME_BOTH_WAYS: Method[] = ['mirror', 'backwards'];

/** Plays Morse code as beeps; returns a function that stops it */
function playMorse(code: string): () => void {
  const s = getSettings();
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return () => {};
  const ac = new AC();
  const gain = ac.createGain();
  gain.gain.value = 0;
  gain.connect(ac.destination);
  const osc = ac.createOscillator();
  osc.frequency.value = 640;
  osc.connect(gain);
  const dot = 0.08;
  const level = Math.max(0.05, Math.min(1, s.volume)) * 0.25;
  let at = ac.currentTime + 0.05;
  for (const ch of code) {
    if (ch === '.' || ch === '-') {
      const len = ch === '.' ? dot : dot * 3;
      gain.gain.setValueAtTime(level, at);
      gain.gain.setValueAtTime(0, at + len);
      at += len + dot;
    } else if (ch === ' ') at += dot * 2;
    else if (ch === '/') at += dot * 2;
  }
  osc.start();
  osc.stop(at + 0.05);
  osc.onended = () => void ac.close();
  return () => {
    try {
      osc.stop();
    } catch {
      /* already stopped */
    }
    void ac.close();
  };
}

export function CipherPage() {
  const t = useT();
  const lang = useLang();
  const [method, setMethod] = useState<Method>('password');
  const [decode, setDecode] = useState(false);
  const [text, setText] = useState('');
  const [amount, setAmount] = useState(3);
  const [key, setKey] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [alphabet, setAlphabet] = useState<Alphabet>(lang === 'tr' ? 'tr' : 'en');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const stopSound = useRef<(() => void) | null>(null);
  useEffect(() => () => stopSound.current?.(), []);

  const info = METHODS.find((m) => m.id === method)!;
  const usesAlphabet = method === 'shift' || method === 'keyword' || method === 'mirror';
  const bothWays = SAME_BOTH_WAYS.includes(method);

  // Live result for the quick codes; the password lock waits a moment after typing stops
  useEffect(() => {
    setError('');
    setCopied(false);
    if (method !== 'password') {
      setOutput(text ? runSync(method, text, decode, { amount, key, password, alphabet }) : '');
      return;
    }
    if (!text || !password) {
      setOutput('');
      return;
    }
    let stale = false;
    setBusy(true);
    const timer = setTimeout(() => {
      (decode ? unlock(text.trim(), password) : lock(text, password))
        .then((out) => !stale && setOutput(out))
        .catch(() => {
          if (stale) return;
          setOutput('');
          setError(t('That did not open. Check the password, and that the whole locked text was copied.'));
        })
        .finally(() => !stale && setBusy(false));
    }, 350);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
    // t only changes with the language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [method, decode, text, amount, key, password, alphabet]);

  const copy = () => {
    navigator.clipboard?.writeText(output).then(
      () => {
        setCopied(true);
        feedback('tick');
      },
      () => {},
    );
  };

  const swap = () => {
    setText(output);
    if (!bothWays) setDecode((d) => !d);
  };

  const morseOut = method === 'morse' ? (decode ? text : output) : '';

  return (
    <div className="panel stack">
      <a href="#/" className="back">
        ← {t('All games')}
      </a>
      <h1>{t('Secret messages')}</h1>
      <p className="muted small">{t('Scramble a message so only your friends can read it, then send it any way you like. Everything happens on this device; nothing you type is sent anywhere.')}</p>

      <div className="cipher-methods" role="radiogroup" aria-label={t('Code')}>
        {METHODS.map((m) => (
          <button key={m.id} role="radio" aria-checked={method === m.id} className={'chip-btn' + (method === m.id ? ' on' : '')} onClick={() => setMethod(m.id)}>
            <span aria-hidden>{m.icon}</span> {t(m.name)}
          </button>
        ))}
      </div>
      <p className="small muted cipher-about">{t(info.about)}</p>

      {!bothWays && (
        <div className="tabs" role="radiogroup" aria-label={t('Direction')}>
          <button role="radio" aria-checked={!decode} className={'tab' + (!decode ? ' on' : '')} onClick={() => setDecode(false)}>
            🔒 {t('Encrypt')}
          </button>
          <button role="radio" aria-checked={decode} className={'tab' + (decode ? ' on' : '')} onClick={() => setDecode(true)}>
            🔓 {t('Decrypt')}
          </button>
        </div>
      )}

      <div className="cipher-keys row">
        {method === 'password' && (
          <label className="cipher-field">
            <span className="small muted">{t('Password')}</span>
            <span className="row">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder={t('Something only you two know')}
              />
              <button className="btn ghost small" onClick={() => setShowPassword((v) => !v)} aria-pressed={showPassword}>
                {showPassword ? t('Hide') : t('Show')}
              </button>
            </span>
            {password && !decode && (
              <span className={'small cipher-strength s' + passwordStrength(password)}>
                {[t('Easy to guess: try a longer one, or a few words together'), t('Okay'), t('Strong')][passwordStrength(password)]}
              </span>
            )}
          </label>
        )}
        {method === 'shift' && (
          <label className="cipher-field">
            <span className="small muted">{t('Shift by {n}', { n: amount })}</span>
            <input type="range" min={1} max={alphabet === 'tr' ? 28 : 25} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          </label>
        )}
        {method === 'keyword' && (
          <label className="cipher-field">
            <span className="small muted">{t('Keyword')}</span>
            <input value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" spellCheck={false} placeholder={t('For example: lemon')} />
          </label>
        )}
        {usesAlphabet && (
          <label className="cipher-field">
            <span className="small muted">{t('Alphabet')}</span>
            <select value={alphabet} onChange={(e) => setAlphabet(e.target.value as Alphabet)}>
              <option value="en">{t('English (26 letters)')}</option>
              <option value="tr">{t('Turkish (29 letters)')}</option>
            </select>
          </label>
        )}
      </div>

      <label className="stack-sm">
        <span className="small muted">{decode && !bothWays ? t('Scrambled message') : t('Your message')}</span>
        <textarea className="cipher-text" rows={5} value={text} onChange={(e) => setText(e.target.value)} spellCheck={!decode} placeholder={decode && !bothWays ? t('Paste the scrambled text here') : t('Type a message…')} />
      </label>

      <div className="stack-sm">
        <span className="small muted">{decode && !bothWays ? t('The message') : t('Scrambled')}</span>
        <output className={'cipher-text cipher-out' + (method === 'morse' || method === 'binary' ? ' mono' : '')} aria-live="polite">
          {busy && !output ? '…' : output || (error ? '' : <span className="muted">{method === 'password' && text && !password ? t('Type a password first.') : t('The result shows up here.')}</span>)}
        </output>
        {error && <p className="small error-text">{error}</p>}
        <div className="row">
          <button className="btn primary" onClick={copy} disabled={!output}>
            {copied ? '✓ ' + t('Copied') : '📋 ' + t('Copy')}
          </button>
          {typeof navigator.share === 'function' && (
            <button className="btn" onClick={() => navigator.share({ text: output }).catch(() => {})} disabled={!output}>
              📤 {t('Share')}
            </button>
          )}
          <button className="btn" onClick={swap} disabled={!output}>
            ⇅ {bothWays ? t('Use as input') : decode ? t('Scramble it again') : t('Try unscrambling it')}
          </button>
          {morseOut && (
            <button
              className="btn"
              onClick={() => {
                stopSound.current?.();
                stopSound.current = playMorse(morseOut);
              }}
            >
              🔊 {t('Play the beeps')}
            </button>
          )}
          <button
            className="btn ghost"
            onClick={() => {
              setText('');
              setOutput('');
            }}
            disabled={!text}
          >
            {t('Clear')}
          </button>
        </div>
      </div>
      {method !== 'password' && <p className="small muted">💡 {t('These codes are puzzles for fun: anyone who knows the trick can read them. For something private, use the password lock.')}</p>}
    </div>
  );
}

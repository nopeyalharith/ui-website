import { useEffect, useState } from 'react';
import { loadModel, predict, type Model } from './engine/model';
import { cleanText, tokenize, MAX_LEN } from './engine/preprocessing';

// MOCK DATA: used only while no trained model is exported. It disappears on its own once the model loads.
// After training: delete SAMPLE_RESULT if you do not want any mock left in the submitted code.
const SAMPLE = {
  subject: 'Your account will be suspended',
  body: 'Dear customer,\n\nWe noticed unusual activity on your account. Please verify your account within 24 hours, or it will be permanently closed.\n\nClick here to confirm your password: http://secure-login.example.com\n\nSecurity Team',
};
const SAMPLE_RESULT: ReturnType<typeof predict> = {
  prob: 0.97, words: 40,
  spam: [
    { text: 'verify your account', push: 3.1, without: 0.71 },
    { text: 'click here to confirm', push: 2.2, without: 0.84 },
    { text: 'will be permanently closed', push: 1.3, without: 0.92 },
  ],
  legit: [{ text: 'we noticed unusual activity', push: -0.4, without: 0.98 }],
};

// Highlights the flagged phrases inside the original message
function marked(text: string, phrases: string[], active: string) {
  if (!phrases.length) return text;
  const pattern = phrases.map((p) => p.split(' ').join('[^a-z]+')).join('|');
  const words = (v: string) => v.toLowerCase().match(/[a-z]+/g)?.join(' ');
  return text.split(new RegExp(`\\b(${pattern})\\b`, 'gi')).map((part, i) => {
    if (!(i % 2)) return part;
    const n = phrases.findIndex((p) => words(p) === words(part));
    return <mark key={i} className={phrases[n] === active ? 'on' : ''}>{part}<sup>{n + 1}</sup></mark>;
  });
}

export default function App() {
  const [model, setModel] = useState<Model | null>(null);
  const [status, setStatus] = useState('Loading the model…');
  const [subject, setSubject] = useState(SAMPLE.subject);
  const [body, setBody] = useState(SAMPLE.body);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ReturnType<typeof predict> | null>(null);
  const [editing, setEditing] = useState(false);
  const [active, setActive] = useState('');

  useEffect(() => {
    loadModel()
      .then((m) => { setModel(m); setStatus(m ? '' : 'The model is still being trained, so checking is not available yet.'); })
      .catch((e: Error) => setStatus(e.message));
  }, []);

  const edit = (set: (v: string) => void, v: string) => { set(v); setResult(null); setError(''); setEditing(true); };

  async function upload(file?: File) {
    if (!file) return;
    if (!/\.(txt|eml)$/i.test(file.name)) return setError('Choose a .txt or .eml file.');
    if (file.size > 1_000_000) return setError('That file is over 1 MB. Choose a smaller one.');
    edit(setBody, await file.text());
  }

  function check() {
    if (!model) return;
    const r = predict(model, subject, body);
    if (r.words < 3) { setResult(null); return setError('Enter at least 3 English words. Images and encoded attachments cannot be read.'); }
    setError(''); setResult(r); setEditing(false);
  }

  const isMock = !model && !editing;
  const shown = isMock ? SAMPLE_RESULT : result;
  // Facts read from the email itself (not predictions)
  const cleaned = cleanText(subject, body);
  const count = (token: string) => cleaned.split(token).length - 1;
  const words = tokenize(cleaned).length;
  const sure = !shown ? '' : Math.abs(shown.prob - 0.5) > 0.4 ? 'High' : Math.abs(shown.prob - 0.5) > 0.2 ? 'Medium' : 'Low';
  const biggest = shown ? Math.max(0.01, ...[...shown.spam, ...shown.legit].map((f) => Math.abs(shown.prob - f.without))) : 1;
  const reset = () => { setSubject(SAMPLE.subject); setBody(SAMPLE.body); setResult(null); setError(''); setEditing(false); };

  return (
    <main>
      <header>
        <div><h1>Inbox Inspector</h1><p>Check an email for spam or phishing before you trust it.</p></div>
      </header>

      <div className="input">
        <h2>{shown && !editing ? 'Email being checked' : 'Paste your email'}</h2>
        <label className="subject">Subject
          <input value={subject} onChange={(e) => edit(setSubject, e.target.value)} />
        </label>
        {shown && !editing ? (
          <div className="message" aria-label="Message" tabIndex={0}>{marked(body, shown.spam.map((f) => f.text), active)}</div>
        ) : (
          <textarea aria-label="Message" placeholder="Paste the email here" value={body} onChange={(e) => edit(setBody, e.target.value)} />
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {!model && <p className="hint">{status} {isMock && 'You are seeing a sample.'}</p>}
        <div className="actions">
          <button className="primary" disabled={!model} onClick={check}>Check email</button>
          {shown && !editing
            ? <button className="link" onClick={() => { setEditing(true); setResult(null); }}>Edit email</button>
            : <button className="link" onClick={reset}>{model ? 'Use sample email' : 'Show sample'}</button>}
          <button className="link" onClick={() => { edit(setSubject, ''); setBody(''); }}>Clear</button>
          <label className="link">Upload .txt or .eml
            <input type="file" accept=".txt,.eml" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>
      </div>
      <div className="output" aria-live="polite">
        {shown ? (<>
          {isMock && <p className="sample">Sample result, not from the model</p>}
          <div className="verdict">
            <div className="postmark" aria-hidden="true"><strong>{Math.round(shown.prob * 100)}%</strong><span>risk</span></div>
            <div>
              <h2>{shown.prob > 0.5 ? 'Likely spam or phishing' : 'Looks legitimate'}</h2>
              <p><b>{sure} confidence</b></p>
              <p>{shown.prob > 0.5 ? 'Don’t click links or share passwords.' : 'Still check the sender before you reply.'}</p>
            </div>
          </div>
          <div className="scale" role="img" aria-label={`Spam or phishing score ${Math.round(shown.prob * 100)} out of 100`}>
            <i style={{ left: `${shown.prob * 100}%` }} />
          </div>
          <div className="ends"><span>Legitimate</span><span>50</span><span>Spam or phishing</span></div>
          {([['Why it looks suspicious', shown.spam], ['What counts in its favour', shown.legit]] as const).map(([title, list]) => list.length > 0 && (
            <div key={title} className="evidence">
              <h3>{title}<small>{list === shown.spam ? 'Points added' : 'Points taken off'}</small></h3>
              <ul>{list.map((f) => (
                <li key={f.text} tabIndex={0} onMouseEnter={() => setActive(f.text)} onMouseLeave={() => setActive('')} onFocus={() => setActive(f.text)} onBlur={() => setActive('')}>
                  <i>{list === shown.spam ? shown.spam.indexOf(f) + 1 : '✓'}</i>
                  <b>{f.text}</b>
                  <span>{f.push > 0 ? '+' : '−'}{Math.abs(Math.round(shown.prob * 100) - Math.round(f.without * 100))}</span>
                  <u aria-hidden="true" style={{ width: `${(Math.abs(shown.prob - f.without) / biggest) * 100}%` }} />
                </li>
              ))}</ul>
            </div>
          ))}
          <dl>
            <div><dt>Words read</dt><dd>{Math.min(words, MAX_LEN)}<small> of {words}</small></dd></div>
            <div><dt>Links</dt><dd>{count('urltoken')}</dd></div>
            <div><dt>Email addresses</dt><dd>{count('emailtoken')}</dd></div>
          </dl>
          <p className="note">Points show how far the score moves if that phrase is removed. Only the first 200 words are read. The sender is not checked, it can be wrong, and it does not tell spam and phishing apart.</p>
        </>) : (
          <div className="empty">
            <div className="postmark" aria-hidden="true">?</div>
            <h2>No email checked yet</h2>
            <p>Paste an email or upload a file, then press “Check email”. The verdict and the reasons will appear here.</p>
          </div>
        )}
      </div>
    </main>
  );
}

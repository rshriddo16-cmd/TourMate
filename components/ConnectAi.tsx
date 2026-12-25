import React, { forwardRef, useState } from 'react';
import { readKey, saveKey } from '../services/ai';

/** Lets a visitor plan with their own Gemini key when the site has no AI server. */
const ConnectAi = forwardRef<HTMLDialogElement, { onChange: (message: string) => void }>(({ onChange }, ref) => {
  const [key, setKey] = useState('');
  const [problem, setProblem] = useState('');
  const has = Boolean(readKey());
  const close = (e: React.SyntheticEvent) => (e.currentTarget.closest('dialog') as HTMLDialogElement).close();
  return (
    <dialog ref={ref} className="sheet" aria-labelledby="connect-title" onClose={() => { setKey(''); setProblem(''); }}>
      <form onSubmit={e => {
        e.preventDefault();
        if (key.trim().length < 20) return setProblem('That looks too short for a key.');
        if (!saveKey(key.trim())) return setProblem('This browser doesn’t allow saving, so the key can’t be kept.');
        close(e);
        onChange('AI connected. Plan any place you like.');
      }}>
        <h2 id="connect-title">Connect AI</h2>
        <p>Tourmate can plan with Google Gemini, using your own key. You can make one in <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>.</p>
        <label className="field-label" htmlFor="ai-key">Gemini API key</label>
        <input id="ai-key" type="password" autoComplete="off" value={key} onChange={e => { setKey(e.target.value); setProblem(''); }} placeholder={has ? 'A key is saved' : ''} />
        <p className="small" role="status">{problem || 'The key stays in this browser and is sent only to Google.'}</p>
        <div className="sheet-actions">
          <button type="submit" className="btn btn-primary">Save key</button>
          {has && <button type="button" className="btn btn-outline" onClick={e => { saveKey(''); close(e); onChange('Key removed.'); }}>Remove key</button>}
          <button type="button" className="text-button" onClick={close}>Close</button>
        </div>
      </form>
    </dialog>
  );
});

export default ConnectAi;

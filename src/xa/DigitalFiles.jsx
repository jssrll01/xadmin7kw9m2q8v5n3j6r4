import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, Edit2, Trash2, Image as ImageIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { xmSupabase } from '../supabase.js';
import { adm } from './db.js';
import { SkRows, EmptyState, ConfirmDialog, useXaToast, Badge } from './Kit.jsx';
import Modal from '../components/Modal.jsx';
import Btn from '../components/Btn.jsx';
import ImageUrlsField from '../components/ImageUrlsField.jsx';

const MAX = 100 * 1048576;
const stripExt = (n) => String(n || '').replace(/\.[^./\\]+$/, '').trim().slice(0, 120) || String(n || '').slice(0, 120);
const firstUrl = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean)[0] || '';
const size = (b) => (!b ? '' : b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
const safe = (n) => n.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
const lbl = { display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--text-dim)', margin: '12px 0 4px' };

function uploadFile(file, onPct) {
  const path = 'incoming/' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + '-' + safe(file.name);
  const xhr = new XMLHttpRequest();
  const promise = new Promise((resolve, reject) => {
    xhr.open('POST', xmSupabase.supabaseUrl + '/storage/v1/object/digital-files/' + path.split('/').map(encodeURIComponent).join('/'));
    xhr.setRequestHeader('apikey', xmSupabase.supabaseKey);
    xhr.setRequestHeader('Authorization', 'Bearer ' + xmSupabase.supabaseKey);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onPct(Math.min(99, Math.round((e.loaded / e.total) * 100))); };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve(path) : reject(new Error('Upload failed (' + xhr.status + ')')));
    xhr.onerror = () => reject(new Error('Network error. Check your connection and retry.'));
    xhr.onabort = () => reject(Object.assign(new Error('Canceled'), { canceled: true }));
    xhr.send(file);
  });
  return { promise, abort: () => xhr.abort() };
}

export default function DigitalFiles() {
  const { push } = useXaToast();
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState(null);
  const [file, setFile] = useState(null);
  const [errs, setErrs] = useState({});
  const [pct, setPct] = useState(0);
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(null);
  const [cats, setCats] = useState([]);
  const abortRef = useRef(null);
  const pick = useRef(null);

  const load = useCallback(() => { adm('admin_digital_list').then(setRows).catch((e) => { push(e.message, 'error'); setRows([]); }); }, [push]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { adm('admin_digital_categories').then((r) => setCats(Array.isArray(r) ? r : [])).catch(() => {}); }, []);
  useEffect(() => {
    if (!busy) return undefined;
    const h = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [busy]);

  const openNew = () => { setForm({ id: null, title: '', price: '', active: true, category: '', images: '', titleAuto: false }); setFile(null); setErrs({}); setPct(0); };
  const openEdit = (r) => { setForm({ id: r.id, title: r.title, price: String(r.price), active: r.active, category: r.category || '', images: r.preview_url || '', titleAuto: false }); setFile(null); setErrs({}); setPct(0); };
  const close = () => { if (!busy) setForm(null); };
  const choose = (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (f.size > MAX) { setErrs((x) => ({ ...x, file: 'File is over 100 MB.' })); return; }
    setFile(f); setErrs((x) => ({ ...x, file: '', title: '' }));
    setForm((fm) => (fm && (!fm.title.trim() || fm.titleAuto) ? { ...fm, title: stripExt(f.name), titleAuto: true } : fm));
  };

  const save = async () => {
    const e = {};
    const title = form.title.trim(); const price = Number(form.price);
    if (!title) e.title = 'Enter a display title';
    if (form.price === '' || !(price >= 0)) e.price = 'Enter a valid price';
    if (!form.id && !file) e.file = 'Choose the file to sell';
    if (firstUrl(form.images) && !/^https:\/\//.test(firstUrl(form.images))) e.images = 'Use an https image link';
    setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true); setPct(0);
    try {
      let path = null;
      if (file) { const u = uploadFile(file, setPct); abortRef.current = u.abort; path = await u.promise; setPct(100); }
      await adm('admin_digital_save', { p_id: form.id, p_title: title, p_price: price, p_path: path, p_name: file ? file.name : null, p_size: file ? file.size : null, p_active: form.active });
      {
        const cat = form.category.trim(); const img = firstUrl(form.images);
        if (form.id || cat || img) {
          try { await adm('admin_digital_meta', { p_id: form.id, p_path: path, p_category: cat, p_url: img }); }
          catch (er2) { push('Saved, but the category or image could not be saved: ' + er2.message, 'error', 6000); }
        }
      }
      push(form.id ? 'Saved' : 'Digital product added', 'success');
      setBusy(false); abortRef.current = null; setForm(null); load();
      return;
    } catch (er) { if (!er.canceled) push(er.message, 'error', 6000); }
    abortRef.current = null; setBusy(false);
  };

  const setPreview = async (r) => {
    const u = window.prompt('Preview image link (https). Leave empty to remove.', r.preview_url || '');
    if (u === null) return;
    try { await adm('admin_digital_preview', { p_id: r.id, p_url: u.trim() }); push('Preview saved', 'success'); load(); }
    catch (er) { push(er.message, 'error', 6000); }
  };

  const doDelete = async () => {
    setBusy(true);
    try {
      const r = await adm('admin_digital_delete', { p_id: del.id });
      const paths = (r && r.paths) || [];
      let fileOk = true;
      if (paths.length) {
        const { error } = await xmSupabase.storage.from('digital-files').remove(paths);
        if (error) fileOk = false; else await adm('admin_digital_trash_clear', { p_paths: paths });
      }
      push(fileOk ? 'Product and file deleted' : 'Product deleted, but the file could not be removed yet. It will retry on the next delete.', fileOk ? 'success' : 'error', 6000);
      setDel(null); load();
    } catch (er) { push(er.message, 'error', 6000); }
    setBusy(false);
  };

  return (
    <div className="pf-df">
      <div className="pf-head">
        <h2 className="pf-title">Upload files</h2>
        <Link to="/xf-sales" className="neu-btn pf-sec">Purchases</Link>
        <Btn variant="primary" onClick={openNew}><Plus size={15} /> New</Btn>
      </div>
      {rows && rows.length > 0 && (
        <div className="pf-kpis">
          <div className="pf-kpi"><span>Files</span><b>{rows.length}</b></div>
          <div className="pf-kpi"><span>Total sold</span><b>{rows.reduce((a, r) => a + (Number(r.sales) || 0), 0)}</b></div>
          <div className="pf-kpi"><span>Hidden</span><b>{rows.filter((r) => !r.active).length}</b></div>
        </div>
      )}
      <div className="neu-card pf-list">
        {rows === null && <SkRows rows={4} cols={3} />}
        {rows && rows.length === 0 && <EmptyState title="No digital products yet" hint='Tap "New" to add one.' />}
        {rows && rows.map((r, i) => (
          <div key={r.id} className="pf-row" style={{ animationDelay: Math.min(i, 8) * 40 + 'ms' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="pf-rt">{r.title}</div>
              <div className="pf-rm">₱{Number(r.price).toLocaleString()} · {r.file_name || 'file'} {size(r.file_size)} · {r.sales} sold</div>
            </div>
            {!r.active && <Badge>hidden</Badge>}
            <button type="button" className="ui-ic" aria-label="Preview image" data-tip="Preview image" onClick={() => setPreview(r)}><ImageIcon size={14} /></button>
            <button type="button" className="ui-ic" aria-label="Edit" data-tip="Edit" onClick={() => openEdit(r)}><Edit2 size={14} /></button>
            <button type="button" className="ui-ic danger" aria-label="Delete" data-tip="Delete" onClick={() => setDel(r)}><Trash2 size={14} /></button>
          </div>
        ))}
      </div>

      <Modal open={!!form} onClose={close} closeOnEsc={!busy} title={form && form.id ? 'Edit digital product' : 'New digital product'}>
        {form && (
          <div>
            <label style={{ ...lbl, marginTop: 0 }}>Display title</label>
            <input className={'xa-input' + (errs.title ? ' bad' : '')} value={form.title} maxLength={120} autoFocus onChange={(e) => { setForm({ ...form, title: e.target.value, titleAuto: false }); setErrs({ ...errs, title: '' }); }} />
            {errs.title && <div className="ui-err" role="alert">{errs.title}</div>}
            <label style={lbl}>Price (₱)</label>
            <input className={'xa-input' + (errs.price ? ' bad' : '')} type="number" min="0" step="any" inputMode="decimal" value={form.price} onChange={(e) => { setForm({ ...form, price: e.target.value }); setErrs({ ...errs, price: '' }); }} />
            {errs.price && <div className="ui-err" role="alert">{errs.price}</div>}
            <label style={lbl}>Category</label>
            <input className="xa-input" list="df-cats" value={form.category} maxLength={60} placeholder="Same as the product catalog" onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <datalist id="df-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
            <label style={lbl}>File{form.id ? ' (leave empty to keep the current one)' : ''}</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="neu-btn" disabled={busy} onClick={() => pick.current && pick.current.click()}>{file ? 'Change file' : 'Choose file'}</button>
              {file && <span style={{ fontSize: 12.5, fontWeight: 600 }}>{file.name} · {size(file.size)}</span>}
              <input ref={pick} type="file" style={{ display: 'none' }} onChange={choose} />
            </div>
            {errs.file && <div className="ui-err" role="alert">{errs.file}</div>}
            <label style={lbl}>Image URL</label>
            <ImageUrlsField value={form.images} onChange={(v) => setForm({ ...form, images: v })} placeholder="or paste an https image URL" />
            {errs.images && <div className="ui-err" role="alert">{errs.images}</div>}
            {form.id && <label style={{ fontSize: 13, fontWeight: 600, display: 'flex', gap: 6, alignItems: 'center', marginTop: 12 }}><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Visible in the shop</label>}
            {busy && (
              <div style={{ marginTop: 14 }}>
                <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} style={{ height: 8, borderRadius: 8, background: 'var(--surface-2)', border: '1px solid var(--border)', overflow: 'hidden' }}>
                  <div style={{ width: pct + '%', height: '100%', background: 'var(--primary)', transition: 'width .15s' }} />
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 4 }}>{pct < 100 ? 'Uploading ' + pct + '%' : 'Saving…'}</div>
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <Btn variant="primary" loading={busy} onClick={save} style={{ flex: 1 }}>{form.id ? 'Save changes' : 'Upload and add'}</Btn>
              {busy && abortRef.current && pct < 100
                ? <Btn onClick={() => abortRef.current && abortRef.current()} style={{ flex: 1 }}>Cancel upload</Btn>
                : <Btn onClick={close} disabled={busy} style={{ flex: 1 }}>Cancel</Btn>}
            </div>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!del} title={'Delete "' + (del ? del.title : '') + '"?'} message={del && del.sales > 0 ? 'This item has ' + del.sales + ' sale(s). Deleting it also removes those purchase records, so buyers lose their download, and nothing is refunded. The file is deleted from storage.' : 'The item and its file are deleted from storage. This cannot be undone.'} confirmText="Delete" typeToConfirm={del && del.sales > 0 ? 'DELETE' : undefined} danger busy={busy} onConfirm={doDelete} onCancel={() => setDel(null)} />
    </div>
  );
}

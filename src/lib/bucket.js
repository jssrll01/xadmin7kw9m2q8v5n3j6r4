import { xmSupabase } from '../supabase.js';

const BUCKET = 'xmarket-images';
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// Builds one upload to the bucket. Call open(), then xhr.send(file).
export function bucketXhr(file) {
  const d = new Date();
  const ym = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0');
  const name = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const path = 'admin/' + ym + '/' + name + '.' + (EXT[file.type] || 'bin');
  const base = xmSupabase.supabaseUrl;
  const xhr = new XMLHttpRequest();
  return {
    xhr,
    path,
    url: base + '/storage/v1/object/public/' + BUCKET + '/' + path,
    open() {
      xhr.open('POST', base + '/storage/v1/object/' + BUCKET + '/' + path);
      xhr.setRequestHeader('apikey', xmSupabase.supabaseKey);
      xhr.setRequestHeader('Authorization', 'Bearer ' + xmSupabase.supabaseKey);
      xhr.setRequestHeader('x-upsert', 'false');
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    },
  };
}

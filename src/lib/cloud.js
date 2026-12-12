import { bucketXhr } from './bucket.js';

function run(file, { onProgress, pct, timeout } = {}) {
  const bu = bucketXhr(file);
  const xhr = bu.xhr;
  const promise = new Promise((resolve, reject) => {
    bu.open();
    if (timeout) xhr.timeout = timeout;
    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable || !onProgress) return;
      if (pct) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
      else onProgress(e.loaded, e.total);
    };
    xhr.onload = () => {
      let d = {};
      try { d = JSON.parse(xhr.responseText); } catch (err) { /* non-JSON reply */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(bu.url);
      else reject(new Error(d.message || (typeof d.error === 'string' ? d.error : '') || 'Upload failed (' + xhr.status + ')'));
    };
    xhr.onerror = () => reject(new Error('Network error. Check your connection and retry.'));
    xhr.ontimeout = () => reject(new Error('Upload timed out. Retry.'));
    xhr.onabort = () => reject(Object.assign(new Error('Canceled'), { canceled: true }));
    xhr.send(file);
  });
  return { promise, abort: () => xhr.abort() };
}

// The preset argument is kept so old callers still work. It is ignored.
export async function uploadToCloudinary(file) {
  return run(file).promise;
}

export async function uploadImage(file) {
  return run(file).promise;
}

export function uploadImageWithProgress(file, onProgress) {
  return run(file, { onProgress, pct: true }).promise;
}

export function uploadManaged(file, { onProgress } = {}) {
  return run(file, { onProgress, timeout: 120000 });
}

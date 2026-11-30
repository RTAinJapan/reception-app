import React, { useState } from 'react';

/** 新しい Service Worker が有効にならない場合に、強制的にリロードするまでの時間(ms) */
const RELOAD_FALLBACK_MS = 3000;

export const SWUpdateDialog: React.FC<{ registration: ServiceWorkerRegistration }> = ({ registration }) => {
  const [updating, setUpdating] = useState(false);
  const style: React.CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    backgroundImage: 'linear-gradient(rgb(255, 255, 255), rgb(255, 250, 222))',
    color: 'black',
    padding: 5,
  };
  const buttonStyle: React.CSSProperties = {
    backgroundColor: '#ff6aac',
    color: '#fff',
    boxShadow: '0 6px 16px rgb(255 106 172 / 50%)',
    fontWeight: 600,
    borderRadius: 3,
    height: 30,
    border: 'none',
    cursor: updating ? 'default' : 'pointer',
  };

  const handleUpdate = () => {
    setUpdating(true);
    const waiting = registration.waiting;
    if (!waiting) {
      // 既に新しい Service Worker が有効になっている
      window.location.reload();
      return;
    }
    // 新しい Service Worker が制御を引き継いでからリロードする(直後にリロードすると古いまま表示されることがある)
    let reloaded = false;
    const reload = () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true });
    setTimeout(reload, RELOAD_FALLBACK_MS);
    waiting.postMessage({ type: 'SKIP_WAITING' });
  };

  return (
    <div style={style} role="alert">
      <span style={{ marginRight: 15 }}>アプリに更新があります</span>
      <button style={buttonStyle} onClick={handleUpdate} disabled={updating}>
        {updating ? '更新中…' : 'アップデート'}
      </button>
    </div>
  );
};

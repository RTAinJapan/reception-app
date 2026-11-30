import React from 'react';
import { createRoot, Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import './index.css';
import App from './components/pages/App';
import configureStore from './store';
import * as actions from './actions';
import * as serviceWorker from './serviceWorker';
import { SWUpdateDialog } from './components/organisms/SWUpdateDialog';

const store = configureStore();

// 通信が回復したら、保留中（未送信）の受付を自動的に再送する
window.addEventListener('online', () => {
  store.dispatch(actions.flushPendingAccepts());
});

const container = document.getElementById('root');
if (container) {
  createRoot(container).render(
    <Provider store={store}>
      <App />
    </Provider>,
  );
}

if (import.meta.hot) {
  import.meta.hot.accept();
}

/** 更新通知の表示先。ログイン画面のモーダル等より手前に表示する */
let swUpdateRoot: Root | null = null;
const showSWUpdate = (registration: ServiceWorkerRegistration) => {
  if (!swUpdateRoot) {
    const swContainer = document.createElement('div');
    swContainer.id = 'sw-update';
    // MUI の Modal(1300) / Snackbar(1400) / Tooltip(1500) より手前
    Object.assign(swContainer.style, { position: 'fixed', top: '0', left: '0', right: '0', zIndex: '2000' });
    document.body.appendChild(swContainer);
    swUpdateRoot = createRoot(swContainer);
  }
  swUpdateRoot.render(<SWUpdateDialog registration={registration} />);
};

serviceWorker.register({
  onSuccess: (registration) => {
    console.log(`'ServiceWorker registration successful with scope: ${registration.scope}`);
  },
  onUpdate: (registration) => {
    if (registration.waiting) {
      showSWUpdate(registration);
    }
  },
});

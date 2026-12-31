/**
 * فرایند ارزشیابی — نگهبان آفلاین Farayand (نسخهٔ وب)
 * ------------------------------------------------------------------
 * تضمین می‌کند برنامه در عمل هیچ ارتباط شبکه‌ای برقرار نکند، حتی
 * اگر کدِ دیگری تلاش کند. سه لایهٔ دفاع (همان Farayand):
 *   ۱) Service Worker غیرفعال
 *   ۲) fetch/XHR/WebSocket/EventSource/beacon برای آدرس‌های غیرمحلی مسدود
 *   ۳) cacheهای شبکه‌ای پاک
 *
 * این ماژول فقط در نسخهٔ وب (web) استفاده می‌شود.
 */

declare global {
  interface Window {
    __FARAYAND_OFFLINE_GUARD__?: boolean;
  }
}

/** نصب نگهبان آفلاین روی window (وب) */
export function installOfflineGuard(): void {
  if (typeof window === 'undefined') return;
  if (window.__FARAYAND_OFFLINE_GUARD__) return;
  window.__FARAYAND_OFFLINE_GUARD__ = true;

  const isLocalUrl = (url: string): boolean => {
    try {
      const raw = String(url);
      if (/^(data|blob):/i.test(raw)) return true;
      const resolved = new URL(raw, window.location.href);
      if (resolved.origin === window.location.origin) return true;
      if (resolved.protocol === 'capacitor:' || resolved.protocol === 'file:') return true;
      return false;
    } catch {
      return true;
    }
  };

  const record = (kind: string, url: string) => {
    // eslint-disable-next-line no-console
    console.warn('[FarayandOffline] blocked', kind, String(url).slice(0, 200));
  };

  // ۱) Service Worker غیرفعال
  try {
    if (navigator.serviceWorker) {
      try {
        navigator.serviceWorker.register = () =>
          Promise.reject(new Error('Farayand is offline-only: service workers are disabled.'));
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => {
            try {
              r.unregister();
            } catch {
              /* noop */
            }
          });
        }).catch(() => {});
      } catch {
        /* noop */
      }
    }
  } catch {
    /* noop */
  }

  // ۲) Cache Storage cleanup
  try {
    if (window.caches && typeof window.caches.keys === 'function') {
      window.caches.keys().then((names) => {
        names.forEach((name) => {
          try {
            window.caches.delete(name);
          } catch {
            /* noop */
          }
        });
      }).catch(() => {});
    }
  } catch {
    /* noop */
  }

  // ۳) fetch
  try {
    const nativeFetch = window.fetch ? window.fetch.bind(window) : null;
    if (nativeFetch) {
      window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
        const url =
          input && typeof input === 'object' && 'url' in input ? (input as Request).url : input;
        if (!isLocalUrl(String(url))) {
          record('fetch', String(url));
          return Promise.reject(new TypeError('Farayand is offline-only: external fetch blocked.'));
        }
        return nativeFetch(input as RequestInfo, init);
      }) as typeof window.fetch;
    }
  } catch {
    /* noop */
  }

  // ۴) XHR
  try {
    const origOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, method: string, url: string) {
      if (!isLocalUrl(String(url))) {
        record('xhr', String(url));
        throw new TypeError('Farayand is offline-only: external xhr blocked.');
      }
      return origOpen.apply(this, arguments as any);
    } as typeof XMLHttpRequest.prototype.open;
  } catch {
    /* noop */
  }

  // ۵) WebSocket / EventSource
  try {
    const NativeWS = (window as any).WebSocket;
    if (NativeWS) {
      (window as any).WebSocket = function (this: any, url: string, protocols?: any) {
        if (!isLocalUrl(String(url))) {
          record('ws', String(url));
          throw new TypeError('Farayand is offline-only: external websocket blocked.');
        }
        return new NativeWS(url, protocols);
      };
      (window as any).WebSocket.prototype = NativeWS.prototype;
    }
  } catch {
    /* noop */
  }

  try {
    const NativeES = (window as any).EventSource;
    if (NativeES) {
      (window as any).EventSource = function (this: any, url: string) {
        if (!isLocalUrl(String(url))) {
          record('eventsource', String(url));
          throw new TypeError('Farayand is offline-only: external eventsource blocked.');
        }
        return new NativeES(url);
      };
      (window as any).EventSource.prototype = NativeES.prototype;
    }
  } catch {
    /* noop */
  }

  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon = ((url: string) => {
        if (!isLocalUrl(String(url))) {
          record('beacon', String(url));
          return false;
        }
        return true;
      }) as typeof navigator.sendBeacon;
    }
  } catch {
    /* noop */
  }
}

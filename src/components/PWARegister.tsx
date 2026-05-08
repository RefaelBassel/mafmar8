'use client';

import { useEffect, useState } from 'react';

/**
 * Registers the service worker and shows a custom install banner that fits
 * the app's visual style. We replace Chrome's mini-infobar with our own UI.
 *
 * Behavior:
 *   - On mount: register `/sw.js` (idempotent — re-registering is cheap).
 *   - Listen for `beforeinstallprompt`. When fired, store the event and
 *     show our banner. The prompt can be triggered later by user click.
 *   - Listen for `appinstalled`. Hide the banner and remember in localStorage
 *     so we don't pester the user again.
 *   - The banner has a "Dismiss" button that hides it for 14 days.
 */

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const DISMISS_KEY = 'pwa_install_dismissed_until';
const INSTALLED_KEY = 'pwa_installed';

export default function PWARegister() {
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Register the service worker (the trigger that lets Chrome offer install).
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch((err) => {
          console.warn('SW registration failed:', err);
        });
      });
    }

    // 2. Already installed? Don't bother showing a banner.
    if (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      // iOS Safari
      (window.navigator as any).standalone === true ||
      localStorage.getItem(INSTALLED_KEY) === '1'
    ) {
      return;
    }

    // 3. Recently dismissed? Stay quiet.
    const until = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (until && Date.now() < until) return;

    // 4. Capture the install prompt and surface our banner.
    function onPrompt(e: Event) {
      e.preventDefault(); // prevent the default mini-infobar
      setDeferred(e as BIPEvent);
      setShow(true);
    }
    window.addEventListener('beforeinstallprompt', onPrompt);

    function onInstalled() {
      localStorage.setItem(INSTALLED_KEY, '1');
      setShow(false);
      setDeferred(null);
    }
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === 'accepted') {
      localStorage.setItem(INSTALLED_KEY, '1');
    }
    setDeferred(null);
    setShow(false);
  }

  function dismiss() {
    const fourteenDays = 14 * 24 * 60 * 60 * 1000;
    localStorage.setItem(DISMISS_KEY, String(Date.now() + fourteenDays));
    setShow(false);
  }

  if (!show || !deferred) return null;

  return (
    <div
      role="dialog"
      aria-label="התקנת האפליקציה"
      className="fixed bottom-3 left-3 right-3 z-50 mx-auto max-w-md card p-4 flex items-center gap-3 animate-fadeIn shadow-2xl"
      style={{ backdropFilter: 'blur(6px)' }}
    >
      <img src="/icon-192.png" alt="" width={48} height={48} className="rounded-xl" />
      <div className="flex-1">
        <div className="font-bold text-gold-dark">התקיני את האפליקציה</div>
        <div className="text-xs text-parchment/80 leading-snug">
          גישה מהירה ממסך הבית, ללא שורת כתובת.
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <button onClick={install} className="btn-gold !px-3 !py-1 text-sm">
          התקנה
        </button>
        <button onClick={dismiss} className="text-xs text-parchment/60 hover:underline">
          לא עכשיו
        </button>
      </div>
    </div>
  );
}

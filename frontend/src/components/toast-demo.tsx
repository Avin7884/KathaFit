'use client';

import { useToast } from './toast-provider';

export function ToastDemo() {
  const { showToast } = useToast();

  return <button className="button" onClick={() => showToast('Welcome to KathaFit.')} type="button">Show toast</button>;
}

'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { LoadingScreen } from './ui/LoadingScreen';

const ClientApp = dynamic(() => import('../App'), {
  ssr: false,
  loading: () => <LoadingScreen />,
});

export function ClientAppEntry() {
  return <ClientApp />;
}

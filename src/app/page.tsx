'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { LoadingScreen } from '../components/ui/LoadingScreen';

const ClientApp = dynamic(() => import('../App'), {
  ssr: false,
  loading: () => <LoadingScreen />,
});

export default function HomePage() {
  return <ClientApp />;
}

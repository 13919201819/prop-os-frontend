'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { NotFoundPage } from '../components/pages/NotFoundPage';

export default function NextNotFound() {
  const router = useRouter();
  return <NotFoundPage onNavigateHome={() => router.push('/')} />;
}

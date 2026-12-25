import React from 'react';
import Component from './ai-loader';

export interface LoadingScreenProps {
  message?: string;
  fullScreen?: boolean;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message,
  fullScreen = true
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center bg-slate-950 text-slate-100 transition-colors duration-300 ${
        fullScreen ? 'fixed inset-0 z-50 p-6' : 'w-full py-16 px-6'
      }`}
    >
      <div className="flex flex-col items-center max-w-sm w-full text-center">
        <Component />
      </div>
    </div>
  );
};

export default LoadingScreen;

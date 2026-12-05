import { lazy, Suspense } from 'react';

const AuthBackgroundScene = lazy(() =>
  import('./AuthBackground').then(({ AuthBackground }) => ({ default: AuthBackground })),
);

export const AuthBackgroundLoader = () => (
  <Suspense fallback={(
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 bg-[#FFFEF7]"
      style={{ backgroundImage: 'repeating-linear-gradient(transparent, transparent 31px, #E8DCC4 31px, #E8DCC4 32px)' }}
    />
  )}>
    <AuthBackgroundScene />
  </Suspense>
);

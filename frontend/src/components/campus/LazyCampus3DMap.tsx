import React, { Suspense } from 'react';

const Campus3DMap = React.lazy(() => import('./Campus3DMap'));

export function LazyCampus3DMap({
  selectedCode,
  onSelectBuilding,
  heightClassName = 'h-[300px] sm:h-[360px]',
}: {
  selectedCode: string;
  onSelectBuilding?: (code: string) => void;
  heightClassName?: string;
}) {
  return (
    <Suspense
      fallback={
        <div
          className={`w-full ${heightClassName} rounded-xl border border-slate-800 bg-[var(--ff-obsidian)] flex items-center justify-center text-xs font-mono-code text-slate-300`}
        >
          Initializing 3D Jababeka Campus...
        </div>
      }
    >
      <Campus3DMap
        selectedCode={selectedCode}
        onSelectBuilding={onSelectBuilding}
        heightClassName={heightClassName}
      />
    </Suspense>
  );
}

import { lazy, Suspense } from 'react';
import type { AssistantScope } from '@souqly/shared';

// The assistant is a floating, fixed-position widget, so loading it after first paint causes no
// layout shift. Splitting it out keeps its UI code out of the main bundle every visitor downloads.
const AssistantWidget = lazy(() =>
  import('./AssistantWidget').then((m) => ({ default: m.AssistantWidget })),
);

export function LazyAssistantWidget({ scope }: { scope: AssistantScope }) {
  return (
    <Suspense fallback={null}>
      <AssistantWidget scope={scope} />
    </Suspense>
  );
}

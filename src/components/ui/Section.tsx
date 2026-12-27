import { useId } from 'react';
import type { ReactNode } from 'react';

export default function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();

  return (
    <section aria-labelledby={id} className="space-y-4 border-t border-hairline py-5 first:border-t-0">
      <h2 id={id} className="text-base font-semibold leading-5">{title}</h2>
      {children}
    </section>
  );
}

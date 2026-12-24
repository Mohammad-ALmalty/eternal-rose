import React, { useEffect, useRef, useState } from 'react';

interface Props {
  id: string;
  steps: number;
  className?: string;
  // عند التقدم للأمام فقط، لا عند الرجوع للأعلى ولا عند فتح الصفحة
  onForward?: (step: number) => void;
  onProgress?: (progress: number) => void;
  children: (step: number) => React.ReactNode;
}

// فصل يثبت على الشاشة بينما تنزل الصفحة، ويحوّل النزول إلى خطوات: 0، 1، 2...
const Chapter: React.FC<Props> = ({ id, steps, className = 'row', onForward, onProgress, children }) => {
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const calls = useRef({ onForward, onProgress });
  calls.current = { onForward, onProgress };

  useEffect(() => {
    let current = -1;
    const read = () => {
      const r = ref.current!.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      const next = Math.min(steps - 1, Math.floor(progress * steps));
      calls.current.onProgress?.(progress);
      if (next === current) return;
      if (current >= 0 && next > current && r.bottom > 0) calls.current.onForward?.(next);
      current = next;
      setStep(next);
    };
    read();
    addEventListener('scroll', read, { passive: true });
    addEventListener('resize', read);
    return () => {
      removeEventListener('scroll', read);
      removeEventListener('resize', read);
    };
  }, [steps]);

  return (
    <section id={id} ref={ref} style={{ height: `calc(100svh + ${steps * 55}svh)` }}>
      <div className={`pin ${className}`}>{children(step)}</div>
    </section>
  );
};

export default Chapter;

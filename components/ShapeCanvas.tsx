import React, { useEffect, useRef } from 'react';

// لوحة ثلاثية الأبعاد ثابتة خلف الصفحة. أي عنصر يحمل data-shape يصبح مكاناً تتجمع فيه القطع
const ShapeCanvas: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let gone = false;
    let scene: { dispose: () => void } | null = null;
    import('../scene/ShapeScene')
      .then(({ ShapeScene }) => {
        if (!gone && ref.current) scene = new ShapeScene(ref.current);
      })
      .catch((e) => console.error('3D scene unavailable', e));
    return () => {
      gone = true;
      scene?.dispose();
    };
  }, []);

  return <canvas ref={ref} className="shapes" aria-hidden="true" />;
};

export default ShapeCanvas;

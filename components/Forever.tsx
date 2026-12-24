import React, { useRef } from 'react';
import Chapter from './Chapter';
import { fx } from '../scene/fx';

const PEARLS = 18;

// اللآلئ تصل إلى الخاتم واحدة بعد الأخرى مع النزول، وعندما يكتمل يحدث التوسع الأخير
const Forever: React.FC = () => {
  const count = useRef(0);
  const gather = (progress: number) => {
    const next = Math.min(PEARLS, Math.floor(progress * 1.6 * PEARLS));
    if (next === count.current) return;
    if (next > count.current) fx.pulse();
    count.current = next;
    fx.pearls(next);
  };

  return (
    <Chapter id="forever" steps={3} className="center forever" onProgress={gather} onForward={(step) => step === 2 && fx.bang()}>
      {() => (
        <>
          <div className="stage" data-shape="heartLock" />
          <h2 lang="en" dir="ltr">Always &amp; Forever</h2>
          <p className="lead">
            كل عام وأنتِ خطيبتي، حبيبتي، رفيقتي، وملهمتي. أتمنى لكِ عاماً مليئاً بالسعادة كما تملئين حياتي بها.
          </p>
          <p className="sign">مع كل حبي، محمد</p>
        </>
      )}
    </Chapter>
  );
};

export default Forever;

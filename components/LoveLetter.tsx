import React from 'react';
import Chapter from './Chapter';
import { LETTER } from '../constants';
import { fx } from '../scene/fx';

// الظرف أولاً، ثم يصير قلباً وتظهر الرسالة سطراً بعد سطر
const LoveLetter: React.FC = () => (
  <Chapter id="letter" steps={LETTER.length + 1} className="row flip" onForward={(step) => step === 1 && fx.burst(1.2)}>
    {(step) => (
      <>
        <div className="stage" data-shape={step ? 'heart' : 'envelope'} />
        <div className="copy">
          <h2>رسالة من أعماق القلب</h2>
          <article className={`paper letter ${step ? 'open' : ''}`}>
            {LETTER.map((line, i) => <p key={i} className={i < step ? 'on' : ''}>{line}</p>)}
          </article>
        </div>
      </>
    )}
  </Chapter>
);

export default LoveLetter;

import React from 'react';
import Chapter from './Chapter';
import { fx } from '../scene/fx';

const Hero: React.FC = () => (
  <Chapter id="home" steps={2} onForward={() => fx.pulse()}>
    {(step) => (
      <>
        <div className="stage" data-shape="rose" />
        {step === 0 ? (
          <div key="hello" className="copy enter">
            <p className="dearest" lang="en" dir="ltr">My Dearest...</p>
            <h1>عيد ميلاد سعيد يا أميرتي</h1>
            <p className="lead">
              في هذا اليوم المميز، ولدت أجمل وردة في الكون. أنتِ لستِ مجرد خطيبة، أنتِ كل العالم بالنسبة لي.
            </p>
          </div>
        ) : (
          <div key="secret" className="copy enter">
            <h2>سرّ صغير...</h2>
            <p className="secret">أنتِ لستِ فقط خطيبتي، أنتِ موطني وأماني وسبب ابتسامتي في كل صباح.</p>
          </div>
        )}
      </>
    )}
  </Chapter>
);

export default Hero;

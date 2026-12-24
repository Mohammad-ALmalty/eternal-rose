import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import Chapter from './Chapter';
import { WHISPERS } from '../constants';
import { fx, type Cosmos } from '../scene/fx';

// ما تكتبه القطع ثلاثية الأبعاد مع النزول. ثلاث ضغطات متتالية عليها (data-bang) تطلق التوسع الكوني
const SHAPES = ['word:أهلاً بك', 'word:يا خطيبتي', 'heart'];

const Intro: React.FC = () => {
  const [phase, setPhase] = useState<Cosmos>('off');
  const [found, setFound] = useState(0);

  useEffect(() => {
    fx.onCosmos = (next) => {
      setPhase(next);
      if (next === 'found') setFound((n) => n + 1);
    };
    return () => { fx.onCosmos = () => {}; };
  }, []);

  return (
    <Chapter id="intro" steps={SHAPES.length} className="center intro">
      {(step) => (
        <>
          <p className="welcome">أهلاً بكِ يا خطيبتي</p>
          <div className="stage" data-shape={SHAPES[step]} data-bang />
          {phase === 'off' ? (
            <p className="down">
              انزلي للأسفل، فالحكاية لكِ
              <ChevronDown size={30} aria-hidden="true" />
            </p>
          ) : (
            <p className="seek" style={{ visibility: phase === 'search' ? 'visible' : 'hidden' }}>حبة ذهبية واحدة تخبئ لكِ كلاماً.. ابحثي عنها والمسيها</p>
          )}
          <div className="whisper-live" role="status">
            {phase === 'found' && <div className="whisper enter"><p>{WHISPERS[(found - 1) % WHISPERS.length]}</p></div>}
          </div>
        </>
      )}
    </Chapter>
  );
};

export default Intro;

import React from 'react';
import { ChevronDown } from 'lucide-react';
import Chapter from './Chapter';
import { fx } from '../scene/fx';

// ما تكتبه القطع ثلاثية الأبعاد مع النزول، وعند القلب يحدث التوسع الكوني
const SHAPES = ['word:أهلاً بك', 'word:يا خطيبتي', 'heart'];

const Intro: React.FC = () => (
  <Chapter id="intro" steps={SHAPES.length} className="center intro" onForward={(step) => step === 2 && fx.bang()}>
    {(step) => (
      <>
        <p className="welcome">أهلاً بكِ يا خطيبتي</p>
        <div className="stage" data-shape={SHAPES[step]} />
        <p className="down">
          انزلي للأسفل، فالحكاية لكِ
          <ChevronDown size={30} aria-hidden="true" />
        </p>
      </>
    )}
  </Chapter>
);

export default Intro;

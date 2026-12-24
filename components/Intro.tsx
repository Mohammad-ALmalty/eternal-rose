import React from 'react';
import { ChevronDown } from 'lucide-react';
import Chapter from './Chapter';

// ما تكتبه القطع ثلاثية الأبعاد مع النزول. ثلاث ضغطات متتالية عليها (data-bang) تطلق التوسع الكوني
const SHAPES = ['word:أهلاً بك', 'word:يا خطيبتي', 'heart'];

const Intro: React.FC = () => (
  <Chapter id="intro" steps={SHAPES.length} className="center intro">
    {(step) => (
      <>
        <p className="welcome">أهلاً بكِ يا خطيبتي</p>
        <div className="stage" data-shape={SHAPES[step]} data-bang />
        <p className="down">
          انزلي للأسفل، فالحكاية لكِ
          <ChevronDown size={30} aria-hidden="true" />
        </p>
      </>
    )}
  </Chapter>
);

export default Intro;

import React from 'react';
import ShapeCanvas from './components/ShapeCanvas.tsx';
import Intro from './components/Intro.tsx';
import Hero from './components/Hero.tsx';
import LoveLetter from './components/LoveLetter.tsx';
import BirthdaySurprise from './components/BirthdaySurprise.tsx';
import ReasonsSection from './components/ReasonsSection.tsx';
import Forever from './components/Forever.tsx';

// حكاية واحدة تتفتح بالنزول فقط، بلا أزرار ولا تسجيل دخول
const App: React.FC = () => (
  <>
    <ShapeCanvas />
    <main>
      <Intro />
      <Hero />
      <LoveLetter />
      <BirthdaySurprise />
      <ReasonsSection />
      <Forever />
    </main>
  </>
);

export default App;

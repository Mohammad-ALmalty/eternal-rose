import React from 'react';
import Chapter from './Chapter';
import { REASONS } from '../constants';

const ReasonsSection: React.FC = () => (
  <Chapter id="reasons" steps={REASONS.length}>
    {(step) => (
      <>
        <div className="stage" data-shape={REASONS[step].shape} />
        <div className="copy">
          <h2>لماذا أنتِ الأغلى؟</h2>
          <p className="lead">
            هناك آلاف الأسباب التي تجعلني أحبكِ، ولكن هذه بعض الأسباب التي تجعل قلبي ينبض باسمكِ كل يوم.
          </p>
          <ul className="reasons">
            {REASONS.map((reason, i) => <li key={reason.id} className={i === step ? 'on' : ''}>{reason.text}</li>)}
          </ul>
        </div>
      </>
    )}
  </Chapter>
);

export default ReasonsSection;

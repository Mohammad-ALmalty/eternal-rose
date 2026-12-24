import React, { useState, useEffect } from 'react';
import Chapter from './Chapter';
import { fx } from '../scene/fx';

const VOUCHERS = [
  "تذكرة لـ 'عشاء رومانسي' من اختيارك",
  "يوم كامل من 'الدلال' والراحة التامة",
  "مشاهدة فيلمكِ المفضل مع الكثير من الفشار",
  "رحلة مفاجئة لمكان تحبينه كثيراً",
  "باقة ورد كبيرة تصلكِ في أي وقت",
  "عناق دافئ لمدة 10 دقائق كاملة"
];

// تم تعديل الوقت من 00:00 إلى 23:00 في اليوم السابق لإضافة ساعة واحدة كما طلبت
const START_DATE = new Date('2021-02-19T23:00:00');

const sinceStart = () => {
  const s = Math.floor((Date.now() - START_DATE.getTime()) / 1000);
  return { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
};

const BirthdaySurprise: React.FC = () => {
  const [time, setTime] = useState(sinceStart);

  useEffect(() => {
    const timer = setInterval(() => setTime(sinceStart()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <section id="since" className="center since">
        <div className="stage" data-shape="infinity" />
        <h2>حكايتنا مستمرة منذ...</h2>
        <dl>
          {[
            { label: 'يوم', value: time.days },
            { label: 'ساعة', value: time.hours },
            { label: 'دقيقة', value: time.minutes },
            { label: 'ثانية', value: time.seconds },
          ].map((unit) => (
            <div key={unit.label}>
              <dd>{unit.value}</dd>
              <dt>{unit.label}</dt>
            </div>
          ))}
        </dl>
        <p className="lead">منذ أن التقينا أول مرة</p>
      </section>

      <Chapter id="cake" steps={2} onForward={() => fx.bang()}>
        {(step) => (
          <>
            <div className="stage" data-shape={step ? 'cakeOut' : 'cake'} />
            <div key={step} className="copy enter">
              <h2>{step ? 'عيد ميلاد سعيد!' : 'كعكة الأمنيات'}</h2>
              <p className="lead">
                {step ? 'تحققت الأمنية بإذن الله' : 'تمني أمنية وأنتِ تنزلين، والشموع ستنطفئ وحدها'}
              </p>
            </div>
          </>
        )}
      </Chapter>

      <Chapter id="gift" steps={VOUCHERS.length + 1} className="row flip" onForward={(step) => step === 1 && fx.bang()}>
        {(step) => (
          <>
            <div className="stage" data-shape={step ? 'giftOpen' : 'gift'} />
            {step === 0 ? (
              <div key="closed" className="copy">
                <h2>صندوق المفاجآت</h2>
                <p className="lead">يخبئ لكِ هدايا معنوية خاصة مني، وسيُفتح لكِ وحدكِ</p>
              </div>
            ) : (
              <div key={step} className="copy enter">
                <div className="paper voucher">
                  <h3>قسيمة الحب</h3>
                  <p>{VOUCHERS[step - 1]}</p>
                  <small>لا تنسي المطالبة بحقكِ في هذه القسيمة!</small>
                </div>
              </div>
            )}
          </>
        )}
      </Chapter>
    </>
  );
};

export default BirthdaySurprise;

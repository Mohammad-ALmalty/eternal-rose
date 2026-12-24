// جسر خفيف بين واجهة React والمشهد ثلاثي الأبعاد (يعمل حتى لو لم يتوفر WebGL)
export type Cosmos = 'off' | 'search' | 'found';

export const fx = {
  pearls: (_count: number) => {}, // لآلئ الخاتم حول القلب في الختام
  pulse: () => {},
  // المشهد يخبر الواجهة: بدأ البحث عن الحبة الذهبية، وُجدت، أو انتهى التوسع
  onCosmos: (_phase: Cosmos) => {},
};

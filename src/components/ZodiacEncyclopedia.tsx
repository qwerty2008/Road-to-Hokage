import { Target } from 'lucide-react';
import { ZODIAC_SIGNS, type ModelSignId } from '../data/zodiacSigns';
import { HandSignImage } from './HandSignImage';

interface ZodiacEncyclopediaProps {
  onPracticeSign: (signId: ModelSignId) => void;
}

export function ZodiacEncyclopedia({ onPracticeSign }: ZodiacEncyclopediaProps) {
  return (
    <section className="space-y-6" aria-label="Bảng tra cứu 12 ấn thủ con giáp">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8C68A]/15 pb-5">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#D9A441]">
            Thập Nhị Địa Chi · Bộ 12 Ấn Chuẩn Naruto
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#FFF7EA]">
            12 Ấn Thủ Theo 12 Con Giáp
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#C7B7A2]">
            Hình ảnh thực tế tư thế bàn tay tương ứng trực tiếp với 12 nhãn trong mô hình AI. Chọn bất kỳ ấn nào để luyện giữ chính xác trên 30% trong 2 giây.
          </p>
        </div>
        <p className="text-xs text-[#A89882] tabular-nums">
          Thứ tự đầy đủ: Tý · Sửu · Dần · Mão · Thìn · Tỵ · Ngọ · Mùi · Thân · Dậu · Tuất · Hợi
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {ZODIAC_SIGNS.map((sign) => (
          <article
            key={sign.id}
            className="flex flex-col overflow-hidden rounded-xl border border-[#E8C68A]/15 bg-[#171411] transition-colors hover:border-[#E8C68A]/35"
          >
            <HandSignImage signId={sign.id} className="aspect-[4/3] w-full" />

            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#F7EFE2]">
                  {String(sign.order).padStart(2, '0')}. {sign.displayName}
                </h2>
                <span className="font-mono text-xs text-[#A89882]">{sign.japaneseLabel}</span>
              </div>

              <p className="mt-2 flex-1 text-xs leading-relaxed text-[#CFC0AB]">
                {sign.instruction}
              </p>

              <p className="mt-2.5 text-[11px] text-[#A89882]">
                <strong className="text-[#D9A441]">Mẹo camera:</strong> {sign.cameraTip}
              </p>

              <button
                type="button"
                onClick={() => onPracticeSign(sign.id)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#E8C68A]/22 bg-[#221D18] px-3 py-2 text-xs font-semibold text-[#F4ECE1] transition-colors hover:border-[#E85D22] hover:bg-[#E85D22] hover:text-[#0E0C0A]"
              >
                <Target className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Luyện ấn {sign.zodiacShort}</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

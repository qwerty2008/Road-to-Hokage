import { useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { ELEMENT_META, JUTSUS, type Jutsu } from '../data/jutsus';
import { ZODIAC_BY_ID } from '../data/zodiacSigns';
import { HandSignImage } from './HandSignImage';
import { JutsuEffectsCanvas } from './JutsuEffectsCanvas';
import { FIRE_EMBLEM_URL, LIGHTNING_EMBLEM_URL } from '../utils/localAssets';

interface JutsuShowcaseProps {
  masteredIds: Set<string>;
  onSelectForTraining: (jutsu: Jutsu) => void;
  onPlaySound: (jutsu: Jutsu) => void;
}

export function JutsuShowcase({
  masteredIds,
  onSelectForTraining,
  onPlaySound,
}: JutsuShowcaseProps) {
  const [previewJutsu, setPreviewJutsu] = useState<Jutsu>(JUTSUS[0]);
  const [previewTriggerId, setPreviewTriggerId] = useState(0);

  const handleTriggerPreview = (jutsu: Jutsu) => {
    setPreviewJutsu(jutsu);
    setPreviewTriggerId((prev) => prev + 1);
    onPlaySound(jutsu);
  };

  const elemMeta = ELEMENT_META[previewJutsu.element];

  return (
    <section className="space-y-6" aria-label="Thư viện hiệu ứng nhẫn thuật">
      {/* Live Effect Preview Theatre */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="relative lg:col-span-7 min-h-[300px] overflow-hidden rounded-xl border border-[#E8C68A]/20 bg-[#120F0C]">
          {/* Subtle elemental crest art background */}
          {(() => {
            const emblemSrc =
              previewJutsu.element === 'lightning' ||
              previewJutsu.element === 'water' ||
              previewJutsu.element === 'ice'
                ? LIGHTNING_EMBLEM_URL
                : FIRE_EMBLEM_URL;

            if (emblemSrc) {
              return (
                <img
                  src={emblemSrc}
                  alt={`Biểu trưng chakra ${elemMeta.label}`}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover opacity-35"
                />
              );
            }

            return (
              <div
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-end pr-8 opacity-25"
                style={{
                  background: `radial-gradient(circle at 75% 45%, ${elemMeta.accentHex}44 0%, transparent 65%)`,
                }}
              >
                <svg viewBox="0 0 220 220" className="h-56 w-56">
                  <circle
                    cx="110"
                    cy="110"
                    r="96"
                    fill="none"
                    stroke={elemMeta.accentHex}
                    strokeWidth="2.5"
                    strokeDasharray="12 8"
                  />
                  <circle
                    cx="110"
                    cy="110"
                    r="72"
                    fill="none"
                    stroke="#E8C68A"
                    strokeWidth="1.5"
                  />
                  <text
                    x="110"
                    y="128"
                    textAnchor="middle"
                    fill={elemMeta.accentHex}
                    fontSize="68"
                    fontWeight="900"
                    className="font-kanji"
                  >
                    {elemMeta.kanji}
                  </text>
                </svg>
              </div>
            );
          })()}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0E0C0A]/90 via-[#0E0C0A]/45 to-[#0E0C0A]/60"
          />

          <div className="relative z-10 flex h-full flex-col justify-between p-6">
            <div>
              <p className="text-xs font-medium text-[#D9A441]">
                Sân Khấu Thử Hiệu Ứng · {elemMeta.label} · {previewJutsu.rank}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#FFF7EA] sm:text-3xl">
                {previewJutsu.name}
              </h1>
              <p className="mt-1 font-kanji text-lg font-bold" style={{ color: elemMeta.accentHex }}>
                {previewJutsu.kanjiTitle}
              </p>
            </div>

            <div className="mt-6 space-y-3">
              <p className="max-w-xl text-sm leading-relaxed text-[#D8C9B5]">
                {previewJutsu.description}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleTriggerPreview(previewJutsu)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#E85D22] px-4 py-2.5 text-sm font-semibold text-[#0E0C0A] transition-colors hover:bg-[#F36D33]"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Kích Hoạt Hiệu Ứng</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectForTraining(previewJutsu)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E8C68A]/25 bg-[#201B16] px-4 py-2.5 text-sm font-semibold text-[#F4ECE1] transition-colors hover:bg-[#2B241E]"
                >
                  <span>Vào Luyện Chiêu Này</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <JutsuEffectsCanvas
            activeJutsu={previewJutsu}
            triggerId={previewTriggerId}
            onEffectEnd={() => setPreviewTriggerId(0)}
          />
        </div>

        {/* Selected Jutsu Sequence Breakdown */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-[#E8C68A]/18 bg-[#171411] p-5">
          <div>
            <p className="text-xs font-medium text-[#D9A441]">
              Trình tự kết ấn ({previewJutsu.sequence.length} bước)
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-[#F7EFE2]">
              Chuỗi 12 Con Giáp Cần Nhớ
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
              {previewJutsu.sequence.map((signId, idx) => {
                const sign = ZODIAC_BY_ID[signId];
                return (
                  <div
                    key={`${signId}-${idx}`}
                    className="overflow-hidden rounded-lg border border-[#E8C68A]/12 bg-[#1E1A16]"
                  >
                    <HandSignImage
                      signId={signId}
                      className="h-20 w-full"
                      showSealStamp
                      compactStamp
                    />
                    <div className="px-2.5 py-1.5 text-xs">
                      <span className="text-[#A89882] tabular-nums">Bước {idx + 1} · </span>
                      <span className="font-semibold text-[#F4ECE1]">{sign.displayName}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="mt-4 text-xs text-[#A89882]">
            Mỗi ấn cần được giữ ổn định 2.0 giây với độ chính xác nhận diện trên 30%.
          </p>
        </div>
      </div>

      {/* All 12 Jutsus Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {JUTSUS.map((jutsu) => {
          const elem = ELEMENT_META[jutsu.element];
          const isMastered = masteredIds.has(jutsu.id);
          const isPreviewing = previewJutsu.id === jutsu.id;

          return (
            <article
              key={jutsu.id}
              className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                isPreviewing
                  ? 'border-[#E85D22] bg-[#211A15]'
                  : 'border-[#E8C68A]/15 bg-[#171411] hover:border-[#E8C68A]/30'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#B5A591]">
                      <span className="font-kanji font-bold mr-1" style={{ color: elem.accentHex }}>
                        {elem.kanji}
                      </span>
                      {elem.label} · {jutsu.rank} · {jutsu.sequence.length} ấn
                    </p>
                    <h3 className="mt-1 font-display text-base font-bold text-[#F7EFE2]">
                      {jutsu.name}
                    </h3>
                  </div>
                  {isMastered && (
                    <span
                      title="Đã thuần thục"
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#10B981]/20 text-[#52DFA7]"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[#C7B7A2]">{jutsu.description}</p>

                <p className="mt-3 text-xs font-medium text-[#E8C68A]">
                  {jutsu.sequence.map((id) => ZODIAC_BY_ID[id].zodiacShort).join(' → ')}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-[#E8C68A]/10 pt-3">
                <button
                  type="button"
                  onClick={() => handleTriggerPreview(jutsu)}
                  className="flex-1 rounded-lg border border-[#E8C68A]/20 bg-[#221D18] px-3 py-2 text-xs font-semibold text-[#F4ECE1] transition-colors hover:bg-[#2E2720]"
                >
                  Xem hiệu ứng
                </button>
                <button
                  type="button"
                  onClick={() => onSelectForTraining(jutsu)}
                  className="flex-1 rounded-lg bg-[#E85D22]/15 px-3 py-2 text-xs font-semibold text-[#F47A42] transition-colors hover:bg-[#E85D22] hover:text-[#0E0C0A]"
                >
                  Luyện tập
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

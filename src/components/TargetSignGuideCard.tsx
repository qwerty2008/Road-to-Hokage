import { useState } from 'react';
import { Check, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import {
  ELEMENT_META,
  JUTSUS,
  type Jutsu,
  type JutsuElement,
} from '../data/jutsus';
import { ZODIAC_BY_ID, type ModelSignId } from '../data/zodiacSigns';
import { HandSignImage } from './HandSignImage';

interface TargetSignGuideCardProps {
  activeJutsu: Jutsu;
  customPracticeSign: ModelSignId | null;
  targetSignId: ModelSignId;
  stepNumber: number;
  totalSteps: number;
  masteredIds: Set<string>;
  muted: boolean;
  onToggleMute: () => void;
  onResetSequence: () => void;
  onSkipStep: () => void;
  onSelectJutsu: (jutsu: Jutsu) => void;
  onPreviewEffect: (jutsu: Jutsu) => void;
  onExitCustomPractice: () => void;
}

const FILTER_OPTIONS: Array<{ id: JutsuElement | 'all'; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'fire', label: 'Hỏa' },
  { id: 'lightning', label: 'Lôi' },
  { id: 'water', label: 'Thủy' },
  { id: 'wind', label: 'Phong' },
  { id: 'earth', label: 'Thổ' },
  { id: 'ice', label: 'Băng' },
  { id: 'shadow', label: 'Ảnh' },
];

export function TargetSignGuideCard({
  activeJutsu,
  customPracticeSign,
  targetSignId,
  stepNumber,
  totalSteps,
  masteredIds,
  muted,
  onToggleMute,
  onResetSequence,
  onSkipStep,
  onSelectJutsu,
  onPreviewEffect,
  onExitCustomPractice,
}: TargetSignGuideCardProps) {
  const [elementFilter, setElementFilter] = useState<JutsuElement | 'all'>('all');
  const targetSign = ZODIAC_BY_ID[targetSignId];

  const filteredJutsus =
    elementFilter === 'all'
      ? JUTSUS
      : JUTSUS.filter((j) => j.element === elementFilter);

  return (
    <aside className="flex flex-col gap-5">
      {/* Section 1: Current Target Hand Sign Instruction Card */}
      <section
        className="rounded-xl border border-[#E8C68A]/18 bg-[#171411] p-5"
        aria-label="Hướng dẫn ấn thủ hiện tại"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#D9A441]">
              {customPracticeSign
                ? 'Luyện tập riêng 1 ấn thủ'
                : `Ấn hiện tại · Bước ${stepNumber} / ${totalSteps}`}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#F7EFE2]">
              {targetSign.displayName}
            </h2>
            <p className="mt-0.5 text-xs text-[#A89882]">
              Hán tự {targetSign.kanji} · Nhãn mô hình: {targetSign.japaneseLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Bật âm thanh hiệu ứng' : 'Tắt âm thanh hiệu ứng'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8C68A]/18 bg-[#211C18] text-[#D7C7B2] transition-colors hover:border-[#E8C68A]/35 hover:text-[#F7EFE2]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>

        <div className="mt-4 overflow-hidden rounded-lg border border-[#E8C68A]/15">
          <HandSignImage signId={targetSignId} className="aspect-[16/11] w-full" />
        </div>

        <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#DDD0BE]">
          <p>{targetSign.instruction}</p>
          <p className="text-xs text-[#B5A591]">
            <strong className="font-semibold text-[#E8C68A]">Mẹo nhận diện:</strong>{' '}
            {targetSign.cameraTip}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 pt-3 border-t border-[#E8C68A]/10">
          <button
            type="button"
            onClick={onResetSequence}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8C68A]/20 bg-[#221D18] px-3 py-2 text-xs font-semibold text-[#F4ECE1] transition-colors hover:bg-[#2C251F] whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Làm lại</span>
          </button>

          {!customPracticeSign ? (
            <>
              <button
                type="button"
                onClick={onSkipStep}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8C68A]/20 bg-[#221D18] px-3 py-2 text-xs font-semibold text-[#F4ECE1] transition-colors hover:bg-[#2C251F] whitespace-nowrap"
              >
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Qua ấn tiếp</span>
              </button>

              <button
                type="button"
                onClick={() => onPreviewEffect(activeJutsu)}
                className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-[#E85D22]/15 px-3 py-2 text-xs font-semibold text-[#F47A42] transition-colors hover:bg-[#E85D22]/25 whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xem chiêu</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onExitCustomPractice}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-[#E85D22] px-3 py-2 text-xs font-semibold text-[#0E0C0A] transition-colors hover:bg-[#F36D33] whitespace-nowrap"
            >
              <span>Quay lại chuỗi nhẫn thuật</span>
            </button>
          )}
        </div>
      </section>

      {/* Section 2: Scrollable Jutsu Selection Deck */}
      <section
        className="rounded-xl border border-[#E8C68A]/18 bg-[#171411] p-5"
        aria-label="Danh sách nhẫn thuật"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#F7EFE2]">
            Cuộn Bí Kíp Nhẫn Thuật
          </h2>
          <span className="text-xs text-[#B5A591] tabular-nums">
            Đã thuần thục {masteredIds.size}/{JUTSUS.length}
          </span>
        </div>

        {/* Element filter segmented buttons (balanced 4x2 grid) */}
        <div
          role="tablist"
          aria-label="Lọc nhẫn thuật theo hệ"
          className="mt-3 grid grid-cols-4 gap-1.5"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = elementFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setElementFilter(opt.id)}
                className={`rounded-md px-2 py-1.5 text-center text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#E85D22] text-[#0E0C0A] font-semibold'
                    : 'bg-[#211C18] text-[#B5A591] hover:text-[#F4ECE1]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="shinobi-scrollbar mt-4 max-h-[380px] space-y-2 overflow-y-auto pr-1">
          {filteredJutsus.map((jutsu) => {
            const isSelected = !customPracticeSign && activeJutsu.id === jutsu.id;
            const elem = ELEMENT_META[jutsu.element];
            const isMastered = masteredIds.has(jutsu.id);
            const sequenceSummary = jutsu.sequence
              .map((id) => ZODIAC_BY_ID[id].zodiacShort)
              .join(' → ');

            return (
              <button
                key={jutsu.id}
                type="button"
                onClick={() => onSelectJutsu(jutsu)}
                className={`w-full rounded-lg border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D22] ${
                  isSelected
                    ? 'border-[#E85D22] bg-[#241C16]'
                    : 'border-[#E8C68A]/10 bg-[#1D1915] hover:border-[#E8C68A]/25 hover:bg-[#231E19]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="font-kanji text-sm font-bold shrink-0"
                        style={{ color: elem.accentHex }}
                      >
                        {elem.kanji}
                      </span>
                      <span className="truncate text-sm font-semibold text-[#F7EFE2]">
                        {jutsu.name}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#A89882]">
                      {elem.label} · {jutsu.rank} · {jutsu.sequence.length} ấn
                    </p>
                    <p className="mt-1 truncate text-xs font-medium text-[#D6C4AB]">
                      {sequenceSummary}
                    </p>
                  </div>

                  {isMastered && (
                    <span
                      title="Đã hoàn thành nhẫn thuật này"
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#10B981]/20 text-[#52DFA7]"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </aside>
  );
}

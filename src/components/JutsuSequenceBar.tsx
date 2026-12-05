import { Check, ChevronRight } from 'lucide-react';
import { ZODIAC_BY_ID, type ModelSignId } from '../data/zodiacSigns';
import { HandSignImage } from './HandSignImage';

interface JutsuSequenceBarProps {
  sequence: ModelSignId[];
  currentStepIndex: number;
  holdProgress: number;
  completed: boolean;
  onJumpToStep: (index: number) => void;
}

export function JutsuSequenceBar({
  sequence,
  currentStepIndex,
  holdProgress,
  completed,
  onJumpToStep,
}: JutsuSequenceBarProps) {
  return (
    <div
      className="rounded-xl border border-[#E8C68A]/15 bg-[#171411] p-4"
      data-testid="jutsu-sequence-bar"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#F4ECE1]">
          Chuỗi Ấn Thủ Cần Thực Hiện
        </h2>
        <p className="text-xs text-[#B5A591] tabular-nums">
          Bước {Math.min(currentStepIndex + (completed ? 0 : 1), sequence.length)} /{' '}
          {sequence.length} · Giữ mỗi ấn 2.0 giây với độ chính xác trên 30%
        </p>
      </div>

      <div className="shinobi-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {sequence.map((signId, idx) => {
          const sign = ZODIAC_BY_ID[signId];
          const isDone = completed || idx < currentStepIndex;
          const isCurrent = !completed && idx === currentStepIndex;

          return (
            <div key={`${signId}-${idx}`} className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onJumpToStep(idx)}
                aria-label={`Bước ${idx + 1}: Ấn ${sign.displayName}`}
                aria-current={isCurrent ? 'step' : undefined}
                className={`group relative flex w-[112px] flex-col overflow-hidden rounded-lg border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D22] ${
                  isCurrent
                    ? 'border-[#E85D22] bg-[#241C16] ring-1 ring-[#E85D22]/40'
                    : isDone
                      ? 'border-[#34D399]/40 bg-[#16201B]'
                      : 'border-[#E8C68A]/12 bg-[#1D1915] opacity-80 hover:opacity-100'
                }`}
              >
                <div className="relative">
                  <HandSignImage
                    signId={signId}
                    className="h-[72px] w-full"
                    showSealStamp
                    compactStamp
                  />
                  {isDone && (
                    <div
                      aria-label="Đã hoàn thành"
                      className="absolute right-1.5 bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#10B981] text-[#0E0C0A]"
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </div>
                  )}
                </div>

                <div className="px-2.5 py-2">
                  <div className="flex items-center justify-between text-[11px] text-[#A89882] tabular-nums">
                    <span>Ấn {idx + 1}</span>
                    <span>{sign.animalName}</span>
                  </div>
                  <p
                    className={`mt-0.5 truncate text-xs font-semibold ${
                      isCurrent
                        ? 'text-[#F47A42]'
                        : isDone
                          ? 'text-[#52DFA7]'
                          : 'text-[#E7DCCB]'
                    }`}
                  >
                    {sign.zodiacShort} ({sign.kanji})
                  </p>
                </div>

                {/* Live 3-second hold progress bar on active step */}
                {isCurrent && (
                  <div className="h-1 w-full bg-[#2E2620]">
                    <div
                      className="h-full bg-[#E85D22] transition-transform duration-100 origin-left"
                      style={{ transform: `scaleX(${Math.max(0.03, holdProgress)})` }}
                    />
                  </div>
                )}
              </button>

              {idx < sequence.length - 1 && (
                <ChevronRight
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 ${
                    isDone ? 'text-[#52DFA7]' : 'text-[#6D6051]'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

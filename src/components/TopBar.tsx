import { Camera, CameraOff } from 'lucide-react';

export type AppView = 'dojo' | 'zodiac' | 'showcase';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  cameraActive: boolean;
  cameraLoading: boolean;
  onToggleCamera: () => void;
}

export function TopBar({
  activeView,
  onChangeView,
  cameraActive,
  cameraLoading,
  onToggleCamera,
}: TopBarProps) {
  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'dojo', label: 'Luyện Nhẫn Thuật' },
    { id: 'zodiac', label: '12 Ấn Con Giáp' },
    { id: 'showcase', label: 'Hiệu Ứng Chiêu' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8C68A]/15 bg-[#0E0C0A]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-6 px-4 py-3.5 sm:px-6 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onChangeView('dojo')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D22] rounded-md"
        >
          <span className="relative flex h-8 w-[69px] sm:h-9 sm:w-[77px] shrink-0 overflow-hidden rounded-[6px] ring-1 ring-[#E8C68A]/35 shadow-[0_2px_10px_rgba(0,0,0,0.65)] bg-[#1A1714]">
            <img
              src="./assets/aistudio/Polished_Konoha_Forehead_Protector_Plate_27ff3240.png"
              alt="Logo Road to Hokage"
              className="h-full w-full object-cover object-[50%_51.2%] scale-[1.06]"
            />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[#F7EFE2]">
            Road to Hokage
          </span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D22] rounded-sm ${
                  isActive
                    ? 'text-[#F7EFE2] font-semibold'
                    : 'text-[#B5A591] hover:text-[#F7EFE2]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-[2px] bg-[#E85D22]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleCamera}
            disabled={cameraLoading}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D22] disabled:opacity-60 ${
              cameraActive
                ? 'border border-[#E8C68A]/25 bg-[#221D18] text-[#F4ECE1] hover:bg-[#2C251F]'
                : 'bg-[#E85D22] text-[#0E0C0A] hover:bg-[#F36D33]'
            }`}
          >
            {cameraActive ? (
              <>
                <CameraOff className="h-4 w-4" aria-hidden="true" />
                <span>Tắt Camera</span>
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>{cameraLoading ? 'Đang Nạp AI...' : 'Bật Camera'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Điều hướng di động"
        className="flex md:hidden items-center justify-around border-t border-[#E8C68A]/10 px-2 py-2 text-xs font-medium"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`rounded-md px-3 py-1.5 whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-[#E85D22]/15 text-[#F47A42] font-semibold'
                  : 'text-[#B5A591] hover:text-[#F7EFE2]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

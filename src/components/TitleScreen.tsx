import { AshenCrestSvg } from './Icons';

interface TitleScreenProps {
  hasSave: boolean;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
}

export function TitleScreen({ hasSave, onNewGame, onContinue, onOpenSettings }: TitleScreenProps) {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(8,10,15,0.68) 0%, rgba(8,10,15,0.12) 45%, rgba(8,10,15,0.72) 100%)',
      }}
    >
      {/* Upper calm negative-space lockup */}
      <div className="flex flex-col items-center pt-[9vh] px-6">
        <AshenCrestSvg className="w-full max-w-[460px] drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]" />

        <div className="mt-8 flex flex-col items-center gap-3 pointer-events-auto w-full max-w-[260px]">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              if (hasSave) onContinue();
              else onNewGame();
            }}
            className="btn-gold w-full py-3 px-6 font-display text-sm tracking-[0.22em] uppercase cursor-pointer"
          >
            {hasSave ? 'Continue Journey' : 'Begin Journey'}
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onNewGame();
              }}
              className="btn-stone w-full py-2.5 px-6 font-display text-xs tracking-[0.2em] uppercase cursor-pointer"
            >
              New Game
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            className="btn-stone w-full py-2.5 px-6 font-display text-xs tracking-[0.2em] uppercase cursor-pointer"
          >
            Settings
          </button>
        </div>
      </div>

      {/* Single flat borderless control hint line in bottom safe margin */}
      <div className="pb-6 px-4 text-center text-xs tracking-wide text-[#d4cbb8]/85 text-shadow-crisp font-body">
        WASD Move · LMB Light · RMB Heavy · Space Dodge · Q Parry · R Spell · F Heal · Tab Lock-On · E Rest · Esc Pause
      </div>
    </div>
  );
}

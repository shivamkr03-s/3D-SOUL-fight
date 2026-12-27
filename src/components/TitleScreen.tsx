import type { VoiceLanguage } from '../game/types';
import { AshenCrestSvg } from './Icons';

interface TitleScreenProps {
  hasSave: boolean;
  voiceLanguage: VoiceLanguage;
  onChangeLanguage: (lang: VoiceLanguage) => void;
  onNewGame: () => void;
  onContinue: () => void;
  onWatchIntro: () => void;
  onOpenTab: (tab: 'character' | 'settings' | 'controls' | 'credits') => void;
}

export function TitleScreen({
  hasSave,
  voiceLanguage,
  onChangeLanguage,
  onNewGame,
  onContinue,
  onWatchIntro,
  onOpenTab,
}: TitleScreenProps) {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(6,8,12,0.72) 0%, rgba(6,8,12,0.10) 42%, rgba(6,8,12,0.78) 100%)',
      }}
    >
      {/* Top-right compact voice language selector */}
      <div className="flex justify-end p-5 pointer-events-auto">
        <div
          className="inline-flex items-center p-0.5 gap-0.5"
          style={{
            background: 'rgba(10,12,17,0.84)',
            boxShadow: 'inset 0 0 0 1px rgba(212,175,104,0.34)',
          }}
        >
          <button
            type="button"
            onClick={() => onChangeLanguage('en')}
            className={`px-2.5 py-1 text-[10px] font-display tracking-[0.16em] uppercase cursor-pointer ${
              voiceLanguage === 'en' ? 'bg-[#c89e4e]/35 text-[#f7ebd2]' : 'text-[#a89d88] hover:text-[#f0e4ca]'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => onChangeLanguage('hi')}
            className={`px-2.5 py-1 text-[10px] font-body tracking-wide cursor-pointer ${
              voiceLanguage === 'hi' ? 'bg-[#c89e4e]/35 text-[#f7ebd2]' : 'text-[#a89d88] hover:text-[#f0e4ca]'
            }`}
          >
            हिंदी
          </button>
        </div>
      </div>

      {/* Upper calm negative-space lockup */}
      <div className="flex flex-col items-center px-6 -mt-[8vh]">
        <AshenCrestSvg className="w-full max-w-[460px] drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)]" />

        <div className="mt-7 flex flex-col items-center gap-2.5 pointer-events-auto w-full max-w-[270px]">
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
            {hasSave ? 'Continue' : 'New Game'}
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onNewGame();
              }}
              className="btn-stone w-full py-2 px-6 font-display text-xs tracking-[0.2em] uppercase cursor-pointer"
            >
              New Game
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onWatchIntro();
            }}
            className="btn-stone w-full py-2 px-6 font-display text-xs tracking-[0.18em] uppercase cursor-pointer"
          >
            Watch Intro
          </button>

          <div className="grid grid-cols-2 gap-2 w-full mt-0.5">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenTab('character');
              }}
              className="btn-stone py-2 px-3 font-display text-[11px] tracking-[0.14em] uppercase cursor-pointer"
            >
              Character
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenTab('settings');
              }}
              className="btn-stone py-2 px-3 font-display text-[11px] tracking-[0.14em] uppercase cursor-pointer"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenTab('controls');
              }}
              className="btn-stone py-2 px-3 font-display text-[11px] tracking-[0.14em] uppercase cursor-pointer"
            >
              Controls
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenTab('credits');
              }}
              className="btn-stone py-2 px-3 font-display text-[11px] tracking-[0.14em] uppercase cursor-pointer"
            >
              Credits
            </button>
          </div>
        </div>
      </div>

      {/* Single flat borderless control hint line in bottom safe margin */}
      <div className="pb-6 px-4 text-center text-xs tracking-wide text-[#d4cbb8]/85 text-shadow-crisp font-body">
        WASD Move · LMB Light · RMB Heavy · Space Dodge · Q Parry · R Spell · F Heal · Tab Lock-On · E Interact / Rest · Esc Pause
      </div>
    </div>
  );
}

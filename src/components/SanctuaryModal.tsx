import { useState } from 'react';
import { ARMORS, BIOME_ORDER, BIOMES, BOSSES, SPELLS, WEAPONS } from '../game/catalog';
import {
  applyLevelUp,
  applyUpgradeWeapon,
  canLevelUp,
  canUpgradeWeapon,
  computeDerivedStats,
  upgradeWeaponCost,
  xpForNextLevel,
} from '../game/rules';
import type { BiomeId, GameSettings, GraphicsTier, PlayerAttributes, SaveState } from '../game/types';
import { ShardIcon, SpellIcon, WeaponIcon } from './Icons';

interface SanctuaryModalProps {
  initialTab?: string;
  save: SaveState;
  settings: GameSettings;
  onUpdateSave: (next: SaveState, reloadEquip?: boolean) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onTravel: (biomeId: BiomeId) => void;
  onRestHeal: () => void;
  onClose: () => void;
  onManualSave: () => void;
  onResetSave: () => void;
}

type TabId = 'character' | 'equipment' | 'spells' | 'travel' | 'quests' | 'settings';

export function SanctuaryModal({
  initialTab = 'character',
  save,
  settings,
  onUpdateSave,
  onUpdateSettings,
  onTravel,
  onRestHeal,
  onClose,
  onManualSave,
  onResetSave,
}: SanctuaryModalProps) {
  const [tab, setTab] = useState<TabId>(
    (['character', 'equipment', 'spells', 'travel', 'quests', 'settings'].includes(initialTab)
      ? initialTab
      : 'character') as TabId
  );
  const [saveNote, setSaveNote] = useState<string | null>(null);

  const weapon = WEAPONS[save.equippedWeaponId] ?? WEAPONS.ashen_longsword;
  const armor = ARMORS[save.equippedArmorId] ?? ARMORS.fallen_knight;
  const derived = computeDerivedStats(
    save.attributes,
    weapon,
    save.weaponLevels[weapon.id] ?? 0,
    armor,
    save.defeatedBosses.length
  );
  const nextLvCost = xpForNextLevel(save.level);

  const tabs: { id: TabId; label: string }[] = [
    { id: 'character', label: 'Character' },
    { id: 'equipment', label: 'Equipment' },
    { id: 'spells', label: 'Spells' },
    { id: 'travel', label: 'Realms' },
    { id: 'quests', label: 'Quests' },
    { id: 'settings', label: 'Settings' },
  ];

  const attrMeta: { key: keyof PlayerAttributes; label: string; desc: string }[] = [
    { key: 'vitality', label: 'Vitality', desc: 'Max Health & Flasks' },
    { key: 'endurance', label: 'Endurance', desc: 'Stamina & Poise' },
    { key: 'strength', label: 'Strength', desc: 'Heavy Weapons' },
    { key: 'dexterity', label: 'Dexterity', desc: 'Swords & Spears' },
    { key: 'intelligence', label: 'Intelligence', desc: 'Mana & Sorcery' },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 bg-black/72">
      <div className="hud-panel modal-enter w-full max-w-[920px] max-h-[86vh] flex flex-col">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#d4af68]/20">
          <div className="flex items-baseline gap-4">
            <h2 className="font-display text-lg sm:text-xl tracking-[0.18em] text-[#f3e8cf] uppercase">
              Ashen Sanctuary
            </h2>
            <div className="flex items-center gap-1.5 text-xs font-mono-num text-[#e5bf6c]">
              <ShardIcon className="w-4 h-4" />
              <span>{save.shards} Shards</span>
              <span className="text-[#9e9480] ml-2">· {save.upgradeStones} Stones</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-stone px-4 py-1.5 text-xs font-display tracking-[0.15em] uppercase cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-6 py-2.5 border-b border-[#d4af68]/15 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-1.5 text-xs font-display tracking-[0.14em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-[#c89e4e]/25 text-[#f7ebd2] shadow-[inset_0_0_0_1px_rgba(218,180,106,0.55)]'
                  : 'text-[#b8ae99] hover:text-[#f0e4ca]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto dark-scroll p-6">
          {tab === 'character' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between border-b border-[#d4af68]/15 pb-2">
                  <span className="font-display text-sm tracking-[0.14em] text-[#e6c989] uppercase">
                    Level {save.level}
                  </span>
                  <span className="font-mono-num text-xs text-[#b8ae99]">
                    Next Level: {nextLvCost} Shards
                  </span>
                </div>
                {attrMeta.map((a) => {
                  const canUp = canLevelUp(save);
                  return (
                    <div
                      key={a.key}
                      className="flex items-center justify-between py-2 border-b border-white/5"
                    >
                      <div>
                        <div className="text-sm text-[#f0e6d2]">{a.label}</div>
                        <div className="text-xs text-[#9c927d]">{a.desc}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-num text-base text-[#f0dfb8] w-8 text-right">
                          {save.attributes[a.key]}
                        </span>
                        <button
                          type="button"
                          disabled={!canUp}
                          onClick={() => onUpdateSave(applyLevelUp(save, a.key), true)}
                          className="btn-gold px-3 py-1 text-xs font-display tracking-wider cursor-pointer"
                        >
                          +1
                        </button>
                      </div>
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    onRestHeal();
                    onClose();
                  }}
                  className="btn-gold mt-2 py-2.5 px-5 text-xs font-display tracking-[0.18em] uppercase cursor-pointer"
                >
                  Rest & Refill Flasks
                </button>
              </div>

              <div className="flex flex-col gap-4">
                <div className="border-b border-[#d4af68]/15 pb-2 font-display text-sm tracking-[0.14em] text-[#e6c989] uppercase">
                  Derived Stats
                </div>
                <div className="grid grid-cols-2 gap-y-3 gap-x-6 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#a89e8a]">Max HP</span>
                    <span className="font-mono-num text-[#f2e8d4]">{derived.maxHp}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#a89e8a]">Max Stamina</span>
                    <span className="font-mono-num text-[#f2e8d4]">{derived.maxStamina}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#a89e8a]">Max Mana</span>
                    <span className="font-mono-num text-[#f2e8d4]">{derived.maxMana}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#a89e8a]">Attack Power</span>
                    <span className="font-mono-num text-[#f2cf7e]">{derived.attackPower}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#a89e8a]">Defense</span>
                    <span className="font-mono-num text-[#f2e8d4]">{derived.defense}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#a89e8a]">Poise</span>
                    <span className="font-mono-num text-[#f2e8d4]">{derived.poise}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#a89e8a]">Bosses Slain</span>
                    <span className="font-mono-num text-[#f2e8d4]">{save.defeatedBosses.length}/5</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#a89e8a]">Foes Felled</span>
                    <span className="font-mono-num text-[#f2e8d4]">{save.enemiesSlain}</span>
                  </div>
                </div>

                <div className="pt-4 mt-2 border-t border-white/10 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onManualSave();
                      setSaveNote('Progress saved locally.');
                      window.setTimeout(() => setSaveNote(null), 2000);
                    }}
                    className="btn-stone px-4 py-2 text-xs font-display tracking-wider uppercase cursor-pointer"
                  >
                    Save Progress
                  </button>
                  <button
                    type="button"
                    onClick={onResetSave}
                    className="btn-stone px-4 py-2 text-xs font-display tracking-wider uppercase cursor-pointer text-[#d8897e]"
                  >
                    Reset Save
                  </button>
                </div>
                {saveNote && <div className="text-xs text-[#e0c27e]">{saveNote}</div>}
              </div>
            </div>
          )}

          {tab === 'equipment' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="font-display text-xs tracking-[0.18em] text-[#e6c989] uppercase mb-3">
                  Weapons (Visibly Equipped)
                </h3>
                <div className="flex flex-col gap-2.5">
                  {Object.values(WEAPONS).map((w) => {
                    const unlocked = save.unlockedWeapons.includes(w.id);
                    const equipped = save.equippedWeaponId === w.id;
                    const lvl = save.weaponLevels[w.id] ?? 0;
                    const cost = upgradeWeaponCost(lvl);
                    const canUp = canUpgradeWeapon(save, w.id);
                    return (
                      <div
                        key={w.id}
                        className={`p-3 flex flex-col gap-2 ${
                          equipped
                            ? 'bg-[#c89e4e]/15 shadow-[inset_0_0_0_1px_rgba(218,180,106,0.6)]'
                            : 'bg-[#171921]/80 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <WeaponIcon kind={w.kind} className="w-6 h-6 shrink-0" />
                            <div>
                              <div className="font-display text-sm text-[#f2e8d4]">
                                {w.name} {lvl > 0 ? `+${lvl}` : ''}
                              </div>
                              <div className="text-[11px] text-[#9e9480]">
                                Base {w.baseDamage} · {w.damageType} · {w.rarity}
                              </div>
                            </div>
                          </div>
                          {unlocked ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={!canUp}
                                onClick={() => onUpdateSave(applyUpgradeWeapon(save, w.id), true)}
                                className="btn-stone px-2.5 py-1 text-[10px] font-mono-num cursor-pointer"
                                title={`Upgrade: ${cost.shards} shards, ${cost.stones} stone(s)`}
                              >
                                +{lvl + 1} ({cost.shards})
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateSave({ ...save, equippedWeaponId: w.id }, true)
                                }
                                className={equipped ? 'btn-gold px-2.5 py-1 text-[10px]' : 'btn-stone px-2.5 py-1 text-[10px] cursor-pointer'}
                              >
                                {equipped ? 'Equipped' : 'Equip'}
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#80786a] italic">Boss Drop</span>
                          )}
                        </div>
                        <p className="text-xs text-[#aba08a] leading-snug">{w.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-xs tracking-[0.18em] text-[#e6c989] uppercase mb-3">
                  Armor Sets (Visibly Equipped)
                </h3>
                <div className="flex flex-col gap-2.5">
                  {Object.values(ARMORS).map((a) => {
                    const unlocked = save.unlockedArmors.includes(a.id);
                    const equipped = save.equippedArmorId === a.id;
                    return (
                      <div
                        key={a.id}
                        className={`p-3 flex flex-col gap-2 ${
                          equipped
                            ? 'bg-[#c89e4e]/15 shadow-[inset_0_0_0_1px_rgba(218,180,106,0.6)]'
                            : 'bg-[#171921]/80 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-display text-sm text-[#f2e8d4]">{a.name}</div>
                            <div className="text-[11px] text-[#9e9480]">
                              DEF {a.defense} · Poise {a.poise} · {a.rarity}
                            </div>
                          </div>
                          {unlocked ? (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSave({ ...save, equippedArmorId: a.id }, true)
                              }
                              className={equipped ? 'btn-gold px-3 py-1 text-[10px]' : 'btn-stone px-3 py-1 text-[10px] cursor-pointer'}
                            >
                              {equipped ? 'Equipped' : 'Equip'}
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#80786a] italic">Boss Drop</span>
                          )}
                        </div>
                        <p className="text-xs text-[#aba08a] leading-snug">{a.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'spells' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Object.values(SPELLS).map((sp, idx) => {
                const equipped = save.equippedSpellId === sp.id;
                return (
                  <div
                    key={sp.id}
                    className={`p-4 flex flex-col gap-2 ${
                      equipped
                        ? 'bg-[#3b74b8]/18 shadow-[inset_0_0_0_1px_rgba(125,184,255,0.6)]'
                        : 'bg-[#171921]/80 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <SpellIcon className="w-5 h-5" />
                        <span className="font-display text-sm text-[#f2e8d4]">{sp.name}</span>
                      </div>
                      <span className="font-mono-num text-[11px] text-[#9fc4f2]">Key [{idx + 1}]</span>
                    </div>
                    <div className="text-xs text-[#aba08a]">{sp.description}</div>
                    <div className="flex items-center justify-between mt-1 text-xs font-mono-num text-[#b8ae99]">
                      <span>{sp.manaCost} Mana · {sp.cooldown}s CD</span>
                      <button
                        type="button"
                        onClick={() => onUpdateSave({ ...save, equippedSpellId: sp.id }, false)}
                        className={equipped ? 'btn-gold px-3 py-1 text-[10px]' : 'btn-stone px-3 py-1 text-[10px] cursor-pointer'}
                      >
                        {equipped ? 'Active' : 'Select'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'travel' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {BIOME_ORDER.map((bId) => {
                const b = BIOMES[bId];
                const boss = BOSSES[b.bossId];
                const cleared = save.defeatedBosses.includes(b.bossId);
                const here = save.currentBiome === bId;
                return (
                  <div
                    key={bId}
                    className={`p-4 flex flex-col justify-between gap-3 ${
                      here
                        ? 'bg-[#c89e4e]/15 shadow-[inset_0_0_0_1px_rgba(218,180,106,0.6)]'
                        : 'bg-[#171921]/85 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="font-display text-sm tracking-wide text-[#f2e8d4]">{b.name}</h4>
                        <span className="text-[11px] font-mono-num text-[#d8b86c]">
                          {cleared ? 'Conquered' : here ? 'Current' : 'Unclaimed'}
                        </span>
                      </div>
                      <div className="text-xs italic text-[#b3a58c] mt-0.5">{b.subtitle}</div>
                      <p className="text-xs text-[#9c927e] mt-2 leading-relaxed">{b.lore}</p>
                      <div className="text-xs text-[#d6c298] mt-2">Guardian: {boss?.name}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTravel(bId)}
                      className={here ? 'btn-stone py-2 text-xs font-display tracking-widest uppercase cursor-pointer' : 'btn-gold py-2 text-xs font-display tracking-widest uppercase cursor-pointer'}
                    >
                      {here ? 'Reset Region' : 'Fast Travel'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'quests' && (
            <div className="flex flex-col gap-3">
              {save.quests.map((q) => (
                <div
                  key={q.id}
                  className="p-4 flex items-start justify-between gap-4 bg-[#171921]/85 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
                >
                  <div>
                    <div className={`font-display text-sm ${q.completed ? 'text-[#92d69f] line-through' : 'text-[#f2e8d4]'}`}>
                      {q.title}
                    </div>
                    <div className="text-xs text-[#aba08a] mt-1">{q.description}</div>
                    <div className="text-[11px] font-mono-num text-[#d4b472] mt-1.5">
                      Reward: {q.rewardShards} Ashen Shards
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTravel(q.biomeId)}
                    className="btn-stone px-3 py-1.5 text-[11px] font-display tracking-wider uppercase whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {q.completed ? 'Revisit' : 'Travel'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'settings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="flex flex-col gap-4">
                <div className="font-display text-xs tracking-[0.18em] text-[#e6c989] uppercase border-b border-white/10 pb-2">
                  Graphics & Camera
                </div>
                <div>
                  <label className="block text-xs text-[#b8ae99] mb-1.5">Graphics Preset</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['low', 'medium', 'high', 'ultra'] as GraphicsTier[]).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, graphicsTier: tier })}
                        className={`py-1.5 text-xs font-display uppercase cursor-pointer ${
                          settings.graphicsTier === tier ? 'btn-gold' : 'btn-stone'
                        }`}
                      >
                        {tier}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex flex-col gap-1 text-xs text-[#b8ae99]">
                  <span className="flex justify-between">
                    <span>Field of View</span>
                    <span className="font-mono-num text-[#f2e8d4]">{settings.fov}°</span>
                  </span>
                  <input
                    type="range"
                    min="48"
                    max="78"
                    value={settings.fov}
                    onChange={(e) => onUpdateSettings({ ...settings, fov: Number(e.target.value) })}
                    className="accent-[#d4af68]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-[#b8ae99]">
                  <span className="flex justify-between">
                    <span>Camera Sensitivity</span>
                    <span className="font-mono-num text-[#f2e8d4]">{settings.mouseSensitivity.toFixed(1)}x</span>
                  </span>
                  <input
                    type="range"
                    min="0.4"
                    max="2.2"
                    step="0.1"
                    value={settings.mouseSensitivity}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, mouseSensitivity: Number(e.target.value) })
                    }
                    className="accent-[#d4af68]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-[#b8ae99]">
                  <span className="flex justify-between">
                    <span>Camera Shake</span>
                    <span className="font-mono-num text-[#f2e8d4]">{Math.round(settings.cameraShake * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="1.5"
                    step="0.05"
                    value={settings.cameraShake}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, cameraShake: Number(e.target.value) })
                    }
                    className="accent-[#d4af68]"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-4">
                <div className="font-display text-xs tracking-[0.18em] text-[#e6c989] uppercase border-b border-white/10 pb-2">
                  Audio Mixer
                </div>
                <label className="flex flex-col gap-1 text-xs text-[#b8ae99]">
                  <span className="flex justify-between">
                    <span>Master Volume</span>
                    <span className="font-mono-num text-[#f2e8d4]">{Math.round(settings.masterVolume * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={settings.masterVolume}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, masterVolume: Number(e.target.value) })
                    }
                    className="accent-[#d4af68]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-[#b8ae99]">
                  <span className="flex justify-between">
                    <span>Music & Ambience</span>
                    <span className="font-mono-num text-[#f2e8d4]">{Math.round(settings.musicVolume * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={settings.musicVolume}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, musicVolume: Number(e.target.value) })
                    }
                    className="accent-[#d4af68]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-[#b8ae99]">
                  <span className="flex justify-between">
                    <span>Sound Effects</span>
                    <span className="font-mono-num text-[#f2e8d4]">{Math.round(settings.sfxVolume * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={settings.sfxVolume}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, sfxVolume: Number(e.target.value) })
                    }
                    className="accent-[#d4af68]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, muted: !settings.muted })}
                  className="btn-stone py-2 px-4 text-xs font-display tracking-widest uppercase cursor-pointer"
                >
                  {settings.muted ? 'Unmute All Audio' : 'Mute All Audio'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

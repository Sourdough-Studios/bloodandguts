import React, { useEffect, useState } from 'react';
import {
  Check,
  Coins,
  Crown,
  Droplets,
  Eye,
  Flame,
  Lock,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  POTIONS,
  POTION_LIST,
  SPECIAL_ABILITIES,
  SPECIAL_ABILITY_LIST,
  TIERS,
  TIER_LIST,
  WEAPONS,
  WEAPON_LIST,
} from '../game/catalog';
import type { PotionId, SpecialAbilityId, TierId, WeaponId } from '../game/types';
import { useGameStore } from '../store/gameStore';

export interface ArmoryShopModalProps {
  onClose?: () => void;
}

type ArmoryTab = 'armor' | 'weapons' | 'specials' | 'potions';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-1 focus-visible:ring-offset-[#0c090a]';

const WEAPON_SIGNATURE_TECHNIQUES: Record<WeaponId, string> = {
  sword: '3rd Hit: Crescent Finisher · Extended Parry Riposte',
  dagger: 'Blazing Flurry · Dash-Strike Shadow Flank',
  spear: 'Outer-Tip Sweetspot (+Flow) · Halberd Sweep',
  axe: 'Hold-ATK Unstoppable Poise · 360° Whirlwind',
  bow: 'Hold-ATK Piercing Power-Shot',
  crossbow: '2-Bolt Burst → Heavy 3rd · Dash-Reload',
  grenade: '1-Bounce Blinking Fuse · Hold: Airburst',
  grenade_launcher: 'Direct Shell · Hold: Cluster Mortar',
  trident: '2 Thrusts → 3rd-Hit Piercing Surge',
  shurikens: '3-Star Fan → 5-Star Ricochet Fan',
};

function getPotionIcon(potionId: PotionId) {
  switch (potionId) {
    case 'flame_resistance_potion':
      return <Flame className="h-4 w-4 shrink-0 text-black" aria-hidden="true" />;
    case 'water_bottle':
      return <Droplets className="h-4 w-4 shrink-0 text-black" aria-hidden="true" />;
    case 'gold_resistance_potion':
      return <Shield className="h-4 w-4 shrink-0 text-black" aria-hidden="true" />;
  }
}

export const ArmoryShopModal: React.FC<ArmoryShopModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<ArmoryTab>('armor');
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const activeProfileId = useGameStore((s) => s.activeProfileId);
  const profiles = useGameStore((s) => s.profiles);
  const muted = useGameStore((s) => s.muted);
  const closeArmory = useGameStore((s) => s.closeArmory);
  const buyArmor = useGameStore((s) => s.buyArmor);
  const buyWeapon = useGameStore((s) => s.buyWeapon);
  const buyPotion = useGameStore((s) => s.buyPotion);
  const equipArmor = useGameStore((s) => s.equipArmor);
  const equipWeapon = useGameStore((s) => s.equipWeapon);
  const equipSpecial = useGameStore((s) => s.equipSpecial);
  const armoryPreviewArmor = useGameStore(
    (s) => (s as typeof s & { armoryPreviewArmor?: TierId | null }).armoryPreviewArmor ?? null,
  );
  const armoryPreviewWeapon = useGameStore(
    (s) => (s as typeof s & { armoryPreviewWeapon?: WeaponId | null }).armoryPreviewWeapon ?? null,
  );
  const setArmoryPreviewArmor = useGameStore(
    (s) =>
      (s as typeof s & { setArmoryPreviewArmor?: (tierId: TierId | null) => void })
        .setArmoryPreviewArmor,
  );
  const setArmoryPreviewWeapon = useGameStore(
    (s) =>
      (s as typeof s & { setArmoryPreviewWeapon?: (weaponId: WeaponId | null) => void })
        .setArmoryPreviewWeapon,
  );
  const triggerArmoryPreview = useGameStore(
    (s) =>
      (
        s as typeof s & {
          triggerArmoryPreview?: (
            kind: 'weapon_flourish' | 'armor_equip' | 'special_preview',
            payload?: { weaponId?: WeaponId; tierId?: TierId; abilityId?: SpecialAbilityId },
          ) => void;
        }
      ).triggerArmoryPreview,
  );

  const isPreviewingAny = Boolean(armoryPreviewArmor || armoryPreviewWeapon);
  const previewLabelParts: string[] = [];
  if (armoryPreviewArmor) previewLabelParts.push(`${TIERS[armoryPreviewArmor].name} Armor`);
  if (armoryPreviewWeapon) previewLabelParts.push(WEAPONS[armoryPreviewWeapon].displayName);

  const profile = profiles[activeProfileId];

  const playClick = () => {
    if (!muted) soundEngine.playUiClick();
  };

  const playBuy = () => {
    if (!muted) soundEngine.playPurchase();
  };

  const playDenied = () => {
    if (!muted) soundEngine.playDenied();
  };

  const showFeedback = (text: string, ok: boolean) => {
    setFeedback({ text, ok });
  };

  const handleClose = () => {
    playClick();
    if (onClose) {
      onClose();
    } else {
      closeArmory();
    }
  };

  // Bind Escape key to close Armory cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (onClose) onClose();
        else closeArmory();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeArmory, onClose]);

  const handleBuyArmor = (tierId: TierId, name: string) => {
    const res = buyArmor(tierId);
    if (res.ok) {
      playBuy();
      showFeedback(`Unlocked & equipped ${name} Armor!`, true);
    } else {
      playDenied();
      showFeedback(res.reason ?? 'Cannot purchase armor.', false);
    }
  };

  const handleBuyWeapon = (weaponId: WeaponId, name: string) => {
    const res = buyWeapon(weaponId);
    if (res.ok) {
      playBuy();
      showFeedback(`Unlocked & equipped ${name}! Your fighter name is now ${name}.`, true);
    } else {
      playDenied();
      showFeedback(res.reason ?? 'Cannot purchase weapon.', false);
    }
  };

  const handleBuyPotion = (potionId: PotionId, name: string) => {
    const res = buyPotion(potionId);
    if (res.ok) {
      playBuy();
      showFeedback(`Purchased +1 ${name}!`, true);
    } else {
      playDenied();
      showFeedback(res.reason ?? 'Cannot purchase potion.', false);
    }
  };

  const handleEquipSpecial = (abilityId: SpecialAbilityId, name: string) => {
    playClick();
    equipSpecial(abilityId);
    showFeedback(`Equipped Special Ability: ${name}`, true);
  };

  const tabs: { id: ArmoryTab; label: string; count: number; icon: React.ReactNode }[] = [
    { id: 'armor', label: 'Armor', count: TIER_LIST.length, icon: <Shield className="h-4 w-4" /> },
    { id: 'weapons', label: 'Weapons', count: WEAPON_LIST.length, icon: <Swords className="h-4 w-4" /> },
    {
      id: 'specials',
      label: 'Specials',
      count: SPECIAL_ABILITY_LIST.length,
      icon: <Sparkles className="h-4 w-4" />,
    },
    {
      id: 'potions',
      label: 'Counter Potions',
      count: POTION_LIST.length,
      icon: <Droplets className="h-4 w-4" />,
    },
  ];

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-40 flex h-[100dvh] max-h-[100dvh] items-center justify-center bg-[#090607]/85 p-2 sm:p-4 lg:justify-end lg:bg-transparent"
      style={{
        paddingTop: 'max(0.6rem, var(--sat))',
        paddingBottom: 'max(0.75rem, var(--sab))',
        paddingLeft: 'max(0.6rem, var(--sal))',
        paddingRight: 'max(0.6rem, var(--sar))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Armory and Shop"
    >
      {/* Desktop / iPad Landscape Split-Screen Live 3D Samurai Preview Badge with Test Swing, Test Special & Try-Before-You-Buy Status */}
      <div className="pointer-events-auto fixed bottom-4 left-4 hidden max-w-[320px] rounded-2xl border border-amber-400/40 bg-[#120d0f]/94 p-3 text-xs text-[#f5efe6] shadow-2xl lg:block xl:max-w-[380px]">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-300">
            Live 3D Dojo Preview
          </div>
          {isPreviewingAny && (
            <button
              type="button"
              onClick={() => {
                playClick();
                setArmoryPreviewArmor?.(null);
                setArmoryPreviewWeapon?.(null);
              }}
              aria-label="Reset 3D Preview to equipped gear"
              className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-950/80 px-2.5 text-[10px] font-black uppercase tracking-wider text-sky-200 hover:border-sky-300 ${FOCUS_RING}`}
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {isPreviewingAny ? (
          <div className="mt-1 rounded-lg border border-sky-400/45 bg-sky-950/60 px-2 py-1 text-[11px] font-extrabold text-sky-200">
            Previewing: {previewLabelParts.join(' · ')}
          </div>
        ) : (
          <div className="mt-0.5 text-[11px] font-semibold text-[#c7bdb3]">
            Click Preview on any Tier or Weapon to try it live!
          </div>
        )}

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              playClick();
              triggerArmoryPreview?.('weapon_flourish', {
                weaponId: armoryPreviewWeapon ?? profile.equippedWeapon,
                tierId: armoryPreviewArmor ?? profile.equippedArmor,
              });
            }}
            className={`crimson-cta flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 text-[11px] font-black uppercase tracking-wider text-white ${FOCUS_RING}`}
          >
            <Swords className="h-3.5 w-3.5 shrink-0" />
            <span>Test Swing</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick();
              triggerArmoryPreview?.('special_preview', {
                abilityId: profile.equippedSpecial,
              });
            }}
            className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-400/55 bg-[#261a12] px-2.5 text-[11px] font-black uppercase tracking-wider text-amber-200 transition-colors hover:border-amber-300 hover:bg-[#332217] ${FOCUS_RING}`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>Test Special</span>
          </button>
        </div>
      </div>

      <div className="iron-panel pointer-events-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-amber-400/35 lg:max-w-[580px] xl:max-w-[700px]">
        {/* Header — Single X Close Button Always Pinned Top-Right on Title Row */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#140e11] px-4 py-3">
          <div className="order-1 min-w-0 flex-1">
            <h2 className="text-lg font-black uppercase tracking-[0.14em] text-[#f5efe6] sm:text-xl">
              Armory &amp; Shop
            </h2>
            <p className="truncate text-xs text-[#a89f96]">
              {profile.label} · Your Weapon Is Your Name
            </p>
          </div>

          <div className="order-3 flex w-full items-center gap-2 sm:order-2 sm:w-auto">
            <div className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-400/35 bg-[#1e1610] px-3 text-sm font-black text-amber-300">
              <Coins className="h-4 w-4 text-amber-400" />
              <span>
                {profile.infiniteHydrobucks ? '∞' : profile.hydrobucks.toLocaleString()}
              </span>
              <span className="text-[11px] font-bold uppercase text-amber-200/80">Hydrobucks</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Armory and Shop"
            className={`order-2 flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-[#20181b] text-[#f5efe6] transition-colors hover:border-red-400 hover:text-red-300 sm:order-3 ${FOCUS_RING}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs — Active Tab Unmistakably Highlighted, Inactive Neutral */}
        <div
          className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-white/10 bg-[#110c0e] px-3 py-2 sm:grid-cols-4 xl:flex xl:flex-row"
          role="tablist"
          aria-label="Armory categories"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                onClick={() => {
                  playClick();
                  setActiveTab(tab.id);
                }}
                aria-selected={active}
                className={`flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-extrabold uppercase tracking-wide transition-colors xl:shrink-0 xl:px-3.5 xl:text-sm xl:tracking-wider ${FOCUS_RING} ${
                  active
                    ? 'border-amber-400 bg-gradient-to-b from-red-700 to-red-900 text-white shadow'
                    : 'border-white/10 bg-[#1a1316] text-[#c7bdb3] hover:border-white/25 hover:text-white'
                }`}
              >
                {tab.icon}
                <span className="truncate">
                  {tab.id === 'potions' ? (
                    <>
                      <span className="xl:hidden">Potions</span>
                      <span className="hidden xl:inline">{tab.label}</span>
                    </>
                  ) : (
                    tab.label
                  )}
                </span>
                <span
                  className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-amber-400/25 text-amber-200' : 'bg-black/40 text-[#a89f96]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Feedback Strip */}
        {feedback && (
          <div
            className={`flex shrink-0 items-center justify-between gap-2 border-b px-4 py-2 text-xs font-bold ${
              feedback.ok
                ? 'border-emerald-500/30 bg-emerald-950/90 text-emerald-200'
                : 'border-red-500/30 bg-red-950/90 text-red-200'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="cursor-pointer px-2 py-0.5 text-[11px] underline opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Content Scroll Area — Native 1-Finger iOS/iPadOS Touch Scrolling */}
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-3 sm:p-4"
          style={{
            touchAction: 'pan-y',
            WebkitOverflowScrolling: 'touch',
            paddingBottom: 'max(2rem, calc(var(--sab) + 1.5rem))',
          }}
        >
          {/* ARMOR TAB */}
          {activeTab === 'armor' && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-white/10 bg-[#140f12] px-3 py-2 text-[11px] text-[#c7bdb3]">
                <strong className="text-amber-300">Legend:</strong> Rarer tiers grant faster
                movement &amp; shorter cooldowns ·{' '}
                <span className="font-bold text-amber-300">* Win Only</span> = Unlock by winning
                Tournament or Shadow King battles.
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {TIER_LIST.map((tier) => {
                  const unlocked = profile.unlockedArmors.includes(tier.id);
                  const equipped = profile.equippedArmor === tier.id;
                  const isPreviewing = armoryPreviewArmor === tier.id;
                  const canAfford = profile.infiniteHydrobucks || profile.hydrobucks >= tier.price;
                  const deficit = Math.max(0, tier.price - profile.hydrobucks);

                  return (
                    <div
                      key={tier.id}
                      className={`flex flex-col justify-between rounded-xl border p-3 transition-colors ${
                        isPreviewing
                          ? 'border-sky-400 bg-[#121e28]'
                          : equipped
                            ? 'border-amber-400 bg-[#251a14]'
                            : 'border-white/10 bg-[#161114]'
                      }`}
                    >
                      <div>
                        {/* Color Swatch Strip */}
                        <div
                          className="mb-2.5 h-3 w-full rounded-full border border-white/20"
                          style={{
                            background: `linear-gradient(90deg, ${tier.material.primaryHex} 0%, ${tier.material.accentHex} 60%, ${tier.material.emissiveHex} 100%)`,
                          }}
                        />
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-widest text-[#a89f96]">
                              Tier #{tier.rank}
                            </div>
                            <h3 className="flex items-center gap-1.5 text-sm font-black text-white">
                              {tier.id === 'golden_crown' && (
                                <Crown className="h-4 w-4 text-amber-400" />
                              )}
                              {tier.name}
                            </h3>
                          </div>

                          {tier.starter && (
                            <span className="rounded-md bg-emerald-900/90 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-200">
                              Starter
                            </span>
                          )}
                          {tier.winOnly && (
                            <span className="rounded-md border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-300">
                              * Win Only
                            </span>
                          )}
                        </div>

                        <p className="mt-1.5 text-[11px] text-[#a89f96]">
                          Speed +{tier.speedBonus.toFixed(2)} · Cooldown{' '}
                          {Math.round(tier.cooldownScale * 100)}%
                        </p>
                      </div>

                      <div className="mt-3 flex flex-col gap-1.5">
                        {!equipped && (
                          <button
                            type="button"
                            onClick={() => {
                              playClick();
                              setArmoryPreviewArmor?.(isPreviewing ? null : tier.id);
                            }}
                            aria-pressed={isPreviewing}
                            className={`hidden min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border text-[11px] font-extrabold uppercase tracking-wider transition-colors lg:flex ${FOCUS_RING} ${
                              isPreviewing
                                ? 'border-sky-300 bg-sky-950/90 text-sky-200'
                                : 'border-sky-400/40 bg-[#131b22] text-sky-200 hover:border-sky-300'
                            }`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{isPreviewing ? 'Previewing' : 'Preview 3D'}</span>
                          </button>
                        )}
                        {equipped ? (
                          <div className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 text-xs font-black uppercase text-amber-300">
                            <Check className="h-4 w-4" />
                            Equipped
                          </div>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              playClick();
                              equipArmor(tier.id);
                              showFeedback(`Equipped ${tier.name} Armor!`, true);
                            }}
                            className={`min-h-[44px] w-full cursor-pointer rounded-lg border border-white/20 bg-[#251d21] text-xs font-extrabold uppercase tracking-wider text-white hover:border-amber-400/60 hover:bg-[#32262c] ${FOCUS_RING}`}
                          >
                            Equip
                          </button>
                        ) : tier.winOnly ? (
                          <div className="flex min-h-[44px] flex-col items-center justify-center rounded-lg border border-amber-500/30 bg-[#1c1610] px-2 text-center text-[11px] font-bold text-amber-300/90">
                            <span className="flex items-center gap-1">
                              <Lock className="h-3 w-3" />* Win Only
                            </span>
                            <span className="text-[9px] text-amber-200/75">
                              Win Tournament or Shadow King
                            </span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuyArmor(tier.id, tier.name)}
                            className={`flex min-h-[44px] w-full flex-col items-center justify-center rounded-lg px-2 text-xs font-black uppercase tracking-wider transition-colors ${FOCUS_RING} ${
                              canAfford
                                ? 'crimson-cta cursor-pointer text-white'
                                : 'cursor-not-allowed border border-white/10 bg-[#1a1518] text-[#9b8f88]'
                            }`}
                          >
                            <span className="flex items-center gap-1">
                              <Coins className="h-3.5 w-3.5" />
                              Buy {tier.price.toLocaleString()} HB
                            </span>
                            {!canAfford && (
                              <span className="text-[9px] font-bold text-red-300/90">
                                Need +{deficit.toLocaleString()} HB
                              </span>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* WEAPONS TAB */}
          {activeTab === 'weapons' && (
            <div className="space-y-2.5">
              {/* Availability Lock Legend */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-white/10 bg-[#140f12] px-3 py-2 text-[11px] text-[#c7bdb3]">
                <strong className="text-amber-300">Unlock Key:</strong>
                <span>
                  <strong className="text-orange-300">▲ Must Buy</strong> = Shop (Hydrobucks)
                </span>
                <span>
                  <strong className="text-amber-300">* Win Only</strong> = Win Tournament / Shadow
                  King
                </span>
                <span>
                  <strong className="text-yellow-300">● Creator Only</strong> = Acer (Creator)
                  Profile
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {WEAPON_LIST.map((weapon) => {
                  const unlocked = profile.unlockedWeapons.includes(weapon.id);
                  const equipped = profile.equippedWeapon === weapon.id;
                  const isPreviewing = armoryPreviewWeapon === weapon.id;
                  const canAfford = profile.infiniteHydrobucks || profile.hydrobucks >= weapon.price;
                  const deficit = Math.max(0, weapon.price - profile.hydrobucks);

                  return (
                    <div
                      key={weapon.id}
                      className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                        isPreviewing
                          ? 'border-sky-400 bg-[#121e28]'
                          : equipped
                            ? 'border-amber-400 bg-[#251a14]'
                            : 'border-white/10 bg-[#161114]'
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-black uppercase tracking-wide text-white">
                              {weapon.displayName}
                            </h3>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-[#a89f96]">
                              {weapon.archetype} · Fighter Name: {weapon.displayName}
                            </span>
                          </div>

                          {weapon.starter && (
                            <span className="rounded-md bg-emerald-900/90 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-200">
                              Starter
                            </span>
                          )}
                          {weapon.mustBuy && (
                            <span className="rounded-md border border-orange-400/50 bg-orange-950/90 px-2 py-0.5 text-[10px] font-extrabold uppercase text-orange-200">
                              ▲ Must Buy
                            </span>
                          )}
                          {weapon.winOnly && (
                            <span className="rounded-md border border-amber-400/50 bg-amber-950/90 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-200">
                              * Win Only
                            </span>
                          )}
                          {weapon.creatorOnly && (
                            <span className="rounded-md border border-yellow-300/60 bg-yellow-950/90 px-2 py-0.5 text-[10px] font-extrabold uppercase text-yellow-200">
                              ● Creator Only
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-xs text-[#c7bdb3]">{weapon.description}</p>

                        {/* Signature Technique Tactical Loop Callout */}
                        <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-amber-400/25 bg-[#1c1411] px-2.5 py-1.5 text-[11px] leading-snug text-amber-100">
                          <Sparkles
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400"
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="font-black uppercase tracking-wide text-amber-300">
                              Technique:{' '}
                            </strong>
                            {WEAPON_SIGNATURE_TECHNIQUES[weapon.id]}
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold text-[#a89f96]">
                          <span>Range: {weapon.range}</span>
                          <span>·</span>
                          <span>CD: {weapon.cooldown.toFixed(2)}s</span>
                          {weapon.aoeRadius > 0 && (
                            <>
                              <span>·</span>
                              <span className="text-orange-300">Blast: {weapon.aoeRadius}</span>
                            </>
                          )}
                          {weapon.projectileCount > 1 && (
                            <>
                              <span>·</span>
                              <span className="text-amber-300">
                                {weapon.projectileCount}x Stars
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-col gap-1.5">
                        {!equipped && (
                          <button
                            type="button"
                            onClick={() => {
                              playClick();
                              setArmoryPreviewWeapon?.(isPreviewing ? null : weapon.id);
                            }}
                            aria-pressed={isPreviewing}
                            className={`hidden min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border text-[11px] font-extrabold uppercase tracking-wider transition-colors lg:flex ${FOCUS_RING} ${
                              isPreviewing
                                ? 'border-sky-300 bg-sky-950/90 text-sky-200'
                                : 'border-sky-400/40 bg-[#131b22] text-sky-200 hover:border-sky-300'
                            }`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{isPreviewing ? 'Previewing' : 'Preview 3D'}</span>
                          </button>
                        )}
                        {equipped ? (
                          <div className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 text-xs font-black uppercase text-amber-300">
                            <Check className="h-4 w-4" />
                            Equipped
                          </div>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              playClick();
                              equipWeapon(weapon.id);
                              showFeedback(
                                `Equipped ${weapon.displayName}! Your fighter name is now ${weapon.displayName}.`,
                                true,
                              );
                            }}
                            className={`min-h-[44px] w-full cursor-pointer rounded-lg border border-white/20 bg-[#251d21] text-xs font-extrabold uppercase tracking-wider text-white hover:border-amber-400/60 hover:bg-[#32262c] ${FOCUS_RING}`}
                          >
                            Equip
                          </button>
                        ) : weapon.creatorOnly ? (
                          <div className="flex min-h-[44px] flex-col items-center justify-center rounded-lg border border-yellow-500/30 bg-[#1c1810] px-2 text-center text-[11px] font-bold text-yellow-300/90">
                            <span className="flex items-center gap-1">
                              <Crown className="h-3.5 w-3.5" />● Creator Exclusive
                            </span>
                            <span className="text-[9px] text-yellow-200/75">
                              Switch to Acer (Creator) Profile on Title
                            </span>
                          </div>
                        ) : weapon.winOnly ? (
                          <div className="flex min-h-[44px] flex-col items-center justify-center rounded-lg border border-amber-500/30 bg-[#1c1610] px-2 text-center text-[11px] font-bold text-amber-300/90">
                            <span className="flex items-center gap-1">
                              <Lock className="h-3.5 w-3.5" />* Win Only
                            </span>
                            <span className="text-[9px] text-amber-200/75">
                              Win Tournament or Shadow King to Unlock
                            </span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuyWeapon(weapon.id, weapon.displayName)}
                            className={`flex min-h-[44px] w-full flex-col items-center justify-center rounded-lg px-2 text-xs font-black uppercase tracking-wider ${FOCUS_RING} ${
                              canAfford
                                ? 'crimson-cta cursor-pointer text-white'
                                : 'cursor-not-allowed border border-white/10 bg-[#1a1518] text-[#9b8f88]'
                            }`}
                          >
                            <span className="flex items-center gap-1">
                              <Coins className="h-3.5 w-3.5" />
                              Buy {weapon.price.toLocaleString()} HB
                            </span>
                            {!canAfford && (
                              <span className="text-[9px] font-bold text-red-300/90">
                                Need +{deficit.toLocaleString()} HB
                              </span>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SPECIAL ABILITIES TAB */}
          {activeTab === 'specials' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {SPECIAL_ABILITY_LIST.map((ability) => {
                const equipped = profile.equippedSpecial === ability.id;
                const counterPotion = POTIONS[ability.counterPotion];

                return (
                  <div
                    key={ability.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 ${
                      equipped
                        ? 'border-amber-400 bg-[#251a14]'
                        : 'border-white/10 bg-[#161114]'
                    }`}
                  >
                    <div>
                      <div className="mb-2 flex items-center gap-2">
                        <span
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20"
                          style={{ backgroundColor: `${ability.colorHex}33` }}
                        >
                          <Flame className="h-5 w-5" style={{ color: ability.colorHex }} />
                        </span>
                        <div>
                          <h3 className="text-base font-black text-white">{ability.name}</h3>
                          <span className="text-[11px] font-bold text-[#a89f96]">
                            {ability.hitsDamage} Hits · {ability.cooldown}s CD
                          </span>
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed text-[#c7bdb3]">
                        {ability.description}
                      </p>

                      <div className="mt-3 rounded-lg border border-white/10 bg-[#110d0f] p-2 text-[11px]">
                        <span className="font-bold uppercase tracking-wider text-[#a89f96]">
                          Blocked By:{' '}
                        </span>
                        <span className="font-extrabold" style={{ color: counterPotion.colorHex }}>
                          {counterPotion.name}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4">
                      {equipped ? (
                        <div className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 text-xs font-black uppercase text-amber-300">
                          <Check className="h-4 w-4" />
                          Equipped
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEquipSpecial(ability.id, ability.name)}
                          className={`crimson-cta min-h-[44px] w-full cursor-pointer rounded-lg text-xs font-black uppercase tracking-wider text-white ${FOCUS_RING}`}
                        >
                          Select Special
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* COUNTER POTIONS TAB */}
          {activeTab === 'potions' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-sky-400/30 bg-[#111922] px-3.5 py-2.5 text-xs text-sky-100">
                <strong className="uppercase tracking-wider text-sky-300">
                  Reactive Counter Rule:{' '}
                </strong>
                Drink the matching potion <strong>at the exact time</strong> an enemy casts their
                Special Ability on you to block all damage!
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {POTION_LIST.map((potion) => {
                  const blocksAbility = SPECIAL_ABILITIES[potion.countersAbility];
                  const stock = profile.potions[potion.id] ?? 0;
                  const canAfford = profile.infiniteHydrobucks || profile.hydrobucks >= potion.price;
                  const deficit = Math.max(0, potion.price - profile.hydrobucks);

                  return (
                    <div
                      key={potion.id}
                      className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#161114] p-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/20"
                              style={{ backgroundColor: potion.colorHex }}
                              title={`Hotkey [${potion.hotkey}]`}
                            >
                              {getPotionIcon(potion.id)}
                            </span>
                            <div>
                              <h3 className="text-sm font-black text-white">
                                [{potion.hotkey}] {potion.name}
                              </h3>
                              <span className="text-[11px] font-bold text-amber-300">
                                Stock: {profile.infinitePotions ? '∞ Unlimited' : stock}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 rounded-lg border border-white/10 bg-[#110d0f] p-2 text-xs">
                          <span className="font-bold uppercase tracking-wider text-[#a89f96]">
                            Blocks:{' '}
                          </span>
                          <span
                            className="font-black uppercase"
                            style={{ color: blocksAbility.colorHex }}
                          >
                            {blocksAbility.name}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-[#c7bdb3]">{potion.description}</p>
                      </div>

                      <div className="mt-4">
                        {profile.infinitePotions ? (
                          <div className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-emerald-400/35 bg-[#122018] px-2 text-[11px] font-black uppercase tracking-wide text-emerald-300">
                            <Check className="h-3.5 w-3.5 shrink-0" />
                            <span>∞ Unlimited · Ready in Battle</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuyPotion(potion.id, potion.name)}
                            className={`flex min-h-[44px] w-full flex-col items-center justify-center rounded-lg px-2 text-xs font-black uppercase tracking-wider ${FOCUS_RING} ${
                              canAfford
                                ? 'crimson-cta cursor-pointer text-white'
                                : 'cursor-not-allowed border border-white/10 bg-[#1a1518] text-[#9b8f88]'
                            }`}
                          >
                            <span className="flex items-center gap-1">
                              <Coins className="h-3.5 w-3.5" />
                              Buy +1 ({potion.price} HB)
                            </span>
                            {!canAfford && (
                              <span className="text-[9px] font-bold text-red-300/90">
                                Need +{deficit.toLocaleString()} HB
                              </span>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

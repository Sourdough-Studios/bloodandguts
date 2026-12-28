import React, { useEffect, useState } from 'react';
import {
  Check,
  CloudLightning,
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
  Zap,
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
  hasStormArmor,
} from '../game/catalog';
import type { PotionId, SpecialAbilityId, TierId, WeaponId } from '../game/types';
import { useGameStore } from '../store/gameStore';

export interface ArmoryShopModalProps {
  onClose?: () => void;
}

type ArmoryTab = 'armor' | 'weapons' | 'specials' | 'potions';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8be5a] focus-visible:ring-offset-1 focus-visible:ring-offset-[#120e0c]';

function getPotionIcon(potionId: PotionId) {
  switch (potionId) {
    case 'flame_resistance_potion':
      return <Flame className="h-4 w-4 shrink-0 text-[#14100e]" aria-hidden="true" />;
    case 'water_bottle':
      return <Droplets className="h-4 w-4 shrink-0 text-[#14100e]" aria-hidden="true" />;
    case 'gold_resistance_potion':
      return <Shield className="h-4 w-4 shrink-0 text-[#14100e]" aria-hidden="true" />;
  }
}

export const ArmoryShopModal: React.FC<ArmoryShopModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<ArmoryTab>('armor');
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const activeProfileId = useGameStore((s) => s.activeProfileId);
  const profiles = useGameStore((s) => s.profiles);
  const muted = useGameStore((s) => s.muted);
  const closeArmory = useGameStore((s) => s.closeArmory);
  const startSparringDojo = useGameStore((s) => s.startSparringDojo);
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

  const profile = profiles[activeProfileId];
  const isPreviewingAny = Boolean(armoryPreviewArmor || armoryPreviewWeapon);
  const previewLabelParts: string[] = [];
  if (armoryPreviewArmor) previewLabelParts.push(`${TIERS[armoryPreviewArmor].name} Armor`);
  if (armoryPreviewWeapon) previewLabelParts.push(WEAPONS[armoryPreviewWeapon].displayName);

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
    { id: 'armor', label: 'Armor', count: TIER_LIST.length, icon: <Shield className="h-3.5 w-3.5 shrink-0" /> },
    { id: 'weapons', label: 'Weapons', count: WEAPON_LIST.length, icon: <Swords className="h-3.5 w-3.5 shrink-0" /> },
    {
      id: 'specials',
      label: 'Specials',
      count: SPECIAL_ABILITY_LIST.length,
      icon: <Sparkles className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      id: 'potions',
      label: 'Potions',
      count: POTION_LIST.length,
      icon: <Droplets className="h-3.5 w-3.5 shrink-0" />,
    },
  ];

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-40 flex h-[100dvh] max-h-[100dvh] items-center justify-center bg-[#0c0907]/88 p-2 sm:p-4 lg:justify-end lg:bg-transparent"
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
      {/* Desktop / iPad Landscape Split-Screen Live 3D Samurai Preview Badge */}
      <div className="woodblock-panel pointer-events-auto fixed bottom-4 left-4 hidden max-w-[320px] p-3 text-xs text-[#f4ead5] lg:block xl:max-w-[380px]">
        <div className="flex items-center justify-between gap-2">
          <div className="font-woodblock text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#e8be5a]">
            Live 3D Dojo Forge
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
              className={`font-stat inline-flex min-h-[44px] cursor-pointer items-center gap-1 border border-[#58b8d6]/55 bg-[#11222b] px-2.5 text-[10px] font-extrabold uppercase tracking-wider text-[#9ee0f5] hover:border-[#9ee0f5] ${FOCUS_RING}`}
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {isPreviewingAny ? (
          <div className="font-stat mt-1 border-l-2 border-[#58b8d6] bg-[#11222b] px-2 py-1 text-[11px] font-bold text-[#a8e2f7]">
            Previewing: {previewLabelParts.join(' · ')}
          </div>
        ) : (
          <div className="font-stat mt-0.5 text-[11px] text-[#c4b59c]">
            Click Preview 3D on any Tier or Weapon to inspect it live!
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
            className={`katana-cta font-stat flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 px-2.5 text-xs font-extrabold uppercase tracking-wider text-[#f8efd9] ${FOCUS_RING}`}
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
            className={`font-stat flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 border border-[#d9a438]/60 bg-[#251a12] px-2.5 text-xs font-extrabold uppercase tracking-wider text-[#e8be5a] transition-colors hover:border-[#e8be5a] hover:bg-[#312217] ${FOCUS_RING}`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#e8be5a]" />
            <span>Test Special</span>
          </button>
        </div>
      </div>

      <div className="woodblock-panel pointer-events-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl flex-col overflow-hidden overflow-x-hidden lg:h-[min(88dvh,740px)] lg:max-w-[580px] xl:max-w-[700px]">
        {/* Header — Single X Close Button Always Pinned Top-Right on Title Row */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#d9a438]/30 bg-[#17110e] px-4 py-3">
          <div className="order-1 min-w-0 flex-1">
            <h2 className="font-brush text-lg uppercase tracking-[0.1em] text-[#f4ead5] sm:text-xl">
              Armory &amp; Forge
            </h2>
            <div className="font-stat mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#b4a68e]">
              <span className="truncate">{profile.label} · Your Weapon Is Your Name</span>
              <span className="inline-flex shrink-0 items-center border border-[#d9a438]/40 bg-[#221912] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#e8be5a]">
                {profile.unlockedArmors.length}/{TIER_LIST.length} Armor ·{' '}
                {profile.unlockedWeapons.length}/{WEAPON_LIST.length} Weapons
              </span>
            </div>
          </div>

          <div className="order-3 flex w-full items-center justify-between gap-2 sm:order-2 sm:w-auto sm:justify-end">
            <div className="font-stat flex min-h-[44px] items-center gap-1.5 border border-[#d9a438]/55 bg-[#221910] px-2.5 text-sm font-extrabold text-[#e8be5a] sm:px-3">
              <Coins className="h-4 w-4 shrink-0 text-[#e8be5a]" />
              <span>
                {profile.infiniteHydrobucks ? '∞' : profile.hydrobucks.toLocaleString()}
              </span>
              <span className="text-[10px] font-bold uppercase text-[#d9a438]/85 sm:text-[11px]">
                HB
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                playClick();
                startSparringDojo();
              }}
              className={`font-stat flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border border-[#58b8d6]/65 bg-[#10242e] px-2.5 text-[11px] font-extrabold uppercase tracking-wider text-[#a8e2f7] transition-colors hover:border-[#7be2fa] hover:bg-[#163442] sm:px-3 sm:text-xs ${FOCUS_RING}`}
            >
              <Swords className="h-3.5 w-3.5 shrink-0 text-[#7be2fa]" />
              <span>Sparring Dojo</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Armory and Shop"
            className={`order-2 flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center border border-[#d9a438]/30 bg-[#221914] text-[#f4ead5] transition-colors hover:border-[#cf2a1e] hover:text-[#f27a72] sm:order-3 ${FOCUS_RING}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs — Katana-Edge Woodblock Tabs (Fixed 2x2 mobile / 4-col sm+, zero horizontal overflow or truncation) */}
        <div
          className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-[#d9a438]/25 bg-[#120e0c] px-3 py-2 sm:grid-cols-4"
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
                className={`font-stat flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1 border px-1.5 text-xs font-extrabold uppercase tracking-wide transition-colors xl:gap-1.5 xl:px-2.5 xl:text-sm ${FOCUS_RING} ${
                  active
                    ? 'border-[#e8be5a] bg-[#a81e14] text-[#f8efd9]'
                    : 'border-[#d9a438]/20 bg-[#1a1411] text-[#c4b59c] hover:border-[#d9a438]/55 hover:text-[#f4ead5]'
                }`}
              >
                {tab.icon}
                <span className="whitespace-nowrap">{tab.label}</span>
                <span
                  className={`font-stat shrink-0 px-1 py-0.5 text-[10px] ${
                    active ? 'bg-black/35 text-[#f7d894]' : 'bg-black/40 text-[#b4a68e]'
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
            className={`font-stat flex shrink-0 items-center justify-between gap-2 border-b px-4 py-2 text-xs font-bold ${
              feedback.ok
                ? 'border-[#479c73]/40 bg-[#12261d] text-[#a5e8c6]'
                : 'border-[#cf2a1e]/45 bg-[#2b100e] text-[#f5b4ae]'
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

        {/* Content Scroll Area — Native 1-Finger iOS/iPadOS Touch Scrolling, zero X overflow */}
        <div
          className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain p-3 sm:p-4"
          style={{
            touchAction: 'pan-y',
            WebkitOverflowScrolling: 'touch',
            paddingBottom: 'max(2rem, calc(var(--sab) + 1.5rem))',
          }}
        >
          {/* ARMOR TAB */}
          {activeTab === 'armor' && (
            <div className="space-y-2.5">
              <div className="washi-card font-stat px-3 py-2 text-[11px] font-bold text-[#2b2019]">
                <strong className="text-[#9c1d13]">Legend:</strong> Rarer tiers grant faster
                movement &amp; shorter cooldowns ·{' '}
                <span className="font-extrabold text-[#9c1d13]">* Win Only</span> = Unlock by
                winning Tournament or Shadow King ·{' '}
                <span className="font-extrabold text-[#7a520a]">● Creator Only</span> = Acer
                (Creator) Profile Exclusive.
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
                      className={`flex flex-col justify-between border p-3 transition-colors ${
                        isPreviewing
                          ? 'border-2 border-[#58b8d6] bg-[#122029]'
                          : equipped
                            ? 'border-2 border-[#e8be5a] bg-[#261b12]'
                            : 'border-[#d9a438]/25 bg-[#1b1511]'
                      }`}
                    >
                      <div>
                        {/* Lacquer Color Swatch Bar */}
                        <div
                          className="mb-2.5 h-2.5 w-full border border-[#f4ead5]/25"
                          style={{
                            background: `linear-gradient(90deg, ${tier.material.primaryHex} 0%, ${tier.material.accentHex} 60%, ${tier.material.emissiveHex} 100%)`,
                          }}
                        />
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="font-stat text-[10px] font-bold uppercase tracking-widest text-[#b4a68e]">
                            Tier #{tier.rank}
                          </div>

                          {tier.starter && (
                            <span className="font-stat shrink-0 whitespace-nowrap border border-[#479c73]/50 bg-[#12261d] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#9de3be]">
                              Starter
                            </span>
                          )}
                          {tier.winOnly && (
                            <span className="hanko-stamp shrink-0 -rotate-2 whitespace-nowrap px-1.5 py-0.5 text-[9px] font-black uppercase">
                              * Win Only
                            </span>
                          )}
                          {tier.creatorOnly && (
                            <span className="font-stat shrink-0 whitespace-nowrap border border-[#e8be5a]/70 bg-[#2e230d] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#f7de88]">
                              ● Creator Only
                            </span>
                          )}
                        </div>
                        <h3 className="font-woodblock mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-sm font-extrabold text-[#f4ead5]">
                          {tier.id === 'golden_crown' && (
                            <Crown className="h-3.5 w-3.5 shrink-0 text-[#e8be5a]" />
                          )}
                          <span>{tier.name}</span>
                        </h3>

                        <p className="font-stat mt-1.5 text-[11px] text-[#b4a68e]">
                          Speed +{tier.speedBonus.toFixed(2)} · Cooldown{' '}
                          {Math.round(tier.cooldownScale * 100)}%
                        </p>

                        {(tier.armorLightning || hasStormArmor(tier.id)) && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1">
                            {tier.armorLightning && (
                              <div
                                title={`${tier.armorLightning.label} (Heavy, 3rd Hit, or Parry Riposte)`}
                                className="font-stat inline-flex max-w-full items-center gap-1 whitespace-nowrap border px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.04em]"
                                style={{
                                  borderColor: `${tier.armorLightning.boltHex}88`,
                                  backgroundColor: `${tier.armorLightning.boltHex}1a`,
                                  color: tier.armorLightning.boltHex,
                                }}
                              >
                                <Zap className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span>
                                  {tier.armorLightning.piercing
                                    ? 'Piercing Lightning'
                                    : 'Shoots Lightning'}
                                </span>
                              </div>
                            )}
                            {hasStormArmor(tier.id) && (
                              <div
                                title="Unlocks Ultimate Move: Storm ([Q] / Storm button — 3-hit tempest AOE)"
                                className="font-stat inline-flex max-w-full items-center gap-1 whitespace-nowrap border border-[#67e8f9]/75 bg-[#0b2a3d] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.04em] text-[#a5f3fc]"
                              >
                                <CloudLightning className="h-3 w-3 shrink-0 text-[#67e8f9]" aria-hidden="true" />
                                <span>Storm Move</span>
                              </div>
                            )}
                          </div>
                        )}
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
                            className={`font-stat hidden min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 border text-[11px] font-extrabold uppercase tracking-wider transition-colors lg:flex ${FOCUS_RING} ${
                              isPreviewing
                                ? 'border-[#58b8d6] bg-[#112530] text-[#a8e2f7]'
                                : 'border-[#58b8d6]/40 bg-[#131d23] text-[#9ad5ea] hover:border-[#58b8d6]'
                            }`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{isPreviewing ? 'Previewing' : 'Preview 3D'}</span>
                          </button>
                        )}
                        {equipped ? (
                          <div className="font-stat flex min-h-[44px] items-center justify-center gap-1.5 border border-[#e8be5a]/70 bg-[#2e2112] text-xs font-extrabold uppercase tracking-wider text-[#e8be5a]">
                            <Check className="h-4 w-4" />
                            Equipped
                          </div>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (!muted) soundEngine.playEquipClang();
                              equipArmor(tier.id);
                              showFeedback(`Equipped ${tier.name} Armor!`, true);
                            }}
                            className={`font-stat min-h-[44px] w-full cursor-pointer border border-[#d9a438]/40 bg-[#251d17] text-xs font-extrabold uppercase tracking-wider text-[#f4ead5] hover:border-[#e8be5a] hover:bg-[#31251c] ${FOCUS_RING}`}
                          >
                            Equip
                          </button>
                        ) : tier.creatorOnly ? (
                          <div className="font-stat flex min-h-[44px] flex-col items-center justify-center border border-[#e8be5a]/40 bg-[#1f1a10] px-2 text-center text-[11px] font-bold text-[#f7de88]">
                            <span className="flex items-center gap-1 whitespace-nowrap">
                              <Crown className="h-3.5 w-3.5 shrink-0" />● Creator Exclusive
                            </span>
                            <span className="text-[9px] text-[#c4b59c]">
                              Acer (Creator) Profile Only
                            </span>
                          </div>
                        ) : tier.winOnly ? (
                          <div className="font-stat flex min-h-[44px] flex-col items-center justify-center border border-[#d9a438]/35 bg-[#1d1610] px-2 text-center text-[11px] font-bold text-[#e8be5a]/90">
                            <span className="flex items-center gap-1">
                              <Lock className="h-3 w-3" />* Win Only
                            </span>
                            <span className="text-[9px] text-[#c4b59c]">
                              Win Tournament or Shadow King
                            </span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuyArmor(tier.id, tier.name)}
                            className={`font-stat flex min-h-[44px] w-full flex-col items-center justify-center px-2 text-xs font-extrabold uppercase tracking-wider transition-colors ${FOCUS_RING} ${
                              canAfford
                                ? 'katana-cta cursor-pointer text-[#f8efd9]'
                                : 'cursor-not-allowed border border-[#d9a438]/15 bg-[#191411] text-[#8d8070]'
                            }`}
                          >
                            <span className="flex items-center gap-1">
                              <Coins className="h-3.5 w-3.5" />
                              Buy {tier.price.toLocaleString()} HB
                            </span>
                            {!canAfford && (
                              <span className="text-[9px] font-bold text-[#e6736a]">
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
              <div className="washi-card font-stat flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-[11px] font-bold text-[#2b2019]">
                <strong className="text-[#9c1d13]">Unlock Key:</strong>
                <span>
                  <strong className="text-[#9e4710]">▲ Must Buy</strong> = Shop (Hydrobucks)
                </span>
                <span>
                  <strong className="text-[#9c1d13]">* Win Only</strong> = Win Tournament / Shadow
                  King
                </span>
                <span>
                  <strong className="text-[#7a520a]">● Creator Only</strong> = Acer (Creator)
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
                      className={`flex flex-col justify-between border p-3.5 ${
                        isPreviewing
                          ? 'border-2 border-[#58b8d6] bg-[#122029]'
                          : equipped
                            ? 'border-2 border-[#e8be5a] bg-[#261b12]'
                            : 'border-[#d9a438]/25 bg-[#1b1511]'
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-1.5">
                          <div className="min-w-0">
                            <h3 className="font-woodblock whitespace-nowrap text-sm font-extrabold uppercase tracking-wide text-[#f4ead5] sm:text-base">
                              {weapon.displayName}
                            </h3>
                            <span className="font-stat block truncate text-[10px] font-bold uppercase tracking-wider text-[#b4a68e]">
                              {weapon.archetype} · Fighter Name: {weapon.displayName}
                            </span>
                          </div>

                          {weapon.starter && (
                            <span className="font-stat border border-[#479c73]/50 bg-[#12261d] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#9de3be]">
                              Starter
                            </span>
                          )}
                          {weapon.mustBuy && (
                            <span className="font-stat border border-[#e07a32]/60 bg-[#2e170c] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#f7c594]">
                              ▲ Must Buy
                            </span>
                          )}
                          {weapon.winOnly && (
                            <span className="hanko-stamp -rotate-2 px-1.5 py-0.5 text-[9px] font-black uppercase">
                              * Win Only
                            </span>
                          )}
                          {weapon.creatorOnly && (
                            <span className="font-stat border border-[#e8be5a]/70 bg-[#2e230d] px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-[#f7de88]">
                              ● Creator Only
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-xs text-[#cfc3ae]">{weapon.description}</p>

                        {/* Signature Move Callout (from WEAPONS catalog) */}
                        <div className="font-stat mt-2 flex items-start gap-1.5 border-l-2 border-[#d9a438] bg-[#1c1510] px-2.5 py-1.5 text-[11px] leading-snug text-[#f4ead5]">
                          <Sparkles
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#e8be5a]"
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="font-extrabold uppercase tracking-wide text-[#e8be5a]">
                              Signature:{' '}
                            </strong>
                            {weapon.signatureMove}
                          </span>
                        </div>

                        <div className="font-stat mt-2 flex flex-wrap gap-2 text-[11px] font-bold text-[#b4a68e]">
                          <span>Range: {weapon.range}</span>
                          <span>·</span>
                          <span>CD: {weapon.cooldown.toFixed(2)}s</span>
                          {weapon.aoeRadius > 0 && (
                            <>
                              <span>·</span>
                              <span className="text-[#f2994a]">Blast: {weapon.aoeRadius}</span>
                            </>
                          )}
                          {weapon.projectileCount > 1 && (
                            <>
                              <span>·</span>
                              <span className="text-[#e8be5a]">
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
                            className={`font-stat hidden min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 border text-[11px] font-extrabold uppercase tracking-wider transition-colors lg:flex ${FOCUS_RING} ${
                              isPreviewing
                                ? 'border-[#58b8d6] bg-[#112530] text-[#a8e2f7]'
                                : 'border-[#58b8d6]/40 bg-[#131d23] text-[#9ad5ea] hover:border-[#58b8d6]'
                            }`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{isPreviewing ? 'Previewing' : 'Preview 3D'}</span>
                          </button>
                        )}
                        {equipped ? (
                          <div className="font-stat flex min-h-[44px] items-center justify-center gap-1.5 border border-[#e8be5a]/70 bg-[#2e2112] text-xs font-extrabold uppercase tracking-wider text-[#e8be5a]">
                            <Check className="h-4 w-4" />
                            Equipped
                          </div>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (!muted) soundEngine.playEquipClang();
                              equipWeapon(weapon.id);
                              showFeedback(
                                `Equipped ${weapon.displayName}! Your fighter name is now ${weapon.displayName}.`,
                                true,
                              );
                            }}
                            className={`font-stat min-h-[44px] w-full cursor-pointer border border-[#d9a438]/40 bg-[#251d17] text-xs font-extrabold uppercase tracking-wider text-[#f4ead5] hover:border-[#e8be5a] hover:bg-[#31251c] ${FOCUS_RING}`}
                          >
                            Equip
                          </button>
                        ) : weapon.creatorOnly ? (
                          <div className="font-stat flex min-h-[44px] flex-col items-center justify-center border border-[#e8be5a]/35 bg-[#1f1a10] px-2 text-center text-[11px] font-bold text-[#f7de88]">
                            <span className="flex items-center gap-1">
                              <Crown className="h-3.5 w-3.5" />● Creator Exclusive
                            </span>
                            <span className="text-[9px] text-[#c4b59c]">
                              Switch to Acer (Creator) Profile on Title
                            </span>
                          </div>
                        ) : weapon.winOnly ? (
                          <div className="font-stat flex min-h-[44px] flex-col items-center justify-center border border-[#d9a438]/35 bg-[#1d1610] px-2 text-center text-[11px] font-bold text-[#e8be5a]">
                            <span className="flex items-center gap-1">
                              <Lock className="h-3.5 w-3.5" />* Win Only
                            </span>
                            <span className="text-[9px] text-[#c4b59c]">
                              Win Tournament or Shadow King to Unlock
                            </span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuyWeapon(weapon.id, weapon.displayName)}
                            className={`font-stat flex min-h-[44px] w-full flex-col items-center justify-center px-2 text-xs font-extrabold uppercase tracking-wider ${FOCUS_RING} ${
                              canAfford
                                ? 'katana-cta cursor-pointer text-[#f8efd9]'
                                : 'cursor-not-allowed border border-[#d9a438]/15 bg-[#191411] text-[#8d8070]'
                            }`}
                          >
                            <span className="flex items-center gap-1">
                              <Coins className="h-3.5 w-3.5" />
                              Buy {weapon.price.toLocaleString()} HB
                            </span>
                            {!canAfford && (
                              <span className="text-[9px] font-bold text-[#e6736a]">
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
                    className={`flex flex-col justify-between border p-4 ${
                      equipped
                        ? 'border-2 border-[#e8be5a] bg-[#261b12]'
                        : 'border-[#d9a438]/25 bg-[#1b1511]'
                    }`}
                  >
                    <div>
                      <div className="mb-2 flex items-center gap-2">
                        <span
                          className="flex h-9 w-9 items-center justify-center border border-[#f4ead5]/25"
                          style={{ backgroundColor: `${ability.colorHex}33` }}
                        >
                          <Flame className="h-5 w-5" style={{ color: ability.colorHex }} />
                        </span>
                        <div>
                          <h3 className="font-woodblock text-base font-extrabold text-[#f4ead5]">
                            {ability.name}
                          </h3>
                          <span className="font-stat text-[11px] font-bold text-[#b4a68e]">
                            {ability.hitsDamage} Hits · {ability.cooldown}s CD
                          </span>
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed text-[#cfc3ae]">
                        {ability.description}
                      </p>

                      <div className="font-stat mt-3 border border-[#d9a438]/20 bg-[#120e0c] p-2 text-[11px]">
                        <span className="font-bold uppercase tracking-wider text-[#b4a68e]">
                          Blocked By:{' '}
                        </span>
                        <span className="font-extrabold" style={{ color: counterPotion.colorHex }}>
                          {counterPotion.name}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4">
                      {equipped ? (
                        <div className="font-stat flex min-h-[44px] items-center justify-center gap-1.5 border border-[#e8be5a]/70 bg-[#2e2112] text-xs font-extrabold uppercase tracking-wider text-[#e8be5a]">
                          <Check className="h-4 w-4" />
                          Equipped
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEquipSpecial(ability.id, ability.name)}
                          className={`katana-cta font-stat min-h-[44px] w-full cursor-pointer text-xs font-extrabold uppercase tracking-wider text-[#f8efd9] ${FOCUS_RING}`}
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
              <div className="border-l-3 border-[#58b8d6] bg-[#112029] px-3.5 py-2.5 text-xs text-[#d6f0fa]">
                <strong className="font-woodblock uppercase tracking-wider text-[#8fd9f2]">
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
                      className="flex flex-col justify-between border border-[#d9a438]/25 bg-[#1b1511] p-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#14100e]/40"
                              style={{ backgroundColor: potion.colorHex }}
                              title={`Hotkey [${potion.hotkey}]`}
                            >
                              {getPotionIcon(potion.id)}
                            </span>
                            <div>
                              <h3 className="font-woodblock text-sm font-extrabold text-[#f4ead5]">
                                [{potion.hotkey}] {potion.name}
                              </h3>
                              <span className="font-stat text-[11px] font-bold text-[#e8be5a]">
                                Stock: {profile.infinitePotions ? '∞ Unlimited' : stock}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="font-stat mt-3 border border-[#d9a438]/20 bg-[#120e0c] p-2 text-xs">
                          <span className="font-bold uppercase tracking-wider text-[#b4a68e]">
                            Blocks:{' '}
                          </span>
                          <span
                            className="font-extrabold uppercase"
                            style={{ color: blocksAbility.colorHex }}
                          >
                            {blocksAbility.name}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-[#cfc3ae]">{potion.description}</p>
                      </div>

                      <div className="mt-4">
                        {profile.infinitePotions ? (
                          <div className="font-stat flex min-h-[44px] items-center justify-center gap-1.5 border border-[#479c73]/50 bg-[#12261d] px-2 text-[11px] font-extrabold uppercase tracking-wide text-[#9de3be]">
                            <Check className="h-3.5 w-3.5 shrink-0" />
                            <span>∞ Unlimited · Ready in Battle</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuyPotion(potion.id, potion.name)}
                            className={`font-stat flex min-h-[44px] w-full flex-col items-center justify-center px-2 text-xs font-extrabold uppercase tracking-wider ${FOCUS_RING} ${
                              canAfford
                                ? 'katana-cta cursor-pointer text-[#f8efd9]'
                                : 'cursor-not-allowed border border-[#d9a438]/15 bg-[#191411] text-[#8d8070]'
                            }`}
                          >
                            <span className="flex items-center gap-1">
                              <Coins className="h-3.5 w-3.5" />
                              Buy +1 ({potion.price} HB)
                            </span>
                            {!canAfford && (
                              <span className="text-[9px] font-bold text-[#e6736a]">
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

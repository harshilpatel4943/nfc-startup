import React, { useState } from 'react';
import { Wifi, Phone, MapPin, Star, MessageSquareHeart, Clock, Copy, Check, Eye, EyeOff, Navigation, Bell, ArrowLeft, ExternalLink } from 'lucide-react';
import { InstagramIcon } from '../components/common/InstagramIcon';
import { TribalDivider } from '../components/common/TribalDivider';
import { getRestaurantConfig } from '../config/restaurantConfig';

interface ConnectPageProps {
  onBackToHome: () => void;
  onOpenFeedback: () => void;
  onOpenStaffModal: () => void;
  isServiceEnabled: (id: string) => boolean;
}

export const ConnectPage: React.FC<ConnectPageProps> = ({
  onBackToHome,
  onOpenFeedback,
  onOpenStaffModal,
  isServiceEnabled,
}) => {
  const restaurantConfig = getRestaurantConfig();
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(restaurantConfig.wifiPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReviewClick = () => {
    if (restaurantConfig.googleReviewUrl) window.open(restaurantConfig.googleReviewUrl, '_blank', 'noopener,noreferrer');
  };

  const handleInstagramClick = () => {
    if (restaurantConfig.instagramUrl) window.open(restaurantConfig.instagramUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-[var(--brand-bg)] text-[var(--brand-text)] pt-16 pb-28 px-3.5 sm:px-4 cave-dark-texture select-none">
      <div className="max-w-md mx-auto space-y-4">
        {/* Header Bar */}
        <div className="flex items-center justify-between mb-2">
          <button
            onClick={onBackToHome}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-[var(--brand-surface)] border border-[var(--brand-accent)]/40 text-xs font-sans font-bold text-[var(--brand-text)] hover:text-[var(--brand-highlight)] active:scale-95 transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
            <span>HOME</span>
          </button>

          <span className="text-[10px] font-sans font-bold tracking-[0.25em] text-[var(--brand-accent)] uppercase">
            GUEST SERVICES
          </span>
        </div>

        <div className="text-center mb-4">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wider text-[var(--brand-text)]">
            CONNECT TO {restaurantConfig.name}
          </h1>
          <p className="font-serif italic text-xs text-[var(--brand-highlight)]/80 mt-1">
            "In-restaurant guest utilities, contact & reviews"
          </p>
          <div className="w-36 mx-auto my-1">
            <TribalDivider variant="minimal" />
          </div>
        </div>

        {/* 1. In-Restaurant Guest Wi-Fi Card */}
        {isServiceEnabled('wifi') && restaurantConfig.wifiNetwork && restaurantConfig.wifiPassword && <div className="rounded-2xl p-4 bg-gradient-to-b from-[var(--brand-surface)] to-[var(--brand-bg)] border border-[var(--brand-accent)]/50 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-[var(--brand-strong)]/50 border border-[var(--brand-accent)]/40 text-[var(--brand-accent)] flex items-center justify-center">
                <Wifi className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <span className="text-[10px] font-sans font-bold tracking-widest text-[var(--brand-accent)] uppercase block">
                  HIGH-SPEED INTERNET
                </span>
                <span className="font-sans font-extrabold text-sm text-[var(--brand-highlight)]">
                  Complimentary Guest Wi-Fi
                </span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded text-[9px] font-sans font-bold bg-[var(--brand-accent)]/20 text-[var(--brand-accent)] border border-[var(--brand-accent)]/30">
              Active
            </span>
          </div>

          <div className="bg-[var(--brand-bg)] p-3 rounded-xl border border-[var(--brand-strong)] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--brand-text)]/60 font-sans">Network:</span>
              <span className="font-sans font-bold text-[var(--brand-highlight)]">{restaurantConfig.wifiNetwork}</span>
            </div>
            <div className="flex items-center justify-between text-xs pt-1.5 border-t border-[var(--brand-strong)]/40">
              <span className="text-[var(--brand-text)]/60 font-sans">Password:</span>
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs tracking-wider text-[var(--brand-text)]">
                  {showPassword ? restaurantConfig.wifiPassword : '••••••••••••'}
                </span>
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[var(--brand-accent)] hover:text-[var(--brand-highlight)] p-0.5"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <button
            onClick={handleCopyPassword}
            className="w-full min-h-[44px] py-2.5 rounded-xl bg-[var(--brand-accent)] text-[var(--brand-bg)] font-sans font-extrabold text-xs tracking-widest uppercase hover:bg-[var(--brand-highlight)] active:scale-95 transition-all flex items-center justify-center space-x-2 shadow-md"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>COPIED TO CLIPBOARD!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>COPY WI-FI PASSWORD</span>
              </>
            )}
          </button>
        </div>}

        {/* 2. Call Waiter / Table Service Quick Tile */}
        {isServiceEnabled('staff') && <button
          onClick={onOpenStaffModal}
          className="w-full min-h-[50px] p-3.5 rounded-2xl bg-[var(--brand-primary)]/20 border border-[var(--brand-primary)]/60 text-left flex items-center justify-between active:scale-95 transition-all shadow-md group"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-[var(--brand-primary)]/40 border border-[var(--brand-primary)] text-[var(--brand-highlight)] flex items-center justify-center">
              <Bell className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <span className="font-sans font-extrabold text-xs text-[var(--brand-highlight)] uppercase tracking-wider block">
                CALL TABLE SERVICE
              </span>
              <span className="text-[10px] font-sans text-[var(--brand-text)]/70">
                Request Water Refill, Waiter, or Bill
              </span>
            </div>
          </div>
          <span className="text-xs font-bold text-[var(--brand-accent)] group-hover:translate-x-1 transition-transform">→</span>
        </button>}

        {/* 3. Google Reviews 5-Star Card */}
        {isServiceEnabled('reviews') && restaurantConfig.googleReviewUrl && <div className="rounded-2xl p-4 bg-gradient-to-b from-[var(--brand-surface)] to-[var(--brand-bg)] border border-[var(--brand-accent)]/40 shadow-xl space-y-2.5 text-center">
          <div className="flex items-center justify-center space-x-1 text-[var(--brand-accent)]">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-4 h-4 fill-[var(--brand-accent)] text-[var(--brand-accent)]" />
            ))}
          </div>
          <h2 className="font-serif text-lg font-bold text-[var(--brand-highlight)]">
            Loved your time at {restaurantConfig.name}?
          </h2>
          <p className="text-[11px] font-sans text-[var(--brand-text)]/75 max-w-xs mx-auto leading-relaxed">
            Your review helps food enthusiasts discover authentic regional Indian dining.
          </p>
          <button
            onClick={handleReviewClick}
            className="w-full min-h-[44px] py-2.5 rounded-xl bg-gradient-to-r from-[var(--brand-accent)] to-[var(--brand-accent)] text-[var(--brand-bg)] font-sans font-extrabold text-xs tracking-wider uppercase active:scale-95 transition-all flex items-center justify-center space-x-1.5 shadow-md"
          >
            <span>LEAVE A 5-STAR GOOGLE REVIEW</span>
            <ExternalLink className="w-3.5 h-3.5 text-[var(--brand-bg)]" />
          </button>
        </div>}

        {/* 4. Instagram & Private Feedback Row */}
        {(isServiceEnabled('instagram') && restaurantConfig.instagramUrl || isServiceEnabled('feedback')) && <div className={'grid gap-2.5 ' + (isServiceEnabled('instagram') && restaurantConfig.instagramUrl && isServiceEnabled('feedback') ? 'grid-cols-2' : 'grid-cols-1')}>
          {isServiceEnabled('instagram') && restaurantConfig.instagramUrl && <>
          <button
            onClick={handleInstagramClick}
            className="min-h-[52px] p-3 rounded-xl bg-[var(--brand-surface)] border border-[var(--brand-strong)] hover:border-[var(--brand-accent)]/60 active:scale-95 transition-all text-left flex flex-col justify-between"
          >
            <div className="flex items-center justify-between w-full mb-1">
              <InstagramIcon className="w-4 h-4 text-[var(--brand-accent)]" />
              <ExternalLink className="w-3 h-3 text-[var(--brand-accent)]/60" />
            </div>
            <div>
              <span className="font-sans font-bold text-xs text-[var(--brand-text)] uppercase block">
                INSTAGRAM
              </span>
              <span className="text-[10px] font-sans text-[var(--brand-text)]/60">
                Follow Journey
              </span>
            </div>
          </button>
          </>}

          {isServiceEnabled('feedback') && <>
          <button
            onClick={onOpenFeedback}
            className="min-h-[52px] p-3 rounded-xl bg-[var(--brand-surface)] border border-[var(--brand-strong)] hover:border-[var(--brand-accent)]/60 active:scale-95 transition-all text-left flex flex-col justify-between"
          >
            <div className="flex items-center justify-between w-full mb-1">
              <MessageSquareHeart className="w-4 h-4 text-[var(--brand-accent)]" />
              <span className="text-[10px] text-[var(--brand-accent)]/60 font-bold">→</span>
            </div>
            <div>
              <span className="font-sans font-bold text-xs text-[var(--brand-text)] uppercase block">
                FEEDBACK
              </span>
              <span className="text-[10px] font-sans text-[var(--brand-text)]/60">
                Private Review
              </span>
            </div>
          </button>
          </>}
        </div>}

        {/* 5. Restaurant Location & Hours */}
        {isServiceEnabled('contact') && <div className="rounded-2xl p-4 bg-[var(--brand-surface)] border border-[var(--brand-strong)] shadow-lg space-y-3">
          {(restaurantConfig.address || restaurantConfig.city) && <div className="flex items-start space-x-3">
            <div className="p-2 rounded-xl bg-[var(--brand-bg)] border border-[var(--brand-accent)]/30 text-[var(--brand-accent)]">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[9px] font-sans font-bold tracking-widest text-[var(--brand-accent)] uppercase block">
                LOCATION & ADDRESS
              </span>
              <p className="font-sans font-bold text-xs text-[var(--brand-highlight)] mt-0.5">
                {restaurantConfig.address}
              </p>
              <p className="text-[11px] text-[var(--brand-text)]/70 font-sans">
                {restaurantConfig.city}
              </p>
            </div>
          </div>}

          {(restaurantConfig.openingHours.days || restaurantConfig.openingHours.lunch || restaurantConfig.openingHours.dinner) && <div className="flex items-start space-x-3 pt-2.5 border-t border-[var(--brand-strong)]/50">
            <div className="p-2 rounded-xl bg-[var(--brand-bg)] border border-[var(--brand-accent)]/30 text-[var(--brand-accent)]">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[9px] font-sans font-bold tracking-widest text-[var(--brand-accent)] uppercase block">
                SERVICE HOURS
              </span>
              <p className="font-sans text-[11px] text-[var(--brand-text)] mt-0.5">
                {restaurantConfig.openingHours.days}
              </p>
              <p className="font-sans text-[11px] text-[var(--brand-highlight)] font-semibold">
                Lunch: {restaurantConfig.openingHours.lunch} • Dinner: {restaurantConfig.openingHours.dinner}
              </p>
            </div>
          </div>}

          {(restaurantConfig.mapsUrl || restaurantConfig.phone) && <div className={'grid gap-2 pt-2 ' + (restaurantConfig.mapsUrl && restaurantConfig.phone ? 'grid-cols-2' : 'grid-cols-1')}>
            {restaurantConfig.mapsUrl && <a
              href={restaurantConfig.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] py-2 px-3 rounded-xl bg-[var(--brand-accent)] text-[var(--brand-bg)] font-sans font-extrabold text-[11px] tracking-wider uppercase flex items-center justify-center space-x-1.5 active:scale-95 shadow-md"
            >
              <Navigation className="w-3.5 h-3.5 fill-current" />
              <span>DIRECTIONS</span>
            </a>}

            {restaurantConfig.phone && <a
              href={`tel:${restaurantConfig.phone}`}
              className="min-h-[44px] py-2 px-3 rounded-xl bg-[var(--brand-bg)] border border-[var(--brand-accent)]/40 text-[var(--brand-highlight)] font-sans font-bold text-[11px] tracking-wider uppercase flex items-center justify-center space-x-1.5 active:scale-95"
            >
              <Phone className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
              <span>CALL NOW</span>
            </a>}
          </div>}
        </div>}
      </div>
    </div>
  );
};

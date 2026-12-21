import React, { useState } from 'react';
import { createRestaurantPortal } from '../common/RestaurantPortal';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Star, CheckCircle, MessageSquare } from 'lucide-react';
import { submitCloudFeedback } from '../../lib/restaurantCloud';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableNumber: number;
  canSubmit: boolean;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose, tableNumber, canSubmit }) => {
  const [overall, setOverall] = useState<string>('🤩');
  const [foodRating, setFoodRating] = useState<number>(5);
  const [ambienceRating, setAmbienceRating] = useState<number>(5);
  const [serviceRating, setServiceRating] = useState<number>(5);
  const visitAgain = '';
  const [submitting,setSubmitting] = useState(false);
  const [message, setMessage] = useState<string>('');
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(submitting || !canSubmit) return;
    setSubmitting(true); setSubmitError('');
    try { await submitCloudFeedback(tableNumber, { overall, foodRating, ambienceRating, serviceRating, visitAgain, message }); setSubmitted(true); setSubmitting(false); }
    catch (error) { setSubmitting(false); setSubmitError(error instanceof Error ? error.message : 'Feedback could not be sent. Please try again.'); return; }
    setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 2500);
  };

  const renderStars = (rating: number, setRating: (r: number) => void, label: string) => (
    <div className="flex space-x-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          aria-label={label+': '+star+' out of 5'}
          aria-pressed={rating===star}
          onClick={() => setRating(star)}
          className="p-1 focus:outline-none transition-transform active:scale-125"
        >
          <Star
            className={`w-5 h-5 ${
              star <= rating ? 'fill-[var(--brand-accent)] text-[var(--brand-accent)]' : 'text-[var(--brand-paper-ink)]'
            }`}
          />
        </button>
      ))}
    </div>
  );

  if (typeof document === 'undefined') return null;

  return createRestaurantPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] h-[100dvh] w-full bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] overflow-hidden">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative w-full max-w-sm bg-[var(--brand-surface)] border border-[var(--brand-accent)]/50 rounded-3xl p-5 sm:p-6 shadow-2xl text-[var(--brand-text)] max-h-[85dvh] overflow-y-auto shrink-0 mx-auto"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-[var(--brand-paper-ink)]/30 text-[var(--brand-accent)] hover:text-[var(--brand-highlight)] active:scale-95 transition-all"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            {!canSubmit ? (
              <div className="py-8 text-center">
                <MessageSquare className="mx-auto mb-4 h-10 w-10 text-[var(--brand-accent)]" />
                <h2 className="font-serif text-2xl font-bold text-[var(--brand-highlight)]">Share your feedback</h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--brand-text)]/80">Scan the QR code or tap the NFC tag on your table to leave feedback for the restaurant.</p>
                <p className="mt-3 text-xs text-[var(--brand-accent)]">You’re viewing the guest preview. Feedback opens from an active table link.</p>
                <button type="button" onClick={onClose} className="mt-6 min-h-11 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-semibold text-white">Got it</button>
              </div>
            ) : submitted ? (
              <div className="py-8 text-center animate-fadeIn">
                <CheckCircle className="w-14 h-14 text-[var(--brand-accent)] mx-auto mb-3 animate-bounce" />
                <h3 className="font-serif text-2xl font-bold text-[var(--brand-highlight)]">Thank You!</h3>
                <p className="text-sm text-[var(--brand-text)]/80 mt-2">
                  Your feedback helps the restaurant improve your next visit.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="w-10 h-10 rounded-2xl bg-[#007AFF]/15 text-[#007AFF] flex items-center justify-center border border-[#007AFF]/30">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-sans tracking-[0.25em] text-[var(--brand-accent)] uppercase font-bold">
                      100% ANONYMOUS GUEST FEEDBACK
                    </span>
                    <h2 className="font-serif text-xl font-bold text-[var(--brand-highlight)]">
                      TELL US ABOUT YOUR VISIT
                    </h2>
                  </div>
                </div>

                {/* Mood Selector */}
                <div className="bg-[var(--brand-paper-ink)]/20 p-3 rounded-xl border border-[var(--brand-accent)]/30 flex justify-around">
                  {['🤩', '😊', '😐', '🙁'].map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setOverall(emoji)}
                      className={`text-2xl p-2 rounded-lg transition-transform ${
                        overall === emoji ? 'bg-[var(--brand-paper-ink)]/60 scale-125 shadow-md' : 'opacity-60 hover:opacity-100'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                {/* Rating Rows */}
                <div className="space-y-3 bg-[var(--brand-paper-ink)]/10 p-3.5 rounded-xl border border-[var(--brand-accent)]/20 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--brand-text)]">Food & Beverage Quality</span>
                    {renderStars(foodRating, setFoodRating, 'Food quality')}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--brand-text)]">Atmosphere & Ambience</span>
                    {renderStars(ambienceRating, setAmbienceRating, 'Ambience')}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--brand-text)]">Staff Service Speed</span>
                    {renderStars(serviceRating, setServiceRating, 'Staff service')}
                  </div>
                </div>

                {/* Message Field */}
                <div>
                  <label className="block text-xs font-bold text-[var(--brand-accent)] mb-1">
                    Comments or Suggestions (Optional)
                  </label>
                  <textarea aria-label="Comments or suggestions"
                    maxLength={1000}
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share any special compliments or details for management..."
                    className="w-full bg-[var(--brand-paper-ink)]/20 border border-[var(--brand-accent)]/30 rounded-xl p-3 text-xs text-[var(--brand-highlight)] placeholder-[var(--brand-text)]/40 focus:outline-none focus:border-[var(--brand-accent)]"
                  />
                </div>

                <button
                  type="submit" disabled={submitting}
                  className="w-full py-3 rounded-xl bg-[var(--brand-primary)] text-white font-extrabold text-xs shadow-lg hover:brightness-110 active:scale-98 transition-all"
                >
                  Submit Anonymous Feedback
                </button>
                {submitError && <p role="alert" className="text-xs text-red-300">{submitError}</p>}
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

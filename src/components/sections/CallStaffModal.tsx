import React, { useState } from 'react';
import { createRestaurantPortal } from '../common/RestaurantPortal';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Bell, Droplet, Receipt, UserCheck, CheckCircle2 } from 'lucide-react';
import { TribalDivider } from '../common/TribalDivider';
import { submitCloudRequest } from '../../lib/restaurantCloud';

interface CallStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableNumber: number;
  accessToken?: string;
}

export const CallStaffModal: React.FC<CallStaffModalProps> = ({ isOpen, onClose, tableNumber, accessToken }) => {
  const [activeRequest, setActiveRequest] = useState<string | null>(null);
  const [requestError, setRequestError] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleRequest = async (type: string) => {
    setRequestError('');
    try { await submitCloudRequest(tableNumber, type, accessToken); setActiveRequest(type); }
    catch (error) { setRequestError(error instanceof Error ? error.message : 'The request could not be sent. Please ask a staff member for help.'); return; }
    setTimeout(() => {
      setActiveRequest(null);
      onClose();
    }, 2500);
  };

  if (typeof document === 'undefined') return null;

  return createRestaurantPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative w-full max-w-sm bg-[var(--brand-surface)] border border-[var(--brand-accent)]/50 rounded-3xl p-5 sm:p-6 shadow-2xl text-[var(--brand-text)] max-h-[85vh] overflow-y-auto shrink-0"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-[var(--brand-paper-ink)]/30 text-[var(--brand-accent)] hover:text-[var(--brand-highlight)] active:scale-95 transition-all"
            >
              <X className="w-5 h-5" />
            </button>

        {activeRequest ? (
          <div className="py-8 text-center animate-fadeIn">
            <CheckCircle2 className="w-12 h-12 text-[var(--brand-accent)] mx-auto mb-3 animate-bounce" />
            <h3 className="font-serif text-xl font-bold text-[var(--brand-highlight)]">Request sent to the restaurant</h3>
            <p className="text-xs font-sans text-[var(--brand-text)]/80 mt-2">
              Table {tableNumber} · <br />
              <span className="font-bold text-[var(--brand-accent)] uppercase tracking-wider">{activeRequest}</span>
            </p>
          </div>
        ) : (
          <div>
            <div className="text-center mb-5">
              <div className="w-12 h-12 rounded-full bg-[var(--brand-primary)]/30 border border-[var(--brand-primary)]/60 text-[var(--brand-accent)] mx-auto flex items-center justify-center mb-2">
                <Bell className="w-6 h-6 text-[var(--brand-accent)] animate-pulse" />
              </div>
              <span className="text-[10px] font-sans tracking-[0.25em] text-[var(--brand-accent)] uppercase font-bold">
                TABLE ASSISTANCE
              </span>
              <h2 className="font-serif text-xl font-bold text-[var(--brand-highlight)] mt-1">
                CALL TABLE STAFF
              </h2>
              <TribalDivider variant="minimal" />
            </div>

            <div className="space-y-3">
              <button
                onClick={() => handleRequest('Water Service')}
                className="w-full p-3.5 rounded-xl bg-[var(--brand-paper-ink)]/20 border border-[var(--brand-accent)]/30 hover:border-[var(--brand-accent)] flex items-center space-x-3 text-left transition-all active:scale-95"
              >
                <Droplet className="w-5 h-5 text-[var(--brand-accent)]" />
                <div>
                  <span className="font-sans font-bold text-xs text-[var(--brand-highlight)] block tracking-wide">
                    REQUEST WATER
                  </span>
                  <span className="text-[10px] font-sans text-[var(--brand-text)]/60">Fresh table water refilled</span>
                </div>
              </button>

              <button
                onClick={() => handleRequest('Call Waiter')}
                className="w-full p-3.5 rounded-xl bg-[var(--brand-paper-ink)]/20 border border-[var(--brand-accent)]/30 hover:border-[var(--brand-accent)] flex items-center space-x-3 text-left transition-all active:scale-95"
              >
                <UserCheck className="w-5 h-5 text-[var(--brand-accent)]" />
                <div>
                  <span className="font-sans font-bold text-xs text-[var(--brand-highlight)] block tracking-wide">
                    CALL WAITER
                  </span>
                  <span className="text-[10px] font-sans text-[var(--brand-text)]/60">Assistance with ordering or query</span>
                </div>
              </button>

              <button
                onClick={() => handleRequest('Request Bill')}
                className="w-full p-3.5 rounded-xl bg-[var(--brand-paper-ink)]/20 border border-[var(--brand-accent)]/30 hover:border-[var(--brand-accent)] flex items-center space-x-3 text-left transition-all active:scale-95"
              >
                <Receipt className="w-5 h-5 text-[var(--brand-accent)]" />
                <div>
                  <span className="font-sans font-bold text-xs text-[var(--brand-highlight)] block tracking-wide">
                    REQUEST BILL
                  </span>
                  <span className="text-[10px] font-sans text-[var(--brand-text)]/60">Print & bring dining bill</span>
                </div>
              </button>
            </div>
            {requestError && <p role="alert" className="mt-3 rounded-lg bg-red-950/50 p-3 text-xs text-red-200">{requestError}</p>}
          </div>
        )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

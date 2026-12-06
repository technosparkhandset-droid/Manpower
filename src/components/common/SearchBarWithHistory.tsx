import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search, History, X, Trash2, ArrowUpRight, Mic, MicOff } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { DEFAULT_SEARCH_HISTORY_KEY, useSearchHistory } from '../../utils/searchHistory';
import { useBanglaVoiceInput } from '../../utils/useBanglaVoiceInput';

export interface SearchBarWithHistoryProps {
  value: string;
  onChange: (value: string) => void;
  onSearch: (query: string) => void;
  onClear?: () => void;
  placeholder: string;
  ariaLabel?: string;
  storageKey?: string;
  variant?: 'hero' | 'compact';
  submitLabel?: React.ReactNode;
  prefixControl?: React.ReactNode;
  showSubmitButton?: boolean;
  className?: string;
  dropdownClassName?: string;
}

const formatRelativeTime = (timestamp: number, isBN: boolean): string => {
  const diffMs = Math.max(0, Date.now() - timestamp);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return isBN ? 'এইমাত্র' : 'Just now';
  if (mins < 60) {
    return isBN
      ? `${mins.toLocaleString('bn-BD')} মি. আগে`
      : `${mins}m ago`;
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return isBN
      ? `${hours.toLocaleString('bn-BD')} ঘ. আগে`
      : `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  if (days < 30) {
    return isBN
      ? `${days.toLocaleString('bn-BD')} দিন আগে`
      : `${days}d ago`;
  }
  return new Date(timestamp).toLocaleDateString(isBN ? 'bn-BD' : 'en-US', {
    day: 'numeric',
    month: 'short',
  });
};

const SearchBarWithHistory: React.FC<SearchBarWithHistoryProps> = ({
  value,
  onChange,
  onSearch,
  onClear,
  placeholder,
  ariaLabel,
  storageKey = DEFAULT_SEARCH_HISTORY_KEY,
  variant = 'compact',
  submitLabel,
  prefixControl,
  showSubmitButton = false,
  className = '',
  dropdownClassName = '',
}) => {
  const { isBN } = useLanguage();
  const { history, addQuery, removeQuery, clearHistory } = useSearchHistory(storageKey);

  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const {
    isListening,
    voiceError,
    toggleListening,
  } = useBanglaVoiceInput({
    isBN,
    onTranscript: (spokenText, isFinal) => {
      onChange(spokenText);
      if (isFinal && spokenText.trim().length >= 2) {
        addQuery(spokenText.trim());
        onSearch(spokenText.trim());
      }
    },
  });

  const filteredHistory = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return history;
    const startsWith = history.filter((item) => item.query.toLowerCase().startsWith(q));
    const includes = history.filter(
      (item) =>
        !item.query.toLowerCase().startsWith(q) && item.query.toLowerCase().includes(q)
    );
    const combined = [...startsWith, ...includes];
    return combined.length > 0 ? combined : history;
  }, [history, value]);

  useEffect(() => {
    setHighlightedIdx(-1);
  }, [value, isOpen]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const executeSearch = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed) {
      addQuery(trimmed);
    }
    onChange(trimmed);
    setIsOpen(false);
    setHighlightedIdx(-1);
    onSearch(trimmed);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (highlightedIdx >= 0 && filteredHistory[highlightedIdx]) {
      executeSearch(filteredHistory[highlightedIdx].query);
      return;
    }
    executeSearch(value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && filteredHistory.length > 0) {
      setIsOpen(true);
      return;
    }
    if (!isOpen || filteredHistory.length === 0) {
      if (e.key === 'Escape') setIsOpen(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % filteredHistory.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev <= 0 ? filteredHistory.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setHighlightedIdx(-1);
    }
  };

  const handleSelectHistoryItem = (query: string) => {
    executeSearch(query);
    inputRef.current?.blur();
  };

  const handleClearInput = () => {
    onChange('');
    setHighlightedIdx(-1);
    if (onClear) {
      onClear();
    }
    if (history.length > 0) {
      setIsOpen(true);
    }
    inputRef.current?.focus();
  };

  const showDropdown = isOpen && history.length > 0;
  const isHero = variant === 'hero';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form
        onSubmit={handleFormSubmit}
        role="search"
        className={
          isHero
            ? 'flex flex-col sm:flex-row gap-2 p-2 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 shadow-sm focus-within:border-teal-600 dark:focus-within:border-teal-500 transition-colors'
            : 'relative flex items-center'
        }
      >
        {isHero && prefixControl && (
          <div className="sm:border-r border-b sm:border-b-0 border-slate-200 dark:border-slate-700 pb-2 sm:pb-0 sm:pr-2 flex items-center shrink-0">
            {prefixControl}
          </div>
        )}
        <div className="flex-1 relative flex items-center">
          <Search
            className={`${
              isHero
                ? 'w-5 h-5 left-3.5 text-slate-600 dark:text-slate-300'
                : 'w-4 h-4 left-3 text-slate-600 dark:text-slate-300'
            } absolute top-1/2 -translate-y-1/2 pointer-events-none`}
          />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-controls={showDropdown ? listboxId : undefined}
            aria-label={ariaLabel || placeholder}
            value={value}
            onFocus={() => {
              if (history.length > 0) setIsOpen(true);
            }}
            onClick={() => {
              if (history.length > 0) setIsOpen(true);
            }}
            onChange={(e) => {
              onChange(e.target.value);
              if (history.length > 0) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              isListening
                ? isBN
                  ? 'শুনছি... বাংলায় বলুন'
                  : 'Listening... speak now'
                : placeholder
            }
            className={
              isHero
                ? 'w-full pl-11 pr-20 py-3 bg-transparent text-sm sm:text-base text-slate-950 dark:text-white placeholder:text-slate-600 dark:placeholder:text-slate-400 focus:outline-none font-bangla'
                : `w-full pl-9 ${
                    value ? (showSubmitButton ? 'pr-24' : 'pr-16') : showSubmitButton ? 'pr-16' : 'pr-10'
                  } py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-slate-600 dark:placeholder:text-slate-400 font-bangla`
            }
          />
          {value && (
            <button
              type="button"
              onClick={handleClearInput}
              aria-label={isBN ? 'অনুসন্ধান লেখা মুছুন' : 'Clear search input'}
              className={`absolute top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer ${
                isHero ? 'right-11' : showSubmitButton ? 'right-16' : 'right-9'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={toggleListening}
            aria-label={isBN ? 'বাংলা ভয়েস সার্চ' : 'Voice search'}
            title={isBN ? 'মুখে বলে খুঁজুন (বাংলা ভয়েস)' : 'Speak to search'}
            className={`absolute top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors cursor-pointer ${
              isHero ? 'right-2.5' : showSubmitButton ? 'right-8' : 'right-2'
            } ${
              isListening
                ? 'bg-rose-600 text-white'
                : 'text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/50'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        </div>

        {isHero && (
          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-2 font-bangla"
          >
            {submitLabel}
          </button>
        )}

        {!isHero && showSubmitButton && (
          <button
            type="submit"
            aria-label={isBN ? 'খুঁজুন' : 'Run search'}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-700 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 cursor-pointer transition-colors"
          >
            {submitLabel || <Search className="w-3.5 h-3.5" />}
          </button>
        )}
      </form>
      {voiceError && (
        <p className="mt-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 font-bangla">
          {voiceError}
        </p>
      )}

      {/* Local Storage Search History Popover */}
      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={isBN ? 'সাম্প্রতিক অনুসন্ধানের তালিকা' : 'Recent searches'}
          className={`absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden text-left ${dropdownClassName}`}
        >
          <div className="px-3.5 py-2.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/80 dark:bg-slate-900/60">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 font-bangla">
              <History className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>{isBN ? 'সাম্প্রতিক অনুসন্ধান' : 'Recent Searches'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {isBN
                  ? `${filteredHistory.length.toLocaleString('bn-BD')}টি`
                  : filteredHistory.length}
              </span>
            </span>

            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                clearHistory();
                setIsOpen(false);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer font-bangla whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3 h-3" />
              <span>{isBN ? 'সব মুছুন' : 'Clear all'}</span>
            </button>
          </div>

          <ul className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
            {filteredHistory.map((item, idx) => {
              const isHighlighted = idx === highlightedIdx;
              return (
                <li
                  key={item.query}
                  role="option"
                  aria-selected={isHighlighted}
                  className={`flex items-center justify-between gap-2 px-3 py-2 transition-colors ${
                    isHighlighted
                      ? 'bg-teal-50 dark:bg-teal-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectHistoryItem(item.query);
                    }}
                    className="flex-1 min-w-0 flex items-center gap-2.5 text-left py-0.5 cursor-pointer group"
                  >
                    <History className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 shrink-0" />
                    <span className="flex-1 min-w-0 truncate text-xs sm:text-sm font-semibold text-slate-950 dark:text-white font-bangla">
                      {item.query}
                    </span>
                    <span className="hidden sm:inline-block text-[11px] font-medium text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0 font-bangla">
                      {formatRelativeTime(item.updatedAt, isBN)}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      removeQuery(item.query);
                    }}
                    aria-label={
                      isBN
                        ? `"${item.query}" ইতিহাস থেকে মুছুন`
                        : `Remove "${item.query}" from search history`
                    }
                    className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default SearchBarWithHistory;

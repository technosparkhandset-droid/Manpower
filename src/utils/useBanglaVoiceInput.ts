import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

export function useBanglaVoiceInput(opts: {
  isBN: boolean;
  onTranscript: (text: string, isFinal: boolean) => void;
}) {
  const { isBN, onTranscript } = opts;
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const isSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore stop errors
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    setVoiceError('');
    if (typeof window === 'undefined') return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError(
        isBN
          ? 'আপনার ব্রাউজারে বাংলা ভয়েস টাইপিং সাপোর্ট নেই (Chrome/Edge ব্যবহার করুন)।'
          : 'Voice input is not supported in this browser (try Chrome or Edge).'
      );
      return;
    }

    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore
    }

    try {
      const rec = new SpeechRec();
      rec.lang = isBN ? 'bn-BD' : 'en-US';
      rec.interimResults = true;
      rec.continuous = false;

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        let combined = '';
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          const r = event.results[i];
          if (r[0]?.transcript) {
            combined += (combined ? ' ' : '') + r[0].transcript.trim();
          }
          if (r.isFinal) hasFinal = true;
        }
        if (combined.trim()) {
          onTranscriptRef.current(combined.trim(), hasFinal);
        }
      };

      rec.onerror = (ev: SpeechRecognitionErrorEventLike) => {
        setIsListening(false);
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setVoiceError(
            isBN
              ? 'মাইক্রোফোন ব্যবহারের অনুমতি দিন।'
              : 'Please allow microphone permission.'
          );
        } else if (ev.error !== 'aborted' && ev.error !== 'no-speech') {
          setVoiceError(
            isBN ? 'ভয়েস শোনা যায়নি, আবার চেষ্টা করুন।' : 'Could not capture voice, please try again.'
          );
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceError(
        isBN ? 'ভয়েস চালু করা যায়নি।' : 'Unable to start voice recognition.'
      );
    }
  }, [isBN]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore cleanup
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    voiceError,
    clearVoiceError: () => setVoiceError(''),
    startListening,
    stopListening,
    toggleListening,
  };
}

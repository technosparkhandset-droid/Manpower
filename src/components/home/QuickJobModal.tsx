import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  Send,
  ArrowRight,
  MessageSquare,
  MapPin,
  Zap,
  Calculator,
  Mic,
  MicOff,
  Square,
  Volume2,
  ChevronDown,
  ChevronUp,
  Camera,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { BANGLADESH_LOCATIONS, DIVISIONS_LIST } from '../../data/bangladeshData';
import { getActorHeaders, setStoredGuestName } from '../../context/RealtimeContext';
import { groupCategories, normalizeCategoriesList } from '../../data/categoryCatalog';
import { getServiceEstimate } from '../../data/serviceEstimates';
import { useBanglaVoiceInput } from '../../utils/useBanglaVoiceInput';
import { compressImageFile } from '../../utils/imageCompress';
import { toBengaliDigits } from '../../utils/bnNormalize';
import { DAILY_GIG_TEMPLATES, WORK_SHIFT_OPTIONS } from '../../data/youthCatalog';

interface QuickJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTitle?: string;
  initialCategory?: string;
  initialBudget?: string;
  initialDistrict?: string;
  initialUrgent?: boolean;
  initialJobType?: 'standard' | 'daily_gig' | 'apprentice_pair';
  defaultTitle?: string;
  defaultCategory?: string;
  defaultDistrict?: string;
  onJobCreated?: () => void;
}

const KUSHTIA_AREAS = ['কুষ্টিয়া সদর', 'ভেড়ামারা', 'কুমারখালী', 'খোকসা', 'মিরপুর', 'দৌলতপুর'];
const QUICK_TRADE_KEYS = ['electrician', 'plumber', 'ac-fridge', 'mason', 'carpenter', 'painter'];

const QuickJobModal: React.FC<QuickJobModalProps> = ({
  isOpen,
  onClose,
  initialTitle = '',
  initialCategory = 'electrician',
  initialBudget = '',
  initialDistrict = 'Kushtia',
  initialUrgent = false,
  initialJobType = 'standard',
  defaultTitle,
  defaultCategory,
  defaultDistrict,
  onJobCreated,
}) => {
  const { isBN } = useLanguage();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();

  const resolvedTitle = defaultTitle ?? initialTitle;
  const resolvedCategory = defaultCategory ?? initialCategory ?? 'electrician';
  const resolvedDistrict = defaultDistrict ?? initialDistrict ?? 'Kushtia';

  const [title, setTitle] = useState(resolvedTitle);
  const [category, setCategory] = useState(resolvedCategory);
  const [jobType, setJobType] = useState<'standard' | 'daily_gig' | 'apprentice_pair'>(initialJobType);
  const [shiftSlot, setShiftSlot] = useState('');
  const [workersNeeded, setWorkersNeeded] = useState('');
  const [durationText, setDurationText] = useState('');
  const [division, setDivision] = useState('Khulna');
  const [district, setDistrict] = useState(resolvedDistrict);
  const [serviceArea, setServiceArea] = useState('');
  const [budget, setBudget] = useState(initialBudget);
  const [contactPhone, setContactPhone] = useState('');
  const [postedByName, setPostedByName] = useState(() => localStorage.getItem('guestName') || '');
  const [description, setDescription] = useState('');
  const [isUrgent, setIsUrgent] = useState(initialUrgent);
  const [showOptionalDetails, setShowOptionalDetails] = useState(Boolean(initialBudget));
  const [issuePhoto, setIssuePhoto] = useState('');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [audioNote, setAudioNote] = useState('');
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioSeconds, setAudioSeconds] = useState(0);
  const [audioRecordingError, setAudioRecordingError] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioTimerRef = useRef<number | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [createdJobId, setCreatedJobId] = useState('');

  const {
    isListening: isVoiceDetailsListening,
    voiceError: detailsVoiceError,
    toggleListening: toggleDetailsVoice,
  } = useBanglaVoiceInput({
    isBN,
    onTranscript: (spoken) => {
      setDescription(spoken);
    },
  });

  const cleanupAudioRecording = () => {
    if (audioTimerRef.current) {
      window.clearInterval(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    }
    setIsRecordingAudio(false);
  };

  useEffect(() => {
    if (isOpen) {
      setTitle(resolvedTitle);
      setCategory(resolvedCategory || 'electrician');
      setJobType(initialJobType || 'standard');
      setShiftSlot('');
      setWorkersNeeded(initialJobType === 'apprentice_pair' ? '1' : '');
      setDurationText('');
      setDistrict(resolvedDistrict || 'Kushtia');
      setDivision(resolvedDistrict === 'Kushtia' ? 'Khulna' : division);
      setBudget(initialBudget);
      setIsUrgent(Boolean(initialUrgent));
      setShowOptionalDetails(Boolean(initialBudget) || initialJobType !== 'standard');
      setIssuePhoto('');
      setAudioNote('');
      setAudioSeconds(0);
      setAudioRecordingError('');
      setError('');
      setSuccessMsg('');
      setCreatedJobId('');
    } else {
      cleanupAudioRecording();
    }
    return () => {
      cleanupAudioRecording();
    };
  }, [isOpen, resolvedTitle, resolvedCategory, resolvedDistrict, initialBudget, initialUrgent, initialJobType]);

  if (!isOpen) return null;

  const districtsAvailable =
    BANGLADESH_LOCATIONS[division.toLowerCase()]?.districts || [];

  const normalizedCats = normalizeCategoriesList(settings.dynamicCategories);
  const groupedCats = groupCategories(settings.dynamicCategories);
  const costEstimate = getServiceEstimate(category);

  const selectedCatObj = normalizedCats.find((c) => c.key === category);
  const selectedCatLabel = selectedCatObj
    ? isBN
      ? selectedCatObj.labelBN
      : selectedCatObj.labelEN
    : category;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!contactPhone.trim() || !postedByName.trim()) {
      setError(
        isBN
          ? 'অনুগ্রহ করে আপনার নাম এবং মোবাইল নম্বর লিখুন।'
          : 'Please enter your name and mobile number.'
      );
      return;
    }

    const areaText = serviceArea.trim() || district;
    const finalTitle =
      title.trim() ||
      (isBN ? `${selectedCatLabel} প্রয়োজন (${areaText})` : `${selectedCatLabel} needed in ${areaText}`);
    const finalDescription =
      description.trim() ||
      (isBN
        ? `${areaText} এলাকায় ${selectedCatLabel} কাজের জন্য দক্ষ কর্মী প্রয়োজন।`
        : `Looking for a skilled ${selectedCatLabel} worker in ${areaText}.`);

    if (!localStorage.getItem('authToken') && postedByName.trim()) {
      setStoredGuestName(postedByName.trim());
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: getActorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title: finalTitle,
          description: finalDescription,
          category,
          jobType,
          shiftSlot: shiftSlot || undefined,
          workersNeeded: workersNeeded ? Number(workersNeeded) : undefined,
          durationText: durationText.trim() || undefined,
          division,
          district,
          serviceArea: serviceArea.trim(),
          budget: budget.trim() || (isBN ? 'কাজ দেখে সাশ্রয়ী রেট' : 'Fair quote on site'),
          contactPhone: contactPhone.trim(),
          postedByName: postedByName.trim(),
          isUrgent,
          issuePhoto: issuePhoto || undefined,
          audioNote: audioNote || undefined,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || 'Failed to post job');
      }
      if (data.guestId && !localStorage.getItem('authToken')) {
        localStorage.setItem('guestId', data.guestId);
      }
      if (data.data?.id) {
        setCreatedJobId(data.data.id);
      }
      try {
        localStorage.setItem('mh_last_track_query', contactPhone.trim());
      } catch {
        // ignore
      }
      setSuccessMsg(
        isBN
          ? 'আপনার কাজের অনুরোধ সরাসরি জব বোর্ডে প্রকাশিত হয়েছে — কর্মীরা ইন-অ্যাপ চ্যাটে যোগাযোগ করতে পারবেন!'
          : 'Your job request has been published to the Job Board — workers can message you in-app!'
      );
      onJobCreated?.();
    } catch (err: any) {
      setError(
        err.message ||
          (isBN ? 'জব পোস্ট করতে সমস্যা হয়েছে।' : 'Failed to post job request.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const waDigits = (settings.whatsappNumber || '8801717968098').replace(/\D/g, '');
  const whatsappText = encodeURIComponent(
    `নতুন কাজের অনুরোধ:\n${createdJobId ? `ট্র্যাকিং আইডি: ${createdJobId}\n` : ''}কাজের ধরন: ${selectedCatLabel}\nসমস্যা: ${title || selectedCatLabel}\nএলাকা: ${serviceArea || district}, ${division}\nবাজেট: ${budget || 'কাজ দেখে রেট'}\nনাম: ${postedByName}\nফোন: ${contactPhone}\nবিবরণ: ${description || `${serviceArea || district} এলাকায় কর্মী প্রয়োজন`}`
  );
  const whatsappUpdateText = encodeURIComponent(
    `আসসালামু আলাইকুম, আমি Manpower Hub-এ কাজ পোস্ট করেছি। WhatsApp-এ আপডেট পেতে চাই:\nট্র্যাকিং কোড: ${createdJobId}\nকাজের ধরন: ${selectedCatLabel}\nএলাকা: ${serviceArea || district}\nমোবাইল: ${contactPhone}`
  );

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setPhotoUploading(true);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 800,
        maxHeight: 800,
        quality: 0.72,
      });
      setIssuePhoto(compressed);
    } catch {
      setError(isBN ? 'ছবিটি প্রসেস করা যায়নি।' : 'Could not process image.');
    } finally {
      setPhotoUploading(false);
      e.target.value = '';
    }
  };

  const stopVoiceNoteRecording = () => {
    if (audioTimerRef.current) {
      window.clearInterval(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsRecordingAudio(false);
  };

  const startVoiceNoteRecording = async () => {
    setAudioRecordingError('');
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setAudioRecordingError(
        isBN
          ? 'আপনার ব্রাউজারে অডিও রেকর্ডিং সমর্থিত নয় — নিচে লিখে বা ভয়েস টাইপিং ব্যবহার করতে পারেন।'
          : 'Audio recording is not supported in this browser.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      audioChunksRef.current = [];
      setAudioSeconds(0);

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
      const mimeType = preferredTypes.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32000 })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        if (audioStreamRef.current) {
          audioStreamRef.current.getTracks().forEach((track) => track.stop());
          audioStreamRef.current = null;
        }
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size === 0) return;

        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          if (dataUrl.length > 620000) {
            setAudioRecordingError(
              isBN
                ? 'ভয়েস ক্লিপটি একটু বড় হয়ে গেছে — অনুগ্রহ করে ১৫-২০ সেকেন্ডের মধ্যে বলুন।'
                : 'Voice clip exceeded size limit — please keep it under 20 seconds.'
            );
            return;
          }
          if (dataUrl.startsWith('data:audio/')) {
            setAudioNote(dataUrl);
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start(250);
      setIsRecordingAudio(true);

      audioTimerRef.current = window.setInterval(() => {
        setAudioSeconds((prev) => {
          const next = prev + 1;
          if (next >= 30) {
            stopVoiceNoteRecording();
            return 30;
          }
          return next;
        });
      }, 1000);
    } catch {
      setAudioRecordingError(
        isBN
          ? 'মাইক্রোফোন অনুমতি পাওয়া যায়নি। ব্রাউজার থেকে Mic Allow করুন অথবা সমস্যা লিখে জানান।'
          : 'Microphone permission denied. Please allow microphone access or type details.'
      );
    }
  };

  const formattedTimer = `${isBN ? '০' : '0'}:${
    isBN ? toBengaliDigits(String(audioSeconds).padStart(2, '0')) : String(audioSeconds).padStart(2, '0')
  } / ${isBN ? '০:৩০' : '0:30'}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-job-modal-title"
    >
      <div className="w-full max-w-xl bg-white dark:bg-gray-850 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-fade-in my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[11px] font-bold text-teal-800 dark:text-teal-400 font-bangla">
                {isBN ? 'ধাপ ১: কাজের ধরন ও যোগাযোগ' : 'Step 1: Service & Contact'}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 font-bangla">
                {isBN ? 'ধাপ ২: বাজেট ও বিবরণ (ঐচ্ছিক)' : 'Step 2: Budget & Notes (Optional)'}
              </span>
            </div>
            <h2
              id="quick-job-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-white font-bangla"
            >
              {isUrgent
                ? isBN
                  ? 'জরুরি কাজের অনুরোধ (অগ্রাধিকার)'
                  : 'Urgent Job Request (Priority)'
                : isBN
                ? 'ফ্রি কাজের অনুরোধ পাঠান (লগইন ছাড়াই)'
                : 'Post a Free Job Request (No Login Needed)'}
            </h2>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-bangla">
              {isBN
                ? 'কোনো অগ্রিম ফি নেই — ২০ সেকেন্ডে পোস্ট করুন, নিকটস্থ যাচাইকৃত কর্মীরা চ্যাটে যোগাযোগ করবেন'
                : 'Zero advance fee — post in 20 seconds and verified local workers will reply in chat'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={isBN ? 'বন্ধ করুন' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-xs text-red-700 dark:text-red-300 font-bangla">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-300 font-semibold font-bangla">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
              {createdJobId && (
                <div className="text-xs font-mono font-bold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-800 font-bangla">
                  {isBN
                    ? `আপনার ট্র্যাকিং কোড: ${createdJobId} (পরে ফোন নম্বর বা এই কোড দিয়ে ট্র্যাক করতে পারবেন)`
                    : `Your tracking code: ${createdJobId} (track anytime by phone or ID)`}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://wa.me/${waDigits}?text=${whatsappUpdateText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors font-bangla shadow-xs"
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                  <span>{isBN ? 'WhatsApp-এ সরাসরি আপডেট পান' : 'Get Live Updates on WhatsApp'}</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/jobs');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-emerald-600/40 bg-white dark:bg-slate-900 hover:bg-emerald-100/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold transition-colors cursor-pointer font-bangla"
                >
                  <span>{isBN ? 'জব বোর্ডে দেখুন' : 'View on Job Board'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 1: Essential Fast Publish */}
          <div className="space-y-4">
            {/* Job Type Selector + Quick Gig Templates */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 font-bangla">
                {isBN ? 'কাজের ধরন / ফরম্যাট' : 'Job Type / Format'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                {[
                  { id: 'standard' as const, bn: 'নিয়মিত কাজ', en: 'Regular Work' },
                  { id: 'daily_gig' as const, bn: '⚡ দৈনিক / কুইক গিগ', en: '⚡ Daily / Quick Gig' },
                  { id: 'apprentice_pair' as const, bn: '🛠️ হেল্পার / শিক্ষানবিশ', en: '🛠️ Helper / Apprentice' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setJobType(opt.id);
                      if (opt.id === 'apprentice_pair' && category === 'electrician') {
                        setCategory('apprentice_helper');
                      }
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border text-center cursor-pointer font-bangla transition-colors ${
                      jobType === opt.id
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-600'
                    }`}
                  >
                    {isBN ? opt.bn : opt.en}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 font-bangla">
                  {isBN ? 'দ্রুত টেমপ্লেট:' : 'Quick fill:'}
                </span>
                {DAILY_GIG_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setJobType(tpl.jobType);
                      setCategory(tpl.category);
                      setTitle(isBN ? tpl.titleBN : tpl.titleEN);
                      setBudget(isBN ? tpl.budgetBN : tpl.budgetEN);
                      setWorkersNeeded(String(tpl.workersNeeded));
                      setDurationText(tpl.durationBN);
                      setShiftSlot(tpl.shiftSlot);
                      setDescription(tpl.descBN);
                      setShowOptionalDetails(true);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-[11px] font-bold text-amber-900 dark:text-amber-300 hover:bg-amber-100 cursor-pointer font-bangla"
                  >
                    + {isBN ? tpl.labelBN : tpl.labelEN}
                  </button>
                ))}
              </div>

              {jobType !== 'standard' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                      {isBN ? 'পছন্দের শিফট' : 'Shift Slot'}
                    </label>
                    <select
                      value={shiftSlot}
                      onChange={(e) => setShiftSlot(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-bangla"
                    >
                      <option value="">{isBN ? 'যেকোনো শিফট' : 'Any Shift'}</option>
                      {WORK_SHIFT_OPTIONS.map((s) => (
                        <option key={s.key} value={s.key}>
                          {isBN ? s.bn : s.en}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                      {isBN ? 'কতজন কর্মী প্রয়োজন?' : 'Workers Needed'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={workersNeeded}
                      onChange={(e) => setWorkersNeeded(e.target.value)}
                      placeholder="5"
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 font-bangla">
                      {isBN ? 'মেয়াদ / সময়কাল' : 'Duration'}
                    </label>
                    <input
                      type="text"
                      value={durationText}
                      onChange={(e) => setDurationText(e.target.value)}
                      placeholder={isBN ? '১ দিন / শুক্র-শনি' : '1 day / Weekend'}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-bangla"
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                {isBN ? 'কাজের ধরন বেছে নিন' : 'Choose Service Category'} *
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {QUICK_TRADE_KEYS.map((key) => {
                  const catItem = normalizedCats.find((c) => c.key === key);
                  const active = category === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCategory(key)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer font-bangla transition-colors ${
                        active
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-600'
                      }`}
                    >
                      {catItem ? (isBN ? catItem.labelBN : catItem.labelEN) : key}
                    </button>
                  );
                })}
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 font-bangla"
              >
                {groupedCats.map(({ group, items }) => (
                  <optgroup key={group.key} label={isBN ? group.titleBN : group.titleEN}>
                    {items.map((c) => (
                      <option key={c.key} value={c.key}>
                        {isBN ? c.labelBN : c.labelEN}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                  {isBN ? 'বিভাগ' : 'Division'}
                </label>
                <select
                  value={division}
                  onChange={(e) => {
                    const nextDiv = e.target.value;
                    setDivision(nextDiv);
                    const firstDist =
                      BANGLADESH_LOCATIONS[nextDiv.toLowerCase()]?.districts?.[0]?.en || '';
                    setDistrict(firstDist);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {DIVISIONS_LIST.map((div) => (
                    <option key={div.key} value={div.en}>
                      {isBN ? div.bn : div.en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                  {isBN ? 'জেলা' : 'District'}
                </label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {districtsAvailable.map((d) => (
                    <option key={d.en} value={d.en}>
                      {isBN ? d.bn : d.en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                  {isBN ? 'এলাকা / থানা / পাড়া' : 'Area / Thana / Neighborhood'}
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {KUSHTIA_AREAS.map((area) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => {
                        setDivision('Khulna');
                        setDistrict('Kushtia');
                        setServiceArea(area);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer font-bangla ${
                        serviceArea === area
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <MapPin className="w-3 h-3" />
                      <span>{area}</span>
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={serviceArea}
                  onChange={(e) => setServiceArea(e.target.value)}
                  placeholder={isBN ? 'যেমন: ভেড়ামারা, কুমারখালী বা মিরপুর ১০' : 'e.g. Bheramara, Kushtia or Mirpur 10'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                  {isBN ? 'আপনার নাম' : 'Your Name'} *
                </label>
                <input
                  type="text"
                  value={postedByName}
                  onChange={(e) => setPostedByName(e.target.value)}
                  placeholder={isBN ? 'পূর্ণ নাম' : 'Full name'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                  {isBN ? 'মোবাইল নম্বর (অ্যাডমিন অনুমোদন ছাড়া গোপন)' : 'Mobile Number (Private)'} *
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums"
                />
              </div>
            </div>

            {/* 1-Tap Urgent Fast-Track Toggle */}
            <button
              type="button"
              onClick={() => setIsUrgent((prev) => !prev)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                isUrgent
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-950 dark:text-amber-200'
                  : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-amber-400'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Zap className={`w-4 h-4 shrink-0 ${isUrgent ? 'text-amber-600 fill-current' : 'text-slate-600 dark:text-slate-300'}`} />
                <div>
                  <div className="text-xs font-extrabold font-bangla">
                    {isBN ? 'জরুরি কাজ (অগ্রাধিকার)' : 'Urgent Request (Priority)'}
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-300 font-bangla">
                    {isBN
                      ? 'আজই ফ্রি থাকা নিকটস্থ কর্মীদের কাছে অগ্রাধিকার হিসেবে দেখাবে'
                      : 'Prioritized for nearby workers available today'}
                  </div>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 font-bangla ${isUrgent ? 'bg-amber-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'}`}>
                {isUrgent ? (isBN ? 'চালু' : 'ON') : (isBN ? 'চালু করুন' : 'Enable')}
              </span>
            </button>

            {/* Snap & Ask: 1-Click Photo + 30-Second Audio Voice Note */}
            <div className="p-3.5 rounded-xl border border-dashed border-teal-400/70 dark:border-teal-700/60 bg-teal-50/40 dark:bg-teal-950/20 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-black text-teal-800 dark:text-teal-300 font-bangla">
                  {isBN
                    ? 'Snap & Ask — ছবি বা ভয়েসে সমস্যা জানান (লেখার ঝামেলা ছাড়াই)'
                    : 'Snap & Ask — Photo or 30s Voice Note (No Typing Needed)'}
                </span>
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 font-bangla">
                  {isBN ? 'ঐচ্ছিক · সর্বোচ্চ ৩০ সে.' : 'Optional · Max 30s'}
                </span>
              </div>

              {/* Photo Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-3 min-w-0">
                  {issuePhoto ? (
                    <img
                      src={issuePhoto}
                      alt={isBN ? 'সমস্যার ছবি' : 'Issue photo'}
                      className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white font-bangla">
                      {isBN ? 'সমস্যার ১টি ছবি যোগ করুন' : 'Add 1 photo of the issue'}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 font-bangla truncate">
                      {isBN
                        ? 'ছবি দিলে কর্মী সঠিক যন্ত্রাংশ ও নির্ভুল দর জানাতে পারবেন'
                        : 'Helps workers estimate parts and accurate quotes'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {issuePhoto && (
                    <button
                      type="button"
                      onClick={() => setIssuePhoto('')}
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      title={isBN ? 'ছবি সরান' : 'Remove photo'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-teal-600 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer font-bangla">
                    <Camera className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>
                      {photoUploading
                        ? isBN
                          ? 'প্রসেস হচ্ছে...'
                          : 'Processing...'
                        : issuePhoto
                        ? isBN
                          ? 'বদলান'
                          : 'Replace'
                        : isBN
                        ? 'ছবি তুলুন / আপলোড'
                        : 'Upload Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* 30-Second Voice Note Row */}
              <div className="pt-2.5 border-t border-teal-200/60 dark:border-teal-800/50 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                      <Volume2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white font-bangla">
                        {isBN ? 'ভয়েসে সমস্যা রেকর্ড করুন (৩০ সেকেন্ড)' : 'Record Voice Note (Max 30s)'}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 font-bangla">
                        {isRecordingAudio
                          ? isBN
                            ? `রেকর্ডিং চলছে... ${formattedTimer}`
                            : `Recording... ${formattedTimer}`
                          : audioNote
                          ? isBN
                            ? 'ভয়েস নোট যুক্ত হয়েছে — নিচে শুনে যাচাই করুন'
                            : 'Voice note attached — preview below'
                          : isBN
                          ? 'মুখে বলুন কী সমস্যা হচ্ছে, কর্মী সরাসরি শুনতে পাবেন'
                          : 'Speak the problem out loud for workers to hear directly'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {audioNote && !isRecordingAudio && (
                      <button
                        type="button"
                        onClick={() => {
                          setAudioNote('');
                          setAudioSeconds(0);
                        }}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                        title={isBN ? 'ভয়েস সরান' : 'Remove voice note'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}

                    {isRecordingAudio ? (
                      <button
                        type="button"
                        onClick={stopVoiceNoteRecording}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer font-bangla animate-pulse"
                      >
                        <Square className="w-3 h-3 fill-current" />
                        <span>{isBN ? `থামান (${formattedTimer})` : `Stop (${formattedTimer})`}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={startVoiceNoteRecording}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer font-bangla"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>
                          {audioNote
                            ? isBN
                              ? 'নতুন রেকর্ড করুন'
                              : 'Re-record'
                            : isBN
                            ? 'ভয়েস রেকর্ড শুরু'
                            : 'Record Voice'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {audioNote && (
                  <div className="pt-1">
                    <audio controls src={audioNote} className="w-full h-9 rounded-lg" />
                  </div>
                )}

                {audioRecordingError && (
                  <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 font-bangla">
                    {audioRecordingError}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* STEP 2 Toggle: Optional Title, Budget & Voice Details */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
            <button
              type="button"
              onClick={() => setShowOptionalDetails((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-50/60 dark:hover:bg-teal-950/30 transition-colors cursor-pointer font-bangla"
            >
              <span>
                {showOptionalDetails
                  ? isBN
                    ? 'শিরোনাম, বাজেট ও বিবরণ লুকান'
                    : 'Hide Optional Title, Budget & Details'
                  : isBN
                  ? 'শিরোনাম, বাজেট ও ভয়েস বিবরণ যোগ করুন (ঐচ্ছিক)'
                  : 'Add Title, Budget & Voice Details (Optional)'}
              </span>
              {showOptionalDetails ? (
                <ChevronUp className="w-4 h-4 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" />
              )}
            </button>

            {showOptionalDetails && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                    {isBN ? 'কাজের শিরোনাম (ঐচ্ছিক)' : 'Job Title (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      isBN
                        ? 'যেমন: বাসার ফ্যান/লাইট মেরামত'
                        : 'e.g. Ceiling fan or wiring repair'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 font-bangla">
                    {isBN ? 'আনুমানিক বাজেট (৳)' : 'Estimated Budget (৳)'}
                  </label>
                  <input
                    type="text"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder={isBN ? 'যেমন: ৫০০ - ১,০০০ টাকা' : 'e.g. 500 - 1,000 BDT'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 tabular-nums"
                  />
                </div>

                <div className="sm:col-span-2 p-3.5 rounded-xl bg-teal-50/80 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-teal-900 dark:text-teal-300 font-bangla">
                      <Calculator className="w-4 h-4 shrink-0" />
                      {isBN ? 'তাৎক্ষণিক বাজার দর ও সময়ের ধারণা' : 'Instant Rate & Time Estimate'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setBudget(costEstimate.suggestedBudgetInput)}
                      className="text-xs font-bold text-teal-800 dark:text-teal-300 hover:underline cursor-pointer font-bangla"
                    >
                      {isBN ? 'রেট বাজেটে বসান →' : 'Use estimate →'}
                    </button>
                  </div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 font-bangla flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                    <span>
                      {isBN ? `সাধারণ রেট: ${costEstimate.typicalRangeBN}` : `Typical Rate: ${costEstimate.typicalRangeEN}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isBN ? `ভিজিট চার্জ: ${costEstimate.visitFeeBN}` : `Visit Fee: ${costEstimate.visitFeeEN}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isBN ? `সম্ভাব্য সময়: ${costEstimate.estimatedTimeBN}` : `Est. Time: ${costEstimate.estimatedTimeEN}`}
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 font-bangla">
                      {isBN ? 'সমস্যার বিস্তারিত (চাইলে ভয়েসে বলুন)' : 'Problem Details (or dictate by voice)'}
                    </label>
                    <button
                      type="button"
                      onClick={toggleDetailsVoice}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer font-bangla ${
                        isVoiceDetailsListening
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800 hover:bg-teal-100'
                      }`}
                    >
                      {isVoiceDetailsListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      <span>
                        {isVoiceDetailsListening
                          ? isBN
                            ? 'শুনছি... থামাতে ক্লিক করুন'
                            : 'Listening... Stop'
                          : isBN
                          ? 'ভয়েসে বলুন (বাংলা)'
                          : 'Voice Input'}
                      </span>
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                      isBN
                        ? 'কী সমস্যা হচ্ছে এবং কখন কর্মী প্রয়োজন লিখুন বা ভয়েসে বলুন...'
                        : 'Describe the issue and preferred timing...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none font-bangla"
                  />
                  {detailsVoiceError && (
                    <p className="mt-1 text-xs font-semibold text-rose-700 dark:text-rose-400 font-bangla">
                      {detailsVoiceError}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-white text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer font-bangla ${
                isUrgent
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-teal-700 hover:bg-teal-800'
              }`}
            >
              {isUrgent ? <Zap className="w-4 h-4" /> : <Send className="w-4 h-4" />}
              <span>
                {submitting
                  ? isBN
                    ? 'প্রকাশ করা হচ্ছে...'
                    : 'Publishing...'
                  : isUrgent
                  ? isBN
                    ? 'জরুরি কাজের অনুরোধ পাঠান →'
                    : 'Send Urgent Request →'
                  : isBN
                  ? 'ফ্রি কাজের অনুরোধ প্রকাশ করুন →'
                  : 'Publish Free Request →'}
              </span>
            </button>

            <a
              href={`https://wa.me/${waDigits}?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-emerald-600/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-sm font-semibold transition-colors font-bangla"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{isBN ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
            </a>
          </div>
        </form>
      </div>
    </div>
  );
};

export default QuickJobModal;

export const toBengaliDigits = (val: string | number): string =>
  String(val).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);

const AREA_BN_MAP: Record<string, string> = {
  mirpur: 'মিরপুর',
  'mিরপুর': 'মিরপুর',
  dhaka: 'ঢাকা',
  kushtia: 'কুষ্টিয়া',
  'kushtia sadar': 'কুষ্টিয়া সদর',
  bheramara: 'ভেড়ামারা',
  kumarkhali: 'কুমারখালী',
  khoksa: 'খোকসা',
  daulatpur: 'দৌলতপুর',
  khulna: 'খুলনা',
  'khulna sadar': 'খুলনা সদর',
  uttara: 'উত্তরা',
  chattogram: 'চট্টগ্রাম',
  chittagong: 'চট্টগ্রাম',
  rajshahi: 'রাজশাহী',
  sylhet: 'সিলেট',
  barishal: 'বরিশাল',
  rangpur: 'রংপুর',
  mymensingh: 'ময়মনসিংহ',
  bangladesh: 'বাংলাদেশ',
  bd: 'বাংলাদেশ',
};

const WORKER_NAME_BN_MAP: Record<string, string> = {
  'md al amin sarker': 'মোঃ আল আমিন সরকার',
  'mohammad shamim': 'মোহাম্মদ শামীম',
  'ac repairing centre': 'এসি রিপেয়ারিং সেন্টার',
  'ac fridge servicing center': 'এসি ফ্রিজ সার্ভিসিং সেন্টার',
  'abdur rahim': 'আব্দুর রহিম',
  'amit kumar biswas': 'অমিত কুমার বিশ্বাস',
};

export const normalizeAreaText = (raw: string | undefined, isBN: boolean): string => {
  if (!raw) return isBN ? 'বাংলাদেশ' : 'Bangladesh';
  const cleaned = raw.replace(/mিরপুর/gi, 'মিরপুর').trim();
  if (!isBN) return cleaned;

  return cleaned
    .split(',')
    .map((part) => {
      const trimmed = part.trim();
      const mapped = AREA_BN_MAP[trimmed.toLowerCase()];
      return mapped || toBengaliDigits(trimmed);
    })
    .filter(Boolean)
    .join(', ');
};

export const normalizeWorkerName = (raw: string | undefined, isBN: boolean): string => {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!isBN) return trimmed;
  return WORKER_NAME_BN_MAP[trimmed.toLowerCase()] || trimmed;
};

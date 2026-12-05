export interface DetectedGeoDistrict {
  division: string;
  district: string;
  districtBN: string;
  distanceKm: number;
}

interface DistrictCentroid {
  division: string;
  district: string;
  districtBN: string;
  lat: number;
  lng: number;
}

const DISTRICT_CENTROIDS: DistrictCentroid[] = [
  // Khulna Division
  { division: 'Khulna', district: 'Kushtia', districtBN: 'কুষ্টিয়া', lat: 23.9013, lng: 89.1204 },
  { division: 'Khulna', district: 'Khulna', districtBN: 'খুলনা', lat: 22.8456, lng: 89.5403 },
  { division: 'Khulna', district: 'Jashore', districtBN: 'যশোর', lat: 23.1664, lng: 89.2081 },
  { division: 'Khulna', district: 'Jhenaidah', districtBN: 'ঝিনাইদহ', lat: 23.5448, lng: 89.1539 },
  { division: 'Khulna', district: 'Chuadanga', districtBN: 'চুয়াডাঙ্গা', lat: 23.6402, lng: 88.8418 },
  { division: 'Khulna', district: 'Meherpur', districtBN: 'মেহেরপুর', lat: 23.7622, lng: 88.6318 },
  { division: 'Khulna', district: 'Magura', districtBN: 'মাগুরা', lat: 23.4873, lng: 89.4199 },
  { division: 'Khulna', district: 'Narail', districtBN: 'নড়াইল', lat: 23.1725, lng: 89.5127 },
  { division: 'Khulna', district: 'Satkhira', districtBN: 'সাতক্ষীরা', lat: 22.7185, lng: 89.0705 },
  { division: 'Khulna', district: 'Bagerhat', districtBN: 'বাগেরহাট', lat: 22.6516, lng: 89.7859 },
  // Dhaka Division
  { division: 'Dhaka', district: 'Dhaka', districtBN: 'ঢাকা', lat: 23.8103, lng: 90.4125 },
  { division: 'Dhaka', district: 'Gazipur', districtBN: 'গাজীপুর', lat: 23.9999, lng: 90.4203 },
  { division: 'Dhaka', district: 'Narayanganj', districtBN: 'নারায়ণগঞ্জ', lat: 23.6238, lng: 90.5000 },
  { division: 'Dhaka', district: 'Tangail', districtBN: 'টাঙ্গাইল', lat: 24.2513, lng: 89.9167 },
  { division: 'Dhaka', district: 'Faridpur', districtBN: 'ফরিদপুর', lat: 23.6070, lng: 89.8429 },
  { division: 'Dhaka', district: 'Narsingdi', districtBN: 'নরসিংদী', lat: 23.9322, lng: 90.7154 },
  { division: 'Dhaka', district: 'Manikganj', districtBN: 'মানিকগঞ্জ', lat: 23.8617, lng: 90.0003 },
  { division: 'Dhaka', district: 'Munshiganj', districtBN: 'মুন্সীগঞ্জ', lat: 23.5422, lng: 90.5305 },
  { division: 'Dhaka', district: 'Rajbari', districtBN: 'রাজবাড়ী', lat: 23.7574, lng: 89.6444 },
  { division: 'Dhaka', district: 'Gopalganj', districtBN: 'গোপালগঞ্জ', lat: 23.0050, lng: 89.8266 },
  { division: 'Dhaka', district: 'Kishoreganj', districtBN: 'কিশোরগঞ্জ', lat: 24.4449, lng: 90.7766 },
  // Chattogram Division
  { division: 'Chattogram', district: 'Chattogram', districtBN: 'চট্টগ্রাম', lat: 22.3569, lng: 91.7832 },
  { division: 'Chattogram', district: "Cox's Bazar", districtBN: 'কক্সবাজার', lat: 21.4272, lng: 92.0058 },
  { division: 'Chattogram', district: 'Cumilla', districtBN: 'কুমিল্লা', lat: 23.4607, lng: 91.1809 },
  { division: 'Chattogram', district: 'Noakhali', districtBN: 'নোয়াখালী', lat: 22.8696, lng: 91.0994 },
  { division: 'Chattogram', district: 'Feni', districtBN: 'ফেনী', lat: 23.0159, lng: 91.3976 },
  { division: 'Chattogram', district: 'Brahmanbaria', districtBN: 'ব্রাহ্মণবাড়িয়া', lat: 23.9571, lng: 91.1119 },
  // Rajshahi Division
  { division: 'Rajshahi', district: 'Rajshahi', districtBN: 'রাজশাহী', lat: 24.3745, lng: 88.6042 },
  { division: 'Rajshahi', district: 'Pabna', districtBN: 'পাবনা', lat: 24.0064, lng: 89.2372 },
  { division: 'Rajshahi', district: 'Bogura', districtBN: 'বগুড়া', lat: 24.8465, lng: 89.3773 },
  { division: 'Rajshahi', district: 'Natore', districtBN: 'নাটোর', lat: 24.4206, lng: 89.0003 },
  { division: 'Rajshahi', district: 'Sirajganj', districtBN: 'সিরাজগঞ্জ', lat: 24.4534, lng: 89.7007 },
  { division: 'Rajshahi', district: 'Naogaon', districtBN: 'নওগাঁ', lat: 24.7936, lng: 88.9318 },
  // Sylhet Division
  { division: 'Sylhet', district: 'Sylhet', districtBN: 'সিলেট', lat: 24.8949, lng: 91.8687 },
  { division: 'Sylhet', district: 'Moulvibazar', districtBN: 'মৌলভীবাজার', lat: 24.4829, lng: 91.7774 },
  { division: 'Sylhet', district: 'Habiganj', districtBN: 'হবিগঞ্জ', lat: 24.3749, lng: 91.4155 },
  { division: 'Sylhet', district: 'Sunamganj', districtBN: 'সুনামগঞ্জ', lat: 25.0658, lng: 91.3950 },
  // Barishal Division
  { division: 'Barishal', district: 'Barishal', districtBN: 'বরিশাল', lat: 22.7010, lng: 90.3535 },
  { division: 'Barishal', district: 'Patuakhali', districtBN: 'পটুয়াখালী', lat: 22.3596, lng: 90.3299 },
  { division: 'Barishal', district: 'Bhola', districtBN: 'ভোলা', lat: 22.6859, lng: 90.6482 },
  // Rangpur Division
  { division: 'Rangpur', district: 'Rangpur', districtBN: 'রংপুর', lat: 25.7439, lng: 89.2752 },
  { division: 'Rangpur', district: 'Dinajpur', districtBN: 'দিনাজপুর', lat: 25.6217, lng: 88.6354 },
  { division: 'Rangpur', district: 'Saidpur / Nilphamari', districtBN: 'নীলফামারী', lat: 25.9318, lng: 88.8560 },
  // Mymensingh Division
  { division: 'Mymensingh', district: 'Mymensingh', districtBN: 'ময়মনসিংহ', lat: 24.7471, lng: 90.4203 },
  { division: 'Mymensingh', district: 'Jamalpur', districtBN: 'জামালপুর', lat: 24.9375, lng: 89.9378 },
  { division: 'Mymensingh', district: 'Netrokona', districtBN: 'নেত্রকোণা', lat: 24.8709, lng: 90.7279 },
];

const haversineKm = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export function findNearestBangladeshiDistrict(lat: number, lng: number): DetectedGeoDistrict {
  let best = DISTRICT_CENTROIDS[0];
  let minKm = haversineKm(lat, lng, best.lat, best.lng);
  for (let i = 1; i < DISTRICT_CENTROIDS.length; i++) {
    const candidate = DISTRICT_CENTROIDS[i];
    const dist = haversineKm(lat, lng, candidate.lat, candidate.lng);
    if (dist < minKm) {
      minKm = dist;
      best = candidate;
    }
  }
  const normalizedDist = best.district === 'Saidpur / Nilphamari' ? 'Nilphamari' : best.district;
  return {
    division: best.division,
    district: normalizedDist,
    districtBN: best.districtBN,
    distanceKm: Math.round(minKm),
  };
}

export function detectNearestDistrict(isBN: boolean): Promise<DetectedGeoDistrict> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(
        new Error(
          isBN
            ? 'আপনার ব্রাউজারে লোকেশন সার্ভিস সাপোর্ট করে না। অনুগ্রহ করে বিভাগ/জেলা থেকে বেছে নিন।'
            : 'Geolocation is not supported by your browser. Please pick your district manually.'
        )
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        resolve(findNearestBangladeshiDistrict(latitude, longitude));
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new Error(
              isBN
                ? 'লোকেশন অনুমতি বন্ধ রয়েছে। ব্রাউজার থেকে অনুমতি দিন অথবা জেলা সিলেক্ট করুন।'
                : 'Location permission denied. Please enable access or pick a district.'
            )
          );
        } else {
          reject(
            new Error(
              isBN
                ? 'এই মুহূর্তে অবস্থান শনাক্ত করা যায়নি। জেলা সিলেক্ট করে খুঁজুন।'
                : 'Could not determine your location right now. Please pick a district.'
            )
          );
        }
      },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 180000 }
    );
  });
}

#!/usr/bin/env python3
import os
import json
import datetime

# Setup paths
DATA_DIR = os.path.join(os.getcwd(), 'data')
DB_FILE = os.path.join(DATA_DIR, 'db.json')
LOCK_FILE = os.path.join(DATA_DIR, 'reset_trigger.lock')

# Safe phone numbers from ALLOWED_NUMBERS in dbStore.ts
PHONE_1 = '01717968098'
PHONE_2 = '01644549105'
PHONE_3 = '01733777473'

def run_reset():
    print("🚀 Starting Professional Database Reset via Python Script...")
    
    # Ensure data directory exists
    if not os.path.exists(DATA_DIR):
        os.makedirs(DATA_DIR, exist_ok=True)
        print(f"📁 Created folder: {DATA_DIR}")

    # Common bcrypt hashes
    # Hash for 'password123'
    SEED_PASSHASH = "$2b$10$7OlImQ.edak9DtkZLR4DSO/xW..hrh8N1yRasqyMxPey9tCpgwMgi"
    # Hash for 'AdminSecure2026!'
    ADMIN_PASSHASH = "$2b$10$O1G8ODnl8sN3x3gWQso7luRHMscLhOofle9doDFvXv3tksPUeeTwK"

    current_time_iso = datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%S.%fZ')

    # Seed Users
    users_dict = {
        "usr_admin": {
            "id": "usr_admin",
            "email": "admin@manpowerhub.com",
            "role": "admin",
            "passwordHash": ADMIN_PASSHASH,
            "plainPassword": "AdminSecure2026!",
            "isActive": True,
            "createdAt": current_time_iso
        },
        "usr_technospark": {
            "id": "usr_technospark",
            "email": "technosparkhandset@gmail.com",
            "role": "admin",
            "passwordHash": ADMIN_PASSHASH,
            "plainPassword": "AdminSecure2026!",
            "isActive": True,
            "createdAt": current_time_iso
        },
        "usr_1": {
            "id": "usr_1",
            "email": "dr.masud@manpowerhub.com",
            "role": "doctor",
            "passwordHash": SEED_PASSHASH,
            "plainPassword": "password123",
            "isActive": True,
            "createdAt": current_time_iso
        },
        "usr_2": {
            "id": "usr_2",
            "email": "jesmin.tailor@manpowerhub.com",
            "role": "worker",
            "passwordHash": SEED_PASSHASH,
            "plainPassword": "password123",
            "isActive": True,
            "createdAt": current_time_iso
        },
        "usr_3": {
            "id": "usr_3",
            "email": "rahim.electrician@manpowerhub.com",
            "role": "worker",
            "passwordHash": SEED_PASSHASH,
            "plainPassword": "password123",
            "isActive": True,
            "createdAt": current_time_iso
        },
        "usr_4": {
            "id": "usr_4",
            "email": "amit.engineer@manpowerhub.com",
            "role": "contractor",
            "passwordHash": SEED_PASSHASH,
            "plainPassword": "password123",
            "isActive": True,
            "createdAt": current_time_iso
        },
        "usr_5": {
            "id": "usr_5",
            "email": "care.pharmacy@manpowerhub.com",
            "role": "business",
            "passwordHash": SEED_PASSHASH,
            "plainPassword": "password123",
            "isActive": True,
            "createdAt": current_time_iso
        }
    }

    # Seed Profiles
    profiles_dict = {
        "prof_admin": {
            "id": "prof_admin",
            "user": "usr_admin",
            "fullName": "সিস্টেম এডমিন (System Admin)",
            "phone": PHONE_1,
            "age": 30,
            "gender": "male",
            "locationIndex": 0,
            "division": "Khulna",
            "district": "Kushtia",
            "serviceArea": "All Over Bangladesh",
            "fullAddress": "মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া",
            "role": "admin",
            "specialties": [
                "emergency_services"
            ],
            "experienceYears": 10,
            "rating": 5.0,
            "jobsCompleted": 99,
            "bio": "ম্যানপাওয়ার হাব প্ল্যাটফর্মের প্রধান রক্ষণাবেক্ষণকারী ও যাচাইকারী এডমিন কর্মকর্তা।",
            "socialLinks": {
                "website": "https://manpowerhub.com"
            },
            "profilePhoto": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop",
            "slug": "system-admin",
            "verification": {
                "nidVerified": True,
                "skillVerified": True,
                "trustedWorker": True,
                "premiumUser": True,
                "approved": True,
                "phoneVerified": True,
                "approvedAt": current_time_iso
            },
            "profileViews": 100,
            "shareCount": {
                "facebook": 10,
                "whatsapp": 10,
                "messenger": 10,
                "native": 10,
                "total": 40
            },
            "isPublic": True,
            "isActive": True,
            "isPremium": True,
            "createdAt": current_time_iso
        },
        "prof_technospark": {
            "id": "prof_technospark",
            "user": "usr_technospark",
            "fullName": "টেকনো স্পার্ক (Techno Spark)",
            "phone": PHONE_1,
            "age": 28,
            "gender": "male",
            "locationIndex": 0,
            "division": "Khulna",
            "district": "Kushtia",
            "serviceArea": "All Over Bangladesh",
            "fullAddress": "মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া",
            "role": "admin",
            "specialties": [
                "emergency_services"
            ],
            "experienceYears": 8,
            "rating": 5.0,
            "jobsCompleted": 150,
            "bio": "আমি এই প্ল্যাটফর্মের অন্যতম সম্মানিত এডমিন ও ডিজাইনার প্রতিনিধি। যেকোনো ধরণের প্রযুক্তিগত সমস্যায় আমি সহায়তা দিতে প্রস্তুত।",
            "socialLinks": {
                "website": "https://manpowerhub.com"
            },
            "profilePhoto": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop",
            "slug": "techno-spark",
            "verification": {
                "nidVerified": True,
                "skillVerified": True,
                "trustedWorker": True,
                "premiumUser": True,
                "approved": True,
                "phoneVerified": True,
                "approvedAt": current_time_iso
            },
            "profileViews": 520,
            "shareCount": {
                "facebook": 15,
                "whatsapp": 20,
                "messenger": 30,
                "native": 5,
                "total": 70
            },
            "isPublic": True,
            "isActive": True,
            "isPremium": True,
            "createdAt": current_time_iso
        },
        "prof_1": {
            "id": "prof_1",
            "user": "usr_1",
            "fullName": "ডা. মাসুদ রানা (Dr. Masud Rana)",
            "phone": PHONE_2,
            "age": 42,
            "gender": "male",
            "locationIndex": 0,
            "division": "Khulna",
            "district": "Kushtia",
            "serviceArea": "কুষ্টিয়া সদর",
            "fullAddress": "মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া",
            "role": "doctor",
            "primaryCategory": "general_physician",
            "specialties": [
                "healthcare",
                "emergency_services"
            ],
            "experienceYears": 15,
            "rating": 4.9,
            "jobsCompleted": 340,
            "bio": "আমি কুষ্টিয়া সদর এলাকার একজন অভিজ্ঞ সাধারণ চিকিৎসক। বিগত ১৫ বছর ধরে আমি কুষ্টিয়া জেনারেল হাসপাতাল এবং আমার নিজস্ব চেম্বারে কুষ্টিয়ার সাধারণ মানুষকে আন্তরিক ও সুদক্ষ চিকিৎসা সেবা প্রদান করে আসছি। যেকোনো জরুরি স্বাস্থ্য পরামর্শ বা সেবার জন্য বিনা দ্বিধায় যোগাযোগ করুন।",
            "socialLinks": {
                "facebook": "https://facebook.com/drmasud",
                "website": "https://masud-health.com.bd"
            },
            "profilePhoto": "https://images.unsplash.com/photo-1622253692010-333f2da6031d?q=80&w=200&auto=format&fit=crop",
            "slug": "dr-masud-rana",
            "verification": {
                "nidVerified": True,
                "skillVerified": True,
                "trustedWorker": True,
                "premiumUser": True,
                "approved": True,
                "phoneVerified": True,
                "approvedAt": current_time_iso
            },
            "profileViews": 1240,
            "shareCount": {
                "facebook": 45,
                "whatsapp": 52,
                "messenger": 12,
                "native": 15,
                "total": 124
            },
            "isPublic": True,
            "isActive": True,
            "isPremium": True,
            "createdAt": current_time_iso
        },
        "prof_2": {
            "id": "prof_2",
            "user": "usr_2",
            "fullName": "জেসমিন আক্তার (Jesmin Akter)",
            "phone": PHONE_3,
            "age": 28,
            "gender": "female",
            "locationIndex": 5,
            "division": "Khulna",
            "district": "Kushtia",
            "serviceArea": "ভেড়ামারা ও রথপাড়া",
            "fullAddress": "মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া",
            "role": "worker",
            "primaryCategory": "tailoring",
            "specialties": [
                "beauty_fashion"
            ],
            "experienceYears": 6,
            "rating": 4.8,
            "jobsCompleted": 180,
            "bio": "ভেড়ামারা অঞ্চলের একজন পেশাদার দর্জি ও ফ্যাশন ডিজাইনার। আমি কুটির শিল্প ও মেয়েদের আধুনিক পোশাক তৈরির দীর্ঘ ৬ বছরের অভিজ্ঞতা সম্পন্ন। সঠিক মাপ ও সময়মতো কাজ বুঝিয়ে দেওয়া আমার মূল বৈশিষ্ট্য।",
            "socialLinks": {
                "facebook": "https://facebook.com/jesmintailor"
            },
            "profilePhoto": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=200&auto=format&fit=crop",
            "slug": "jesmin-tailoring",
            "verification": {
                "nidVerified": True,
                "skillVerified": True,
                "trustedWorker": True,
                "premiumUser": False,
                "approved": True,
                "phoneVerified": True,
                "approvedAt": current_time_iso
            },
            "profileViews": 412,
            "shareCount": {
                "facebook": 12,
                "whatsapp": 19,
                "messenger": 5,
                "native": 4,
                "total": 40
            },
            "isPublic": True,
            "isActive": True,
            "isPremium": False,
            "createdAt": current_time_iso
        },
        "prof_3": {
            "id": "prof_3",
            "user": "usr_3",
            "fullName": "আব্দুর রহিম (Rahim Uddin)",
            "phone": PHONE_1,
            "age": 35,
            "gender": "male",
            "locationIndex": 6,
            "division": "Khulna",
            "district": "Khulna",
            "serviceArea": "খুলনা সিটি কর্পোরেশন এলাকা",
            "fullAddress": "মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া",
            "role": "worker",
            "primaryCategory": "electrician",
            "specialties": [
                "ac_technician",
                "emergency_services"
            ],
            "experienceYears": 8,
            "rating": 4.7,
            "jobsCompleted": 215,
            "bio": "হাউজ ওয়্যারিং, থ্রি-ফেজ ব্যালেন্সিং, এসি রিপেয়ার ও সব ধরণের ইলেকট্রিক যন্ত্রাংশ মেরামত করার সুদক্ষ মিস্ত্রি। আমি খুলনা শহরের যেকোনো এলাকাতেই হোম সার্ভিস দিয়ে থাকি। সততা এবং কাজের গুণগত মান আমার প্রথম লক্ষ্য।",
            "socialLinks": {},
            "profilePhoto": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop",
            "slug": "rahim-electrician-khulna",
            "verification": {
                "nidVerified": True,
                "skillVerified": True,
                "trustedWorker": False,
                "premiumUser": False,
                "approved": True,
                "phoneVerified": True,
                "approvedAt": current_time_iso
            },
            "profileViews": 320,
            "shareCount": {
                "facebook": 8,
                "whatsapp": 10,
                "messenger": 2,
                "native": 3,
                "total": 23
            },
            "isPublic": True,
            "isActive": True,
            "isPremium": False,
            "createdAt": current_time_iso
        },
        "prof_4": {
            "id": "prof_4",
            "user": "usr_4",
            "fullName": "অমিত কুমার বিশ্বাস (Amit Kumar)",
            "phone": PHONE_2,
            "age": 38,
            "gender": "male",
            "locationIndex": 3,
            "division": "Khulna",
            "district": "Kushtia",
            "serviceArea": "মিরপুর ও ভেড়ামারা",
            "fullAddress": "মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া",
            "role": "contractor",
            "primaryCategory": "civil_engineer",
            "specialties": [
                "construction",
                "land_services"
            ],
            "experienceYears": 11,
            "rating": 4.9,
            "jobsCompleted": 42,
            "bio": "বাণিজ্যিক ও আবাসিক ভবন নির্মাণ ও ড্রয়িং-ডিজাইন কাজের প্রকৌশলী ও ঠিকাদার। ডিজাইন থেকে শুরু করে রাজমিস্ত্রি পরিচালনা ও সম্পূর্ণ রাজকীয় বাড়ি বুঝিয়ে দেওয়ার নির্ভরযোগ্য প্রতিষ্ঠান। মিরপুর ও বিআরবি ক্যাবলস সংলগ্ন অঞ্চলে কাজ করে থাকি।",
            "socialLinks": {
                "linkedin": "https://linkedin.com/in/amitengineer",
                "website": "https://amitconstruction.bd"
            },
            "profilePhoto": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=200&auto=format&fit=crop",
            "slug": "amit-civil-engineer",
            "verification": {
                "nidVerified": True,
                "skillVerified": True,
                "trustedWorker": True,
                "premiumUser": True,
                "approved": True,
                "phoneVerified": True,
                "approvedAt": current_time_iso
            },
            "profileViews": 852,
            "shareCount": {
                "facebook": 34,
                "whatsapp": 41,
                "messenger": 10,
                "native": 8,
                "total": 93
            },
            "isPublic": True,
            "isActive": True,
            "isPremium": True,
            "createdAt": current_time_iso
        },
        "prof_5": {
            "id": "prof_5",
            "user": "usr_5",
            "fullName": "কেয়ার ফার্মা (Care Pharmacy)",
            "phone": PHONE_3,
            "age": 32,
            "gender": "other",
            "locationIndex": 0,
            "division": "Khulna",
            "district": "Kushtia",
            "serviceArea": "কুষ্টিয়া জেলা",
            "fullAddress": "মধ্যবাজার, কর্মকার রোড, ভেড়ামারা, কুষ্টিয়া",
            "role": "business",
            "primaryCategory": "pharmacy_medicine",
            "specialties": [
                "grocery_retail",
                "emergency_services"
            ],
            "experienceYears": 5,
            "rating": 4.9,
            "jobsCompleted": 850,
            "bio": "কুষ্টিয়া সদর হাসপাতালের সম্মুখে অবস্থিত একটি বিশ্বস্ত ফার্মেসী ও মেডিসিন শপ। আমরা ২৪ ঘণ্টাই কুষ্টিয়ার মানুষের সুবিধার্থে জরুরি জীবন রক্ষাকারী ইনজেকশন, ল্যাব টেস্ট পরামর্শ ও মেডিসিন হোম ডেলিভারির সাহায্য করে থাকি।",
            "socialLinks": {
                "facebook": "https://facebook.com/carepharmacykushtia"
            },
            "profilePhoto": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?q=80&w=200&auto=format&fit=crop",
            "slug": "care-pharmacy-med",
            "verification": {
                "nidVerified": True,
                "skillVerified": True,
                "trustedWorker": True,
                "premiumUser": True,
                "approved": True,
                "phoneVerified": True,
                "approvedAt": current_time_iso
            },
            "profileViews": 990,
            "shareCount": {
                "facebook": 50,
                "whatsapp": 30,
                "messenger": 15,
                "native": 12,
                "total": 107
            },
            "isPublic": True,
            "isActive": True,
            "isPremium": True,
            "createdAt": current_time_iso
        }
    }

    # Seed Jobs
    jobs_dict = {
        "job_1": {
            "id": "job_1",
            "userId": "usr_3",
            "title": "জরুরি বাড়ির ওয়্যারিং এবং ফ্যান ইনস্টলেশন",
            "description": "আমার নতুন তৈরি দোতলা বাড়ির জন্য সম্পূর্ণ হাউজ ওয়্যারিং করতে হবে। রাজমিস্ত্রির পাইপ ড্রয়িং করা শেষ। ৮টি ফ্যান ও ৪২টি লাইট পয়েন্ট বসাতে হবে। খুলনার দক্ষ ইলেকট্রিশিয়ান প্রয়োজন।",
            "category": "electrician",
            "division": "Khulna",
            "district": "Khulna",
            "serviceArea": "খুলনা সদর",
            "budget": "২৫,০০০ টাকা",
            "contactPhone": "01811223344",
            "contactEmail": "rahim.electrician@manpowerhub.com",
            "postedByName": "নূর কনস্ট্রাকশন গ্রুপ",
            "createdAt": current_time_iso,
            "status": "open"
        },
        "job_2": {
            "id": "job_2",
            "userId": "usr_2",
            "title": "৫০ জন কর্মীর জন্য কাস্টম কারখানার ইউনিফর্ম",
            "description": "আমাদের ভেড়ামারা ডেকোরেশন কারখানার জন্য ৫০ সেট নতুন কটন ইউনিফর্ম সেলাই করা আবশ্যক। ডিজাইন ও কাপড় আমরা সরবরাহ করব। গুণগত সেলাই সম্পন্ন কারিগর আবশ্যক।",
            "category": "tailoring",
            "division": "Khulna",
            "district": "Kushtia",
            "serviceArea": "ভেড়ামারা",
            "budget": "১৫,০০০ টাকা",
            "contactPhone": "01998765432",
            "contactEmail": "jesmin.tailor@manpowerhub.com",
            "postedByName": "এপেক্স ফ্যাশন ভেড়ামারা",
            "createdAt": current_time_iso,
            "status": "open"
        }
    }

    # Seed Analytics (Last 7 Days)
    analytics_dict = {
        "dailyVisitors": {},
        "registrations": {}
    }
    for i in range(7):
        date_str = (datetime.date.today() - datetime.timedelta(days=i)).strftime('%Y-%m-%d')
        analytics_dict["dailyVisitors"][date_str] = 120 + (i * 20) % 85
        analytics_dict["registrations"][date_str] = 1 + (i % 3)

    schema = {
        "users": users_dict,
        "profiles": profiles_dict,
        "jobs": jobs_dict,
        "analytics": analytics_dict,
        "outreachLeads": {},
        "outreachCampaigns": {}
    }

    # Write the clean seed file back to db.json
    with open(DB_FILE, 'w', encoding='utf-8') as f:
        json.dump(schema, f, indent=2, ensure_ascii=False)
    print(f"✅ Successfully wrote clean core seeds to local storage file: {DB_FILE}")

    # Set the sync lock file to force Node server to drop Firestore and sync newly seeded local records up
    with open(LOCK_FILE, 'w', encoding='utf-8') as f:
        f.write("RESET")
    print(f"🚨 Created reset trigger file to purge/sync Cloud Firestore: {LOCK_FILE}")
    print("✨ Database reset sequence complete! Please compile and run to trigger cloud propagation.")

if __name__ == '__main__':
    run_reset()

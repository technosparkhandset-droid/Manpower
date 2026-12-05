import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { 
  Sparkles, Search, Mail, Settings, Send, FileSpreadsheet, 
  Trash2, CheckCircle, AlertOctagon, Lock,
  Clock, RefreshCw, Sliders, ShieldCheck,
  Edit, Check, Globe, HelpCircle as InfoIcon
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import ConfirmModal from '../components/common/ConfirmModal';

interface OutreachLead {
  id: string;
  brandName: string;
  officialWebsite: string;
  professionalEmail: string;
  contactPage: string;
  notes: string;
  status: 'pending' | 'researched' | 'valid_email' | 'invalid_email' | 'sent' | 'replied' | 'bounce';
  domainTrustRange: number;
  sentAt?: string;
  error?: string;
  history?: { timestamp: string; status: string; note: string }[];
}

interface OutreachCampaign {
  id: string;
  name: string;
  subject: string;
  emailTemplate: string;
  status: 'draft' | 'running' | 'paused' | 'completed';
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  antiSpamDelay: number;
  createdAt: string;
}

interface OutreachAgentProps {
  embedded?: boolean;
}

const getAuthHeaders = (withJson = false): Record<string, string> => {
  const token = localStorage.getItem('authToken');
  const headers: Record<string, string> = {};
  if (withJson) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};

export default function OutreachAgent({ embedded = false }: OutreachAgentProps) {
  const { isBN } = useLanguage();

  // Admin Authorization Gate
  const [authState, setAuthState] = useState<'checking' | 'authorized' | 'unauthorized'>(
    embedded ? 'authorized' : 'checking'
  );
  
  // Tabs
  const [activeTab, setActiveTab] = useState<'collector' | 'crm' | 'outreach'>('collector');

  // Input Brand List Form
  const [rawBrandsText, setRawBrandsText] = useState<string>(
    "Walton Group\nBSRM Steel\nApex Footwear\nPRAN-RFL Group\nAkij Group\nSquare Pharmaceuticals\nBeximco\nBashundhara Group\nJamuna Group\nSummit Power"
  );
  const [cleanedBrands, setCleanedBrands] = useState<string[]>([]);
  const [isConfigured, setIsConfigured] = useState(false);

  // Leads state
  const [leads, setLeads] = useState<OutreachLead[]>([]);
  const [isLoadingLeads, setIsLoadingLeads] = useState(false);

  // Research Progress state
  const [isResearching, setIsResearching] = useState(false);
  const [activeResearchBrand, setActiveResearchBrand] = useState("");
  const [researchIndex, setResearchIndex] = useState(0);
  const [researchLogs, setResearchLogs] = useState<string[]>([]);

  // Campaigns state
  const [campaigns, setCampaigns] = useState<OutreachCampaign[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>("");
  const [campaignForm, setCampaignForm] = useState({
    name: "Corporate Manpower Partnership - Walton",
    subject: "Hiring Cooperation Proposal for [Brand Name]",
    emailTemplate: `Dear HR Team at [Brand Name],

Hope you are doing well.

We have reviewed your operational highlights and official website [Website]. On behalf of Manpower Hub (Kushtia & Khulna Region), we would like to pitch a staffing partnership proposal.

Our verified trades pool consists of skilled industrial welders, electricians, technicians, and manufacturing workers fully vetted through rigorous identity matching (NID verification).

We believe this partnership could help streamline your factory labor pipelines. Let us know if we can coordinate a brief call.

Warm regards,
Corporate Outreach Team
Manpower Hub Bangladesh
Contact Sourcing: [Contact Us]`,
    smtpHost: "smtp.gmail.com",
    smtpPort: 587,
    smtpUser: "contact@manpowerhub.com",
    smtpPass: "",
    antiSpamDelay: 3
  });

  // Bulk outreach sender state
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [isSendingCampaign, setIsSendingCampaign] = useState(false);
  const [sendLogs, setSendLogs] = useState<string[]>([]);
  const [sendProgress, setSendProgress] = useState({ current: 0, total: 0 });

  // Custom Notifications / Alerts
  const [serverAlert, setServerAlert] = useState<{ type: 'success' | 'res' | 'error', text: string } | null>(null);

  // Quick edit lead fields
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<OutreachLead>>({});

  // Lead Sorters & Filters
  const [crmSearch, setCrmSearch] = useState("");
  const [crmStatusFilter, setCrmStatusFilter] = useState("all");
  const [confirmState, setConfirmState] = useState<{
    mode: 'single' | 'all';
    leadId?: string;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const showNotification = (type: 'success' | 'res' | 'error', text: string) => {
    setServerAlert({ type, text });
    setTimeout(() => setServerAlert(null), 5000);
  };

  // Pre-load Leads
  const fetchAllLeads = async () => {
    setIsLoadingLeads(true);
    try {
      const res = await fetch('/api/outreach/leads', {
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (json.success) {
        setLeads(json.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingLeads(false);
    }
  };

  const fetchCampaigns = async () => {
    try {
      const res = await fetch('/api/outreach/campaigns', {
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (json.success) {
        setCampaigns(json.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (embedded) {
      setAuthState('authorized');
      fetchAllLeads();
      fetchCampaigns();
      return;
    }

    const token = localStorage.getItem('authToken');
    if (!token) {
      setAuthState('unauthorized');
      return;
    }

    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data.data?.role === 'admin') {
          setAuthState('authorized');
          fetchAllLeads();
          fetchCampaigns();
        } else {
          setAuthState('unauthorized');
        }
      })
      .catch(() => setAuthState('unauthorized'));
  }, [embedded]);

  // Format and process pasted inputs
  const parsePastedBrands = () => {
    const list = rawBrandsText
      .split('\n')
      .map(b => b.trim())
      .filter(b => b.length > 0);
    
    // Remove duplicates
    const unique = Array.from(new Set(list));
    setCleanedBrands(unique);
    setIsConfigured(unique.length > 0);
    showNotification('success', isBN ? `${unique.length} টি অনন্য ব্র্যান্ড চিহ্নিত করা হয়েছে!` : `${unique.length} unique brands identified!`);
  };

  // Perform Gemini Sourcing Research sequentially
  const startAIBrandResearch = async () => {
    if (cleanedBrands.length === 0) return;
    setIsResearching(true);
    setResearchIndex(0);
    setResearchLogs([]);
    
    const logsArr: string[] = [];
    const pushLog = (msg: string) => {
      logsArr.unshift(`[${new Date().toLocaleTimeString()}] ${msg}`);
      setResearchLogs([...logsArr]);
    };

    pushLog(isBN ? "গবেষণা ক্যাম্পেইন শুরু হচ্ছে..." : "Initiating Brand Intelligence Research Campaign...");

    for (let i = 0; i < cleanedBrands.length; i++) {
      const brand = cleanedBrands[i];
      setResearchIndex(i + 1);
      setActiveResearchBrand(brand);
      pushLog(isBN ? `গবেষণা করা হচ্ছে: ${brand}...` : `Searching web sources for: ${brand}...`);

      try {
        const res = await fetch('/api/outreach/research', {
          method: 'POST',
          headers: getAuthHeaders(true),
          body: JSON.stringify({ brandName: brand })
        });
        const json = await res.json();
        
        if (json.success) {
          const fetchedLead: OutreachLead = json.data;
          pushLog(isBN 
            ? `সংগৃহীত: ${fetchedLead.brandName} -> ${fetchedLead.professionalEmail || 'কোম্পানি ইমেইল মেলেনি'}` 
            : `Sourced: ${fetchedLead.brandName} -> ${fetchedLead.professionalEmail || 'No official Email'}`
          );
          // Pre-select for campaign
          setSelectedLeadIds(prev => [...prev, fetchedLead.id]);
        } else {
          pushLog(`⚠️ ${brand}: ${json.message || 'API error'}`);
        }
      } catch (err: any) {
        pushLog(`❌ Failed researching ${brand}: ${err.message || String(err)}`);
      }
    }

    pushLog(isBN ? "অভিনন্দন! ব্র্যান্ড গবেষণা অভিযান সমাপ্ত।" : "Success! AI Sourcing Campaign finished.");
    setIsResearching(false);
    setActiveResearchBrand("");
    fetchAllLeads();
    setActiveTab('crm');
  };

  // Execute Outreach Campaign simulation
  const executeOutreachCampaign = async () => {
    if (selectedLeadIds.length === 0) {
      showNotification('error', isBN ? 'অনুগ্রহ করে ক্রোম ড্যাশবোর্ড থেকে প্রাপক লিড নির্বাচন করুন।' : 'Please select recipient leads in CRM tab first.');
      return;
    }

    setIsSendingCampaign(true);
    setSendProgress({ current: 0, total: selectedLeadIds.length });
    const logsArr: string[] = [];
    const pushLog = (msg: string) => {
      logsArr.unshift(`[${new Date().toLocaleTimeString()}] ${msg}`);
      setSendLogs([...logsArr]);
    };

    pushLog(isBN ? `আউটরিচ শুরু: ${selectedLeadIds.length} টি টার্গেট ব্র্যান্ডে প্রেরণ করা হচ্ছে...` : `Outreach campaign initiated for ${selectedLeadIds.length} target brands...`);

    try {
      const res = await fetch('/api/outreach/send', {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({
          leadIds: selectedLeadIds,
          subject: campaignForm.subject,
          emailTemplate: campaignForm.emailTemplate,
          smtpHost: campaignForm.smtpHost,
          smtpUser: campaignForm.smtpUser,
          smtpPass: campaignForm.smtpPass,
          antiSpamDelay: campaignForm.antiSpamDelay
        })
      });
      const json = await res.json();
      
      if (json.success && Array.isArray(json.data)) {
        for (let i = 0; i < json.data.length; i++) {
          const item = json.data[i];
          setSendProgress(prev => ({ ...prev, current: i + 1 }));
          if (item.status === 'sent') {
            pushLog(`✉️ Email successfully delivered to: ${item.brandName} (${item.email})`);
          } else {
            pushLog(`⚠️ Delivery Bounced for ${item.brandName}: ${item.error}`);
          }
          // Dynamic UI delay rendering mock animation matching antiSpam Slider
          await new Promise(r => setTimeout(r, 600));
        }
        pushLog(isBN ? "আউটরিচ ক্যাম্পেইন সফলভাবে সম্পাদন করা হয়েছে!" : "Automated Cold Email Campaign successfully executed!");
        showNotification('success', isBN ? 'সব আউটরিচ সফলভাবে প্রেরণ হয়েছে!' : 'Campaign emails dispatched!');
      } else {
        pushLog(`❌ Failed: ${json.message || 'Server did not respond'}`);
      }
    } catch (err: any) {
      pushLog(`❌ Error running outreach queue: ${err.message || String(err)}`);
    } finally {
      setIsSendingCampaign(false);
      fetchAllLeads();
    }
  };

  // Export collected leads into dynamic local CSV
  const exportToSpreadsheet = () => {
    if (leads.length === 0) return;
    
    const headers = ["Brand Name", "Official Website", "Professional Email", "Contact Us Page", "Trust Score (%)", "Notes/Status"];
    const rows = leads.map(l => [
      `"${l.brandName.replace(/"/g, '""')}"`,
      `"${l.officialWebsite.replace(/"/g, '""')}"`,
      `"${l.professionalEmail.replace(/"/g, '""')}"`,
      `"${l.contactPage.replace(/"/g, '""')}"`,
      l.domainTrustRange,
      `"${(l.notes || '').replace(/"/g, '""')}"`
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ManpowerHub_CorporateLeads_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification('success', isBN ? 'এক্সেল স্প্রেডশীট ফাইলটি নামানো হয়েছে!' : 'Excel/CSV Spreadsheet successfully downloaded!');
  };

  // Quick edit Lead
  const handleStartEdit = (lead: OutreachLead) => {
    setEditingLeadId(lead.id);
    setEditForm(lead);
  };

  const handleSaveEdit = async (id: string) => {
    const updatedLeads = leads.map(l => l.id === id ? { ...l, ...editForm } as OutreachLead : l);
    setLeads(updatedLeads);
    setEditingLeadId(null);
    
    // Save to backend bulk-save
    try {
      await fetch('/api/outreach/leads/bulk', {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ leads: updatedLeads })
      });
      showNotification('success', isBN ? 'লিড তথ্য সফলভাবে ম্যানুয়ালি আপডেট হয়েছে!' : 'Lead details updated successfully!');
    } catch (e) {
      console.error(e);
    }
  };

  // Delete lead (with confirmation modal)
  const executeDeleteLead = async (id: string) => {
    setConfirmBusy(true);
    try {
      const res = await fetch(`/api/outreach/leads/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (json.success) {
        setLeads(leads.filter(l => l.id !== id));
        setSelectedLeadIds(selectedLeadIds.filter(lid => lid !== id));
        showNotification('success', isBN ? 'লিডটি সফলভাবে ডিলিট করা হয়েছে।' : 'Lead removed successfully.');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setConfirmBusy(false);
    }
  };

  // Clear all leads (with confirmation modal)
  const executeClearAllLeads = async () => {
    setConfirmBusy(true);
    try {
      const res = await fetch('/api/outreach/leads', {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (json.success) {
        setLeads([]);
        setSelectedLeadIds([]);
        showNotification('success', isBN ? 'সব লিড ডেটা পরিষ্কার করা হয়েছে!' : 'All leads successfully purged!');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleDeleteLead = (id: string) => {
    setConfirmState({ mode: 'single', leadId: id });
  };

  const handleClearAllLeads = () => {
    setConfirmState({ mode: 'all' });
  };

  // Prepopulate Campaign Templates
  const handleSelectTemplate = (templateKey: string) => {
    if (templateKey === 'hiring') {
      setCampaignForm({
        ...campaignForm,
        subject: "Hiring Cooperation Sourcing Proposal for [Brand Name]",
        emailTemplate: `Dear HR Team at [Brand Name],

We represent Manpower Hub (Kushtia & Khulna Verified Trades Sourcing). 

We notice that your factory or retail branches require skilled labor. We would like to collaborate as your regional manpower supplying client, handling NID vetting and quality evaluations on our end.

Website Details: [Website]
Contact Us: [Contact Us]

Best regards,
Outreach Sourcing Unit`
      });
    } else if (templateKey === 'tech') {
      setCampaignForm({
        ...campaignForm,
        subject: "Industrial Plant Maintenance Outsource Proposal",
        emailTemplate: `Hello Facilities Sourcing team at [Brand Name],

Manpower Hub provides reliable, professional on-demand Electricians, AC Engineers, and Machinery Operators in the Khulna/Kushtia division.

We noticed your regional setups and want to pitch a maintenance SLA. All workers are certified and verified under NID.

Please find more details at Contact: [Contact Us]

Regards,
Admin Director`
      });
    }
  };

  const toggleLeadSelection = (id: string) => {
    if (selectedLeadIds.includes(id)) {
      setSelectedLeadIds(selectedLeadIds.filter(x => x !== id));
    } else {
      setSelectedLeadIds([...selectedLeadIds, id]);
    }
  };

  const toggleAllLeads = () => {
    const visibleIds = filteredLeads.map(l => l.id);
    const allSelected = visibleIds.every(id => selectedLeadIds.includes(id));
    if (allSelected) {
      setSelectedLeadIds(selectedLeadIds.filter(id => !visibleIds.includes(id)));
    } else {
      setSelectedLeadIds(Array.from(new Set([...selectedLeadIds, ...visibleIds])));
    }
  };

  // Filter leads
  const filteredLeads = leads.filter(l => {
    const matchesSearch = l.brandName.toLowerCase().includes(crmSearch.toLowerCase()) || 
                          l.notes.toLowerCase().includes(crmSearch.toLowerCase()) ||
                          l.professionalEmail.toLowerCase().includes(crmSearch.toLowerCase());
    const matchesStatus = crmStatusFilter === 'all' || 
                          (crmStatusFilter === 'verified' && l.status === 'valid_email') ||
                          (crmStatusFilter === 'sent' && l.status === 'sent') ||
                          (crmStatusFilter === 'bounced' && l.status === 'bounce') ||
                          (crmStatusFilter === 'failed' && !l.professionalEmail);
    return matchesSearch && matchesStatus;
  });

  if (authState === 'checking') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-3">
        <RefreshCw className="w-6 h-6 animate-spin text-teal-700 mx-auto" />
        <p className="text-sm font-bold text-slate-800 dark:text-slate-200 font-bangla">
          {isBN ? 'অ্যাডমিন অনুমোদন যাচাই করা হচ্ছে...' : 'Checking admin authorization...'}
        </p>
      </div>
    );
  }

  if (authState === 'unauthorized') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white dark:bg-gray-850 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-slate-950 dark:text-white font-bangla">
            {isBN ? 'শুধুমাত্র অ্যাডমিনের জন্য সংরক্ষিত সেকশন' : 'Admin-Only Outreach CRM'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-bangla leading-relaxed">
            {isBN
              ? 'কর্পোরেট B2B লিড সংগ্রহ ও ইমেইল আউটরিচ টুলটি শুধু প্ল্যাটফর্ম অ্যাডমিন প্যানেল থেকে ব্যবহারের জন্য। সাধারণ গ্রাহক ও কর্মীরা হোমপেজ, কর্মী তালিকা বা জব বোর্ড ব্যবহার করতে পারেন।'
              : 'This B2B Lead Sourcing & Outreach CRM is restricted to platform administrators. Please sign in with an admin account or return to the directory.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/auth?mode=login"
              className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold font-bangla"
            >
              {isBN ? 'অ্যাডমিন লগইন করুন' : 'Admin Login'}
            </Link>
            <Link
              to="/"
              className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 font-bangla"
            >
              {isBN ? 'হোমপেজে ফিরুন' : 'Back to Home'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={embedded ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in'}
      id="outreach-dashboard"
    >
      {/* Header */}
      <div className="relative bg-gradient-to-br from-slate-900 via-blue-950 to-slate-950 text-white rounded-3xl p-6 md:p-8 shadow-xl overflow-hidden border border-slate-800">
        <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex-1">
            <p className="text-xs font-bold text-teal-300 uppercase tracking-wider mb-2 font-bangla flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isBN ? 'অ্যাডমিন B2B কর্পোরেট আউটরিচ CRM' : 'Admin B2B Corporate Outreach CRM'}</span>
            </p>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white mb-2 font-bangla">
              {isBN ? 'কর্পোরেট লিড জেনারেশন ও B2B আউটরিচ এজেন্ট' : 'Corporate Lead Sourcing & B2B Outreach Agent'}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-200 max-w-3xl leading-relaxed font-bangla">
              {isBN
                ? 'কারখানা, ঠিকাদারি প্রতিষ্ঠান ও কর্পোরেট ক্লায়েন্টদের অফিশিয়াল ওয়েবসাইট ও ইমেইল সংগ্রহ করে বাল্ক কর্মী সরবরাহের প্রস্তাব পাঠান।'
                : 'Research target companies, curate verified corporate contacts, export CSV leads, and send B2B manpower partnership proposals.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl px-5 py-3 text-center min-w-[110px]">
              <span className="block text-xl font-bold text-emerald-400 tabular-nums">{leads.length}</span>
              <span className="text-xs text-slate-200 font-bold font-bangla">{isBN ? 'মোট লিড' : 'Total Leads'}</span>
            </div>
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl px-5 py-3 text-center min-w-[110px]">
              <span className="block text-xl font-bold text-sky-400 tabular-nums">
                {leads.filter(l => l.status === 'sent').length}
              </span>
              <span className="text-xs text-slate-200 font-bold font-bangla">{isBN ? 'মেইল প্রেরিত' : 'Dispatched'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* GLOBAL SERVER NOTIFICATION TOAST */}
      {serverAlert && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`mb-6 p-4 rounded-xl border flex items-center gap-2 text-sm font-semibold shadow-md ${
            serverAlert.type === 'success' 
              ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800' 
              : 'bg-red-50 dark:bg-red-950/20 text-red-800 dark:text-red-400 border-red-200 dark:border-red-800'
          }`}
        >
          {serverAlert.type === 'success' ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <AlertOctagon className="w-4 h-4 text-red-500" />}
          <span>{serverAlert.text}</span>
        </motion.div>
      )}

      {/* DASHBOARD TAB CONTROLS */}
      <div className="flex border-b border-gray-200 dark:border-gray-800 mb-8 overflow-x-auto gap-1">
        <button
          onClick={() => setActiveTab('collector')}
          className={`flex items-center gap-2 px-5 py-3.5 border-b-2 text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'collector'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
              : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Search className="w-4 h-4" />
          {isBN ? '০১. লিড কালেক্টর ও রিসার্চ' : '01. Lead Collector & AI Research'}
        </button>
        <button
          onClick={() => setActiveTab('crm')}
          className={`flex items-center gap-2 px-5 py-3.5 border-b-2 text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'crm'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
              : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          {isBN ? '০২. লিড ড্যাশবোর্ড (CRM)' : '02. CRM Sourced Leads Dashboard'}
          <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-full text-xs">
            {leads.length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('outreach')}
          className={`flex items-center gap-2 px-5 py-3.5 border-b-2 text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'outreach'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
              : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Mail className="w-4 h-4" />
          {isBN ? '০৩. বাল্ক ঠান্ডা মেইল ক্যাম্পেইন' : '03. Cold Outreach Campaign'}
          {selectedLeadIds.length > 0 && (
            <span className="px-2 py-0.5 bg-emerald-500 text-white rounded-full text-xs animate-bounce">
              {selectedLeadIds.length}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: COLLECTOR & AI RESEARCH */}
      {activeTab === 'collector' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Brand Import Card */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm flex flex-col gap-5">
            <div>
              <h2 className="text-lg font-bold text-gray-950 dark:text-white mb-1 font-bangla">
                {isBN ? "ব্র্যান্ডের নামের তালিকা প্রবেশ করান" : "Import Brand & Recipient Company Names"}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {isBN 
                  ? "প্রতি লাইনে একটি করে Bd brand/company এর নাম লিখুন। আমাদের AI সবার অফিশিয়াল ওয়েবসাইট, প্রফেশনাল ইমেইল, কন্টাক্ট লিঙ্ক ভেরিফাইড সোর্স থেকে খুঁজে বের করবে।"
                  : "Input BD industries & target companies (one per line). AI Search Grounding pulls secure corporate email coordinates."}
              </p>
            </div>

            <textarea
              value={rawBrandsText}
              onChange={(e) => setRawBrandsText(e.target.value)}
              disabled={isResearching}
              className="w-full h-72 p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none focus:border-transparent transition"
              placeholder={isBN ? "যেমন:\nWalton Group\nAkij Group\nBSRM Steel" : "Enter business names here..."}
            />

            <div className="flex gap-3 justify-end">
              <button
                onClick={parsePastedBrands}
                disabled={isResearching}
                className="px-5 py-2.5 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-300 transition"
              >
                {isBN ? "ডুপ্লিকেট ডাটা ক্লীন করুন" : "Clean & Parse List"}
              </button>
              <button
                onClick={startAIBrandResearch}
                disabled={isResearching || rawBrandsText.trim().length === 0}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black tracking-tight shadow-lg shadow-blue-500/20 hover:scale-[1.02] transition"
              >
                {isResearching ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>{isBN ? `রিসার্চ হচ্ছে (${researchIndex}/${cleanedBrands.length})` : `Processing Sourcing Hub...`}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{isBN ? "এআই রিসার্চ শুরু করুন (ইনশাল্লাহ)" : "Start AI Organic Research"}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Sourcing Intelligence Live Logger sidebar */}
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2 font-bangla">
              <span className="w-2 h-2 bg-emerald-600 rounded-full"></span>
              {isBN ? "রিসার্চ কনসোল লগ" : "Sourcing Console Stream"}
            </h3>
            
            {/* Active loading card */}
            {isResearching && (
              <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-4 flex flex-col gap-2">
                <p className="text-xs font-black text-blue-700 dark:text-blue-400 font-bangla">
                  {isBN ? `কোম্পানি অনুসন্ধান করা হচ্ছে...` : `Extracting Web Records...`}
                </p>
                <div className="text-base font-bold text-slate-950 dark:text-white">
                  {activeResearchBrand}
                </div>
                <div className="w-full bg-slate-200 dark:bg-gray-800 rounded-full h-2 overflow-hidden mt-1">
                  <div 
                    className="bg-gradient-to-r from-blue-600 to-emerald-500 h-2 transition-all duration-300" 
                    style={{ width: `${(researchIndex / cleanedBrands.length) * 100}%` }}
                  />
                </div>
                <div className="text-xs text-slate-700 dark:text-slate-300 flex justify-between font-bold">
                  <span>{researchIndex} / {cleanedBrands.length}</span>
                  <span>{Math.round((researchIndex / cleanedBrands.length) * 100)}%</span>
                </div>
              </div>
            )}

            {/* Scrollable logs */}
            <div className="flex-1 min-h-[220px] max-h-[350px] overflow-y-auto bg-slate-50 dark:bg-gray-950 rounded-xl p-3 border border-slate-200 dark:border-gray-800 font-mono text-xs text-slate-800 dark:text-slate-200 space-y-1.5 leading-relaxed">
              {researchLogs.map((log, index) => (
                <div key={index} className={index === 0 ? "text-blue-700 dark:text-blue-400 font-bold" : ""}>
                  {log}
                </div>
              ))}
              {researchLogs.length === 0 && (
                <div className="h-full flex items-center justify-center text-center text-slate-600 dark:text-slate-400 max-w-[220px] mx-auto py-12 font-bangla">
                  {isBN 
                    ? "কোম্পানির নাম লিখে 'রিসার্চ শুরু করুন' বাটনে ক্লিক করুন।" 
                    : "Paste target companies and start research."}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CRM LEADS LIST */}
      {activeTab === 'crm' && (
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm overflow-hidden flex flex-col">
          
          {/* CRM Search & Action Bar */}
          <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={crmSearch}
                onChange={(e) => setCrmSearch(e.target.value)}
                placeholder={isBN ? "ব্র্যান্ড বা ইমেইল দিয়ে খুঁজুন..." : "Filter brand leads..."}
                className="px-4 py-2 text-xs border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none focus:border-transparent transition w-full md:w-64"
              />
              <select
                value={crmStatusFilter}
                onChange={(e) => setCrmStatusFilter(e.target.value)}
                className="px-4 py-2 text-xs border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
              >
                <option value="all">{isBN ? 'সব লিড' : 'All Leads'}</option>
                <option value="verified">{isBN ? 'ভেরিফাইড ইমেইল' : 'Verified Email'}</option>
                <option value="sent">{isBN ? 'প্রেরিত ক্যাম্পেইন' : 'Succeeded Campaign'}</option>
                <option value="bounced">{isBN ? 'বাউন্সড ইমেইল' : 'Bypassed / Bounce'}</option>
                <option value="failed">{isBN ? 'মেইল ছাড়া লিড' : 'Corporate Mail Missing'}</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleClearAllLeads}
                disabled={leads.length === 0}
                className="inline-flex items-center gap-1 px-4 py-2 text-[11px] font-bold border border-red-200 dark:border-red-950 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 rounded-xl transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isBN ? 'সব মুছুন' : 'Purge All'}</span>
              </button>
              <button
                onClick={exportToSpreadsheet}
                disabled={leads.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-black bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition shadow-sm shadow-emerald-500/10"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{isBN ? 'এক্সেল নামান' : 'Export Excel / CSV'}</span>
              </button>
            </div>
          </div>

          {/* CRM Table */}
          <div className="overflow-x-auto">
            {leads.length === 0 ? (
              <div className="py-24 text-center max-w-md mx-auto">
                <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                  <Search className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white mb-1">
                  {isBN ? "কোনো সংগৃহীত লিড নেই" : "No leads in registry database"}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-4">
                  {isBN 
                    ? "ব্র্যান্ড রিসার্চ ট্যাব ব্যবহার করে কোম্পানি সার্চ করুন। গুগল সার্চ গ্রাউন্ডেড কৃত্রিম মেধা দ্বারা সব কোম্পানি লিড এখানে স্বয়ংক্রিয়ভাবে সাজানো হবে।"
                    : "Populate corporate leads by typing company names in research tab. Results are structured here in structured grids."}
                </p>
                <button
                  onClick={() => setActiveTab('collector')}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition"
                >
                  {isBN ? 'লিড কালেক্ট শুরু করুন' : 'Collect Leads Now'}
                </button>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-950 border-b border-gray-100 dark:border-gray-800 text-[10px] uppercase font-bold text-gray-500 dark:text-gray-400 tracking-wider">
                    <th className="py-4 px-6 text-center w-12">
                      <input
                        type="checkbox"
                        checked={leads.length > 0 && filteredLeads.every(l => selectedLeadIds.includes(l.id))}
                        onChange={toggleAllLeads}
                        className="rounded"
                      />
                    </th>
                    <th className="py-4 px-6">{isBN ? 'কোম্পানি/ব্র্যান্ড' : 'Company Brand'}</th>
                    <th className="py-4 px-6">{isBN ? 'ব্যবসায়িক মেইল' : 'Professional Corporate Email'}</th>
                    <th className="py-4 px-6">{isBN ? 'অফিশিয়াল ওয়েবসাইট' : 'Website'}</th>
                    <th className="py-4 px-6 text-center">{isBN ? 'সিকিউরিটি ট্রাস্ট' : 'Trust score'}</th>
                    <th className="py-4 px-6">{isBN ? 'আউটরিচ স্ট্যাটাস' : 'Outreach State'}</th>
                    <th className="py-4 px-6 text-right">{isBN ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                  {filteredLeads.map((lead) => {
                    const isSelected = selectedLeadIds.includes(lead.id);
                    const isEditing = editingLeadId === lead.id;

                    return (
                      <tr 
                        key={lead.id} 
                        className={`hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors ${
                          isSelected ? 'bg-blue-50/20 dark:bg-blue-900/10' : ''
                        }`}
                      >
                        <td className="py-4 px-6 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleLeadSelection(lead.id)}
                            className="rounded"
                          />
                        </td>
                        <td className="py-4 px-6">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editForm.brandName || ''}
                              onChange={(e) => setEditForm({ ...editForm, brandName: e.target.value })}
                              className="px-2 py-1 rounded border bg-white dark:bg-gray-900 w-full text-xs"
                            />
                          ) : (
                            <div className="flex flex-col">
                              <span className="font-extrabold text-gray-900 dark:text-white">{lead.brandName}</span>
                              <span className="text-[10px] text-slate-700 dark:text-slate-300 font-mono italic max-w-[200px] truncate" title={lead.notes}>
                                {lead.notes}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-6 font-mono">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editForm.professionalEmail || ''}
                              onChange={(e) => setEditForm({ ...editForm, professionalEmail: e.target.value })}
                              className="px-2 py-1 rounded border bg-white dark:bg-gray-900 w-full text-xs"
                            />
                          ) : (
                            <div className="flex items-center gap-1.5">
                              {lead.professionalEmail ? (
                                <>
                                  <span className="text-gray-800 dark:text-gray-200">{lead.professionalEmail}</span>
                                  {lead.domainTrustRange > 70 && (
                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500/10" title="Domain verified corporate account" />
                                  )}
                                </>
                              ) : (
                                <span className="text-red-600 font-bold text-[10px] bg-red-100/50 dark:bg-red-950/20 px-2 py-0.5 rounded">
                                  {isBN ? 'ইমেইল মেলেনি' : 'Inquire Missing'}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-6 font-mono text-slate-700 dark:text-slate-300">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editForm.officialWebsite || ''}
                              onChange={(e) => setEditForm({ ...editForm, officialWebsite: e.target.value })}
                              className="px-2 py-1 rounded border bg-white dark:bg-gray-900 w-full text-xs"
                            />
                          ) : (
                            <a 
                              href={lead.officialWebsite} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-blue-600 hover:underline inline-flex items-center gap-1"
                            >
                              <span>{lead.officialWebsite.replace(/^https?:\/\/(www\.)?/, '')}</span>
                              <Globe className="w-3 h-3 text-slate-700 dark:text-slate-300" />
                            </a>
                          )}
                        </td>
                        <td className="py-4 px-6 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-black font-mono ${
                            lead.domainTrustRange > 80 
                              ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600' 
                              : lead.domainTrustRange > 50 
                                ? 'bg-orange-50 dark:bg-orange-950/20 text-orange-600' 
                                : 'bg-red-50 dark:bg-red-950/20 text-red-600'
                          }`}>
                            {lead.domainTrustRange}%
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex flex-col gap-0.5">
                            <span className={`text-[10px] uppercase font-black ${
                              lead.status === 'sent' 
                                ? 'text-emerald-500' 
                                : lead.status === 'bounce' 
                                  ? 'text-red-500' 
                                  : 'text-gray-500'
                            }`}>
                              {lead.status === 'sent' 
                                ? (isBN ? 'মেইল প্রেরিত' : 'Mailed') 
                                : lead.status === 'bounce' 
                                  ? (isBN ? 'বাউন্সড' : 'Bounced') 
                                  : (isBN ? 'প্রস্তুত' : 'Collected')}
                            </span>
                            {lead.sentAt && (
                              <span className="text-[9px] text-gray-400 font-mono">
                                {new Date(lead.sentAt).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {isEditing ? (
                              <button
                                onClick={() => handleSaveEdit(lead.id)}
                                className="p-1 bg-emerald-500 text-white rounded hover:bg-emerald-600 transition"
                                title="Save"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleStartEdit(lead)}
                                className="p-1 text-gray-400 hover:text-blue-500 dark:hover:text-blue-400 transition"
                                title="Edit parameters"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteLead(lead.id)}
                              className="p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition"
                              title="Delete record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: MARKETING COLD OUTREACH CAMPAIGN */}
      {activeTab === 'outreach' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
          
          {/* Email Template Composer & SMTP Config */}
          <div className="lg:col-span-2 flex flex-col gap-8">
            
            {/* Quick Templates Selector */}
            <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 shadow-sm">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3.5 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" />
                {isBN ? "ট্রিগার ও টেমপ্লেট লাইব্রেরি" : "Cold Pitch Sourcing Templates Layout"}
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleSelectTemplate('hiring')}
                  className="px-4 py-2 border rounded-xl text-xs font-bold bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 dark:border-gray-700 text-gray-800 dark:text-gray-200 transition"
                >
                  🏢 {isBN ? 'মার্চেন্ট ও বাল্ক কর্মী সাপ্লাই পিচ' : 'Manpower Staffing Partnership'}
                </button>
                <button
                  onClick={() => handleSelectTemplate('tech')}
                  className="px-4 py-2 border rounded-xl text-xs font-bold bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 dark:border-gray-700 text-gray-800 dark:text-gray-200 transition"
                >
                  ⚡ {isBN ? 'টেকনিকাল সার্ভিসেস অফার' : 'Factory Maintenance SLA Proposal'}
                </button>
              </div>
            </div>

            {/* Campaign Sender Body */}
            <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm flex flex-col gap-5">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-extrabold text-gray-900 dark:text-gray-200">
                    {isBN ? 'আউটরিচ ক্যাম্পেইন নাম' : 'Outreach Campaign Identifier'}
                  </label>
                  <input
                    type="text"
                    value={campaignForm.name}
                    onChange={(e) => setCampaignForm({ ...campaignForm, name: e.target.value })}
                    className="px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 text-xs text-gray-950 dark:text-white"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-extrabold text-gray-900 dark:text-gray-200">
                    {isBN ? 'ইমেইল ইমেইলের বিষয় (Subject)' : 'Email Subject Line'}
                  </label>
                  <input
                    type="text"
                    value={campaignForm.subject}
                    onChange={(e) => setCampaignForm({ ...campaignForm, subject: e.target.value })}
                    className="px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 text-xs text-gray-950 dark:text-white font-semibold"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center text-xs">
                  <label className="font-extrabold text-gray-900 dark:text-gray-200">
                    {isBN ? 'ইমেইল পিচ বডি (Email Pitch Template)' : 'Custom email Pitch Message'}
                  </label>
                  <span className="text-[10px] text-slate-700 dark:text-slate-300 font-mono italic">
                    Offers token codes: <strong className="text-blue-600">[Brand Name]</strong>, <strong className="text-blue-600">[Website]</strong>, <strong className="text-blue-600">[Contact Us]</strong>
                  </span>
                </div>
                <textarea
                  value={campaignForm.emailTemplate}
                  onChange={(e) => setCampaignForm({ ...campaignForm, emailTemplate: e.target.value })}
                  className="w-full h-80 p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 text-xs text-gray-900 dark:text-white font-mono leading-relaxed focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* SMTP configuration Drawer Panel */}
              <div className="bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-4 flex flex-col gap-3">
                <h4 className="text-xs font-black uppercase text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Settings className="w-3.5 h-3.5" />
                  {isBN ? "SMTP গেটওয়ে এবং অ্যান্টি-স্প্যাম প্রক্সি কনফিগারেশন" : "Credentials SMTP Gateway & Anti-Spam Safety Controls"}
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-[11px]">
                  <div className="flex flex-col gap-1">
                    <span className="text-slate-700 dark:text-slate-300 font-bold">SMTP Server</span>
                    <input
                      type="text"
                      value={campaignForm.smtpHost}
                      onChange={(e) => setCampaignForm({ ...campaignForm, smtpHost: e.target.value })}
                      className="px-2 py-1.5 border bg-white dark:bg-gray-900 text-gray-900 dark:text-white rounded"
                    />
                  </div>
                  <div className="flex flex-col gap-1 col-span-1">
                    <span className="text-slate-700 dark:text-slate-300 font-bold">Port Type</span>
                    <input
                      type="number"
                      value={campaignForm.smtpPort}
                      onChange={(e) => setCampaignForm({ ...campaignForm, smtpPort: parseInt(e.target.value) || 587 })}
                      className="px-2 py-1.5 border bg-white dark:bg-gray-900 text-gray-900 dark:text-white rounded"
                    />
                  </div>
                  <div className="flex flex-col gap-1 col-span-1 md:col-span-2">
                    <span className="text-slate-700 dark:text-slate-300 font-bold">Authentic User</span>
                    <input
                      type="text"
                      value={campaignForm.smtpUser}
                      onChange={(e) => setCampaignForm({ ...campaignForm, smtpUser: e.target.value })}
                      className="px-2 py-1.5 border bg-white dark:bg-gray-900 text-gray-900 dark:text-white rounded"
                    />
                  </div>
                </div>

                {/* Delay configuration anti-spam */}
                <div className="text-[11px] border-t border-gray-200 dark:border-gray-800 pt-2 flex flex-col md:flex-row md:items-center justify-between gap-2 text-slate-700 dark:text-slate-300 font-bold">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    {isBN ? 'স্প্যামিং সুরক্ষায় প্রতিটি মেইলের মাঝে সময়ের বিরতি:' : 'Anti-Spam security Delay seconds per recipient:'}
                  </span>
                  
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="1"
                      max="30"
                      value={campaignForm.antiSpamDelay}
                      onChange={(e) => setCampaignForm({ ...campaignForm, antiSpamDelay: parseInt(e.target.value) || 3 })}
                    />
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded font-bold font-mono">
                      {campaignForm.antiSpamDelay}s {isBN ? 'সেকেন্ড' : 'Wait'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action and Recipients checklist */}
              <div className="flex items-center justify-between border-t border-gray-200 dark:border-gray-800 pt-4">
                <div className="text-xs text-slate-700 dark:text-slate-300 font-bold">
                  {isBN ? `মোট ${selectedLeadIds.length} টি প্রাপক লিড মেইলার কিউতে অপেক্ষমান।` : `${selectedLeadIds.length} recipient company leads currently queued up.`}
                </div>
                <button
                  onClick={executeOutreachCampaign}
                  disabled={isSendingCampaign || selectedLeadIds.length === 0}
                  className="inline-flex items-center gap-1.5 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black hover:scale-[1.01] transition shadow-lg shadow-blue-500/10"
                >
                  {isSendingCampaign ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>{isBN ? `প্রেরণ করা হচ্ছে (${sendProgress.current}/${sendProgress.total})` : `Dispatched Senders...`}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>{isBN ? "আউটরিচ ক্যাম্পেইন শুরু করুন" : "Discharging Bulk Campaign Pitch"}</span>
                    </>
                  )}
                </button>
              </div>

            </div>
          </div>

          {/* Active campaign execution logger stream */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
            <h3 className="text-xs font-black uppercase text-slate-900 dark:text-white flex items-center gap-2 font-bangla">
              <span className="w-2 h-2 bg-indigo-600 rounded-full" />
              {isBN ? 'আউটরিচ মেলিং ইঞ্জিন ট্র্যাকার' : 'Mailing Engine Tracker'}
            </h3>

            {/* Micro loading widget */}
            {isSendingCampaign && (
              <div className="bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl p-4 flex flex-col gap-2 font-bold">
                <span className="text-xs text-indigo-700 dark:text-indigo-400 uppercase tracking-wider block font-black">
                  {isBN ? 'মেইল কিউ চলমান...' : 'Dispatching campaign...'}
                </span>
                <span className="text-xs text-slate-900 dark:text-slate-100">
                  {isBN ? `মোট প্রেরণ সম্পন্ন: ${sendProgress.current}/${sendProgress.total}` : `${sendProgress.current} of ${sendProgress.total} processed`}
                </span>
                <div className="w-full bg-slate-200 dark:bg-gray-800 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-indigo-600 h-2 transition-all duration-300"
                    style={{ width: `${(sendProgress.current / sendProgress.total) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* Campaign Console */}
            <div className="flex-1 min-h-[300px] overflow-y-auto bg-slate-50 dark:bg-gray-950 border border-slate-200 dark:border-gray-800 rounded-xl p-3.5 font-mono text-xs text-slate-800 dark:text-gray-200 leading-relaxed space-y-2">
              {sendLogs.map((log, index) => (
                <div key={index} className={index === 0 ? "text-indigo-700 dark:text-indigo-400 font-bold" : ""}>
                  {log}
                </div>
              ))}
              {sendLogs.length === 0 && (
                <div className="h-full flex items-center justify-center text-center text-slate-600 dark:text-slate-400 max-w-[220px] mx-auto py-16 font-bangla">
                  {isBN ? 'আউটরিচ শুরু করলে মেইলিং রিপোর্ট এখানে দেখাবে।' : 'Start outreach to inspect SMTP delivery reports here.'}
                </div>
              )}
            </div>
          </div>
          
        </div>
      )}

      {/* FOOTER ADMONITION FOR REAL TRANSPARENCY */}
      <div className="mt-12 bg-blue-50/40 dark:bg-blue-950/10 border border-blue-105/50 dark:border-blue-900/40 rounded-2xl p-5 flex items-start gap-3.5 text-xs text-blue-800 dark:text-blue-300 font-semibold leading-relaxed">
        <InfoIcon className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-extrabold text-blue-900 dark:text-blue-200">
            {isBN ? "এন্টি-স্প্যাম প্রক্সি পলিসি ও লিড ডাটা লেজিটিমেসি নোটিশ:" : "Anti-Spam Proxy Policy & SMTP Gateway Transparency Notice:"}
          </p>
          <p>
            {isBN
              ? "ম্যানপাওয়ার হাব স্প্যামিং বা অযাচিত বিজ্ঞাপন প্রেরণকে কঠোরভাবে নিরুৎসাহিত করে। প্রতিটি ব্র্যান্ড লিড গুগল সার্চ এগ্রিগেশনের মাধ্যমে বাস্তব কর্পোরেট সোর্স থেকে সংগৃহীত। কোম্পানি রিসার্চ করার পাশাপাশি বাল্ক মেইলিং সেশনের সময় অবশ্যই ৩০ সেকেন্ড পর্যন্ত সময়ের বিরতি (Rate limits Delay) প্র্যাকটিস করুন যাতে আপনার ডোমেন ট্রাস্ট স্কোর এবং আইপি রেটিং সুরক্ষিত থাকে।"
              : "Cold emails must comply with Can-Spam guidance. We advise ensuring intervals are configured (e.g. 10-30s) to keep transactional SMTP reputation intact and satisfy ISP proxy traffic control boards."}
          </p>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(confirmState)}
        tone="danger"
        busy={confirmBusy}
        title={
          confirmState?.mode === 'all'
            ? isBN
              ? 'সব লিড মুছে ফেলতে চান?'
              : 'Purge all collected leads?'
            : isBN
            ? 'লিডটি মুছে ফেলতে চান?'
            : 'Delete this lead?'
        }
        message={
          confirmState?.mode === 'all'
            ? isBN
              ? 'তালিকায় থাকা সব কর্পোরেট আউটরিচ লিড স্থায়ীভাবে মুছে যাবে।'
              : 'All collected corporate outreach leads will be permanently deleted.'
            : isBN
            ? 'নির্বাচিত এই কর্পোরেট লিডটি তালিকা থেকে স্থায়ীভাবে মুছে যাবে।'
            : 'This corporate outreach lead will be permanently removed.'
        }
        confirmLabel={isBN ? 'হ্যাঁ, মুছে ফেলুন' : 'Yes, Delete'}
        cancelLabel={isBN ? 'বাতিল করুন' : 'Cancel'}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          const target = confirmState;
          if (!target) return;
          if (target.mode === 'all') {
            await executeClearAllLeads();
          } else if (target.leadId) {
            await executeDeleteLead(target.leadId);
          }
          setConfirmState(null);
        }}
      />
    </div>
  );
}

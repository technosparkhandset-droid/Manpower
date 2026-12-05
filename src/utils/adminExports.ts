const escapeHtml = (value: unknown): string => {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

export const calculateProfileCompletenessPct = (p: any): number => {
  if (!p) return 0;
  const totalFields = 10;
  let filledFields = 0;

  if (p.fullName && String(p.fullName).trim().length > 0) filledFields++;
  if (p.phone && String(p.phone).trim().length > 0) filledFields++;
  if (p.bio && String(p.bio).trim().length > 10) filledFields++;
  if (
    p.profilePhoto &&
    String(p.profilePhoto).trim().length > 0 &&
    !String(p.profilePhoto).includes('unsplash.com/photo-1515713875002-d1d0cf377fde') &&
    !String(p.profilePhoto).includes('unsplash.com/photo-1535713875002-d1d0cf377fde')
  ) {
    filledFields++;
  }
  if (p.age && String(p.age).trim().length > 0) filledFields++;
  if (p.gender && String(p.gender).trim().length > 0) filledFields++;
  if (p.serviceArea && String(p.serviceArea).trim().length > 0) filledFields++;
  if (p.nidNumber && String(p.nidNumber).trim().length > 0) filledFields++;
  if (p.primaryCategory && String(p.primaryCategory).trim().length > 0) filledFields++;
  if (p.experienceYears && String(p.experienceYears).trim().length > 0 && Number(p.experienceYears) > 0) {
    filledFields++;
  }

  return Math.min(Math.floor((filledFields / totalFields) * 100), 100);
};

export const printHtmlViaIframe = (htmlContent: string) => {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return false;
  }

  doc.open();
  doc.write(htmlContent);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (err) {
      console.error('Iframe print trigger error:', err);
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 2000);
    }
  };

  setTimeout(triggerPrint, 350);
  return true;
};

export const downloadSingleProfileText = (
  p: any,
  onSuccess?: (msg: string) => void
) => {
  const completeness = calculateProfileCompletenessPct(p);
  const regDate = p.registrationDate
    ? String(p.registrationDate).substring(0, 16).replace('T', ' ')
    : p.createdAt
    ? String(p.createdAt).substring(0, 16).replace('T', ' ')
    : 'N/A';

  const lines = [
    '========================================================================',
    '               MANPOWER HUB - WORKER PROFILE BACKUP (.TXT)',
    '========================================================================',
    `Exported At       : ${new Date().toISOString().replace('T', ' ').substring(0, 16)} UTC`,
    `Full Name         : ${p.fullName || 'N/A'}`,
    `Profile ID / Slug : ${p.id || 'N/A'} (/${p.slug || ''})`,
    `Role / Category   : ${p.role || 'worker'} / ${p.primaryCategory || 'N/A'}`,
    `Contact Phone     : ${p.phone || 'N/A'}`,
    `Account Email     : ${p.email || 'N/A'}`,
    `Location          : ${p.serviceArea || 'Local'}, ${p.district || ''}, ${p.division || ''}`,
    `Full Address      : ${p.fullAddress || 'N/A'}`,
    `Experience        : ${p.experienceYears || 0} years`,
    `Rating / Jobs     : ★ ${p.rating || 5.0} (${p.jobsCompleted || 0} completed)`,
    `Profile Views     : ${p.profileViews || 0}`,
    `Starting / Visit  : ${p.startingPrice ? `৳${p.startingPrice}` : 'Negotiable'} / Visit: ${p.visitFee ? `৳${p.visitFee}` : 'N/A'}`,
    `NID Number        : ${p.nidNumber || 'Not Uploaded'}`,
    `Approval Status   : ${p.verification?.approved !== false ? 'APPROVED' : 'PENDING'}`,
    `NID / Skill Badge : NID=${p.verification?.nidVerified ? 'Yes' : 'No'} | Skill=${p.verification?.skillVerified ? 'Yes' : 'No'}`,
    `Completeness      : ${completeness}%`,
    `Registered At     : ${regDate}`,
    '------------------------------------------------------------------------',
    'Biography:',
    p.bio || 'No biography available.',
    '------------------------------------------------------------------------',
  ];

  if (Array.isArray(p.priceList) && p.priceList.length > 0) {
    lines.push('Rate Card:');
    p.priceList.forEach((item: any) => {
      lines.push(`  - ${item.service}: ৳${item.priceFrom}`);
    });
    lines.push('------------------------------------------------------------------------');
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const safeSlug = String(p.slug || p.id || 'profile').replace(/[^a-zA-Z0-9_-]/g, '_');
  a.download = `manpower-hub-${safeSlug}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  if (onSuccess) {
    onSuccess(`${p.fullName} এর টেক্সট ব্যাকআপ (.txt) ডাউনলোড হয়েছে।`);
  }
};

export const openSingleProfilePdfBioData = (
  p: any,
  onSuccess?: (msg: string) => void
) => {
  const completeness = calculateProfileCompletenessPct(p);
  const regDate = p.registrationDate
    ? String(p.registrationDate).substring(0, 16).replace('T', ' ')
    : p.createdAt
    ? String(p.createdAt).substring(0, 16).replace('T', ' ')
    : 'N/A';

  const priceRows =
    Array.isArray(p.priceList) && p.priceList.length > 0
      ? p.priceList
          .map(
            (item: any) =>
              `<tr><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;">${escapeHtml(item.service)}</td><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">৳${escapeHtml(item.priceFrom)}</td></tr>`
          )
          .join('')
      : '';

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="bn">
      <head>
        <meta charset="utf-8" />
        <title>Bio-Data - ${escapeHtml(p.fullName)}</title>
        <style>
          body { font-family: 'Segoe UI', 'Noto Sans Bengali', Arial, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #fff; }
          .sheet { max-width: 780px; margin: 0 auto; border: 2px solid #0f766e; border-radius: 14px; padding: 28px; }
          .topbar { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 20px; }
          .brand { font-size: 12px; font-weight: 800; color: #0f766e; text-transform: uppercase; letter-spacing: 0.08em; }
          .title { font-size: 22px; font-weight: 900; margin: 4px 0 0; }
          .badge { display: inline-block; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 800; background: ${p.verification?.approved !== false ? '#d1fae5' : '#fef3c7'}; color: ${p.verification?.approved !== false ? '#065f46' : '#92400e'}; }
          .hero { display: flex; gap: 20px; align-items: center; margin-bottom: 20px; background: #f8fafc; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0; }
          .avatar { width: 88px; height: 88px; border-radius: 12px; object-fit: cover; border: 2px solid #0f766e; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 18px; }
          .field { background: #f8fafc; padding: 10px 12px; border-radius: 8px; border: 1px solid #e2e8f0; }
          .field label { display: block; font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; margin-bottom: 3px; }
          .field div { font-size: 13px; font-weight: 700; color: #0f172a; }
          .bio { background: #f0fdfa; border-left: 4px solid #0f766e; padding: 14px; border-radius: 8px; font-size: 13px; line-height: 1.6; margin-bottom: 18px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
          .footer { margin-top: 22px; padding-top: 12px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
          @media print { body { padding: 12px; } }
        </style>
      </head>
      <body>
        <div class="sheet">
          <div class="topbar">
            <div>
              <div class="brand">Manpower Hub · Verified Bio-Data Sheet</div>
              <h1 class="title">${escapeHtml(p.fullName)}</h1>
            </div>
            <span class="badge">${p.verification?.approved !== false ? 'APPROVED MEMBER' : 'PENDING APPROVAL'}</span>
          </div>

          <div class="hero">
            ${p.profilePhoto ? `<img class="avatar" src="${escapeHtml(p.profilePhoto)}" alt="" />` : ''}
            <div>
              <div style="font-size:14px;font-weight:800;color:#0f766e;text-transform:uppercase;">${escapeHtml(p.primaryCategory || p.role)} (${escapeHtml(p.role)})</div>
              <div style="font-size:12px;color:#475569;margin-top:4px;">Profile URL: /workers/${escapeHtml(p.slug)}</div>
              <div style="font-size:12px;color:#475569;margin-top:2px;">Rating: ★ ${escapeHtml(p.rating || 5.0)} · Completed: ${escapeHtml(p.jobsCompleted || 0)} · Completeness: ${completeness}%</div>
            </div>
          </div>

          <div class="grid">
            <div class="field"><label>Phone / যোগাযোগ নম্বর</label><div>${escapeHtml(p.phone || 'N/A')}</div></div>
            <div class="field"><label>Email / ইমেইল</label><div>${escapeHtml(p.email || 'N/A')}</div></div>
            <div class="field"><label>Location / জেলা ও এলাকা</label><div>${escapeHtml(p.serviceArea || 'Local')}, ${escapeHtml(p.district || '')}, ${escapeHtml(p.division || '')}</div></div>
            <div class="field"><label>Full Address / পূর্ণ ঠিকানা</label><div>${escapeHtml(p.fullAddress || 'N/A')}</div></div>
            <div class="field"><label>Experience / অভিজ্ঞতা</label><div>${escapeHtml(p.experienceYears || 0)} Years</div></div>
            <div class="field"><label>NID Number / এনআইডি নম্বর</label><div>${escapeHtml(p.nidNumber || 'Not Uploaded')}</div></div>
            <div class="field"><label>Verification Badges</label><div>NID: ${p.verification?.nidVerified ? 'Verified' : 'No'} · Skill: ${p.verification?.skillVerified ? 'Verified' : 'No'}</div></div>
            <div class="field"><label>Registered At / নিবন্ধন</label><div>${escapeHtml(regDate)}</div></div>
          </div>

          <div class="bio">
            <strong style="display:block;font-size:11px;text-transform:uppercase;color:#0f766e;margin-bottom:4px;">Professional Bio / কর্মী পরিচিতি:</strong>
            ${escapeHtml(p.bio || 'প্রোফাইল বিবরণী এখনো যুক্ত করা হয়নি।')}
          </div>

          ${
            priceRows
              ? `<div><strong style="font-size:12px;">Service Rate Card / কাজের তালিকা ও দর:</strong><table>${priceRows}</table></div>`
              : ''
          }

          <div class="footer">
            <span>Generated by Manpower Hub Admin Panel</span>
            <span>Printed on ${new Date().toLocaleDateString('en-GB')}</span>
          </div>
        </div>
      </body>
    </html>
  `;

  printHtmlViaIframe(htmlContent);
  if (onSuccess) {
    onSuccess(`${p.fullName} এর PDF বায়ো-ডাটা প্রিন্ট প্রিভিউ চালু হয়েছে।`);
  }
};

export const downloadMasterJsonBackup = async (
  token: string | null,
  onSuccess?: (msg: string) => void,
  onError?: (msg: string) => void
) => {
  try {
    const res = await fetch('/api/admin/backup/export', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!data.success) {
      onError?.(data.message || 'ব্যাকআপ JSON ডাউনলোড ব্যর্থ হয়েছে।');
      return;
    }
    const blob = new Blob([JSON.stringify(data.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `manpower-hub-master-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onSuccess?.('সিস্টেম মাস্টার ব্যাকআপ JSON সফলভাবে ডাউনলোড হয়েছে!');
  } catch {
    onError?.('ব্যাকআপ JSON ডাউনলোড করতে সমস্যা হয়েছে।');
  }
};

export const downloadMasterTextDatasheet = (
  profiles: any[],
  onSuccess?: (msg: string) => void,
  onError?: (msg: string) => void
) => {
  if (!profiles || profiles.length === 0) {
    onError?.('প্রোফাইল তালিকা খালি।');
    return;
  }
  try {
    let text = '========================================================================\n';
    text += '               MANPOWER HUB DIRECTORY COMPLETE DATASHEET\n';
    text += '========================================================================\n';
    text += `Generated on: ${new Date().toISOString().replace('T', ' ').substring(0, 16)} UTC\n`;
    text += `Total Talents Registered: ${profiles.length}\n`;
    text += '------------------------------------------------------------------------\n\n';

    profiles.forEach((p, idx) => {
      text += `[${idx + 1}] ${p.fullName} (Slug: /${p.slug})\n`;
      text += `    - User ID: ${p.user}\n`;
      text += `    - Account Email: ${p.email || 'N/A'}\n`;
      text += `    - Contact Phone: ${p.phone || 'N/A'}\n`;
      text += `    - Registration Date: ${p.registrationDate ? String(p.registrationDate).split('T')[0] : 'N/A'}\n`;
      text += `    - Occupation/Role: ${p.role}\n`;
      text += `    - Category: ${p.primaryCategory || 'N/A'}\n`;
      text += `    - Address: ${p.serviceArea || 'N/A'}, ${p.district || 'Kushtia'}, ${p.division || 'Khulna'}\n`;
      text += `    - Completion Percent: ${calculateProfileCompletenessPct(p)}%\n`;
      text += `    - Review Rating: ★ ${p.rating || 5.0} (${p.jobsCompleted || 0} completed)\n`;
      text += `    - National ID Number: ${p.nidNumber || 'Not Uploaded'}\n`;
      text += `    - Status: ${p.verification?.approved !== false ? 'Approved' : 'Pending'}\n`;
      text += '------------------------------------------------------------------------\n';
    });

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `manpower-hub-datasheet-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onSuccess?.('সব মেম্বারের টেক্সট ডাটাশীট (.txt) ডাউনলোড হয়েছে!');
  } catch {
    onError?.('টেক্সট ডাটাশীট তৈরি করতে সমস্যা হয়েছে।');
  }
};

export const printMasterPdfDatasheet = (
  profiles: any[],
  onSuccess?: (msg: string) => void,
  onError?: (msg: string) => void
) => {
  if (!profiles || profiles.length === 0) {
    onError?.('প্রিন্ট করার জন্য কোনো প্রোফাইল পাওয়া যায়নি।');
    return;
  }

  let htmlContent = `
    <!DOCTYPE html>
    <html lang="bn">
      <head>
        <meta charset="utf-8" />
        <title>Manpower Hub All Profiles - Master Datasheet</title>
        <style>
          body { font-family: 'Segoe UI', 'Noto Sans Bengali', Arial, sans-serif; color: #1e293b; padding: 32px; margin: 0; background: #fff; }
          .header { text-align: center; margin-bottom: 28px; border-bottom: 3px solid #0f766e; padding-bottom: 16px; }
          .header h1 { margin: 0; font-size: 24px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
          .header p { margin: 6px 0 0 0; font-size: 13px; color: #64748b; font-weight: 600; }
          .profile-grid { display: grid; grid-template-columns: 1fr; gap: 20px; }
          .profile-card { border: 1.5px solid #cbd5e1; border-radius: 12px; padding: 18px; page-break-inside: avoid; background-color: #f8fafc; }
          .profile-title { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #cbd5e1; padding-bottom: 10px; margin-bottom: 12px; }
          .profile-title h2 { margin: 0; font-size: 16px; font-weight: 900; color: #0f172a; }
          .badge { font-size: 10px; font-weight: 800; background: #0f766e; color: #fff; padding: 4px 8px; border-radius: 6px; text-transform: uppercase; }
          .profile-details { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 12px; }
          .detail-item { font-weight: 700; color: #334155; }
          .detail-item span { color: #64748b; font-weight: 600; display: block; font-size: 10px; text-transform: uppercase; margin-bottom: 2px; }
          .bio { grid-column: span 2; background: #f1f5f9; padding: 10px; border-radius: 8px; border-left: 4px solid #0f766e; font-size: 11px; margin-top: 6px; color: #475569; }
          @media print { body { padding: 0; } .profile-card { background-color: #fff; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Manpower Hub Directory Talents</h1>
          <p>Verified Database Registrations &middot; Total: ${profiles.length} Members</p>
        </div>
        <div class="profile-grid">
  `;

  profiles.forEach((p) => {
    htmlContent += `
      <div class="profile-card">
        <div class="profile-title">
          <h2>${escapeHtml(p.fullName)}</h2>
          <div class="badge">${escapeHtml(p.role)} · ${p.verification?.approved !== false ? 'Approved' : 'Pending'}</div>
        </div>
        <div class="profile-details">
          <div class="detail-item"><span>Profile Slug</span>/workers/${escapeHtml(p.slug)}</div>
          <div class="detail-item"><span>Contact Phone</span>${escapeHtml(p.phone || 'N/A')}</div>
          <div class="detail-item"><span>Account Email</span>${escapeHtml(p.email || 'N/A')}</div>
          <div class="detail-item"><span>Location</span>${escapeHtml(p.serviceArea || 'Local')}, ${escapeHtml(p.district || '')}, ${escapeHtml(p.division || '')}</div>
          <div class="detail-item"><span>Rating & Jobs</span>★ ${escapeHtml(p.rating || 5.0)} (${escapeHtml(p.jobsCompleted || 0)} completed)</div>
          <div class="detail-item"><span>Completeness</span>${calculateProfileCompletenessPct(p)}% Filled</div>
          <div class="detail-item"><span>National ID</span>${escapeHtml(p.nidNumber || 'N/A')}</div>
          <div class="detail-item"><span>Registered At</span>${p.registrationDate ? escapeHtml(String(p.registrationDate).substring(0, 16).replace('T', ' ')) : 'N/A'}</div>
          <div class="bio"><span>Profile Biography:</span>${escapeHtml(p.bio || 'প্রোফাইল বিবরণী এখনো যুক্ত করা হয়নি।')}</div>
        </div>
      </div>
    `;
  });

  htmlContent += `
        </div>
      </body>
    </html>
  `;

  printHtmlViaIframe(htmlContent);
  onSuccess?.('সকল প্রোফাইলের প্রিন্ট/PDF ডকুমেন্ট প্রস্তুত হয়েছে!');
};

const csvEscape = (value: unknown): string => {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const downloadMembersCsv = (
  profiles: any[],
  onSuccess?: (msg: string) => void,
  onError?: (msg: string) => void
) => {
  if (!profiles || profiles.length === 0) {
    onError?.('এক্সপোর্ট করার মতো কোনো মেম্বার প্রোফাইল পাওয়া যায়নি।');
    return;
  }

  try {
    const headers = [
      'ID',
      'Slug',
      'FullName',
      'Phone',
      'Email',
      'Role',
      'Category',
      'Division',
      'District',
      'ServiceArea',
      'Approved',
      'NIDVerified',
      'SkillVerified',
      'NIDNumber',
      'Rating',
      'JobsCompleted',
      'ProfileViews',
      'CompletenessPct',
      'RegisteredAt',
    ];

    const rows = profiles.map((p) => {
      const regAt = p.registrationDate || p.createdAt || '';
      return [
        csvEscape(p.id),
        csvEscape(p.slug),
        csvEscape(p.fullName),
        csvEscape(p.phone || ''),
        csvEscape(p.email || ''),
        csvEscape(p.role || 'worker'),
        csvEscape(p.primaryCategory || ''),
        csvEscape(p.division || ''),
        csvEscape(p.district || ''),
        csvEscape(p.serviceArea || ''),
        csvEscape(p.verification?.approved !== false ? 'Yes' : 'No'),
        csvEscape(p.verification?.nidVerified ? 'Yes' : 'No'),
        csvEscape(p.verification?.skillVerified ? 'Yes' : 'No'),
        csvEscape(p.nidNumber || ''),
        csvEscape(p.rating ?? 5.0),
        csvEscape(p.jobsCompleted ?? 0),
        csvEscape(p.profileViews ?? 0),
        csvEscape(calculateProfileCompletenessPct(p)),
        csvEscape(regAt ? String(regAt).substring(0, 16).replace('T', ' ') : ''),
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `manpower-hub-members-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    onSuccess?.(`${profiles.length} জন মেম্বারের CSV ফাইল ডাউনলোড হয়েছে!`);
  } catch {
    onError?.('CSV এক্সপোর্ট তৈরি করতে সমস্যা হয়েছে।');
  }
};


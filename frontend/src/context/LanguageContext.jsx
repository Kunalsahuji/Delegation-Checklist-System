import { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext();

export const translations = {
  en: {
    // Navigation & Layout
    unifiedDashboard: 'Unified Dashboard',
    checklists: 'Checklists',
    delegations: 'Delegations',
    crmPipeline: 'CRM Pipeline',
    pmsProjects: 'PMS Projects',
    administration: 'Administration',
    departments: 'Departments',
    employees: 'Employees & Roles',
    searchPlaceholder: 'Search task, code, leads, projects...',
    notifications: 'Notifications',
    signOut: 'Sign out',
    markAllRead: 'Mark all as read',
    noNotifications: 'No unread notifications',
    // Dashboard & Metrics
    welcomeBack: 'Welcome back',
    overviewDesc: 'Real-time executive oversight across operational checklists, delegation assignments, CRM property sales, and PMS 13-stage construction lifecycle.',
    unifiedCommand: 'Unified Command (All 4 Modules)',
    checklistItems: 'Checklist Items',
    checklistOverdue: 'Checklist Overdue',
    delegationTasks: 'Delegation Tasks',
    delegationOverdue: 'Delegation Overdue',
    crmActiveLeads: 'CRM Active Leads',
    fieldSiteVisits: 'Field Site Visits',
    pmsCatalog: 'PMS Projects',
    pmsCapital: 'PMS Capital Outlay',
    dueToday: 'due today',
    completed: 'completed',
    resolved: 'resolved',
    followupsDue: 'follow-ups due',
    gpsVerified: 'GPS verified',
    activeSites: 'active civil sites',
    lifecycleDone: 'lifecycle done',
  },
  hi: {
    // Navigation & Layout
    unifiedDashboard: 'एकीकृत डैशबोर्ड (Unified Dashboard)',
    checklists: 'चेकलिस्ट (Checklists)',
    delegations: 'डेलीगेशन कार्य (Delegations)',
    crmPipeline: 'सीआरएम पाइपलाइन (CRM Pipeline)',
    pmsProjects: 'पीएमएस प्रोजेक्ट्स (PMS Projects)',
    administration: 'प्रशासन (Administration)',
    departments: 'विभाग (Departments)',
    employees: 'कर्मचारी एवं भूमिकाएं (Employees & Roles)',
    searchPlaceholder: 'कार्य, कोड, लीड्स, प्रोजेक्ट्स खोजें...',
    notifications: 'सूचनाएं (Notifications)',
    signOut: 'लॉग आउट (Sign out)',
    markAllRead: 'सभी पढ़े गए चिह्नित करें',
    noNotifications: 'कोई नई सूचना नहीं है',
    // Dashboard & Metrics
    welcomeBack: 'स्वागत है',
    overviewDesc: 'चेकलिस्ट संचालन, डेलीगेशन असाइनमेंट, रियल एस्टेट बिक्री एवं 13-चरणीय निर्माण चक्र का वास्तविक समय निरीक्षण।',
    unifiedCommand: 'एकीकृत कमांड (सभी 4 मॉड्यूल)',
    checklistItems: 'कुल चेकलिस्ट कार्य',
    checklistOverdue: 'विलंबित चेकलिस्ट',
    delegationTasks: 'डेलीगेटेड कार्य',
    delegationOverdue: 'विलंबित डेलीगेशन',
    crmActiveLeads: 'सक्रिय सीआरएम लीड्स',
    fieldSiteVisits: 'साइट विजिट्स',
    pmsCatalog: 'पीएमएस प्रोजेक्ट्स',
    pmsCapital: 'पूंजी निवेश',
    dueToday: 'आज देय',
    completed: 'पूर्ण',
    resolved: 'हल किया गया',
    followupsDue: 'फॉलो-अप शेष',
    gpsVerified: 'जीपीएस सत्यापित',
    activeSites: 'सक्रिय निर्माण स्थल',
    lifecycleDone: 'चक्र पूर्ण',
  },
};

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('taskflow_language') || 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('taskflow_language', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const t = (key, fallback = '') => {
    return translations[lang]?.[key] || fallback || key;
  };

  const toggleLanguage = (newLang) => {
    if (newLang) setLang(newLang);
    else setLang((prev) => (prev === 'en' ? 'hi' : 'en'));
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang: toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'en',
      setLang: () => {},
      t: (key, fallback) => fallback || key,
    };
  }
  return ctx;
};

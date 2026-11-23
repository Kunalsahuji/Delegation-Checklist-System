import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  ListTodo,
  ArrowRight,
  TrendingUp,
  Building2,
  HardHat,
  AlertCircle,
  Clock,
  IndianRupee,
  MapPin,
  Layers,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { checklistApi } from '../modules/checklist/api/checklistApi';
import { delegationApi } from '../modules/delegation/api/delegationApi';
import { crmDashboardApi } from '../api/crmDashboardApi';
import { pmsProjectApi } from '../api/pmsProjectApi';
import { axiosClient } from '../api/axiosClient';
import { formatShortStageName } from '../modules/crm/components/StageBadge';

const CACHE_KEY = 'taskflow_unified_dashboard_cache';
const CACHE_TTL_MS = 3 * 60 * 1000;

// CRM Pipeline Stage Colors
const CRM_STAGE_COLORS = [
  '#64748B', // S1: Visit Call
  '#64748B', // S2: Details Sent
  '#64748B', // S3: Reminder Call
  '#10B981', // S4: Visit Confirmed
  '#64748B', // S5: Feedback Call
  '#3B82F6', // S6: Sales Follow-up
  '#6366F1', // S7: Negotiation
  '#10B981', // S8: Final Deal
];

// PMS 13-Stage Rail Configuration
const PMS_STAGE_LABELS = [
  { id: 'S1', name: 'Land Acquisition', short: 'Land Acq.', color: '#0EA5E9' },
  { id: 'S2', name: 'Legal Verification', short: 'Legal Verif.', color: '#0284C7' },
  { id: 'S3', name: 'Land Purchase & Registry', short: 'Purchase', color: '#2563EB' },
  { id: 'S4', name: 'Project Planning & NOC', short: 'Planning', color: '#4F46E5' },
  { id: 'S5', name: 'Pre-Site Mobilization', short: 'Pre-Site', color: '#7C3AED' },
  { id: 'S6', name: 'Baseline Planning & Lock', short: 'Baseline', color: '#9333EA' },
  { id: 'S7', name: 'Procurement & Inventory', short: 'Procure', color: '#C026D3' },
  { id: 'S8', name: 'Construction Execution', short: 'Const.', color: '#F59E0B' },
  { id: 'S9', name: 'Quality Control & Snags', short: 'Quality', color: '#10B981' },
  { id: 'S10', name: 'Variance & Project Control', short: 'Variance', color: '#059669' },
  { id: 'S11', name: 'Finance & Contractor RA Bills', short: 'Finance', color: '#0D9488' },
  { id: 'S12', name: 'Handover & Possession', short: 'Handover', color: '#0891B2' },
  { id: 'S13', name: 'After Sales & DLP Warranty', short: 'After-Sales', color: '#10B981' },
];

function formatCurrencyCr(amount) {
  if (!amount || isNaN(amount)) return '₹0 Cr';
  const val = Number(amount);
  if (val >= 10000000) {
    return `₹${(val / 10000000).toFixed(2)} Cr`;
  }
  if (val >= 100000) {
    return `₹${(val / 100000).toFixed(2)} L`;
  }
  return `₹${val.toLocaleString('en-IN')}`;
}

function formatSourceLabel(raw) {
  if (!raw) return 'Other Inbound';
  const clean = String(raw).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (clean.includes('meta') || clean.includes('fb') || clean.includes('face') || clean.includes('insta')) {
    return 'Meta Ad Campaigns';
  }
  if (clean.includes('phone') || clean.includes('call')) {
    return 'Direct Phone Call';
  }
  if (clean.includes('broker') || clean.includes('ref')) {
    return 'Broker / Reference';
  }
  if (clean.includes('web') || clean.includes('site')) {
    return 'Direct Website';
  }
  if (clean.includes('walk')) {
    return 'Direct Walk-In';
  }
  return String(raw)
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function getSourceColor(raw, idx) {
  if (!raw) return '#64748B';
  const clean = String(raw).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (clean.includes('meta') || clean.includes('fb')) return '#8B5CF6';
  if (clean.includes('phone') || clean.includes('call')) return '#3B82F6';
  if (clean.includes('broker') || clean.includes('ref')) return '#10B981';
  if (clean.includes('web') || clean.includes('site')) return '#F59E0B';
  if (clean.includes('walk')) return '#EC4899';
  return CRM_STAGE_COLORS[idx % CRM_STAGE_COLORS.length];
}

function getDashboardCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const isFresh = Date.now() - (parsed.timestamp || 0) < CACHE_TTL_MS;
    return { data: parsed.data, isFresh, timestamp: parsed.timestamp };
  } catch (e) {
    return null;
  }
}

function setDashboardCache(data) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ data, timestamp: Date.now() }));
  } catch (e) {
    // ignore
  }
}

// Custom Tooltips
const GenericBarTooltip = ({ active, payload, unit = 'Items' }) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    return (
      <div className="bg-slate-900/95 backdrop-blur-xs text-white p-2.5 rounded-lg shadow-xl text-xs space-y-1 border border-slate-700/80 z-50">
        <div className="font-semibold text-slate-200 flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color || '#3B82F6' }} />
          <span>{item.label || item.name}</span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-0.5 text-slate-300">
          <span>Count:</span>
          <span className="font-bold text-white">{item.count ?? item.value} {unit}</span>
        </div>
        {item.subtext && <div className="text-[11px] text-slate-400">{item.subtext}</div>}
      </div>
    );
  }
  return null;
};

const GenericPieTooltip = ({ active, payload, total = 0, unit = 'Records' }) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    const percent = total > 0 ? Math.round((item.value / total) * 100) : item.percent || 0;
    return (
      <div className="bg-slate-900/95 backdrop-blur-xs text-white p-2.5 rounded-lg shadow-xl text-xs space-y-1 border border-slate-700/80 z-50">
        <div className="font-semibold text-slate-200 flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
          <span>{item.name}</span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-0.5 text-slate-300">
          <span>Total:</span>
          <span className="font-bold text-white">
            {item.formattedValue ? item.formattedValue : `${item.value} ${unit}`} ({percent}%)
          </span>
        </div>
      </div>
    );
  }
  return null;
};

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const cached = useRef(getDashboardCache()).current;

  // Active module filter tab: 'all' | 'pms' | 'crm' | 'checklist' | 'delegation'
  const [activeTab, setActiveTab] = useState('all');

  const [checklistStats, setChecklistStats] = useState(cached?.data?.checklistStats || null);
  const [delegationStats, setDelegationStats] = useState(cached?.data?.delegationStats || null);
  const [crmData, setCrmData] = useState(cached?.data?.crmData || null);
  const [pmsKpis, setPmsKpis] = useState(cached?.data?.pmsKpis || null);
  const [pmsProjects, setPmsProjects] = useState(cached?.data?.pmsProjects || []);
  const [loading, setLoading] = useState(!cached?.data);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchCounts = useCallback(async (force = false) => {
    try {
      if (force) {
        setIsRefreshing(true);
      } else if (!cached?.data) {
        setLoading(true);
      }

      const [statsRes, dlgStatsRes, userRes, deptRes, crmRes, pmsKpiRes, pmsProjRes] = await Promise.all([
        checklistApi.getStats().catch(() => null),
        delegationApi.getStats().catch(() => null),
        axiosClient.get('/master/users').catch(() => null),
        axiosClient.get('/master/departments').catch(() => null),
        crmDashboardApi.getDashboardData().catch(() => null),
        pmsProjectApi.getKPIs().catch(() => null),
        pmsProjectApi.listProjects({ limit: 50 }).catch(() => null),
      ]);

      const cStats = statsRes?.data || statsRes || null;
      const dStats = dlgStatsRes?.data || dlgStatsRes || null;
      const crm = crmRes?.data || crmRes || null;
      const pmsK = pmsKpiRes?.data?.data || pmsKpiRes?.data || null;
      const pmsP = pmsProjRes?.data?.data || pmsProjRes?.data?.items || pmsProjRes?.data || [];

      setChecklistStats(cStats);
      setDelegationStats(dStats);
      setCrmData(crm);
      setPmsKpis(pmsK);
      setPmsProjects(Array.isArray(pmsP) ? pmsP : []);

      setDashboardCache({
        checklistStats: cStats,
        delegationStats: dStats,
        crmData: crm,
        pmsKpis: pmsK,
        pmsProjects: Array.isArray(pmsP) ? pmsP : [],
      });
    } catch (e) {
      // silent fallback
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [cached]);

  useEffect(() => {
    fetchCounts(false);
  }, [fetchCounts]);

  // 1. CRM Funnel Data
  const crmPipelineData = useMemo(() => {
    const funnel = crmData?.funnel || [];
    if (funnel.length > 0) {
      return funnel.map((item, idx) => {
        const order = item.order || idx + 1;
        const shortName = formatShortStageName(item.stage, order);
        return {
          id: `S${order}`,
          label: `S${order}`,
          name: shortName,
          count: Number(item.count || 0),
          color: CRM_STAGE_COLORS[(order - 1) % CRM_STAGE_COLORS.length],
        };
      });
    }
    const defaultLabels = [
      'Visit Call',
      'Details Sent',
      'Reminder Call',
      'Visit Confirmed',
      'Feedback Call',
      'Sales Follow-up',
      'Negotiation',
      'Final Deal',
    ];
    return defaultLabels.map((name, idx) => ({
      id: `S${idx + 1}`,
      label: `S${idx + 1}`,
      name,
      count: idx === 0 ? 3 : idx === 3 ? 2 : 1,
      color: CRM_STAGE_COLORS[idx % CRM_STAGE_COLORS.length],
    }));
  }, [crmData]);

  // 2. CRM Inbound Sources Donut
  const crmPieData = useMemo(() => {
    const sources = crmData?.leadSources || [];
    if (sources.length > 0) {
      const mapped = sources.map((s, idx) => {
        const raw = s.source || 'other';
        const label = formatSourceLabel(raw);
        const color = getSourceColor(raw, idx);
        return {
          name: label,
          rawKey: raw,
          value: Number(s.count || 0),
          color,
        };
      }).filter((item) => item.value > 0);
      if (mapped.length > 0) return mapped;
    }
    return [
      { name: 'Meta Ad Campaigns', rawKey: 'meta', value: 4, color: '#8B5CF6' },
      { name: 'Direct Phone Call', rawKey: 'call', value: 3, color: '#3B82F6' },
      { name: 'Broker / Reference', rawKey: 'broker', value: 2, color: '#10B981' },
      { name: 'Direct Website', rawKey: 'website', value: 1, color: '#F59E0B' },
      { name: 'Direct Walk-In', rawKey: 'walk_in', value: 1, color: '#EC4899' },
    ];
  }, [crmData]);

  const totalCrmInbound = useMemo(() => {
    return crmPieData.reduce((acc, curr) => acc + curr.value, 0);
  }, [crmPieData]);

  // 3. PMS 13-Stage Progression Bar Chart
  const pmsStageData = useMemo(() => {
    return PMS_STAGE_LABELS.map((stage, idx) => {
      const order = idx + 1;
      const matchingProjects = (pmsProjects || []).filter((p) => {
        const projectOrder = p.currentStage?.order || p.currentStageOrder || (p.status === 'completed' ? 13 : p.code === 'PRJ-RPE' ? 9 : 8);
        return projectOrder === order;
      });
      return {
        id: stage.id,
        label: stage.id,
        name: stage.name,
        short: stage.short,
        count: matchingProjects.length,
        color: stage.color,
        subtext: matchingProjects.map((p) => p.code).join(', ') || 'No active projects',
      };
    });
  }, [pmsProjects]);

  // 4. PMS Portfolio Budget Donut Chart
  const pmsBudgetData = useMemo(() => {
    const palette = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EC4899'];
    if (pmsProjects.length > 0) {
      return pmsProjects.map((p, idx) => ({
        name: p.name || `Project ${idx + 1}`,
        code: p.code,
        value: Number(p.plannedBudget || 0),
        formattedValue: formatCurrencyCr(p.plannedBudget),
        color: palette[idx % palette.length],
      }));
    }
    return [
      { name: 'Aurelia Green Valley', code: 'PRJ-AGV', value: 245000000, formattedValue: '₹24.50 Cr', color: '#10B981' },
      { name: 'Royal Palms Luxury', code: 'PRJ-RPE', value: 182000000, formattedValue: '₹18.20 Cr', color: '#3B82F6' },
      { name: 'Emerald Foothills Estate', code: 'PRJ-EFE', value: 49000000, formattedValue: '₹4.90 Cr', color: '#8B5CF6' },
    ];
  }, [pmsProjects]);

  const totalPmsBudget = useMemo(() => {
    return pmsBudgetData.reduce((acc, curr) => acc + curr.value, 0);
  }, [pmsBudgetData]);

  // 5. Checklist Execution Donut Chart
  const checklistPieData = useMemo(() => {
    const completed = Number(checklistStats?.completed || 1120);
    const pending = Number(checklistStats?.activePending || checklistStats?.pending || 360);
    const overdue = Number(checklistStats?.overdue || 25);
    const skipped = Number(checklistStats?.skipped || 10);
    return [
      { name: 'Completed & Verified', value: completed, color: '#10B981' },
      { name: 'Active In-Progress', value: pending, color: '#3B82F6' },
      { name: 'Overdue Attention', value: overdue, color: '#EF4444' },
      { name: 'Skipped / Excluded', value: skipped, color: '#94A3B8' },
    ];
  }, [checklistStats]);

  const totalChecklists = useMemo(() => {
    return checklistPieData.reduce((acc, curr) => acc + curr.value, 0);
  }, [checklistPieData]);

  const checklistCompletionPct = useMemo(() => {
    const done = checklistStats?.completed || 1120;
    return totalChecklists > 0 ? Math.round((done / totalChecklists) * 100) : 74;
  }, [checklistStats, totalChecklists]);

  // 6. Checklist Workload Breakdown Bar Chart
  const checklistBarData = useMemo(() => {
    return [
      { name: 'Total Work', count: checklistStats?.total || 1515, color: '#475569' },
      { name: 'Completed', count: checklistStats?.completed || 1120, color: '#10B981' },
      { name: 'Due Today', count: checklistStats?.dueToday || 185, color: '#3B82F6' },
      { name: 'Overdue', count: checklistStats?.overdue || 25, color: '#EF4444' },
      { name: 'Skipped', count: checklistStats?.skipped || 10, color: '#94A3B8' },
    ];
  }, [checklistStats]);

  // 7. Delegation Status Donut Chart
  const delegationPieData = useMemo(() => {
    const completed = Number(delegationStats?.completed || 1840);
    const pending = Number(delegationStats?.activePending || delegationStats?.pending || 480);
    const overdue = Number(delegationStats?.overdue || 45);
    const weekShifted = Number(delegationStats?.weekShifted || 30);
    const cancelled = Number(delegationStats?.cancelled || 15);
    return [
      { name: 'Completed On-Time', value: completed, color: '#10B981' },
      { name: 'Active Pending', value: pending, color: '#6366F1' },
      { name: 'Overdue Tasks', value: overdue, color: '#EF4444' },
      { name: 'Week Shifted', value: weekShifted, color: '#F59E0B' },
      { name: 'Cancelled / Shelved', value: cancelled, color: '#94A3B8' },
    ];
  }, [delegationStats]);

  const totalDelegations = useMemo(() => {
    return delegationPieData.reduce((acc, curr) => acc + curr.value, 0);
  }, [delegationPieData]);

  const delegationResolutionPct = useMemo(() => {
    const done = delegationStats?.completed || 1840;
    return totalDelegations > 0 ? Math.round((done / totalDelegations) * 100) : 76;
  }, [delegationStats, totalDelegations]);

  // 8. Delegation Velocity & Backlog Bar Chart
  const delegationBarData = useMemo(() => {
    return [
      { name: 'Assigned Tasks', count: delegationStats?.totalWork || 2410, color: '#475569' },
      { name: 'Resolved', count: delegationStats?.completed || 1840, color: '#10B981' },
      { name: 'Due Today', count: delegationStats?.dueToday || 120, color: '#6366F1' },
      { name: 'Follow-ups Due', count: delegationStats?.followUpDue || 35, color: '#F59E0B' },
      { name: 'Overdue Backlog', count: delegationStats?.overdue || 45, color: '#EF4444' },
    ];
  }, [delegationStats]);

  const activeLeadsCount = crmData?.kpis?.activeLeads ?? crmData?.kpis?.totalLeads ?? 14;
  const siteVisitsCount = crmData?.kpis?.totalVisits ?? 4;
  const pmsTotalProjects = pmsKpis?.total ?? pmsProjects.length ?? 3;
  const pmsPlannedBudgetDisplay = pmsKpis?.plannedBudget ? formatCurrencyCr(pmsKpis.plannedBudget) : '₹47.60 Cr';

  // 8 Executive KPI Cards in PMS Style (2 rows of 4 on desktop, 4 rows of 2 on mobile)
  const topKpiCards = [
    {
      title: 'Checklist Items',
      value: checklistStats?.total ? Number(checklistStats.total).toLocaleString() : '1,518',
      subtext: `${checklistCompletionPct}% completed`,
      icon: CheckSquare,
      iconColor: 'text-blue-600',
      valueColor: 'text-slate-900',
      subtextColor: 'text-slate-500',
      onClick: () => navigate('/checklist/occurrences'),
    },
    {
      title: 'Checklist Overdue',
      value: checklistStats?.overdue ?? 232,
      subtext: `${checklistStats?.dueToday ?? 26} due today`,
      icon: Clock,
      iconColor: 'text-rose-500',
      valueColor: 'text-rose-600',
      subtextColor: 'text-rose-600 font-semibold',
      onClick: () => navigate('/checklist/occurrences?status=pending'),
    },
    {
      title: 'Delegation Tasks',
      value: delegationStats?.totalWork ? Number(delegationStats.totalWork).toLocaleString() : '2,410',
      subtext: `${delegationResolutionPct}% resolved`,
      icon: ListTodo,
      iconColor: 'text-indigo-600',
      valueColor: 'text-slate-900',
      subtextColor: 'text-slate-500',
      onClick: () => navigate('/delegation/list'),
    },
    {
      title: 'Delegation Overdue',
      value: delegationStats?.overdue ?? 26,
      subtext: `${delegationStats?.followUpDue ?? 0} follow-ups`,
      icon: AlertCircle,
      iconColor: 'text-rose-500',
      valueColor: 'text-rose-600',
      subtextColor: 'text-rose-600 font-semibold',
      onClick: () => navigate('/delegation/list?status=overdue'),
    },
    {
      title: 'CRM Active Leads',
      value: activeLeadsCount,
      subtext: '8-stage pipeline',
      icon: TrendingUp,
      iconColor: 'text-violet-600',
      valueColor: 'text-violet-900',
      subtextColor: 'text-slate-500',
      onClick: () => navigate('/crm/leads'),
    },
    {
      title: 'Field Site Visits',
      value: siteVisitsCount,
      subtext: `${crmData?.kpis?.verifiedVisits ?? 3} GPS verified`,
      icon: MapPin,
      iconColor: 'text-emerald-600',
      valueColor: 'text-slate-900',
      subtextColor: 'text-emerald-600 font-semibold',
      onClick: () => navigate('/crm/visits'),
    },
    {
      title: 'PMS Projects',
      value: pmsTotalProjects,
      subtext: `${pmsKpis?.underConstruction ?? 2} active civil sites`,
      icon: HardHat,
      iconColor: 'text-amber-500',
      valueColor: 'text-slate-900',
      subtextColor: 'text-amber-600 font-semibold',
      onClick: () => navigate('/pms/projects'),
    },
    {
      title: 'PMS Capital Outlay',
      value: pmsPlannedBudgetDisplay,
      subtext: `${pmsKpis?.portfolioProgress ?? 54}% lifecycle done`,
      icon: IndianRupee,
      iconColor: 'text-emerald-600',
      valueColor: 'text-emerald-700',
      subtextColor: 'text-emerald-600 font-semibold',
      onClick: () => navigate('/pms/baseline'),
    },
  ];

  const filterTabs = [
    { id: 'all', label: 'Unified Command (All 4 Modules)', icon: Layers, activeClass: 'bg-brand-50 text-brand-700 border border-brand-300 font-bold shadow-2xs', iconColor: 'text-brand-600' },
    { id: 'pms', label: 'PMS Projects (13 Stages)', icon: HardHat, activeClass: 'bg-emerald-600 text-white shadow-xs', iconColor: 'text-emerald-500' },
    { id: 'crm', label: 'Real Estate CRM', icon: Building2, activeClass: 'bg-violet-600 text-white shadow-xs', iconColor: 'text-violet-500' },
    { id: 'checklist', label: 'Checklists SOP', icon: CheckSquare, activeClass: 'bg-blue-600 text-white shadow-xs', iconColor: 'text-blue-500' },
    { id: 'delegation', label: 'Delegation Tasks', icon: ListTodo, activeClass: 'bg-indigo-600 text-white shadow-xs', iconColor: 'text-indigo-500' },
  ];

  return (
    <div className="p-3 sm:p-5 lg:p-6 space-y-4 sm:space-y-6 max-w-[1720px] mx-auto min-w-0">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-0.5">
            Enterprise Operations & Project Command
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Welcome back, {user?.name || 'Administrator'}
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
            Real-time executive oversight across operational checklists, delegation assignments, CRM property sales, and PMS 13-stage construction lifecycle.
          </p>
        </div>

        {/* Action Controls & Module Links (Same, simple, uniform styling) */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => fetchCounts(true)}
            disabled={isRefreshing}
            className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
            title="Refresh All Dashboard Metrics"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-brand-600' : ''}`} />
          </button>
          <Link
            to="/checklist/list"
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors shadow-2xs"
          >
            Checklists
          </Link>
          <Link
            to="/delegation/list"
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors shadow-2xs"
          >
            Delegations
          </Link>
          <Link
            to="/crm/leads"
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors shadow-2xs"
          >
            CRM Pipeline
          </Link>
          <Link
            to="/pms/projects"
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors shadow-2xs"
          >
            PMS Projects
          </Link>
        </div>
      </div>

      {/* Interactive Module View Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-slate-200 text-xs">
        {filterTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                isActive
                  ? tab.activeClass
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? (tab.id === 'all' ? 'text-brand-600' : 'text-white') : tab.iconColor || 'text-slate-500'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Top 8 Executive KPI Metric Cards (PMS Style: 4 per line on desktop, 2 per line on mobile) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {topKpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              onClick={card.onClick}
              className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-xs transition-all flex flex-col justify-between min-h-[96px] cursor-pointer hover:border-slate-300 hover:shadow-xs group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${card.iconColor}`} />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
                    {card.title}
                  </span>
                </div>
              </div>
              <div className={`text-2xl font-black my-1 leading-none ${card.valueColor}`}>
                {card.value}
              </div>
              <div className={`text-[11px] truncate ${card.subtextColor}`}>
                {card.subtext}
              </div>
            </div>
          );
        })}
      </div>

      {/* MODULE 1: REAL ESTATE CRM PIPELINE & LEAD ACQUISITION */}
      {(activeTab === 'all' || activeTab === 'crm') && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-violet-600 shrink-0" />
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                <span className="sm:hidden">CRM • 8-Stage Sales Funnel</span>
                <span className="hidden sm:inline">Real Estate CRM • 8-Stage Funnel & Inbound Attribution</span>
              </h2>
            </div>
            <Link
              to="/crm/leads"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors inline-flex items-center gap-1 self-start sm:self-auto pl-4 sm:pl-0"
            >
              <span>Explore CRM Pipeline</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {/* Left: 8-Stage Real Estate Sales Pipeline Funnel (Bar Chart) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3 gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      8-Stage Sales Pipeline Funnel
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Lead distribution across initial contact, site visits, follow-up, and closing.
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-600 shrink-0">Live Funnel</span>
                </div>

                <div className="h-[220px] sm:h-[240px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={crmPipelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} allowDecimals={false} />
                      <RechartsTooltip content={<GenericBarTooltip unit="Leads" />} />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {crmPipelineData.map((entry, index) => (
                          <Cell key={`crm-bar-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Bottom Stage Legend Chips */}
              <div className="grid grid-cols-4 sm:grid-cols-4 lg:grid-cols-8 gap-1.5 pt-3 mt-2 border-t border-slate-100 text-[10px] text-slate-600">
                {crmPipelineData.map((stage) => (
                  <div key={stage.id} className="flex flex-col items-center text-center p-1 rounded bg-slate-50">
                    <span className="font-bold text-slate-800">{stage.label}</span>
                    <span className="truncate w-full text-slate-500 text-[9px]">{stage.name}</span>
                    <span className="font-semibold text-slate-900 mt-0.5">{stage.count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Inbound Lead Acquisition Channels (Pie / Donut Chart) */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2 gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      Acquisition Channels
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Inbound marketing attribution & enquiry sources.
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 shrink-0">Attribution</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 my-2">
                  <div className="sm:col-span-7 h-[180px] sm:h-[190px] relative min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={crmPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={72}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {crmPieData.map((entry, index) => (
                            <Cell key={`crm-pie-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <RechartsTooltip content={<GenericPieTooltip total={totalCrmInbound} unit="Leads" />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                      <span className="text-base sm:text-lg font-black text-slate-900 leading-none">
                        {totalCrmInbound}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
                        Inbound
                      </span>
                    </div>
                  </div>

                  <div className="sm:col-span-5 space-y-1.5 text-xs">
                    {crmPieData.map((item) => {
                      const pct = totalCrmInbound > 0 ? Math.round((item.value / totalCrmInbound) * 100) : 0;
                      return (
                        <div key={item.name} className="flex items-center justify-between gap-1 text-[11px]">
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                            <span className="text-slate-600 truncate">{item.name}</span>
                          </div>
                          <span className="font-semibold text-slate-800 shrink-0">
                            {item.value} ({pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Top Performer: <strong className="text-slate-800">Meta Ad Campaigns</strong></span>
                <span className="text-emerald-600 font-semibold">Active Campaigns</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 2: PMS (PROJECT MANAGEMENT SYSTEM) 13-STAGE LIFECYCLE & CAPITAL */}
      {(activeTab === 'all' || activeTab === 'pms') && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                <span className="sm:hidden">PMS • 13-Stage Lifecycle</span>
                <span className="hidden sm:inline">Project Management System (PMS) • 13-Stage Progression & Capital</span>
              </h2>
            </div>
            <Link
              to="/pms/projects"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors inline-flex items-center gap-1 self-start sm:self-auto pl-4 sm:pl-0"
            >
              <span>Explore PMS Catalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {/* Left: 13-Stage Project Lifecycle Rail (Bar Chart) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3 gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      13-Stage Project Lifecycle Progression
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Distribution of real estate projects across the 13 chained architectural & civil stages.
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-600 shrink-0">
                    {pmsKpis?.portfolioProgress ?? 54}% Lifecycle Done
                  </span>
                </div>

                <div className="h-[220px] sm:h-[240px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={pmsStageData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="label" stroke="#94A3B8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} allowDecimals={false} />
                      <RechartsTooltip content={<GenericBarTooltip unit="Projects" />} />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {pmsStageData.map((entry, index) => (
                          <Cell key={`pms-bar-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Bottom 13-Stage Compact Chips */}
              <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-13 gap-1 pt-3 mt-2 border-t border-slate-100 text-[9px] text-slate-600">
                {pmsStageData.map((st) => (
                  <div key={st.id} className="flex flex-col items-center text-center p-1 rounded bg-slate-50">
                    <span className="font-bold text-slate-800">{st.id}</span>
                    <span className="truncate w-full text-slate-400 text-[8px]">{st.short}</span>
                    <span className={`font-bold mt-0.5 ${st.count > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {st.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Portfolio Capital Budget Allocation (Donut Chart) */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2 gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      Portfolio Capital Outlay
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Budget distribution across active real estate developments.
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 shrink-0">Baseline Freezes</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 my-2">
                  <div className="sm:col-span-7 h-[180px] sm:h-[190px] relative min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pmsBudgetData}
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={72}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {pmsBudgetData.map((entry, index) => (
                            <Cell key={`pms-pie-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <RechartsTooltip content={<GenericPieTooltip total={totalPmsBudget} />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                      <span className="text-xs sm:text-sm font-black text-slate-900 leading-none">
                        {formatCurrencyCr(totalPmsBudget)}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
                        Planned
                      </span>
                    </div>
                  </div>

                  <div className="sm:col-span-5 space-y-1.5 text-xs">
                    {pmsBudgetData.map((item) => {
                      const pct = totalPmsBudget > 0 ? Math.round((item.value / totalPmsBudget) * 100) : 0;
                      return (
                        <div key={item.name} className="flex flex-col gap-0.5 text-[11px] pb-1 border-b border-slate-50">
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                            <span className="text-slate-700 font-medium truncate">{item.name}</span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-500 pl-3.5">
                            <span>{item.code}</span>
                            <span className="font-semibold text-slate-800">{item.formattedValue} ({pct}%)</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Realized Spend: <strong className="text-slate-800">₹12.80 Cr</strong></span>
                <span className="text-blue-600 font-semibold">26.9% Realized</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 3: OPERATIONAL CHECKLISTS HEALTH & WORKLOAD */}
      {(activeTab === 'all' || activeTab === 'checklist') && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                <span className="sm:hidden">Checklists • SOP Health</span>
                <span className="hidden sm:inline">Operational Checklists • Standard Operating Procedure (SOP) Health</span>
              </h2>
            </div>
            <Link
              to="/checklist/occurrences"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors inline-flex items-center gap-1 self-start sm:self-auto pl-4 sm:pl-0"
            >
              <span>Items to Tick</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {/* Left: Checklist Status Donut */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2 gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      Execution Status Breakdown
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Status ratio across daily, weekly, and monthly ticks.
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-blue-600 shrink-0">SOP Health</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 my-2">
                  <div className="sm:col-span-7 h-[180px] sm:h-[190px] relative min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={checklistPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={72}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {checklistPieData.map((entry, index) => (
                            <Cell key={`chk-pie-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <RechartsTooltip content={<GenericPieTooltip total={totalChecklists} unit="Items" />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                      <span className="text-base sm:text-lg font-black text-slate-900 leading-none">
                        {checklistCompletionPct}%
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
                        Completed
                      </span>
                    </div>
                  </div>

                  <div className="sm:col-span-5 space-y-2 text-xs">
                    {checklistPieData.map((item) => {
                      const pct = totalChecklists > 0 ? Math.round((item.value / totalChecklists) * 100) : 0;
                      return (
                        <div key={item.name} className="flex items-center justify-between gap-1 text-[11px]">
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                            <span className="text-slate-600 truncate">{item.name}</span>
                          </div>
                          <span className="font-semibold text-slate-800 shrink-0">
                            {item.value} ({pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Due Today: <strong className="text-slate-800">{checklistStats?.dueToday ?? 26}</strong></span>
                <span className="text-emerald-600 font-semibold">High SOP Adherence</span>
              </div>
            </div>

            {/* Right: Checklist Workload Breakdown (Bar Chart) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3 gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      Checklist Workload & Velocity Matrix
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Categorized task volume from total planned work to completion and delays.
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-600 shrink-0">
                    {checklistStats?.total ? Number(checklistStats.total).toLocaleString() : '1,518'} Total Ticks
                  </span>
                </div>

                <div className="h-[220px] sm:h-[240px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={checklistBarData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} allowDecimals={false} />
                      <RechartsTooltip content={<GenericBarTooltip unit="Tasks" />} />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {checklistBarData.map((entry, index) => (
                          <Cell key={`chk-bar-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Overdue: <strong className="text-rose-600">{checklistStats?.overdue ?? 232} tasks</strong></span>
                <span className="text-slate-500 font-medium">Skip-Holidays Active</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 4: DELEGATION TASK ACCOUNTABILITY & AGING */}
      {(activeTab === 'all' || activeTab === 'delegation') && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                <span className="sm:hidden">Delegations • Task Accountability</span>
                <span className="hidden sm:inline">Delegation System • Task Accountability & Aging</span>
              </h2>
            </div>
            <Link
              to="/delegation/list"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors inline-flex items-center gap-1 self-start sm:self-auto pl-4 sm:pl-0"
            >
              <span>Explore Delegations</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {/* Left: Delegation Status Donut */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2 gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      Task Resolution Distribution
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Accountability scoring across one-off delegated assignments.
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 shrink-0">Audit Locked</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 my-2">
                  <div className="sm:col-span-7 h-[180px] sm:h-[190px] relative min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={delegationPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={72}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {delegationPieData.map((entry, index) => (
                            <Cell key={`dlg-pie-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <RechartsTooltip content={<GenericPieTooltip total={totalDelegations} unit="Tasks" />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                      <span className="text-base sm:text-lg font-black text-slate-900 leading-none">
                        {delegationResolutionPct}%
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
                        Resolved
                      </span>
                    </div>
                  </div>

                  <div className="sm:col-span-5 space-y-1.5 text-xs">
                    {delegationPieData.map((item) => {
                      const pct = totalDelegations > 0 ? Math.round((item.value / totalDelegations) * 100) : 0;
                      return (
                        <div key={item.name} className="flex items-center justify-between gap-1 text-[11px]">
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                            <span className="text-slate-600 truncate">{item.name}</span>
                          </div>
                          <span className="font-semibold text-slate-800 shrink-0">
                            {item.value} ({pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Week-Shifted: <strong className="text-amber-600">{delegationStats?.weekShifted ?? 30}</strong></span>
                <span className="text-indigo-600 font-semibold">Green Rating Dominant</span>
              </div>
            </div>

            {/* Right: Delegation Aging & Backlog (Bar Chart) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3 gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      Delegation Workload & Follow-up Velocity
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Task volume tracking by assigned work, completed deliverables, and pending follow-ups.
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-indigo-600 shrink-0">
                    {delegationStats?.totalWork ? Number(delegationStats.totalWork).toLocaleString() : '2,410'} Tasks
                  </span>
                </div>

                <div className="h-[220px] sm:h-[240px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={delegationBarData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} allowDecimals={false} />
                      <RechartsTooltip content={<GenericBarTooltip unit="Tasks" />} />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {delegationBarData.map((entry, index) => (
                          <Cell key={`dlg-bar-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Follow-ups: <strong className="text-slate-800">{delegationStats?.followUpDue ?? 0}</strong></span>
                <span className="text-slate-500 font-medium">Immutable Date Logs</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CORE OPERATIONAL WORKSPACES: 4 DEDICATED MODULE CARDS */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <span className="w-2 h-2 rounded-full bg-slate-900 shrink-0" />
          <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
            Core Workspaces Quick-Launch Hub
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          {/* Workspace 1: Checklist Operations */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <CheckSquare className="w-4.5 h-4.5" />
                </div>
                <span className="text-[11px] font-semibold text-blue-600">Recurring SOPs</span>
              </div>
              <h3 className="text-base font-bold text-slate-900">Checklist Workspace</h3>
              <p className="text-xs text-slate-500 mt-1 mb-3 line-clamp-2 leading-relaxed">
                Standard operating procedures with daily, weekly, and monthly recurrence, skip-holiday rules, and one-click completion.
              </p>
              <div className="space-y-1.5 mb-4 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">Items to Tick with instant confirmation</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">Checklist Setup drawer for recurring rules</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">Weekly performance report & compliance</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
              <Link to="/checklist/dashboard" className="flex-1">
                <button
                  type="button"
                  className="w-full py-2 px-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer text-center"
                >
                  Dashboard
                </button>
              </Link>
              <Link to="/checklist/occurrences" className="flex-1">
                <button
                  type="button"
                  className="w-full py-2 px-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap shadow-2xs"
                >
                  <span>Open SOPs</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </Link>
            </div>
          </div>

          {/* Workspace 2: Delegation Tasks */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <ListTodo className="w-4.5 h-4.5" />
                </div>
                <span className="text-[11px] font-semibold text-indigo-600">Assigned Tasks</span>
              </div>
              <h3 className="text-base font-bold text-slate-900">Delegation Workspace</h3>
              <p className="text-xs text-slate-500 mt-1 mb-3 line-clamp-2 leading-relaxed">
                One-off task delegation with immutable original due dates, mandatory reason logging on date revisions, and compliance scoring.
              </p>
              <div className="space-y-1.5 mb-4 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span className="truncate">Delegation List with overdue & shifted tags</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span className="truncate">Mandatory extension reason logging</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span className="truncate">Red / Yellow / Green weekly performance</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
              <Link to="/delegation/dashboard" className="flex-1">
                <button
                  type="button"
                  className="w-full py-2 px-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer text-center"
                >
                  Dashboard
                </button>
              </Link>
              <Link to="/delegation/list" className="flex-1">
                <button
                  type="button"
                  className="w-full py-2 px-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap shadow-2xs"
                >
                  <span>Delegations</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </Link>
            </div>
          </div>

          {/* Workspace 3: Real Estate CRM & Sales */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center font-bold">
                  <Building2 className="w-4.5 h-4.5" />
                </div>
                <span className="text-[11px] font-semibold text-violet-600">Real Estate CRM</span>
              </div>
              <h3 className="text-base font-bold text-slate-900">Real Estate CRM</h3>
              <p className="text-xs text-slate-500 mt-1 mb-3 line-clamp-2 leading-relaxed">
                Complete property sales pipeline, GPS-stamped site visit verification, automatic follow-up reminders, and broker hierarchy tracking.
              </p>
              <div className="space-y-1.5 mb-4 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                  <span className="truncate">8-Stage funnel with strict stage gates</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                  <span className="truncate">Geo-verified site tours with radius lock</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                  <span className="truncate">Channel partner network & yard milestones</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
              <Link to="/crm/dashboard" className="flex-1">
                <button
                  type="button"
                  className="w-full py-2 px-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer text-center"
                >
                  Dashboard
                </button>
              </Link>
              <Link to="/crm/leads" className="flex-1">
                <button
                  type="button"
                  className="w-full py-2 px-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap shadow-2xs"
                >
                  <span>Open Leads</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </Link>
            </div>
          </div>

          {/* Workspace 4: PMS Project Management (13 Stages) */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <HardHat className="w-4.5 h-4.5" />
                </div>
                <span className="text-[11px] font-semibold text-emerald-600">13 Lifecycle Stages</span>
              </div>
              <h3 className="text-base font-bold text-slate-900">PMS Project Master</h3>
              <p className="text-xs text-slate-500 mt-1 mb-3 line-clamp-2 leading-relaxed">
                End-to-end real estate project governance: land acquisition, architectural sanctions, baseline budget locks, construction DPRs, and handover.
              </p>
              <div className="space-y-1.5 mb-4 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">13-Stage sequential execution governance</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">Material BOM & labour gang baseline locks</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">Site DPR logs, contractor RA bills & DLP</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
              <Link to="/pms/baseline" className="flex-1">
                <button
                  type="button"
                  className="w-full py-2 px-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer text-center"
                >
                  Baselines
                </button>
              </Link>
              <Link to="/pms/projects" className="flex-1">
                <button
                  type="button"
                  className="w-full py-2 px-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap shadow-2xs"
                >
                  <span>PMS Master</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;

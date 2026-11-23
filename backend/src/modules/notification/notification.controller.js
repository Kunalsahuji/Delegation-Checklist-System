const ChecklistOccurrence = require('../checklist/models/checklistOccurrence.model');
const DelegationTask = require('../delegation/models/delegationTask.model');
const Lead = require('../crm/models/lead.model');
const Plot = require('../pms/models/plot.model');
const PmsProject = require('../pms/models/pmsProject.model');

// In-memory set of read notification IDs for active server session
const readNotificationIds = new Set();

/**
 * GET /api/v1/notifications
 * Aggregates real operational notifications across all 4 modules:
 * - Overdue Checklists
 * - Pending/Overdue Delegations
 * - Fresh CRM Leads
 * - PMS Plots pending feasibility / sanctions
 */
const getNotifications = async (req, res, next) => {
  try {
    const now = new Date();

    const [overdueChecklists, overdueDelegations, recentLeads, pendingPlots] = await Promise.all([
      // 1. Real Overdue/Pending Checklists
      ChecklistOccurrence.find({ status: 'pending' })
        .sort({ plannedAt: 1 })
        .limit(5)
        .lean(),

      // 2. Real Pending Delegations
      DelegationTask.find({ status: { $in: ['pending', 'in_progress', 'overdue'] } })
        .sort({ currentDueDate: 1 })
        .limit(5)
        .lean(),

      // 3. Real Fresh CRM Leads
      Lead.find({})
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      // 4. Real PMS Plots pending feasibility / analysis
      Plot.find({})
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const notifications = [];

    // Format Checklists
    overdueChecklists.forEach((c) => {
      const isOverdue = c.plannedAt && new Date(c.plannedAt) < now;
      const id = `chk-${c._id}`;
      notifications.push({
        id,
        title: isOverdue ? 'Overdue Checklist Task' : 'Scheduled Checklist Task',
        message: `${c.title} (${c.departmentName || 'Operations'}) is pending completion.`,
        category: 'Checklist',
        severity: isOverdue ? 'high' : 'medium',
        time: isOverdue ? 'Overdue' : 'Due Today',
        timestamp: c.plannedAt || now,
        path: `/checklist/occurrences?search=${encodeURIComponent(c.title)}`,
        read: readNotificationIds.has(id),
        tone: 'text-blue-600 bg-blue-50',
      });
    });

    // Format Delegations
    overdueDelegations.forEach((d) => {
      const isOverdue = d.currentDueDate && new Date(d.currentDueDate) < now;
      const id = `dlg-${d._id}`;
      notifications.push({
        id,
        title: isOverdue ? 'Overdue Delegation Task' : 'Delegation Action Required',
        message: `${d.title} assigned to ${d.assignedToName || 'Staff'} is pending review.`,
        category: 'Delegation',
        severity: isOverdue ? 'high' : 'medium',
        time: isOverdue ? 'Overdue' : 'Active',
        timestamp: d.currentDueDate || now,
        path: `/delegation/list?search=${encodeURIComponent(d.title)}`,
        read: readNotificationIds.has(id),
        tone: 'text-indigo-600 bg-indigo-50',
      });
    });

    // Format CRM Leads
    recentLeads.forEach((l) => {
      const id = `crm-${l._id}`;
      notifications.push({
        id,
        title: 'CRM Lead Follow-up',
        message: `${l.clientName} (${l.clientPhone || 'No Phone'}) in ${l.currentStageName || 'Stage 1'} pipeline.`,
        category: 'CRM',
        severity: 'info',
        time: 'Active Lead',
        timestamp: l.createdAt || now,
        path: `/crm/leads?search=${encodeURIComponent(l.clientName || l.clientPhone || '')}`,
        read: readNotificationIds.has(id),
        tone: 'text-violet-600 bg-violet-50',
      });
    });

    // Format PMS Plots
    pendingPlots.forEach((p) => {
      const id = `pms-${p._id}`;
      notifications.push({
        id,
        title: 'PMS Land Feasibility',
        message: `${p.title} (${p.code}) in ${p.location?.village || 'Jaipur'} requires feasibility evaluation.`,
        category: 'PMS',
        severity: 'medium',
        time: 'Stage 1',
        timestamp: p.createdAt || now,
        path: `/pms/plots?search=${encodeURIComponent(p.code || p.title)}`,
        read: readNotificationIds.has(id),
        tone: 'text-emerald-600 bg-emerald-50',
      });
    });

    // Sort by timestamp descending
    notifications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const unreadCount = notifications.filter((n) => !n.read).length;

    return res.status(200).json({
      success: true,
      data: notifications,
      unreadCount,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/notifications/mark-read
 */
const markNotificationsRead = async (req, res, next) => {
  try {
    const { ids } = req.body || {};
    if (Array.isArray(ids) && ids.length > 0) {
      ids.forEach((id) => readNotificationIds.add(String(id)));
    } else {
      // mark all active read
      const allNotifs = await ChecklistOccurrence.find({ status: 'pending' }).select('_id').lean();
      allNotifs.forEach((c) => readNotificationIds.add(`chk-${c._id}`));
      const allDlgs = await DelegationTask.find({ status: 'pending' }).select('_id').lean();
      allDlgs.forEach((d) => readNotificationIds.add(`dlg-${d._id}`));
      const allLeads = await Lead.find({}).select('_id').lean();
      allLeads.forEach((l) => readNotificationIds.add(`crm-${l._id}`));
      const allPlots = await Plot.find({}).select('_id').lean();
      allPlots.forEach((p) => readNotificationIds.add(`pms-${p._id}`));
    }

    return res.status(200).json({
      success: true,
      message: 'Notifications marked as read',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getNotifications,
  markNotificationsRead,
};

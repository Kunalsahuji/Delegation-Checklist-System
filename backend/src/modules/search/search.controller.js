const Lead = require('../crm/models/lead.model');
const Plot = require('../pms/models/plot.model');
const PmsProject = require('../pms/models/pmsProject.model');
const DelegationTask = require('../delegation/models/delegationTask.model');
const ChecklistOccurrence = require('../checklist/models/checklistOccurrence.model');
const ChecklistTask = require('../checklist/models/checklistTask.model');

/**
 * GET /api/v1/search?q={query}&limit={limit}
 * Universal deep search across all submodules:
 * - CRM Leads (client name, phone, email, lead code)
 * - PMS Plots (title, plot code, survey #, village, owner)
 * - PMS Projects (name, code, city)
 * - Delegation Tasks (title, taskNumber)
 * - Checklist Items (title, department)
 */
const globalSearch = async (req, res, next) => {
  try {
    const rawQuery = String(req.query.q || req.query.query || '').trim();
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 20);

    if (!rawQuery || rawQuery.length < 2) {
      return res.status(200).json({
        success: true,
        data: {
          leads: [],
          plots: [],
          projects: [],
          delegations: [],
          checklists: [],
        },
        totalMatches: 0,
      });
    }

    // Escape regex special chars to prevent regex injection
    const escaped = rawQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');

    const [leads, plots, projects, delegations, checklists] = await Promise.all([
      // 1. CRM Leads
      Lead.find({
        $or: [
          { clientName: regex },
          { clientPhone: regex },
          { clientEmail: regex },
          { leadNumber: regex },
          { currentStageName: regex },
        ],
      })
        .select('_id leadNumber clientName clientPhone clientEmail currentStageName city')
        .limit(limit)
        .lean(),

      // 2. PMS Plots
      Plot.find({
        $or: [
          { title: regex },
          { code: regex },
          { surveyNumber: regex },
          { 'location.village': regex },
          { 'location.address': regex },
          { 'brokerInfo.name': regex },
        ],
      })
        .select('_id code title surveyNumber location status expectedTotalPrice')
        .limit(limit)
        .lean(),

      // 3. PMS Projects
      PmsProject.find({
        $or: [
          { name: regex },
          { code: regex },
          { city: regex },
          { reraNumber: regex },
        ],
      })
        .select('_id code name city status plannedBudget')
        .limit(limit)
        .lean(),

      // 4. Delegation Tasks
      DelegationTask.find({
        $or: [
          { title: regex },
          { description: regex },
          { taskNumber: regex },
          { assignedToName: regex },
        ],
      })
        .select('_id taskNumber title assignedToName priority status currentDueDate')
        .limit(limit)
        .lean(),

      // 5. Checklist Items
      ChecklistOccurrence.find({
        $or: [
          { title: regex },
          { departmentName: regex },
          { assignedToName: regex },
        ],
      })
        .select('_id title departmentName frequency status plannedOn')
        .limit(limit)
        .lean(),
    ]);

    // Format results with direct frontend deep links and descriptive labels
    const formattedLeads = leads.map((l) => ({
      id: l._id,
      title: l.clientName || 'Unnamed Client',
      subtitle: `${l.clientPhone || ''} • ${l.currentStageName || 'Stage 1'}`,
      category: 'CRM Lead',
      code: l.leadNumber || 'LEAD',
      path: `/crm/leads?search=${encodeURIComponent(l.clientName || l.clientPhone || '')}`,
    }));

    const formattedPlots = plots.map((p) => ({
      id: p._id,
      title: p.title,
      subtitle: `${p.code} • Khasra #${p.surveyNumber || '—'} (${p.location?.village || 'Jaipur'})`,
      category: 'PMS Plot',
      code: p.code || 'PLT',
      path: `/pms/plots?search=${encodeURIComponent(p.code || p.title)}`,
    }));

    const formattedProjects = projects.map((p) => ({
      id: p._id,
      title: p.name,
      subtitle: `${p.code} • ${p.city || 'Jaipur'} • Status: ${p.status}`,
      category: 'PMS Project',
      code: p.code || 'PRJ',
      path: `/pms/projects/${p._id}`,
    }));

    const formattedDelegations = delegations.map((d) => ({
      id: d._id,
      title: d.title,
      subtitle: `${d.taskNumber || 'TASK'} • Assigned: ${d.assignedToName || 'Staff'} • Status: ${d.status}`,
      category: 'Delegation',
      code: d.taskNumber || 'DLG',
      path: `/delegation/list?search=${encodeURIComponent(d.title)}`,
    }));

    const formattedChecklists = checklists.map((c) => ({
      id: c._id,
      title: c.title,
      subtitle: `${c.departmentName || 'Operations'} • ${c.frequency} • Status: ${c.status}`,
      category: 'Checklist',
      code: 'SOP',
      path: `/checklist/occurrences?search=${encodeURIComponent(c.title)}`,
    }));

    const totalMatches =
      formattedLeads.length +
      formattedPlots.length +
      formattedProjects.length +
      formattedDelegations.length +
      formattedChecklists.length;

    return res.status(200).json({
      success: true,
      data: {
        leads: formattedLeads,
        plots: formattedPlots,
        projects: formattedProjects,
        delegations: formattedDelegations,
        checklists: formattedChecklists,
      },
      totalMatches,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  globalSearch,
};

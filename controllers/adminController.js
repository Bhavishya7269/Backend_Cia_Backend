const { users, tickets } = require('../config/storage');
const { publicUser, createUser } = require('../models/User');
const { statuses, changeTicket, forViewer } = require('../models/Ticket');
const httpError = require('../utils/httpError');

async function listUsers(req, res) {
  res.json({ success: true, data: (await users.list()).map(publicUser) });
}
async function createAgent(req, res) {
  const agent = await createUser(req.body, 'agent');
  res.status(201).json({ success: true, data: publicUser(agent) });
}
async function manageUser(req, res) {
  const user = await users.update(req.params.id, (current) => {
    if (current.role === 'admin') throw httpError(403, 'Only customers and agents can be managed here');
    return { ...current, ...req.body };
  });
  if (!user) throw httpError(404, 'User not found');
  res.json({ success: true, data: publicUser(user) });
}
async function assign(req, res) {
  const agent = await users.findById(req.body.agentId);
  if (!agent || agent.role !== 'agent' || agent.active === false) throw httpError(400, 'Select an active support agent');
  const ticket = await changeTicket(req.params.id, req.user, (current) => {
    current.assignedAgentId = agent.id;
    return 'Assigned to ' + agent.id;
  });
  res.json({ success: true, data: forViewer(ticket, req.user) });
}
async function dashboard(req, res) {
  const [accounts, records] = await Promise.all([users.list(), tickets.list()]);
  const byStatus = Object.fromEntries(statuses.map((s) => [s, 0]));
  for (const ticket of records) byStatus[ticket.status]++;
  res.json({ success: true, data: {
    customers: accounts.filter((u) => u.role === 'customer').length,
    agents: accounts.filter((u) => u.role === 'agent').length,
    totalTickets: records.length, unassigned: records.filter((t) => !t.assignedAgentId).length,
    byStatus,
  } });
}
module.exports = { listUsers, createAgent, manageUser, assign, dashboard };

const { randomUUID } = require('node:crypto');
const { tickets } = require('../config/storage');
const httpError = require('../utils/httpError');

const categories = ['Technical Support', 'Account Issues', 'Payment Issues', 'General Inquiry', 'Product Issues', 'Other'];
const priorities = ['Low', 'Medium', 'High', 'Urgent'];
const statuses = ['Open', 'In Progress', 'Resolved', 'Closed'];

function makeTicket({ subject, description, category }, customerId) {
  const id = randomUUID();
  const now = new Date().toISOString();
  return {
    id, ticketNumber: 'TKT-' + id.toUpperCase(), subject, description, category,
    priority: 'Medium', status: 'Open', customerId, assignedAgentId: null,
    messages: [], history: [], createdAt: now, updatedAt: now,
  };
}
function visible(ticket, user) {
  return user.role === 'admin' ||
    (user.role === 'customer' && ticket.customerId === user.id) ||
    (user.role === 'agent' && ticket.assignedAgentId === user.id);
}
function checkAccess(ticket, user) {
  if (!ticket || !visible(ticket, user)) throw httpError(404, 'Ticket not found');
  return ticket;
}
async function getTicket(id, user) {
  return checkAccess(await tickets.findById(id), user);
}
function forViewer(ticket, user) {
  if (user.role !== 'admin') return ticket;
  const { messages, ...details } = ticket;
  return details;
}
async function changeTicket(id, user, change) {
  const updated = await tickets.update(id, (ticket) => {
    checkAccess(ticket, user);
    const now = new Date().toISOString();
    const action = change(ticket, now);
    ticket.updatedAt = now;
    ticket.history = [...(ticket.history || []), { actorId: user.id, action, createdAt: now }];
    return ticket;
  });
  if (!updated) throw httpError(404, 'Ticket not found');
  return updated;
}
module.exports = { categories, priorities, statuses, makeTicket, visible, forViewer, getTicket, changeTicket };

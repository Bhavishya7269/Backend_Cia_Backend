const { tickets, users } = require('../config/storage');
const { makeTicket, visible, forViewer, getTicket, changeTicket } = require('../models/Ticket');
const httpError = require('../utils/httpError');

async function create(req, res) {
  const ticket = await tickets.create(makeTicket(req.body, req.user.id));
  res.status(201).json({ success: true, data: ticket });
}
async function list(req, res) {
  const permitted = (await tickets.list()).filter((ticket) => visible(ticket, req.user));
  res.json({ success: true, data: permitted.map((ticket) => forViewer(ticket, req.user)) });
}
async function detail(req, res) {
  const ticket = await getTicket(req.params.id, req.user);
  const data = forViewer(ticket, req.user);
  if (req.user.role === 'agent' || req.user.role === 'admin') {
    const customer = await users.findById(ticket.customerId);
    data.customer = customer ? { id: customer.id, name: customer.name, email: customer.email } : null;
  }
  res.json({ success: true, data });
}
async function edit(req, res) {
  const allowed = req.user.role === 'customer' ? ['subject', 'description', 'category'] : ['priority'];
  const ticket = await changeTicket(req.params.id, req.user, (current) => {
    if (Object.keys(req.body).some((key) => !allowed.includes(key))) throw httpError(403, 'Field restricted for your role');
    if (req.user.role === 'customer' && current.status !== 'Open') throw httpError(409, 'Only open tickets can be edited by customers');
    Object.assign(current, req.body);
    return 'Updated ' + Object.keys(req.body).join(', ');
  });
  res.json({ success: true, data: forViewer(ticket, req.user) });
}
async function status(req, res) {
  const ticket = await changeTicket(req.params.id, req.user, (current) => {
    const next = req.body.status;
    if (req.user.role === 'customer') {
      if (next !== 'Closed') throw httpError(403, 'Customers may only close their tickets');
      if (current.status !== 'Resolved') throw httpError(409, 'Resolve the ticket before closing it');
    }
    if (req.user.role === 'agent' && (next === 'Closed' || current.status === 'Closed')) {
      throw httpError(403, 'Closed tickets are managed by the customer or admin');
    }
    const previous = current.status;
    current.status = next;
    return previous + ' to ' + next;
  });
  res.json({ success: true, data: forViewer(ticket, req.user) });
}
async function remove(req, res) {
  if (!(await tickets.remove(req.params.id))) throw httpError(404, 'Ticket not found');
  res.json({ success: true, data: { id: req.params.id } });
}
module.exports = { create, list, detail, edit, status, remove };

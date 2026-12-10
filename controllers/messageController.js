const { randomUUID } = require('node:crypto');
const { getTicket, changeTicket } = require('../models/Ticket');
const httpError = require('../utils/httpError');

async function list(req, res) {
  const ticket = await getTicket(req.params.id, req.user);
  res.json({ success: true, data: ticket.messages });
}
async function send(req, res) {
  const ticket = await changeTicket(req.params.id, req.user, (current, now) => {
    if (current.status === 'Closed') throw httpError(409, 'Conversation is closed');
    current.messages.push({
      id: randomUUID(), ticketId: current.id, senderId: req.user.id,
      content: req.body.content, createdAt: now,
    });
    return 'Replied';
  });
  res.status(201).json({ success: true, data: ticket.messages.at(-1) });
}
module.exports = { list, send };

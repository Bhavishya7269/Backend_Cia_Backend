module.exports = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600 ? error.status : 500;
  let message = error.message;
  if (error.type === 'entity.parse.failed') message = 'Malformed JSON body';
  if (status >= 500) {
    console.error(error.message);
    message = 'Internal server error';
  }
  res.status(status).json({ success: false, error: message });
};

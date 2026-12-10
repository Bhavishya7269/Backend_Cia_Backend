module.exports = function logger(req, res, next) {
  const started = Date.now();
  const path = req.path;
  res.on('finish', () => {
    console.log(`${req.method} ${path} ${res.statusCode} ${Date.now() - started}ms`);
  });
  next();
};

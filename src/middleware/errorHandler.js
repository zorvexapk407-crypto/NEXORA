export function notFoundHandler(req, res, next) {
  res.status(404).json({
    success: false,
    error: 'API endpoint not found.'
  });
}

export function errorHandler(err, req, res, next) {
  console.error('NEXORA API ERROR:', err);

  if (err.code === 'LIMIT_FILE_SIZE') {
    err.status = 413;
    err.message = 'File exceeds the allowed size limit.';
  } else if (
    typeof err.code === 'string' &&
    err.code.startsWith('LIMIT_')
  ) {
    err.status = 400;
    err.message = 'Invalid multipart upload request.';
  }

  if (res.headersSent) {
    return next(err);
  }

  const status = Number.isInteger(err.status) &&
    err.status >= 400 &&
    err.status <= 599
      ? err.status
      : 500;

  return res.status(status).json({
    success: false,
    error: status >= 500
      ? 'Internal server error.'
      : err.message || 'Request failed.'
  });
}

// CloudFront Function (viewer request): serve index.html for client-side routes.
function handler(event) {
  var request = event.request;
  var lastSegment = request.uri.split('/').pop();

  if (!lastSegment.includes('.')) {
    request.uri = '/index.html';
  }

  return request;
}

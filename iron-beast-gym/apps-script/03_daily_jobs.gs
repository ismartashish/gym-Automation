/**
 * Invoke secured backend daily jobs endpoint.
 * Requires Script Properties: BACKEND_URL and JOB_SECRET.
 */
function runDailyBackendJobs() {
  var props = PropertiesService.getScriptProperties();
  var backendUrl = props.getProperty('BACKEND_URL');
  var jobSecret = props.getProperty('JOB_SECRET');

  if (!backendUrl || !jobSecret) {
    throw new Error('Missing BACKEND_URL or JOB_SECRET in Script Properties');
  }

  var response = UrlFetchApp.fetch(backendUrl + '/api/internal/jobs/daily', {
    method: 'post',
    headers: {
      'x-job-secret': jobSecret,
      'Content-Type': 'application/json'
    },
    muteHttpExceptions: true
  });

  Logger.log('Daily job response (' + response.getResponseCode() + '): ' + response.getContentText());
}

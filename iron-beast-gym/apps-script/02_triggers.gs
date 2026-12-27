/**
 * Install daily job and backup triggers idempotently.
 */
function installTriggers() {
  var existing = ScriptApp.getProjectTriggers();
  existing.forEach(function(t) {
    ScriptApp.deleteTrigger(t);
  });

  ScriptApp.newTrigger('runDailyBackendJobs')
    .timeBased()
    .everyDays(1)
    .atHour(8)
    .create();

  ScriptApp.newTrigger('runDatabaseBackup')
    .timeBased()
    .everyDays(1)
    .atHour(2)
    .create();

  Logger.log('Installed daily job (08:00 IST) and backup (02:00 IST) triggers.');
}

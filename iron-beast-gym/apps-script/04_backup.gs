/**
 * Create a dated backup copy of the Spreadsheet in 06_DATABASE_BACKUPS.
 */
function runDatabaseBackup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var roots = DriveApp.getFoldersByName('IRON_BEAST_GYM');
  if (!roots.hasNext()) {
    throw new Error('IRON_BEAST_GYM root folder not found');
  }
  var root = roots.next();
  var backupFolders = root.getFoldersByName('06_DATABASE_BACKUPS');
  var backupFolder = backupFolders.hasNext() ? backupFolders.next() : root.createFolder('06_DATABASE_BACKUPS');

  var dateStr = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd_HHmm');
  var copyName = 'IRON_BEAST_BACKUP_' + dateStr;
  DriveApp.getFileById(ss.getId()).makeCopy(copyName, backupFolder);

  Logger.log('Created backup: ' + copyName);
}

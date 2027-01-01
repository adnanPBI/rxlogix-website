// Private host only. No public operator API or Salesforce credentials required.
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
const [topic,reference]=process.argv.slice(2);
const index=['implementation','technology','services'].indexOf(topic);
if(index<0)throw Error('Specify implementation, technology or services and optional receipt to acknowledge');
const db=new DatabaseSync(resolve(process.env.DATA_DIR||'.receipts','requests.db'));
db.exec('PRAGMA busy_timeout=3000;CREATE TABLE IF NOT EXISTS partner_read(ref TEXT PRIMARY KEY, acknowledged TEXT)');
db.exec('DELETE FROM partner_read WHERE ref NOT IN (SELECT ref FROM partner_tests)');
if(reference){
 const result=db.prepare('INSERT OR IGNORE INTO partner_read SELECT ref,? FROM partner_tests WHERE topic=? AND ref=?').run(new Date().toISOString(),String(index),reference);
 if(!result.changes&&!db.prepare('SELECT 1 FROM partner_tests WHERE ref=? AND topic=?').get(reference,String(index)))throw Error('Unknown receipt in this queue');
}
console.log(JSON.stringify(db.prepare('SELECT ref,locale,received FROM partner_tests WHERE topic=? AND ref NOT IN (SELECT ref FROM partner_read) ORDER BY received').all(String(index))));
db.close();

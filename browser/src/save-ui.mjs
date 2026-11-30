import { captureSave, parseSave, applySave, resetSaves, saveRevisionKey, saveFileLimit } from './save-file.mjs';
import { checkpointName, decodeCampaign } from './campaign-save.mjs';
import { arenaPlayKey } from './custom-arena.mjs';
import { skins } from './cosmetics.mjs';
const $ = id => document.getElementById(id);
let pending = null, undo = null;
function status(text, error = false) { $('save-status').textContent = text; $('save-status').dataset.error = String(error); }
function summary(element, save) {
  const campaign = save.campaign && decodeCampaign(JSON.stringify(save.campaign));
  const rows = [['KAMPAGNE', campaign ? 'Kapitel ' + campaign.level.chapter + ' · ' + campaign.level.title + ' · ' + checkpointName(campaign) : 'Noch kein Lauf'],
    ['KAPITEL', save.progress.chapters.length + ' / 8'], ['WELLENREKORD', save.progress.waveRecord],
    ['NACHTWACHE', save.nightwatch ? 'Weiter ab Welle ' + (save.nightwatch.wave + 1) : 'Keine Wellenpause'],
    ['ARENEN', save.arenas.entries.length + ' / 24'], ['OUTFIT', skins.find(skin => skin.id === save.progress.skin).name],
    ['BAUPLAN', save.draft?.name || 'Kein Entwurf']];
  element.replaceChildren(...rows.map(([label, value]) => {
    const row = document.createElement('div'), title = document.createElement('dt'), text = document.createElement('dd');
    title.textContent = label; text.textContent = value; row.append(title, text); return row;
  }));
}
function current(message) {
  try {
    summary($('current-summary'), captureSave(localStorage)); $('save-export').disabled = false;
    if (message) status(message);
  } catch (error) {
    $('current-summary').replaceChildren(); $('save-export').disabled = true;
    status('Der aktuelle Stand ist nicht vollständig lesbar: ' + error.message + ' Eine gültige Sicherung kannst du weiterhin öffnen.', true);
  }
}
$('save-export').onclick = () => {
  try {
    const blob = new Blob([JSON.stringify(captureSave(localStorage), null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'flucht-' + new Date().toISOString().slice(0, 10) + '.flucht-save.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); status('Sicherung zum Herunterladen erstellt. Bewahre die Datei für den Umzug oder als Reserve auf.');
  } catch (error) { status('Sicherung konnte nicht erstellt werden: ' + error.message, true); }
};
$('save-open').onclick = () => $('save-file').click();
$('save-file').onchange = async event => {
  const file = event.target.files[0]; if (!file) return;
  pending = null; $('save-preview').hidden = true;
  try {
    if (file.size > saveFileLimit) throw new Error('Die Datei ist größer als 2 MB.');
    pending = parseSave(await file.text()); summary($('import-summary'), pending);
    $('save-filename').textContent = file.name; $('save-preview').hidden = false; $('save-apply').focus();
    status('Datei geprüft. Noch wurde nichts übernommen.');
  } catch (error) { status('Import abgelehnt: ' + error.message, true); }
  event.target.value = '';
};
$('save-cancel').onclick = () => { pending = null; $('save-preview').hidden = true; $('save-open').focus(); status('Import abgebrochen. Dein Stand ist unverändert.'); };
$('save-apply').onclick = () => {
  try {
    undo = applySave(localStorage, pending); pending = null; $('save-preview').hidden = true;
    sessionStorage.removeItem(arenaPlayKey);
    current('Sicherung übernommen. Über „Zum Spiel“ geht dein Weg weiter.');
    $('save-undo').hidden = $('undo-note').hidden = false; $('save-undo').focus();
  } catch (error) { status(error.message, true); }
};
$('save-undo').onclick = () => {
  try {
    undo(); undo = null; $('save-undo').hidden = $('undo-note').hidden = true;
    sessionStorage.removeItem(arenaPlayKey);
    current('Der Stand vor der letzten Änderung ist wiederhergestellt.'); $('save-open').focus();
  }
  catch (error) { status(error.message, true); }
};
$('save-reset').onclick = () => {
  $('reset-export').disabled = $('save-export').disabled;
  $('reset-dialog').showModal();
};
$('reset-cancel').onclick = () => $('reset-dialog').close();
$('reset-export').onclick = () => $('save-export').click();
$('reset-confirm').onclick = () => {
  try {
    undo = resetSaves(localStorage);
    sessionStorage.removeItem(arenaPlayKey);
    pending = null; $('save-preview').hidden = true; $('reset-dialog').close();
    $('save-undo').hidden = $('undo-note').hidden = false;
    current('Alle Spielstände und Arenen wurden zurückgesetzt. Du kannst diese Änderung hier rückgängig machen.');
    $('save-undo').focus();
  } catch (error) { $('reset-dialog').close(); status(error.message, true); }
};
window.addEventListener('storage', event => {
  if (event.key === saveRevisionKey && event.newValue) {
    sessionStorage.removeItem(arenaPlayKey);
    location.reload();
  }
});
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
current();

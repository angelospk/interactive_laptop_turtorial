// Produce local reading sheets from the exact captions that the learner sees.
// This never opens a microphone, calls a speech service or touches any recordings.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { recordingSheets } from './recording-sheets';
import { createHash } from 'node:crypto';
import { playedIds } from '../src/lib/guides/recordingPlan';

const root = join(import.meta.dir, '..');
const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--out'))
	throw new Error('Usage: bun run voice:prepare [--out directory]');
const dir = resolve(args[1] ?? join(root, 'recordings', 'sheets'));
const batches = recordingSheets();
mkdirSync(dir, { recursive: true });
// A recording belongs to the original captions. Never replace those captions
// in place, even if a later lesson version reuses the same batch name.
for (const { name, markdown } of batches) {
	const path = join(dir, name + '.script.md');
	if (existsSync(path) && readFileSync(path, 'utf8').replaceAll('\r\n', '\n') !== markdown)
		throw new Error(
			'Το φύλλο ' +
				name +
				' έχει διαφορετικό κείμενο. Κρατήστε το με την παλιά λήψη. Για νέα φύλλα δώστε --out recordings/v2/sheets ή έναν άλλο κενό φάκελο.'
		);
}
const escapeText = (s: string) =>
	s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const sheets = batches.map(({ name, lines, markdown }, index) => {
	// Keep ids here for the splitter. The HTML shows only what to read.
	const stamp = createHash('sha256').update(markdown).digest('hex').slice(0, 16);
	const path = join(dir, name + '.script.md');
	if (!existsSync(path)) writeFileSync(path, markdown, { flag: 'wx' });
	const label = 'Μέρος ' + (index + 1) + ' από ' + batches.length;
	return `<section id="part-${index + 1}">
 <h2>${label}</h2><p class="filename">Όνομα ηχογράφησης <b>${name}</b></p>
 <ol>${lines.map(({ text }) => '<li>' + escapeText(text) + '</li>').join('')}</ol>
 <label><input type="checkbox" data-sheet="${stamp}"> Ηχογράφησα το μέρος ${index + 1}</label>
 <footer>${index > 0 ? '<a href="#part-' + index + '">← Προηγούμενο</a>' : ''}
 ${index + 1 < batches.length ? '<a class="next" href="#part-' + (index + 2) + '">Επόμενο μέρος →</a>' : '<a href="#top">Στην αρχή ↑</a>'}</footer></section>`;
});
const html = `<!doctype html>
<html lang="el"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Κείμενα για τη φωνή του βοηθού</title>
<style>
*{box-sizing:border-box}html{font:125%/1.55 system-ui,sans-serif;color:#142744;background:#f2f5f8}
body{max-width:40rem;padding:1rem;margin:auto}h1,h2{line-height:1.15;text-wrap:balance}h1{font-size:clamp(1.7rem,5vw,2.4rem)}
section{padding:1.25rem 1rem;margin:1.75rem 0;border-radius:.9rem;background:white;border:1px solid #cbd6e5}
h2{font-size:1.45rem;margin:0}p{margin:.5rem 0 1rem}ol{padding-left:2.2rem;margin:0 0 1rem}
li{padding:.8rem .25rem .8rem .45rem;border-bottom:1px solid #d5deeb;overflow-wrap:anywhere;break-inside:avoid}
li::marker{font-size:.85em;color:#175999;font-weight:650}li:last-child{border:0}
a{display:inline-flex;align-items:center;justify-content:center;min-height:2.5rem;padding:.3rem .6rem;color:#12477c;text-underline-offset:.2em}
a:focus-visible{outline:3px solid #1f55b0;outline-offset:3px}a:hover{background:#e2effd}
nav,footer{display:flex;flex-wrap:wrap;gap:.45rem}footer{justify-content:space-between;font-size:.95rem}
nav a,.next{border-radius:.5rem;background:#e6eff9;min-width:2.5rem}
.filename{color:#3f5371;font-size:.95rem;overflow-wrap:anywhere}summary{cursor:pointer;min-height:2.5rem;color:#12477c}
label{display:flex;align-items:center;gap:.6rem;min-height:2.5rem;color:#15396a;cursor:pointer;margin-block:.6rem}input{width:1.35rem;height:1.35rem;flex:none;accent-color:#146248}
a.done{background:#d7f0e2;color:#195439}a.done::after{content:" ✓"}#resume:empty{display:none}header+section{margin-top:1rem}
@media (max-width:27rem){body{padding:.75rem}section{padding:.85rem .75rem}ol{padding-left:1.55rem}li{padding-inline:.25rem}}
@media print{body{padding:0}html{background:white;font-size:13pt}section{break-before:page;border:0;margin:0;padding:0}details,footer,label,#status,#resume{display:none}header+section{break-before:auto}li{padding:.5rem}}
</style>
<body id="top"><header><h1>Η φωνή του βοηθού</h1>
<p>Κάντε μία ηχογράφηση για κάθε μέρος. Διαβάστε μόνο τις φράσεις, με ήρεμη φωνή. Αφήστε περίπου ενάμισι δευτερόλεπτο σιωπής ανάμεσα στους αριθμούς.</p>
<p>Το πρώτο μέρος έχει ${batches[0].lines.length} φράσεις. Δώστε στην ηχογράφηση το όνομα που φαίνεται κάτω από τον τίτλο. Η σελίδα δεν ανοίγει μικρόφωνο.</p>
<p id="status" role="status"></p><a id="resume" class="next"></a>
<details><summary>Μετάβαση σε μέρος</summary><nav aria-label="Μέρη">${batches.map((_, i) => '<a href="#part-' + (i + 1) + '">' + (i + 1) + '</a>').join('')}</nav></details>
</header>${sheets.join('\n')}<script>
const parts = [...document.querySelectorAll('input[data-sheet]')];
const links = [...document.querySelectorAll('nav a')];
const resume = document.getElementById('resume');
const message = document.getElementById('status');
let saved = true;
function refresh() {
 const next = parts.findIndex(box => !box.checked);
 parts.forEach((box,i)=>{links[i].classList.toggle('done',box.checked);links[i].setAttribute('aria-label','Μέρος '+(i+1)+(box.checked?', ηχογραφήθηκε':''))});
 const count = parts.filter(box=>box.checked).length;
 message.textContent = 'Ηχογραφήθηκαν '+count+' από '+parts.length+' μέρη. '+(saved?'Οι επιλογές μένουν σε αυτή τη συσκευή.':'Οι επιλογές θα χαθούν μόλις κλείσετε τη σελίδα.');
 resume.textContent = next<0?'':(count?'Συνέχεια στο μέρος ':'Ξεκινήστε από το μέρος ')+(next+1)+' →';
 if(next>=0) resume.href='#part-'+(next+1); else resume.removeAttribute('href');
}
for (const part of parts) {
 const key = 'ilp-take-'+part.dataset.sheet;
 try { part.checked = localStorage.getItem(key)==='yes'; } catch { saved=false; }
 part.addEventListener('change',()=>{try{localStorage.setItem(key,part.checked?'yes':'no')}catch{saved=false}refresh()});
}
refresh();
</script></body></html>`;
writeFileSync(join(dir, 'index.html'), html);
console.log(`${playedIds.size} φράσεις σε ${batches.length} μέρη · ${join(dir, 'index.html')}`);

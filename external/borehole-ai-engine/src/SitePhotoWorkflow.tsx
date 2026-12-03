/**
 * "Candidate drilling locations" (AquaScan site-photo workflow, 2026-11-25): a property,
 * locations A, B, C… with up to four photos each, measured photo checks, the customer's
 * observable-constraint checklist, an outcome per location, the comparison and the
 * PDF / Word / Excel report. No groundwater figure of any kind is produced here.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { CONTAMINATION_KINDS, CHECKLIST_QUESTIONS, GROUNDWATER_DISCLAIMER, type Checklist, type ContaminationKind } from './siteConstraints';
import { addLocation, addPhoto, assess, comparison, load, newProperty, PRIVACY_NOTE, recordRevision, removePhoto, save, updateLocation, type KV, type Property } from './siteProperty';
import { processPhotoFile, canvasDecoder, type Decoder } from './sitePhotoBrowser';
import { buildSitePhotoReport, sitePhotoPdf, sitePhotoDocx, sitePhotoXlsx, saveBytes, surveyEnquiryHref, visualReviewRow, type SitePhotoReport } from './sitePhotoReport';
import { SITE_PHOTO_THRESHOLDS } from './sitePhotoChecks';
import { VISION_STATUS } from './siteVision';
// Phase 2 (2026-12-03): confirmed coordinates, each location's groundwater evidence, flags,
// pumping tests, completion records, local-first project file and the comparative report.
import { siteCheck } from './kenyaLand';
import type { RegionalGuidance } from './regionalGuidance';
import { lookupLocationEvidence, currentEvidence, evidenceRows, investigationFlag, sharedRecordNotes, NOT_A_WATER_RANKING, EVIDENCE_NOT_FROM_PHOTOS } from './locationEvidence';
import { DATA_LOSS_WARNING, exportProject, importProject, encryptProject, decryptProject, isEncryptedProject, indexedDbStore, readFileText, sanitiseStoredProperty, MAX_PROJECT_FILE_BYTES, MIN_PASSPHRASE, type AsyncStore } from './projectFile';
import { buildProjectReport, buildPumpTestReport, reportCsv, reportJson } from './projectReport';
import { PumpTestPanel } from './PumpTestPanel';
import { CompletionRecordPanel } from './CompletionRecordPanel';
import { SurveyReportPanel, type PdfReader } from './SurveyReportPanel';

const inp: CSSProperties = { width: '100%', padding: 4, borderRadius: 4, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', boxSizing: 'border-box' };
const box: CSSProperties = { border: '1px solid var(--border)', borderRadius: 8, padding: 10, marginBottom: 10, minWidth: 0 };
const grid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 8 };
const badge = (o: string): CSSProperties => ({ display: 'inline-block', padding: '2px 8px', borderRadius: 6, fontWeight: 700, fontSize: 12, color: '#fff', background: o === 'NO BLOCKING CONSTRAINT OBSERVED' ? '#15803d' : o === 'OBSERVABLE CONSTRAINTS FOUND' ? '#b45309' : '#b91c1c' });
const statusColor = { ok: '#15803d', warn: '#b45309', fail: '#b91c1c', info: 'inherit' } as const;
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const browserStore = (): KV | null => { try { return typeof window !== 'undefined' ? window.localStorage : null; } catch { return null; } };
const coord = (s: string): number | null => { const t = s.trim().replace(',', '.'); if (!t) return null; const v = Number(t); return Number.isFinite(v) ? v : NaN; };

export function SitePhotoWorkflow({ decode = canvasDecoder, storage, now = () => new Date(), guidance, projectStore, readPdf }: {
  decode?: Decoder; storage?: KV | null; now?: () => Date;
  /** PDF text reader for survey reports (default: pdfjs in the browser). */
  readPdf?: PdfReader;
  /** Regional guidance lookup (default: the shipped records on this site's server). */
  guidance?: (lat: number, lon: number) => Promise<RegionalGuidance | null>;
  /** Project store (default: IndexedDB in a browser when no `storage` is given). */
  projectStore?: AsyncStore | null;
}) {
  const store = storage === undefined ? browserStore() : storage;
  const idb = useMemo<AsyncStore | null>(() => (projectStore !== undefined ? projectStore : storage === undefined ? indexedDbStore() : null), []); // eslint-disable-line react-hooks/exhaustive-deps
  // Review finding 2: browser storage is customer-side data: read back through the import sanitiser.
  const [prop, setProp] = useState<Property>(() => sanitiseStoredProperty(load(store)) ?? addLocation(newProperty(), now()));
  const [msgs, setMsgs] = useState<Record<string, string[]>>({});
  const [saveNote, setSaveNote] = useState<string>('');
  const [gpsText, setGpsText] = useState<Record<string, { lat: string; lon: string }>>({});
  const [assessed, setAssessed] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [propGpsText, setPropGps] = useState<{ lat: string; lon: string } | null>(null);
  const [confirmMsg, setConfirmMsg] = useState<string>('');
  const [evBusy, setEvBusy] = useState<Record<string, boolean>>({});
  const [evMsg, setEvMsg] = useState<Record<string, string>>({});
  const [showTests, setShowTests] = useState(false);
  const [showRecords, setShowRecords] = useState(false);
  const [showSurveys, setShowSurveys] = useState(false);
  const [pass, setPass] = useState('');
  const [importPass, setImportPass] = useState('');
  const [fileMsg, setFileMsg] = useState<string[]>([]);
  const [undo, setUndo] = useState<Property | null>(null);
  const idbReady = useRef(!idb);
  const initial = useRef(prop);
  const latest = useRef(prop);
  latest.current = prop;

  // IndexedDB: load once; until it has answered nothing is written over it. A record the
  // customer has already started editing is kept.
  useEffect(() => {
    if (!idb) return;
    let live = true;
    idb.get().then((raw) => {
      if (!live) return;
      try { const p = raw ? sanitiseStoredProperty(JSON.parse(raw)) : null; if (p && latest.current === initial.current) setProp(p); } catch { /* keep the current record */ }
      idbReady.current = true;
      setProp((p) => ({ ...p }));
    }).catch(() => { idbReady.current = true; setProp((p) => ({ ...p })); });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (idb) {
      if (!idbReady.current) return;
      idb.set(JSON.stringify(prop)).then(() => setSaveNote('Saved in this browser (IndexedDB).')).catch(() => { const r = save(prop, store); setSaveNote(r.note ?? (r.saved ? 'Saved in this browser.' : '')); });
      return;
    }
    const r = save(prop, store); setSaveNote(r.note ?? (r.saved ? 'Saved in this browser.' : ''));
  }, [prop]); // eslint-disable-line react-hooks/exhaustive-deps

  const setCheck = (locId: string, patch: Partial<Checklist>) => setProp((p) => updateLocation(p, locId, { checklist: { ...p.locations.find((l) => l.id === locId)!.checklist, ...patch } }, now()));

  const onFiles = async (locId: string, files: File[]) => {
    setBusy(true);
    const out: string[] = [];
    let p = prop;
    for (const f of files) {
      const r = await processPhotoFile(f, decode);
      if (!r.ok) { out.push(r.reason); continue; }
      const a = addPhoto(p, locId, { facts: r.facts, dataUrl: r.dataUrl }, now());
      if (!a.ok) { out.push(`${f.name} not added: ${a.reason}`); continue; }
      p = a.property;
    }
    setProp(p); setMsgs((m) => ({ ...m, [locId]: out })); setAssessed((s) => ({ ...s, [locId]: false })); setBusy(false);
  };

  const setGps = (locId: string, lat: string, lon: string) => {
    setGpsText((g) => ({ ...g, [locId]: { lat, lon } }));
    const a = coord(lat), b = coord(lon);
    const ok = a != null && b != null && Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180;
    setProp((p) => updateLocation(p, locId, { gps: ok ? { latitude: a as number, longitude: b as number } : null }, now()));
  };

  const report = useMemo(() => buildSitePhotoReport(prop, now()), [prop]); // eslint-disable-line react-hooks/exhaustive-deps
  const cmp = comparison(prop);
  const stamp = () => now().toISOString().slice(0, 10);

  // ── Phase 2 ──
  const propGps = propGpsText ?? { lat: prop.gps ? String(prop.gps.latitude) : '', lon: prop.gps ? String(prop.gps.longitude) : '' };
  const setPropCoords = (lat: string, lon: string) => {
    setPropGps({ lat, lon });
    const a = coord(lat), b = coord(lon);
    const ok = a != null && b != null && Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180;
    setConfirmMsg('');
    setProp((p) => ({ ...p, gps: ok ? { latitude: a as number, longitude: b as number } : null, coordsConfirmedAt: null, updatedAt: now().toISOString() }));
  };
  const confirmProperty = async () => {
    if (!prop.gps) { setConfirmMsg('Enter the property latitude and longitude (decimal degrees) first.'); return; }
    if (!prop.name.trim()) { setConfirmMsg('Enter the property name first.'); return; }
    const c = await siteCheck(prop.gps.latitude, prop.gps.longitude);
    if (c.refusal) { setConfirmMsg(`Not confirmed: ${c.refusal}`); return; }
    const at = now().toISOString();
    setProp((p) => ({ ...p, coordsConfirmedAt: at, updatedAt: at }));
    setConfirmMsg(`Confirmed by you: ${prop.name}${prop.county ? `, ${prop.county} County` : ''}, ${prop.gps.latitude.toFixed(5)}, ${prop.gps.longitude.toFixed(5)}. ${c.waterCheck === 'near-shore' ? `${c.note}. Check on a map that the property is on land.` : c.note}`);
  };
  const checkEvidence = async (locId: string) => {
    const loc = prop.locations.find((l) => l.id === locId);
    if (!loc?.gps) return;
    const pos = loc.gps;
    const refusal = (await siteCheck(pos.latitude, pos.longitude)).refusal;
    if (refusal) { setEvMsg((m) => ({ ...m, [locId]: `Records not checked: ${refusal}` })); return; }
    setEvBusy((b) => ({ ...b, [locId]: true })); setEvMsg((m) => ({ ...m, [locId]: '' }));
    const ev = await lookupLocationEvidence(pos, now(), guidance);
    setEvBusy((b) => ({ ...b, [locId]: false }));
    // Stored only on THIS location, and only if its coordinates did not change meanwhile.
    setProp((p) => ({ ...p, updatedAt: now().toISOString(), locations: p.locations.map((l) => (l.id === locId && l.gps && l.gps.latitude === pos.latitude && l.gps.longitude === pos.longitude ? { ...l, evidence: ev } : l)) }));
  };
  const download = async (r: SitePhotoReport, kind: 'pdf' | 'docx' | 'xlsx' | 'csv' | 'json', name: string) => {
    const file = `AquaScanPro_${name}_${stamp()}.${kind}`;
    if (kind === 'pdf') saveBytes(sitePhotoPdf(r), 'application/pdf', file);
    else if (kind === 'docx') saveBytes(await sitePhotoDocx(r), DOCX, file);
    else if (kind === 'xlsx') saveBytes(await sitePhotoXlsx(r), XLSX, file);
    else if (kind === 'csv') saveBytes(new TextEncoder().encode(reportCsv(r)), 'text/csv;charset=utf-8', file);
    else saveBytes(new TextEncoder().encode(reportJson(r)), 'application/json', file);
  };
  const exportFile = async () => {
    const json = exportProject(prop, now());
    try {
      if (pass) {
        if (pass.length < MIN_PASSPHRASE) { setFileMsg([`Use a passphrase of at least ${MIN_PASSPHRASE} characters, or leave it empty for an unencrypted file.`]); return; }
        saveBytes(new TextEncoder().encode(await encryptProject(json, pass)), 'application/json', `AquaScanPro_Project_${stamp()}.encrypted.json`);
        setFileMsg(['Encrypted project file downloaded. Keep the passphrase safe: without it the file cannot be opened.']);
      } else {
        saveBytes(new TextEncoder().encode(json), 'application/json', `AquaScanPro_Project_${stamp()}.json`);
        setFileMsg(['Project file downloaded (not encrypted: it contains your photos and coordinates; store it safely or add a passphrase).']);
      }
    } catch (e) { setFileMsg([(e as Error).message]); }
  };
  const importFile = async (file: File) => {
    if (file.size > MAX_PROJECT_FILE_BYTES) { setFileMsg([`${file.name} is larger than ${MAX_PROJECT_FILE_BYTES / 1024 / 1024} MB: not an AquaScan project file this page can open.`]); return; }
    let text = await readFileText(file);
    try { if (isEncryptedProject(text)) text = await decryptProject(text, importPass); } catch (e) { setFileMsg([(e as Error).message]); return; }
    const r = importProject(text);
    if (!r.ok) { setFileMsg(r.errors); return; }
    setUndo(prop); setGpsText({}); setPropGps(null); setAssessed({});
    setProp(r.property);
    setFileMsg([`Project imported from ${file.name}; it replaced the project in this browser.`, ...r.notes]);
  };
  const evs = prop.locations.map((l) => ({ label: l.label, gps: l.gps, ev: currentEvidence(l.gps, l.evidence) }));
  const shared = sharedRecordNotes(evs);

  return (
    <div data-testid="site-photo-workflow" style={{ maxWidth: '100%', overflowWrap: 'anywhere' }}>
      <h3 style={{ marginTop: 0 }}>Candidate drilling locations: site photos</h3>
      <div role="note" style={{ border: '2px solid #b91c1c', borderRadius: 8, padding: 10, marginBottom: 10, fontWeight: 700 }}>{GROUNDWATER_DISCLAIMER}</div>
      <p style={{ fontSize: 12 }}>{PRIVACY_NOTE}</p>
      <div data-testid="data-loss-warning" style={{ border: '1px solid #b45309', borderRadius: 8, padding: 8, marginBottom: 10, fontSize: 12 }}><strong>Keep a copy of your project. </strong>{DATA_LOSS_WARNING}</div>
      <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{VISION_STATUS}</p>

      <fieldset style={box}>
        <legend style={{ fontWeight: 700 }}>Property</legend>
        <div style={grid}>
          <label style={{ fontSize: 12 }}>Property name<input style={inp} value={prop.name} onChange={(e) => setProp({ ...prop, name: e.target.value, coordsConfirmedAt: null, updatedAt: now().toISOString() })} /></label>
          <label style={{ fontSize: 12 }}>County<input style={inp} value={prop.county} onChange={(e) => setProp({ ...prop, county: e.target.value, coordsConfirmedAt: null, updatedAt: now().toISOString() })} /></label>
          <label style={{ fontSize: 12 }}>Property latitude (decimal degrees)<input style={inp} value={propGps.lat} onChange={(e) => setPropCoords(e.target.value, propGps.lon)} /></label>
          <label style={{ fontSize: 12 }}>Property longitude (decimal degrees)<input style={inp} value={propGps.lon} onChange={(e) => setPropCoords(propGps.lat, e.target.value)} /></label>
        </div>
        <button type="button" className="btn btn-primary" style={{ fontSize: 12, marginTop: 6 }} onClick={() => void confirmProperty()}>Confirm property and coordinates</button>
        <div data-testid="property-confirmation" style={{ fontSize: 12, marginTop: 4 }}>{prop.coordsConfirmedAt ? (confirmMsg || `Confirmed by you on ${prop.coordsConfirmedAt.slice(0, 10)}.`) : (confirmMsg || 'Not confirmed yet: check the name, county and coordinates, then confirm them.')}</div>
      </fieldset>

      {prop.locations.map((loc, li) => {
        const { set, assessment: a } = assess(prop, loc);
        const g = gpsText[loc.id] ?? { lat: loc.gps ? String(loc.gps.latitude) : '', lon: loc.gps ? String(loc.gps.longitude) : '' };
        const c = loc.checklist;
        const photoSel = (k: keyof typeof CHECKLIST_QUESTIONS) => (
          <select aria-label={`${loc.label} ${CHECKLIST_QUESTIONS[k].q} photo`} style={{ ...inp, width: 'auto' }} value={c[k].photo ?? ''} onChange={(e) => setCheck(loc.id, { [k]: { ...c[k], photo: e.target.value ? Number(e.target.value) : null } } as Partial<Checklist>)}>
            <option value="">no photo</option>
            {loc.photos.map((_, i) => <option key={i} value={i + 1}>photo {i + 1}</option>)}
          </select>
        );
        return (
          <fieldset key={loc.id} style={{ ...box, borderWidth: 2 }} data-testid={`location-${li}`}>
            <legend style={{ fontWeight: 800 }}>{loc.label}</legend>
            <div style={grid}>
              <label style={{ fontSize: 12 }}>{`${loc.label} description`}<input style={inp} placeholder="e.g. behind the cattle shed, near the gate" value={loc.description} onChange={(e) => setProp(updateLocation(prop, loc.id, { description: e.target.value }, now()))} /></label>
              <label style={{ fontSize: 12 }}>{`${loc.label} latitude (optional)`}<input style={inp} value={g.lat} onChange={(e) => setGps(loc.id, e.target.value, g.lon)} /></label>
              <label style={{ fontSize: 12 }}>{`${loc.label} longitude (optional)`}<input style={inp} value={g.lon} onChange={(e) => setGps(loc.id, g.lat, e.target.value)} /></label>
            </div>

            <div style={{ marginTop: 8 }}>
              <label style={{ fontSize: 12, fontWeight: 700 }}>{`${loc.label} photos (${loc.photos.length} of ${SITE_PHOTO_THRESHOLDS.maxPhotosPerLocation})`}
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} style={{ display: 'block', fontSize: 11 }} onChange={(e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ''; if (fs.length) void onFiles(loc.id, fs); }} />
              </label>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Up to {SITE_PHOTO_THRESHOLDS.maxPhotosPerLocation} photos of THIS spot: the spot itself and the view in each direction, in daylight, with the phone's location on. Send the original files (not via WhatsApp, which removes the location).</div>
              {(msgs[loc.id] ?? []).length > 0 && <div role="alert" style={{ color: '#b91c1c', fontSize: 12 }}>{(msgs[loc.id] ?? []).map((m) => <div key={m}>{m}</div>)}</div>}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 8, marginTop: 6 }}>
                {loc.photos.map((ph, i) => (
                  <div key={ph.id} style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 6, minWidth: 0 }} data-testid={`${loc.label}-photo-${i + 1}`}>
                    {ph.dataUrl ? <img src={ph.dataUrl} alt={`${loc.label}, photo ${i + 1}`} style={{ width: '100%', height: 90, objectFit: 'cover', borderRadius: 4 }} /> : <div style={{ height: 90, fontSize: 11 }}>image not stored</div>}
                    <div style={{ fontSize: 11, fontWeight: 700 }}>Photo {i + 1}: {set.perPhoto[i]?.usable ? 'usable' : 'NOT usable'}</div>
                    <ul style={{ fontSize: 10, margin: 0, paddingLeft: 14 }}>
                      {[...ph.checks, ...(set.perPhoto[i]?.extra ?? [])].map((ck) => <li key={ck.id} style={{ color: statusColor[ck.status] }}>{ck.label}: {ck.measured} (threshold {ck.threshold}){ck.note ? ` — ${ck.note}` : ''}</li>)}
                    </ul>
                    <button type="button" className="btn btn-secondary" style={{ fontSize: 10, padding: '1px 6px' }} onClick={() => setProp(removePhoto(prop, loc.id, ph.id, now()))}>Remove photo {i + 1}</button>
                  </div>
                ))}
              </div>
            </div>

            <fieldset style={{ ...box, marginTop: 8 }}>
              <legend style={{ fontSize: 12, fontWeight: 700 }}>{loc.label}: what you can see (look at your photos and the site)</legend>
              {(Object.keys(CHECKLIST_QUESTIONS) as (keyof typeof CHECKLIST_QUESTIONS)[]).map((k) => (
                <div key={k} style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginBottom: 4 }}>
                  <label style={{ fontSize: 12, flex: '1 1 220px' }}>{`${loc.label} ${CHECKLIST_QUESTIONS[k].q}`}
                    <select style={inp} value={c[k].value} onChange={(e) => setCheck(loc.id, { [k]: { ...c[k], value: e.target.value } } as Partial<Checklist>)}>
                      <option value="">choose…</option>
                      {Object.entries(CHECKLIST_QUESTIONS[k].options).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                    </select>
                  </label>
                  {photoSel(k)}
                  {k === 'existingWells' && c.existingWells.value === 'nearby' && <label style={{ fontSize: 12 }}>{`${loc.label} distance to the well (m, your estimate)`}<input style={{ ...inp, width: 90 }} type="number" min="0" value={c.existingWells.distanceM ?? ''} onChange={(e) => setCheck(loc.id, { existingWells: { ...c.existingWells, distanceM: e.target.value === '' ? null : Number(e.target.value) } })} /></label>}
                </div>
              ))}
              <div style={{ fontSize: 12, fontWeight: 700, marginTop: 6 }}>Contamination sources nearby</div>
              <label style={{ fontSize: 12 }}><input type="checkbox" data-testid={`${loc.label}-contamination-none`} checked={c.contaminationNoneSeen} onChange={(e) => setCheck(loc.id, { contaminationNoneSeen: e.target.checked, contamination: e.target.checked ? [] : c.contamination })} />{` ${loc.label}: none seen`}</label>
              <div style={grid}>
                {CONTAMINATION_KINDS.map((k) => {
                  const entry = c.contamination.find((x) => x.kind === k.key);
                  return (
                    <div key={k.key} style={{ fontSize: 12 }}>
                      <label><input type="checkbox" data-testid={`${loc.label}-contamination-${k.key}`} checked={!!entry} onChange={(e) => setCheck(loc.id, { contaminationNoneSeen: false, contamination: e.target.checked ? [...c.contamination, { kind: k.key as ContaminationKind, distanceM: null }] : c.contamination.filter((x) => x.kind !== k.key) })} />{` ${loc.label}: ${k.label}`}</label>
                      {entry && <label style={{ display: 'block' }}>{`${loc.label} ${k.label} distance (m, your estimate)`}<input style={inp} type="number" data-testid={`${loc.label}-contamination-${k.key}-distance`} min="0" value={entry.distanceM ?? ''} onChange={(e) => setCheck(loc.id, { contamination: c.contamination.map((x) => (x.kind === k.key ? { ...x, distanceM: e.target.value === '' ? null : Number(e.target.value) } : x)) })} /></label>}
                    </div>
                  );
                })}
              </div>
            </fieldset>

            <button type="button" className="btn btn-primary" style={{ fontSize: 12 }} onClick={() => { setProp(recordRevision(prop, loc.id, now())); setAssessed((s) => ({ ...s, [loc.id]: true })); }}>{`Assess ${loc.label}`}</button>
            {assessed[loc.id] && (
              <div data-testid={`${loc.label}-assessment`} style={{ marginTop: 8 }}>
                <div><span style={badge(a.outcome)}>{a.outcome}</span></div>
                <ul style={{ fontSize: 12 }}>{a.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                {a.findings.map((f) => <div key={f.id} style={{ fontSize: 12, marginBottom: 4 }}><strong>{f.severity === 'constraint' ? 'Constraint' : 'Check on site'}: {f.title}.</strong> {f.explanation}</div>)}
                {a.requestAlternative && (
                  <div role="status" style={{ fontSize: 12, fontWeight: 700, margin: '6px 0' }}>{a.requestAlternative}{' '}
                    {a.outcome === 'OBSERVABLE CONSTRAINTS FOUND' && <button type="button" className="btn btn-secondary" style={{ fontSize: 11 }} onClick={() => setProp(addLocation(prop, now()))}>Add another location</button>}
                  </div>
                )}
                <div style={{ fontSize: 11 }}><strong>Automated visual review: {visualReviewRow([])[1]}.</strong> {visualReviewRow([])[2]}</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{a.referral}</div>
              </div>
            )}
            {loc.history.length > 0 && (
              <details style={{ fontSize: 11, marginTop: 6 }}>
                <summary>{`${loc.label} history (${loc.history.length} assessment${loc.history.length > 1 ? 's' : ''})`}</summary>
                <ul>{loc.history.map((r) => <li key={r.at}>{r.at.replace('T', ' ').slice(0, 19)}: {r.outcome} (photos: {r.photos.join(', ') || 'none'})</li>)}</ul>
              </details>
            )}

            <div style={{ ...box, marginTop: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700 }}>{`${loc.label}: groundwater records near these coordinates`}</div>
              <div style={{ fontSize: 11 }}>{EVIDENCE_NOT_FROM_PHOTOS} The records are read from files on this website; your coordinates are not sent anywhere.</div>
              <button type="button" className="btn btn-secondary" style={{ fontSize: 12, marginTop: 4 }} disabled={!loc.gps || !!evBusy[loc.id]} onClick={() => void checkEvidence(loc.id)}>{evBusy[loc.id] ? `Checking records for ${loc.label}…` : `Check groundwater records for ${loc.label}`}</button>
              {!loc.gps && <div style={{ fontSize: 11 }}>{`Enter ${loc.label}'s own latitude and longitude to check its records.`}</div>}
              {evMsg[loc.id] && <div role="status" style={{ fontSize: 12, color: '#b91c1c' }}>{evMsg[loc.id]}</div>}
              {loc.evidence && !evs[li].ev && <div style={{ fontSize: 11, color: '#b45309' }}>{`The records were checked for other coordinates (${loc.evidence.for.latitude.toFixed(5)}, ${loc.evidence.for.longitude.toFixed(5)}); check again for the current ones.`}</div>}
              {evs[li].ev && (
                <table data-testid={`${loc.label}-evidence`} style={{ borderCollapse: 'collapse', fontSize: 11, width: '100%', marginTop: 4 }}>
                  <tbody>{evidenceRows(evs[li].ev, loc.gps).map((r, i) => <tr key={i}>{r.map((x, j) => <td key={j} style={{ padding: 3, borderBottom: '1px solid var(--border)', verticalAlign: 'top', fontWeight: j === 0 ? 700 : 400 }}>{x}</td>)}</tr>)}</tbody>
                </table>
              )}
            </div>
          </fieldset>
        );
      })}

      <button type="button" className="btn btn-secondary" style={{ fontSize: 12, marginBottom: 10 }} onClick={() => setProp(addLocation(prop, now()))}>Add another location</button>

      <div style={box} data-testid="site-photo-comparison">
        <h4 style={{ margin: '0 0 6px' }}>Comparison of locations</h4>
        {cmp.summary && <p style={{ fontSize: 13, fontWeight: 700 }}>{cmp.summary}</p>}
        <p style={{ fontSize: 12, fontWeight: 700 }}>{cmp.note}</p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', fontSize: 12, width: '100%' }}>
            <thead><tr>{report.comparison.head.map((h) => <th key={h} style={{ textAlign: 'left', borderBottom: '1px solid var(--border)', padding: 4 }}>{h}</th>)}</tr></thead>
            <tbody>{report.comparison.rows.map((r) => <tr key={r[1]}>{r.map((x, i) => <td key={i} style={{ padding: 4, borderBottom: '1px solid var(--border)' }}>{x}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </div>

      <div style={box} data-testid="project-comparison">
        <h4 style={{ margin: '0 0 6px' }}>Side by side: each location's observations and groundwater evidence</h4>
        <p style={{ fontSize: 12, fontWeight: 700 }}>{NOT_A_WATER_RANKING}</p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', fontSize: 11, width: '100%' }}>
            <thead><tr>{['Location', 'Photos and observations', 'Groundwater evidence (this location\'s coordinates)', 'Needs investigation'].map((h) => <th key={h} style={{ textAlign: 'left', borderBottom: '1px solid var(--border)', padding: 4 }}>{h}</th>)}</tr></thead>
            <tbody>{prop.locations.map((l, i) => {
              const a = assess(prop, l).assessment;
              const ev = evs[i].ev;
              const flag = investigationFlag(a, l.gps, ev);
              return (
                <tr key={l.id} data-testid={`${l.label}-compare-row`}>
                  <td style={{ padding: 4, borderBottom: '1px solid var(--border)', verticalAlign: 'top', fontWeight: 700 }}>{l.label}{l.description ? `: ${l.description}` : ''}</td>
                  <td style={{ padding: 4, borderBottom: '1px solid var(--border)', verticalAlign: 'top' }}>{a.outcome}{a.findings.length ? `. ${a.findings.map((f) => f.title).join('; ')}` : ''}</td>
                  <td style={{ padding: 4, borderBottom: '1px solid var(--border)', verticalAlign: 'top' }}>{ev ? `[${ev.availabilityStatus}] ${ev.availability}` : l.gps ? '[Unknown] Records not checked yet.' : '[Unknown] No coordinates for this location.'}</td>
                  <td style={{ padding: 4, borderBottom: '1px solid var(--border)', verticalAlign: 'top' }}><strong>{flag.level}</strong>{`. ${flag.reasons.join(' ')}`}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
        {shared.map((s) => <p key={s} style={{ fontSize: 12 }}>{s}</p>)}
      </div>

      <div style={box}>
        <h4 style={{ margin: '0 0 6px' }}>Hydrogeologist's survey report and drilling-cost estimate</h4>
        <button type="button" className="btn btn-secondary" style={{ fontSize: 12 }} aria-expanded={showSurveys} onClick={() => setShowSurveys((v) => !v)}>{showSurveys ? 'Hide survey reports' : `Survey reports (${(prop.surveyReports ?? []).length})`}</button>
        {showSurveys && <SurveyReportPanel prop={prop} setProp={setProp} now={now} {...(readPdf ? { readPdf } : {})} />}
      </div>

      <div style={box}>
        <h4 style={{ margin: '0 0 6px' }}>Boreholes drilled on this property</h4>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn btn-secondary" style={{ fontSize: 12 }} aria-expanded={showTests} onClick={() => setShowTests((v) => !v)}>{showTests ? 'Hide pumping tests' : `Pumping tests (${(prop.pumpTests ?? []).length})`}</button>
          <button type="button" className="btn btn-secondary" style={{ fontSize: 12 }} aria-expanded={showRecords} onClick={() => setShowRecords((v) => !v)}>{showRecords ? 'Hide completion records' : `Completion records (${(prop.completionRecords ?? []).length})`}</button>
        </div>
        {showTests && <PumpTestPanel prop={prop} setProp={setProp} now={now} />}
        {showRecords && <CompletionRecordPanel prop={prop} setProp={setProp} now={now} />}
        {showTests && (prop.pumpTests ?? []).length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {(['pdf', 'docx', 'xlsx', 'csv', 'json'] as const).map((k) => <button key={k} type="button" className="btn btn-primary" style={{ fontSize: 12 }} onClick={() => void download(buildPumpTestReport(prop, now()), k, 'PumpingTest')}>{`Pumping-test report (${k === 'docx' ? 'Word' : k === 'xlsx' ? 'Excel' : k.toUpperCase()})`}</button>)}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        {(['pdf', 'docx', 'xlsx', 'csv', 'json'] as const).map((k) => <button key={k} type="button" className="btn btn-primary" onClick={() => void download(buildProjectReport(prop, now()), k, 'ComparativeReport')}>{`Comparative report (${k === 'docx' ? 'Word' : k === 'xlsx' ? 'Excel' : k.toUpperCase()})`}</button>)}
      </div>

      <div style={box} data-testid="project-file">
        <h4 style={{ margin: '0 0 6px' }}>Project file (backup and other devices)</h4>
        <p style={{ fontSize: 12 }}>{DATA_LOSS_WARNING}</p>
        <div style={grid}>
          <label style={{ fontSize: 12 }}>{`Passphrase to encrypt the download (optional, at least ${MIN_PASSPHRASE} characters)`}<input style={inp} type="password" autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
          <label style={{ fontSize: 12 }}>Passphrase of the file to import (if encrypted)<input style={inp} type="password" autoComplete="off" value={importPass} onChange={(e) => setImportPass(e.target.value)} /></label>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6, alignItems: 'center' }}>
          <button type="button" className="btn btn-primary" style={{ fontSize: 12 }} onClick={() => void exportFile()}>Download project file</button>
          <label style={{ fontSize: 12 }}>Import project file<input type="file" accept=".json,application/json" style={{ display: 'block', fontSize: 11 }} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importFile(f); }} /></label>
          {undo && <button type="button" className="btn btn-secondary" style={{ fontSize: 12 }} onClick={() => { setProp(undo); setUndo(null); setGpsText({}); setPropGps(null); setFileMsg(['Import undone: the previous project is back.']); }}>Undo import</button>}
        </div>
        {fileMsg.length > 0 && <div role="status" style={{ fontSize: 12, marginTop: 4 }}>{fileMsg.map((m) => <div key={m}>{m}</div>)}</div>}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <button type="button" className="btn btn-primary" onClick={() => saveBytes(sitePhotoPdf(buildSitePhotoReport(prop, now())), 'application/pdf', `AquaScanPro_SitePhotos_${stamp()}.pdf`)}>Site photos report (PDF)</button>
        <button type="button" className="btn btn-primary" onClick={async () => saveBytes(await sitePhotoDocx(buildSitePhotoReport(prop, now())), DOCX, `AquaScanPro_SitePhotos_${stamp()}.docx`)}>Site photos report (Word)</button>
        <button type="button" className="btn btn-primary" onClick={async () => saveBytes(await sitePhotoXlsx(buildSitePhotoReport(prop, now())), XLSX, `AquaScanPro_SitePhotos_${stamp()}.xlsx`)}>Site photos report (Excel)</button>
        <a className="btn btn-secondary" href={surveyEnquiryHref(prop)}>Request an EmersonEIMS hydrogeological survey</a>
      </div>
      <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>The survey request opens the contact page with your property and locations filled in; nothing is sent until you submit it there. {saveNote}</p>
    </div>
  );
}

export default SitePhotoWorkflow;

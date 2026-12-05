/**
 * Electric fencing & CCTV guide content for the security hub page (owner request 2026-12-05:
 * "very inclusive and well detailed": materials, how to calculate, how to operate, troubleshooting,
 * positioning, generator/solar integration, benefits, who needs it, warranty).
 *
 * Content rules (owner + Google compliance gate):
 *   - No prices; no brand names; no PSRA or other licence claim (registration is being applied for).
 *   - Warranty is exactly: 6 months workmanship on installation and repairs + the manufacturer's
 *     equipment warranty. No other warranty terms are stated.
 *   - Figures are typical engineering values, labelled "typical"; the site survey and the equipment
 *     data sheets decide the design. User checks never involve touching a live fence.
 *   - The hub page is the only page that carries this guide (no copies on sibling pages).
 */

export interface MaterialItem {
  /** Key into MATERIAL_ILLUSTRATIONS (components/security/illustrations). */
  key: string;
  name: string;
  what: string;
  choose: string;
  /** How the quantity is worked out. */
  qty: string;
}

export const FENCE_MATERIALS: MaterialItem[] = [
  {
    key: 'energiser',
    name: 'Energiser (fence controller)',
    what: 'Turns mains or battery power into short high-voltage pulses, about one a second, and watches the fence for cuts, shorts and earth faults.',
    choose: 'Rated by the manufacturer for the total wire length (perimeter × live strands) and the vegetation load; multi-zone units for larger sites; built-in battery backup for power cuts.',
    qty: 'One per site, or one per zone group on large sites.',
  },
  {
    key: 'ht-wire',
    name: 'High-tensile fence wire',
    what: 'The live and earth strands that carry the pulse and form the barrier.',
    choose: 'Galvanised high-tensile steel for strength, or aluminium for better conductivity and no rust; never ordinary soft binding wire.',
    qty: 'Fence length × number of strands, plus about 10 % for ties, joins and tensioning.',
  },
  {
    key: 'wall-top-bracket',
    name: 'Wall-top brackets (straight)',
    what: 'Steel brackets bolted to the top of a perimeter wall that hold the insulators and strands above the wall.',
    choose: 'Galvanised or powder-coated, with as many insulator positions as strands; length suits the wall thickness and the strand count.',
    qty: 'Fence length ÷ spacing (typically every 2.5–3 m), plus one.',
  },
  {
    key: 'angled-bracket',
    name: 'Angled (45°) brackets',
    what: 'Brackets that lean the strands outwards, away from the property, so they are harder to climb over.',
    choose: 'Used where the wall is low or easy to climb, and at walls next to a public road where the lean must not cross the boundary.',
    qty: 'Counted with the straight brackets on the stretches where they are used.',
  },
  {
    key: 'intermediate-post',
    name: 'Intermediate posts',
    what: 'The line posts of a free-standing fence that keep the strands at the right height between strainers.',
    choose: 'Galvanised steel or treated posts set in concrete or driven, with an insulator for each strand.',
    qty: 'Fence length ÷ spacing (typically every 3–5 m), less the strain posts.',
  },
  {
    key: 'strain-post',
    name: 'Strain and corner posts',
    what: 'Heavier posts that take the full wire tension at corners, gates, ends and along long runs.',
    choose: 'Larger section than line posts, braced or stayed against the pull, with strain insulators.',
    qty: 'Every corner, both sides of every gate, and about every 50 m on long straight runs.',
  },
  {
    key: 'insulators',
    name: 'Insulators',
    what: 'Keep the live strands from touching the brackets or posts and leaking the pulse to earth.',
    choose: 'UV-stabilised insulators made for electric fences: bracket or pin insulators on line supports, strain insulators at the ends.',
    qty: 'One per strand at every support.',
  },
  {
    key: 'tensioner',
    name: 'Wire tensioners (strainers)',
    what: 'In-line ratchets that pull each strand tight and allow it to be re-tensioned later.',
    choose: 'Galvanised or stainless, sized for high-tensile wire.',
    qty: 'One per strand in every strained section.',
  },
  {
    key: 'earth-spike',
    name: 'Earth spikes and earth wire',
    what: 'Return path for the pulse. A fence is only as good as its earth: a poor earth means a weak shock and false alarms.',
    choose: 'Galvanised or copper-bonded spikes, joined with earth wire and proper clamps, well away from the building and power earth.',
    qty: 'At least three per energiser earth, spaced apart; more in dry or rocky ground, as the commissioning reading shows.',
  },
  {
    key: 'lightning-diverter',
    name: 'Lightning diverter',
    what: 'Gives a lightning surge on the fence an easier path to earth than through the energiser.',
    choose: 'Fitted between the fence lead-out and its own earth spikes, with a choke or as the energiser maker specifies.',
    qty: 'One per lead-out on exposed sites.',
  },
  {
    key: 'ht-cable',
    name: 'Double-insulated HT cable',
    what: 'Carries the pulse from the energiser to the fence and under gates and driveways.',
    choose: 'Cable made for electric-fence voltages, run in conduit underground. Ordinary house wiring breaks down at these voltages.',
    qty: 'Energiser leads plus one under-run per gate per strand group (roughly 2 m per strand per gate).',
  },
  {
    key: 'warning-sign',
    name: 'Warning signs',
    what: 'Yellow signs that warn people the fence is electrified.',
    choose: 'Yellow background with black wording and symbol, at least 100 × 200 mm, both sides where the public can reach the fence.',
    qty: 'At intervals of not more than 10 m along the fence (IEC 60335-2-76), and at every gate.',
  },
  {
    key: 'gate-contact',
    name: 'Gate contacts and handles',
    what: 'Let a gate open without breaking the fence circuit, or tell the alarm when a gate opens.',
    choose: 'Insulated gate handles for strands across an opening; magnetic or spring contacts to watch a gate.',
    qty: 'One set per gate.',
  },
  {
    key: 'siren',
    name: 'Siren and strobe',
    what: 'Sounds and flashes when the fence is cut, shorted or tampered with.',
    choose: 'Outdoor-rated, mounted high and out of reach, often linked to the alarm panel.',
    qty: 'At least one per site; more on large sites so the alarm is heard.',
  },
  {
    key: 'keypad',
    name: 'Keypad or alarm panel',
    what: 'Arms and disarms the fence by code and shows fence voltage, zone status and alarms.',
    choose: 'Mounted indoors where the household or guard can reach it; codes changed from the default at handover.',
    qty: 'One, plus extra keypads for guard houses or second entrances.',
  },
  {
    key: 'gsm-module',
    name: 'GSM / app monitoring module',
    what: 'Sends alarms and fence status to phones and allows arming from an app.',
    choose: 'Compatible with the energiser, with a SIM on a network that is strong at the site.',
    qty: 'Optional, one per energiser.',
  },
  {
    key: 'fence-tester',
    name: 'Fence tester and fault finder',
    what: 'Measures the fence and earth voltage and points to where a fault is leaking current.',
    choose: 'A digital fence voltmeter; a fault finder with current direction for long fences.',
    qty: 'Used by our technicians at commissioning and maintenance; useful for farms that check their own fences.',
  },
];

export const CCTV_MATERIALS: MaterialItem[] = [
  {
    key: 'bullet-camera',
    name: 'Bullet cameras',
    what: 'Long, visible outdoor cameras. Their shape alone deters, and they suit long views along fences and driveways.',
    choose: 'IP66/IP67 weather rating, infrared range longer than the view, a lens chosen for the distance (see the positioning tool).',
    qty: 'Set by the camera plan: corners, fence lines, driveways.',
  },
  {
    key: 'dome-camera',
    name: 'Dome cameras',
    what: 'Compact cameras under a clear dome, hard to tamper with and discreet; suit verandas, corridors and reception areas.',
    choose: 'Vandal-resistant (IK10) where they can be reached; mind the dome reflecting infrared under eaves.',
    qty: 'Set by the camera plan: indoor and covered areas.',
  },
  {
    key: 'turret-camera',
    name: 'Turret (eyeball) cameras',
    what: 'A camera ball in a socket: no dome to reflect infrared, easy to aim, good night pictures.',
    choose: 'A good general-purpose choice for doors, gates and walls.',
    qty: 'Set by the camera plan.',
  },
  {
    key: 'ptz-camera',
    name: 'PTZ cameras',
    what: 'Pan, tilt and zoom cameras that a guard can steer and zoom, or that follow preset tours.',
    choose: 'For large yards, car parks and farms with someone watching; they do not replace fixed cameras on entrances.',
    qty: 'One per large open area that is actively monitored.',
  },
  {
    key: 'nvr',
    name: 'Network video recorder (NVR)',
    what: 'Records IP cameras, plays back footage and serves the phone app.',
    choose: 'Enough channels for today plus growth (4, 8, 16, 32), enough drive bays for the storage figure, H.265 support.',
    qty: 'One per system; channels rounded up from the camera count.',
  },
  {
    key: 'dvr',
    name: 'Digital video recorder (DVR)',
    what: 'The recorder for HD analogue cameras on coaxial cable.',
    choose: 'Used to upgrade sites that already have coax cabling, keeping the cable and changing cameras and recorder.',
    qty: 'One per analogue system.',
  },
  {
    key: 'hdd',
    name: 'Surveillance hard drives',
    what: 'Store the recordings. The recorder overwrites the oldest footage when the drives are full.',
    choose: 'Drives rated for 24/7 surveillance recording, sized with the storage calculator.',
    qty: 'From the storage calculator: total TB for your cameras, bitrate and days kept.',
  },
  {
    key: 'poe-switch',
    name: 'PoE switch',
    what: 'Gives IP cameras power and data on one network cable.',
    choose: 'Enough PoE ports and a PoE power budget above the cameras’ total (with headroom for infrared at night).',
    qty: 'Ports = cameras + spare; budget from the storage & network calculator.',
  },
  {
    key: 'cat6',
    name: 'Cat6 cable and RJ45 connectors',
    what: 'The network cable for IP cameras. One run per camera, up to 100 m per run for Ethernet.',
    choose: 'Solid-copper outdoor-rated cable in conduit; never copper-clad aluminium on long runs.',
    qty: 'Sum of the route lengths from each camera to the switch, plus about 20 % and 5 m per camera for drops and service loops.',
  },
  {
    key: 'coax',
    name: 'Coaxial (siamese) cable and BNC connectors',
    what: 'Video plus a power pair in one sheath for HD analogue cameras.',
    choose: 'Copper-core coax with a good shield; crimped BNC connectors in waterproof boots.',
    qty: 'One run per camera, measured like Cat6.',
  },
  {
    key: 'junction-box',
    name: 'Weatherproof junction boxes',
    what: 'Housing behind each outdoor camera for the cable joint, so connectors stay dry.',
    choose: 'Made for the camera model, with glands sealed against water and insects.',
    qty: 'One per outdoor camera.',
  },
  {
    key: 'psu',
    name: 'Power supply box',
    what: 'Central 12 V supply for analogue cameras, with a fuse per camera.',
    choose: 'Rated above the cameras’ total with infrared on, and on the UPS.',
    qty: 'One per analogue system or cluster.',
  },
  {
    key: 'ups',
    name: 'UPS / battery backup',
    what: 'Keeps the recorder, switch and cameras running through power cuts and generator changeover.',
    choose: 'Sized with the backup power calculator for the hours you need; pure sine output for recorders.',
    qty: 'One for the recorder cabinet; more where cameras are powered locally.',
  },
  {
    key: 'monitor',
    name: 'Monitor',
    what: 'Shows live cameras and playback at the guard house, office or home.',
    choose: 'Size for the number of views on screen; HDMI from the recorder.',
    qty: 'One per viewing point.',
  },
  {
    key: 'remote-view',
    name: 'Router and phone viewing',
    what: 'Connects the recorder to the internet for viewing and alerts on phones.',
    choose: 'Reliable internet at the site; secure app access with strong passwords and the recorder’s firmware kept up to date.',
    qty: 'Uses the site router; a separate router or SIM router where there is none.',
  },
];

export const WHO_NEEDS_IT: Array<{ who: string; why: string }> = [
  { who: 'Homes and gated estates', why: 'A fence that alarms before anyone is inside, cameras on gates and doors, and phone alerts when you are away.' },
  { who: 'Schools and colleges', why: 'Long perimeters, dormitories and stores protected at night; cameras at gates for visitor records.' },
  { who: 'Hospitals and clinics', why: 'Pharmacy and store protection, 24-hour entrance cameras, and systems that keep running on the standby generator.' },
  { who: 'Hotels, lodges and camps', why: 'Guest safety, discreet cameras on public areas, and fences that also keep wildlife out.' },
  { who: 'Offices, shops and banks', why: 'Cameras at tills and entrances, recorded evidence, and remote viewing for owners.' },
  { who: 'Factories and warehouses', why: 'Yard and loading-bay cameras, multi-zone fences on large perimeters, and alarms to the guard house.' },
  { who: 'Farms and flower farms', why: 'Solar fences for livestock, wildlife and theft, PTZ cameras on yards and stores.' },
  { who: 'Remote sites', why: 'Telecom, water and construction sites: solar-powered fences and cameras with alerts sent over GSM.' },
  { who: 'Churches and community buildings', why: 'Protection for buildings that are empty most of the week, with footage for any incident.' },
];

export const BENEFITS: Array<{ title: string; text: string }> = [
  { title: 'Deter', text: 'A visible fence, warning signs and cameras make most intruders choose another target.' },
  { title: 'Delay', text: 'Strands under tension on brackets or posts are a physical barrier that a pulse makes painful to cross.' },
  { title: 'Detect', text: 'A cut, shorted or earthed fence sets off the siren and the alert at once, before anyone is inside.' },
  { title: 'Record', text: 'Cameras give a time-stamped record of who came, when and how, for the police and insurers.' },
  { title: 'Respond', text: 'Alarms reach the guard, the household and phones, so the response starts in seconds.' },
  { title: 'Stay powered', text: 'Battery, solar and generator backup keep the whole system on through power cuts, which is when break-ins often happen.' },
];

export const FENCE_POSITIONING: string[] = [
  'Run the fence on the inside line of the boundary, so the strands and any outward lean stay on your land.',
  'On a wall, use straight brackets where the wall is high and angled brackets where it is low or easy to climb; the strands start just above the wall top so there is no gap to crawl through.',
  'Keep strand spacing even, typically 100–150 mm, so a hand or body cannot pass between strands without touching a live and an earth wire.',
  'Use alternating live and earth strands on wall tops and in dry ground: the shock then passes between two strands and does not depend on the soil.',
  'Keep trees, creepers and grass clear of the strands. Each touching leaf leaks current and lowers the fence voltage.',
  'Put strainers at every corner, both sides of each gate and along long straight runs, so the wire stays tight and faults can be isolated.',
  'Take the pulse under gates in double-insulated cable in conduit, or use insulated gate handles where the strands must cross the opening.',
  'Site the energiser indoors or in a locked weatherproof box near the power and the earth field; the earth spikes go in moist ground, well away from the building and power earth.',
  'Split large perimeters into zones, so the keypad tells the guard which side was attacked and a fault on one side does not disarm the rest.',
  'Never run fence wire under or near overhead power lines, and keep it clear of telephone and data cables.',
];

export const CAMERA_POSITIONING: string[] = [
  'Plan the cameras around tasks: identify faces at gates and doors, watch fence lines and yards, record number plates at the vehicle gate.',
  'Mount cameras typically 2.5–4 m high: out of reach, but low enough to see faces rather than the tops of heads.',
  'Tilt down only as much as needed; a steep tilt shortens the view and leaves a blind zone under the camera.',
  'Do not point a camera at the sun, a bright gate light or a sky-line; use wide-dynamic-range cameras where the view has bright and dark areas.',
  'Cover each camera with another where you can, so a camera that is tampered with is itself recorded.',
  'Check the night view at commissioning: infrared reflects off eaves, walls and spider webs close to the lens.',
  'Choose the lens for the distance: a wide lens sees more but each person is smaller. The positioning tool shows how far each camera can detect, recognise and identify.',
  'Keep cameras on your own property and away from neighbours’ windows and compounds (Data Protection Act, 2019).',
  'Run cables in conduit, with each outdoor joint in a junction box, and fit surge protection on long or pole-mounted runs.',
];

export interface PowerOption {
  id: 'grid' | 'solar' | 'generator';
  title: string;
  intro: string;
  points: string[];
}

export const POWER_OPTIONS: PowerOption[] = [
  {
    id: 'grid',
    title: 'Mains power with battery backup',
    intro: 'Most sites: the energiser, recorder and switch run on mains through a protected circuit, with batteries to carry them through power cuts.',
    points: [
      'A dedicated circuit breaker and surge protector for the security equipment, so another fault in the building does not switch it off.',
      'Most security energisers have a built-in charger and backup battery; the recorder, switch and cameras go on a UPS.',
      'The backup power calculator sizes the battery for the hours you want to cover.',
    ],
  },
  {
    id: 'solar',
    title: 'Solar power',
    intro: 'For farms and remote sites, or to stop depending on mains: panels charge a battery bank that runs the security equipment day and night.',
    points: [
      'Solar panel → charge controller → battery. A 12 V energiser can run straight from the battery; the recorder and cameras run from an inverter or a DC PoE switch.',
      'Size the panel for the daily energy use and your site’s peak sun hours, and the battery for the nights and cloudy days you want to cover.',
      'Panels and long cables need surge protection and earthing; the fence earth stays separate from the solar earth.',
      'We design and install solar systems as a core service, so the security supply is engineered, not improvised.',
    ],
  },
  {
    id: 'generator',
    title: 'Generator standby',
    intro: 'Sites with a standby generator: the security circuit is fed through the changeover, and a UPS covers the seconds before the generator takes over.',
    points: [
      'Grid and generator meet at an automatic or manual changeover; the security equipment is a dedicated circuit on the generator side.',
      'Even an automatic changeover leaves a gap of several seconds. The UPS and the energiser battery ride through it, so recording never stops and the fence never drops.',
      'The generator, changeover, UPS and security system can all be on one maintenance contract with us.',
    ],
  },
];

export interface Step { title: string; text: string }

export const OPERATE_FENCE: Step[] = [
  { title: 'Arm and disarm', text: 'Enter your code on the keypad or app. Disarm before gardening near the fence or letting a technician work on it.' },
  { title: 'Read the fence voltage', text: 'The keypad shows the voltage on each zone. Note the reading on a good day; a steady fall means vegetation, a poor earth or a damaged insulator.' },
  { title: 'When the alarm sounds', text: 'Check the keypad for the zone, look at that side on the cameras first, and send the guard or call for response. Never go to the fence alone at night.' },
  { title: 'Silence and reset', text: 'Use your code to silence the siren. The alarm will sound again if the fault is still there: that is the fence telling you something is wrong.' },
  { title: 'Keep codes private', text: 'Change the default codes at handover, give each user their own code where the panel allows, and change codes when staff leave.' },
];

export const OPERATE_CCTV: Step[] = [
  { title: 'Live view', text: 'Watch all cameras on the monitor or phone app; double-click one to see it full-screen.' },
  { title: 'Playback', text: 'Pick the camera, date and time; use the timeline or motion search to jump to events.' },
  { title: 'Export evidence', text: 'Export the clip to a USB stick in the recorder’s format plus a common video format, and write down the camera and time. Do this quickly: the recorder overwrites old footage.' },
  { title: 'Check the time', text: 'Make sure the recorder’s date and time are right. Footage with the wrong time is weak evidence.' },
  { title: 'Users and passwords', text: 'Use a strong admin password, give staff their own limited accounts, and remove accounts that are no longer needed.' },
  { title: 'Look after the footage', text: 'Footage of people is personal data: show it only to those who need it and keep it only for your retention period.' },
];

export interface Fault { symptom: string; causes: string; check: string }

/** "check" lists only things a user can safely do without touching the fence or opening equipment. */
export const FENCE_FAULTS: Fault[] = [
  { symptom: 'Keypad shows low fence voltage', causes: 'Vegetation on the strands, a broken insulator, a strand touching a bracket, a loose joint or a dry earth.', check: 'Look along the fence from a distance for branches, creepers or sagging wire. Disarm before cutting back plants that are clear of the wire.' },
  { symptom: 'Alarm keeps going off, often at night or in wind', causes: 'Branches or creepers moving onto the wire, animals or birds, slack strands, a gate contact out of line.', check: 'Note the zone and the time, check the cameras for that side, and look for plants moving in the wind.' },
  { symptom: 'Energiser and keypad are dead', causes: 'Power off, circuit breaker tripped, socket switched off or backup battery flat after a long power cut.', check: 'Check the energiser’s circuit breaker and power light. If it trips again, leave it off and call us.' },
  { symptom: 'Clicking or snapping sound at one spot', causes: 'Current arcing at a cracked insulator, a poor joint or a strand nearly touching metal.', check: 'Note the place (it is often visible as sparks at night). Keep clear and call us.' },
  { symptom: 'Fence reads high but the shock is weak', causes: 'A poor earth: corroded clamps, too few spikes or very dry ground.', check: 'Nothing to do yourself; we measure and improve the earth.' },
  { symptom: 'Alarm when the gate opens', causes: 'The gate contact is part of the alarm, as designed.', check: 'Disarm that zone before opening the gate, or ask us to set the gate on its own zone.' },
];

export const CCTV_FAULTS: Fault[] = [
  { symptom: 'One camera shows “no video”', causes: 'A cable or connector fault, a failed PoE port or power supply, or a failed camera.', check: 'Check whether other cameras on the same switch work, and restart the recorder once.' },
  { symptom: 'All cameras are offline', causes: 'The recorder, switch or UPS has no power, or the switch has failed.', check: 'Check the power to the recorder cabinet and the UPS display.' },
  { symptom: 'Recorder says “HDD error” or is not recording', causes: 'A failed or full drive with overwrite off, or a recording schedule switched off.', check: 'Look at the recording indicator on screen; call us before footage is lost.' },
  { symptom: 'Night picture is white or hazy', causes: 'Infrared reflecting from a dirty dome, spider webs, eaves or a wall close to the lens.', check: 'Have the lens or dome cleaned; remove webs. If it continues, the camera needs re-aiming.' },
  { symptom: 'Cannot view on the phone', causes: 'Internet down at the site, a changed router or password, or the app logged out.', check: 'Check that the site internet works and log in to the app again.' },
  { symptom: 'Footage is overwritten too soon', causes: 'Drives too small for the number of cameras, the bitrate and the days you want to keep.', check: 'Use the storage calculator, then ask us about bigger drives or lower bitrates.' },
  { symptom: 'Picture is blurred', causes: 'A dirty or wet lens, condensation inside, or the focus has moved.', check: 'Clean the lens gently; if it is inside the housing, call us.' },
];

export const MAINTENANCE: Array<{ when: string; tasks: string }> = [
  { when: 'Weekly', tasks: 'Walk or view the fence line for plants and damage; check that every camera shows a picture and the recorder is recording.' },
  { when: 'Monthly', tasks: 'Write down the fence voltage on each zone; play back a recording from each camera; test the siren and the phone alerts.' },
  { when: 'Every 3 months', tasks: 'Technician visit: fence and earth readings, wire tension, insulators, camera cleaning and aiming, battery and drive health.' },
  { when: 'Yearly', tasks: 'Backup battery test under load and replacement when worn, recorder firmware, password review, camera plan review for changes on site.' },
];

export const HUB_FAQ: Array<{ q: string; a: string }> = [
  { q: 'Can an electric fence run on solar only?', a: 'Yes. A 12 V energiser runs from a battery charged by a solar panel through a charge controller. The panel and battery are sized for the energiser’s consumption, your site’s sun and the cloudy days you want to cover.' },
  { q: 'Does rain or long grass short out the fence?', a: 'Wet vegetation touching the strands leaks current and lowers the voltage, and the alarm may sound. Rain on a clean fence does not. Keeping plants clear is the main maintenance task.' },
  { q: 'Can I add cameras or extend the fence later?', a: 'Yes, if it is planned: a recorder with spare channels and drive bays, a switch with spare ports, and an energiser rated above the first fence length. Tell us about future plans at the survey.' },
  { q: 'Can the fence and cameras work together?', a: 'Yes. A fence alarm can call up the camera on that zone, and both can send alerts to the same phones and guard house.' },
  { q: 'What happens in a lightning storm?', a: 'Lightning diverters, surge protectors and a good earth give a surge an easy path to the ground. They reduce the risk; nothing removes it completely, so storm checks are part of maintenance.' },
  { q: 'Can razor wire stay on the wall with an electric fence?', a: 'Razor wire must not touch the electric fence strands. Where both are wanted we design the layout so they are kept apart, or replace the razor wire.' },
  { q: 'Do you install everything in one job?', a: 'Yes: fence, cameras, cabling, power backup and earthing, under one written quotation and one maintenance contract.' },
  { q: 'How long does an installation take?', a: 'It depends on the perimeter, the number of cameras and the cabling routes. The written quotation after the survey gives the programme for your site.' },
];

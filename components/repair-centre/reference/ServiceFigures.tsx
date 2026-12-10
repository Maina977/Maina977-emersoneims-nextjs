/**
 * Illustrations for service, maintenance-hub and pricing pages (2026-12-10, page-depth batch 3). Server components,
 * inline SVG with a <title> and caption. Schematic, not to scale.
 */
import { Fig, B, L, T, AC, DC, BYP, PE, TXT, SUB, BOX, EDGE, WARN } from './Figures';

/* Air conditioning: vapour-compression refrigeration cycle. */
export function RefrigerationCycle() {
  const id = 'fig-refrigeration-cycle';
  return (
    <Fig id={id} w={900} h={360} title="How an air conditioner moves heat: the refrigeration cycle"
      caption="The compressor raises the refrigerant's pressure and temperature. In the outdoor condenser the hot gas gives its heat to the outside air and condenses to liquid. The expansion device drops the pressure so the liquid boils at a low temperature in the indoor evaporator, absorbing heat from the room air blown across it. The low-pressure gas returns to the compressor. An inverter unit varies the compressor speed to match the load instead of switching on and off. Low cooling with ice on the pipes, high head pressure or a running compressor that does not cool each point to a different part of this loop.">
      <rect x={20} y={40} width={300} height={280} rx={10} fill="none" stroke={AC} strokeDasharray="6 4" /><T x={170} y={32} t="Indoor unit (room)" c={AC} fs={13} a="middle" b />
      <rect x={580} y={40} width={300} height={280} rx={10} fill="none" stroke={WARN} strokeDasharray="6 4" /><T x={730} y={32} t="Outdoor unit" c={WARN} fs={13} a="middle" b />
      <B x={70} y={130} w={200} h={90} t="Evaporator" s="absorbs heat from room air" c={AC} />
      <B x={630} y={70} w={200} h={70} t="Condenser" s="rejects heat outdoors" c={WARN} />
      <B x={630} y={230} w={200} h={70} t="Compressor" s="raises pressure" c={DC} />
      <B x={380} y={60} w={140} h={60} t="Expansion device" s="pressure drop" fs={12} />
      <L id={id} p={[[630, 105], [520, 90]]} k="dc" /><T x={575} y={122} t="high-pressure liquid" fs={11} a="middle" />
      <L id={id} p={[[380, 90], [270, 150]]} k="ac" /><T x={340} y={150} t="cold, low-pressure liquid" fs={11} a="middle" />
      <L id={id} p={[[270, 200], [630, 265]]} k="ac" /><T x={450} y={252} t="low-pressure gas (suction line)" fs={11} a="middle" />
      <L id={id} p={[[730, 230], [730, 140]]} k="dc" /><T x={740} y={190} t="hot high-pressure gas" fs={11} />
    </Fig>
  );
}

/* Boreholes: construction cross-section. */
export function BoreholeSection() {
  const id = 'fig-borehole-section';
  return (
    <Fig id={id} w={900} h={460} title="Cross-section of a finished borehole"
      caption="Plain casing lines the hole through the upper ground; slotted screen is set against the water-bearing layers (aquifer), with a graded gravel pack between the screen and the hole wall to hold back fine material. A cement or bentonite sanitary seal around the top of the casing stops surface water running down the outside. The pump hangs on its rising main below the dynamic (pumping) water level, which sits lower than the rest (static) level by the drawdown measured in the test-pumping. Depth, screen position and pump setting come from the drilling log and the pumping test for that hole; in Kenya, drilling and abstraction need Water Resources Authority (WRA) approval.">
      <rect x={0} y={60} width={900} height={400} fill="#1c1917" />
      <rect x={0} y={60} width={900} height={90} fill="#292524" /><T x={20} y={110} t="soil and weathered rock" fs={12} />
      <rect x={0} y={300} width={900} height={110} fill="#0c4a6e" opacity={0.55} /><T x={20} y={360} t="aquifer (water-bearing layer)" c={AC} fs={12} b />
      <rect x={400} y={50} width={100} height={400} fill="#0b1220" />
      <rect x={380} y={60} width={20} height={70} fill="#78716c" /><rect x={500} y={60} width={20} height={70} fill="#78716c" /><T x={530} y={96} t="sanitary seal (grout)" fs={11} />
      <rect x={410} y={50} width={10} height={250} fill={EDGE} /><rect x={480} y={50} width={10} height={250} fill={EDGE} /><T x={530} y={200} t="plain casing" fs={11} />
      {Array.from({ length: 10 }).map((_, i) => <g key={i}><rect x={410} y={300 + i * 12} width={10} height={6} fill={EDGE} /><rect x={480} y={300 + i * 12} width={10} height={6} fill={EDGE} /></g>)}
      <T x={530} y={340} t="slotted screen" fs={11} />
      {Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={402 + (i % 2) * 94 + (i % 3)} cy={302 + Math.floor(i / 2) * 6} r={2.2} fill="#a8a29e" />)}
      <T x={530} y={380} t="gravel pack" fs={11} />
      <line x1={420} y1={230} x2={480} y2={230} stroke={AC} strokeWidth={2} /><T x={300} y={234} t="static water level" c={AC} fs={11} a="end" />
      <line x1={420} y1={262} x2={480} y2={262} stroke={AC} strokeWidth={2} strokeDasharray="5 3" /><T x={300} y={266} t="pumping (dynamic) level" c={AC} fs={11} a="end" />
      <line x1={310} y1={230} x2={310} y2={262} stroke={SUB} /><T x={316} y={250} t="drawdown" fs={10} />
      <line x1={450} y1={40} x2={450} y2={330} stroke={DC} strokeWidth={4} /><T x={600} y={30} t="rising main to tank" c={DC} fs={11} />
      <rect x={437} y={330} width={26} height={60} rx={4} fill={DC} /><T x={530} y={420} t="submersible pump below the pumping level" fs={11} />
      <rect x={380} y={34} width={140} height={16} rx={3} fill={BOX} stroke={EDGE} /><T x={300} y={46} t="headworks + cap" fs={11} a="end" />
    </Fig>
  );
}

/* Incinerators: two-chamber design. */
export function IncineratorChambers() {
  const id = 'fig-incinerator';
  return (
    <Fig id={id} w={900} h={340} title="How a two-chamber incinerator burns waste cleanly"
      caption="Waste burns in the primary chamber with controlled air. The gases it gives off pass to the secondary chamber, where a burner and added air hold them at high temperature long enough to burn out completely before they reach the stack. For comparison, the EU Industrial Emissions Directive (2010/75/EU) requires combustion gases to reach at least 850 °C for at least two seconds, and 1100 °C where waste contains more than 1 % halogenated organic substances. In Kenya, incinerators are licensed and their emissions regulated by NEMA; the operating limits for a particular unit come from its licence and the maker's design.">
      <B x={30} y={110} w={140} h={60} t="Waste loading" s="door / ram" fs={12} />
      <L id={id} p={[[170, 140], [210, 140]]} k="dc" />
      <rect x={210} y={70} width={240} height={200} rx={10} fill={BOX} stroke={DC} strokeWidth={2} /><T x={330} y={100} t="Primary chamber" c={TXT} fs={14} a="middle" b /><T x={330} y={120} t="waste burns, controlled air" fs={11} a="middle" />
      <path d="M270 240 q15 -40 30 0 q15 -40 30 0 q15 -40 30 0 q15 -40 30 0" fill="none" stroke={WARN} strokeWidth={3} />
      <B x={240} y={280} w={180} h={40} t="Ash removal" fs={12} />
      <L id={id} p={[[450, 130], [500, 130]]} k="sg" /><T x={475} y={118} t="gases" fs={11} a="middle" />
      <rect x={500} y={70} width={220} height={200} rx={10} fill={BOX} stroke={WARN} strokeWidth={2} /><T x={610} y={100} t="Secondary chamber" c={TXT} fs={14} a="middle" b /><T x={610} y={120} t="high temperature + residence time" fs={11} a="middle" />
      <B x={530} y={200} w={160} h={44} t="Burner + secondary air" fs={11} c={WARN} />
      <rect x={760} y={20} width={50} height={250} fill={BOX} stroke={EDGE} /><T x={785} y={290} t="Stack" fs={12} a="middle" />
      <L id={id} p={[[720, 140], [760, 140]]} k="sg" />
      <L id={id} p={[[785, 20], [785, 4]]} k="sg" />
    </Fig>
  );
}

/* Plumbing / water supply: tank, booster pump and pressure vessel. */
export function WaterSupply() {
  const id = 'fig-water-supply';
  return (
    <Fig id={id} w={900} h={300} title="A building water supply with storage and a booster set"
      caption="Water from the utility main or a borehole fills a storage tank through a float valve. A booster pump draws from the tank through an isolating valve and strainer and pushes through a non-return valve into a pressure vessel, which stores a little water under pressure so the pump does not start for every tap. A pressure switch (or a variable-speed controller) starts the pump when pressure falls and stops it when it is restored. Frequent short starts usually mean the vessel's air charge has been lost.">
      <B x={10} y={110} w={120} h={60} t="Main / borehole" c={AC} fs={12} />
      <L id={id} p={[[130, 140], [170, 140]]} />
      <rect x={170} y={70} width={150} height={160} rx={8} fill={BOX} stroke={AC} strokeWidth={2} /><rect x={172} y={140} width={146} height={88} fill={AC} opacity={0.3} /><T x={245} y={100} t="Storage tank" c={TXT} fs={13} a="middle" b /><T x={245} y={120} t="float valve" fs={11} a="middle" />
      <L id={id} p={[[320, 210], [370, 210]]} />
      <B x={370} y={185} w={90} h={50} t="Valve +" s="strainer" fs={11} />
      <L id={id} p={[[460, 210], [500, 210]]} />
      <B x={500} y={180} w={110} h={60} t="Booster pump" c={DC} fs={12} />
      <L id={id} p={[[610, 210], [650, 210]]} />
      <B x={650} y={185} w={80} h={50} t="NRV" s="non-return" fs={11} />
      <L id={id} p={[[730, 210], [770, 210], [770, 150]]} />
      <rect x={740} y={60} width={60} height={90} rx={28} fill={BOX} stroke={BYP} strokeWidth={2} /><T x={770} y={110} t="vessel" fs={11} a="middle" />
      <L id={id} p={[[800, 100], [880, 100]]} k="byp" /><T x={840} y={90} t="to taps" fs={11} a="middle" />
      <B x={500} y={70} w={150} h={50} t="Pressure switch" s="or VSD control" fs={11} />
      <L id={id} p={[[575, 120], [575, 180]]} k="sg" dash="4 3" />
      <L id={id} p={[[650, 95], [740, 95]]} k="sg" dash="4 3" end={false} />
    </Fig>
  );
}

/* CCTV: IP system layout. */
export function CctvLayout() {
  const id = 'fig-cctv-layout';
  return (
    <Fig id={id} w={900} h={320} title="An IP CCTV system from camera to screen"
      caption="IP cameras connect by network cable to a PoE (Power over Ethernet) switch, which carries both data and power to each camera: IEEE 802.3af supplies up to 15.4 W per port and 802.3at up to 30 W, so check each camera's draw, especially with infrared or heaters. A single Ethernet cable run is limited to 100 m. The network video recorder (NVR) records to hard drives sized for the number of cameras, resolution and days kept; a router gives secure remote viewing. A UPS keeps recording through power cuts.">
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={20} y={30 + i * 66} width={70} height={36} rx={6} fill={BOX} stroke={AC} /><circle cx={92} cy={48 + i * 66} r={9} fill={BOX} stroke={AC} strokeWidth={2} />
          <T x={55} y={53 + i * 66} t={`Cam ${i + 1}`} fs={11} a="middle" />
          <L id={id} p={[[101, 48 + i * 66], [300, 160]]} k="sg" />
        </g>
      ))}
      <T x={200} y={300} t="Cat6 data + power, max 100 m per run" fs={11} a="middle" />
      <B x={300} y={130} w={140} h={60} t="PoE switch" s="802.3af / at" />
      <L id={id} p={[[440, 160], [500, 160]]} k="sg" />
      <B x={500} y={120} w={150} h={80} t="NVR" s="recorder + hard drives" c={BYP} />
      <L id={id} p={[[650, 140], [720, 100]]} k="sg" /><B x={720} y={70} w={150} h={50} t="Monitor" fs={12} />
      <L id={id} p={[[650, 180], [720, 220]]} k="sg" /><B x={720} y={200} w={150} h={50} t="Router" s="remote viewing" fs={12} />
      <B x={500} y={250} w={150} h={46} t="UPS" s="rides through outages" c={DC} fs={11} />
      <L id={id} p={[[575, 250], [575, 200]]} k="dc" />
    </Fig>
  );
}

/* Electric fencing: energiser and earth return. */
export function FenceLayout() {
  const id = 'fig-electric-fence';
  return (
    <Fig id={id} w={900} h={320} title="How an electric fence works: pulse out, return through earth"
      caption="The energiser sends a short high-voltage pulse along the live wires, which are held off the posts by insulators. Anyone touching a live wire completes the circuit to the earth wires or the ground, and through the earth spikes back to the energiser's earth terminal, receiving a sharp but limited shock. A weak earth system is the commonest cause of a fence that reads high voltage but gives little shock. Energisers are built to IEC 60335-2-76, which also requires warning signs along the fence; perimeter alarm energisers raise an alarm when a wire is cut or shorted.">
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={140 + i * 170} y={50} width={12} height={200} fill={EDGE} />)}
      {[70, 110, 150, 190].map((y, k) => <line key={y} x1={146} y1={y} x2={826} y2={y} stroke={k % 2 ? PE : WARN} strokeWidth={2.6} />)}
      <T x={840} y={74} t="live" c={WARN} fs={11} /><T x={840} y={114} t="earth" c={PE} fs={11} /><T x={840} y={154} t="live" c={WARN} fs={11} /><T x={840} y={194} t="earth" c={PE} fs={11} />
      <B x={10} y={90} w={110} h={70} t="Energiser" s="IEC 60335-2-76" c={WARN} fs={12} />
      <L id={id} p={[[120, 110], [146, 70]]} k="dc" end={false} />
      <L id={id} p={[[65, 160], [65, 270]]} k="pe" end={false} /><polyline points="146,110 132,110 132,240 65,240" fill="none" stroke={PE} strokeWidth={2.6} /><line x1={132} y1={190} x2={146} y2={190} stroke={PE} strokeWidth={2.6} /><L id={id} p={[[120, 140], [146, 150]]} k="dc" end={false} />
      {[0, 1, 2].map((i) => <g key={i}><line x1={40 + i * 25} y1={270} x2={40 + i * 25} y2={305} stroke={PE} strokeWidth={4} /></g>)}
      <line x1={40} y1={270} x2={90} y2={270} stroke={PE} strokeWidth={2} /><T x={100} y={296} t="earth spikes" c={PE} fs={11} />
      <rect x={450} y={210} width={90} height={30} rx={4} fill={BOX} stroke={WARN} /><T x={495} y={230} t="WARNING sign" c={WARN} fs={10} a="middle" b />
    </Fig>
  );
}


/**
 * IFC quantity reader (Building Suite Pro stage 2). A hand-written IFC4 file with millimetre lengths and known base
 * quantities; every expected value is worked by hand beside it.
 */
import { describe, it, expect } from 'vitest';
import { readIfc, groupIfc, decodeStepString, IfcError } from '@/lib/qs/ifc';

const IFC = `ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('ViewDefinition [ReferenceView]'),'2;1');
FILE_NAME('test.ifc','2026-12-11T00:00:00',(''),(''),'','','');
FILE_SCHEMA(('IFC4'));
ENDSEC;
DATA;
#1=IFCPROJECT('0001',$,'Test House; Kiambu',$,$,$,$,(#10),#20);
#20=IFCUNITASSIGNMENT((#21,#22,#23));
#21=IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.);
#22=IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.);
#23=IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.);
#30=IFCBUILDINGSTOREY('s1',$,'Ground Floor',$,$,$,$,$,.ELEMENT.,0.);
#40=IFCWALLSTANDARDCASE('w1',$,'Wall 200 block',$,$,$,$,'W-01',$);
#41=IFCWALL('w2',$,'Wall 200 block',$,$,$,$,'W-02',$);
#42=IFCSLAB('sl1',$,'Slab 150',$,$,$,$,'S-01',.FLOOR.);
#43=IFCDOOR('d1',$,'Door 900',$,$,$,$,'D-01',2100.,900.,$,$,$);
#50=IFCRELCONTAINEDINSPATIALSTRUCTURE('r1',$,$,$,(#40,#41,#42,#43),#30);
#60=IFCMATERIAL('Concrete block',$,$);
#61=IFCMATERIAL('Concrete C25/30',$,$);
#62=IFCRELASSOCIATESMATERIAL('r2',$,$,$,(#40,#41),#60);
#63=IFCRELASSOCIATESMATERIAL('r3',$,$,$,(#42),#61);
#70=IFCQUANTITYLENGTH('Length',$,$,5000.,$);
#71=IFCQUANTITYAREA('NetSideArea',$,$,13.5,$);
#72=IFCQUANTITYVOLUME('NetVolume',$,$,2.7,$);
#73=IFCELEMENTQUANTITY('q1',$,'Qto_WallBaseQuantities',$,$,(#70,#71,#72));
#74=IFCRELDEFINESBYPROPERTIES('r4',$,$,$,(#40),#73);
#75=IFCQUANTITYLENGTH('Length',$,$,3000.,$);
#76=IFCQUANTITYAREA('NetSideArea',$,$,7.5,$);
#77=IFCQUANTITYVOLUME('NetVolume',$,$,1.5,$);
#78=IFCELEMENTQUANTITY('q2',$,'Qto_WallBaseQuantities',$,$,(#75,#76,#77));
#79=IFCRELDEFINESBYPROPERTIES('r5',$,$,$,(#41),#78);
#80=IFCQUANTITYAREA('NetArea',$,$,40.,$);
#81=IFCQUANTITYVOLUME('NetVolume',$,$,6.,$);
#82=IFCELEMENTQUANTITY('q3',$,'Qto_SlabBaseQuantities',$,$,(#80,#81));
#83=IFCRELDEFINESBYPROPERTIES('r6',$,$,$,(#42),#82);
ENDSEC;
END-ISO-10303-21;
`;

describe('IFC reader', () => {
  const m = readIfc(IFC);
  it('reads schema, project name (with a ; inside the string) and units', () => {
    expect(m.schema).toBe('IFC4');
    expect(m.project).toBe('Test House; Kiambu');
    expect(m.units.metresPerLength).toBeCloseTo(0.001, 15);
  });
  it('lists elements with storey, material and quantities converted to metres', () => {
    expect(m.elements.map((e) => e.ifcClass)).toEqual(['IfcDoor', 'IfcSlab', 'IfcWall', 'IfcWall']);
    const w1 = m.elements.find((e) => e.tag === 'W-01')!;
    expect(w1.storey).toBe('Ground Floor');
    expect(w1.material).toBe('Concrete block');
    expect(w1.quantities.find((q) => q.name === 'Length')!.value).toBeCloseTo(5, 12); // 5,000 mm
    expect(w1.quantities.find((q) => q.name === 'NetSideArea')).toMatchObject({ value: 13.5, unit: 'm²' });
  });
  it('flags the door with no exported quantities and says how to export them', () => {
    expect(m.withoutQuantities).toBe(1);
    expect(m.warnings.join(' ')).toMatch(/Export base quantities/);
  });
  it('groups by class, storey and material: walls 8 m, 21 m², 4.2 m³', () => {
    const walls = groupIfc(m.elements).find((r) => r.ifcClass === 'IfcWall')!;
    expect(walls.count).toBe(2);
    const t = (n: string) => walls.totals.find((x) => x.name === n)!;
    expect(t('Length').value).toBeCloseTo(8, 12); // 5 + 3
    expect(t('NetSideArea').value).toBeCloseTo(21, 12); // 13.5 + 7.5
    expect(t('NetVolume').value).toBeCloseTo(4.2, 12); // 2.7 + 1.5
    expect(t('NetVolume').elements).toBe(2);
    const slab = groupIfc(m.elements).find((r) => r.ifcClass === 'IfcSlab')!;
    expect(slab.material).toBe('Concrete C25/30');
    expect(slab.totals.find((x) => x.name === 'NetVolume')!.value).toBe(6);
  });
  it('sizes of single elements are never added (real-model finding 2026-12-11: three 0.2 m walls showed "Width 0.6 m")', () => {
    const E = (id: number, cls: string, q: Array<[string, number, 'm' | 'm²']>) => ({ id, ifcClass: cls, name: '', tag: '', storey: 'S', material: 'M', quantities: q.map(([name, value, unit]) => ({ set: 'Qto', name, kind: (unit === 'm' ? 'length' : 'area') as 'length' | 'area', value, unit })) });
    const rows = groupIfc([
      E(1, 'IfcWall', [['Length', 5, 'm'], ['Width', 0.2, 'm'], ['Height', 3, 'm']]),
      E(2, 'IfcWall', [['Length', 3, 'm'], ['Width', 0.2, 'm'], ['Height', 2.7, 'm']]),
      E(3, 'IfcSlab', [['Length', 6, 'm'], ['Width', 4, 'm'], ['NetArea', 24, 'm²']]),
      E(4, 'IfcSlab', [['Length', 5, 'm'], ['Width', 4, 'm'], ['NetArea', 20, 'm²']]),
    ]);
    const w = rows.find((r) => r.ifcClass === 'IfcWall')!.totals, sl = rows.find((r) => r.ifcClass === 'IfcSlab')!.totals;
    const g = (ts: typeof w, n: string) => ts.find((x) => x.name === n)!;
    expect(g(w, 'Length')).toMatchObject({ mode: 'sum', value: 8 }); // wall runs add: 5 + 3
    expect(g(w, 'Width')).toMatchObject({ mode: 'each', value: 0.2, min: 0.2, max: 0.2 }); // each 0.2 m, not 0.4
    expect(g(w, 'Height')).toMatchObject({ mode: 'each', min: 2.7, max: 3 });
    expect(g(sl, 'Length')).toMatchObject({ mode: 'each', min: 5, max: 6 }); // a slab's length is a size
    expect(g(sl, 'NetArea')).toMatchObject({ mode: 'sum', value: 44 });
  });
  it('converts feet through a conversion-based unit: 10 ft = 3.048 m', () => {
    const ft = IFC
      .replace('#21=IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.);', "#21=IFCCONVERSIONBASEDUNIT(#24,.LENGTHUNIT.,'FOOT',#25);\n#24=IFCDIMENSIONALEXPONENTS(1,0,0,0,0,0,0);\n#25=IFCMEASUREWITHUNIT(IFCLENGTHMEASURE(0.3048),#26);\n#26=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);")
      .replace("IFCQUANTITYLENGTH('Length',$,$,5000.,$)", "IFCQUANTITYLENGTH('Length',$,$,10.,$)");
    const w1 = readIfc(ft).elements.find((e) => e.tag === 'W-01')!;
    expect(w1.quantities.find((q) => q.name === 'Length')!.value).toBeCloseTo(3.048, 12);
  });
  it('decodes STEP string escapes', () => {
    expect(decodeStepString("O''Brien")).toBe("O'Brien");
    expect(decodeStepString('\\X2\\00E9\\X0\\t\\X2\\00E9\\X0\\')).toBe('été');
  });
  it('refuses IFC-XML and non-IFC files', () => {
    expect(() => readIfc('<?xml version="1.0"?><ifcXML/>')).toThrow(IfcError);
    expect(() => readIfc('PK\u0003\u0004')).toThrow(/ISO-10303-21/);
  });
});

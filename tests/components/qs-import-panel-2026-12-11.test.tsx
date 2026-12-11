/**
 * Import panel (Building Suite Pro stage 2): a schedule and an IFC model become bill items with their source,
 * and the bill uses the imported quantity.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ImportPanel from '@/components/qs/ImportPanel';
import { draftBoqItems, type ItemDraft } from '@/lib/qs/project';

const file = (name: string, text: string) => new File([text], name, { type: 'text/plain' });

describe('ImportPanel', () => {
  it('CSV schedule → items with row sources; refused rows listed', async () => {
    const onAdd = vi.fn();
    render(<ImportPanel existingCodes={['A']} onAdd={onAdd} />);
    fireEvent.change(screen.getByLabelText(/Model or schedule file/), { target: { files: [file('doors.csv', 'Ref,Description,Unit,Qty\nA,Door 900,No,6\nB,Window,No,x\n')] } });
    await screen.findByText('Door 900');
    expect(screen.getByText(/row 3 \(quantity "x" is not a number\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Add 1 line/ }));
    const items = onAdd.mock.calls[0][0] as ItemDraft[];
    expect(items).toHaveLength(1);
    expect(items[0].code).toBe('S1'); // "A" is already used in the bill
    expect(items[0].imported).toMatchObject({ unit: 'No', value: 6 });
    expect(items[0].imported!.source).toMatch(/^doors\.csv \(SHA-256 [0-9a-f]{12}…\), doors\.csv, row 2$/);
    const [b] = draftBoqItems(items, new Map());
    expect(b.scheduledQuantity).toEqual({ value: 6, source: items[0].imported!.source });
    expect(b.unit).toBe('No');
  });

  it('IFC model → ticked totals become items', async () => {
    const ifc = `ISO-10303-21;\nHEADER;\nFILE_SCHEMA(('IFC4'));\nENDSEC;\nDATA;\n#1=IFCPROJECT('p',$,'P',$,$,$,$,$,#2);\n#2=IFCUNITASSIGNMENT((#3));\n#3=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);\n#10=IFCSLAB('s',$,'Slab',$,$,$,$,'S1',.FLOOR.);\n#11=IFCQUANTITYVOLUME('NetVolume',$,$,12.5,$);\n#12=IFCELEMENTQUANTITY('q',$,'Qto_SlabBaseQuantities',$,$,(#11));\n#13=IFCRELDEFINESBYPROPERTIES('r',$,$,$,(#10),#12);\nENDSEC;\nEND-ISO-10303-21;\n`;
    const onAdd = vi.fn();
    render(<ImportPanel existingCodes={[]} onAdd={onAdd} />);
    fireEvent.change(screen.getByLabelText(/Model or schedule file/), { target: { files: [file('house.ifc', ifc)] } });
    const box = await screen.findByLabelText('Add IfcSlab NetVolume');
    fireEvent.click(box);
    fireEvent.click(screen.getByRole('button', { name: /Add ticked quantities/ }));
    await waitFor(() => expect(onAdd).toHaveBeenCalled());
    const [it0] = onAdd.mock.calls[0][0] as ItemDraft[];
    expect(it0.imported).toMatchObject({ unit: 'm³', value: 12.5 });
    expect(it0.imported!.source).toMatch(/IFC Qto_SlabBaseQuantities\.NetVolume, sum of 1 IfcSlab element$/);
  });
});

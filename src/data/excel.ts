/**
 * EXCEL EXPORT (spec section 4)
 * -----------------------------
 * One standard "Download Excel model": a workbook with live formulas, so
 * people can model offline. It follows the same banker layout as the other
 * published models (SaaS operating model, AWS cloud cost model):
 *   - Cover: what the model is, conventions (colour key) and contents;
 *   - Summary: one line per project, linked to each project's sheet;
 *   - one sheet per project: WACC and mid-year discounting are inputs at the
 *     top; units, price, margin and costs are blue-on-yellow inputs; revenue,
 *     COGS, cash flow, discount factors, present values, NPV, discounted ROI
 *     and IRR are Excel formulas that recalculate.
 * Every tab: gridlines off, spacer column A, Georgia title in row 2, subtitle
 * in row 3, colour key in row 4, navy header band with a gold rule, light
 * section bands, frozen panes, landscape print one page wide.
 *
 * The workbook is built with ExcelJS, loaded only when someone downloads,
 * so the app itself stays small and quick to open.
 */
import type { Cell, Workbook, Worksheet } from 'exceljs';
import { yearLabel } from './access';
import { computeRoi, type RoiResult } from './roi';
import { hireCostsForModel } from './resourcing';
import { unitCostOf } from './unitcost';
import type { Assumptions, ProposedHire, Project, RoiModel, RevenuePlan, SeedData, UnitCostItem } from './types';

/** Everything the export needs from the app's state. */
export interface ExportState {
  data: SeedData;
  roiModels: Record<string, RoiModel>;
  revenuePlans: Record<string, RevenuePlan>;
  unitCosts: UnitCostItem[];
  hires: ProposedHire[];
  includePendingHires: boolean;
  assumptions: Assumptions;
  /** How far department rates have moved for a project (1 = unchanged). */
  rateIndex?: (projectId: string) => number;
}

type EffectiveModel = (state: ExportState, projectId: string) => RoiModel | undefined;

// Shared banker style (same colours and formats as the other published models).
const NAVY = 'FF0B2545';
const GOLD = 'FFA8854A';
const GREY = 'FF64748B';
const BLUE = 'FF0000FF';
const INPUT_FILL = 'FFFFF2CC';
const LINK_GREEN = 'FF006100';
const SECTION_FILL = 'FFE9EDF3';
const HYPERLINK = 'FF1F4E79';
const KEY_EDGE = 'FFC9D1DD';

const MONEY = '#,##0_);(#,##0);"–"_)';
const PRICE = '#,##0.00_);(#,##0.00);"–"_)';
const PCT = '0.0%_);(0.0%);"–"_)';
const FACTOR = '0.000_)';
const UNITS = '#,##0_);(#,##0);"–"_)';

type Style = 'calc' | 'input' | 'link' | 'sub' | 'key' | 'muted' | 'label' | 'title' | 'subtitle';

const solid = (argb: string) => ({ type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb } });

function applyStyle(cell: Cell, style: Style = 'calc') {
  const base = { name: 'Arial', size: 10 };
  switch (style) {
    case 'input':
      cell.font = { ...base, color: { argb: BLUE } };
      cell.fill = solid(INPUT_FILL);
      break;
    case 'link':
      cell.font = { ...base, color: { argb: LINK_GREEN } };
      break;
    case 'sub':
      cell.font = { ...base, bold: true };
      cell.border = { top: { style: 'thin', color: { argb: NAVY } } };
      break;
    case 'key':
      cell.font = { ...base, bold: true, color: { argb: NAVY } };
      cell.border = { top: { style: 'thin', color: { argb: NAVY } }, bottom: { style: 'double', color: { argb: NAVY } } };
      break;
    case 'muted':
      cell.font = { ...base, size: 9, italic: true, color: { argb: GREY } };
      break;
    case 'title':
      cell.font = { name: 'Georgia', size: 14, bold: true, color: { argb: NAVY } };
      break;
    case 'subtitle':
      cell.font = { name: 'Arial', size: 9, italic: true, color: { argb: GREY } };
      break;
    default:
      cell.font = base;
  }
}

/** New tab with the shared frame: spacer column A, title row 2, subtitle row 3, print setup. */
function addSheet(wb: Workbook, name: string, title: string, subtitle: string): Worksheet {
  const ws = wb.addWorksheet(name, {
    views: [{ showGridLines: false }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1 },
  });
  ws.properties.defaultRowHeight = 15;
  ws.getColumn(1).width = 2;
  ws.getColumn(2).width = 40;
  const t = ws.getCell('B2');
  t.value = title;
  applyStyle(t, 'title');
  ws.getRow(2).height = 22;
  const st = ws.getCell('B3');
  st.value = subtitle;
  applyStyle(st, 'subtitle');
  return ws;
}

/** Bold navy label on a light band across columns B..last, with a 6pt spacer row above. */
function sectionBand(ws: Worksheet, row: number, title: string, last: number) {
  ws.getRow(row - 1).height = 6;
  for (let c = 2; c <= last; c++) {
    const x = ws.getCell(row, c);
    x.fill = solid(SECTION_FILL);
    x.border = { bottom: { style: 'thin', color: { argb: NAVY } } };
  }
  const b = ws.getCell(row, 2);
  b.value = title;
  b.font = { name: 'Arial', size: 10, bold: true, color: { argb: NAVY } };
  b.alignment = { vertical: 'middle' };
  ws.getRow(row).height = 18;
}

/** Navy column-header band with white bold text and a gold rule. Numbers right, text centred. */
function headerBand(ws: Worksheet, row: number, heads: string[], numericFrom: number) {
  heads.forEach((h, i) => {
    const c = ws.getCell(row, 2 + i);
    c.value = h;
    c.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = solid(NAVY);
    c.border = { bottom: { style: 'medium', color: { argb: GOLD } } };
    c.alignment = { vertical: 'middle', horizontal: i === 0 ? 'left' : 2 + i >= numericFrom ? 'right' : 'center' };
  });
  ws.getRow(row).height = 20;
}

/** Colour key in row 4: small boxed swatches. */
function addKey(ws: Worksheet, startCol: number, withLink: boolean) {
  const edge = { style: 'thin' as const, color: { argb: KEY_EDGE } };
  const items: [string, (x: Cell) => void][] = [
    ['Key:', (x) => { x.font = { name: 'Arial', size: 8, bold: true, color: { argb: GREY } }; x.alignment = { horizontal: 'right', vertical: 'middle' }; }],
    ['Input', (x) => { x.font = { name: 'Arial', size: 8, color: { argb: BLUE } }; x.fill = solid(INPUT_FILL); }],
    ['Formula', (x) => { x.font = { name: 'Arial', size: 8, color: { argb: 'FF000000' } }; }],
    ...(withLink ? [['Link', (x: Cell) => { x.font = { name: 'Arial', size: 8, color: { argb: LINK_GREEN } }; }] as [string, (x: Cell) => void]] : []),
    ['Key total', (x) => { x.font = { name: 'Arial', size: 8, bold: true, color: { argb: NAVY } }; }],
  ];
  items.forEach(([label, style], i) => {
    const cell = ws.getCell(4, startCol + i);
    cell.value = label;
    style(cell);
    if (i > 0) {
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = { top: edge, bottom: edge, left: edge, right: edge };
    }
  });
}

/** 1 → A, 2 → B, … 27 → AA. */
export function col(n: number): string {
  let s = '';
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** Excel sheet names: max 31 characters, no [ ] : * ? / \ , and unique. */
function sheetName(name: string, used: Set<string>): string {
  const base = name.replace(/[[\]:*?/\\]/g, '').slice(0, 31) || 'Project';
  let out = base;
  for (let i = 2; used.has(out.toLowerCase()); i++) out = `${base.slice(0, 28)} ${i}`;
  used.add(out.toLowerCase());
  return out;
}

const quoteSheet = (name: string) => `'${name.replace(/'/g, "''")}'`;

// Row numbers on each project sheet, so the formulas read clearly.
const R = {
  secAssump: 6,
  wacc: 7,
  midYear: 8,
  header: 10,
  t: 11,
  secRevenue: 13,
  units: 14,
  price: 15,
  revenue: 16,
  margin: 17,
  cogs: 18,
  grossProfit: 19,
  secCosts: 21,
  savings: 22,
  rd: 23,
  hires: 24,
  opex: 25,
  secCash: 27,
  ncf: 28,
  df: 29,
  pv: 30,
  cumPv: 31,
  secResults: 33,
  npv: 34,
  pvCosts: 35,
  roi: 36,
  irr: 37,
  notes: 39,
};

interface SheetRef {
  project: Project;
  sheet: string;
  totalCol: string;
  result: RoiResult;
}

function projectSheet(ws: Worksheet, project: Project, model: RoiModel, result: RoiResult, s: ExportState): string {
  const n = model.years.length;
  const FIRSTC = 3; // column C = year 1
  const first = col(FIRSTC);
  const last = col(FIRSTC + n - 1);
  const totalIdx = FIRSTC + n;
  const totalCol = col(totalIdx);

  for (let c = FIRSTC; c <= totalIdx; c++) ws.getColumn(c).width = 11;
  ws.getColumn(totalIdx).width = 12;

  const label = (row: number, text: string, style: Style = 'label', indent = 0) => {
    const cell = ws.getCell(`B${row}`);
    cell.value = text;
    applyStyle(cell, style === 'key' ? 'key' : style);
    if (style === 'key') cell.border = {}; // label: bold navy, rules only on the numbers
    if (style === 'sub') cell.border = {};
    if (indent) cell.alignment = { indent };
  };
  const put = (ref: string, value: Cell['value'], fmt: string, style: Style) => {
    const cell = ws.getCell(ref);
    cell.value = value;
    cell.numFmt = fmt;
    applyStyle(cell, style);
    return cell;
  };
  const input = (row: number, values: number[], fmt: string) => values.forEach((v, i) => put(`${col(FIRSTC + i)}${row}`, v, fmt, 'input'));
  const formula = (row: number, f: (c: string, i: number) => string, results: number[], fmt: string, style: Style = 'calc') =>
    results.forEach((v, i) => {
      const c = col(FIRSTC + i);
      put(`${c}${row}`, { formula: f(c, i), result: v }, fmt, style);
    });
  const total = (row: number, value: number, fmt: string, style: Style = 'calc') =>
    put(`${totalCol}${row}`, { formula: `SUM(${first}${row}:${last}${row})`, result: value }, fmt, style === 'input' ? 'calc' : style);
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const rows = result.rows;

  // Discounting assumptions
  sectionBand(ws, R.secAssump, 'Discounting assumptions', totalIdx);
  label(R.wacc, 'WACC (discount rate)', 'label', 1);
  put(`C${R.wacc}`, model.waccPct / 100, PCT, 'input');
  label(R.midYear, 'Mid-year discounting (1 = yes, 0 = end of year)', 'label', 1);
  put(`C${R.midYear}`, model.convention === 'mid-year' ? 1 : 0, '0', 'input');

  // Header band and timeline
  ws.getRow(R.header - 1).height = 8;
  headerBand(ws, R.header, ['$ thousands', ...model.years.map((_, i) => yearLabel(model.startYear + i, s.assumptions.periodView)), 'Total'], FIRSTC);
  label(R.t, 'Year number (t)', 'muted');
  model.years.forEach((_, i) => {
    const cell = put(`${col(FIRSTC + i)}${R.t}`, i + 1, '0_)', 'muted');
    cell.alignment = { horizontal: 'right' };
  });

  // Revenue and gross profit
  sectionBand(ws, R.secRevenue, 'Revenue and gross profit', totalIdx);
  label(R.units, 'Units sold (or active subscribers)', 'label', 1);
  input(R.units, model.years.map((y) => y.units), UNITS);
  total(R.units, sum(model.years.map((y) => y.units)), UNITS);

  label(R.price, 'Price per unit ($)', 'label', 1);
  input(R.price, model.years.map((y) => y.price), PRICE);

  label(R.revenue, 'Revenue', 'sub');
  formula(R.revenue, (c) => `${c}${R.units}*${c}${R.price}/1000`, rows.map((r) => r.revenue), MONEY, 'sub');
  total(R.revenue, sum(rows.map((r) => r.revenue)), MONEY, 'sub');

  label(R.margin, 'Gross margin (%)', 'label', 1);
  input(R.margin, model.years.map((y) => y.marginPct / 100), PCT);

  label(R.cogs, 'Cost of goods sold', 'label', 1);
  formula(R.cogs, (c) => `${c}${R.revenue}*(1-${c}${R.margin})`, rows.map((r) => r.cogs), MONEY);
  total(R.cogs, sum(rows.map((r) => r.cogs)), MONEY);

  label(R.grossProfit, 'Gross profit', 'key');
  formula(R.grossProfit, (c) => `${c}${R.revenue}-${c}${R.cogs}`, rows.map((r) => r.grossProfit), MONEY, 'key');
  total(R.grossProfit, sum(rows.map((r) => r.grossProfit)), MONEY, 'key');

  // Costs and savings
  sectionBand(ws, R.secCosts, 'Costs and savings', totalIdx);
  label(R.savings, 'Cost savings', 'label', 1);
  input(R.savings, model.years.map((y) => y.savings), MONEY);
  total(R.savings, sum(model.years.map((y) => y.savings)), MONEY);

  // R&D at today's department rates (the same figure the app uses).
  const rd = rows.map((r) => Math.round(r.rdCost * 10) / 10);
  label(R.rd, rows.some((r) => Math.abs(r.rdRateChange) >= 0.05) ? 'R&D cost (at current department rates)' : 'R&D cost', 'label', 1);
  input(R.rd, rd, MONEY);
  total(R.rd, sum(rd), MONEY);

  const hires = rows.map((r) => Math.round(r.hireCost * 10) / 10);
  label(R.hires, 'New hires (from resourcing)', 'label', 1);
  input(R.hires, hires, MONEY);
  total(R.hires, sum(hires), MONEY);

  label(R.opex, 'Operating cost', 'label', 1);
  input(R.opex, model.years.map((y) => y.opex), MONEY);
  total(R.opex, sum(model.years.map((y) => y.opex)), MONEY);

  // Cash flow and discounting
  sectionBand(ws, R.secCash, 'Cash flow and discounting', totalIdx);
  label(R.ncf, 'Net cash flow', 'key');
  formula(R.ncf, (c) => `${c}${R.grossProfit}+${c}${R.savings}-${c}${R.rd}-${c}${R.hires}-${c}${R.opex}`, rows.map((r) => r.netCashFlow), MONEY, 'key');
  total(R.ncf, sum(rows.map((r) => r.netCashFlow)), MONEY, 'key');

  label(R.df, 'Discount factor', 'label', 1);
  formula(R.df, (c) => `1/(1+$C$${R.wacc})^(${c}${R.t}-0.5*$C$${R.midYear})`, rows.map((r) => r.discountFactor), FACTOR);

  label(R.pv, 'Present value', 'sub');
  formula(R.pv, (c) => `${c}${R.ncf}*${c}${R.df}`, rows.map((r) => r.presentValue), MONEY, 'sub');
  total(R.pv, sum(rows.map((r) => r.presentValue)), MONEY, 'sub');

  label(R.cumPv, 'Cumulative present value', 'label', 1);
  formula(R.cumPv, (c, i) => (i === 0 ? `${c}${R.pv}` : `${col(FIRSTC + i - 1)}${R.cumPv}+${c}${R.pv}`), rows.map((r) => r.cumulativePv), MONEY);

  // Results
  sectionBand(ws, R.secResults, 'Results', totalIdx);
  const range = (row: number) => `${first}${row}:${last}${row}`;
  const headline: [number, string, string, number | null, string, Style][] = [
    [R.npv, 'Net present value', `SUM(${range(R.pv)})`, result.npv, MONEY, 'key'],
    // Three plain SUMPRODUCTs (no array arithmetic), so Excel, Google Sheets and LibreOffice all agree.
    [
      R.pvCosts,
      'Present value of R&D, hires and operating cost',
      `SUMPRODUCT(${range(R.rd)},${range(R.df)})+SUMPRODUCT(${range(R.hires)},${range(R.df)})+SUMPRODUCT(${range(R.opex)},${range(R.df)})`,
      result.pvCosts,
      MONEY,
      'calc',
    ],
    [R.roi, 'Discounted ROI (NPV ÷ PV of costs)', `IF(C${R.pvCosts}=0,"",C${R.npv}/C${R.pvCosts})`, result.roiPct === null ? null : result.roiPct / 100, PCT, 'calc'],
    [R.irr, 'IRR (same for mid-year and end-of-year timing)', `IFERROR(IRR(${range(R.ncf)}),"")`, result.irrPct === null ? null : result.irrPct / 100, PCT, 'calc'],
  ];
  for (const [row, text, f, value, fmt, style] of headline) {
    label(row, text, style === 'key' ? 'key' : 'label', style === 'key' ? 0 : 1);
    put(`C${row}`, value === null ? { formula: f, result: '' } : { formula: f, result: value }, fmt, style);
  }

  // Where the numbers came from
  const notes: string[] = [];
  if (s.revenuePlans[project.id]) notes.push('Units and price come from the Sales revenue plan.');
  const uc = unitCostOf(s.unitCosts, project.id);
  if (uc !== null) notes.push(`Gross margin comes from Manufacturing's itemised unit cost ($${uc.toFixed(2)} a unit).`);
  notes.push(s.includePendingHires ? 'New hires include hires still awaiting approval.' : 'New hires include approved hires only.');
  notes.push('Change any blue cell and everything recalculates.');
  ws.getRow(R.notes - 1).height = 8;
  notes.forEach((t, i) => {
    const cell = ws.getCell(`B${R.notes + i}`);
    cell.value = t;
    applyStyle(cell, 'muted');
  });

  addKey(ws, FIRSTC, false);
  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: R.header, showGridLines: false }];
  return totalCol;
}

/** Summary tab: one line per project, each figure linked to its project sheet. */
function summarySheet(ws: Worksheet, refs: SheetRef[], s: ExportState) {
  const widths = [40, 22, 16, 12, 12, 14, 12];
  widths.forEach((w, i) => (ws.getColumn(2 + i).width = w));
  const HEAD = 6;
  ws.getRow(HEAD - 1).height = 8;
  headerBand(ws, HEAD, ['Project', 'Platform', 'Phase', 'Revenue', 'NPV', 'Discounted ROI', 'IRR'], 5);
  ws.getCell(HEAD, 3).alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getCell(HEAD, 4).alignment = { horizontal: 'left', vertical: 'middle' };

  refs.forEach((r, i) => {
    const row = HEAD + 1 + i;
    const sheet = quoteSheet(r.sheet);
    const name = ws.getCell(row, 2);
    name.value = { text: r.project.name, hyperlink: `#${sheet}!A1` };
    name.font = { name: 'Arial', size: 10, color: { argb: HYPERLINK }, underline: true };
    const plat = ws.getCell(row, 3);
    plat.value = s.data.platforms.find((p) => p.id === r.project.platformId)?.name ?? '';
    applyStyle(plat);
    const ph = ws.getCell(row, 4);
    ph.value = r.project.phase;
    applyStyle(ph);
    const link = (c: number, f: string, result: number | null, fmt: string) => {
      const cell = ws.getCell(row, c);
      cell.value = result === null ? { formula: f, result: '' } : { formula: f, result };
      cell.numFmt = fmt;
      applyStyle(cell, 'link');
    };
    link(5, `${sheet}!${r.totalCol}${R.revenue}`, r.result.rows.reduce((a, x) => a + x.revenue, 0), MONEY);
    link(6, `${sheet}!C${R.npv}`, r.result.npv, MONEY);
    link(7, `${sheet}!C${R.roi}`, r.result.roiPct === null ? null : r.result.roiPct / 100, PCT);
    link(8, `${sheet}!C${R.irr}`, r.result.irrPct === null ? null : r.result.irrPct / 100, PCT);
  });

  const totalRow = HEAD + 1 + refs.length;
  const lastRow = totalRow - 1;
  const tl = ws.getCell(totalRow, 2);
  tl.value = 'Total portfolio';
  tl.font = { name: 'Arial', size: 10, bold: true, color: { argb: NAVY } };
  for (let c = 3; c <= 8; c++) applyStyle(ws.getCell(totalRow, c), 'key');
  const tot = (c: number, result: number) => {
    const L = col(c);
    const cell = ws.getCell(totalRow, c);
    cell.value = { formula: `SUM(${L}${HEAD + 1}:${L}${lastRow})`, result };
    cell.numFmt = MONEY;
  };
  tot(5, refs.reduce((a, r) => a + r.result.rows.reduce((b, x) => b + x.revenue, 0), 0));
  tot(6, refs.reduce((a, r) => a + r.result.npv, 0));

  const note = ws.getCell(totalRow + 2, 2);
  note.value = 'Green figures link to each project sheet, so edits there flow through here. Click a project name to open its sheet.';
  applyStyle(note, 'muted');

  addKey(ws, 3, true);
  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: HEAD, showGridLines: false }];
}

/** Cover: what the model is, how it flows, conventions and contents. */
function coverSheet(ws: Worksheet, refs: SheetRef[], s: ExportState) {
  ws.getColumn(2).width = 30;
  ws.getColumn(3).width = 90;
  let r = 6;
  const pair = (a: string, b: string) => {
    const x = ws.getCell(r, 2);
    x.value = a;
    applyStyle(x, 'sub');
    x.border = {};
    const y = ws.getCell(r, 3);
    y.value = b;
    applyStyle(y);
    y.alignment = { wrapText: true, vertical: 'top' };
    r++;
  };
  const section = (title: string) => {
    r++;
    sectionBand(ws, r, title, 3);
    r++;
  };

  sectionBand(ws, 5, 'About this model', 3);
  pair('Projects', `${refs.length} project${refs.length === 1 ? '' : 's'}, each with its own ROI sheet`);
  pair('Units', '$ thousands unless noted. Years follow the app setting (' + (s.assumptions.periodView === 'fiscal' ? 'fiscal' : 'calendar') + ' years)');
  pair('Downloaded', new Date().toLocaleDateString('en-CA'));
  pair('Data', 'Demo data: all names and figures are invented and for illustration only');
  pair('How it flows', 'Units × price → revenue → gross profit, plus cost savings, less R&D, new hires and operating cost → net cash flow → discounted at WACC → NPV, discounted ROI and IRR. Summary links to each project sheet.');
  ws.getRow(r - 1).height = 28;
  ws.getCell(r - 1, 2).alignment = { vertical: 'top' };

  section('Conventions');
  const sw = (lbl: string, desc: string, style: (x: Cell) => void) => {
    const a = ws.getCell(r, 2);
    a.value = lbl;
    applyStyle(a);
    const x = ws.getCell(r, 3);
    x.value = desc;
    style(x);
    r++;
  };
  sw('Input', 'Blue text on light yellow: assumptions you can change', (x) => applyStyle(x, 'input'));
  sw('Formula', 'Black text: calculated from inputs, do not overwrite', (x) => applyStyle(x));
  sw('Link', 'Green text: pulled from another tab (Summary figures)', (x) => applyStyle(x, 'link'));
  sw('Subtotal', 'Bold with a thin rule above: revenue, present value', (x) => applyStyle(x, 'sub'));
  sw('Key total', 'Bold navy with a thin rule above and a double rule below: gross profit, net cash flow, NPV', (x) => applyStyle(x, 'key'));
  sw('Section', 'Bold navy on a light band: start of a block', (x) => {
    x.font = { name: 'Arial', size: 10, bold: true, color: { argb: NAVY } };
    x.fill = solid(SECTION_FILL);
  });
  sw('Negatives', 'Shown in brackets; zero shows as a dash', (x) => applyStyle(x));
  sw('Key on every tab', 'Each tab repeats the colour key in row 4', (x) => applyStyle(x));

  section('Contents');
  const link = (name: string, desc: string) => {
    const cell = ws.getCell(r, 2);
    cell.value = { text: name, hyperlink: `#${quoteSheet(name)}!A1` };
    cell.font = { name: 'Arial', size: 10, color: { argb: HYPERLINK }, underline: true };
    const d = ws.getCell(r, 3);
    d.value = desc;
    applyStyle(d);
    r++;
  };
  link('Summary', 'Every project side by side: revenue, NPV, discounted ROI and IRR');
  for (const ref of refs) {
    const platform = s.data.platforms.find((p) => p.id === ref.project.platformId)?.name ?? '';
    link(ref.sheet, `ROI model · ${platform} · ${ref.project.phase}`);
  }
  ws.views = [{ showGridLines: false }];
}

/**
 * Fills a workbook with a Cover, a Summary and one sheet per project.
 * Returns how many projects were exported.
 */
export function buildRoiWorkbook(wb: Workbook, projectIds: string[], s: ExportState, effectiveModel: EffectiveModel): number {
  wb.creator = 'greenlight.';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  const unit = '$ thousands';
  const cover = addSheet(wb, 'Cover', 'greenlight. R&D Portfolio Model', 'R&D investment planning · Contents and conventions');
  const summary = addSheet(wb, 'Summary', 'Portfolio summary', `greenlight. · Every project side by side · ${unit}`);
  const used = new Set<string>(['cover', 'summary']);
  const refs: SheetRef[] = [];

  for (const id of projectIds) {
    const project = s.data.projects.find((p) => p.id === id);
    const model = effectiveModel(s, id);
    if (!project || !model) continue;
    const result = computeRoi(model, hireCostsForModel(project, model, s.hires, s.data.departments, s.includePendingHires), s.rateIndex?.(id) ?? 1);
    const name = sheetName(project.name, used);
    const platform = s.data.platforms.find((p) => p.id === project.platformId)?.name ?? '';
    const owner = s.data.people.find((p) => p.id === project.ownerId)?.name ?? '';
    const ws = addSheet(wb, name, `${project.name}: ROI model`, `${platform} · ${project.phase} · Product manager: ${owner} · ${unit}`);
    const totalCol = projectSheet(ws, project, model, result, s);
    refs.push({ project, sheet: name, totalCol, result });
  }

  if (refs.length === 0) {
    wb.removeWorksheet(cover.id);
    wb.removeWorksheet(summary.id);
    return 0;
  }
  summarySheet(summary, refs, s);
  coverSheet(cover, refs, s);
  return refs.length;
}

/** Builds the workbook in the browser and downloads it. */
export async function downloadRoiWorkbook(projectIds: string[], s: ExportState, effectiveModel: EffectiveModel): Promise<number> {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  const count = buildRoiWorkbook(wb, projectIds, s, effectiveModel);
  if (count === 0) return 0;
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const one = count === 1 ? s.data.projects.find((p) => p.id === projectIds[0])?.name : undefined;
  const slug = one ? one.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') + '_ROI_Model' : 'RD_Portfolio_Model';
  a.download = `greenlight_${slug}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return count;
}

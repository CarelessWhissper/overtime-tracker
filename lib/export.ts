import ExcelJS from "exceljs";
import { format, parseISO } from "date-fns";
import type { OtEntry } from "@/lib/api";

export type ExportEntry = Pick<
  OtEntry,
  "date" | "startTime" | "endTime" | "hoursMinutes" | "description"
>;

const FONT = { name: "Calibri", size: 11 };
const FONT_BOLD = { ...FONT, bold: true };
const FONT_TITLE = { ...FONT, bold: true, size: 14 };

const THIN: Partial<ExcelJS.Border> = { style: "thin", color: { argb: "FF000000" } };
const BORDER_ALL: Partial<ExcelJS.Borders> = {
  top: THIN,
  left: THIN,
  bottom: THIN,
  right: THIN,
};

function formatStartTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")}${period}`;
}

function formatEndTime(hhmm: string): string {
  // End uses leading-zero hour per the original template casing: "02:00PM"
  const [h, m] = hhmm.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")}${period}`;
}

function formatTimeRange(start: string, end: string): string {
  return `${formatStartTime(start)} - ${formatEndTime(end)}`;
}

export async function buildExportWorkbook(
  entries: ExportEntry[],
  opts: { userName: string; exportDate?: Date },
): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "ot-tracker";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Sheet1", {
    properties: { defaultRowHeight: 18 },
    pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1 },
  });

  sheet.columns = [
    { key: "A", width: 20 },
    { key: "B", width: 22 },
    { key: "C", width: 12 },
    { key: "D", width: 60 },
  ];

  // -- Title (A1:D2 merged) --
  sheet.mergeCells("A1:D2");
  const title = sheet.getCell("A1");
  title.value = "Overuur staat  / Summary of overtime ";
  title.font = FONT_TITLE;
  title.alignment = { horizontal: "center", vertical: "middle" };
  title.border = BORDER_ALL;
  sheet.getRow(1).height = 22;
  sheet.getRow(2).height = 22;

  // -- DATUM (A3:D4 merged) --
  const exportDate = opts.exportDate ?? new Date();
  sheet.mergeCells("A3:D4");
  const datum = sheet.getCell("A3");
  datum.value = `DATUM: ${format(exportDate, "d MMMM yyyy")}`;
  datum.font = FONT_BOLD;
  datum.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
  datum.border = BORDER_ALL;
  sheet.getRow(3).height = 20;
  sheet.getRow(4).height = 20;

  // -- Naam / Name --
  const nameLabel = sheet.getCell("A5");
  nameLabel.value = "Naam / Name:";
  nameLabel.font = FONT_BOLD;
  nameLabel.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
  nameLabel.border = BORDER_ALL;

  sheet.mergeCells("B5:D5");
  const nameValue = sheet.getCell("B5");
  nameValue.value = opts.userName;
  nameValue.font = FONT;
  nameValue.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
  nameValue.border = BORDER_ALL;
  sheet.getRow(5).height = 22;

  // -- Header row 6 --
  const headers: Array<[string, string]> = [
    ["A6", "Datum / Date"],
    ["B6", "Tijd / Time"],
    ["C6", "Aantal uren / Hours"],
    ["D6", "Omschrijving / Nature"],
  ];
  for (const [addr, text] of headers) {
    const c = sheet.getCell(addr);
    c.value = text;
    c.font = FONT_BOLD;
    c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    c.border = BORDER_ALL;
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE7E6E6" },
    };
  }
  sheet.getRow(6).height = 28;

  // -- Entry rows --
  const sorted = entries
    .slice()
    .sort((a, b) =>
      a.date < b.date ? -1 : a.date > b.date ? 1 : a.startTime < b.startTime ? -1 : 1,
    );

  const ENTRY_START_ROW = 7;

  for (let i = 0; i < sorted.length; i++) {
    const e = sorted[i];
    const rowNum = ENTRY_START_ROW + i;
    const row = sheet.getRow(rowNum);
    row.height = 20;

    const a = row.getCell("A");
    a.value = parseISO(e.date);
    a.numFmt = "d mmmm yyyy";
    a.font = FONT;
    a.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
    a.border = BORDER_ALL;

    const b = row.getCell("B");
    b.value = formatTimeRange(e.startTime, e.endTime);
    b.font = FONT;
    b.alignment = { horizontal: "center", vertical: "middle" };
    b.border = BORDER_ALL;

    const c = row.getCell("C");
    c.value = e.hoursMinutes / (24 * 60); // fraction of a day
    c.numFmt = "[h]:mm";
    c.font = FONT;
    c.alignment = { horizontal: "center", vertical: "middle" };
    c.border = BORDER_ALL;

    const d = row.getCell("D");
    d.value = e.description;
    d.font = FONT;
    d.alignment = { horizontal: "left", vertical: "middle", indent: 1, wrapText: true };
    d.border = BORDER_ALL;

    row.commit();
  }

  // -- Total + signature block --
  const entryCount = sorted.length;
  const blankRow = ENTRY_START_ROW + entryCount;
  const totalRow = blankRow + 1;
  const preparedRow = totalRow + 1;
  const checkedRow = totalRow + 2;

  // blank spacer row left empty

  const total = sheet.getRow(totalRow);
  total.height = 22;
  const totalLabel = total.getCell("A");
  totalLabel.value = "Totaal / Total ";
  totalLabel.font = FONT_BOLD;
  totalLabel.alignment = { horizontal: "right", vertical: "middle", indent: 1 };
  totalLabel.border = BORDER_ALL;

  // B column under total — leave blank but bordered
  const totalB = total.getCell("B");
  totalB.border = BORDER_ALL;

  const totalSum = total.getCell("C");
  if (entryCount > 0) {
    totalSum.value = {
      formula: `SUM(C${ENTRY_START_ROW}:C${ENTRY_START_ROW + entryCount - 1})`,
    };
  } else {
    totalSum.value = 0;
  }
  totalSum.numFmt = "[h]:mm";
  totalSum.font = FONT_BOLD;
  totalSum.alignment = { horizontal: "center", vertical: "middle" };
  totalSum.border = BORDER_ALL;

  const totalD = total.getCell("D");
  totalD.border = BORDER_ALL;

  // Prepared by / Checked by row
  const prepared = sheet.getRow(preparedRow);
  prepared.height = 22;
  const prepLabel = prepared.getCell("A");
  prepLabel.value = "Opgemaakt door:";
  prepLabel.font = FONT_BOLD;
  prepLabel.alignment = { horizontal: "left", vertical: "middle", indent: 1 };

  const prepName = prepared.getCell("B");
  prepName.value = opts.userName;
  prepName.font = FONT;
  prepName.alignment = { horizontal: "left", vertical: "middle" };

  const checkLabel = prepared.getCell("D");
  checkLabel.value = "Gecontroleerd door: /";
  checkLabel.font = FONT_BOLD;
  checkLabel.alignment = { horizontal: "left", vertical: "middle", indent: 1 };

  const checked = sheet.getRow(checkedRow);
  checked.height = 22;
  const prepEn = checked.getCell("A");
  prepEn.value = "Prepared by:";
  prepEn.font = { ...FONT, italic: true };
  prepEn.alignment = { horizontal: "left", vertical: "middle", indent: 1 };

  const checkEn = checked.getCell("D");
  checkEn.value = "Checked by:";
  checkEn.font = { ...FONT, italic: true };
  checkEn.alignment = { horizontal: "left", vertical: "middle", indent: 1 };

  return workbook;
}

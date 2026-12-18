import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { src } from "./ui";

// Replace non-WinAnsi characters cleanly so StandardFonts never throws on Norwegian letters
function winAnsiSafe(str) {
  return String(str || "")
    .replace(/ø/g, "o")
    .replace(/Ø/g, "O")
    .replace(/å/g, "a")
    .replace(/Å/g, "A")
    .replace(/æ/g, "ae")
    .replace(/Æ/g, "AE")
    .replace(/–/g, "-")
    .replace(/—/g, "-")
    .replace(/’/g, "'")
    .replace(/·/g, "/");
}

async function photograph(doc, id, w, h) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src(id);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f7f6f2";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const ratio = Math.max(
    canvas.width / image.width,
    canvas.height / image.height,
  );
  const drawW = image.width * ratio;
  const drawH = image.height * ratio;
  ctx.drawImage(
    image,
    (canvas.width - drawW) / 2,
    (canvas.height - drawH) / 2,
    drawW,
    drawH,
  );
  return doc.embedJpg(canvas.toDataURL("image/jpeg", 0.92));
}

export async function makePDF(list) {
  const doc = await PDFDocument.create();
  doc.setTitle("Your days on the fjord");
  doc.setAuthor("KALDRA - Aurland, Sognefjord");
  const roman = await doc.embedFont(StandardFonts.TimesRoman),
    italic = await doc.embedFont(StandardFonts.TimesRomanItalic),
    sans = await doc.embedFont(StandardFonts.Helvetica);
  const ink = rgb(0.11, 0.16, 0.18),
    pale = rgb(0.97, 0.96, 0.95);
  const hero = await photograph(doc, "cover", 519, 152);
  for (let j = 0; j < list.length; j += 5) {
    const page = doc.addPage([595, 842]);
    const text = (str, x, y, size, font = sans) =>
      page.drawText(winAnsiSafe(str), { x, y, size, font, color: ink });
    page.drawRectangle({ width: 595, height: 842, color: pale });
    text("K A L D R A    /    A U R L A N D ,   S O G N E F J O R D", 38, 798, 9);
    text(1 + j / 5 + "   /   " + Math.ceil(list.length / 5), 524, 798, 10);
    text("Your days on the fjord", 38, 739, 40, italic);
    page.drawImage(hero, { x: 38, y: 565, width: 519, height: 152 });
    for (const [i, item] of list.slice(j, j + 5).entries()) {
      const y = 479 - i * 91;
      const photo = await photograph(doc, item.pic, 96, 64);
      page.drawImage(photo, { x: 38, y, width: 96, height: 64 });
      text(
        item.group === "Stay"
          ? "CHOSEN CABIN"
          : "DAY " + item.day + "     /     " + item.group.toUpperCase(),
        154,
        y + 53,
        9,
      );
      text(item.title, 154, y + 27, 21, roman);
      text(item.line, 154, y + 7, 11);
    }
    page.drawLine({
      start: { x: 38, y: 85 },
      end: { x: 557, y: 85 },
      color: ink,
      thickness: 0.5,
    });
    text("Aurland, Western Norway", 38, 57, 17, italic);
    text("Personal notebook only / No cabins reserved", 350, 58, 10);
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([await doc.save()], { type: "application/pdf" }),
  );
  link.download = "Your days on the fjord.pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

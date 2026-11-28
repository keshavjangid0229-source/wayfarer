import { jsPDF } from "jspdf";
import type { Plan } from "@/lib/trip";
import { itineraryPhotos } from "./itinerary-photos";

async function pdfPhoto(url: string, width = 900, height = 1125, round = false) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return;
    const bitmap = await createImageBitmap(await response.blob());
    try {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) return;
      const scale = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height);
      if (round) {
        context.beginPath();
        context.arc(width / 2, height / 2, Math.min(width, height) / 2, 0, Math.PI * 2);
        context.clip();
      }
      const drawWidth = bitmap.width * scale;
      const drawHeight = bitmap.height * scale;
      context.drawImage(bitmap, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
      return round ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", .85);
    } finally { bitmap.close(); }
  } catch {
    // If the photo server is unavailable, retain the full itinerary text.
  }
}

export async function downloadItinerary(plan: Plan) {
  const galleries = plan.days.map((_, index) => itineraryPhotos(plan, index));
  const photos = await Promise.all(galleries.map(async gallery => {
    for (const photo of gallery) {
      const image = await pdfPhoto(photo.url);
      if (image) return { image, photo };
    }
  }));
  const pdf = new jsPDF({ format: [210, 262.5], putOnlyUsedFonts: true });
  const width = 210;
  const left = 31;
  const cover = photos.find(Boolean);
  const coverPhotos = [...new Map(galleries.flat().map(photo => [photo.url, photo])).values()].slice(0, 3);
  const [logo, ...portraits] = await Promise.all([
    pdfPhoto("/musafiri/logo.jpeg", 240, 240),
    ...coverPhotos.map(photo => pdfPhoto(photo.url, 360, 360, true)),
  ]);

  const navy = "#102b4e";

  function drawLogo(x: number, y: number) {
    if (logo) pdf.addImage(logo, "JPEG", x, y, 18, 18);
  }

  function banner(kicker: string, title: string, featured?: typeof cover) {
    pdf.setFillColor(navy).rect(0, 0, width, 262.5, "F");
    if (featured) pdf.addImage(featured.image, "JPEG", 0, 0, width, 262.5);
    pdf.setFillColor("#ffffff").rect(23, 25, 164, 211, "F");
    drawLogo(162, 30);
    if (featured) {
      pdf.setFillColor("#d9dfe2").rect(16, 30, 48, 52, "F");
      pdf.setFillColor("#ffffff").rect(14, 28, 48, 52, "F");
      pdf.addImage(featured.image, "JPEG", 17, 31, 42, 46);
      pdf.setFillColor("#a32935").circle(39, 29, 2.3, "F");
      pdf.setFont("helvetica", "normal").setFontSize(7).setTextColor(navy);
      pdf.textWithLink(featured.photo.attribution ?? "Photo source and licence", left, 231, { url: featured.photo.creditUrl });
    }
    const titleX = featured ? 70 : left;
    pdf.setTextColor(navy).setFont("helvetica", "bold").setFontSize(9);
    pdf.text(pdf.splitTextToSize(kicker.normalize("NFKC"), 151 - titleX), titleX, 46);
    pdf.setFontSize(title.startsWith("DAY") ? 41 : 27);
    pdf.text(pdf.splitTextToSize(title, 153 - titleX), titleX, 70);
  }

  let y = 96;
  function write(label: string, copy: string) {
    pdf.setFont("helvetica", "normal").setFontSize(11);
    const lines: string[] = pdf.splitTextToSize(copy.normalize("NFKC"), 146);
    if (y + lines.length * 5 + 15 > 220) {
      pdf.addPage();
      banner("MUSAFIRI TRAVELS", "Continued");
      y = 96;
    }
    pdf.setFont("helvetica", "bold").setTextColor("#22604c").text(label, left, y);
    y += 7;
    pdf.setFont("helvetica", "normal").setTextColor("#1d2b27").text(lines, left, y, { lineHeightFactor: 1.32 });
    y += lines.length * 5.2 + 9;
  }

  pdf.setProperties({ title: "Itinerary for " + plan.input.to, author: "Musafiri Travels" });
  pdf.setFillColor("#ffffff").rect(0, 0, width, 262.5, "F");
  pdf.setFillColor(navy).rect(0, 0, 154, 262.5, "F");
  if (cover) pdf.addImage(cover.image, "JPEG", 0, 0, 154, 262.5);
  pdf.setDrawColor(navy).setLineWidth(1.7).rect(139, 12, 61, 237);
  pdf.setFillColor("#ffffff").rect(11, 10, 22, 22, "F");
  drawLogo(13, 12);
  pdf.setFillColor("#ffffff").rect(0, 44, 118, 15, "F");
  pdf.setFont("helvetica", "bold").setFontSize(14).setTextColor(navy).text("MUSAFIRI TRAVELS", 11, 54);
  pdf.setFillColor(navy).rect(0, 65, 147, 69, "F");
  pdf.setTextColor("#ffffff").setFontSize(27);
  pdf.text(pdf.splitTextToSize(plan.input.to.normalize("NFKC").toUpperCase(), 124), 11, 82);
  pdf.setFillColor("#ffffff").rect(11, 149, 117, 57, "F");
  pdf.setFontSize(11).setTextColor(navy);
  pdf.text(pdf.splitTextToSize(plan.input.from.normalize("NFKC") + " to " + plan.input.to.normalize("NFKC"), 103), 17, 162);
  pdf.setFont("helvetica", "normal").text([
    plan.input.days + " days  /  " + plan.input.travelers + " travellers",
    "Group budget: " + plan.input.currency + " " + plan.input.budget,
    ...(plan.input.start ? ["Departure: " + plan.input.start] : []),
    ...(plan.demo || plan.suggested ? ["Suggested itinerary"] : []),
  ], 17, 177);
  portraits.forEach((portrait, index) => {
    if (!portrait) return;
    const centerY = 60 + index * 65;
    pdf.setFillColor("#ffffff").circle(171, centerY, 30, "F");
    pdf.addImage(portrait, "PNG", 144, centerY - 27, 54, 54);
  });
  pdf.setFillColor("#ffffff").rect(11, 221, 118, 24, "F");
  pdf.setFontSize(7).setTextColor(navy);
  const credits = [...new Map([...(cover ? [cover.photo] : []), ...coverPhotos].map(photo => [photo.url, photo])).values()];
  credits.forEach((photo, index) => pdf.textWithLink(photo.name + " - " + (photo.attribution ?? "photo source"), 16, 226 + index * 4.7, { url: photo.creditUrl }));

  if (plan.transport.length) {
    pdf.addPage();
    banner("MUSAFIRI TRAVELS", "Getting there");
    y = 96;
    for (const option of plan.transport) write(option.mode, option.details);
  }

  plan.days.forEach((day, index) => {
    pdf.addPage();
    banner("MUSAFIRI TRAVELS  /  " + plan.input.to, "DAY " + String(index + 1).padStart(2, "0"), photos[index]);
    y = 96;
    write("Morning", day.morning);
    write("Afternoon", day.afternoon);
    write("Evening", day.evening);
    if (day.estimatedCost !== null) write("Estimated local cost", plan.input.currency + " " + day.estimatedCost);
  });
  pdf.addPage();
  banner("MUSAFIRI TRAVELS", "Things to Carry", cover);
  const essentials = [
    ["Daypack", "For water, snacks and daily essentials"],
    ["Rain layer", "A light waterproof jacket"],
    ["Walking shoes", "Comfortable shoes with good grip"],
    ["Sun care", "Sunscreen and lip balm"],
    ["Photo ID", "Keep it handy for travel and check-in"],
    ["Personal medicine", "Pack what you regularly need"],
    ["Power bank", "Bring a charging cable too"],
    ["Warm layers", "Adjust for the destination and season"],
    ["Water bottle", "Choose a reusable bottle"],
  ];
  essentials.forEach(([name, note], index) => {
    const x = 31 + index % 3 * 51;
    const top = 95 + Math.floor(index / 3) * 41;
    pdf.setFillColor("#edf2f6").roundedRect(x, top, 46, 35, 2, 2, "F");
    pdf.setFont("helvetica", "bold").setFontSize(10).setTextColor(navy);
    pdf.text(pdf.splitTextToSize(name, 38), x + 4, top + 9);
    pdf.setFont("helvetica", "normal").setFontSize(8);
    pdf.text(pdf.splitTextToSize(note, 38), x + 4, top + 18);
  });

  const pageCount = pdf.getNumberOfPages();
  for (let page = 2; page <= pageCount; page++) {
    pdf.setPage(page).setTextColor("#23483b").setFont("helvetica", "normal").setFontSize(9);
    pdf.text("Musafiri Travels", left, 226);
    pdf.text(page + " / " + pageCount, width - left, 226, { align: "right" });
  }
  const filename = plan.input.to.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 55);
  pdf.save((filename || "musafiri") + "-itinerary.pdf");
}

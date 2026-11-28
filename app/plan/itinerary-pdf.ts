import { jsPDF } from "jspdf";
import type { Plan } from "@/lib/trip";
import { itineraryPhotos } from "./itinerary-photos";

async function pdfPhoto(url: string) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return;
    const bitmap = await createImageBitmap(await response.blob());
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 900;
      canvas.height = 1125;
      const context = canvas.getContext("2d");
      if (!context) return;
      const scale = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height);
      const width = bitmap.width * scale;
      const height = bitmap.height * scale;
      context.drawImage(bitmap, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
      return canvas.toDataURL("image/jpeg", .82);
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

  function banner(kicker: string, title: string, featured?: typeof cover) {
    pdf.setFillColor("#123b34").rect(0, 0, width, 262.5, "F");
    if (featured) pdf.addImage(featured.image, "JPEG", 0, 0, width, 262.5);
    pdf.setDrawColor("#163c35").setLineWidth(1.3).rect(16, 15, 178, 226);
    pdf.setFillColor("#fcfdf8").rect(23, 22, 164, 215, "F");
    pdf.setFillColor("#123b34").rect(23, 22, 164, 54, "F");
    if (featured) {
      pdf.setFillColor("#ffffff").rect(30, 29, 31, 40, "F");
      pdf.addImage(featured.image, "JPEG", 32, 31, 27, 36);
    }
    const titleX = featured ? 67 : left;
    const titleWidth = 178 - titleX;
    pdf.setTextColor("#b9f298").setFont("helvetica", "bold").setFontSize(8).text(pdf.splitTextToSize(kicker, titleWidth), titleX, 34);
    pdf.setTextColor("#ffffff").setFontSize(23);
    pdf.text(pdf.splitTextToSize(title.normalize("NFKC"), titleWidth), titleX, 48);
    if (featured) {
      pdf.setFontSize(7).setTextColor("#23483b");
      pdf.textWithLink(featured.photo.attribution ?? "Photo source and licence", left, 232, { url: featured.photo.creditUrl });
    }
  }

  let y = 88;
  function write(label: string, copy: string) {
    pdf.setFont("helvetica", "normal").setFontSize(11);
    const lines: string[] = pdf.splitTextToSize(copy.normalize("NFKC"), 146);
    if (y + lines.length * 5 + 15 > 224) {
      pdf.addPage();
      banner("MUSAFIRI TRAVELS", "Continued");
      y = 88;
    }
    pdf.setFont("helvetica", "bold").setTextColor("#22604c").text(label, left, y);
    y += 7;
    pdf.setFont("helvetica", "normal").setTextColor("#1d2b27").text(lines, left, y, { lineHeightFactor: 1.32 });
    y += lines.length * 5.2 + 9;
  }

  pdf.setProperties({ title: "Itinerary for " + plan.input.to, author: "Musafiri Travels" });
  banner("MUSAFIRI TRAVELS  /  TRIP OVERVIEW", plan.input.to, cover);
  write("Trip details", [
    plan.input.from + " to " + plan.input.to,
    plan.input.days + " days | " + plan.input.travelers + " travellers",
    "Group budget: " + plan.input.currency + " " + plan.input.budget,
    ...(plan.input.start ? ["Departure: " + plan.input.start] : []),
    ...(plan.demo || plan.suggested ? ["Suggested itinerary"] : []),
  ].join("\n"));
  if (plan.transport.length) {
    pdf.addPage();
    banner("MUSAFIRI TRAVELS", "Getting there");
    y = 88;
    for (const option of plan.transport) write(option.mode, option.details);
  }

  plan.days.forEach((day, index) => {
    pdf.addPage();
    banner("MUSAFIRI TRAVELS  /  " + plan.input.to, "DAY " + String(index + 1).padStart(2, "0"), photos[index]);
    y = 88;
    write("Morning", day.morning);
    write("Afternoon", day.afternoon);
    write("Evening", day.evening);
    if (day.estimatedCost !== null) write("Estimated local cost", plan.input.currency + " " + day.estimatedCost);
  });
  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    pdf.setPage(page).setTextColor("#23483b").setFont("helvetica", "normal").setFontSize(9);
    pdf.text("Musafiri Travels", left, 226);
    pdf.text(page + " / " + pageCount, width - left, 226, { align: "right" });
  }
  const filename = plan.input.to.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 55);
  pdf.save((filename || "musafiri") + "-itinerary.pdf");
}

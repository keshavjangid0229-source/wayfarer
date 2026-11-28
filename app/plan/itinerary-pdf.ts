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
      canvas.width = 1000;
      canvas.height = 580;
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
  const pdf = new jsPDF();
  const width = 210;
  const left = 19;
  const cover = photos.find(Boolean);

  function banner(kicker: string, title: string, featured?: typeof cover) {
    pdf.setFillColor("#10372d");
    pdf.rect(0, 0, width, 67, "F");
    if (featured) pdf.addImage(featured.image, "JPEG", 122, 0, 88, 67);
    pdf.setTextColor("#b9f298").setFont("helvetica", "bold").setFontSize(10).text(kicker, left, 16);
    pdf.setTextColor("#ffffff").setFontSize(24);
    pdf.text(pdf.splitTextToSize(title, featured ? 98 : 172), left, 33, { maxWidth: featured ? 98 : 172 });
    if (featured) {
      pdf.setFontSize(7).setTextColor("#ffffff").setFillColor("#10372d").rect(122, 59, 88, 8, "F");
      pdf.textWithLink(featured.photo.attribution ?? "Photo source and licence", 125, 64, { url: featured.photo.creditUrl });
    }
  }

  let y = 82;
  function write(label: string, copy: string) {
    pdf.setFont("helvetica", "normal").setFontSize(11);
    const lines: string[] = pdf.splitTextToSize(copy.normalize("NFKC"), 172);
    if (y + lines.length * 5 + 15 > 278) {
      pdf.addPage();
      y = 20;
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
  for (const option of plan.transport) write(option.mode, option.details);

  plan.days.forEach((day, index) => {
    pdf.addPage();
    banner("MUSAFIRI TRAVELS  /  " + plan.input.to, "DAY " + String(index + 1).padStart(2, "0"), photos[index]);
    y = 82;
    write("Morning", day.morning);
    write("Afternoon", day.afternoon);
    write("Evening", day.evening);
    if (day.estimatedCost !== null) write("Estimated local cost", plan.input.currency + " " + day.estimatedCost);
  });
  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    pdf.setPage(page).setTextColor("#526963").setFont("helvetica", "normal").setFontSize(9);
    pdf.text("Musafiri Travels", left, 287);
    pdf.text(page + " / " + pageCount, width - left, 287, { align: "right" });
  }
  const filename = plan.input.to.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 55);
  pdf.save((filename || "musafiri") + "-itinerary.pdf");
}

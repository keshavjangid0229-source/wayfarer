import { jsPDF } from "jspdf";
import type { LandmarkPhoto } from "@/lib/landmark-photo";
import type { Plan } from "@/lib/trip";
import { itineraryPhotos } from "./itinerary-photos";

async function pdfPhoto(url: string, width = 900, height = 1125, shape: "photo" | "circle" | "postcard" = "photo") {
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
      const postcard = shape === "postcard";
      const inset = postcard ? width * .11 : 0;
      const scale = Math.max((width - inset * 2) / bitmap.width, (height - inset * 2) / bitmap.height);
      if (postcard) {
        context.translate(width / 2, height / 2);
        context.rotate(Math.PI / 20);
        context.translate(-width / 2, -height / 2);
        context.fillStyle = "#f3eee4";
        context.fillRect(inset - 12, inset - 12, width - inset * 2 + 24, height - inset * 2 + 24);
        context.beginPath();
        context.rect(inset, inset, width - inset * 2, height - inset * 2);
        context.clip();
      }
      if (shape === "circle") {
        context.beginPath();
        context.arc(width / 2, height / 2, Math.min(width, height) / 2, 0, Math.PI * 2);
        context.clip();
      }
      const drawWidth = bitmap.width * scale;
      const drawHeight = bitmap.height * scale;
      if (shape === "photo") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, width, height);
      }
      context.drawImage(bitmap, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
      return shape === "photo" ? canvas.toDataURL("image/jpeg", .85) : canvas.toDataURL("image/png");
    } finally { bitmap.close(); }
  } catch {
    // If the photo server is unavailable, retain the full itinerary text.
  }
}

export async function downloadItinerary(plan: Plan, destinationPhoto?: LandmarkPhoto) {
  const galleries = plan.days.map((_, index) => itineraryPhotos(plan, index, destinationPhoto));
  const photos = await Promise.all(galleries.map(async gallery => {
    for (const photo of gallery) {
      const image = await pdfPhoto(photo.url);
      if (image) return { image, photo, postcard: await pdfPhoto(photo.url, 230, 300, "postcard") };
    }
  }));
  const pdf = new jsPDF({ format: [210, 262.5], putOnlyUsedFonts: true });
  const width = 210;
  const left = 31;
  const cover = photos.find(Boolean);
  const coverPhotos = [...new Map(galleries.flat().map(photo => [photo.url, photo])).values()].slice(0, 3);
  const [logo, ...portraits] = await Promise.all([
    pdfPhoto("/musafiri/logo.jpeg", 240, 240),
    ...coverPhotos.map(photo => pdfPhoto(photo.url, 360, 360, "circle")),
  ]);

  const navy = "#102b4e";

  function drawLogo(x: number, y: number) {
    if (logo) pdf.addImage(logo, "JPEG", x, y, 18, 18);
  }

  function banner(kicker: string, title: string, featured?: typeof cover) {
    pdf.setFillColor(navy).rect(0, 0, width, 262.5, "F");
    if (featured) pdf.addImage(featured.image, "JPEG", 0, 0, width, 262.5);
    pdf.setFillColor("#ffffff").rect(30, 33, 149, 201, "F");
    drawLogo(177, 6);
    if (featured) {
      if (featured.postcard) {
        pdf.addImage(featured.postcard, "PNG", 9, 24, 77, 96);
        pdf.setFillColor("#a9aeb0").ellipse(46, 26, 2.8, 2.2, "F");
      }
      pdf.setFont("helvetica", "normal").setFontSize(7).setTextColor(navy);
      pdf.textWithLink(featured.photo.attribution ?? "Photo source and licence", left, 231, { url: featured.photo.creditUrl });
    }
    if (title.startsWith("DAY-")) {
      pdf.setTextColor("#222222").setFont("helvetica", "bold").setFontSize(48);
      pdf.text(title, 166, 78, { align: "right", charSpace: -.35, horizontalScale: .73 });
      return;
    }
    const titleX = featured ? 90 : left;
    pdf.setTextColor(navy).setFont("helvetica", "bold").setFontSize(9);
    pdf.text(pdf.splitTextToSize(kicker.normalize("NFKC"), 178 - titleX), titleX, 46);
    pdf.setFontSize(title.startsWith("DAY") ? 47 : 27);
    pdf.text(pdf.splitTextToSize(title, 178 - titleX), titleX, 70);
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
    pdf.setFillColor(navy).circle(left, y - 1.2, 0.85, "F");
    pdf.setFont("helvetica", "bold").setTextColor(navy).text(label, left + 4, y);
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
    banner("MUSAFIRI TRAVELS  /  " + plan.input.to, "DAY-" + String(index + 1).padStart(2, "0"), photos[index]);
    y = 125;
    const highlight = photos[index]?.photo.name;
    if (highlight && !highlight.endsWith("· destination view") && !highlight.endsWith("· illustrative mountain view")) {
      pdf.setFont("helvetica", "bold").setFontSize(19).setTextColor("#171717");
      const lines: string[] = pdf.splitTextToSize(highlight.normalize("NFKC"), 146);
      pdf.text(lines, left, y, { horizontalScale: 1, charSpace: 0 });
      y += lines.length * 7 + 4;
    }
    for (const activity of [day.morning, day.afternoon, day.evening]) {
      pdf.setFont("helvetica", "normal").setFontSize(13).setTextColor("#222222");
      const lines: string[] = pdf.splitTextToSize(activity.normalize("NFKC"), 119);
      if (y + lines.length * 6 > 216) {
        pdf.addPage();
        banner("MUSAFIRI TRAVELS", "Continued");
        y = 96;
        pdf.setFont("helvetica", "normal").setFontSize(13).setTextColor("#222222");
      }
      pdf.setFillColor("#222222").circle(42, y - 1.2, .7, "F");
      pdf.text(lines, 47, y, { lineHeightFactor: 1.28, horizontalScale: 1, charSpace: 0 });
      y += lines.length * 6 + 5;
    }
    if (day.estimatedCost !== null) write("Estimated local cost", plan.input.currency + " " + day.estimatedCost);
  });
  pdf.addPage();
  pdf.setFillColor(navy).rect(0, 0, width, 262.5, "F");
  if (cover) pdf.addImage(cover.image, "JPEG", 0, 0, width, 262.5);
  pdf.setFillColor("#ffffff").rect(21, 21, 168, 222, "F");
  drawLogo(164, 24);
  pdf.setFont("helvetica", "bold").setFontSize(19).setTextColor("#171717");
  pdf.text("THINGS TO CARRY", 30, 39);
  const essentials = ["Backpack", "Raincoat", "Trekking shoes", "Sunscreen and lip balm", "Photo ID", "Personal medicines", "Power bank", "Warm jacket", "Reusable water bottle"];
  const illustrations = await Promise.all(essentials.map((_, index) => pdfPhoto("/musafiri/carry-" + index + ".png", 145, 145)));
  essentials.forEach((name, index) => {
    const x = 49 + index % 3 * 56;
    const top = 48 + Math.floor(index / 3) * 57;
    const illustration = illustrations[index];
    if (illustration) pdf.addImage(illustration, "JPEG", x - 18, top, 36, 36);
    pdf.setFont("helvetica", "normal").setFontSize(10).setTextColor(navy);
    pdf.text(pdf.splitTextToSize(name, 47), x, top + 42, { align: "center" });
  });
  if (cover) {
    pdf.setFontSize(7).textWithLink(cover.photo.attribution ?? "Photo source and licence", left, 232, { url: cover.photo.creditUrl });
  }

  const pageCount = pdf.getNumberOfPages();
  for (let page = 2; page <= pageCount; page++) {
    pdf.setPage(page).setTextColor("#23483b").setFont("helvetica", "normal").setFontSize(9);
    pdf.text("Musafiri Travels", left, 226);
    pdf.text(page + " / " + pageCount, width - left, 226, { align: "right" });
  }
  const filename = plan.input.to.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 55);
  pdf.save((filename || "musafiri") + "-itinerary.pdf");
}

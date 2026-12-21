import { jsPDF } from "jspdf";

export type CertificateData = {
  employeeName: string;
  employeeId: string;
  courseTitle: string;
  completionDate: string;
  score: number;
  passingMarks: number;
  certificateId: string;
  organizationName?: string;
  logoUrl?: string;
  signatureUrl?: string;
};

async function loadCertificateImage(url?: string): Promise<string | undefined> {
  if (!url) return undefined;
  const response = await fetch(url, { credentials: "omit", cache: "no-store" });
  if (!response.ok) {
    throw new Error("Unable to load the organization certificate image.");
  }
  const blob = await response.blob();
  if (!["image/jpeg", "image/png", "image/webp"].includes(blob.type)) {
    throw new Error(
      "The organization certificate image has an unsupported format.",
    );
  }

  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Unable to prepare the organization certificate image.");
  }
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas.toDataURL("image/png");
}

export async function generateCertificate(data: CertificateData) {
  const [logo, signature] = await Promise.all([
    loadCertificateImage(data.logoUrl),
    loadCertificateImage(data.signatureUrl),
  ]);
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 297;
  const pageHeight = 210;

  // Background
  pdf.setFillColor(250, 249, 246);
  pdf.rect(0, 0, pageWidth, pageHeight, "F");

  // Outer gold border
  pdf.setDrawColor(183, 145, 73);
  pdf.setLineWidth(1.2);
  pdf.rect(7, 7, pageWidth - 14, pageHeight - 14);

  // Inner navy border
  pdf.setDrawColor(19, 38, 65);
  pdf.setLineWidth(0.5);
  pdf.rect(11, 11, pageWidth - 22, pageHeight - 22);

  // Decorative corner accents
  pdf.setFillColor(183, 145, 73);
  const corners = [
    [15, 15],
    [pageWidth - 15, 15],
    [15, pageHeight - 15],
    [pageWidth - 15, pageHeight - 15],
  ];

  corners.forEach(([x, y]) => {
    pdf.circle(x, y, 1.5, "F");
  });

  // Top brand
  pdf.setTextColor(19, 38, 65);
  pdf.setFont("helvetica", "bold");
  if (logo) {
    pdf.addImage(logo, "PNG", 126, 14, 45, 17, undefined, "FAST");
    pdf.setFontSize(9);
    pdf.text(data.organizationName || "PHAUSE", pageWidth / 2, 35, {
      align: "center",
    });
  } else {
    pdf.setFontSize(17);
    pdf.text(data.organizationName || "PHAUSE", pageWidth / 2, 28, {
      align: "center",
    });
  }

  pdf.setDrawColor(183, 145, 73);
  pdf.setLineWidth(0.6);
  const brandDividerY = logo ? 40 : 33;
  pdf.line(115, brandDividerY, 182, brandDividerY);

  // Certificate heading
  pdf.setTextColor(183, 145, 73);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.text("CERTIFICATE OF COMPLETION", pageWidth / 2, 46, {
    align: "center",
  });

  pdf.setTextColor(19, 38, 65);
  pdf.setFont("times", "normal");
  pdf.setFontSize(27);
  pdf.text("This certificate is proudly presented to", pageWidth / 2, 65, {
    align: "center",
  });

  // Employee name
  pdf.setTextColor(19, 38, 65);
  pdf.setFont("times", "bold");
  pdf.setFontSize(32);

  const employeeName = data.employeeName.trim().slice(0, 55) || "Employee";

  pdf.text(employeeName, pageWidth / 2, 85, {
    align: "center",
    maxWidth: 235,
  });

  // Gold underline
  pdf.setDrawColor(183, 145, 73);
  pdf.setLineWidth(0.8);
  pdf.line(83, 91, 214, 91);

  // Completion statement
  pdf.setTextColor(75, 82, 92);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  pdf.text(
    "For successfully completing the cybersecurity training programme",
    pageWidth / 2,
    105,
    { align: "center" },
  );

  // Course title
  pdf.setTextColor(19, 38, 65);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);

  const courseLines = pdf.splitTextToSize(data.courseTitle, 220);
  pdf.text(courseLines, pageWidth / 2, 119, {
    align: "center",
  });

  // Achievement details
  const detailsY = 151;
  const columns = [
    {
      x: 70,
      label: "ASSESSMENT SCORE",
      value: `${data.score}%`,
    },
    {
      x: 148.5,
      label: "PASSING MARK",
      value: `${data.passingMarks}%`,
    },
    {
      x: 227,
      label: "COMPLETION DATE",
      value: data.completionDate,
    },
  ];

  columns.forEach((item) => {
    pdf.setTextColor(183, 145, 73);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.text(item.label, item.x, detailsY, { align: "center" });

    pdf.setTextColor(19, 38, 65);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.text(item.value, item.x, detailsY + 9, { align: "center" });
  });

  // Footer separator
  pdf.setDrawColor(210, 204, 193);
  pdf.setLineWidth(0.4);
  if (signature) {
    pdf.addImage(signature, "PNG", 124, 164, 49, 13, undefined, "FAST");
    pdf.setTextColor(75, 82, 92);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.text("Authorized signature", pageWidth / 2, 180, { align: "center" });
  }
  pdf.line(30, 184, 267, 184);

  // Employee ID
  pdf.setTextColor(75, 82, 92);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.text(`Employee ID: ${data.employeeId || "N/A"}`, 30, 190);

  // Certificate ID
  pdf.text(`Certificate ID: ${data.certificateId}`, 30, 196);

  // Brand footer
  pdf.setTextColor(19, 38, 65);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.text(data.organizationName || "PHAUSE", 267, 190, { align: "right" });

  pdf.setTextColor(120, 120, 120);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7);
  pdf.text("Security Awareness & Professional Learning", 267, 196, {
    align: "right",
  });

  // PDF metadata
  pdf.setProperties({
    title: `Certificate - ${data.courseTitle}`,
    subject: "Training Course Completion Certificate",
    author: "Phause",
    creator: "Phause Training Platform",
  });

  const safeName = employeeName
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "");

  pdf.save(`Phause-Certificate-${safeName || "Employee"}.pdf`);
}


import { jsPDF } from "jspdf";
import { toBrandingProxyUrl } from "@/features/training/certificate-branding";

export type CertificateData = {
  employeeName: string;
  employeeId: string;
  courseTitle: string;
  completionDate: string;
  score: number;
  certificateId: string;
  organizationName?: string;
  logoUrl?: string;
  signatureUrl?: string;
};

async function loadCertificateImage(
  url?: string,
): Promise<string | undefined> {
  if (!url) return undefined;

  const response = await fetch(url, {
    credentials: "omit",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to load the organization certificate image.");
  }

  const blob = await response.blob();

  if (!["image/jpeg", "image/png", "image/webp"].includes(blob.type)) {
    throw new Error("The certificate image has an unsupported format.");
  }

  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");

  canvas.width = bitmap.width;
  canvas.height = bitmap.height;

  const context = canvas.getContext("2d");

  if (!context) {
    bitmap.close();
    throw new Error("Unable to prepare the certificate image.");
  }

  context.drawImage(bitmap, 0, 0);
  bitmap.close();

  return canvas.toDataURL("image/png");
}

export async function generateCertificate(data: CertificateData) {
  const [logo, signature] = await Promise.all([
    loadCertificateImage(
      data.logoUrl ? toBrandingProxyUrl(data.logoUrl) : "/logo/phause-logo.png",
    ),
    loadCertificateImage(
      data.signatureUrl ? toBrandingProxyUrl(data.signatureUrl) : undefined,
    ),
  ]);

  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const W = 297;
  const H = 210;
  const center = W / 2;

  // --------------------------------------------------
  // COLOR PALETTE
  // --------------------------------------------------

  const navy = [19, 38, 65] as const;
  const gold = [183, 145, 73] as const;
  const muted = [104, 111, 122] as const;
  const ivory = [250, 249, 246] as const;
  const lightGold = [232, 222, 201] as const;

  // --------------------------------------------------
  // BACKGROUND
  // --------------------------------------------------

  pdf.setFillColor(...ivory);
  pdf.rect(0, 0, W, H, "F");

  // Subtle decorative side panel
  pdf.setFillColor(244, 241, 234);
  pdf.rect(0, 0, 9, H, "F");

  pdf.setFillColor(...navy);
  pdf.rect(0, 0, 3, H, "F");

  // Outer border
  pdf.setDrawColor(...lightGold);
  pdf.setLineWidth(0.5);
  pdf.rect(9, 9, W - 18, H - 18);

  // Main border
  pdf.setDrawColor(...gold);
  pdf.setLineWidth(0.8);
  pdf.rect(13, 13, W - 26, H - 26);

  // Top and bottom decorative lines
  pdf.setDrawColor(...navy);
  pdf.setLineWidth(0.35);
  pdf.line(28, 19, W - 28, 19);
  pdf.line(28, H - 19, W - 28, H - 19);

  // --------------------------------------------------
  // LOGO
  // --------------------------------------------------

  if (logo) {
    const logoBoxWidth = 42;
    const logoBoxHeight = 19;
    const logoProperties = pdf.getImageProperties(logo);
    const logoScale = Math.min(
      logoBoxWidth / logoProperties.width,
      logoBoxHeight / logoProperties.height,
    );
    const logoWidth = logoProperties.width * logoScale;
    const logoHeight = logoProperties.height * logoScale;

    pdf.addImage(
      logo,
      "PNG",
      center - logoWidth / 2,
      25 + (logoBoxHeight - logoHeight) / 2,
      logoWidth,
      logoHeight,
      undefined,
      "FAST",
    );
  } else {
    pdf.setTextColor(...navy);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(19);
    pdf.text("PHAUSE", center, 38, { align: "center" });
  }

  // Small gold divider
  pdf.setDrawColor(...gold);
  pdf.setLineWidth(0.8);
  pdf.line(center - 20, 49, center + 20, 49);

  // --------------------------------------------------
  // CERTIFICATE HEADING
  // --------------------------------------------------

  pdf.setTextColor(...gold);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);

  pdf.text("CERTIFICATE OF COMPLETION", center, 62, {
    align: "center",
    charSpace: 2,
  });

  pdf.setTextColor(...navy);
  pdf.setFont("times", "normal");
  pdf.setFontSize(25);

  pdf.text("Presented with recognition to", center, 79, {
    align: "center",
  });

  // --------------------------------------------------
  // EMPLOYEE NAME
  // --------------------------------------------------

  const employeeName =
    data.employeeName.trim().slice(0, 65) || "Employee";

  pdf.setTextColor(...navy);
  pdf.setFont("times", "bold");
  pdf.setFontSize(32);

  const nameLines = pdf.splitTextToSize(employeeName, 230);

  pdf.text(nameLines, center, 99, {
    align: "center",
    lineHeightFactor: 1.2,
  });

  const nameBottom = 99 + (nameLines.length - 1) * 12;

  // Elegant underline
  pdf.setDrawColor(...gold);
  pdf.setLineWidth(0.9);
  pdf.line(center - 48, nameBottom + 5, center + 48, nameBottom + 5);

  // --------------------------------------------------
  // COMPLETION STATEMENT
  // --------------------------------------------------

  const statementY = nameBottom + 17;

  pdf.setTextColor(...muted);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);

  pdf.text(
    "For successfully completing the training programme",
    center,
    statementY,
    { align: "center" },
  );

  // --------------------------------------------------
  // COURSE TITLE
  // --------------------------------------------------

  pdf.setTextColor(...navy);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(15);

  const courseLines = pdf.splitTextToSize(data.courseTitle, 215);

  pdf.text(courseLines, center, statementY + 12, {
    align: "center",
    lineHeightFactor: 1.2,
  });

  // --------------------------------------------------
  // ACHIEVEMENT DETAILS
  // --------------------------------------------------

  const detailsY = 157;

  const details = [
    {
      x: 75,
      label: "ASSESSMENT SCORE",
      value: `${data.score}%`,
    },
    {
      x: 148.5,
      label: "COMPLETION DATE",
      value: data.completionDate,
    },
  ];

  details.forEach((item) => {
    pdf.setTextColor(...gold);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7);

    pdf.text(item.label, item.x, detailsY, {
      align: "center",
      charSpace: 0.8,
    });

    pdf.setTextColor(...navy);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);

    pdf.text(item.value, item.x, detailsY + 9, {
      align: "center",
    });
  });

  // --------------------------------------------------
  // FOOTER SEPARATOR
  // --------------------------------------------------

  pdf.setDrawColor(...lightGold);
  pdf.setLineWidth(0.5);
  pdf.line(28, 180, W - 28, 180);

  // --------------------------------------------------
  // EMPLOYEE AND CERTIFICATE INFORMATION
  // --------------------------------------------------

  pdf.setTextColor(...muted);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7.5);

  pdf.text(
    `EMPLOYEE ID  ${data.employeeId || "N/A"}`,
    30,
    190,
  );

  pdf.text(
    `CERTIFICATE ID  ${data.certificateId}`,
    30,
    196,
  );

  // --------------------------------------------------
  // ORGANIZATION SIGNATURE - BOTTOM RIGHT
  // --------------------------------------------------

  const signatureX = 224;
  const signatureWidth = 39;

  if (signature) {
    pdf.addImage(
      signature,
      "PNG",
      signatureX,
      162,
      signatureWidth,
      12,
      undefined,
      "FAST",
    );
  } else {
    pdf.setTextColor(...navy);
    pdf.setFont("times", "italic");
    pdf.setFontSize(22);
    pdf.text("Phause", signatureX + signatureWidth / 2, 174, {
      align: "center",
    });
  }

  pdf.setDrawColor(...gold);
  pdf.setLineWidth(0.45);

  pdf.line(signatureX - 2, 179, signatureX + signatureWidth + 2, 179);

  pdf.setTextColor(...navy);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);

  pdf.text(
    data.organizationName || "Authorized Organization",
    signatureX + signatureWidth / 2,
    186,
    {
      align: "center",
      maxWidth: 65,
    },
  );

  pdf.setTextColor(...muted);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7);

  pdf.text("Authorized Signatory", signatureX + signatureWidth / 2, 192, {
    align: "center",
  });

  // --------------------------------------------------
  // PDF METADATA
  // --------------------------------------------------

  pdf.setProperties({
    title: `Certificate - ${data.courseTitle}`,
    subject: "Training Course Completion Certificate",
    author: data.organizationName || "Phause",
    creator: "Phause Training Platform",
  });

  // --------------------------------------------------
  // DOWNLOAD
  // --------------------------------------------------

  const safeName = employeeName
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "");

  pdf.save(`Phause-Certificate-${safeName || "Employee"}.pdf`);
}


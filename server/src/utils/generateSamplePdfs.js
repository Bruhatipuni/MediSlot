import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isVercel = process.env.VERCEL === '1';
const reportsDir = isVercel ? '/tmp' : path.join(__dirname, '../../uploads/reports');
try {
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }
} catch (e) {
  console.warn('[PDF Warning]:', e.message);
}

export const SEEDED_REPORT_TEMPLATES = {
  'report-Lipid_ECG_Panel-': {
    findings:
      '12-Lead ECG demonstrates normal sinus rhythm with heart rate of 74 bpm. No pathological ST-T changes or Q waves. PR and QTc intervals within physiological limits.',
    parameters: [
      { name: 'Total Cholesterol', value: '185 mg/dL', refRange: '125 - 200 mg/dL' },
      { name: 'HDL (Good Cholesterol)', value: '48 mg/dL', refRange: '> 40 mg/dL' },
      { name: 'LDL (Bad Cholesterol)', value: '110 mg/dL', refRange: '< 100 mg/dL (Borderline)' },
      { name: 'Triglycerides', value: '135 mg/dL', refRange: '< 150 mg/dL' },
      { name: 'Resting Heart Rate', value: '74 bpm', refRange: '60 - 100 bpm' },
    ],
    advice:
      'Maintain low-sodium Mediterranean diet. Aerobic exercise 30 minutes daily 5 times a week. Repeat lipid panel in 6 months.',
  },
  'report-CBC_Influenza_Panel-': {
    findings:
      'Mild reactive leukocytosis consistent with acute viral upper respiratory infection. Platelet count and red cell indices are preserved.',
    parameters: [
      { name: 'Hemoglobin (Hb)', value: '14.8 g/dL', refRange: '13.5 - 17.5 g/dL' },
      { name: 'Total Leukocyte Count (WBC)', value: '9,400 /cu.mm', refRange: '4,000 - 11,000 /cu.mm' },
      { name: 'Platelet Count', value: '2.6 Lakhs /cu.mm', refRange: '1.5 - 4.5 Lakhs' },
      { name: 'Erythrocyte Sedimentation Rate (ESR)', value: '14 mm/1st hr', refRange: '0 - 15 mm/1st hr' },
    ],
    advice:
      'Ensure oral hydration with electrolyte soups. Complete 3-day course of prescribed medication.',
  },
  'report-Skin_Allergy_Panel-': {
    findings:
      'Positive wheal-and-flare reaction observed towards dermatophagoides pteronyssinus (house dust mite). No systemic anaphylaxis.',
    parameters: [
      { name: 'Dust Mite Extract', value: 'Positive (++++)', refRange: 'Negative' },
      { name: 'Grass Pollen Mix', value: 'Negative', refRange: 'Negative' },
      { name: 'Animal Dander', value: 'Negative', refRange: 'Negative' },
    ],
    advice: 'Use hypoallergenic mattress protectors. Avoid woolens directly against the dermis.',
  },
};

export const getSeededTemplateByFileName = (fileName = '') => {
  const prefix = Object.keys(SEEDED_REPORT_TEMPLATES).find((key) => fileName.startsWith(key));
  return prefix ? SEEDED_REPORT_TEMPLATES[prefix] : null;
};

export const createPdfReport = (filename, title, patientName, doctorName, date, details) => {
  return new Promise((resolve) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('error', (err) => {
        console.warn('[PDF generation error]:', err.message);
        resolve(null);
      });
      doc.on('end', () => {
        const buffer = Buffer.concat(chunks);
        try {
          if (filename) {
            const filePath = path.join(reportsDir, filename);
            fs.writeFileSync(filePath, buffer);
          }
        } catch (writeErr) {
          console.warn('[PDF write warning]:', writeErr.message);
        }
        resolve(buffer);
      });

    // Header styling
    doc
      .rect(0, 0, doc.page.width, 100)
      .fill('#0284c7');

    doc
      .fillColor('#ffffff')
      .fontSize(22)
      .text('MediSlot Healthcare Network', 50, 30, { align: 'left' })
      .fontSize(11)
      .text('Official Clinical Diagnostic & Consultation Summary', 50, 60);

    // Metadata box
    doc
      .rect(50, 120, doc.page.width - 100, 100)
      .strokeColor('#e2e8f0')
      .lineWidth(1)
      .stroke();

    doc
      .fillColor('#0f172a')
      .fontSize(12)
      .text(`Report Title: ${title}`, 70, 135)
      .text(`Patient Name: ${patientName}`, 70, 155)
      .text(`Consulting Doctor: ${doctorName}`, 70, 175)
      .text(`Date of Issue: ${date}`, 350, 135)
      .text(`Status: Verified & Signed`, 350, 155)
      .text(`Facility: MediSlot Specialty Center`, 350, 175);

    // Report Content
    doc
      .fontSize(14)
      .fillColor('#0284c7')
      .text('Clinical Observations & Diagnostic Findings', 50, 245);

    doc
      .moveTo(50, 265)
      .lineTo(doc.page.width - 50, 265)
      .strokeColor('#cbd5e1')
      .stroke();

    doc
      .fontSize(11)
      .fillColor('#334155')
      .text(details.findings || 'All evaluated parameters conform to clinical reference standards.', 50, 280, {
        width: doc.page.width - 100,
        lineGap: 4,
      });

    // Laboratory Values / Test Table
    if (details.parameters && details.parameters.length > 0) {
      doc
        .fontSize(13)
        .fillColor('#0284c7')
        .text('Detailed Parameter Breakdown', 50, 380);

      let currentY = 405;
      details.parameters.forEach((item) => {
        doc
          .fontSize(10)
          .fillColor('#1e293b')
          .text(item.name, 60, currentY)
          .text(item.value, 260, currentY)
          .fillColor('#64748b')
          .text(`(Ref: ${item.refRange})`, 380, currentY);
        currentY += 22;
      });
    }

    // Prescription / Advice
    doc
      .fontSize(13)
      .fillColor('#0284c7')
      .text('Medical Advice & Recommended Follow-up', 50, 560);

    doc
      .fontSize(10)
      .fillColor('#334155')
      .text(details.advice || 'Continue prescribed regimen. Report immediately if symptoms exacerbate.', 50, 580, {
        width: doc.page.width - 100,
        lineGap: 4,
      });

    // Footer
    doc
      .fontSize(9)
      .fillColor('#94a3b8')
      .text('This is a computer-generated medical record authorized by MediSlot Clinical Information Systems.', 50, 750, {
        align: 'center',
      });

    doc.end();
  } catch (err) {
    console.warn('[PDF generation error]:', err.message);
    resolve(null);
  }
  });
};

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const INR = (n) => `INR ${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

function drawBarChart(doc, { x, y, width, height, bars, title, subtitle }) {
  const maxVal = Math.max(1, ...bars.map((b) => b.val));
  const chartBottom = y + height;
  const labelH = 10;
  const plotH = height - labelH - 8;
  const gap = 3;
  const barW = Math.max(4, (width - gap * (bars.length + 1)) / bars.length);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 30, 30);
  doc.text(title, x, y - 10);

  if (subtitle) {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(110, 110, 110);
    doc.text(subtitle, x, y - 3);
  }

  doc.setDrawColor(220, 220, 220);
  doc.line(x, chartBottom - labelH, x + width, chartBottom - labelH);

  bars.forEach((bar, i) => {
    const bx = x + gap + i * (barW + gap);
    const bh = bar.val > 0 ? Math.max(2, (bar.val / maxVal) * plotH) : 1;
    const by = chartBottom - labelH - bh;

    doc.setFillColor(37, 99, 235);
    doc.roundedRect(bx, by, barW, bh, 1, 1, 'F');

    doc.setFontSize(7);
    doc.setTextColor(100, 100, 100);
    doc.text(String(bar.label), bx + barW / 2, chartBottom - 2, { align: 'center' });
  });
}

function drawHorizontalBars(doc, { x, y, width, rows, title, subtitle }) {
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 30, 30);
  doc.text(title, x, y);

  if (subtitle) {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(110, 110, 110);
    doc.text(subtitle, x, y + 6);
  }

  const maxVal = Math.max(1, ...rows.map((r) => r.val));
  const colors = [
    [244, 63, 94],
    [245, 158, 11],
    [14, 165, 233],
    [139, 92, 246],
    [16, 185, 129],
  ];
  let cy = y + 14;

  rows.forEach((row, i) => {
    const barW = (row.val / maxVal) * (width - 70);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(40, 40, 40);
    doc.text(row.label, x, cy);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text(INR(row.val), x + width, cy, { align: 'right' });

    doc.setFillColor(240, 240, 240);
    doc.roundedRect(x, cy + 3, width - 70, 5, 1, 1, 'F');
    const [r, g, b] = colors[i % colors.length];
    doc.setFillColor(r, g, b);
    doc.roundedRect(x, cy + 3, Math.max(2, barW), 5, 1, 1, 'F');
    cy += 16;
  });

  return cy;
}

/**
 * Generate TransitOps analytics PDF with KPIs, charts, and full data tables.
 */
export function exportAnalyticsPdf({
  orgName,
  kpis,
  revenueByMonth,
  costliest,
  vehicles,
  trips,
  fuelLogs,
  maintenance,
  expenses,
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentW = pageW - margin * 2;
  const generatedAt = new Date().toLocaleString('en-IN');

  // Cover / header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 36, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('TransitOps Analytics Report', margin, 16);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(orgName || 'Organization', margin, 24);
  doc.setFontSize(8);
  doc.setTextColor(180, 190, 210);
  doc.text(`Generated ${generatedAt}`, margin, 30);

  let y = 46;

  // KPI cards
  doc.setTextColor(30, 30, 30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Key Performance Indicators', margin, y);
  y += 6;

  const kpiCards = [
    { label: 'Fuel Efficiency', value: kpis.fuelEfficiency > 0 ? `${kpis.fuelEfficiency.toFixed(1)} km/L` : '—' },
    { label: 'Fleet Utilization', value: `${kpis.utilization}%` },
    { label: 'Operational Cost', value: INR(kpis.totalOperationalCost) },
    { label: 'Vehicle ROI', value: `${kpis.calculatedROI.toFixed(1)}%` },
    { label: 'Total Revenue', value: INR(kpis.totalRevenue) },
    { label: 'Fuel Cost', value: INR(kpis.fuelCostTotal) },
    { label: 'Maintenance Cost', value: INR(kpis.maintenanceTotal) },
    { label: 'Other Expenses', value: INR(kpis.expenseTotal) },
  ];

  const colW = contentW / 4;
  kpiCards.forEach((kpi, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const cx = margin + col * colW;
    const cy = y + row * 22;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(cx, cy, colW - 3, 18, 2, 2, 'FD');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.text(kpi.label.toUpperCase(), cx + 3, cy + 6);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(kpi.value, cx + 3, cy + 13);
  });

  y += 50;

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text(
    'ROI = (Revenue - (Maintenance + Fuel + Expenses)) / Acquisition Cost',
    margin,
    y
  );
  y += 12;

  // Revenue chart
  drawBarChart(doc, {
    x: margin,
    y: y + 12,
    width: contentW,
    height: 55,
    bars: revenueByMonth.map((m) => ({ label: m.month, val: m.val })),
    title: 'Monthly Revenue (Completed Trips)',
    subtitle: 'Last 12 months',
  });
  y += 78;

  // Costliest vehicles
  if (costliest.length > 0) {
    y = drawHorizontalBars(doc, {
      x: margin,
      y,
      width: contentW,
      rows: costliest.map((c) => ({ label: c.name, val: c.cost })),
      title: 'Top Costliest Vehicles',
      subtitle: 'Fuel + maintenance + expenses',
    });
    y += 8;
  }

  const ensureSpace = (needed) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const sectionTitle = (title) => {
    ensureSpace(20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin, y);
    y += 4;
  };

  const table = (head, body) => {
    autoTable(doc, {
      startY: y,
      head: [head],
      body: body.length > 0 ? body : [['No records']],
      margin: { left: margin, right: margin },
      styles: { fontSize: 7, cellPadding: 1.5 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      theme: 'grid',
    });
    y = (doc.lastAutoTable?.finalY || y) + 10;
  };

  // Vehicles
  sectionTitle(`Vehicles (${vehicles.length})`);
  table(
    ['Registration', 'Name', 'Type', 'Status', 'Region', 'Acquisition', 'Odometer'],
    vehicles.map((v) => [
      v.registrationNumber || '',
      v.name || '',
      v.type || '',
      v.status || '',
      v.region || '',
      Number(v.acquisitionCost || 0).toLocaleString('en-IN'),
      Number(v.odometer || 0).toLocaleString('en-IN'),
    ])
  );

  // Trips
  sectionTitle(`Trips (${trips.length})`);
  table(
    ['Route', 'Status', 'Vehicle', 'Driver', 'Cargo', 'Distance', 'Fuel', 'Revenue'],
    trips.map((t) => [
      `${t.source || ''} → ${t.destination || ''}`,
      t.status || '',
      t.vehicleRegistrationNumber || (t.vehicleId || '').slice(0, 8),
      t.driverName || (t.driverId || '').slice(0, 8),
      Number(t.cargoWeight || 0).toLocaleString('en-IN'),
      Number(t.actualDistance || t.plannedDistance || 0).toLocaleString('en-IN'),
      Number(t.fuelConsumed || 0).toLocaleString('en-IN'),
      Number(t.revenue || 0).toLocaleString('en-IN'),
    ])
  );

  // Fuel logs
  sectionTitle(`Fuel Logs (${fuelLogs.length})`);
  table(
    ['Vehicle', 'Liters', 'Cost/L', 'Total Cost', 'Odometer', 'Date'],
    fuelLogs.map((f) => [
      f.vehicleRegistrationNumber || (f.vehicleId || '').slice(0, 8),
      Number(f.liters || 0).toLocaleString('en-IN'),
      Number(f.costPerLiter || 0).toLocaleString('en-IN'),
      Number(f.totalCost || 0).toLocaleString('en-IN'),
      Number(f.odometerReading || 0).toLocaleString('en-IN'),
      f.fuelDate || f.dateCreated || '',
    ])
  );

  // Maintenance
  sectionTitle(`Maintenance (${maintenance.length})`);
  table(
    ['Vehicle', 'Type', 'Status', 'Cost', 'Start', 'End', 'Description'],
    maintenance.map((m) => [
      m.vehicleRegistrationNumber || (m.vehicleId || '').slice(0, 8),
      m.maintenanceType || '',
      m.status || '',
      Number(m.cost || 0).toLocaleString('en-IN'),
      m.startDate || '',
      m.endDate || '',
      (m.description || '').slice(0, 40),
    ])
  );

  // Expenses
  sectionTitle(`Expenses (${expenses.length})`);
  table(
    ['Category', 'Amount', 'Vehicle', 'Date', 'Notes'],
    expenses.map((e) => [
      e.category || e.expenseType || '',
      Number(e.amount || 0).toLocaleString('en-IN'),
      e.vehicleRegistrationNumber || (e.vehicleId || '').slice(0, 8),
      e.expenseDate || e.dateCreated || '',
      (e.notes || e.description || '').slice(0, 40),
    ])
  );

  // Footer page numbers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    doc.text(
      `TransitOps · ${orgName || 'Report'} · Page ${i} of ${pageCount}`,
      pageW / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    );
  }

  const safeName = (orgName || 'org').replace(/[^\w.-]+/g, '-');
  doc.save(`transitops-analytics-${safeName}.pdf`);
}

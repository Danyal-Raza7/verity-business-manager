
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function exportInventoryToPDF(stats: any[]) {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(20);
  doc.setTextColor(38, 57, 115); // Primary color
  doc.text("SABF Chemicals", 14, 20);
  
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text("STOCK INVENTORY SUMMARY", 14, 28);
  doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 33);
  
  const rows: any[][] = [];
  stats.forEach(s => {
    rows.push([s.name.toUpperCase()]);
    rows.push([`${Math.round(s.currentStock).toLocaleString()} Units`]);
  });

  autoTable(doc, {
    startY: 40,
    body: rows,
    theme: 'plain',
    styles: {
      fontSize: 10,
      cellPadding: 1,
    },
    columnStyles: {
      0: { cellWidth: 'auto' }
    },
    didParseCell: (data) => {
      if (data.row.index % 2 === 0) {
        // Product Name Row
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = 11;
        data.cell.styles.textColor = [38, 57, 115];
        data.cell.styles.cellPadding = { top: 5, bottom: 1, left: 2, right: 2 };
      } else {
        // Quantity Row
        data.cell.styles.textColor = [100, 100, 100];
        data.cell.styles.fontSize = 9;
        data.cell.styles.cellPadding = { top: 0, bottom: 5, left: 2, right: 2 };
      }
    }
  });

  doc.save(`SABF_Stock_Report_${new Date().toISOString().split('T')[0]}.pdf`);
}

export function exportDeliveryMemoPDF(sale: any) {
  const doc = new jsPDF();
  
  // Header section
  // Company Info (Top Right)
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(38, 57, 115);
  doc.text("SABF CHEMICALS", 200, 15, { align: "right" });
  
  doc.setFontSize(9);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(100);
  doc.text("STEP TO A BETTER FUTURE", 200, 20, { align: "right" });
  
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text("Plot # 123, Sector 15, Korangi Industrial Area, Karachi", 200, 26, { align: "right" });
  doc.text("Phone: +92 21 35000000 | Email: info@sabfchemicals.com", 200, 31, { align: "right" });

  doc.setDrawColor(38, 57, 115);
  doc.setLineWidth(0.8);
  doc.line(14, 36, 200, 36);

  // Title
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(38, 57, 115);
  doc.text("DELIVERY MEMO", 105, 48, { align: "center" });

  // Info Section
  doc.setFontSize(10);
  doc.setTextColor(0);
  doc.setFont("helvetica", "bold");
  doc.text("Customer Details:", 14, 60);
  doc.setFont("helvetica", "normal");
  doc.text(sale.customerName, 14, 65);
  
  doc.setFont("helvetica", "bold");
  doc.text("Date:", 150, 60);
  doc.setFont("helvetica", "normal");
  doc.text(new Date(sale.date).toLocaleDateString(), 175, 60);
  
  doc.setFont("helvetica", "bold");
  doc.text("DM Number:", 150, 67);
  doc.setFont("helvetica", "normal");
  doc.text(String(sale.dmNumber || "N/A").padStart(4, '0'), 175, 67);
  
  doc.setFont("helvetica", "bold");
  doc.text("P.O Number:", 150, 74);
  doc.setFont("helvetica", "normal");
  doc.text(sale.poNumber || "-", 175, 74);

  // Table
  const tableData = [
    [
      "1",
      sale.productName,
      "-", // Batch No
      "-", // Packing Size
      "-", // No of packs
      `${sale.quantity} KGS`,
      "KGS"
    ]
  ];

  autoTable(doc, {
    startY: 85,
    head: [["S.N", "Product Description", "Batch No.", "Packing Size", "N.o of packs", "Net Quantity", "UOM"]],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [38, 57, 115],
      textColor: [255, 255, 255],
      fontSize: 9,
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
      lineWidth: 0.1
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [50, 50, 50],
      halign: 'center',
      valign: 'middle',
      lineWidth: 0.1
    },
    columnStyles: {
      0: { cellWidth: 10 },
      1: { halign: 'left', cellWidth: 60 },
      2: { cellWidth: 25 },
      3: { cellWidth: 25 },
      4: { cellWidth: 25 },
      5: { cellWidth: 25 },
      6: { cellWidth: 20 },
    },
    margin: { left: 14, right: 14 }
  });

  // Footer section (Signs)
  const finalY = (doc as any).lastAutoTable.finalY + 40;

  doc.setDrawColor(0);
  doc.setLineWidth(0.2);
  doc.setFontSize(9);
  doc.setTextColor(0);
  doc.setFont("helvetica", "bold");

  // Prepared By
  doc.line(14, finalY + 15, 64, finalY + 15);
  doc.text("Prepared By", 39, finalY + 20, { align: "center" });

  // Approved By
  doc.line(80, finalY + 15, 130, finalY + 15);
  doc.text("Approved By", 105, finalY + 20, { align: "center" });

  // Received By
  doc.line(150, finalY + 15, 200, finalY + 15);
  doc.text("Received By", 175, finalY + 20, { align: "center" });

  doc.save(`Delivery_Memo_${String(sale.dmNumber).padStart(4, '0')}.pdf`);
}

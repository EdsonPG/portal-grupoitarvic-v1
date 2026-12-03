const express = require('express');
const router = express.Router();
const ExcelJS = require('exceljs');
const GeneratedReport = require('../models/GeneratedReport');

router.use((req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Usuario no autenticado' });
  }

  if (req.user.role !== 'admin' && req.user.role !== 'admin_operativo') {
    return res.status(403).json({
      success: false,
      message: 'Acceso denegado: Se requiere rol de administrador'
    });
  }

  next();
});

// GET all generated reports
router.get('/', async (req, res) => {
  try {
    if (req.user.role === 'admin_operativo') {
      // Solo sus propios reportes de actividades sin montos
      const reports = await GeneratedReport.find({
        reportType: { $in: ['actividades', 'reporte-actividades'] },
        generatedBy: req.user.name || req.user.userId
      }).select('-totalAmount');
      return res.json({ success: true, data: reports });
    }
    const reports = await GeneratedReport.find();
    res.json({ success: true, data: reports });
  } catch (error) {
    console.error('Error getting generated reports:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST save generated report
router.post('/', async (req, res) => {
  try {
    const reportData = { ...req.body };

    if (req.user.role === 'admin_operativo') {
      if (!['actividades', 'reporte-actividades', 'consolidado-tickets'].includes(reportData.reportType)) {
        return res.status(403).json({
          success: false,
          message: 'El Administrador Operativo solo puede generar reportes operativos sin montos.'
        });
      }
      reportData.totalAmount = 0;
    }
    
    if (!reportData.reportId) {
      reportData.reportId = `excel_${Date.now()}`;
    }
    if (!reportData.generatedBy || !String(reportData.generatedBy).trim()) {
      reportData.generatedBy = req.user.name || req.user.userId || 'Administrador';
    }
    
    const report = new GeneratedReport(reportData);
    await report.save();
    res.status(201).json({ success: true, data: report });
  } catch (error) {
    console.error('Error saving generated report:', error);
    res.status(400).json({ success: false, message: error.message });
  }
});

// PUT update / increment download count of a generated report
router.put('/:id', async (req, res) => {
  try {
    const reportId = req.params.id;
    const report = await GeneratedReport.findOne({ reportId: reportId });
    if (!report) {
      return res.status(404).json({ success: false, message: 'Reporte no encontrado' });
    }
    if (req.user.role === 'admin_operativo') {
      const allowedOwner = req.user.name || req.user.userId;
      if (!['actividades', 'reporte-actividades'].includes(report.reportType) || report.generatedBy !== allowedOwner) {
        return res.status(403).json({ success: false, message: 'No tienes permisos sobre este reporte del historial' });
      }
    }
    
    report.downloadCount += 1;
    report.lastDownload = new Date();
    await report.save();
    
    res.json({ success: true, data: report });
  } catch (error) {
    console.error('Error updating download count:', error);
    res.status(400).json({ success: false, message: error.message });
  }
});

// DELETE generated report from history
router.delete('/:id', async (req, res) => {
  try {
    const reportId = req.params.id;
    const existing = await GeneratedReport.findOne({ reportId: reportId });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Reporte no encontrado' });
    }
    if (req.user.role === 'admin_operativo') {
      const allowedOwner = req.user.name || req.user.userId;
      if (!['actividades', 'reporte-actividades'].includes(existing.reportType) || existing.generatedBy !== allowedOwner) {
        return res.status(403).json({ success: false, message: 'No tienes permisos para eliminar este reporte del historial' });
      }
    }
    await GeneratedReport.deleteOne({ reportId: reportId });
    res.json({ success: true, message: 'Reporte eliminado del historial' });
  } catch (error) {
    console.error('Error deleting generated report:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/generatedReports/export-excel — Exportación Excel Corporativa ARVIC (ExcelJS con estilos + 2 hojas)
router.post('/export-excel', async (req, res) => {
  try {
    const isPM = req.user.role === 'admin_operativo';
    const {
      reportType = 'general',
      title = 'REPORTE CORPORATIVO ARVIC',
      subtitle = '',
      sheetName = 'Resumen',
      fileName = `Reporte_ARVIC_${new Date().toISOString().split('T')[0]}.xlsx`,
      metadata = [],
      columns = [],
      rows = [],
      totalsRow = null,
      detailRows = []
    } = req.body || {};

    if (isPM && !['actividades', 'reporte-actividades', 'consolidado-tickets'].includes(reportType)) {
      return res.status(403).json({
        success: false,
        message: 'El Administrador Operativo solo puede exportar reportes operativos sin montos.'
      });
    }

    if (!Array.isArray(columns) || columns.length === 0) {
      return res.status(400).json({ success: false, message: 'Se requieren las columnas del reporte para exportar.' });
    }

    const safeColumns = isPM
      ? columns.filter(c => c.type !== 'currency')
      : columns;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Portal ARVIC';
    workbook.created = new Date();

    const ws = workbook.addWorksheet(String(sheetName || 'Resumen').slice(0, 31), {
      views: [{ state: 'frozen', ySplit: 0, showGridLines: true }]
    });

    const colCount = Math.max(4, safeColumns.length);
    ws.columns = safeColumns.map(col => ({
      key: col.key,
      width: Math.min(48, Math.max(12, Number(col.width) || 18))
    }));

    // Banner institucional ARVIC
    ws.mergeCells(1, 1, 1, colCount);
    const titleCell = ws.getCell(1, 1);
    titleCell.value = `GRUPO IT ARVIC — ${String(title).toUpperCase()}`;
    titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    ws.getRow(1).height = 30;

    let currentRowIdx = 2;
    if (subtitle) {
      ws.mergeCells(currentRowIdx, 1, currentRowIdx, colCount);
      const subCell = ws.getCell(currentRowIdx, 1);
      subCell.value = String(subtitle);
      subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFE2E8F0' } };
      subCell.alignment = { horizontal: 'center', vertical: 'middle' };
      subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
      ws.getRow(currentRowIdx).height = 20;
      currentRowIdx++;
    }

    // Metadatos
    const metaPairs = [
      ...(Array.isArray(metadata) ? metadata : []),
      { label: 'Emitido por', value: req.user.name || req.user.userId || 'Administrador' },
      { label: 'Fecha de emisión', value: new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) }
    ];

    currentRowIdx++; // Fila separadora
    for (let i = 0; i < metaPairs.length; i += 2) {
      const m1 = metaPairs[i];
      const m2 = metaPairs[i + 1];
      const r = ws.getRow(currentRowIdx);
      r.getCell(1).value = `${m1.label}:`;
      r.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF334155' } };
      r.getCell(2).value = m1.value || '—';
      r.getCell(2).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      if (m2 && colCount >= 4) {
        const rightStart = Math.max(3, Math.ceil(colCount / 2) + 1);
        r.getCell(rightStart).value = `${m2.label}:`;
        r.getCell(rightStart).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF334155' } };
        if (rightStart + 1 <= colCount) {
          r.getCell(rightStart + 1).value = m2.value || '—';
          r.getCell(rightStart + 1).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
        }
      }
      r.height = 18;
      currentRowIdx++;
    }

    currentRowIdx++; // Fila vacía antes de la tabla

    // Encabezado de tabla
    const headerRow = ws.getRow(currentRowIdx);
    headerRow.height = 24;
    safeColumns.forEach((col, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = col.header;
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B3A5C' } };
      cell.alignment = {
        horizontal: col.type === 'currency' || col.type === 'number' ? 'right' : (col.align || 'left'),
        vertical: 'middle',
        wrapText: true
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF0F172A' } },
        bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
        left: { style: 'thin', color: { argb: 'FF334155' } },
        right: { style: 'thin', color: { argb: 'FF334155' } }
      };
    });
    const headerRowNum = currentRowIdx;
    ws.views = [{ state: 'frozen', ySplit: headerRowNum, showGridLines: true }];
    currentRowIdx++;

    // Filas de datos
    const safeRows = Array.isArray(rows) ? rows : [];
    safeRows.forEach((rowObj, rIdx) => {
      const row = ws.getRow(currentRowIdx);
      const isZebra = rIdx % 2 === 1;
      safeColumns.forEach((col, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        const rawVal = rowObj?.[col.key];
        if (col.type === 'currency' || col.type === 'number') {
          const num = Number(rawVal);
          cell.value = Number.isFinite(num) ? num : 0;
          cell.numFmt = col.type === 'currency' ? '"$"#,##0.00' : (col.numFmt || '#,##0.00');
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else {
          cell.value = rawVal !== undefined && rawVal !== null ? String(rawVal) : '';
          cell.alignment = { horizontal: col.align || 'left', vertical: 'middle', wrapText: true };
        }
        cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
        if (isZebra) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        }
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
        };
      });
      row.height = 20;
      currentRowIdx++;
    });

    // Fila de totales
    if (totalsRow && typeof totalsRow === 'object') {
      const tRow = ws.getRow(currentRowIdx);
      tRow.height = 24;
      safeColumns.forEach((col, cIdx) => {
        const cell = tRow.getCell(cIdx + 1);
        const val = totalsRow[col.key];
        if (val !== undefined && val !== null && val !== '') {
          if (col.type === 'currency' || col.type === 'number') {
            const num = Number(val);
            cell.value = Number.isFinite(num) ? num : val;
            cell.numFmt = col.type === 'currency' ? '"$"#,##0.00' : (col.numFmt || '#,##0.00');
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
          } else {
            cell.value = String(val);
            cell.alignment = { horizontal: col.align || 'left', vertical: 'middle' };
          }
        }
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF1B3A5C' } },
          bottom: { style: 'medium', color: { argb: 'FF1B3A5C' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });
    }

    // Hoja 2: Detalle por Ticket y Actividad (si viene incluido)
    if (Array.isArray(detailRows) && detailRows.length > 0) {
      const ds = workbook.addWorksheet('Detalle por Actividad', {
        views: [{ state: 'frozen', ySplit: 1, showGridLines: true }]
      });
      ds.columns = [
        { header: 'Fecha', key: 'fecha', width: 14 },
        { header: 'Ticket', key: 'ticket', width: 16 },
        { header: 'Consultor', key: 'consultor', width: 24 },
        { header: 'Empresa', key: 'empresa', width: 22 },
        { header: 'Servicio / Proyecto', key: 'servicio', width: 24 },
        { header: 'Módulo', key: 'modulo', width: 16 },
        { header: 'Actividad Realizada', key: 'actividad', width: 44 },
        { header: 'Horas', key: 'horas', width: 11 },
        { header: 'Estado', key: 'estado', width: 14 },
        { header: 'Evidencias', key: 'evidencias', width: 12 }
      ];
      const dHead = ds.getRow(1);
      dHead.height = 24;
      dHead.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      dHead.eachCell(cell => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B3A5C' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      });

      detailRows.forEach((d, idx) => {
        const r = ds.addRow({
          fecha: d.fecha || (d.date ? new Date(d.date).toISOString().split('T')[0] : ''),
          ticket: d.ticket || d.ticketCode || '—',
          consultor: d.consultor || '',
          empresa: d.empresa || '',
          servicio: d.servicio || '',
          modulo: d.modulo || '',
          actividad: d.actividad || '',
          horas: Number(d.horas || 0),
          estado: d.estado || '',
          evidencias: Number(d.evidencias || 0)
        });
        r.height = 20;
        r.eachCell((cell, colNumber) => {
          cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
          if (idx % 2 === 1) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          }
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
          };
          if (colNumber === 8) {
            cell.numFmt = '0.00';
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
          } else if (colNumber === 10 || colNumber === 9 || colNumber === 1) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
          }
        });
      });
    }

    const cleanFileName = String(fileName || 'Reporte_ARVIC.xlsx').replace(/[^a-zA-Z0-9._-]/g, '_');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${cleanFileName}"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('❌ Error exportando Excel corporativo:', error);
    res.status(500).json({ success: false, message: error.message || 'Error generando archivo Excel corporativo' });
  }
});

module.exports = router;

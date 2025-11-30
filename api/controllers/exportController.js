import literatureService from '../services/literatureService.js';

class ExportController {
  async exportLiteratures(req, res) {
    try {
      const { ids, format = 'json' } = req.body;
      
      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({
          success: false,
          message: '文献ID列表不能为空'
        });
      }

      const literatures = [];
      for (const id of ids) {
        const literature = await literatureService.getLiteratureById(id);
        if (literature) {
          literatures.push(literature);
        }
      }

      if (literatures.length === 0) {
        return res.status(404).json({
          success: false,
          message: '未找到指定的文献'
        });
      }

      switch (format.toLowerCase()) {
        case 'json':
          return this.exportAsJSON(res, literatures);
        case 'csv':
          return this.exportAsCSV(res, literatures);
        case 'bibtex':
          return this.exportAsBibTeX(res, literatures);
        case 'ris':
          return this.exportAsRIS(res, literatures);
        default:
          return res.status(400).json({
            success: false,
            message: '不支持的导出格式'
          });
      }
    } catch (error) {
      console.error('Export literatures error:', error);
      res.status(500).json({
        success: false,
        message: '导出文献失败',
        error: error.message
      });
    }
  }

  exportAsJSON(res, literatures) {
    const filename = `literatures_export_${new Date().toISOString().slice(0, 10)}.json`;
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    res.json({
      exportDate: new Date().toISOString(),
      totalCount: literatures.length,
      literatures: literatures
    });
  }

  exportAsCSV(res, literatures) {
    const filename = `literatures_export_${new Date().toISOString().slice(0, 10)}.csv`;
    
    const headers = [
      '标题', '作者', '年份', '期刊', '卷', '期', '页码', 'DOI',
      '摘要', '关键词', '引用次数', '领域', '类型'
    ];
    
    const csvContent = [
      headers.join(','),
      ...literatures.map(lit => [
        `"${lit.title.replace(/"/g, '""')}"`,
        `"${lit.authors.join('; ').replace(/"/g, '""')}"`,
        lit.year,
        `"${lit.journal?.replace(/"/g, '""') || ''}"`,
        `"${lit.volume?.replace(/"/g, '""') || ''}"`,
        `"${lit.issue?.replace(/"/g, '""') || ''}"`,
        `"${lit.pages?.replace(/"/g, '""') || ''}"`,
        `"${lit.doi?.replace(/"/g, '""') || ''}"`,
        `"${lit.abstract.replace(/"/g, '""')}"`,
        `"${lit.keywords.join('; ').replace(/"/g, '""')}"`,
        lit.citations,
        `"${lit.field.replace(/"/g, '""')}"`,
        `"${lit.type.replace(/"/g, '""')}"`
      ].join(','))
    ].join('\n');
    
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    res.send('\uFEFF' + csvContent); // Add BOM for Excel compatibility
  }

  exportAsBibTeX(res, literatures) {
    const filename = `literatures_export_${new Date().toISOString().slice(0, 10)}.bib`;
    
    const bibtexEntries = literatures.map(lit => {
      const entryType = lit.type === 'review' ? 'article' : 'article';
      const key = `${lit.authors[0].split(' ')[0].toLowerCase()}${lit.year}${lit.id}`;
      
      return `@${entryType}{${key},
  title={${lit.title}},
  author={${lit.authors.join(' and ')}},
  journal={${lit.journal}},
  year={${lit.year}},
  volume={${lit.volume}},
  number={${lit.issue}},
  pages={${lit.pages}},
  doi={${lit.doi}},
  keywords={${lit.keywords.join(', ')}},
  abstract={${lit.abstract}},
  citations={${lit.citations}},
  field={${lit.field}}
}`;
    }).join('\n\n');
    
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    res.send(bibtexEntries);
  }

  exportAsRIS(res, literatures) {
    const filename = `literatures_export_${new Date().toISOString().slice(0, 10)}.ris`;
    
    const risEntries = literatures.map(lit => {
      return [
        'TY  - JOUR',
        `TI  - ${lit.title}`,
        `AU  - ${lit.authors.join('\nAU  - ')}`,
        `PY  - ${lit.year}`,
        `JO  - ${lit.journal}`,
        `VL  - ${lit.volume}`,
        `IS  - ${lit.issue}`,
        `SP  - ${lit.pages}`,
        `DO  - ${lit.doi}`,
        `KW  - ${lit.keywords.join('\nKW  - ')}`,
        `AB  - ${lit.abstract}`,
        `N1  - Citations: ${lit.citations}`,
        `N1  - Field: ${lit.field}`,
        'ER  - '
      ].join('\n');
    }).join('\n\n');
    
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    res.send(risEntries);
  }
}

export default new ExportController();
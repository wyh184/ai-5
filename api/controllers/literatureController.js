import literatureService from '../services/literatureService.js';

class LiteratureController {
  async searchLiteratures(req, res) {
    try {
      const { keyword, year, journal, author, page = 1, pageSize = 10 } = req.query;
      
      const searchParams = {
        keyword: keyword || '',
        year: year ? parseInt(year) : undefined,
        journal: journal || '',
        author: author || '',
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      };

      const result = await literatureService.searchLiteratures(searchParams);
      
      res.json({
        success: true,
        data: result.data,
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: Math.ceil(result.total / result.pageSize)
      });
    } catch (error) {
      console.error('Search literatures error:', error);
      res.status(500).json({
        success: false,
        message: '搜索文献失败',
        error: error.message
      });
    }
  }

  async getLiteratureDetail(req, res) {
    try {
      const { id } = req.params;
      
      if (!id) {
        return res.status(400).json({
          success: false,
          message: '文献ID不能为空'
        });
      }

      const literature = await literatureService.getLiteratureById(id);
      
      if (!literature) {
        return res.status(404).json({
          success: false,
          message: '文献不存在'
        });
      }

      res.json({
        success: true,
        data: literature
      });
    } catch (error) {
      console.error('Get literature detail error:', error);
      res.status(500).json({
        success: false,
        message: '获取文献详情失败',
        error: error.message
      });
    }
  }

  async getLiteratureAnalysis(req, res) {
    try {
      const { ids } = req.query;
      
      if (!ids) {
        return res.status(400).json({
          success: false,
          message: '文献ID列表不能为空'
        });
      }

      const literatureIds = ids.split(',');
      const analysis = await literatureService.getLiteratureAnalysis(literatureIds);
      
      res.json({
        success: true,
        data: analysis
      });
    } catch (error) {
      console.error('Get literature analysis error:', error);
      res.status(500).json({
        success: false,
        message: '获取文献分析结果失败',
        error: error.message
      });
    }
  }

  async getLiteratureTrends(req, res) {
    try {
      const { field, startYear, endYear } = req.query;
      
      const trends = await literatureService.getLiteratureTrends({
        field: field || 'all',
        startYear: startYear ? parseInt(startYear) : 2010,
        endYear: endYear ? parseInt(endYear) : new Date().getFullYear()
      });
      
      res.json({
        success: true,
        data: trends
      });
    } catch (error) {
      console.error('Get literature trends error:', error);
      res.status(500).json({
        success: false,
        message: '获取文献趋势失败',
        error: error.message
      });
    }
  }
}

export default new LiteratureController();
const mockLiteratures = [
  {
    id: '1',
    title: 'Machine Learning in Healthcare: A Review',
    authors: ['John Smith', 'Jane Doe', 'Robert Johnson'],
    year: 2023,
    journal: 'Journal of Medical AI',
    volume: '15',
    issue: '3',
    pages: '123-145',
    doi: '10.1234/jmai.2023.123',
    abstract: 'This comprehensive review explores the applications of machine learning in healthcare, covering diagnostic imaging, drug discovery, and personalized medicine. The study analyzes over 200 research papers and provides insights into current challenges and future directions.',
    keywords: ['machine learning', 'healthcare', 'AI', 'medical imaging'],
    citations: 156,
    field: 'Computer Science',
    type: 'review',
    pdfUrl: 'https://example.com/paper1.pdf',
    createdAt: '2023-01-15T00:00:00Z',
    updatedAt: '2023-06-20T00:00:00Z'
  },
  {
    id: '2',
    title: 'Deep Learning for Natural Language Processing',
    authors: ['Alice Wang', 'Bob Chen'],
    year: 2022,
    journal: 'AI Research Quarterly',
    volume: '8',
    issue: '2',
    pages: '67-89',
    doi: '10.5678/arq.2022.456',
    abstract: 'This paper presents novel deep learning architectures for natural language processing tasks, achieving state-of-the-art results on multiple benchmarks including sentiment analysis and machine translation.',
    keywords: ['deep learning', 'NLP', 'transformer', 'BERT'],
    citations: 234,
    field: 'Computer Science',
    type: 'research',
    pdfUrl: 'https://example.com/paper2.pdf',
    createdAt: '2022-08-10T00:00:00Z',
    updatedAt: '2023-03-15T00:00:00Z'
  },
  {
    id: '3',
    title: 'Climate Change Impact on Biodiversity',
    authors: ['Emma Wilson', 'David Brown', 'Sarah Davis'],
    year: 2021,
    journal: 'Environmental Science Review',
    volume: '22',
    issue: '4',
    pages: '201-225',
    doi: '10.9876/esr.2021.789',
    abstract: 'A comprehensive analysis of climate change effects on global biodiversity, examining species distribution shifts, extinction risks, and ecosystem changes across different biomes.',
    keywords: ['climate change', 'biodiversity', 'conservation', 'ecology'],
    citations: 412,
    field: 'Environmental Science',
    type: 'research',
    pdfUrl: 'https://example.com/paper3.pdf',
    createdAt: '2021-11-05T00:00:00Z',
    updatedAt: '2022-07-12T00:00:00Z'
  },
  {
    id: '4',
    title: 'Quantum Computing Algorithms and Applications',
    authors: ['Michael Zhang', 'Lisa Anderson'],
    year: 2023,
    journal: 'Quantum Information Processing',
    volume: '12',
    issue: '1',
    pages: '45-67',
    doi: '10.3456/qip.2023.012',
    abstract: 'This paper introduces new quantum algorithms for optimization problems and explores their practical applications in cryptography and machine learning.',
    keywords: ['quantum computing', 'algorithms', 'optimization', 'cryptography'],
    citations: 89,
    field: 'Physics',
    type: 'research',
    pdfUrl: 'https://example.com/paper4.pdf',
    createdAt: '2023-03-20T00:00:00Z',
    updatedAt: '2023-09-25T00:00:00Z'
  },
  {
    id: '5',
    title: 'Sustainable Urban Development Strategies',
    authors: ['Carlos Rodriguez', 'Maria Garcia', 'James Thompson'],
    year: 2022,
    journal: 'Urban Planning Review',
    volume: '18',
    issue: '3',
    pages: '156-178',
    doi: '10.7890/upr.2022.345',
    abstract: 'An interdisciplinary approach to sustainable urban development, integrating environmental, social, and economic factors for creating resilient cities.',
    keywords: ['sustainability', 'urban planning', 'green infrastructure', 'smart cities'],
    citations: 178,
    field: 'Urban Planning',
    type: 'review',
    pdfUrl: 'https://example.com/paper5.pdf',
    createdAt: '2022-05-12T00:00:00Z',
    updatedAt: '2023-01-30T00:00:00Z'
  }
];

class LiteratureService {
  async searchLiteratures(params) {
    const { keyword, year, journal, author, page, pageSize } = params;
    
    let filteredLiteratures = [...mockLiteratures];
    
    if (keyword) {
      filteredLiteratures = filteredLiteratures.filter(lit => 
        lit.title.toLowerCase().includes(keyword.toLowerCase()) ||
        lit.abstract.toLowerCase().includes(keyword.toLowerCase()) ||
        lit.keywords.some(k => k.toLowerCase().includes(keyword.toLowerCase()))
      );
    }
    
    if (year) {
      filteredLiteratures = filteredLiteratures.filter(lit => lit.year === year);
    }
    
    if (journal) {
      filteredLiteratures = filteredLiteratures.filter(lit => 
        lit.journal.toLowerCase().includes(journal.toLowerCase())
      );
    }
    
    if (author) {
      filteredLiteratures = filteredLiteratures.filter(lit =>
        lit.authors.some(a => a.toLowerCase().includes(author.toLowerCase()))
      );
    }
    
    const total = filteredLiteratures.length;
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const data = filteredLiteratures.slice(startIndex, endIndex);
    
    return {
      data,
      total,
      page,
      pageSize
    };
  }
  
  async getLiteratureById(id) {
    return mockLiteratures.find(lit => lit.id === id) || null;
  }
  
  async getLiteratureAnalysis(literatureIds) {
    const selectedLiteratures = mockLiteratures.filter(lit => 
      literatureIds.includes(lit.id)
    );
    
    const fieldDistribution = {};
    const yearDistribution = {};
    const journalDistribution = {};
    const citationStats = {
      total: 0,
      average: 0,
      max: 0,
      min: Infinity
    };
    
    selectedLiteratures.forEach(lit => {
      fieldDistribution[lit.field] = (fieldDistribution[lit.field] || 0) + 1;
      yearDistribution[lit.year] = (yearDistribution[lit.year] || 0) + 1;
      journalDistribution[lit.journal] = (journalDistribution[lit.journal] || 0) + 1;
      
      citationStats.total += lit.citations;
      citationStats.max = Math.max(citationStats.max, lit.citations);
      citationStats.min = Math.min(citationStats.min, lit.citations);
    });
    
    citationStats.average = citationStats.total / selectedLiteratures.length;
    citationStats.min = citationStats.min === Infinity ? 0 : citationStats.min;
    
    return {
      totalLiteratures: selectedLiteratures.length,
      fieldDistribution: Object.entries(fieldDistribution).map(([field, count]) => ({
        name: field,
        value: count
      })),
      yearDistribution: Object.entries(yearDistribution).map(([year, count]) => ({
        year: parseInt(year),
        count
      })),
      journalDistribution: Object.entries(journalDistribution).map(([journal, count]) => ({
        name: journal,
        value: count
      })),
      citationStatistics: citationStats,
      topKeywords: this.extractTopKeywords(selectedLiteratures),
      publicationTypes: this.extractPublicationTypes(selectedLiteratures)
    };
  }
  
  async getLiteratureTrends(params) {
    const { field, startYear, endYear } = params;
    
    const trends = [];
    for (let year = startYear; year <= endYear; year++) {
      const yearPapers = mockLiteratures.filter(lit => {
        const matchesYear = lit.year === year;
        const matchesField = field === 'all' || lit.field === field;
        return matchesYear && matchesField;
      });
      
      trends.push({
        year,
        count: yearPapers.length,
        citations: yearPapers.reduce((sum, lit) => sum + lit.citations, 0)
      });
    }
    
    return {
      field,
      startYear,
      endYear,
      trends,
      summary: {
        totalPapers: trends.reduce((sum, t) => sum + t.count, 0),
        totalCitations: trends.reduce((sum, t) => sum + t.citations, 0),
        averageGrowthRate: this.calculateGrowthRate(trends)
      }
    };
  }
  
  extractTopKeywords(literatures) {
    const keywordCount = {};
    literatures.forEach(lit => {
      lit.keywords.forEach(keyword => {
        keywordCount[keyword] = (keywordCount[keyword] || 0) + 1;
      });
    });
    
    return Object.entries(keywordCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([keyword, count]) => ({ name: keyword, value: count }));
  }
  
  extractPublicationTypes(literatures) {
    const typeCount = {};
    literatures.forEach(lit => {
      typeCount[lit.type] = (typeCount[lit.type] || 0) + 1;
    });
    
    return Object.entries(typeCount).map(([type, count]) => ({
      name: type,
      value: count
    }));
  }
  
  calculateGrowthRate(trends) {
    if (trends.length < 2) return 0;
    
    const firstYear = trends[0].count;
    const lastYear = trends[trends.length - 1].count;
    const years = trends.length - 1;
    
    return ((lastYear - firstYear) / firstYear / years * 100).toFixed(2);
  }
}

export default new LiteratureService();
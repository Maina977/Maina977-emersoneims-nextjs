// MODULE 13: FAULT CODES AI
// Inverter error codes with keyword search. Data: lib/solar/faultCodeReference.ts
// (2026-12-16; nine makes, each checked against the manual named in `source`).

import React, { useState, useCallback, useMemo } from 'react';
import { BRAND_REFERENCES } from '@/lib/solar/faultCodeReference';

// 2026-12-16: the search uses the same verified reference as the page below it (every make checked
// against its own manual, named in `source`). The older JSON catalogue (data/fault-codes.json) had
// unverified entries for seven makes; it stays on disk for /api/faults but is no longer searched here.
const SEVERITY_BY_CLEARS = { auto: 'info', restart: 'warning', fix: 'critical' } as const;
const FAULT_CODES: FaultCode[] = BRAND_REFERENCES.flatMap((b) =>
  b.codes.map((c) => ({
    code: c.code,
    brand: b.brand,
    title: c.name,
    description: c.meaning,
    severity: SEVERITY_BY_CLEARS[c.clears],
    cause: [c.meaning],
    solution: [c.action],
    relatedCodes: [],
    tags: [c.family],
    verified: true,
    source: b.manual,
  }))
);

export interface FaultCode {
  code: string;
  brand: string;
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical' | 'error';
  cause: string[];
  solution: string[];
  relatedCodes: string[];
  tags: string[];
  /** True only when the entry was checked against the manufacturer's manual named in `source`. */
  verified?: boolean;
  source?: string;
}

interface SemanticSearchIndex {
  codeTokens: Map<string, Set<string>>;
  tagIndex: Map<string, Set<string>>;
  brandIndex: Map<string, Set<string>>;
}

class FaultCodeSearchEngine {
  private faultCodes: FaultCode[] = [];
  private searchIndex: SemanticSearchIndex;

  constructor(data: FaultCode[]) {
    // Normalise sparse entries — many real-world catalogues omit optional
    // fields (title/cause/relatedCodes/tags). Fill safe defaults so the
    // engine never crashes on `for (const t of fault.tags)`.
    this.faultCodes = (data || []).map((f) => ({
      code: f.code,
      brand: f.brand || 'Unknown',
      title: f.title || f.code,
      description: f.description || '',
      severity: f.severity || 'info',
      cause: Array.isArray(f.cause) ? f.cause : (f.cause ? [String(f.cause)] : []),
      solution: Array.isArray(f.solution) ? f.solution : (f.solution ? [String(f.solution)] : []),
      relatedCodes: Array.isArray(f.relatedCodes) ? f.relatedCodes : [],
      tags: Array.isArray(f.tags) ? f.tags : [],
      verified: f.verified === true,
      source: f.source || 'Source not recorded',
    }));
    this.searchIndex = this.buildSearchIndex();
  }

  /**
   * Build semantic search index for fast lookups
   */
  private buildSearchIndex(): SemanticSearchIndex {
    const codeTokens = new Map<string, Set<string>>();
    const tagIndex = new Map<string, Set<string>>();
    const brandIndex = new Map<string, Set<string>>();

    for (const fault of this.faultCodes) {
      // Tokenize description and title for fuzzy matching
      const tokens = this.tokenize(`${fault.code} ${fault.title} ${fault.description}`);
      codeTokens.set(fault.code, new Set(tokens));

      // Index by tags
      for (const tag of fault.tags) {
        if (!tagIndex.has(tag)) tagIndex.set(tag, new Set());
        tagIndex.get(tag)!.add(fault.code);
      }

      // Index by brand
      if (!brandIndex.has(fault.brand)) brandIndex.set(fault.brand, new Set());
      brandIndex.get(fault.brand)!.add(fault.code);
    }

    return { codeTokens, tagIndex, brandIndex };
  }

  /**
   * Tokenize text for semantic search
   */
  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .split(/[\s\-_]+/)
      .filter(t => t.length > 2);
  }

  /**
   * Calculate Levenshtein distance for fuzzy matching
   */
  private levenshteinDistance(a: string, b: string): number {
    const m = a.length;
    const n = b.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (a[i - 1] === b[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1];
        } else {
          dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
        }
      }
    }

    return dp[m][n];
  }

  /**
   * Semantic search for fault codes
   */
  search(query: string, brand?: string): FaultCode[] {
    const queryTokens = this.tokenize(query);
    const results: Array<{ fault: FaultCode; score: number }> = [];

    for (const fault of this.faultCodes) {
      // Filter by brand if specified
      if (brand && fault.brand.toLowerCase() !== brand.toLowerCase()) continue;

      let score = 0;

      // Exact code match (highest priority)
      if (fault.code.toLowerCase() === query.toLowerCase()) {
        score += 100;
      }

      // Fuzzy code match
      const codeDist = this.levenshteinDistance(fault.code.toLowerCase(), query.toLowerCase());
      if (codeDist <= 2) score += 80 - codeDist * 10;

      // Token matching in title
      for (const token of queryTokens) {
        if (fault.title.toLowerCase().includes(token)) score += 15;
      }

      // Token matching in description
      for (const token of queryTokens) {
        if (fault.description.toLowerCase().includes(token)) score += 5;
      }

      // Tag matching
      for (const tag of fault.tags) {
        if (queryTokens.some(t => tag.includes(t))) score += 10;
      }

      if (score > 0) {
        results.push({ fault, score });
      }
    }

    // Sort by relevance score descending
    return results.sort((a, b) => b.score - a.score).map(r => r.fault);
  }

  /**
   * Get all fault codes for a specific brand
   */
  getFaultsByBrand(brand: string): FaultCode[] {
    return this.faultCodes.filter(f => f.brand.toLowerCase() === brand.toLowerCase());
  }

  /**
   * Get related codes
   */
  getRelatedCodes(code: string): FaultCode[] {
    const fault = this.faultCodes.find(f => f.code === code);
    if (!fault) return [];

    return fault.relatedCodes
      .map(relatedCode => this.faultCodes.find(f => f.code === relatedCode))
      .filter(Boolean) as unknown as FaultCode[];
  }

  /**
   * Get all unique brands
   */
  getBrands(): string[] {
    return [...new Set(this.faultCodes.map(f => f.brand))].sort();
  }

  /**
   * Get all unique tags
   */
  getAllTags(): string[] {
    const tags = new Set<string>();
    for (const fault of this.faultCodes) {
      fault.tags.forEach(tag => tags.add(tag));
    }
    return Array.from(tags).sort();
  }
}

export const FaultCodesAI: React.FC = () => {
  const [query, setQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [results, setResults] = useState<FaultCode[]>([]);
  const [selectedFault, setSelectedFault] = useState<FaultCode | null>(null);

  const searchEngine = useMemo(() => {
    return new FaultCodeSearchEngine(FAULT_CODES);
  }, []);

  const brands = useMemo(() => searchEngine.getBrands(), [searchEngine]);
  const allTags = useMemo(() => searchEngine.getAllTags(), [searchEngine]);

  const handleSearch = useCallback(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const searchResults = searchEngine.search(query, selectedBrand || undefined);
    setResults(searchResults.slice(0, 20)); // Limit to 20 results
  }, [query, selectedBrand, searchEngine]);

  const handleTagClick = (tag: string) => {
    setQuery(tag);
    const searchResults = searchEngine.search(tag, selectedBrand || undefined);
    setResults(searchResults.slice(0, 20));
  };

  // Auto-search as user types
  React.useEffect(() => {
    const timer = setTimeout(handleSearch, 300);
    return () => clearTimeout(timer);
  }, [query, selectedBrand, handleSearch]);

  return (
    <div className="fault-codes-container">
      <div className="fault-header">
        <h2>🔧 Inverter Fault Codes</h2>
        <p>Search inverter error codes from nine makes. Every code is checked against the maker&apos;s own manual, named with each result. Codes differ between models and firmware: confirm with your inverter&apos;s manual.</p>
      </div>

      <div className="search-section">
        <div className="search-controls">
          <input
            type="text"
            placeholder="Enter fault code (e.g., F01) or symptom (e.g., overload)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="search-input"
          />
          <select
            aria-label="Filter by inverter brand"
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="brand-filter"
          >
            <option value="">All Brands</option>
            {brands.map(brand => (
              <option key={brand} value={brand}>{brand}</option>
            ))}
          </select>
        </div>

        {/* Tag Cloud for quick search */}
        <div className="tag-cloud">
          <span className="tag-label">Popular issues:</span>
          {['Overvoltage', 'Low voltage', 'Overload', 'Temperature', 'Communication'].map(tag => (
            <button
              key={tag}
              className="tag-btn"
              onClick={() => handleTagClick(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      <div className="results-layout">
        {/* Search Results */}
        <div className="results-panel">
          <h3>Results ({results.length})</h3>
          {results.length > 0 ? (
            <div className="result-list">
              {results.map(fault => (
                <div
                  key={`${fault.brand}-${fault.code}`}
                  className={`result-item ${selectedFault?.code === fault.code && selectedFault?.brand === fault.brand ? 'active' : ''} severity-${fault.severity}`}
                  onClick={() => setSelectedFault(fault)}
                >
                  <div className="result-code">{fault.code}</div>
                  <div className="result-brand">{fault.brand}</div>
                  <div className="result-title">{fault.title}{fault.verified ? '' : ' (not yet verified)'}</div>
                  <div className="result-severity">
                    <span className={`severity-badge ${fault.severity}`}>
                      {fault.severity.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : query ? (
            <div className="empty-state">
              <p>No fault codes found for "{query}"</p>
              <p className="hint">Try different keywords or browse by brand</p>
            </div>
          ) : (
            <div className="empty-state">
              <p>Enter a fault code or symptom to search</p>
            </div>
          )}
        </div>

        {/* Detailed View */}
        {selectedFault && (
          <div className="detail-panel">
            <div className="detail-header">
              <h2>{selectedFault.code}</h2>
              <span className={`severity-badge ${selectedFault.severity}`}>
                {selectedFault.severity.toUpperCase()}
              </span>
            </div>

            <div className="detail-section">
              <h3>Brand</h3>
              <p className="brand-name">{selectedFault.brand}</p>
            </div>

            <div className="detail-section" role="note">
              <h3>{selectedFault.verified ? 'Source (checked against the manual)' : 'Not yet verified'}</h3>
              <p>{selectedFault.source}</p>
              <p>Safety: any check on PV, battery or inverter terminals is for a qualified, licensed technician after switching off the PV (DC) switch, the battery breaker and the AC supply. PV modules stay live in daylight.</p>
            </div>

            <div className="detail-section">
              <h3>Error Description</h3>
              <p>{selectedFault.description}</p>
            </div>

            <div className="detail-section">
              <h3>⚠️ Possible Causes</h3>
              <ul className="causes-list">
                {selectedFault.cause.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>

            <div className="detail-section">
              <h3>✅ Solutions & Troubleshooting</h3>
              <ol className="solutions-list">
                {selectedFault.solution.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>

            {selectedFault.tags.length > 0 && (
              <div className="detail-section">
                <h3>Tags</h3>
                <div className="tag-list">
                  {selectedFault.tags.map(tag => (
                    <span key={tag} className="tag">{tag}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Related Codes */}
            {selectedFault.relatedCodes.length > 0 && (
              <div className="detail-section">
                <h3>Related Codes</h3>
                <div className="related-codes">
                  {selectedFault.relatedCodes.map(code => (
                    <button
                      key={code}
                      className="related-code-btn"
                      onClick={() => {
                        setQuery(code);
                        // Same brand only: F48 means different things on different makes.
                        setSelectedFault(
                          searchEngine.getFaultsByBrand(selectedFault.brand).find(f => f.code === code) || null
                        );
                      }}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="detail-actions">
              {/* "Download Repair Guide" had no handler and no guide existed (2026-12-06): removed. */}
              <a
                className="btn-contact"
                href={`https://wa.me/254768860665?text=${encodeURIComponent(`Hi EmersonEIMS, my ${selectedFault.brand} inverter shows ${selectedFault.code} (${selectedFault.title}). Can a technician help?`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >📞 Ask a technician on WhatsApp</a>
            </div>
          </div>
        )}
      </div>

      <div className="fault-stats">
        <div className="stat">
          <div className="stat-number">{FAULT_CODES.length}</div>
          <div className="stat-label">Total Fault Codes</div>
        </div>
        <div className="stat">
          <div className="stat-number">{brands.length}</div>
          <div className="stat-label">Supported Brands</div>
        </div>
        <div className="stat">
          <div className="stat-number">{allTags.length}</div>
          <div className="stat-label">Unique Issues</div>
        </div>
      </div>
    </div>
  );
};

export default FaultCodesAI;
export { FaultCodeSearchEngine };

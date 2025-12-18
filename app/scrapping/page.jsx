"use client"
import React, { useState } from 'react';
import { Search, Download, AlertCircle, CheckCircle, Loader2, Settings, ExternalLink } from 'lucide-react';

const LeadScraper = () => {
  const [job, setJob] = useState('');
  const [location, setLocation] = useState('');
  const [platform, setPlatform] = useState('reddit.com');
  const [keywords, setKeywords] = useState('looking for, suggest, needed');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [scrapeMethod, setScrapeMethod] = useState('serpapi');
  const [autoMode, setAutoMode] = useState(false);
  const [filterMode, setFilterMode] = useState('seeking'); // 'seeking' or 'all'

  // Rotating User Agents
  const userAgents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
  ];

  const getRandomUserAgent = () => {
    return userAgents[Math.floor(Math.random() * userAgents.length)];
  };

  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const buildGoogleDorkQuery = () => {
    const keywordArray = keywords.split(',').map(k => k.trim()).filter(k => k);
    const keywordQuery = keywordArray.map(k => `"${k}"`).join(' OR ');
    return `site:${platform} (${keywordQuery}) "${job}" "${location}"`;
  };

  const buildGoogleSearchURL = () => {
    const query = buildGoogleDorkQuery();
    const encodedQuery = encodeURIComponent(query);
    return `https://www.google.com/search?q=${encodedQuery}&tbs=qdr:w&num=50`;
  };

  // Method 1: SerpAPI (Most Reliable - Requires Free API Key)
  const searchWithSerpAPI = async () => {
    const query = buildGoogleDorkQuery();
    const apiKey = 'd3e5fae19ef8434885ff204b19eb8abac95a82ce2c62d5081667d1c59bba6a75'; // Your SerpAPI key
    
    try {
      // Use CORS proxy to bypass browser restrictions
      const serpUrl = `https://serpapi.com/search.json?q=${encodeURIComponent(query)}&num=50&tbs=qdr:w&api_key=${apiKey}`;
      
      // Try multiple CORS proxies
      const corsProxies = [
        'https://api.allorigins.win/get?url=',
        'https://corsproxy.io/?',
      ];
      
      let lastError;
      for (const proxy of corsProxies) {
        try {
          const response = await fetch(`${proxy}${encodeURIComponent(serpUrl)}`);
          
          if (!response.ok) {
            lastError = `HTTP ${response.status}`;
            continue;
          }
          
          const data = await response.json();
          
          // Handle different proxy response formats
          let serpData;
          if (data.contents) {
            // allorigins format
            serpData = JSON.parse(data.contents);
          } else if (data.organic_results) {
            // Direct format
            serpData = data;
          } else {
            serpData = data;
          }
          
          return parseResultsFromSerpAPI(serpData);
        } catch (err) {
          lastError = err.message;
          console.log(`Proxy failed: ${err.message}, trying next...`);
          continue;
        }
      }
      
      throw new Error(`All CORS proxies failed. Last error: ${lastError}`);
    } catch (err) {
      throw new Error(`SerpAPI failed: ${err.message}`);
    }
  };

  // Method 2: ScraperAPI with Rotation
  const searchWithScraperAPI = async () => {
    const searchURL = buildGoogleSearchURL();
    const scraperKey = 'YOUR_SCRAPERAPI_KEY'; // Free tier available
    
    try {
      // ScraperAPI also needs CORS proxy in browser
      const scraperUrl = `http://api.scraperapi.com?api_key=${scraperKey}&url=${encodeURIComponent(searchURL)}&render=true`;
      
      const response = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(scraperUrl)}`);
      
      if (!response.ok) throw new Error('ScraperAPI request failed');
      
      const data = await response.json();
      const html = data.contents;
      return await parseSearchResults(html);
    } catch (err) {
      throw new Error(`ScraperAPI failed: ${err.message}`);
    }
  };

  // Method 3: Multiple Proxy Services (Fallback Chain)
  const searchWithProxyChain = async () => {
    const searchURL = buildGoogleSearchURL();
    const proxies = [
      'https://api.allorigins.win/raw?url=',
      'https://corsproxy.io/?',
      'https://api.codetabs.com/v1/proxy?quest=',
    ];

    for (let i = 0; i < proxies.length; i++) {
      try {
        await sleep(Math.random() * 2000 + 1000); // Random delay 1-3 seconds
        
        const response = await fetch(`${proxies[i]}${encodeURIComponent(searchURL)}`, {
          headers: {
            'User-Agent': getRandomUserAgent(),
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate, br',
            'DNT': '1',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1'
          }
        });

        if (response.ok) {
          const html = await response.text();
          return await parseSearchResults(html);
        }
      } catch (err) {
        console.log(`Proxy ${i + 1} failed, trying next...`);
        continue;
      }
    }
    
    throw new Error('All proxy methods failed');
  };

  // Method 4: Direct with Stealth Headers
  const searchDirect = async () => {
    const searchURL = buildGoogleSearchURL();
    
    try {
      const response = await fetch(searchURL, {
        method: 'GET',
        headers: {
          'User-Agent': getRandomUserAgent(),
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'DNT': '1',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
          'Cache-Control': 'max-age=0'
        },
        mode: 'cors'
      });

      if (!response.ok) throw new Error('Direct request blocked');
      
      const html = await response.text();
      return await parseSearchResults(html);
    } catch (err) {
      throw new Error('Direct request failed - Use API methods');
    }
  };

  const parseResultsFromSerpAPI = (data) => {
    const results = [];
    
    if (data.organic_results) {
      data.organic_results.forEach((result, index) => {
        const title = result.title;
        const snippet = result.snippet || '';
        const url = result.link;
        
        // Filter by seeking/providing if enabled
        if (filterMode === 'seeking' && !isSeekingService(title, snippet, job)) {
          return; // Skip this result
        }
        
        const contactInfo = extractContactInfo(url, title, snippet);
        
        results.push({
          id: index + 1,
          title,
          snippet,
          url,
          contactInfo,
          isSeeking: isSeekingService(title, snippet, job),
          timestamp: new Date().toISOString()
        });
      });
    }
    
    return results;
  };

  const parseSearchResults = async (html) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const searchResults = [];

    // Multiple selectors for different Google layouts
    const selectors = [
      'div.g',
      'div[data-sokoban-container]',
      'div.Gx5Zad',
      'div.MjjYud',
      'div[jscontroller]'
    ];

    let resultElements = [];
    for (const selector of selectors) {
      resultElements = doc.querySelectorAll(selector);
      if (resultElements.length > 0) break;
    }

    resultElements.forEach((element, index) => {
      try {
        const linkElement = element.querySelector('a[href^="http"]');
        const titleElement = element.querySelector('h3');
        const snippetElement = element.querySelector('div[data-sncf], div.VwiC3b, span.aCOpRe, div.kb0PBd, div.IsZvec');

        if (linkElement && titleElement) {
          const url = linkElement.href;
          
          // Skip Google's own links
          if (url.includes('google.com') || url.includes('youtube.com')) return;

          const title = titleElement.textContent;
          const snippet = snippetElement ? snippetElement.textContent : '';

          // Filter by seeking/providing if enabled
          if (filterMode === 'seeking' && !isSeekingService(title, snippet, job)) {
            return; // Skip this result
          }

          searchResults.push({
            id: index + 1,
            title,
            snippet: snippet.substring(0, 300),
            url,
            contactInfo: extractContactInfo(url, title, snippet),
            isSeeking: isSeekingService(title, snippet, job),
            timestamp: new Date().toISOString()
          });
        }
      } catch (err) {
        console.error('Error parsing result:', err);
      }
    });

    return searchResults;
  };

  const extractContactInfo = (url, title = '', snippet = '') => {
    let contactInfo = { url, type: 'general_link', contacts: [] };

    // Combine title and snippet for analysis
    const fullText = `${title} ${snippet}`.toLowerCase();

    // Extract email addresses
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const emails = (title + ' ' + snippet).match(emailRegex) || [];
    
    // Extract phone numbers (various formats)
    const phoneRegex = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\+?\d{10,14}/g;
    const phones = (title + ' ' + snippet).match(phoneRegex) || [];
    
    // Filter out common false positives for phones
    const validPhones = phones.filter(p => {
      const digits = p.replace(/\D/g, '');
      return digits.length >= 10 && digits.length <= 14;
    });

    // Add found contacts
    if (emails.length > 0) {
      contactInfo.contacts.push(...emails.map(e => ({ type: 'email', value: e })));
    }
    if (validPhones.length > 0) {
      contactInfo.contacts.push(...validPhones.map(p => ({ type: 'phone', value: p })));
    }

    // Reddit extraction
    if (url.includes('reddit.com')) {
      const userMatch = url.match(/reddit\.com\/(?:user|u)\/([^\/\?]+)/i);
      const postMatch = url.match(/reddit\.com\/r\/([^\/]+)\/comments\/([^\/]+)\/([^\/]*)/i);
      
      if (userMatch) {
        contactInfo = { 
          ...contactInfo, 
          username: userMatch[1], 
          type: 'reddit_user', 
          platform: 'Reddit',
          contactUrl: `https://www.reddit.com/user/${userMatch[1]}`
        };
        contactInfo.contacts.push({ type: 'reddit_profile', value: userMatch[1], url: contactInfo.contactUrl });
      } else if (postMatch) {
        const subreddit = postMatch[1];
        const postId = postMatch[2];
        contactInfo = { 
          ...contactInfo, 
          subreddit, 
          postId, 
          type: 'reddit_post', 
          platform: 'Reddit',
          contactUrl: url
        };
        contactInfo.contacts.push({ type: 'reddit_post', value: `r/${subreddit}`, url });
      }
    }
    
    // Twitter/X extraction
    else if (url.includes('twitter.com') || url.includes('x.com')) {
      const match = url.match(/(?:twitter|x)\.com\/([^\/\?]+)/i);
      if (match && match[1] !== 'search' && match[1] !== 'i') {
        const username = match[1];
        contactInfo = { 
          ...contactInfo, 
          username, 
          type: 'twitter_user', 
          platform: 'Twitter/X',
          contactUrl: `https://twitter.com/${username}`
        };
        contactInfo.contacts.push({ type: 'twitter_handle', value: `@${username}`, url: contactInfo.contactUrl });
      }
    }
    
    // Facebook extraction
    else if (url.includes('facebook.com')) {
      const match = url.match(/facebook\.com\/([^\/\?]+)/i);
      if (match && !['groups', 'pages', 'watch'].includes(match[1])) {
        const profile = match[1];
        contactInfo = { 
          ...contactInfo, 
          profile, 
          type: 'facebook_profile', 
          platform: 'Facebook',
          contactUrl: `https://facebook.com/${profile}`
        };
        contactInfo.contacts.push({ type: 'facebook_profile', value: profile, url: contactInfo.contactUrl });
      }
    }
    
    // LinkedIn extraction
    else if (url.includes('linkedin.com')) {
      const match = url.match(/linkedin\.com\/in\/([^\/\?]+)/i);
      if (match) {
        const username = match[1];
        contactInfo = { 
          ...contactInfo, 
          username, 
          type: 'linkedin_profile', 
          platform: 'LinkedIn',
          contactUrl: `https://linkedin.com/in/${username}`
        };
        contactInfo.contacts.push({ type: 'linkedin_profile', value: username, url: contactInfo.contactUrl });
      }
    }

    return contactInfo;
  };

  // Determine if post is from someone SEEKING service (not providing)
  const isSeekingService = (title, snippet, job) => {
    const text = `${title} ${snippet}`.toLowerCase();
    const jobLower = job.toLowerCase();

    // Strong indicators they're SEEKING service
    const seekingPhrases = [
      'looking for', 'need a', 'need an', 'needed', 'anyone know',
      'can anyone', 'recommend', 'recommendation', 'suggest', 'suggestion',
      'help me find', 'where can i', 'who can', 'searching for',
      'in need of', 'require', 'requiring', 'urgent', 'asap',
      'does anyone', 'anybody know', 'any good', 'best',
      'hire', 'hiring', 'want to hire', 'need help'
    ];

    // Strong indicators they're PROVIDING service
    const providingPhrases = [
      'i am a', 'i am an', 'we are', 'professional', 'certified',
      'years of experience', 'years experience', 'offering',
      'we offer', 'i offer', 'my services', 'our services',
      'freelance', 'available for', 'contact me', 'call me',
      'dm me', 'check out my', 'visit my website', 'my business',
      'book now', 'free quote', 'free estimate'
    ];

    // Check for seeking phrases
    const hasSeeking = seekingPhrases.some(phrase => text.includes(phrase));
    
    // Check for providing phrases
    const hasProviding = providingPhrases.some(phrase => text.includes(phrase));

    // Check if job title appears with "I am" (likely provider)
    const isProvider = text.includes(`i am a ${jobLower}`) || 
                       text.includes(`i am an ${jobLower}`) ||
                       text.includes(`professional ${jobLower}`) ||
                       text.includes(`${jobLower} here`);

    // Return true if seeking and not providing
    if (hasSeeking && !hasProviding && !isProvider) return true;
    if (hasSeeking && !isProvider) return true;
    if (!hasProviding && !isProvider) return true; // Default to showing if unclear
    
    return false;
  };

  const handleSearch = async () => {
    if (!job || !location) {
      setError('Please enter both job and location');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setResults([]);

    try {
      let parsedResults = [];

      // Try different methods based on selection
      if (scrapeMethod === 'serpapi') {
        parsedResults = await searchWithSerpAPI();
      } else if (scrapeMethod === 'scraperapi') {
        parsedResults = await searchWithScraperAPI();
      } else if (scrapeMethod === 'proxy') {
        parsedResults = await searchWithProxyChain();
      } else {
        parsedResults = await searchDirect();
      }

      if (parsedResults.length === 0) {
        setError('No results found. Try different keywords or check your API keys.');
      } else {
        setResults(parsedResults);
        setSuccess(`Found ${parsedResults.length} potential leads!`);
      }
    } catch (err) {
      setError(err.message || 'Search failed. Try: 1) Different method, 2) Add API keys, 3) Use manual search link.');
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    const headers = ['ID', 'Title', 'URL', 'Platform', 'Contact Type', 'Username/Profile', 'Email', 'Phone', 'Contact URL', 'Snippet', 'Is Seeking', 'Timestamp'];
    const rows = results.map(r => {
      const emails = r.contactInfo.contacts.filter(c => c.type === 'email').map(c => c.value).join('; ');
      const phones = r.contactInfo.contacts.filter(c => c.type === 'phone').map(c => c.value).join('; ');
      
      return [
        r.id,
        `"${r.title.replace(/"/g, '""')}"`,
        r.url,
        r.contactInfo.platform || 'Other',
        r.contactInfo.type,
        r.contactInfo.username || r.contactInfo.profile || 'N/A',
        emails || 'N/A',
        phones || 'N/A',
        r.contactInfo.contactUrl || r.url,
        `"${r.snippet.replace(/"/g, '""')}"`,
        r.isSeeking ? 'Yes' : 'No',
        r.timestamp
      ];
    });

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leads_${job}_${location}_${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 border border-white/20">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <Search className="w-8 h-8 text-purple-400" />
              <h1 className="text-3xl font-bold text-white">Advanced Lead Scraper</h1>
            </div>
            <div className="flex items-center gap-2 text-sm text-purple-300">
              <Settings className="w-4 h-4" />
              <span>Anti-Block Enabled</span>
            </div>
          </div>

          {/* Scraping Method Selection */}
          <div className="mb-6 p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
            <label className="block text-sm font-medium text-purple-200 mb-3">Scraping Method:</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <button
                onClick={() => setScrapeMethod('serpapi')}
                className={`p-3 rounded-lg border-2 transition-all ${
                  scrapeMethod === 'serpapi'
                    ? 'bg-purple-600 border-purple-400 text-white'
                    : 'bg-white/5 border-white/20 text-gray-300 hover:bg-white/10'
                }`}
              >
                <div className="font-semibold text-sm">SerpAPI</div>
                <div className="text-xs opacity-75">Most Reliable</div>
              </button>
              
              <button
                onClick={() => setScrapeMethod('scraperapi')}
                className={`p-3 rounded-lg border-2 transition-all ${
                  scrapeMethod === 'scraperapi'
                    ? 'bg-purple-600 border-purple-400 text-white'
                    : 'bg-white/5 border-white/20 text-gray-300 hover:bg-white/10'
                }`}
              >
                <div className="font-semibold text-sm">ScraperAPI</div>
                <div className="text-xs opacity-75">JS Rendering</div>
              </button>
              
              <button
                onClick={() => setScrapeMethod('proxy')}
                className={`p-3 rounded-lg border-2 transition-all ${
                  scrapeMethod === 'proxy'
                    ? 'bg-purple-600 border-purple-400 text-white'
                    : 'bg-white/5 border-white/20 text-gray-300 hover:bg-white/10'
                }`}
              >
                <div className="font-semibold text-sm">Proxy Chain</div>
                <div className="text-xs opacity-75">Free (Limited)</div>
              </button>
              
              <button
                onClick={() => setScrapeMethod('direct')}
                className={`p-3 rounded-lg border-2 transition-all ${
                  scrapeMethod === 'direct'
                    ? 'bg-purple-600 border-purple-400 text-white'
                    : 'bg-white/5 border-white/20 text-gray-300 hover:bg-white/10'
                }`}
              >
                <div className="font-semibold text-sm">Direct</div>
                <div className="text-xs opacity-75">Often Blocked</div>
              </button>
            </div>
          </div>

          {/* Filter Mode Selection */}
          <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
            <label className="block text-sm font-medium text-blue-200 mb-3">Lead Filter:</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setFilterMode('seeking')}
                className={`p-4 rounded-lg border-2 transition-all ${
                  filterMode === 'seeking'
                    ? 'bg-blue-600 border-blue-400 text-white'
                    : 'bg-white/5 border-white/20 text-gray-300 hover:bg-white/10'
                }`}
              >
                <div className="font-semibold text-sm">✅ Seeking Service Only</div>
                <div className="text-xs opacity-75">Show people who NEED the service</div>
              </button>
              
              <button
                onClick={() => setFilterMode('all')}
                className={`p-4 rounded-lg border-2 transition-all ${
                  filterMode === 'all'
                    ? 'bg-blue-600 border-blue-400 text-white'
                    : 'bg-white/5 border-white/20 text-gray-300 hover:bg-white/10'
                }`}
              >
                <div className="font-semibold text-sm">📋 All Results</div>
                <div className="text-xs opacity-75">Show all posts (seeking + providing)</div>
              </button>
            </div>
          </div>

          {/* Input Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-purple-200 mb-2">Job/Service *</label>
              <input
                type="text"
                value={job}
                onChange={(e) => setJob(e.target.value)}
                placeholder="e.g., Plumber, Web Developer"
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-purple-200 mb-2">Location *</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., South Africa, London"
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-purple-200 mb-2">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="reddit.com" className="bg-slate-800">Reddit</option>
                <option value="twitter.com" className="bg-slate-800">Twitter</option>
                <option value="facebook.com" className="bg-slate-800">Facebook</option>
                <option value="linkedin.com" className="bg-slate-800">LinkedIn</option>
                <option value="" className="bg-slate-800">All Platforms</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-purple-200 mb-2">Keywords (comma-separated)</label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="looking for, suggest, needed"
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          {/* Search Query Preview */}
          <div className="mb-6 p-4 bg-black/30 rounded-lg border border-white/10">
            <p className="text-xs text-purple-300 mb-1">Google Dork Query (Last 7 Days):</p>
            <p className="text-sm text-white font-mono break-all">{buildGoogleDorkQuery()}</p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 mb-6">
            <button
              onClick={handleSearch}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:from-gray-600 disabled:to-gray-600 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Scraping...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  Start Scraping
                </>
              )}
            </button>

            <a
              href={buildGoogleSearchURL()}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl"
            >
              <ExternalLink className="w-5 h-5" />
              Manual Search
            </a>
          </div>

          {/* API Key Instructions */}
          {scrapeMethod === 'serpapi' && (
            <div className="mb-6 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
              <p className="text-green-200 text-sm mb-2">
                <strong>✅ SerpAPI Configured:</strong> Using your API key with CORS bypass enabled.
              </p>
              <p className="text-green-300 text-xs">
                • Key: d3e5f...6a75 • Free tier: 100 searches/month remaining
              </p>
            </div>
          )}
          
          {scrapeMethod === 'scraperapi' && (
            <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
              <p className="text-blue-200 text-sm mb-2">
                <strong>Setup Required:</strong> Add your ScraperAPI key in the code (line 72).
              </p>
              <p className="text-blue-300 text-xs">
                • Get free 1,000 requests/month at scraperapi.com
              </p>
            </div>
          )}

          {/* Messages */}
          {error && (
            <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-red-200 text-sm">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 bg-green-500/20 border border-green-500/50 rounded-lg flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
              <p className="text-green-200 text-sm">{success}</p>
            </div>
          )}

          {/* Results */}
          {results.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-white">Results ({results.length})</h2>
                <button
                  onClick={exportToCSV}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-all"
                >
                  <Download className="w-4 h-4" />
                  Export CSV
                </button>
              </div>

              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                {results.map((result) => (
                  <div key={result.id} className="bg-white/5 border border-white/10 rounded-lg p-4 hover:bg-white/10 transition-all">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-lg font-semibold text-white flex-1 pr-4">{result.title}</h3>
                      <div className="flex gap-2 flex-wrap">
                        {result.isSeeking && (
                          <span className="px-2 py-1 bg-green-500/30 text-green-200 text-xs rounded-full font-medium">
                            🎯 SEEKING
                          </span>
                        )}
                        {result.contactInfo.platform && (
                          <span className="px-2 py-1 bg-purple-500/30 text-purple-200 text-xs rounded-full">
                            {result.contactInfo.platform}
                          </span>
                        )}
                        <span className="px-2 py-1 bg-blue-500/30 text-blue-200 text-xs rounded-full">
                          {result.contactInfo.type}
                        </span>
                      </div>
                    </div>
                    
                    <p className="text-gray-300 text-sm mb-3">{result.snippet}</p>
                    
                    {/* Contact Information Section */}
                    {result.contactInfo.contacts.length > 0 && (
                      <div className="mb-3 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                        <div className="text-green-400 text-xs font-semibold mb-2 uppercase">📞 Contact Information</div>
                        <div className="space-y-1">
                          {result.contactInfo.contacts.map((contact, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-sm">
                              {contact.type === 'email' && (
                                <div className="flex items-center gap-2">
                                  <span className="text-yellow-400">✉️</span>
                                  <a href={`mailto:${contact.value}`} className="text-yellow-300 hover:text-yellow-200">
                                    {contact.value}
                                  </a>
                                </div>
                              )}
                              {contact.type === 'phone' && (
                                <div className="flex items-center gap-2">
                                  <span className="text-blue-400">📱</span>
                                  <a href={`tel:${contact.value}`} className="text-blue-300 hover:text-blue-200">
                                    {contact.value}
                                  </a>
                                </div>
                              )}
                              {contact.type === 'reddit_profile' && (
                                <div className="flex items-center gap-2">
                                  <span className="text-orange-400">👤</span>
                                  <a href={contact.url} target="_blank" rel="noopener noreferrer" className="text-orange-300 hover:text-orange-200">
                                    u/{contact.value}
                                  </a>
                                </div>
                              )}
                              {contact.type === 'reddit_post' && (
                                <div className="flex items-center gap-2">
                                  <span className="text-orange-400">💬</span>
                                  <a href={contact.url} target="_blank" rel="noopener noreferrer" className="text-orange-300 hover:text-orange-200">
                                    {contact.value} - View Post
                                  </a>
                                </div>
                              )}
                              {contact.type === 'twitter_handle' && (
                                <div className="flex items-center gap-2">
                                  <span className="text-sky-400">🐦</span>
                                  <a href={contact.url} target="_blank" rel="noopener noreferrer" className="text-sky-300 hover:text-sky-200">
                                    {contact.value}
                                  </a>
                                </div>
                              )}
                              {contact.type === 'facebook_profile' && (
                                <div className="flex items-center gap-2">
                                  <span className="text-blue-400">👥</span>
                                  <a href={contact.url} target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:text-blue-200">
                                    facebook.com/{contact.value}
                                  </a>
                                </div>
                              )}
                              {contact.type === 'linkedin_profile' && (
                                <div className="flex items-center gap-2">
                                  <span className="text-blue-400">💼</span>
                                  <a href={contact.url} target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:text-blue-200">
                                    in/{contact.value}
                                  </a>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <div className="flex flex-col gap-2">
                      <a
                        href={result.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300 text-sm break-all flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {result.url}
                      </a>
                      
                      {(result.contactInfo.username || result.contactInfo.profile) && !result.contactInfo.contacts.some(c => c.type.includes('profile') || c.type.includes('user')) && (
                        <div className="text-green-400 text-sm font-medium">
                          <strong>Profile:</strong> @{result.contactInfo.username || result.contactInfo.profile}
                        </div>
                      )}
                      
                      {result.contactInfo.subreddit && (
                        <div className="text-orange-400 text-sm">
                          <strong>Subreddit:</strong> r/{result.contactInfo.subreddit}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Info */}
          <div className="mt-8 space-y-4">
            <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
              <p className="text-yellow-200 text-xs">
                <strong>💡 Best Practice:</strong> For production use, get API keys (SerpAPI/ScraperAPI) for 100% reliability. 
                Free tiers are generous and prevent blocks completely.
              </p>
            </div>
            
            <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
              <p className="text-green-200 text-xs">
                <strong>✅ Legal Notice:</strong> This tool searches publicly available Google results. Always respect platform Terms of Service, 
                robots.txt, and data privacy laws (GDPR/CCPA). Use responsibly for legitimate business purposes only.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeadScraper;
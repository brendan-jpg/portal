// lib/utils/detectRegistrar.ts

/**
 * Detect domain registrar using WHOIS lookup
 * 
 * Methods:
 * 1. WHOIS API (recommended for production)
 * 2. Parse WHOIS directly (requires backend)
 */

// ==========================================
// METHOD 1: Using WHOIS API (Recommended)
// ==========================================

/**
 * Detect registrar using WHOIS API
 * Free tier available, more reliable than parsing
 */
export async function detectRegistrarViaAPI(domain: string): Promise<{
  registrar: string;
  registrarUrl?: string;
  nameServers?: string[];
  expiryDate?: string;
} | null> {
  try {
    // Option A: whoapi.com (has free tier)
    const response = await fetch(
      `https://api.whoapi.com/?domain=${encodeURIComponent(domain)}&r=whois&apikey=${process.env.WHOAPI_KEY}`
    );
    
    if (!response.ok) return null;
    
    const data = await response.json();
    
    return {
      registrar: data.registrar_name || data.registrar || 'Unknown',
      registrarUrl: data.registrar_url,
      nameServers: data.name_servers,
      expiryDate: data.expires_date,
    };
  } catch (error) {
    console.error('WHOIS API error:', error);
    return null;
  }
}

// Alternative free WHOIS APIs:
// - https://www.whoisxmlapi.com/ (500 free requests/month)
// - https://rdap.org/ (RDAP protocol - free, standardized)

/**
 * Using RDAP (free, standardized alternative to WHOIS)
 */
export async function detectRegistrarViaRDAP(domain: string): Promise<{
  registrar: string;
  registrarUrl?: string;
  nameServers?: string[];
} | null> {
  try {
    // First, determine which RDAP server to use
    const tld = domain.split('.').pop();
    
    // IANA maintains a bootstrap service
    const bootstrapResponse = await fetch(
      `https://data.iana.org/rdap/dns.json`
    );
    const bootstrap = await bootstrapResponse.json();
    
    // Find RDAP server for this TLD
    let rdapServer = 'https://rdap.verisign.com/com/v1/'; // default for .com
    
    for (const [tlds, servers] of bootstrap.services) {
      if (tlds.includes(tld)) {
        rdapServer = servers[0];
        break;
      }
    }
    
    // Query RDAP
    const response = await fetch(
      `${rdapServer}/domain/${encodeURIComponent(domain)}`
    );
    
    if (!response.ok) return null;
    
    const data = await response.json();
    
    // Parse registrar from entities
    const registrarEntity = data.entities?.find(
      (e: any) => e.roles?.includes('registrar')
    );
    
    return {
      registrar: registrarEntity?.vcardArray?.[1]?.[1]?.[3] || 
                 registrarEntity?.publicIds?.[0]?.identifier ||
                 'Unknown',
      registrarUrl: registrarEntity?.links?.[0]?.href,
      nameServers: data.nameservers?.map((ns: any) => ns.ldhName),
    };
  } catch (error) {
    console.error('RDAP error:', error);
    return null;
  }
}

// ==========================================
// METHOD 2: Server-side WHOIS parsing
// ==========================================

/**
 * Server-side WHOIS lookup (Node.js only)
 * Requires 'whois' npm package: npm install whois
 */
export async function detectRegistrarServerSide(domain: string): Promise<{
  registrar: string;
  registrarUrl?: string;
  nameServers?: string[];
  raw?: string;
} | null> {
  try {
    // This only works server-side
    const whois = require('whois');
    
    return new Promise((resolve, reject) => {
      whois.lookup(domain, (err: any, data: string) => {
        if (err) {
          reject(err);
          return;
        }
        
        // Parse registrar from WHOIS text
        const registrarMatch = data.match(/Registrar:\s*(.+)/i) ||
                              data.match(/Registrar Name:\s*(.+)/i);
        
        const urlMatch = data.match(/Registrar URL:\s*(.+)/i);
        
        const nsMatches = data.match(/Name Server:\s*(.+)/gi);
        const nameServers = nsMatches?.map(ns => 
          ns.replace(/Name Server:\s*/i, '').trim()
        );
        
        resolve({
          registrar: registrarMatch?.[1]?.trim() || 'Unknown',
          registrarUrl: urlMatch?.[1]?.trim(),
          nameServers,
          raw: data,
        });
      });
    });
  } catch (error) {
    console.error('Server-side WHOIS error:', error);
    return null;
  }
}

// ==========================================
// METHOD 3: Nameserver-based detection
// ==========================================

/**
 * Detect registrar by nameservers (less reliable but no API needed)
 * Works client-side via DNS-over-HTTPS
 */
export async function detectRegistrarByNameservers(domain: string): Promise<{
  registrar: string;
  confidence: 'high' | 'medium' | 'low';
  nameServers: string[];
} | null> {
  try {
    // Use Cloudflare DNS-over-HTTPS to get nameservers
    const response = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=NS`,
      {
        headers: { 'Accept': 'application/dns-json' }
      }
    );
    
    if (!response.ok) return null;
    
    const data = await response.json();
    // Remove trailing dots from nameservers
    const nameServers = data.Answer?.map((a: any) => 
      a.data.toLowerCase().replace(/\.$/, '')
    ) || [];
    
    // Common registrar nameserver patterns
    const registrarPatterns: Record<string, { pattern: RegExp; confidence: 'high' | 'medium' }> = {
      'GoDaddy': { pattern: /(domaincontrol|godaddy)\.com$/i, confidence: 'high' },
      'Namecheap': { pattern: /registrar-servers\.com$/i, confidence: 'high' },
      'Google Domains': { pattern: /googledomains\.com$/i, confidence: 'high' },
      'Cloudflare': { pattern: /cloudflare\.com$/i, confidence: 'high' },
      'Network Solutions': { pattern: /worldnic\.com$/i, confidence: 'high' },
      'Hover': { pattern: /hover\.com$/i, confidence: 'high' },
      'Bluehost': { pattern: /bluehost\.com$/i, confidence: 'medium' },
      'HostGator': { pattern: /hostgator\.com$/i, confidence: 'medium' },
      'AWS Route 53': { pattern: /awsdns-.*\.(?:com|org|net|co\.uk)$/i, confidence: 'high' },
    };
    
    for (const [registrar, { pattern, confidence }] of Object.entries(registrarPatterns)) {
      if (nameServers.some((ns: string) => pattern.test(ns))) {
        return {
          registrar,
          confidence,
          nameServers,
        };
      }
    }
    
    return {
      registrar: 'Unknown',
      confidence: 'low',
      nameServers,
    };
  } catch (error) {
    console.error('Nameserver detection error:', error);
    return null;
  }
}

// ==========================================
// COMBINED APPROACH (Recommended)
// ==========================================

/**
 * Try multiple methods with fallbacks
 */
export async function detectRegistrar(domain: string): Promise<{
  registrar: string;
  method: 'api' | 'rdap' | 'nameserver';
  confidence: 'high' | 'medium' | 'low';
  details?: any;
}> {
  // Clean domain
  const cleanDomain = domain.toLowerCase().trim().replace(/^https?:\/\//i, '').split('/')[0];
  
  // Try RDAP first (free, reliable)
  try {
    const rdapResult = await detectRegistrarViaRDAP(cleanDomain);
    if (rdapResult && rdapResult.registrar !== 'Unknown') {
      return {
        registrar: rdapResult.registrar,
        method: 'rdap',
        confidence: 'high',
        details: rdapResult,
      };
    }
  } catch (e) {
    console.log('RDAP failed, trying nameserver method');
  }
  
  // Fallback to nameserver detection
  const nsResult = await detectRegistrarByNameservers(cleanDomain);
  if (nsResult) {
    return {
      registrar: nsResult.registrar,
      method: 'nameserver',
      confidence: nsResult.confidence,
      details: nsResult,
    };
  }
  
  return {
    registrar: 'Unknown',
    method: 'nameserver',
    confidence: 'low',
  };
}

// ==========================================
// USAGE EXAMPLES
// ==========================================

/*
// Client-side (React component):
async function handleDomainSubmit(domain: string) {
  const result = await detectRegistrar(domain);
  console.log(`Registrar: ${result.registrar} (${result.confidence} confidence)`);
}

// Server-side API route (Next.js):
export async function POST(request: Request) {
  const { domain } = await request.json();
  const result = await detectRegistrar(domain);
  return Response.json(result);
}

// With paid WHOIS API (most reliable):
const result = await detectRegistrarViaAPI('example.com');
*/
// app/api/domains/detect-registrar/route.ts
import { NextRequest, NextResponse } from "next/server";

type RegistrarInfo = {
  registrar: string;
  confidence: 'high' | 'medium' | 'low';
  method: 'nameserver' | 'rdap' | 'api';
  nameServers?: string[];
  details?: any;
};

/**
 * Detect registrar using nameserver patterns
 */
async function detectViaNameservers(domain: string): Promise<RegistrarInfo> {
  try {
    const response = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=NS`,
      { headers: { 'Accept': 'application/dns-json' } }
    );
    
    if (!response.ok) throw new Error('DNS lookup failed');
    
    const data = await response.json();
    // Remove trailing dots from nameservers
    const nameServers = data.Answer?.map((a: any) => 
      a.data.toLowerCase().replace(/\.$/, '')
    ) || [];
    
    const registrarPatterns: Record<string, { pattern: RegExp; url?: string }> = {
      'GoDaddy': { 
        pattern: /(domaincontrol|godaddy)\.com$/i,
        url: 'https://www.godaddy.com'
      },
      'Namecheap': { 
        pattern: /registrar-servers\.com$/i,
        url: 'https://www.namecheap.com'
      },
      'Google Domains': { 
        pattern: /googledomains\.com$/i,
        url: 'https://domains.google'
      },
      'Cloudflare': { 
        pattern: /cloudflare\.com$/i,
        url: 'https://www.cloudflare.com'
      },
      'Network Solutions': { 
        pattern: /worldnic\.com$/i,
        url: 'https://www.networksolutions.com'
      },
      'Hover': { 
        pattern: /hover\.com$/i,
        url: 'https://www.hover.com'
      },
      'Bluehost': { 
        pattern: /bluehost\.com$/i,
        url: 'https://www.bluehost.com'
      },
      'HostGator': { 
        pattern: /hostgator\.com$/i,
        url: 'https://www.hostgator.com'
      },
      'AWS Route 53': { 
        pattern: /awsdns-.*\.(com|org|net|co\.uk)$/i,
        url: 'https://aws.amazon.com/route53/'
      },
      'Squarespace': { 
        pattern: /squarespace\.com$/i,
        url: 'https://www.squarespace.com'
      },
      'Wix': { 
        pattern: /wixdns\.net$/i,
        url: 'https://www.wix.com'
      },
      'DigitalOcean': { 
        pattern: /digitalocean\.com$/i,
        url: 'https://www.digitalocean.com'
      },
      '1&1 IONOS': { 
        pattern: /1and1\.com$/i,
        url: 'https://www.ionos.com'
      },
      'Domain.com': { 
        pattern: /name-services\.com$/i,
        url: 'https://www.domain.com'
      },
    };
    
    for (const [registrar, { pattern, url }] of Object.entries(registrarPatterns)) {
      if (nameServers.some((ns: string) => pattern.test(ns))) {
        return {
          registrar,
          confidence: 'high',
          method: 'nameserver',
          nameServers,
          details: { url },
        };
      }
    }
    
    return {
      registrar: 'Unknown',
      confidence: 'low',
      method: 'nameserver',
      nameServers,
    };
  } catch (error) {
    console.error('Nameserver detection error:', error);
    return {
      registrar: 'Unknown',
      confidence: 'low',
      method: 'nameserver',
    };
  }
}

/**
 * Detect registrar using RDAP (free, standardized)
 */
async function detectViaRDAP(domain: string): Promise<RegistrarInfo | null> {
  try {
    const tld = domain.split('.').pop();
    
    // Get RDAP servers from IANA
    const bootstrapResponse = await fetch('https://data.iana.org/rdap/dns.json');
    const bootstrap = await bootstrapResponse.json();
    
    let rdapServer = 'https://rdap.verisign.com/com/v1/';
    
    for (const [tlds, servers] of bootstrap.services) {
      if (tlds.includes(tld)) {
        rdapServer = servers[0];
        break;
      }
    }
    
    const response = await fetch(
      `${rdapServer}/domain/${encodeURIComponent(domain)}`,
      { signal: AbortSignal.timeout(5000) } // 5s timeout
    );
    
    if (!response.ok) return null;
    
    const data = await response.json();
    
    const registrarEntity = data.entities?.find(
      (e: any) => e.roles?.includes('registrar')
    );
    
    if (!registrarEntity) return null;
    
    const registrar = registrarEntity.vcardArray?.[1]?.find(
      (item: any) => item[0] === 'fn'
    )?.[3] || registrarEntity.publicIds?.[0]?.identifier;
    
    if (!registrar) return null;
    
    return {
      registrar,
      confidence: 'high',
      method: 'rdap',
      details: {
        url: registrarEntity.links?.[0]?.href,
        nameServers: data.nameservers?.map((ns: any) => ns.ldhName),
      },
    };
  } catch (error) {
    console.error('RDAP error:', error);
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const { domain } = await request.json();
    
    if (!domain || typeof domain !== 'string') {
      return NextResponse.json(
        { error: 'Invalid domain' },
        { status: 400 }
      );
    }
    
    // Clean domain
    const cleanDomain = domain.toLowerCase().trim()
      .replace(/^https?:\/\//i, '')
      .split('/')[0]
      .split(':')[0]; // Remove port if present
    
    // Validate domain format
    if (!cleanDomain.includes('.') || cleanDomain.length < 4) {
      return NextResponse.json(
        { error: 'Invalid domain format' },
        { status: 400 }
      );
    }
    
    // Try RDAP first (most accurate, free)
    const rdapResult = await detectViaRDAP(cleanDomain);
    if (rdapResult) {
      return NextResponse.json(rdapResult);
    }
    
    // Fallback to nameserver detection
    const nsResult = await detectViaNameservers(cleanDomain);
    return NextResponse.json(nsResult);
    
  } catch (error: any) {
    console.error('Registrar detection error:', error);
    return NextResponse.json(
      { error: error?.message || 'Detection failed' },
      { status: 500 }
    );
  }
}

// GET endpoint for simple queries
export async function GET(request: NextRequest) {
  const domain = request.nextUrl.searchParams.get('domain');
  
  if (!domain) {
    return NextResponse.json(
      { error: 'Missing domain parameter' },
      { status: 400 }
    );
  }
  
  // Reuse POST logic
  const postRequest = new Request(request.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ domain }),
  });
  
  return POST(postRequest as NextRequest);
}
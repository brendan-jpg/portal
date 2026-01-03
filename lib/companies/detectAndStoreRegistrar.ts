// lib/companies/detectAndStoreRegistrar.ts
"use server";

import { supabaseServer } from "@/lib/supabase/server";

type RegistrarDetectionResult = {
  registrar: string;
  confidence: 'high' | 'medium' | 'low';
  method: 'nameserver' | 'rdap';
  nameServers?: string[];
  detectedAt: string;
};

/**
 * Detect registrar via nameserver patterns
 */
async function detectViaNameservers(domain: string): Promise<RegistrarDetectionResult> {
  try {
    const response = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=NS`,
      { headers: { Accept: 'application/dns-json' } }
    );

    if (!response.ok) throw new Error('DNS lookup failed');

    const data = await response.json();
    // Remove trailing dots from nameservers
    const nameServers = data.Answer?.map((a: any) => 
      a.data.toLowerCase().replace(/\.$/, '')
    ) || [];

    const patterns: Record<string, RegExp> = {
      GoDaddy: /(domaincontrol|godaddy)\.com$/i,
      Namecheap: /registrar-servers\.com$/i,
      'Google Domains': /googledomains\.com$/i,
      Cloudflare: /cloudflare\.com$/i,
      'Network Solutions': /worldnic\.com$/i,
      Hover: /hover\.com$/i,
      Bluehost: /bluehost\.com$/i,
      HostGator: /hostgator\.com$/i,
      'AWS Route 53': /awsdns-.*\.(com|org|net|co\.uk)$/i,
      Squarespace: /squarespace\.com$/i,
      Wix: /wixdns\.net$/i,
      DigitalOcean: /digitalocean\.com$/i,
      'DreamHost': /dreamhost\.com$/i,
      'Domain.com': /name-services\.com$/i,
    };

    for (const [registrar, pattern] of Object.entries(patterns)) {
      if (nameServers.some((ns: string) => pattern.test(ns))) {
        return {
          registrar,
          confidence: 'high',
          method: 'nameserver',
          nameServers,
          detectedAt: new Date().toISOString(),
        };
      }
    }

    return {
      registrar: 'Unknown',
      confidence: 'low',
      method: 'nameserver',
      nameServers,
      detectedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Nameserver detection error:', error);
    return {
      registrar: 'Unknown',
      confidence: 'low',
      method: 'nameserver',
      detectedAt: new Date().toISOString(),
    };
  }
}

/**
 * Detect registrar via RDAP
 */
async function detectViaRDAP(domain: string): Promise<RegistrarDetectionResult | null> {
  try {
    const tld = domain.split('.').pop();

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
      { signal: AbortSignal.timeout(5000) }
    );

    if (!response.ok) return null;

    const data = await response.json();

    const registrarEntity = data.entities?.find((e: any) => e.roles?.includes('registrar'));

    if (!registrarEntity) return null;

    const registrar =
      registrarEntity.vcardArray?.[1]?.find((item: any) => item[0] === 'fn')?.[3] ||
      registrarEntity.publicIds?.[0]?.identifier;

    if (!registrar) return null;

    return {
      registrar,
      confidence: 'high',
      method: 'rdap',
      nameServers: data.nameservers?.map((ns: any) => ns.ldhName),
      detectedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('RDAP detection error:', error);
    return null;
  }
}

/**
 * Main function: Detect and store registrar info for a company
 * Call this when creating/updating a company with a domain
 */
export async function detectAndStoreRegistrar(companyId: string, domain: string) {
  const supabase = await supabaseServer();

  // Clean domain
  const cleanDomain = domain
    .toLowerCase()
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .split(':')[0];

  if (!cleanDomain.includes('.')) {
    throw new Error('Invalid domain format');
  }

  // Try RDAP first (most accurate)
  let result = await detectViaRDAP(cleanDomain);

  // Fallback to nameserver detection
  if (!result || result.registrar === 'Unknown') {
    result = await detectViaNameservers(cleanDomain);
  }

  // Store in companies table
  const { error } = await supabase
    .from('companies')
    .update({
      domain_registrar: result.registrar,
      domain_registrar_detected_at: result.detectedAt,
      domain_registrar_confidence: result.confidence,
      domain_registrar_method: result.method,
      domain_nameservers: result.nameServers || null,
    })
    .eq('id', companyId);

  if (error) {
    console.error('Failed to store registrar info:', error);
    throw error;
  }

  return result;
}

/**
 * Helper: Re-detect registrar for existing companies
 * Useful for batch updates or manual refresh
 */
export async function refreshRegistrarInfo(companyId: string) {
  const supabase = await supabaseServer();

  // Get company domain
  const { data: company, error: fetchError } = await supabase
    .from('companies')
    .select('domain')
    .eq('id', companyId)
    .single();

  if (fetchError || !company?.domain) {
    throw new Error('Company not found or no domain set');
  }

  return detectAndStoreRegistrar(companyId, company.domain);
}
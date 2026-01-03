// lib/registrar/instructions.ts

/**
 * Registrar-specific DNS delegation instructions
 * Each registrar has unique steps for granting access
 */

export type RegistrarInstructions = {
  registrar: string;
  method: 'account_sharing' | 'api_token' | 'nameserver_change' | 'email_verification';
  steps: {
    title: string;
    description: string;
    image?: string; // Optional screenshot URL
    link?: string;
  }[];
  estimatedTime: string;
  videoUrl?: string; // Optional Loom video
  notes?: string[];
};

export const REGISTRAR_INSTRUCTIONS: Record<string, RegistrarInstructions> = {
  'GoDaddy': {
    registrar: 'GoDaddy',
    method: 'account_sharing',
    estimatedTime: '5 minutes',
    videoUrl: 'https://www.loom.com/share/your-godaddy-video',
    steps: [
      {
        title: 'Log in to GoDaddy',
        description: 'Go to https://account.godaddy.com and sign in',
        link: 'https://account.godaddy.com',
      },
      {
        title: 'Navigate to Delegate Access',
        description: 'Click your profile icon → Account Settings → Delegate Access',
        link: 'https://account.godaddy.com/access',
      },
      {
        title: 'Invite our team',
        description: 'Click "Invite to Access" and enter: dns@youragency.com',
      },
      {
        title: 'Select permissions',
        description: 'Grant "Products & Domains" access with "Edit" permissions',
      },
      {
        title: 'Send invitation',
        description: 'Click "Invite" - we\'ll receive an email and accept within 24 hours',
      },
    ],
    notes: [
      'You maintain full control - you can revoke access anytime',
      'We only need access to DNS settings, not billing information',
    ],
  },

  'Namecheap': {
    registrar: 'Namecheap',
    method: 'account_sharing',
    estimatedTime: '5 minutes',
    steps: [
      {
        title: 'Log in to Namecheap',
        description: 'Go to https://www.namecheap.com and sign in',
        link: 'https://www.namecheap.com',
      },
      {
        title: 'Go to Account Settings',
        description: 'Click Profile → Tools → Manage Users',
        link: 'https://ap.www.namecheap.com/settings/tools/apiaccess',
      },
      {
        title: 'Add team member',
        description: 'Click "Add a New User" and enter: dns@youragency.com',
      },
      {
        title: 'Set permissions',
        description: 'Check "Manage Domains" and "Manage DNS" - uncheck billing',
      },
      {
        title: 'Send invitation',
        description: 'Click "Invite" - we\'ll accept and configure your DNS',
      },
    ],
    notes: [
      'Alternative: Enable API access if you prefer (requires whitelisting our IPs)',
    ],
  },

  'Cloudflare': {
    registrar: 'Cloudflare',
    method: 'api_token',
    estimatedTime: '3 minutes',
    steps: [
      {
        title: 'Log in to Cloudflare',
        description: 'Go to https://dash.cloudflare.com and sign in',
        link: 'https://dash.cloudflare.com',
      },
      {
        title: 'Navigate to API Tokens',
        description: 'Click Profile → API Tokens → Create Token',
        link: 'https://dash.cloudflare.com/profile/api-tokens',
      },
      {
        title: 'Use DNS template',
        description: 'Click "Use template" next to "Edit zone DNS"',
      },
      {
        title: 'Configure token',
        description: 'Select your domain under "Zone Resources" → Specific zone',
      },
      {
        title: 'Create and copy token',
        description: 'Click "Continue to summary" → "Create Token" → Copy the token',
      },
      {
        title: 'Share token securely',
        description: 'Paste the token in the field below (we encrypt it immediately)',
      },
    ],
    notes: [
      'API tokens are more secure than sharing account access',
      'You can revoke the token anytime from your Cloudflare dashboard',
    ],
  },

  'Google Domains': {
    registrar: 'Google Domains',
    method: 'email_verification',
    estimatedTime: '10 minutes',
    notes: [
      'Google Domains was acquired by Squarespace in 2023',
      'Existing customers can still manage domains but may want to transfer',
    ],
    steps: [
      {
        title: 'Log in to Google Domains',
        description: 'Go to https://domains.google.com and sign in',
        link: 'https://domains.google.com',
      },
      {
        title: 'Select your domain',
        description: 'Click on the domain you want to manage',
      },
      {
        title: 'Go to DNS settings',
        description: 'Click "DNS" in the left sidebar',
      },
      {
        title: 'Share verification code',
        description: 'We\'ll send you specific DNS records to add. Please add them and let us know when complete.',
      },
    ],
  },

  'AWS Route 53': {
    registrar: 'AWS Route 53',
    method: 'api_token',
    estimatedTime: '10 minutes',
    videoUrl: 'https://www.loom.com/share/your-aws-video',
    steps: [
      {
        title: 'Log in to AWS Console',
        description: 'Go to https://console.aws.amazon.com and sign in',
        link: 'https://console.aws.amazon.com',
      },
      {
        title: 'Navigate to IAM',
        description: 'Search for "IAM" in the services search',
        link: 'https://console.aws.amazon.com/iam',
      },
      {
        title: 'Create IAM user',
        description: 'Users → Add user → Name: "YourAgency-DNS" → Programmatic access',
      },
      {
        title: 'Attach policy',
        description: 'Attach existing policy: "AmazonRoute53DomainsFullAccess"',
      },
      {
        title: 'Get credentials',
        description: 'Copy the Access Key ID and Secret Access Key',
      },
      {
        title: 'Share credentials securely',
        description: 'Paste both keys in the secure form below',
      },
    ],
    notes: [
      'We recommend creating a dedicated IAM user for DNS management',
      'You can delete this user anytime to revoke access',
    ],
  },

  'Squarespace': {
    registrar: 'Squarespace',
    method: 'account_sharing',
    estimatedTime: '5 minutes',
    steps: [
      {
        title: 'Log in to Squarespace',
        description: 'Go to https://account.squarespace.com and sign in',
        link: 'https://account.squarespace.com',
      },
      {
        title: 'Go to Settings',
        description: 'Click Settings → Permissions',
      },
      {
        title: 'Invite contributor',
        description: 'Click "Invite Contributor" → Enter: dns@youragency.com',
      },
      {
        title: 'Set permissions',
        description: 'Select "Administrator" or custom with "Domains" access',
      },
      {
        title: 'Send invitation',
        description: 'Click "Invite" - we\'ll accept within 24 hours',
      },
    ],
  },

  'Network Solutions': {
    registrar: 'Network Solutions',
    method: 'account_sharing',
    estimatedTime: '5 minutes',
    steps: [
      {
        title: 'Log in to Network Solutions',
        description: 'Go to https://www.networksolutions.com and sign in',
        link: 'https://www.networksolutions.com/manage-it',
      },
      {
        title: 'Go to Account Manager',
        description: 'Click "Account Manager" → "Account Settings"',
      },
      {
        title: 'Add authorized user',
        description: 'Click "Add User" under Account Access',
      },
      {
        title: 'Enter our email',
        description: 'Email: dns@youragency.com → Grant "Domain Management" access',
      },
      {
        title: 'Confirm invitation',
        description: 'Click "Send Invitation" - we\'ll accept and begin setup',
      },
    ],
  },

  'Hover': {
    registrar: 'Hover',
    method: 'nameserver_change',
    estimatedTime: '3 minutes',
    steps: [
      {
        title: 'Log in to Hover',
        description: 'Go to https://www.hover.com and sign in',
        link: 'https://www.hover.com/signin',
      },
      {
        title: 'Select your domain',
        description: 'Click on the domain you want to manage',
      },
      {
        title: 'Navigate to nameservers',
        description: 'Click "Edit" next to Nameservers',
      },
      {
        title: 'Use custom nameservers',
        description: 'We\'ll provide custom nameservers - enter them and click "Save"',
      },
    ],
    notes: [
      'Changes can take up to 48 hours to propagate',
      'We\'ll monitor and confirm when the change is complete',
    ],
  },

  'Wix': {
    registrar: 'Wix',
    method: 'nameserver_change',
    estimatedTime: '5 minutes',
    steps: [
      {
        title: 'Log in to Wix',
        description: 'Go to https://www.wix.com and sign in',
        link: 'https://www.wix.com',
      },
      {
        title: 'Go to Domains',
        description: 'Click "Domains" in your site dashboard',
        link: 'https://www.wix.com/my-account/domains/',
      },
      {
        title: 'Select your domain',
        description: 'Click on the domain → "Manage DNS Records"',
      },
      {
        title: 'Point nameservers',
        description: 'We\'ll provide nameservers to point to our DNS management',
      },
    ],
  },

  'Bluehost': {
    registrar: 'Bluehost',
    method: 'account_sharing',
    estimatedTime: '5 minutes',
    steps: [
      {
        title: 'Log in to Bluehost',
        description: 'Go to https://my.bluehost.com and sign in',
        link: 'https://my.bluehost.com',
      },
      {
        title: 'Navigate to domains',
        description: 'Click "Domains" in the left sidebar',
      },
      {
        title: 'Manage domain',
        description: 'Find your domain → Click "Manage"',
      },
      {
        title: 'Share cPanel access',
        description: 'We need cPanel access - create a temporary user or share existing credentials securely',
      },
    ],
    notes: [
      'Alternative: You can add DNS records yourself following our instructions',
    ],
  },

  'Unknown': {
    registrar: 'Unknown',
    method: 'email_verification',
    estimatedTime: '15 minutes',
    steps: [
      {
        title: 'Identify your registrar',
        description: 'We couldn\'t auto-detect your registrar. Please check your domain purchase receipt or email.',
      },
      {
        title: 'Contact us',
        description: 'Email us at dns@youragency.com with your registrar name and domain',
      },
      {
        title: 'We\'ll provide instructions',
        description: 'We\'ll send you specific instructions for your registrar within 24 hours',
      },
    ],
    notes: [
      'Common registrars: GoDaddy, Namecheap, Google Domains, Cloudflare',
      'You can find your registrar by doing a WHOIS lookup',
    ],
  },
};

/**
 * Get instructions for a specific registrar
 */
export function getRegistrarInstructions(registrar: string): RegistrarInstructions {
  return REGISTRAR_INSTRUCTIONS[registrar] || REGISTRAR_INSTRUCTIONS['Unknown'];
}

/**
 * Get all supported registrars
 */
export function getSupportedRegistrars(): string[] {
  return Object.keys(REGISTRAR_INSTRUCTIONS).filter(r => r !== 'Unknown');
}
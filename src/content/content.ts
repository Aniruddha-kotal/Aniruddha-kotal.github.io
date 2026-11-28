// Single source of truth for all site copy. The UI, SEO metadata and the AI-readable files
// (llms.txt, llms-full.txt, portfolio.md) are all generated from this file.
// The phone number is intentionally not included because the site is public.

export type ImageName =
  'art-face' | 'art-hand' | 'about-cutout' | 'moment-kurta' | 'moment-crossed' | 'moment-rocks';

/** Which brand mark to show next to a social link. See components/icons/SocialIcon.tsx. */
export type SocialIconName =
  'linkedin' | 'github' | 'instagram' | 'leetcode' | 'codingninjas' | 'topmate';

export interface LinkItem {
  label: string;
  href: string;
  icon: SocialIconName;
}

export interface Stat {
  value: number;
  suffix: string;
  label: string;
}

export interface Role {
  company: string;
  title: string;
  location: string;
  period: string;
  highlights: string[];
}

export interface SkillGroup {
  group: string;
  items: string[];
}

export interface Project {
  name: string;
  period: string;
  stack: string[];
  summary: string;
  href?: string;
  hrefLabel?: string;
}

export interface Education {
  school: string;
  degree: string;
  period: string;
  note: string;
}

export interface GalleryItem {
  image: ImageName;
  alt: string;
  /** Short caption shown under the frame. */
  label: string;
}

export interface Content {
  site: { url: string; title: string; description: string; locale: string };
  profile: {
    /** Short welcome shown above the name in the hero. */
    greeting: string;
    name: string;
    role: string;
    headline: string;
    experienceYears: string;
    location: string;
    summary: string;
    about: string[];
    email: string;
    resumePath: string;
    portrait: ImageName;
    portraitAlt: string;
    /** Technologies written around the ring behind the portrait. */
    hudLabels: string[];
  };
  links: LinkItem[];
  stats: Stat[];
  experience: Role[];
  skills: SkillGroup[];
  projects: Project[];
  education: Education[];
  achievements: string[];
  gallery: GalleryItem[];
  backgrounds: { hero: ImageName; contact: ImageName };
}

export const content: Content = {
  site: {
    url: 'https://aniruddha-kotal.github.io',
    title: 'Aniruddha Kotal | Software Developer (Java, Spring Boot, AWS)',
    description:
      'Portfolio of Aniruddha Kotal, a software developer with 4.5+ years of experience building and operating Java and Spring Boot services on AWS.',
    locale: 'en',
  },

  profile: {
    greeting: 'Hi, I’m',
    name: 'Aniruddha Kotal',
    role: 'Software Developer',
    headline:
      'Java · Spring Boot · AWS · Microservices · Distributed Systems · AI-Assisted Engineering',
    experienceYears: '4.5+',
    location: 'Hyderabad, India',
    summary:
      'Backend-focused Software Engineer with 4.5+ years of experience building and scaling enterprise applications and cloud-native microservices. Experienced in distributed data processing, production reliability, security modernization, and large-scale backend systems.',
    about: [
      'I am a Backend Software Engineer with 4.5+ years of experience developing and maintaining enterprise applications across Java, Spring Boot, Ruby on Rails, and AWS.',
      'At Cornerstone OnDemand, I work on cloud-native services, focusing on scalability, distributed data processing, production reliability, and security modernization. My recent work includes redesigning DynamoDB cleanup workflows for enterprise-scale partitions and upgrading Spring Boot services to the latest framework generation.',
      'I enjoy solving complex backend engineering problems, improving system performance, and making production systems more reliable. I also leverage AI-assisted development tools such as GitHub Copilot, Amazon Q, and Kiro to improve engineering productivity.',
    ],
    email: 'aniruddhakotal0203@gmail.com',
    resumePath: '/resume/Aniruddha-Kotal-Resume.pdf',
    portrait: 'about-cutout',
    portraitAlt:
      'Aniruddha Kotal in profile, wearing glasses and a checked shirt, with his right side dissolving into cyan particles',
    hudLabels: ['Java', 'Spring Boot', 'AWS', 'Kubernetes', 'Docker', 'Kafka', 'Spring AI', 'RAG'],
  },

  links: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/aniruddha-kotal/', icon: 'linkedin' },
    { label: 'GitHub', href: 'https://github.com/Aniruddha-kotal', icon: 'github' },
    { label: 'LeetCode', href: 'https://leetcode.com/u/aniruddhakotal0203/', icon: 'leetcode' },
    {
      label: 'Coding Ninjas',
      href: 'https://www.naukri.com/code360/profile/f1c9c071-325a-4303-81c7-9fd6dca3c23c',
      icon: 'codingninjas',
    },
    { label: 'Topmate', href: 'https://topmate.io/aniruddha_kotal/', icon: 'topmate' },
    { label: 'Instagram', href: 'https://www.instagram.com/the_xoy/', icon: 'instagram' },
  ],

  stats: [
    { value: 4.5, suffix: '+', label: 'Years of experience' },
    { value: 1.6, suffix: 'M', label: 'Records handled per partition' },
    { value: 600, suffix: '+', label: 'DSA problems solved' },
    { value: 90, suffix: '%', label: 'Less engineering dependency for localization updates' },
  ],

  experience: [
    {
      company: 'Cornerstone OnDemand',
      title: 'Software Developer',
      location: 'Hyderabad',
      period: 'May 2024 – Present',
      highlights: [
        'Scaled the DataKosh DynamoDB copydown for enterprise partitions of up to 1.6M records with streaming page-by-page deletes, exponential-backoff batch retries and checkpointed cleanup that resumes across Lambda invocations, eliminating memory failures and recurring production failures.',
        'Led the Spring Boot 3.5 to 4.0 migration of LXP Hub Service, moving to Spring Framework 7, Spring Security 7, Tomcat 11 and Spring Cloud AWS 4 (AWS SDK v2), clearing about 54 deferred container CVEs and fixing MongoDB configuration and SQS listener regressions.',
        'Improved AWS production reliability by fixing ECS disk-exhaustion deployment failures with RAM-backed tmpfs and larger nodes across production regions. Reduced Splunk ingestion costs through activity-log optimization and added TTL-based lifecycle policies for 80+ event types.',
        'Remediated dozens of Prisma and Black Duck vulnerabilities across DataKosh services and LXP Hub (Spring, Tomcat, Netty, Jackson, Logback, Bouncy Castle), unblocking CI security gates and releases across 12+ environments.',
        'Built an enterprise dynamic translation framework that lets administrators manage 1,000+ UI labels across 25+ languages through a React.js interface, cutting engineering dependency for localization updates by 90%.',
        'Implemented admin-controlled role management through SAML responses, enabling dynamic user-role administration.',
      ],
    },
    {
      company: 'IBM',
      title: 'Software Developer',
      location: 'Kolkata',
      period: 'September 2021 – June 2023',
      highlights: [
        'Led development and maintenance of a finance invoice-tracking application with live tracking, serving 50,000+ users, and integrated five company regions, expanding the client base by 10%.',
        'Developed an AWS-based file-transfer solution to migrate workloads off on-premises infrastructure, reducing server costs by 40% and improving application response time by 30%.',
      ],
    },
  ],

  skills: [
    {
      group: 'Languages & Data',
      items: [
        'Java',
        'Ruby on Rails',
        'JavaScript',
        'SQL',
        'DynamoDB',
        'MySQL',
        'MongoDB',
        'PostgreSQL',
        'Redis',
      ],
    },
    {
      group: 'Backend',
      items: [
        'Spring Boot 3.x / 4.x',
        'Spring Security',
        'Spring Cloud',
        'REST APIs',
        'Microservices',
        'Kafka',
        'SQS / SNS',
        'JWT / OAuth2',
        'SAML',
        'Design Patterns',
      ],
    },
    {
      group: 'AI & Agentic',
      items: [
        'Kiro CLI',
        'Amazon Q',
        'GitHub Copilot',
        'Spring AI',
        'RAG',
        'Tool Calling',
        'Advisors',
        'Prompt Engineering',
      ],
    },
    {
      group: 'Cloud & DevOps',
      items: [
        'AWS Lambda',
        'ECS',
        'S3',
        'SQS',
        'SNS',
        'CloudFormation',
        'Docker',
        'Kubernetes',
        'Jenkins',
        'Bitbucket Pipelines',
        'Git',
        'Splunk',
        'Prisma / Black Duck',
        'CI/CD',
      ],
    },
  ],

  projects: [
    {
      name: 'DataKosh DynamoDB Copydown',
      period: 'Cornerstone OnDemand',
      stack: ['Java', 'AWS Lambda', 'DynamoDB'],
      summary:
        'Reworked a copydown job so enterprise partitions with up to 1.6M records no longer run out of memory. It deletes page by page, retries batches with exponential backoff, and checkpoints its progress so a cleanup can resume across Lambda invocations.',
    },
    {
      name: 'LXP Hub Service: Spring Boot 4 Migration',
      period: 'Cornerstone OnDemand',
      stack: ['Spring Boot 4', 'Spring Security 7', 'Tomcat 11', 'AWS SDK v2'],
      summary:
        'Upgraded a production service from Spring Boot 3.5 to 4.0, clearing about 54 deferred container CVEs. Traced a Mongo database-name regression and an SQS listener registration failure to their root causes and fixed both.',
    },
    {
      name: 'ElectroKart',
      period: 'April 2023',
      stack: ['Java', 'Spring Boot', 'MySQL', 'Docker', 'Kubernetes'],
      summary:
        'Modular Spring Boot e-commerce backend with JWT / OAuth2 (Okta) and Spring Security, payment gateway integration, circuit-breaker resilience and JUnit 5 test coverage.',
      href: 'https://github.com/Aniruddha-kotal/ElectroKart',
      hrefLabel: 'View on GitHub',
    },
    {
      name: 'NodeCraft Inventory Manager',
      period: 'December 2023',
      stack: ['Node.js', 'PostgreSQL', 'AWS EC2'],
      summary:
        'Node.js REST backend on PostgreSQL with Bitbucket Pipelines CI/CD to AWS EC2, PM2 process management and API validation.',
      href: 'https://bitbucket.org/aniruddhaws/node/src/development/',
      hrefLabel: 'View on Bitbucket',
    },
  ],

  education: [
    {
      school: "St. Mary's Group of Institutions, Hyderabad",
      degree: 'B.Tech, Computer Science and Engineering',
      period: '2016 – 2020',
      note: 'Affiliated to JNTU Hyderabad',
    },
  ],

  achievements: [
    'Solved 600+ DSA problems on LeetCode and Coding Ninjas, and holds the Ninja Dominator rank (highest) in the Coding Ninjas League.',
    'Microservices with Spring Boot, Spring Cloud, Docker and Kubernetes (Udemy certificate).',
  ],

  gallery: [
    {
      image: 'moment-kurta',
      alt: 'Aniruddha Kotal in a cream kurta, looking to the side as his right side dissolves into cyan particles',
      label: 'Dissolve',
    },
    {
      image: 'moment-crossed',
      alt: 'Black and white portrait of Aniruddha Kotal with arms crossed, sharp against a blurred background',
      label: 'Noir',
    },
    {
      image: 'moment-rocks',
      alt: 'Aniruddha Kotal in sunglasses and a checked jacket, seated with hands clasped, lit with cyan and purple edge light',
      label: 'Signal',
    },
  ],

  backgrounds: { hero: 'art-face', contact: 'art-hand' },
};

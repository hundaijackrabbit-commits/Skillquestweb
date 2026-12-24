import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { getCanonicalSkillForSlug, getRelatedSkills, getCareersForSkill, getSkillPathsForSkill, getBlogPostsForSkill } from '@/lib/content';
import { Breadcrumbs } from '@/components/navigation/breadcrumbs';
import { absoluteUrl } from '@/lib/site';
import { breadcrumbList } from '@/lib/seo';

const intents = {
  'how-to': { label: 'How to develop', intro: 'Turn the skill into repeatable behaviour with a staged practice plan.' },
  examples: { label: 'Examples', intro: 'See where the skill appears in realistic work situations and what strong execution looks like.' },
  techniques: { label: 'Techniques & frameworks', intro: 'Use concrete methods, subskills, and practice structures instead of relying on vague advice.' },
  mistakes: { label: 'Common mistakes', intro: 'Recognize predictable failure patterns and replace them with better habits.' },
  exercises: { label: 'Exercises', intro: 'Practise deliberately with small tasks that produce observable evidence of improvement.' },
} as const;
type Intent = keyof typeof intents;
const pilotHowTo: Record<string, { title: string; description: string }> = {
  'computer-vision': { title: 'How to Improve Your Computer Vision Skills', description: 'Develop computer vision skills with beginner, intermediate and advanced practice tasks. Explore a staged plan and related technical skills.' },
  'business-intelligence': { title: 'How to Develop Business Intelligence Skills', description: 'Build business intelligence skills through staged practice, from foundational tasks to more advanced workplace applications.' },
  'database-management': { title: 'How to Improve Database Management Skills', description: 'Develop database management skills with a practical progression of beginner, intermediate and advanced tasks.' },
  'game-development': { title: 'How to Develop Game Development Skills', description: 'Build game development skills through a staged practice plan and explore related capabilities for your next learning step.' },
  'ai-agent-orchestration': { title: 'How to Build AI Agent Orchestration Skills', description: 'Explore a practical progression for developing AI agent orchestration skills, from foundational practice to advanced tasks.' },
  'penetration-testing': { title: 'How to Develop Penetration Testing Skills', description: 'Explore a staged learning plan for penetration testing skills. Practise only in authorized environments and build related security capabilities.' },
  'communication': { title: 'How to Improve Communication Skills at Work', description: 'Develop communication skills through beginner, intermediate and advanced practice tasks and related workplace skills.' },
  'reliability': { title: 'How to Improve Reliability at Work', description: 'Build reliability through staged practice tasks and explore related professional capabilities.' },
  'ai-agent-management': { title: 'How to Develop AI Agent Management Skills', description: 'Build AI agent management skills through a staged practice plan, from beginner actions to advanced application.' },
  'devops': { title: 'How to Develop DevOps Skills', description: 'Develop DevOps skills through a progression of practical tasks and explore related technical capabilities.' },
};

const pilotPractice: Record<string, { goal: string; steps: string[][]; example: string; task: string; check: string; source: string; label: string }> = {
"game-development": {
    "goal": "Build a playable prototype around one core mechanic.",
    "steps": [
      [
        "Specify",
        "Define one player action and a measurable win condition."
      ],
      [
        "Prototype",
        "Implement movement and feedback with placeholder assets."
      ],
      [
        "Test",
        "Observe a player without explaining the controls."
      ],
      [
        "Iterate",
        "Fix one observed usability problem and retest."
      ]
    ],
    "example": "A platformer jump feels inconsistent at different frame rates. Move physics updates into the fixed physics loop and compare jump height across frame rates.",
    "task": "Build a one-room platformer in Godot with a goal, restart and visible feedback. Record three playtest observations and implement one improvement.",
    "check": "A new player can complete the room without verbal instructions; you can explain one design tradeoff.",
    "source": "https://docs.godotengine.org/en/stable/getting_started/first_2d_game/index.html",
    "label": "Godot first 2D game tutorial"
  },
  "ai-agent-orchestration": {
    "goal": "Design a bounded workflow with explicit handoffs and failure handling.",
    "steps": [
      [
        "Define",
        "Specify inputs, outputs and allowed actions."
      ],
      [
        "Route",
        "Assign each step to a deterministic function or agent."
      ],
      [
        "Validate",
        "Check structured outputs and require approval for consequential actions."
      ],
      [
        "Evaluate",
        "Test failures, latency and cost against a simpler baseline."
      ]
    ],
    "example": "A support workflow classifies a synthetic ticket, retrieves policy text and drafts a reply. If retrieval fails, it routes to a human instead of inventing policy.",
    "task": "Build a mock ticket workflow using synthetic data and read-only tools. Test ten cases including missing data and malformed outputs.",
    "check": "You can show a trace of each handoff and demonstrate that failures stop safely.",
    "source": "https://www.anthropic.com/research/building-effective-agents",
    "label": "Anthropic: Building effective agents"
  },
  "penetration-testing": {
    "goal": "Practise systematic security assessment in an explicitly authorized training lab.",
    "steps": [
      [
        "Scope",
        "Document permitted systems, actions and stopping conditions."
      ],
      [
        "Observe",
        "Identify expected application behavior in the lab."
      ],
      [
        "Assess",
        "Use guided lab exercises to understand a vulnerability and its impact."
      ],
      [
        "Report",
        "Document evidence, remediation and a safe retest."
      ]
    ],
    "example": "A training application permits a test account to see a record assigned to another test account. The report explains the authorization failure and recommends server-side access checks.",
    "task": "Complete an introductory access-control exercise in a purpose-built training lab. Write a report describing expected behavior, observed behavior and remediation without testing external systems.",
    "check": "Your report distinguishes authentication from authorization and stays within the lab scope.",
    "source": "https://portswigger.net/web-security/access-control",
    "label": "PortSwigger Web Security Academy: Access control"
  },
  "communication": {
    "goal": "Deliver a clear message and verify shared understanding.",
    "steps": [
      [
        "Plan",
        "Identify audience, purpose and desired action."
      ],
      [
        "Express",
        "State the main point and supporting facts plainly."
      ],
      [
        "Listen",
        "Ask an open question and paraphrase the response."
      ],
      [
        "Confirm",
        "Agree on next steps, owner and deadline."
      ]
    ],
    "example": "Instead of saying a report is urgent, explain that the client needs the figures by Thursday noon, ask what obstacles exist and confirm who will send them.",
    "task": "Practise a two-minute project update with a partner. Ask them to summarize the request, then revise any misunderstood details.",
    "check": "The listener can accurately identify the action, owner and deadline.",
    "source": "https://www.ahrq.gov/teamstepps-program/curriculum/communication/index.html",
    "label": "AHRQ TeamSTEPPS communication curriculum"
  },
  "reliability": {
    "goal": "Create a repeatable system for meeting commitments and communicating exceptions.",
    "steps": [
      [
        "Capture",
        "Record commitments and their deadlines."
      ],
      [
        "Plan",
        "Estimate effort and reserve time for uncertainty."
      ],
      [
        "Monitor",
        "Check progress and flag risks early."
      ],
      [
        "Close",
        "Confirm completion or renegotiate before the deadline."
      ]
    ],
    "example": "A supplier delay threatens a Friday delivery. A reliable colleague alerts stakeholders on Wednesday, explains options and agrees on a revised commitment rather than silently missing Friday.",
    "task": "Track five commitments for one week. Record deadlines, completion, early warnings and causes of misses. Adjust one planning habit.",
    "check": "You can calculate the proportion delivered as agreed and identify a specific improvement.",
    "source": "https://www.pmi.org/learning/library",
    "label": "Project Management Institute learning library"
  },
  "ai-agent-management": {
    "goal": "Supervise an AI-assisted process using clear quality and escalation rules.",
    "steps": [
      [
        "Assign",
        "Define the task and permitted data access."
      ],
      [
        "Bound",
        "Set spending limits and human approval requirements."
      ],
      [
        "Review",
        "Sample outputs against a quality rubric."
      ],
      [
        "Improve",
        "Record errors and adjust instructions or controls."
      ]
    ],
    "example": "An AI assistant drafts customer replies but cannot issue refunds. A reviewer checks accuracy and tone; refund requests are routed to an authorized employee.",
    "task": "Create a rubric for a synthetic customer-support task and evaluate ten AI outputs for accuracy, privacy and escalation. Record failures and revise one control.",
    "check": "You can explain when the system must defer to a human and show evidence that the rule works in test cases.",
    "source": "https://www.nist.gov/itl/ai-risk-management-framework",
    "label": "NIST AI Risk Management Framework"
  },
  "devops": {
    "goal": "Build a repeatable delivery pipeline with a tested recovery path.",
    "steps": [
      [
        "Version",
        "Store a small application and configuration in version control."
      ],
      [
        "Test",
        "Run automated checks on proposed changes."
      ],
      [
        "Release",
        "Deploy to a disposable staging environment."
      ],
      [
        "Recover",
        "Inspect logs and rehearse reverting a failed release."
      ]
    ],
    "example": "A change breaks a health endpoint. A pipeline test catches the failure before deployment; if a staging release fails, the team restores the previous known-good version.",
    "task": "Create a small application with a health endpoint and a CI workflow that runs tests. Introduce a failing test, observe the blocked workflow and restore the passing version.",
    "check": "You can reproduce the build from a clean checkout and explain how a failed change is prevented from reaching production.",
    "source": "https://docs.github.com/en/actions",
    "label": "GitHub Actions documentation"
  },
  "computer-vision": {
    "goal": "Build and evaluate a small image classifier before attempting object detection.",
    "steps": [
      [
        "Define",
        "Choose two visually distinguishable classes and define what counts as an error."
      ],
      [
        "Collect",
        "Use consented or openly licensed images; split by source or subject before augmentation."
      ],
      [
        "Train",
        "Start with a simple baseline or pretrained model; tune only on validation data."
      ],
      [
        "Evaluate",
        "Inspect a confusion matrix and test failures under different lighting and backgrounds."
      ]
    ],
    "example": "A classifier tested on 100 held-out images gets 90 correct. If all ten errors occur on dim images, overall accuracy hides a deployment weakness. Collect representative dim images and evaluate again on a fresh holdout.",
    "task": "Build a two-class classifier with a documented train, validation and test split. Compare a baseline with one improvement and record per-class precision and recall.",
    "check": "You can explain why near-duplicate images in training and testing inflate apparent performance, and identify one failure mode from actual errors.",
    "source": "https://docs.pytorch.org/tutorials/beginner/transfer_learning_tutorial.html",
    "label": "PyTorch transfer learning tutorial"
  },
  "business-intelligence": {
    "goal": "Turn a business question into a reproducible metric and a decision.",
    "steps": [
      [
        "Question",
        "Define the decision, audience, reporting period and metric."
      ],
      [
        "Prepare",
        "Check missing values, duplicate rows and the grain of each table."
      ],
      [
        "Model",
        "Connect facts to dimensions and validate totals against the source."
      ],
      [
        "Communicate",
        "Choose a chart that answers the question and state the limitations."
      ]
    ],
    "example": "A store reports $12,000 revenue and 300 orders, giving $40 revenue per order. A second store reports $9,000 and 150 orders, giving $60 per order. The first leads on revenue; the second leads on order value. Choose the metric that matches the decision.",
    "task": "Create a small synthetic sales table with dates, store, order ID and revenue. Build a dashboard showing revenue, distinct orders and revenue per order; reconcile each metric to the raw data.",
    "check": "You can explain why averaging store-level order values without weighting by order count can mislead.",
    "source": "https://learn.microsoft.com/en-us/power-bi/guidance/star-schema",
    "label": "Microsoft Power BI star schema guidance"
  },
  "database-management": {
    "goal": "Design a small relational database and demonstrate that it protects data integrity.",
    "steps": [
      [
        "Model",
        "Identify entities, primary keys and relationships."
      ],
      [
        "Constrain",
        "Add foreign keys, uniqueness and appropriate nullability."
      ],
      [
        "Query",
        "Write joins and inspect query plans before adding indexes."
      ],
      [
        "Recover",
        "Test a transaction rollback and restore a backup in a separate environment."
      ]
    ],
    "example": "An orders table references a customers table. A foreign key prevents an order from pointing to a nonexistent customer. A transaction can keep an order and its line items consistent if one insert fails.",
    "task": "In a local PostgreSQL database, create customers, orders and order_items tables. Insert sample data, write a revenue-by-customer query, test an invalid foreign key and compare EXPLAIN plans before and after a relevant index.",
    "check": "You can explain the difference between a constraint and an index, and demonstrate a successful rollback.",
    "source": "https://www.postgresql.org/docs/current/tutorial.html",
    "label": "PostgreSQL tutorial"
  }
};

const clean = (values: Array<string | undefined | null>) => values.filter((value): value is string => Boolean(value));

export async function generateMetadata({ params }: { params: Promise<{ slug: string; intent: string }> }): Promise<Metadata> {
  const { slug, intent } = await params; const skill = await getCanonicalSkillForSlug(slug); const config = Object.prototype.hasOwnProperty.call(intents, intent) ? intents[intent as Intent] : undefined;
  if (!skill || !config) return { title: 'Lesson not found' };
  const canonicalUrl = absoluteUrl(`/skills/${skill.slug}/lessons/${intent}`);
  const pilot = intent === 'how-to' ? pilotHowTo[skill.slug] : undefined;
  const title = pilot?.title ?? `${config.label} ${skill.name}`;
  const description = pilot?.description ?? `${config.intro} A practical ${skill.name} lesson from Modern Skill Lab.`;
  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: { title: `${title} | Modern Skill Lab`, description, type: 'article', url: canonicalUrl },
  };
}

export default async function SkillIntentLesson({ params }: { params: Promise<{ slug: string; intent: string }> }) {
  const { slug, intent } = await params; const skill = await getCanonicalSkillForSlug(slug); const config = Object.prototype.hasOwnProperty.call(intents, intent) ? intents[intent as Intent] : undefined;
  if (!skill || !config) notFound();
  if (slug !== skill.slug) permanentRedirect(`/skills/${skill.slug}/lessons/${intent}`);
  const pilot = intent === 'how-to' ? pilotHowTo[skill.slug] : undefined;
  const lessonTitle = pilot?.title ?? `${config.label} ${skill.name}`;
  const practice = intent === 'how-to' ? pilotPractice[skill.slug] : undefined;
  const related = (await getRelatedSkills(skill.id, 6)).slice(0, 6);
  const nextLinks = practice ? await Promise.all([getCareersForSkill(skill.slug), getSkillPathsForSkill(skill.slug, 2), getBlogPostsForSkill(skill.slug, 2)]) : null;
  const learningLinks = nextLinks ? [
    ...nextLinks[0].slice(0, 2).map(item => ({ href: `/careers/${item.slug}`, title: item.title, kind: 'Career' })),
    ...nextLinks[1].map(item => ({ href: `/paths/${item.id}`, title: item.name, kind: 'Learning path' })),
    ...nextLinks[2].map(item => ({ href: `/blog/${item.slug}`, title: item.title, kind: 'Article' })),
  ] : [];
  const canonicalUrl = absoluteUrl(`/skills/${skill.slug}/lessons/${intent}`);
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: lessonTitle,
        description: pilot?.description ?? config.intro,
        mainEntityOfPage: canonicalUrl,
        dateModified: skill.lastUpdated,
        author: { '@type': 'Organization', name: 'Modern Skill Lab' },
        publisher: { '@type': 'Organization', name: 'Modern Skill Lab' },
        about: skill.name,
      },
      breadcrumbList([
        { name: 'Modern Skill Lab', url: absoluteUrl('/') },
        { name: 'Skills', url: absoluteUrl('/skills') },
        { name: skill.name, url: absoluteUrl(`/skills/${skill.slug}`) },
        { name: config.label, url: canonicalUrl },
      ]),
    ],
  };
  const sections: Record<Intent, { title: string; items: string[] }[]> = {
    'how-to': [{ title: 'Start here', items: skill.beginnerActions },{ title: 'Build working proficiency', items: skill.intermediateActions },{ title: 'Stretch toward advanced practice', items: skill.advancedActions }],
    examples: [{ title: 'Real-world situations', items: skill.realWorldScenarios?.length ? skill.realWorldScenarios : clean([skill.whereItShowsUp]) },{ title: 'What strong execution looks like', items: clean([skill.skillInAction, skill.careerApplications]) }],
    techniques: [{ title: 'Core techniques and subskills', items: skill.coreSubskills?.length ? skill.coreSubskills : skill.subskills },{ title: 'Ways to develop them', items: clean([skill.developmentMethods, skill.howToPractice]) }],
    mistakes: [{ title: `Mistakes that weaken ${skill.name}`, items: skill.commonMistakes }],
    exercises: [{ title: 'Beginner exercises', items: skill.beginnerActions },{ title: 'Applied exercises', items: skill.intermediateActions },{ title: 'Measure your progress', items: clean([skill.howToMeasureProgress]) }],
  };
  return <article className="min-h-screen bg-white py-12"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} /><div className="mx-auto max-w-4xl px-6 lg:px-8">
    <Breadcrumbs items={[{label:'Home',href:'/'},{label:'Skills',href:'/skills'},{label:skill.name,href:`/skills/${skill.slug}`},{label:config.label}]} />
    <header className="mt-8"><p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-700">Practical lesson</p><h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">{lessonTitle}</h1><p className="mt-5 text-lg leading-8 text-slate-600">{config.intro}</p></header>
    <div className="mt-10 rounded-2xl border border-blue-100 bg-blue-50 p-6"><h2 className="font-bold text-slate-950">The idea in one minute</h2><p className="mt-2 leading-7 text-slate-700">{skill.fullDefinition}</p>{related.length>0&&<p className="mt-4 text-sm leading-6 text-blue-900">This capability connects directly with {related.slice(0,3).map((item,index)=><span key={item.slug}>{index>0?', ':''}<Link href={`/skills/${item.slug}`} className="font-bold underline decoration-blue-300 underline-offset-2">{item.name}</Link></span>)}. Open those concepts when the lesson depends on them rather than treating {skill.name} as an isolated ability.</p>}</div>
    <nav className="mt-6 flex flex-wrap gap-2" aria-label="More lessons">{Object.entries(intents).map(([key,value])=><Link key={key} aria-current={key===intent ? "page" : undefined} href={`/skills/${skill.slug}/lessons/${key}`} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${key===intent?'bg-slate-950 text-white':'border border-slate-200 text-slate-700 hover:border-blue-300'}`}>{value.label}</Link>)}</nav>
    {practice && <section className="mt-10 space-y-6" aria-label="Guided learning project">
      <h2 className="text-2xl font-bold text-slate-950">Your guided learning project</h2>
      <p className="leading-7 text-slate-700">{practice.goal}</p>
      <figure className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{practice.steps.map(([name, detail], index) => <li key={name} className="rounded-xl border border-blue-200 bg-white p-4"><span className="text-sm font-bold text-blue-700">Step {index + 1}</span><h3 className="mt-1 font-bold text-slate-950">{name}</h3><p className="mt-2 text-sm leading-6 text-slate-700">{detail}</p></li>)}</ol>
        <figcaption className="mt-3 text-sm text-slate-600">Original learning workflow by Modern Skill Lab. Repeat the cycle using evidence from your evaluation.</figcaption>
      </figure>
      <div className="rounded-xl border border-slate-200 p-5"><h3 className="font-bold text-slate-950">Worked example</h3><p className="mt-2 leading-7 text-slate-700">{practice.example}</p></div>
      <div className="rounded-xl border border-slate-200 p-5"><h3 className="font-bold text-slate-950">Try it yourself</h3><p className="mt-2 leading-7 text-slate-700">{practice.task}</p><h3 className="mt-4 font-bold text-slate-950">Success criteria</h3><p className="mt-2 leading-7 text-slate-700">{practice.check}</p></div>
      <p className="text-sm text-slate-700">Further reading: <a className="font-semibold text-blue-700 underline" href={practice.source}>{practice.label}</a>.</p>
    </section>}
    <div className="mt-10 space-y-10">{sections[intent as Intent].map((section) => <section key={section.title}><h2 className="text-2xl font-bold text-slate-950">{section.title}</h2><ol className="mt-5 space-y-3">{section.items.filter(Boolean).map((item,index)=><li key={index} className="flex gap-3 rounded-xl border border-slate-200 p-4"><span className="font-bold text-blue-700">{index+1}.</span><span className="leading-7 text-slate-700">{item}</span></li>)}</ol></section>)}</div>
    {related.length>0&&<section className="mt-12"><h2 className="text-2xl font-bold text-slate-950">Build the surrounding skill cluster</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{related.map((item)=><Link key={item.slug} href={`/skills/${item.slug}`} className="rounded-xl border border-slate-200 p-4 hover:border-blue-300"><span className="font-bold text-slate-950">{item.name}</span><span className="mt-1 block text-sm text-slate-600">{item.shortDefinition}</span></Link>)}</div></section>}
    {learningLinks.length > 0 && <section className="mt-12"><h2 className="text-2xl font-bold text-slate-950">Put this skill into context</h2><p className="mt-2 text-slate-600">Choose a career application, structured learning path or related article to continue.</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{learningLinks.map(item => <Link key={item.href} href={item.href} className="rounded-xl border border-slate-200 p-4 hover:border-blue-300"><span className="block text-xs font-semibold uppercase tracking-wide text-blue-700">{item.kind}</span><span className="mt-1 block font-bold text-slate-950">{item.title}</span></Link>)}</div></section>}
    <section className="mt-12 rounded-3xl bg-slate-950 p-7 text-white"><h2 className="text-2xl font-bold">Keep building this skill</h2><p className="mt-2 text-slate-300">Return to the complete guide for career context, evidence, related skills, practice and progression.</p><Link href={`/skills/${skill.slug}`} className="mt-5 inline-block font-bold text-blue-300">Open the complete {skill.name} guide →</Link></section>
  </div></article>;
}
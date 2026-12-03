import { LearningActionPath } from '@/components/learning/learning-action-path';
import { TextbookChapter } from '@/components/learning/textbook-chapter';
import { getTextbookChapter } from '@/lib/textbook-chapters';
import { ContextualLearningHelp } from '@/components/learning/contextual-learning-help';
import { TranslatedText as T, EnglishGuideNotice } from '@/components/providers/learning-language-provider';
import { LearningPageNavigator } from '@/components/learning/learning-page-navigator';
import { GlossaryLinkedText, RelatedGlossaryTerms } from '@/components/glossary/glossary-links';
import { KnowledgeHighlights } from '@/components/learning/knowledge-highlights';
import { NextStepPrompt } from '@/components/marketing/next-step-prompt';
import { notFound, permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Breadcrumbs } from '@/components/navigation/breadcrumbs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  getSkillBySlug,
  getCanonicalSkills,
  getRelatedSkills,
  getCareersForSkill,
  getCanonicalSkillForSlug,
  getIndustriesForSkill,
  getSkillPathsForSkill,
  getBlogPostsForSkill,
  resolveSkillReferences,
} from '@/lib/content';
import { getSkillCourse } from '@/lib/courses';
import { SkillMission } from '@/components/learning/skill-mission';
import { CurrentSkillBrief } from '@/components/skills/current-skill-brief';
import { CommunicationFieldGuide } from '@/components/skills/communication-field-guide';
import { getSkillIntelligenceBrief } from '@/lib/skill-intelligence';
import { getSkillConnectionReason } from '@/lib/skill-connections';
import { getKnowledgeCheckForSkill } from '@/lib/knowledge-checks';
import { KnowledgeCheckCard } from '@/components/learning/knowledge-check-card';
import { InteractivePracticeCard } from '@/components/learning/interactive-practice-card';
import { getInteractivePracticeForSkill } from '@/lib/interactive-practice';
import {
  formatCategoryName,
  getCategoryColor,
  getRiskLevelColor,
  getDifficultyColor,
} from '@/lib/utils';
import SaveSkillButton from '@/components/skills/save-skill-button';
import { ShareActions } from '@/components/social/share-actions';
import { SkillCommunityPulse } from '@/components/skills/skill-community-pulse';
import { ContentViewTracker } from '@/components/analytics/content-view-tracker';
import { ContinueLearning } from '@/components/learning/continue-learning';
import { ManagedAdSlot } from '@/components/ads/managed-ad-slot';
import { absoluteUrl } from '@/lib/site';
import { ChineseEditionLink } from '@/components/learning/chinese-edition-link';
import { editionPath, hasChineseEdition } from '@/lib/zh-cn/edition-routes';
import { breadcrumbList } from '@/lib/seo';
import {
  isSkillFieldEditoriallyUseful,
} from '@/lib/content-quality';
import {
  Briefcase,
  TrendingUp,
  Clock,
  Target,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Users,
  Building2,
  Zap,
  Shield,
  Globe,
  Sparkles,
  Award,
  Play,
  BarChart3,
  MapPin,
  Layers,
  Activity,
  Eye,
  GraduationCap,
  Link2,
  FileText,
  Search,
  Gauge,
  ArrowRight,
  Route,
  Newspaper,
} from 'lucide-react';

interface SkillDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const skills = await getIndexableSkills();
  return skills.map((skill) => ({ slug: skill.slug }));
  const skills = await getCanonicalSkills();
  return skills.map((skill) => ({
    slug: skill.slug,
  }));
}

export async function generateMetadata({ params }: SkillDetailPageProps) {
  const resolvedParams = await params;
  const [skill, canonicalSkill] = await Promise.all([
    getSkillBySlug(resolvedParams.slug),
    getCanonicalSkillForSlug(resolvedParams.slug),
  ]);
  if (!skill) return { title: 'Skill Not Found' };
  const title = `${skill.name}: Practical Skill Guide`;
  const description = skill.shortDefinition.length > 158 ? `${skill.shortDefinition.slice(0, 155)}…` : skill.shortDefinition;
  const quality = assessSkillContentQuality(skill);

  if (!skill) {
    return {
      title: 'Skill Not Found',
    };
  }

  const title = skill.slug === 'communication'
    ? 'Communication Skills at Work: Examples & Exercises'
    : `${skill.name}: Practical Skill Guide`;
  const description = skill.slug === 'communication'
    ? 'Learn communication skills for work: clear messages, active listening, practical examples, common mistakes, and exercises you can try today.'
    : skill.shortDefinition.length > 158 ? `${skill.shortDefinition.slice(0, 155)}…` : skill.shortDefinition;

  return {
    title, description,
    keywords: [skill.name, ...skill.professionalContexts.slice(0, 5), 'professional skills', 'career development'],
    alternates: { canonical: absoluteUrl(`/skills/${canonicalSkill?.slug ?? skill.slug}`) },
    robots: { index: quality.indexable, follow: true },
    openGraph: { title: `${title} | Modern Skill Lab`, description, type: 'article', url: absoluteUrl(`/skills/${canonicalSkill?.slug ?? skill.slug}`) },
    alternates: {
      canonical: absoluteUrl(`/skills/${canonicalSkill?.slug ?? skill.slug}`),
      ...(hasChineseEdition('skill', canonicalSkill?.slug ?? skill.slug) ? { languages: {
        en: absoluteUrl(`/skills/${canonicalSkill?.slug ?? skill.slug}`),
        'zh-CN': absoluteUrl(editionPath('skill', canonicalSkill?.slug ?? skill.slug)),
      } } : {}),
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: `${title} | Modern Skill Lab`,
      description,
      type: 'article',
      url: absoluteUrl(`/skills/${canonicalSkill?.slug ?? skill.slug}`),
    },
    twitter: { card: 'summary_large_image', title: `${title} | Modern Skill Lab`, description },
  };
}

export default async function SkillDetailPage({ params }: SkillDetailPageProps) {
  const resolvedParams = await params;
  const skill = await getSkillBySlug(resolvedParams.slug);
  if (!skill) notFound();
  const canonicalSkill = await getCanonicalSkillForSlug(skill.slug);
  if (canonicalSkill && canonicalSkill.slug !== skill.slug) permanentRedirect(`/skills/${canonicalSkill.slug}`);
  const [relatedSkills, relatedCareers, relatedIndustries, relatedPaths, relatedPosts, stackedSkills] = await Promise.all([
    getRelatedSkills(skill.id), getCareersForSkill(skill.slug), getIndustriesForSkill(skill.slug), getSkillPathsForSkill(skill.slug), getBlogPostsForSkill(skill.slug), resolveSkillReferences(skill.skillStacksWell ?? [], 6),
  ]);
  const course = getSkillCourse(skill.slug);
  const textbookChapter = getTextbookChapter(skill.slug);
  const currentBrief = getSkillIntelligenceBrief(skill.slug);
  const knowledgeCheck = getKnowledgeCheckForSkill(skill.slug);
  const interactivePractice = getInteractivePracticeForSkill(skill.slug);
  const nextConnectedSkill = relatedSkills[0];
  const nextConnection = nextConnectedSkill ? { name: nextConnectedSkill.name, slug: nextConnectedSkill.slug, reason: getSkillConnectionReason(skill, nextConnectedSkill) } : undefined;
  const missions = [
    { level: 'Starter' as const, action: skill.beginnerActions[0] || `Use ${skill.name} in one small, low-risk task and note the result.`, xp: 30 },
    { level: 'Builder' as const, action: skill.intermediateActions[0] || `Ask a colleague for feedback on one visible example of your ${skill.name} practice.`, xp: 60 },
    { level: 'Stretch' as const, action: skill.advancedActions[0] || `Apply ${skill.name} to a consequential decision and document the evidence you used.`, xp: 90 },
  ];
  const canonicalUrl = absoluteUrl(`/skills/${canonicalSkill?.slug ?? skill.slug}`);
  const categoryColors = getCategoryColor(skill.category);
  const riskColors = getRiskLevelColor(skill.automationRisk);
  const difficultyColors = getDifficultyColor(skill.difficulty || 'intermediate');
  const structuredData = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Article', headline: `${skill.name}: Practical Skill Guide`, description: skill.shortDefinition, mainEntityOfPage: canonicalUrl, dateModified: currentBrief?.reviewedAt ?? skill.lastUpdated, author: { '@type': 'Organization', name: 'Modern Skill Lab' }, publisher: { '@type': 'Organization', name: 'Modern Skill Lab' }, about: skill.name },
    breadcrumbList([{ name: 'Modern Skill Lab', url: absoluteUrl('/') }, { name: 'Skills', url: absoluteUrl('/skills') }, { name: skill.name, url: canonicalUrl }]),
  ] };
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: skill.slug === 'communication' ? 'Communication Skills at Work: Examples & Exercises' : `${skill.name}: Practical Skill Guide`,
        description: skill.shortDefinition,
        mainEntityOfPage: canonicalUrl,
        dateModified: currentBrief?.reviewedAt ?? skill.lastUpdated,
        author: { '@type': 'Organization', name: 'Modern Skill Lab' },
        publisher: { '@type': 'Organization', name: 'Modern Skill Lab' },
        about: skill.name,
      },
      breadcrumbList([
        { name: 'Modern Skill Lab', url: absoluteUrl('/') },
        { name: 'Skills', url: absoluteUrl('/skills') },
        { name: skill.name, url: canonicalUrl },
      ]),
    ],
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50/30 to-white py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <ContentViewTracker eventType="skill_view" itemType="skill" itemSlug={skill.slug} />
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <Breadcrumbs className="mb-8" items={[{ label: 'Home', href: '/' }, { label: 'Skills', href: '/skills' }, { label: formatCategoryName(skill.category), href: `/topics/${skill.category}` }, { label: skill.name }]} />
        <div className="mb-16"><div className="relative rounded-2xl border bg-gradient-to-r from-white via-blue-50/50 to-purple-50/50 p-8 shadow-sm">
          <div className="mb-6 flex flex-wrap items-center gap-3"><Link href={`/topics/${skill.category}`}><Badge variant="default" className={`${categoryColors.bg} ${categoryColors.text} px-3 py-1 font-medium`} size="lg">{formatCategoryName(skill.category)}</Badge></Link>{skill.featured && <Badge className="bg-gradient-to-r from-yellow-400 to-orange-400 font-medium text-white"><Sparkles className="mr-1 h-3 w-3" />Featured Skill</Badge>}<Badge variant="outline" className="flex items-center"><Award className="mr-1 h-3 w-3" />{skill.employerSignalValue}/10 Signal Value</Badge></div>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between"><div className="max-w-4xl"><h1 className="mb-4 text-5xl font-bold tracking-tight text-gray-900">{skill.name}</h1><p className="mb-2 text-xl leading-relaxed text-gray-700">{skill.shortDefinition}</p></div><div className="w-full max-w-sm rounded-2xl border bg-white/80 p-4 shadow-sm"><div className="mb-3"><h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Save this skill</h2><p className="mt-1 text-sm text-gray-600">Add this skill to your dashboard so you can revisit it, track it, and build your stack over time.</p></div><SaveSkillButton skillSlug={skill.slug} className="w-full justify-center" /></div></div>
          <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
            <div className="rounded-xl bg-white/60 p-4 text-center"><div className={`mb-2 inline-flex h-12 w-12 items-center justify-center rounded-lg ${difficultyColors.bg}`}><Clock className={`h-6 w-6 ${difficultyColors.text}`} /></div><div className="mb-1 text-sm font-medium text-gray-500">Difficulty</div><div className={`text-sm font-semibold ${difficultyColors.text}`}>{skill.difficulty || 'Intermediate'}</div></div>
            <div className="rounded-xl bg-white/60 p-4 text-center"><div className="mb-2 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100"><BarChart3 className="h-6 w-6 text-blue-600" /></div><div className="mb-1 text-sm font-medium text-gray-500">Development Time</div><div className="text-sm font-semibold text-blue-600">{skill.estimatedTimeToDevelop?.split('.')[0] || 'Varies'}</div></div>
            <div className="rounded-xl bg-white/60 p-4 text-center"><div className={`mb-2 inline-flex h-12 w-12 items-center justify-center rounded-lg ${riskColors.bg}`}><Shield className={`h-6 w-6 ${riskColors.text}`} /></div><div className="mb-1 text-sm font-medium text-gray-500">Automation Risk</div><div className={`text-sm font-semibold capitalize ${riskColors.text}`}>{skill.automationRisk}</div></div>
            <div className="rounded-xl bg-white/60 p-4 text-center"><div className="mb-2 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-green-100"><Briefcase className="h-6 w-6 text-green-600" /></div><div className="mb-1 text-sm font-medium text-gray-500">Career Impact</div><div className="text-sm font-semibold text-green-600">Career-connected</div></div>
          </div>
        </div></div>
      <div id="learning-page-content" className="mx-auto max-w-7xl px-6 lg:px-8">
        <ChineseEditionLink kind="skill" slug={skill.slug} />
        <Breadcrumbs
          className="mb-8"
          items={[
            { label: 'Home', href: '/' },
            { label: 'Skills', href: '/skills' },
            { label: formatCategoryName(skill.category), href: `/topics/${skill.category}` },
            { label: skill.name },
          ]}
        />

        <div className="mb-16">
          <div className="relative rounded-2xl border bg-gradient-to-r from-white via-blue-50/50 to-purple-50/50 p-8 shadow-sm">
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <Link href={`/topics/${skill.category}`}>
                <Badge
                  variant="default"
                  className={`${categoryColors.bg} ${categoryColors.text} px-3 py-1 font-medium`}
                  size="lg"
                >
                  {formatCategoryName(skill.category)}
                </Badge>
              </Link>

              {skill.featured && (
                <Badge className="bg-gradient-to-r from-yellow-400 to-orange-400 font-medium text-white">
                  <Sparkles className="mr-1 h-3 w-3" />
                  Featured Skill
                </Badge>
              )}

              <Badge variant="outline" className="flex items-center">
                <Award className="mr-1 h-3 w-3" />
                {skill.employerSignalValue}/10 Signal Value
              </Badge>
            </div>

            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-4xl">
                <h1 className="mb-4 text-5xl font-bold tracking-tight text-gray-900">{skill.name}</h1>
                <p className="mb-2 text-xl leading-relaxed text-gray-700"><GlossaryLinkedText text={skill.shortDefinition ?? ''} maxLinks={1} /></p>
                <ContextualLearningHelp context={[skill.name, skill.shortDefinition, ...skill.beginnerActions.slice(0, 2)].join(" | ").slice(0, 4500)} prompt={`Can you explain ${skill.name} with a practical example I could try today?`} />
                <EnglishGuideNotice />
                <div className="mt-5">
                  <ShareActions url={canonicalUrl} title={`${skill.name}: Practical Skill Guide | Modern Skill Lab`} />
                </div>
              </div>

              <div className="w-full max-w-sm rounded-2xl border bg-white/80 p-4 shadow-sm">
                <div className="mb-3">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                    <T text="Save this skill" />
                  </h2>
                  <p className="mt-1 text-sm text-gray-600">
                    Add this skill to your dashboard so you can revisit it, track it, and build your
                    stack over time.
                  </p>
                </div>

                <SaveSkillButton skillSlug={skill.slug} className="w-full justify-center" />
              </div>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
              <div className="rounded-xl bg-white/60 p-4 text-center">
                <div
                  className={`mb-2 inline-flex h-12 w-12 items-center justify-center rounded-lg ${difficultyColors.bg}`}
                >
                  <Clock className={`h-6 w-6 ${difficultyColors.text}`} />
                </div>
                <div className="mb-1 text-sm font-medium text-gray-500"><T text="Difficulty" /></div>
                <div className={`text-sm font-semibold ${difficultyColors.text}`}>
                  {skill.difficulty || 'Intermediate'}
                </div>
              </div>

              <div className="rounded-xl bg-white/60 p-4 text-center">
                <div className="mb-2 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100">
                  <BarChart3 className="h-6 w-6 text-blue-600" />
                </div>
                <div className="mb-1 text-sm font-medium text-gray-500"><T text="Development Time" /></div>
                <div className="text-sm font-semibold text-blue-600">
                  {skill.estimatedTimeToDevelop?.split('.')[0] || 'Varies'}
                </div>
              </div>

              <div className="rounded-xl bg-white/60 p-4 text-center">
                <div
                  className={`mb-2 inline-flex h-12 w-12 items-center justify-center rounded-lg ${riskColors.bg}`}
                >
                  <Shield className={`h-6 w-6 ${riskColors.text}`} />
                </div>
                <div className="mb-1 text-sm font-medium text-gray-500"><Link href="/glossary/automation-risk" title="Understand what automation risk measures" className="text-indigo-700 underline decoration-dotted underline-offset-4 hover:text-indigo-900"><T text="Automation Risk" /></Link></div>
                <div className={`text-sm font-semibold capitalize ${riskColors.text}`}>
                  {skill.automationRisk}
                </div>
              </div>

              <div className="rounded-xl bg-white/60 p-4 text-center">
                <div className="mb-2 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-green-100">
                  <Briefcase className="h-6 w-6 text-green-600" />
                </div>
                <div className="mb-1 text-sm font-medium text-gray-500"><T text="Career Impact" /></div>
                <div className="text-sm font-semibold text-green-600">Career-connected</div>
              </div>
            </div>
          </div>
        </div>

        <ContinueLearning source={`/skills/${skill.slug}`} destinations={[
          ...(course ? [{ href: `/skills/${skill.slug}/learn`, title: skill.name, action: 'Start practicing' }] : relatedPaths.slice(0, 1).map((path) => ({ href: `/paths/${path.id}`, title: path.name, action: 'Follow a learning path' }))),
          ...relatedSkills.slice(0, 1).map((next) => ({ href: `/skills/${next.slug}`, title: next.name, action: 'Explore a related skill' })),
          ...relatedCareers.slice(0, 1).map((career) => ({ href: `/careers/${career.slug}`, title: career.title, action: 'Explore a career' })),
          ...relatedPosts.slice(0, 1).map((post) => ({ href: `/blog/${post.slug}`, title: post.title, action: 'Read a related article' })),
          { href: '/skills', title: 'Skill library', action: 'Browse skills' },
        ]} />

        <SkillCommunityPulse slug={skill.slug} />

        {skill.slug === 'communication' && <CommunicationFieldGuide />}

        <LearningActionPath title={`Practice ${skill.name}`} description="A practical starting route drawn from this skill guide. Explore the detailed learning sections below for more context." steps={skill.beginnerActions ?? []} outcome={skill.signalsOfMastery?.[0]} />
        <LearningPageNavigator containerId="learning-page-content" />
        {textbookChapter && <TextbookChapter chapter={textbookChapter} slug={skill.slug} />}
        <KnowledgeHighlights kind="skill" slug={skill.slug} name={skill.name} insights={[{ id: "value", title: "Why it matters", text: skill.whyItMatters || skill.shortDefinition }, { id: "application", title: "Put it into practice", text: skill.beginnerActions[0] || skill.howToPractice }, { id: "mastery", title: "What progress looks like", text: skill.signalsOfMastery?.[0] || skill.howToMeasureProgress }].filter((item) => typeof item.text === "string" && item.text.trim().length > 0)} />

        <RelatedGlossaryTerms text={[
          skill.shortDefinition,
          skill.whyItMatters,
          skill.fullDefinition,
          skill.aiEraRelevance,
          skill.whereItShowsUp,
          skill.careerApplications,
          skill.howToPractice,
          skill.howEmployersEvaluate,
          skill.developmentMethods,
          skill.evidenceSummary,
        ].filter(Boolean).join(' ')} maxTerms={4} />
        <ManagedAdSlot placement="skill-inline" />
        {currentBrief && <CurrentSkillBrief skillName={skill.name} brief={currentBrief} />}
        {knowledgeCheck && <KnowledgeCheckCard check={knowledgeCheck} className="mb-12" />}
        {interactivePractice && <InteractivePracticeCard practice={interactivePractice} className="mb-12" />}
        {course && <section className="mb-12 overflow-hidden rounded-3xl border border-violet-200 bg-gradient-to-r from-slate-950 via-blue-950 to-violet-950 p-7 text-white shadow-lg sm:p-9"><div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between"><div className="max-w-3xl"><div className="mb-3 inline-flex items-center rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-blue-200"><GraduationCap className="mr-2 h-4 w-4" />New · Interactive Skill Sprint</div><h2 className="text-3xl font-bold tracking-tight">Practice {skill.name}, don’t just read about it.</h2><p className="mt-3 leading-7 text-blue-100">{course.description} Complete {course.lessons.length} practice rounds in about {course.estimatedMinutes} minutes.</p></div><Link href={`/skills/${skill.slug}/learn`} className="flex-none"><Button size="lg" className="w-full bg-white text-slate-950 hover:bg-blue-50 lg:w-auto">Start the free sprint <ArrowRight className="ml-2 h-4 w-4" /></Button></Link></div></section>}
        <SkillMission skillSlug={skill.slug} skillName={skill.name} missions={missions} nextSkill={nextConnection} />
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-3"><div className="space-y-8 lg:col-span-2">
          {isSkillFieldEditoriallyUseful(skill, 'whyItMatters') && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><Target className="mr-2 h-6 w-6 text-blue-600" />Why This Skill Matters</h2><div className="prose max-w-none"><p className="text-gray-700">{skill.whyItMatters}</p></div></section>}
          {isSkillFieldEditoriallyUseful(skill, 'fullDefinition') && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><BookOpen className="mr-2 h-6 w-6 text-blue-600" />Comprehensive Definition</h2><div className="prose max-w-none"><p className="text-gray-700">{skill.fullDefinition}</p></div></section>}
          {isSkillFieldEditoriallyUseful(skill, 'modernRelevance') && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><TrendingUp className="mr-2 h-6 w-6 text-blue-600" />Modern Relevance</h2><div className="prose max-w-none"><p className="text-gray-700">{skill.modernRelevance}</p></div></section>}
          {(isSkillFieldEditoriallyUseful(skill, 'aiEraRelevance') || isSkillFieldEditoriallyUseful(skill, 'humanAdvantage')) && <section><h2 className="mb-4 text-2xl font-bold text-gray-900">AI Era Context</h2><div className="prose max-w-none">{isSkillFieldEditoriallyUseful(skill, 'aiEraRelevance') && <p className="text-gray-700">{skill.aiEraRelevance}</p>}{isSkillFieldEditoriallyUseful(skill, 'humanAdvantage') && <div className="mt-4 rounded-lg bg-blue-50 p-4"><h4 className="mb-2 font-semibold text-blue-900">Human Advantage</h4><p className="text-sm text-blue-800">{skill.humanAdvantage}</p></div>}</div></section>}
          <section><h2 className="mb-6 flex items-center text-2xl font-bold text-gray-900"><CheckCircle2 className="mr-2 h-6 w-6 text-blue-600" />Development Path</h2><div className="space-y-6">{[['Beginner Level', skill.beginnerActions, 'green'], ['Intermediate Level', skill.intermediateActions, 'yellow'], ['Advanced Level', skill.advancedActions, 'red']].map(([label, actions, tone]) => <div key={label as string}><h3 className={`mb-3 text-lg font-semibold text-${tone}-700`}>{label as string}</h3><ul className="space-y-2">{(actions as string[]).map((action, index) => <li key={index} className="flex items-start"><CheckCircle2 className={`mr-2 mt-0.5 h-4 w-4 flex-shrink-0 text-${tone}-600`} /><span className="text-gray-700">{action}</span></li>)}</ul></div>)}</div></section>
          <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><AlertTriangle className="mr-2 h-6 w-6 text-yellow-600" />Common Mistakes to Avoid</h2><ul className="space-y-2">{skill.commonMistakes.map((mistake, index) => <li key={index} className="flex items-start"><AlertTriangle className="mr-2 mt-0.5 h-4 w-4 flex-shrink-0 text-yellow-600" /><span className="text-gray-700">{mistake}</span></li>)}</ul></section>
          {skill.whereItShowsUp && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><MapPin className="mr-2 h-6 w-6 text-blue-600" />Where This Skill Shows Up at Work</h2><div className="prose max-w-none"><p className="text-gray-700">{skill.whereItShowsUp}</p></div></section>}
          {skill.careerApplications && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><Briefcase className="mr-2 h-6 w-6 text-blue-600" />Career Applications</h2><div className="prose max-w-none"><p className="text-gray-700">{skill.careerApplications}</p></div></section>}
          {skill.skillInAction && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><Activity className="mr-2 h-6 w-6 text-blue-600" />What Strong Execution Looks Like</h2><div className="prose max-w-none"><p className="text-gray-700">{skill.skillInAction}</p></div></section>}
          {skill.realWorldScenarios && skill.realWorldScenarios.length > 0 && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><Globe className="mr-2 h-6 w-6 text-blue-600" />Real-World Applications</h2><div className="grid grid-cols-1 gap-4 md:grid-cols-2">{skill.realWorldScenarios.map((scenario, index) => <div key={index} className="rounded-lg bg-blue-50 p-4"><div className="flex items-start"><Play className="mr-3 mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600" /><p className="text-sm text-blue-900">{scenario}</p></div></div>)}</div></section>}
          {skill.industryVariations && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><Building2 className="mr-2 h-6 w-6 text-blue-600" />Industry Variations</h2><div className="prose max-w-none"><p className="text-gray-700">{skill.industryVariations}</p></div></section>}
          {skill.coreSubskills && skill.coreSubskills.length > 0 && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><Layers className="mr-2 h-6 w-6 text-blue-600" />Core Subskills</h2><div className="grid grid-cols-1 gap-3 md:grid-cols-2">{skill.coreSubskills.map((subskill, index) => <div key={index} className="flex items-center rounded-lg bg-gray-50 p-3"><Zap className="mr-2 h-4 w-4 flex-shrink-0 text-gray-600" /><span className="text-gray-700">{subskill}</span></div>)}</div></section>}
          {skill.howEmployersEvaluate && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><Search className="mr-2 h-6 w-6 text-blue-600" />How Employers Evaluate This Skill</h2><div className="prose max-w-none"><p className="text-gray-700">{skill.howEmployersEvaluate}</p></div></section>}
          {skill.signalsOfMastery && skill.signalsOfMastery.length > 0 && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><Eye className="mr-2 h-6 w-6 text-blue-600" />Signals of Mastery</h2><ul className="space-y-2">{skill.signalsOfMastery.map((signal, index) => <li key={index} className="flex items-start"><Award className="mr-2 mt-0.5 h-4 w-4 flex-shrink-0 text-green-600" /><span className="text-gray-700">{signal}</span></li>)}</ul></section>}
          {skill.developmentMethods && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><GraduationCap className="mr-2 h-6 w-6 text-blue-600" />Specific Development Methods</h2><div className="prose max-w-none"><p className="text-gray-700">{skill.developmentMethods}</p></div></section>}
          {skill.practiceOpportunities && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><Target className="mr-2 h-6 w-6 text-blue-600" />Practice Opportunities</h2><div className="prose max-w-none"><p className="text-gray-700">{skill.practiceOpportunities}</p></div></section>}
          {skill.careerImpact && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><TrendingUp className="mr-2 h-6 w-6 text-blue-600" />Career Impact</h2><div className="prose max-w-none"><p className="text-gray-700">{skill.careerImpact}</p></div></section>}
          {skill.evidenceSummary && <section><h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900"><FileText className="mr-2 h-6 w-6 text-blue-600" />Evidence & Research</h2><div className="rounded-lg bg-gray-50 p-6"><p className="mb-4 text-gray-700">{skill.evidenceSummary}</p>{skill.scholarlyNotes && skill.scholarlyNotes.length > 0 && <div><h4 className="mb-2 font-semibold text-gray-900">Research Notes:</h4><ul className="space-y-1 text-sm text-gray-600">{skill.scholarlyNotes.map((note, index) => <li key={index}>• {note}</li>)}</ul></div>}</div></section>}
        </div><div className="space-y-6">
          {(skill.transferabilityLevel || skill.demandLevel || skill.futureProofScore || skill.leadershipRelevance) && <Card><CardHeader><CardTitle className="flex items-center"><Gauge className="mr-2 h-5 w-5" />Skill Metrics</CardTitle></CardHeader><CardContent className="space-y-4">{skill.transferabilityLevel && <div className="flex justify-between items-center"><span className="text-sm font-medium text-gray-600">Transferability</span><Badge variant="outline">{skill.transferabilityLevel}</Badge></div>}{skill.demandLevel && <div className="flex justify-between items-center"><span className="text-sm font-medium text-gray-600">Market Demand</span><Badge variant="outline">{skill.demandLevel}</Badge></div>}{skill.futureProofScore && <div className="flex justify-between items-center"><span className="text-sm font-medium text-gray-600">Future-Proof Score</span><span className="text-sm font-bold text-blue-600">{skill.futureProofScore}/10</span></div>}{skill.leadershipRelevance && <div className="flex justify-between items-center"><span className="text-sm font-medium text-gray-600">Leadership Relevance</span><span className="text-sm font-bold text-purple-600">{skill.leadershipRelevance}/10</span></div>}</CardContent></Card>}
          <Card className="border-blue-200 bg-blue-50"><CardHeader><CardTitle className="text-blue-900">Save to Your Dashboard</CardTitle></CardHeader><CardContent className="space-y-3"><p className="text-sm text-blue-800">Keep track of important skills and build a personalized learning stack.</p><SaveSkillButton skillSlug={skill.slug} className="w-full justify-center" /></CardContent></Card>
          <Card><CardHeader><CardTitle className="flex items-center"><Briefcase className="mr-2 h-5 w-5" />Professional Contexts</CardTitle></CardHeader><CardContent><ul className="space-y-2">{skill.professionalContexts.map((context, index) => <li key={index} className="text-sm text-gray-600">• {context}</li>)}</ul></CardContent></Card>
          <Card><CardHeader><CardTitle className="flex items-center"><Users className="mr-2 h-5 w-5" />Related Careers</CardTitle></CardHeader><CardContent><div className="space-y-2">{relatedCareers.slice(0, 5).map((career) => <Link key={career.id} href={`/careers/${career.slug}`} className="block text-sm text-blue-600 hover:text-blue-800">{career.title}</Link>)}</div></CardContent></Card>
          <Card><CardHeader><CardTitle>Tools & Platforms</CardTitle></CardHeader><CardContent><div className="flex flex-wrap gap-2">{skill.tools.map((tool, index) => <Badge key={index} variant="outline" size="sm">{tool}</Badge>)}</div></CardContent></Card>
          {skill.skillStacksWell && skill.skillStacksWell.length > 0 && <Card><CardHeader><CardTitle className="flex items-center"><Link2 className="mr-2 h-5 w-5" />Skills That Stack Well</CardTitle></CardHeader><CardContent><div className="flex flex-wrap gap-2">{stackedSkills.length > 0 ? stackedSkills.map((stackedSkill) => <Link key={stackedSkill.slug} href={`/skills/${stackedSkill.slug}`}><Badge variant="outline" className="bg-blue-50 text-blue-700 transition hover:bg-blue-100">{stackedSkill.name}</Badge></Link>) : skill.skillStacksWell.map((skillName, index) => <Badge key={index} variant="outline" className="bg-blue-50 text-blue-700">{skillName}</Badge>)}</div></CardContent></Card>}
          <Card><CardHeader><CardTitle>Connected Skills</CardTitle></CardHeader><CardContent><div className="space-y-3">{relatedSkills.map((relatedSkill) => <Link key={relatedSkill.id} href={`/skills/${relatedSkill.slug}`} className="group block rounded-xl border border-slate-200 p-3 transition hover:border-blue-300 hover:bg-blue-50"><span className="block text-sm font-bold text-blue-700 group-hover:text-blue-950">{relatedSkill.name}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{getSkillConnectionReason(skill, relatedSkill)}</span></Link>)}</div></CardContent></Card>
          {relatedPaths.length > 0 && <Card><CardHeader><CardTitle className="flex items-center"><Route className="mr-2 h-5 w-5" />Learning Paths</CardTitle></CardHeader><CardContent className="space-y-3">{relatedPaths.map((path) => <Link key={path.id} href={`/paths/${path.id}`} className="block rounded-xl border border-slate-200 p-3 transition hover:border-blue-300 hover:bg-blue-50"><span className="block text-sm font-semibold text-slate-900">{path.name}</span><span className="mt-1 block text-xs text-slate-500">Structured sequence · {path.estimatedTime}</span></Link>)}</CardContent></Card>}
          {relatedPosts.length > 0 && <Card><CardHeader><CardTitle className="flex items-center"><Newspaper className="mr-2 h-5 w-5" />Related Articles</CardTitle></CardHeader><CardContent className="space-y-3">{relatedPosts.map((post) => <Link key={post.slug} href={`/blog/${post.slug}`} className="block group"><span className="block text-sm font-semibold text-blue-700 group-hover:text-blue-900">{post.title}</span><span className="mt-1 block text-xs text-slate-500">{post.readTime} min read</span></Link>)}</CardContent></Card>}
          {relatedIndustries.length > 0 && <Card><CardHeader><CardTitle className="flex items-center"><Building2 className="mr-2 h-5 w-5" />Used Across Industries</CardTitle></CardHeader><CardContent className="flex flex-wrap gap-2">{relatedIndustries.map((industry) => <Link key={industry.slug} href={`/industries/${industry.slug}`}><Badge variant="outline" className="transition hover:bg-slate-100">{industry.name}</Badge></Link>)}</CardContent></Card>}
          {skill.learningResources && skill.learningResources.length > 0 && <Card><CardHeader><CardTitle className="flex items-center"><BookOpen className="mr-2 h-5 w-5" />Learning Resources</CardTitle></CardHeader><CardContent><ul className="space-y-2">{skill.learningResources.map((resource, index) => <li key={index} className="flex items-start text-sm text-gray-700"><GraduationCap className="mr-2 mt-0.5 h-3 w-3 flex-shrink-0 text-gray-500" />{resource}</li>)}</ul></CardContent></Card>}
          {(isSkillFieldEditoriallyUseful(skill, 'howToPractice') || isSkillFieldEditoriallyUseful(skill, 'howToMeasureProgress')) && <Card className="border-blue-200 bg-blue-50"><CardHeader><CardTitle className="text-blue-900">Start Developing</CardTitle></CardHeader><CardContent className="space-y-3">{isSkillFieldEditoriallyUseful(skill, 'howToPractice') && <div className="text-sm text-blue-800"><strong>How to Practice:</strong><p className="mt-1">{skill.howToPractice}</p></div>}{isSkillFieldEditoriallyUseful(skill, 'howToMeasureProgress') && <div className="text-sm text-blue-800"><strong>Measure Progress:</strong><p className="mt-1">{skill.howToMeasureProgress}</p></div>}</CardContent></Card>}
        </div></div>

        {course && (
          <section className="mb-12 overflow-hidden rounded-3xl border border-violet-200 bg-gradient-to-r from-slate-950 via-blue-950 to-violet-950 p-7 text-white shadow-lg sm:p-9">
            <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-3xl">
                <div className="mb-3 inline-flex items-center rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-blue-200">
                  <GraduationCap className="mr-2 h-4 w-4" />
                  New · Interactive Skill Sprint
                </div>
                <h2 className="text-3xl font-bold tracking-tight">Practice {skill.name}, don’t just read about it.</h2>
                <p className="mt-3 leading-7 text-blue-100">
                  {course.description} Complete {course.lessons.length} practice rounds in about {course.estimatedMinutes} minutes.
                </p>
              </div>
              <Link href={`/skills/${skill.slug}/learn`} className="flex-none">
                <Button size="lg" className="w-full bg-white text-slate-950 hover:bg-blue-50 lg:w-auto">
                  Start the free sprint <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </section>
        )}

        <SkillMission
          skillSlug={skill.slug}
          skillName={skill.name}
          missions={missions}
          nextSkill={nextConnection}
        />

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2 [&>section]:rounded-2xl [&>section]:border [&>section]:border-slate-200 [&>section]:bg-white [&>section]:p-6 [&>section]:shadow-sm sm:[&>section]:p-8 [&>section_p]:max-w-prose [&>section_p]:leading-8 [&>section_p]:text-slate-700 [&>section_h2]:tracking-tight">
            {isSkillFieldEditoriallyUseful(skill, 'whyItMatters') && <section>
              <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                <Target className="mr-2 h-6 w-6 text-blue-600" />
                <T text="Why This Skill Matters" />
              </h2>
              <div className="prose max-w-none">
                <p className="text-gray-700"><GlossaryLinkedText text={skill.whyItMatters ?? ''} maxLinks={1} /></p>
              </div>
            </section>}

            {isSkillFieldEditoriallyUseful(skill, 'fullDefinition') && <section>
              <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                <BookOpen className="mr-2 h-6 w-6 text-blue-600" />
                <T text="Comprehensive Definition" />
              </h2>
              <div className="prose max-w-none">
                <p className="text-gray-700"><GlossaryLinkedText text={skill.fullDefinition ?? ''} maxLinks={1} /></p>
              </div>
            </section>}

            {isSkillFieldEditoriallyUseful(skill, 'modernRelevance') && <section>
              <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                <TrendingUp className="mr-2 h-6 w-6 text-blue-600" />
                <T text="Modern Relevance" />
              </h2>
              <div className="prose max-w-none">
                <p className="text-gray-700">{skill.modernRelevance}</p>
              </div>
            </section>}

            {(isSkillFieldEditoriallyUseful(skill, 'aiEraRelevance') || isSkillFieldEditoriallyUseful(skill, 'humanAdvantage')) && <section>
              <h2 className="mb-4 text-2xl font-bold text-gray-900"><T text="AI Era Context" /></h2>
              <div className="prose max-w-none">
                {isSkillFieldEditoriallyUseful(skill, 'aiEraRelevance') && <p className="text-gray-700"><GlossaryLinkedText text={skill.aiEraRelevance ?? ''} maxLinks={1} /></p>}
                {isSkillFieldEditoriallyUseful(skill, 'humanAdvantage') && <div className="mt-4 rounded-lg bg-blue-50 p-4">
                  <h4 className="mb-2 font-semibold text-blue-900">Human Advantage</h4>
                  <p className="text-sm text-blue-800">{skill.humanAdvantage}</p>
                </div>}
              </div>
            </section>}

            <section>
              <h2 className="mb-6 flex items-center text-2xl font-bold text-gray-900">
                <CheckCircle2 className="mr-2 h-6 w-6 text-blue-600" />
                <T text="Development Path" />
              </h2>

              <div className="space-y-6">
                <div>
                  <h3 className="mb-3 text-lg font-semibold text-green-700">Beginner Level</h3>
                  <ul className="space-y-2">
                    {skill.beginnerActions.map((action, index) => (
                      <li key={index} className="flex items-start">
                        <CheckCircle2 className="mr-2 mt-0.5 h-4 w-4 flex-shrink-0 text-green-600" />
                        <span className="text-gray-700">{action}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="mb-3 text-lg font-semibold text-yellow-700">Intermediate Level</h3>
                  <ul className="space-y-2">
                    {skill.intermediateActions.map((action, index) => (
                      <li key={index} className="flex items-start">
                        <CheckCircle2 className="mr-2 mt-0.5 h-4 w-4 flex-shrink-0 text-yellow-600" />
                        <span className="text-gray-700">{action}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="mb-3 text-lg font-semibold text-red-700">Advanced Level</h3>
                  <ul className="space-y-2">
                    {skill.advancedActions.map((action, index) => (
                      <li key={index} className="flex items-start">
                        <CheckCircle2 className="mr-2 mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" />
                        <span className="text-gray-700">{action}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section>
              <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                <AlertTriangle className="mr-2 h-6 w-6 text-yellow-600" />
                <T text="Common Mistakes to Avoid" />
              </h2>
              <ul className="space-y-2">
                {skill.commonMistakes.map((mistake, index) => (
                  <li key={index} className="flex items-start">
                    <AlertTriangle className="mr-2 mt-0.5 h-4 w-4 flex-shrink-0 text-yellow-600" />
                    <span className="text-gray-700">{mistake}</span>
                  </li>
                ))}
              </ul>
            </section>

            {skill.whereItShowsUp && (
              <section>
                <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                  <MapPin className="mr-2 h-6 w-6 text-blue-600" />
                  <T text="Where This Skill Shows Up at Work" />
                </h2>
                <div className="prose max-w-none">
                  <p className="text-gray-700"><GlossaryLinkedText text={skill.whereItShowsUp ?? ''} maxLinks={1} /></p>
                </div>
              </section>
            )}

            {skill.careerApplications && (
              <section>
                <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                  <Briefcase className="mr-2 h-6 w-6 text-blue-600" />
                  <T text="Career Applications" />
                </h2>
                <div className="prose max-w-none">
                  <p className="text-gray-700">{skill.careerApplications}</p>
                </div>
              </section>
            )}

            {skill.skillInAction && (
              <section>
                <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                  <Activity className="mr-2 h-6 w-6 text-blue-600" />
                  <T text="What Strong Execution Looks Like" />
                </h2>
                <div className="prose max-w-none">
                  <p className="text-gray-700">{skill.skillInAction}</p>
                </div>
              </section>
            )}

            {skill.realWorldScenarios && skill.realWorldScenarios.length > 0 && (
              <section>
                <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                  <Globe className="mr-2 h-6 w-6 text-blue-600" />
                  <T text="Real-World Applications" />
                </h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {skill.realWorldScenarios.map((scenario, index) => (
                    <div key={index} className="rounded-lg bg-blue-50 p-4">
                      <div className="flex items-start">
                        <Play className="mr-3 mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600" />
                        <p className="text-sm text-blue-900">{scenario}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {skill.industryVariations && (
              <section>
                <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                  <Building2 className="mr-2 h-6 w-6 text-blue-600" />
                  Industry Variations
                </h2>
                <div className="prose max-w-none">
                  <p className="text-gray-700">{skill.industryVariations}</p>
                </div>
              </section>
            )}

            {skill.coreSubskills && skill.coreSubskills.length > 0 && (
              <section>
                <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                  <Layers className="mr-2 h-6 w-6 text-blue-600" />
                  Core Subskills
                </h2>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {skill.coreSubskills.map((subskill, index) => (
                    <div key={index} className="flex items-center rounded-lg bg-gray-50 p-3">
                      <Zap className="mr-2 h-4 w-4 flex-shrink-0 text-gray-600" />
                      <span className="text-gray-700">{subskill}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {skill.howEmployersEvaluate && (
              <section>
                <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                  <Search className="mr-2 h-6 w-6 text-blue-600" />
                  How Employers Evaluate This Skill
                </h2>
                <div className="prose max-w-none">
                  <p className="text-gray-700"><GlossaryLinkedText text={skill.howEmployersEvaluate ?? ''} maxLinks={1} /></p>
                </div>
              </section>
            )}

            {skill.signalsOfMastery && skill.signalsOfMastery.length > 0 && (
              <section>
                <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                  <Eye className="mr-2 h-6 w-6 text-blue-600" />
                  Signals of Mastery
                </h2>
                <ul className="space-y-2">
                  {skill.signalsOfMastery.map((signal, index) => (
                    <li key={index} className="flex items-start">
                      <Award className="mr-2 mt-0.5 h-4 w-4 flex-shrink-0 text-green-600" />
                      <span className="text-gray-700">{signal}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {skill.developmentMethods && (
              <section>
                <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                  <GraduationCap className="mr-2 h-6 w-6 text-blue-600" />
                  Specific Development Methods
                </h2>
                <div className="prose max-w-none">
                  <p className="text-gray-700">{skill.developmentMethods}</p>
                </div>
              </section>
            )}

            {skill.practiceOpportunities && (
              <section>
                <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                  <Target className="mr-2 h-6 w-6 text-blue-600" />
                  Practice Opportunities
                </h2>
                <div className="prose max-w-none">
                  <p className="text-gray-700">{skill.practiceOpportunities}</p>
                </div>
              </section>
            )}

            {skill.careerImpact && (
              <section>
                <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                  <TrendingUp className="mr-2 h-6 w-6 text-blue-600" />
                  <T text="Career Impact" />
                </h2>
                <div className="prose max-w-none">
                  <p className="text-gray-700">{skill.careerImpact}</p>
                </div>
              </section>
            )}

            {skill.evidenceSummary && (
              <section>
                <h2 className="mb-4 flex items-center text-2xl font-bold text-gray-900">
                  <FileText className="mr-2 h-6 w-6 text-blue-600" />
                  Evidence & Research
                </h2>
                <div className="rounded-lg bg-gray-50 p-6">
                  <p className="mb-4 text-gray-700">{skill.evidenceSummary}</p>
                  {skill.scholarlyNotes && skill.scholarlyNotes.length > 0 && (
                    <div>
                      <h4 className="mb-2 font-semibold text-gray-900">Research Notes:</h4>
                      <ul className="space-y-1 text-sm text-gray-600">
                        {skill.scholarlyNotes.map((note, index) => (
                          <li key={index}>• {note}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>

          <div className="space-y-6">
            {(skill.transferabilityLevel ||
              skill.demandLevel ||
              skill.futureProofScore ||
              skill.leadershipRelevance) && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Gauge className="mr-2 h-5 w-5" />
                    Skill Metrics
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {skill.transferabilityLevel && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-600">Transferability</span>
                      <Badge
                        variant="outline"
                        className={
                          skill.transferabilityLevel === 'high'
                            ? 'bg-green-50 text-green-700'
                            : skill.transferabilityLevel === 'medium'
                              ? 'bg-yellow-50 text-yellow-700'
                              : 'bg-red-50 text-red-700'
                        }
                      >
                        {skill.transferabilityLevel.charAt(0).toUpperCase() +
                          skill.transferabilityLevel.slice(1)}
                      </Badge>
                    </div>
                  )}

                  {skill.demandLevel && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-600">Market Demand</span>
                      <Badge
                        variant="outline"
                        className={
                          skill.demandLevel === 'very-high'
                            ? 'bg-green-50 text-green-700'
                            : skill.demandLevel === 'high'
                              ? 'bg-green-50 text-green-700'
                              : skill.demandLevel === 'moderate'
                                ? 'bg-yellow-50 text-yellow-700'
                                : 'bg-red-50 text-red-700'
                        }
                      >
                        {skill.demandLevel === 'very-high'
                          ? 'Very High'
                          : skill.demandLevel.charAt(0).toUpperCase() + skill.demandLevel.slice(1)}
                      </Badge>
                    </div>
                  )}

                  {skill.futureProofScore && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-600">Future-Proof Score</span>
                      <span className="text-sm font-bold text-blue-600">{skill.futureProofScore}/10</span>
                    </div>
                  )}

                  {skill.leadershipRelevance && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-600">Leadership Relevance</span>
                      <span className="text-sm font-bold text-purple-600">
                        {skill.leadershipRelevance}/10
                      </span>
                    </div>
                  )}

                  {skill.creativeVsAnalytical && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-600">Type</span>
                      <Badge variant="outline">
                        {skill.creativeVsAnalytical === 'creative'
                          ? '🎨 Creative'
                          : skill.creativeVsAnalytical === 'analytical'
                            ? '📊 Analytical'
                            : '🔄 Hybrid'}
                      </Badge>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <Card className="border-blue-200 bg-blue-50">
              <CardHeader>
                <CardTitle className="text-blue-900">Save to Your Dashboard</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-blue-800">
                  Keep track of important skills and build a personalized learning stack.
                </p>
                <SaveSkillButton skillSlug={skill.slug} className="w-full justify-center" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Briefcase className="mr-2 h-5 w-5" />
                  Professional Contexts
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {skill.professionalContexts.map((context, index) => (
                    <li key={index} className="text-sm text-gray-600">
                      • {context}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="mr-2 h-5 w-5" />
                  Related Careers
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {relatedCareers.slice(0, 5).map((career) => (
                    <Link
                      key={career.id}
                      href={`/careers/${career.slug}`}
                      className="block text-sm text-blue-600 hover:text-blue-800"
                    >
                      {career.title}
                    </Link>
                  ))}
                  {relatedCareers.length > 5 && (
                    <Link href="/careers" className="text-sm text-gray-500 hover:text-gray-700">
                      View all careers →
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tools & Platforms</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {skill.tools.map((tool, index) => (
                    <Badge key={index} variant="outline" size="sm">
                      {tool}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {skill.skillStacksWell && skill.skillStacksWell.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Link2 className="mr-2 h-5 w-5" />
                    Skills That Stack Well
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {stackedSkills.length > 0
                      ? stackedSkills.map((stackedSkill) => (
                          <Link key={stackedSkill.slug} href={`/skills/${stackedSkill.slug}`}>
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 transition hover:bg-blue-100">
                              {stackedSkill.name}
                            </Badge>
                          </Link>
                        ))
                      : skill.skillStacksWell.map((skillName, index) => (
                          <Badge key={index} variant="outline" className="bg-blue-50 text-blue-700">
                            {skillName}
                          </Badge>
                        ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Connected Skills</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {relatedSkills.map((relatedSkill) => (
                    <Link
                      key={relatedSkill.id}
                      href={`/skills/${relatedSkill.slug}`}
                      className="group block rounded-xl border border-slate-200 p-3 transition hover:border-blue-300 hover:bg-blue-50"
                    >
                      <span className="block text-sm font-bold text-blue-700 group-hover:text-blue-950">
                        {relatedSkill.name}
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-slate-500">
                        {getSkillConnectionReason(skill, relatedSkill)}
                      </span>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>

            {relatedPaths.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Route className="mr-2 h-5 w-5" />
                    Learning Paths
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {relatedPaths.map((path) => (
                    <Link
                      key={path.id}
                      href={`/paths/${path.id}`}
                      className="block rounded-xl border border-slate-200 p-3 transition hover:border-blue-300 hover:bg-blue-50"
                    >
                      <span className="block text-sm font-semibold text-slate-900">{path.name}</span>
                      <span className="mt-1 block text-xs text-slate-500">Structured sequence · {path.estimatedTime}</span>
                    </Link>
                  ))}
                </CardContent>
              </Card>
            )}

            {relatedPosts.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Newspaper className="mr-2 h-5 w-5" />
                    Related Articles
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {relatedPosts.map((post) => (
                    <Link key={post.slug} href={`/blog/${post.slug}`} className="block group">
                      <span className="block text-sm font-semibold text-blue-700 group-hover:text-blue-900">{post.title}</span>
                      <span className="mt-1 block text-xs text-slate-500">{post.readTime} min read</span>
                    </Link>
                  ))}
                </CardContent>
              </Card>
            )}

            {relatedIndustries.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Building2 className="mr-2 h-5 w-5" />
                    Used Across Industries
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {relatedIndustries.map((industry) => (
                    <Link key={industry.slug} href={`/industries/${industry.slug}`}>
                      <Badge variant="outline" className="transition hover:bg-slate-100">{industry.name}</Badge>
                    </Link>
                  ))}
                </CardContent>
              </Card>
            )}

            {skill.learningResources && skill.learningResources.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <BookOpen className="mr-2 h-5 w-5" />
                    Learning Resources
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {skill.learningResources.map((resource, index) => (
                      <li key={index} className="flex items-start text-sm text-gray-700">
                        <GraduationCap className="mr-2 mt-0.5 h-3 w-3 flex-shrink-0 text-gray-500" />
                        {resource}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {(isSkillFieldEditoriallyUseful(skill, 'howToPractice') || isSkillFieldEditoriallyUseful(skill, 'howToMeasureProgress')) && <Card className="border-blue-200 bg-blue-50">
              <CardHeader>
                <CardTitle className="text-blue-900">Start Developing</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {isSkillFieldEditoriallyUseful(skill, 'howToPractice') && <div className="text-sm text-blue-800">
                  <strong>How to Practice:</strong>
                  <p className="mt-1"><GlossaryLinkedText text={skill.howToPractice ?? ''} maxLinks={1} /></p>
                </div>}
                {isSkillFieldEditoriallyUseful(skill, 'howToMeasureProgress') && <div className="text-sm text-blue-800">
                  <strong>Measure Progress:</strong>
                  <p className="mt-1">{skill.howToMeasureProgress}</p>
                </div>}
              </CardContent>
            </Card>}
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-6 lg:px-8"><NextStepPrompt context="skill" /></div>
    </div>
  );
}

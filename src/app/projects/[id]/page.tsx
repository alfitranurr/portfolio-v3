import Link from 'next/link'
import { notFound } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import { ArrowLeft, ExternalLink, Calendar, Sparkles, Presentation, Maximize2 } from 'lucide-react'
import { Github, PythonIcon } from '@/components/icons'
import { getProjectById, getProjects, getProjectSummaries } from '@/lib/data-service'
import { FeaturedProjectCard } from '@/components/featured-project-card'
import { BlurImage } from '@/components/ui/blur-image'
import { IMAGE_SIZES } from '@/lib/image-variants'
import { getSubCategoryColor, cn } from '@/lib/utils'

export const revalidate = 3600

/**
 * Sanitize embed_code to only allow safe iframe embeds (Tableau, YouTube, Plotly, etc.)
 * Strips <script>, <img onerror>, event handlers, and other XSS vectors.
 * Only allows iframes from trusted domains.
 */
const ALLOWED_IFRAME_DOMAINS = [
  'tableau.com',
  'public.tableau.com',
  'www.youtube.com',
  'www.youtube-nocookie.com',
  'chart-studio.plotly.com',
  'plotly.com',
  'embeddable.surveyjs.org',
]

function isAllowedIframeSrc(src: string): boolean {
  try {
    const url = new URL(src)
    return ALLOWED_IFRAME_DOMAINS.some(domain => url.hostname === domain || url.hostname.endsWith('.' + domain))
  } catch {
    return false
  }
}

function sanitizeEmbedCode(html: string): string {
  // Allow only <iframe> tags with safe attributes; strip everything else
  const iframeMatch = html.match(/<iframe\b[^>]*>[\s\S]*?<\/iframe>|<iframe\b[^>]*\/?>/gi)
  if (!iframeMatch) return ''
  return iframeMatch
    .map((iframe) => {
      // Remove event handler attributes (onerror, onload, onclick, etc.)
      let cleaned = iframe.replace(/\s+on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      // Remove javascript: URLs
      cleaned = cleaned.replace(/(src|href)\s*=\s*["']javascript:[^"']*["']/gi, '$1=""')
      // Validate iframe src against allowlist
      const srcMatch = cleaned.match(/src\s*=\s*["']([^"']*)["']/i)
      if (srcMatch && srcMatch[1] && !isAllowedIframeSrc(srcMatch[1])) {
        return '' // Block iframe with untrusted src
      }
      // Ensure sandbox attribute for defense-in-depth
      if (!/sandbox\s*=/i.test(cleaned)) {
        cleaned = cleaned.replace(/<iframe\b/i, '<iframe sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"')
      }
      return cleaned
    })
    .filter(Boolean)
    .join('\n')
}

export async function generateStaticParams() {
  const projects = await getProjects()
  return projects.map((project) => ({
    id: project.id,
  }))
}

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params
  const project = await getProjectById(id)
  if (!project) return { title: 'Project Not Found' }
  return {
    title: project.title,
    description: project.description,
  }
}

const cleanProps = (props: Record<string, unknown>) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { node, ...rest } = props
  return rest
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { id } = await params
  const [project, allProjects] = await Promise.all([getProjectById(id), getProjectSummaries()])

  if (!project) {
    notFound()
  }

  // Project lain: kategori yang sama dulu, lalu sisanya
  const others = allProjects.filter((p) => p.id !== project.id)
  const relatedProjects = [
    ...others.filter((p) => p.sub_category === project.sub_category),
    ...others.filter((p) => p.sub_category !== project.sub_category),
  ].slice(0, 3)

  return (
    <div className="space-y-8 w-full">
      {/* Back button */}
      <Link
        href="/projects"
        className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        <span>Back to Projects</span>
      </Link>

      {/* Hero Header */}
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full", getSubCategoryColor(project.sub_category).badge)}>
              {project.sub_category}
            </span>
            {project.is_on_progress && (
              <span className="text-[11px] font-extrabold text-orange-500 bg-orange-500/10 border border-orange-500/20 px-3 py-1 rounded-full uppercase tracking-wider animate-pulse shrink-0">
                On Progress
              </span>
            )}
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground bg-white/5 dark:bg-white/5 border border-slate-200/10 dark:border-slate-800/10 px-3 py-1 rounded-full">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {new Date(project.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}
              </span>
            </span>
          </div>
          <h1 className="text-2xl md:text-4xl font-black tracking-tight leading-tight">
            {project.title}
          </h1>
        </div>

        {/* Buttons Panel */}
        <div className="flex flex-wrap items-center gap-3">
          {project.github_url && (
            <a
              href={project.github_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-card border border-slate-200/10 hover:border-primary/20 text-foreground font-semibold text-xs transition-all cursor-pointer"
            >
              <Github className="w-4 h-4" />
              <span>View Repository</span>
            </a>
          )}
          {project.demo_url && (
            <a
              href={project.demo_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/95 transition-all text-xs cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Live Demonstration</span>
            </a>
          )}
          {project.notebook_url && (
            <a
              href={project.notebook_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-500/15 border border-neutral-500/20 text-neutral-700 dark:text-neutral-300 font-semibold hover:bg-neutral-500/25 transition-all text-xs cursor-pointer"
            >
              <PythonIcon className="w-4 h-4" />
              <span>Open Notebook</span>
            </a>
          )}
          {project.slide_url && (
            <a
              href={project.slide_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-600/15 border border-neutral-600/20 text-neutral-700 dark:text-neutral-300 font-semibold hover:bg-neutral-600/25 transition-all text-xs cursor-pointer"
            >
              <Presentation className="w-4 h-4" />
              <span>View Reporting Presentation</span>
            </a>
          )}
        </div>
      </div>

      {/* Main Cover Banner — klik untuk buka gambar ukuran penuh (infografis sering padat teks) */}
      {project.cover_image ? (
        <a
          href={project.cover_image}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open full-size image of ${project.title}`}
          className="group relative aspect-video w-full rounded-3xl overflow-hidden bg-gradient-to-br from-slate-200/10 to-slate-200/5 dark:from-slate-800/10 dark:to-slate-800/5 border border-slate-200/10 dark:border-slate-800/10 flex items-center justify-center cursor-zoom-in"
        >
            {/* Blurred ambient background */}
            <BlurImage
              src={project.cover_image}
              alt=""
              lowQuality
              loading="lazy"
              fetchPriority="low"
              initialBlur="blur-2xl opacity-0"
              initialScale="scale-105"
              loadedBlur="blur-2xl opacity-30"
              loadedScale="scale-105"
              className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
            />
            {/* Contained foreground image */}
            <BlurImage
              src={project.cover_image}
              alt={project.title}
              preload
              sizes={IMAGE_SIZES.hero}
              className="w-full h-full object-contain relative z-10"
            />
            <span className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/60 text-white text-[11px] font-semibold md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100 transition-opacity">
              <Maximize2 className="w-3.5 h-3.5" />
              <span>View full image</span>
            </span>
        </a>
      ) : (
        <div className="relative aspect-video w-full rounded-3xl overflow-hidden border border-slate-200/10 dark:border-slate-800/10">
          <div className="w-full h-full bg-gradient-to-tr from-neutral-300/5 to-neutral-500/5 flex flex-col items-center justify-center p-6">
            <Sparkles className="text-primary/20 w-12 h-12 mb-2" />
            <span className="text-muted-foreground/30 font-bold uppercase tracking-wider text-xs text-center">
              {project.title} Case Study
            </span>
          </div>
        </div>
      )}

      {/* Overview: lebar baris dibatasi agar paragraf panjang tetap enak dibaca */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-foreground">Overview</h2>
        <p className="max-w-3xl text-sm md:text-base text-foreground/80 leading-relaxed md:leading-[1.8] whitespace-pre-line">
          {project.description}
        </p>
      </section>

      {/* Interactive Embed (Tableau Dashboard or Plotly charts) */}
      {project.embed_code && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-foreground">Interactive Dashboard</h2>
          <div
            className="w-full overflow-hidden rounded-2xl border border-slate-200/10 dark:border-slate-800/10 bg-slate-900/50"
            dangerouslySetInnerHTML={{ __html: sanitizeEmbedCode(project.embed_code) }}
          />
        </section>
      )}

      {/* Case Study Markdown Content */}
      {project.content?.trim() && (
      <article className="p-6 md:p-10 rounded-3xl glass-panel border border-slate-200/10 dark:border-slate-800/10">
        <ReactMarkdown
          components={{
            h1: (props: React.ComponentPropsWithoutRef<'h1'> & { node?: unknown }) => <h1 className="text-2xl md:text-3xl font-bold mt-8 mb-4 pb-2 border-b border-slate-200/10 dark:border-slate-800/10 text-foreground" {...cleanProps(props as Record<string, unknown>)} />,
            h2: (props: React.ComponentPropsWithoutRef<'h2'> & { node?: unknown }) => <h2 className="text-xl md:text-2xl font-bold mt-8 mb-4 pb-2 border-b border-slate-200/10 dark:border-slate-800/10 text-foreground/95" {...cleanProps(props as Record<string, unknown>)} />,
            h3: (props: React.ComponentPropsWithoutRef<'h3'> & { node?: unknown }) => <h3 className="text-lg md:text-xl font-bold mt-6 mb-3 text-foreground/90" {...cleanProps(props as Record<string, unknown>)} />,
            h4: (props: React.ComponentPropsWithoutRef<'h4'> & { node?: unknown }) => <h4 className="text-base md:text-lg font-bold mt-4 mb-2 text-foreground/85" {...cleanProps(props as Record<string, unknown>)} />,
            p: (props: React.ComponentPropsWithoutRef<'p'> & { node?: unknown }) => <p className="text-sm md:text-base text-foreground/80 leading-relaxed mb-4" {...cleanProps(props as Record<string, unknown>)} />,
            ul: (props: React.ComponentPropsWithoutRef<'ul'> & { node?: unknown }) => <ul className="list-disc list-outside mb-4 pl-6 text-sm md:text-base text-foreground/80 space-y-1.5" {...cleanProps(props as Record<string, unknown>)} />,
            ol: (props: React.ComponentPropsWithoutRef<'ol'> & { node?: unknown }) => <ol className="list-decimal list-outside mb-4 pl-6 text-sm md:text-base text-foreground/80 space-y-1.5" {...cleanProps(props as Record<string, unknown>)} />,
            li: (props: React.ComponentPropsWithoutRef<'li'> & { node?: unknown }) => {
              const cleaned = cleanProps(props as Record<string, unknown>);
              if (!cleaned.children || (Array.isArray(cleaned.children) && cleaned.children.length === 0)) return null;
              const isEmpty = Array.isArray(cleaned.children)
                ? cleaned.children.every((c: unknown) => typeof c === 'string' && c.trim() === '')
                : typeof cleaned.children === 'string' && cleaned.children.trim() === '';
              if (isEmpty) return null;
              return <li className="pl-1 leading-relaxed mb-0.5" {...cleaned} />;
            },
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            code(props: any) {
              const { node, className, children, ...rest } = props;
              void node;
              const match = /language-(\w+)/.exec(className || '')
              const codeContent = String(children || '')
              const isInline = !match && !codeContent.includes('\n')
              return isInline ? (
                <code className="bg-slate-200/10 dark:bg-slate-800/20 text-primary dark:text-primary-foreground/90 px-1.5 py-0.5 rounded font-mono text-xs border border-slate-200/5 dark:border-slate-800/5" {...rest}>
                  {children}
                </code>
              ) : (
                <pre className="bg-slate-950 dark:bg-slate-900/40 text-slate-100 p-4 rounded-xl font-mono text-xs overflow-x-auto border border-slate-200/5 dark:border-slate-800/10 my-4 shadow-inner">
                  <code className={className} {...rest}>
                    {children}
                  </code>
                </pre>
              )
            },
            hr: (props: React.ComponentPropsWithoutRef<'hr'> & { node?: unknown }) => <hr className="my-6 border-t border-slate-200/10 dark:border-slate-800/10" {...cleanProps(props as Record<string, unknown>)} />,
            blockquote: (props: React.ComponentPropsWithoutRef<'blockquote'> & { node?: unknown }) => (
              <blockquote className="border-l-4 border-slate-300 dark:border-slate-700 pl-4 py-1.5 italic text-muted-foreground my-4" {...cleanProps(props as Record<string, unknown>)} />
            ),
            table: (props: React.ComponentPropsWithoutRef<'table'> & { node?: unknown }) => (
              <div className="w-full overflow-x-auto mb-4">
                <table className="w-full min-w-[500px] border-collapse border border-slate-200/10 dark:border-slate-800/10" {...cleanProps(props as Record<string, unknown>)} />
              </div>
            ),
            thead: (props: React.ComponentPropsWithoutRef<'thead'> & { node?: unknown }) => <thead className="bg-slate-200/5 dark:bg-slate-800/5" {...cleanProps(props as Record<string, unknown>)} />,
            th: (props: React.ComponentPropsWithoutRef<'th'> & { node?: unknown }) => <th className="border border-slate-200/10 dark:border-slate-800/10 px-4 py-2 text-left font-bold text-sm" {...cleanProps(props as Record<string, unknown>)} />,
            td: (props: React.ComponentPropsWithoutRef<'td'> & { node?: unknown }) => <td className="border border-slate-200/10 dark:border-slate-800/10 px-4 py-2 text-sm text-foreground/80" {...cleanProps(props as Record<string, unknown>)} />,
            a: (props: React.ComponentPropsWithoutRef<'a'> & { node?: unknown }) => <a className="text-primary hover:text-primary/80 underline decoration-primary/30 hover:decoration-primary/60 transition-colors font-semibold" target="_blank" rel="noopener noreferrer" {...cleanProps(props as Record<string, unknown>)} />,
            img: (props: React.ComponentPropsWithoutRef<'img'> & { node?: unknown }) => {
              const { src, alt, width: w, height: h, ...rest } = cleanProps(props as Record<string, unknown>)
              void w; void h
              return (
                <span className="relative block w-full max-w-[800px] min-h-[300px] rounded-2xl overflow-hidden border border-slate-200/10 dark:border-slate-800/10 my-6">
                  <BlurImage
                    src={src as string}
                    alt={alt as string}
                    fill
                    sizes="(max-width: 768px) 100vw, 800px"
                    className="object-contain w-full h-full"
                    {...rest}
                  />
                </span>
              )
            }
          }}
        >
          {project.content}
        </ReactMarkdown>
      </article>
      )}

      {/* Lanjut eksplorasi: halaman detail tidak berakhir buntu */}
      {relatedProjects.length > 0 && (
        <section className="space-y-6 pt-4 border-t border-slate-200/60 dark:border-slate-800/40">
          <div className="flex items-end justify-between gap-4 pt-6">
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold tracking-tight">More Projects</h2>
              <p className="text-xs text-muted-foreground">Other work you might find interesting</p>
            </div>
            <Link
              href="/projects"
              className="shrink-0 whitespace-nowrap text-xs font-bold px-3.5 py-2 rounded-xl bg-foreground/5 dark:bg-white/5 border border-foreground/10 dark:border-white/10 text-foreground hover:bg-foreground/10 dark:hover:bg-white/10 transition-all cursor-pointer"
            >
              View all projects
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProjects.map((p, index) => (
              <FeaturedProjectCard key={p.id} project={p} index={index} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

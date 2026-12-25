
import Link from "next/link";
import {
  ArrowLeft,
  ShieldCheck,
  Database,
  Eye,
  Lock,
  Users,
  FileText,
  Scale,
  Clock,
  Mail,
  Globe,
  AlertCircle,
} from "lucide-react";

const sections = [
  {
    id: "information-collected",
    icon: Database,
    title: "1. Information We Collect",
    content: (
      <>
        <p>
          FS Student Space collects only the information reasonably necessary
          to operate, maintain, and improve the platform.
        </p>

        <h3>Account information</h3>
        <ul>
          <li>Your name and email address.</li>
          <li>Authentication and account identifiers.</li>
          <li>Account preferences and profile information.</li>
        </ul>

        <h3>Academic information</h3>
        <ul>
          <li>Academic year and selected filières or programmes.</li>
          <li>Selected semesters and assigned modules.</li>
          <li>Academic progress information you choose to provide.</li>
          <li>Grades or validation statuses entered by you, where supported.</li>
        </ul>

        <h3>Platform activity and content</h3>
        <ul>
          <li>Community posts, comments, votes, and bookmarks.</li>
          <li>Club memberships and club contributions.</li>
          <li>Academic resources you upload and their associated metadata.</li>
          <li>Reports, support requests, and moderation appeals.</li>
          <li>Notifications and relevant interaction records.</li>
        </ul>

        <h3>Technical information</h3>
        <p>
          We may process technical information such as browser type, device
          information, IP address, timestamps, and security logs when necessary
          for authentication, troubleshooting, and platform protection.
        </p>
      </>
    ),
  },
  {
    id: "data-usage",
    icon: Eye,
    title: "2. How We Use Your Information",
    content: (
      <>
        <p>Your information is used to:</p>
        <ul>
          <li>Create and manage your student account.</li>
          <li>Personalize your Academic Library and module folders.</li>
          <li>Provide relevant academic discussions and student communities.</li>
          <li>Manage club memberships and participation.</li>
          <li>Store, organize, and provide access to academic resources.</li>
          <li>Deliver notifications and respond to support requests.</li>
          <li>Detect spam, abuse, suspicious activity, and policy violations.</li>
          <li>Maintain platform security and improve reliability.</li>
        </ul>
        <p>
          We do not sell your personal information or academic records.
          FS Student Space is a free, independent student platform.
        </p>
      </>
    ),
  },
  {
    id: "visibility",
    icon: Users,
    title: "3. Information Visibility and Sharing",
    content: (
      <>
        <p>
          Not all information associated with your account is visible to other
          students. We distinguish between public community activity and
          private account information.
        </p>

        <h3>Information that may be visible to other students</h3>
        <ul>
          <li>Your public profile information.</li>
          <li>Community posts, comments, and interactions.</li>
          <li>Content you publish in clubs.</li>
          <li>Academic resources you choose to share publicly.</li>
        </ul>

        <h3>Private information</h3>
        <p>
          Authentication credentials, private account settings, support
          conversations, internal moderation notes, and other restricted
          account information are not intended to be publicly accessible.
        </p>

        <h3>Service providers</h3>
        <p>
          We rely on third-party infrastructure providers, including Supabase
          for database, authentication, and related backend services, and
          Vercel for application hosting. These providers process information
          as necessary to deliver their services, subject to their applicable
          terms and privacy practices.
        </p>
        <p>
          We do not authorize third parties to use student information for
          their own unrelated purposes.
        </p>
      </>
    ),
  },
  {
    id: "library",
    icon: FileText,
    title: "4. Academic Library and Uploaded Resources",
    content: (
      <>
        <p>
          Students may upload and share academic materials such as course
          notes, TD exercises, TP documents, and previous examinations.
        </p>
        <p>
          Uploaded resources may be associated with information such as the
          uploader, module, semester, academic year, upload date, file type,
          and verification status.
        </p>
        <ul>
          <li>
            Uploading a document does not automatically make it an official
            university document.
          </li>
          <li>
            Verification labels must not be interpreted as proof of university
            endorsement unless explicitly confirmed by an authorized source.
          </li>
          <li>
            Students should only upload material they are authorized to share.
          </li>
          <li>
            Do not upload confidential documents or another person's private
            information without authorization.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "moderation",
    icon: ShieldCheck,
    title: "5. Content Moderation and Platform Safety",
    content: (
      <>
        <p>
          FS Student Space maintains moderation systems to protect students
          and preserve the purpose of its different community spaces.
        </p>

        <h3>Academic Community</h3>
        <p>
          The main Community is reserved for academic discussions. Content may
          be reviewed for academic relevance, spam, advertising, and violations
          of platform rules.
        </p>

        <h3>Clubs</h3>
        <p>
          Clubs support discussions around shared interests. Harmless
          non-academic content is permitted in appropriate clubs, subject to
          platform-wide safety rules and applicable club guidelines.
        </p>

        <h3>Moderation information</h3>
        <p>
          We may process reports, moderation decisions, relevant content,
          violation records, and account activity to investigate potential
          violations and protect the platform.
        </p>

        <p>
          Where automated or AI-assisted moderation is enabled, submitted
          content may be analyzed to identify academic relevance, spam, or
          potentially harmful material. Automated classifications are not
          automatically treated as confirmed disciplinary violations.
        </p>

        <p>
          Account restrictions and disciplinary actions are subject to the
          platform's moderation procedures. Users may challenge applicable
          decisions through the available appeal process.
        </p>
      </>
    ),
  },
  {
    id: "security",
    icon: Lock,
    title: "6. Data Security",
    content: (
      <>
        <p>
          We use technical and organizational safeguards intended to protect
          information against unauthorized access, alteration, disclosure, or
          destruction.
        </p>
        <p>These measures include, where implemented:</p>
        <ul>
          <li>Authentication and access controls.</li>
          <li>Database access restrictions and Row Level Security (RLS).</li>
          <li>Server-side authorization for privileged operations.</li>
          <li>Secure handling of uploaded files.</li>
          <li>Security monitoring and abuse prevention.</li>
        </ul>
        <p>
          No internet-based service can guarantee absolute security. We
          continuously work to identify and address security risks.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    icon: Clock,
    title: "7. Data Retention",
    content: (
      <>
        <p>
          We retain information for as long as reasonably necessary to provide
          the platform, maintain account functionality, preserve academic
          contributions, resolve disputes, enforce platform rules, and meet
          applicable legal obligations.
        </p>
        <p>
          Retention periods may differ depending on the type of information.
          Security logs, moderation records, backups, and historical academic
          records may not be removed immediately when an account or individual
          item is deleted.
        </p>
        <p>
          We aim to avoid retaining personal information longer than necessary
          for its intended purpose.
        </p>
      </>
    ),
  },
  {
    id: "rights",
    icon: Scale,
    title: "8. Your Rights and Choices",
    content: (
      <>
        <p>
          Subject to applicable law and legitimate operational requirements,
          you may request to:
        </p>
        <ul>
          <li>Access personal information associated with your account.</li>
          <li>Correct inaccurate or outdated information.</li>
          <li>Update your academic configuration.</li>
          <li>Request deletion of your account or personal information.</li>
          <li>Raise concerns about how your information is processed.</li>
          <li>Challenge applicable moderation decisions.</li>
        </ul>
        <p>
          Some information may need to be retained where required for security,
          legal obligations, dispute resolution, or platform integrity.
        </p>
        <p>
          You can contact us through the Support page to submit a privacy
          request.
        </p>
      </>
    ),
  },
  {
    id: "international",
    icon: Globe,
    title: "9. International Data Processing",
    content: (
      <>
        <p>
          Our infrastructure providers may process or store information in
          countries outside Morocco, depending on their service configuration
          and infrastructure locations.
        </p>
        <p>
          Where international data transfers occur, we aim to ensure that
          appropriate safeguards and applicable legal requirements are
          respected.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    icon: AlertCircle,
    title: "10. Changes to This Policy",
    content: (
      <>
        <p>
          We may update this Privacy Policy when the platform introduces new
          features, changes its infrastructure, or updates its data
          processing practices.
        </p>
        <p>
          The latest version will be published on this page. Where changes
          materially affect users, we will make reasonable efforts to notify
          them through the platform.
        </p>
      </>
    ),
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-background text-foreground px-4 py-12 sm:py-16">
      <div className="max-w-4xl mx-auto space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-foreground-secondary hover:text-primary transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <header className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
              <ShieldCheck className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                FS Student Space
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Privacy Policy
              </h1>
            </div>
          </div>

          <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-foreground-secondary">
            Your privacy matters. This policy explains what information FS
            Student Space collects, how it is used, who may access it, and
            the choices available to you.
          </p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-foreground-secondary">
            <span>FS Student Space</span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>Faculté des Sciences de Meknès, Morocco</span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>Last updated: December 25, 2026</span>
          </div>
        </header>

        <div className="rounded-2xl border border-border bg-surface p-5 sm:p-7 space-y-3">
          <h2 className="font-semibold text-foreground">
            At a glance
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 text-sm text-foreground-secondary">
            <li className="flex gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-primary mt-0.5" />
              We do not sell your personal data.
            </li>
            <li className="flex gap-2">
              <Lock className="h-4 w-4 shrink-0 text-primary mt-0.5" />
              Private account information is access-restricted.
            </li>
            <li className="flex gap-2">
              <Users className="h-4 w-4 shrink-0 text-primary mt-0.5" />
              You control what you contribute publicly.
            </li>
            <li className="flex gap-2">
              <Scale className="h-4 w-4 shrink-0 text-primary mt-0.5" />
              You can submit privacy and moderation requests.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <div className="space-y-9">
            {sections.map((section) => {
              const Icon = section.icon;

              return (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 space-y-3 text-sm leading-relaxed text-foreground-secondary"
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-5 w-5 shrink-0 text-primary" />
                    <h2 className="text-base sm:text-lg font-semibold text-foreground">
                      {section.title}
                    </h2>
                  </div>

                  <div className="space-y-3 pl-0 sm:pl-7 [&_h3]:font-semibold [&_h3]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
                    {section.content}
                  </div>
                </section>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 space-y-3">
          <div className="flex items-center gap-2.5">
            <Mail className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">
              Privacy Questions or Requests?
            </h2>
          </div>

          <p className="text-sm leading-relaxed text-foreground-secondary">
            If you have questions about this Privacy Policy, need help
            accessing your information, or wish to submit a privacy request,
            please contact us through the platform's Support page.
          </p>

          <Link
            href="/support"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
          >
            Contact Support
            <ArrowLeft className="h-4 w-4 rotate-180" />
          </Link>
        </div>

        <footer className="space-y-2 text-center text-xs text-foreground-secondary">
          <p>
            FS Student Space is an independent student community platform.
          </p>
          <p>
            It is not an official website or communication channel of
            Université Moulay Ismaïl or Faculté des Sciences de Meknès.
          </p>
        </footer>
      </div>
    </main>
  );
}

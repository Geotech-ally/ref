import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, MapPin, MessageSquareText, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { Section, SectionHeading } from "@/components/layout/Section";
import { Button } from "@/components/ui/button";
import { usePageMetadata } from "@/hooks/usePageMetadata";
import { useProfile } from "@/hooks/useProfile";
import { contactMessageSchema, submitContactMessage, type ContactMessageInput } from "@/services/contact.service";
import { SOCIAL_PROFILES } from "@/components/shared/SocialProfiles";
import { SocialLink } from "@/components/shared/SocialLinks";

export default function Contact() {
  usePageMetadata({
    title: "Contact | Geoffrey Akoo",
    description: "Get in touch with Geoffrey Akoo for full-stack development, security reviews, or technical collaboration.",
    path: "/contact",
  });

  const { data: profile } = useProfile();
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactMessageInput>({
    resolver: zodResolver(contactMessageSchema),
  });

  async function onSubmit(values: ContactMessageInput) {
    setSubmitError(null);
    setSubmitted(false);
    try {
      await submitContactMessage(values);
      setSubmitted(true);
      reset();
    } catch {
      setSubmitError("Unable to send your message right now. Please try again or reach out via email.");
    }
  }

  const phoneDisplay = profile?.phone ?? "+254 768 998 191";
  const phoneDigits = phoneDisplay.replace(/[^0-9]/g, "");
  const locationText = profile?.location ?? "Bondo, Siaya County, Kenya";

  return (
    <Section>
      <SectionHeading
        eyebrow="Get in touch"
        title="Contact"
        description="Have a project, engineering challenge, or security-focused opportunity? Send a message directly or reach out through the verified channels below."
      />

      <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="surface-card space-y-5 p-6 md:p-8">
          <div>
            <p className="text-meta text-foreground-faint">Direct inquiry</p>
            <h2 className="mt-1 text-heading-md text-foreground">Send a message</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-name" className="mb-1.5 block text-sm text-foreground">
                Name
              </label>
              <input
                id="contact-name"
                type="text"
                autoComplete="name"
                placeholder="Your name"
                aria-invalid={!!errors.name}
                className="w-full rounded-md border border-border-strong bg-background-raised px-3 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary"
                {...register("name")}
              />
              {errors.name ? <p role="alert" className="mt-1 text-sm text-danger">{errors.name.message}</p> : null}
            </div>

            <div>
              <label htmlFor="contact-email" className="mb-1.5 block text-sm text-foreground">
                Email
              </label>
              <input
                id="contact-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={!!errors.email}
                className="w-full rounded-md border border-border-strong bg-background-raised px-3 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary"
                {...register("email")}
              />
              {errors.email ? <p role="alert" className="mt-1 text-sm text-danger">{errors.email.message}</p> : null}
            </div>
          </div>

          <div>
            <label htmlFor="contact-subject" className="mb-1.5 block text-sm text-foreground">
              Subject
            </label>
            <input
              id="contact-subject"
              type="text"
              placeholder="Project inquiry, security review, collaboration..."
              aria-invalid={!!errors.subject}
              className="w-full rounded-md border border-border-strong bg-background-raised px-3 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary"
              {...register("subject")}
            />
            {errors.subject ? <p role="alert" className="mt-1 text-sm text-danger">{errors.subject.message}</p> : null}
          </div>

          <div>
            <label htmlFor="contact-message" className="mb-1.5 block text-sm text-foreground">
              Message
            </label>
            <textarea
              id="contact-message"
              rows={5}
              placeholder="Share a brief overview of what you're building or looking to discuss."
              aria-invalid={!!errors.message}
              className="w-full rounded-md border border-border-strong bg-background-raised px-3 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary"
              {...register("message")}
            />
            {errors.message ? <p role="alert" className="mt-1 text-sm text-danger">{errors.message.message}</p> : null}
          </div>

          {submitted ? (
            <div role="status" className="flex items-start gap-2.5 rounded-md border border-secondary/35 bg-secondary/10 p-3.5 text-sm text-foreground">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />
              <span>Message received. Thank you for reaching out—I’ll get back to you shortly.</span>
            </div>
          ) : null}

          {submitError ? <p role="alert" className="text-sm text-danger">{submitError}</p> : null}

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Sending…" : "Send message"}
          </Button>
        </form>

        <div className="space-y-4">
          {profile?.email ? (
            <a
              href={`mailto:${profile.email}`}
              className="surface-card group flex items-start justify-between gap-4 p-5"
            >
              <div className="flex items-start gap-3.5">
                <div className="surface-inset flex h-10 w-10 shrink-0 items-center justify-center text-foreground">
                  <Mail size={18} />
                </div>
                <div>
                  <p className="text-meta text-foreground-faint">Email</p>
                  <p className="mt-1 break-all text-sm text-foreground">{profile.email}</p>
                </div>
              </div>
              <ArrowUpRight size={16} className="shrink-0 text-foreground-faint transition-colors group-hover:text-primary" />
            </a>
          ) : null}

          <a
            href={`https://wa.me/${phoneDigits}`}
            target="_blank"
            rel="noreferrer noopener"
            className="surface-card group flex items-start justify-between gap-4 p-5"
          >
            <div className="flex items-start gap-3.5">
              <div className="surface-inset flex h-10 w-10 shrink-0 items-center justify-center text-foreground">
                <MessageSquareText size={18} />
              </div>
              <div>
                <p className="text-meta text-foreground-faint">WhatsApp</p>
                <p className="mt-1 text-sm text-foreground">{phoneDisplay}</p>
              </div>
            </div>
            <ArrowUpRight size={16} className="shrink-0 text-foreground-faint transition-colors group-hover:text-primary" />
          </a>

          <div className="surface-card p-5">
            <div className="flex items-start gap-3.5">
              <div className="surface-inset flex h-10 w-10 shrink-0 items-center justify-center text-foreground">
                <MapPin size={18} />
              </div>
              <div>
                <p className="text-meta text-foreground-faint">Location</p>
                <p className="mt-1 text-sm text-foreground">{locationText}</p>
                <a
                  href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(locationText)}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
                >
                  Open in OpenStreetMap <ArrowUpRight size={13} />
                </a>
              </div>
            </div>
          </div>

          <div className="surface-card p-5">
            <p className="text-meta mb-3 text-foreground-faint">Social profiles</p>
            <div className="flex flex-wrap gap-3">
              {SOCIAL_PROFILES.map((link) => (
                <SocialLink key={link.label} link={link} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}

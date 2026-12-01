import { Button, Input } from "@growexa/ui";
import { generateStudioContentAction } from "@/lib/studio/studio-actions";
import { STUDIO_LANGUAGES, type StudioToolId } from "@/lib/studio/tools";

function Field({
  name,
  label,
  defaultValue,
  placeholder,
  required = true,
  type = "text",
}: {
  name: string;
  label: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="text-ink-muted">{label}</span>
      <Input
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        aria-label={label}
      />
    </label>
  );
}

function TextArea({
  name,
  label,
  defaultValue,
  placeholder,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="text-ink-muted">{label}</span>
      <textarea
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required
        rows={4}
        aria-label={label}
        className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
      />
    </label>
  );
}

function fieldsFor(tool: StudioToolId) {
  switch (tool) {
    case "caption":
      return (
        <>
          <Field name="topic" label="Topic" placeholder="Product launch tip" />
          <Field name="audience" label="Audience" placeholder="SMB founders" />
          <Field name="tone" label="Tone" placeholder="Warm, direct" />
          <Field name="platform" label="Platform" placeholder="instagram" defaultValue="instagram" />
        </>
      );
    case "reel_script":
      return (
        <>
          <TextArea name="brief" label="Brief" placeholder="What should the reel cover?" />
          <Field
            name="durationSeconds"
            label="Target duration (seconds)"
            type="number"
            defaultValue="30"
          />
        </>
      );
    case "hashtags":
      return (
        <>
          <Field name="niche" label="Niche" placeholder="Specialty coffee" />
          <Field name="platform" label="Platform" defaultValue="instagram" />
        </>
      );
    case "content_ideas":
      return (
        <>
          <TextArea name="brief" label="Brief" placeholder="Content goal and constraints" />
          <Field name="audience" label="Audience" />
        </>
      );
    case "content_calendar":
      return (
        <>
          <Field name="objective" label="Objective" />
          <Field name="channels" label="Channels" placeholder="instagram, youtube" />
          <Field name="frequency" label="Frequency" placeholder="3x / week" />
          <Field name="startDate" label="Start date" type="date" />
          <Field name="endDate" label="End date" type="date" />
          <Field name="timezone" label="Timezone" defaultValue="Asia/Kolkata" />
        </>
      );
    case "ugc_script":
      return (
        <>
          <TextArea name="brief" label="Campaign brief" />
          <Field name="product" label="Product" />
        </>
      );
    case "campaign_plan":
      return (
        <>
          <Field name="objective" label="Objective" />
          <Field name="audience" label="Audience" />
          <Field name="budget" label="Budget (numeric)" type="number" placeholder="50000" />
        </>
      );
    case "ad_copy":
      return (
        <>
          <Field name="offer" label="Offer" />
          <Field name="channel" label="Channel" placeholder="meta" defaultValue="meta" />
          <Field name="audience" label="Audience" />
        </>
      );
  }
}

export function StudioToolForm({
  tool,
  disabledReason,
}: {
  tool: StudioToolId;
  disabledReason?: string | null;
}) {
  const disabled = Boolean(disabledReason);
  return (
    <form action={generateStudioContentAction} className="grid max-w-xl gap-4">
      <input type="hidden" name="tool" value={tool} />
      <input type="hidden" name="idempotency_key" value={crypto.randomUUID()} />
      <label className="grid gap-1 text-sm">
        <span className="text-ink-muted">Language</span>
        <select
          name="language"
          defaultValue="en"
          aria-label="Language"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          {STUDIO_LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              {lang === "en" ? "English" : lang === "hi" ? "Hindi" : "Gujarati"}
            </option>
          ))}
        </select>
      </label>
      {fieldsFor(tool)}
      {disabledReason ? (
        <p className="text-sm text-warning" role="status">
          {disabledReason}
        </p>
      ) : null}
      <Button type="submit" disabled={disabled}>
        Generate
      </Button>
    </form>
  );
}

import Link from "next/link";
import { ContentListEditor } from "@/components/admin/content-list-editor";

export default function TestimonialsPage() {
  return (
    <ContentListEditor
      settingKey="testimonials"
      title="Testimonials"
      description="What your customers say. Use only words a real customer has agreed to."
      noun="testimonial"
      titleField="name"
      viewPath="/"
      note={
        <p className="rounded-lg border border-border bg-white px-4 py-3 text-sm">
          They show on the homepage once you switch on Testimonials under{" "}
          <Link href="/homepage-sections" className="font-medium text-primary underline">
            Homepage
          </Link>
          .
        </p>
      }
      fields={[
        { key: "content", label: "What they said", type: "textarea", required: true, maxLength: 1000 },
        { key: "name", label: "Name", required: true, half: true, maxLength: 120 },
        { key: "role", label: "Job title", half: true, maxLength: 120 },
        { key: "company", label: "Company", half: true, maxLength: 160 },
        { key: "rating", label: "Rating", type: "rating", half: true, maxLength: 1 },
      ]}
    />
  );
}
